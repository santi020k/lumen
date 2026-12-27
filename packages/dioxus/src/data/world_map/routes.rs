//! Routes between places on a `WorldMap`, such as trips that are planned or done.
//!
//! Ports `packages/core/src/world-map-routes.ts`: it drops routes that can't be drawn, bends the
//! others into quadratic curves in `viewBox` units, and names each one for screen readers. The path
//! data matches the web adapters character for character.
//!
//! Routes never wrap around the edge of the map. A route from Fiji to Samoa crosses the whole map,
//! because a curve cut in two at the date line would read as two separate routes.

// cspell:words hecho hypot Japón

use std::collections::{HashMap, HashSet};

use super::model::{
    WORLD_MAP_LATITUDE_MAX, WORLD_MAP_LATITUDE_MIN, WORLD_MAP_VIEW_BOX_HEIGHT,
    WORLD_MAP_VIEW_BOX_WIDTH, WorldMapCountry, WorldMapPoint, find_world_map_country,
    project_world_map_coordinate, resolve_world_map_country_label,
};
use crate::data::stat::fill_template;
use crate::number::round_to;

/// Room for one route to every country, while untrusted input stays bounded.
const MAX_ROUTES: usize = 300;

/// The control point rises by this share of the distance, so the curve itself rises by half of it.
const ROUTE_LIFT: f64 = 0.34;

/// Each repeat of a pair moves its control point by this share of the distance, or by
/// `MIN_LANE_STEP`.
const LANE_STEP: f64 = 0.17;
const MIN_LANE_STEP: f64 = 4.0;
const MAX_LANES: u32 = 4;

/// Room between a curve and the top edge, so its stroke isn't cut.
const TOP_MARGIN: f64 = 4.0;

const LENGTH_STEPS: u32 = 32;
const NEAREST_STEPS: u32 = 16;
const NEAREST_REFINEMENTS: u32 = 20;

/// Whether a [`WorldMapRoute`] is still ahead.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum WorldMapRouteStatus {
    /// Not traveled yet: a dotted line.
    #[default]
    Planned,
    /// Traveled: a solid line.
    Done,
}

impl WorldMapRouteStatus {
    /// The `data-status` attribute value: `planned` or `done`.
    pub const fn as_str(self) -> &'static str {
        match self {
            Self::Planned => "planned",
            Self::Done => "done",
        }
    }
}

/// One end of a [`WorldMapRoute`].
///
/// Text converts to a country, and a `(latitude, longitude)` pair, with an optional name after it,
/// to a coordinate: `"CO".into()` or `(4.7, -74.1, "Bogotá").into()`.
#[derive(Clone, Debug, PartialEq)]
#[non_exhaustive]
pub enum WorldMapPlace {
    /// The id of a country on the map (case-insensitive), such as `CO`.
    Country(String),
    /// A position on the map.
    Coordinate {
        /// Latitude in degrees. Routes with a place outside -60 to 84 are dropped.
        latitude: f64,
        /// Longitude in degrees, from -180 to 180.
        longitude: f64,
        /// Spoken name. Without one, the route says the coordinates.
        label: Option<String>,
    },
}

impl From<&str> for WorldMapPlace {
    fn from(country_id: &str) -> Self {
        Self::Country(country_id.to_owned())
    }
}

impl From<String> for WorldMapPlace {
    fn from(country_id: String) -> Self {
        Self::Country(country_id)
    }
}

impl From<(f64, f64)> for WorldMapPlace {
    /// Converts a latitude and a longitude, in that order.
    fn from((latitude, longitude): (f64, f64)) -> Self {
        Self::Coordinate {
            latitude,
            longitude,
            label: None,
        }
    }
}

impl<S: Into<String>> From<(f64, f64, S)> for WorldMapPlace {
    /// Converts a latitude, a longitude and a spoken name, in that order.
    fn from((latitude, longitude, label): (f64, f64, S)) -> Self {
        Self::Coordinate {
            latitude,
            longitude,
            label: Some(label.into()),
        }
    }
}

/// A consumer-supplied route between two places.
#[derive(Clone, Debug, PartialEq)]
pub struct WorldMapRoute {
    /// Where the route starts.
    pub from: WorldMapPlace,
    /// Where the route ends.
    pub to: WorldMapPlace,
    /// Planned (default) or done.
    pub status: WorldMapRouteStatus,
    /// Unique identifier. Defaults to one made from both places, such as `CO-JP`.
    pub id: Option<String>,
    /// Name of the route, spoken instead of its places. The status is still added.
    pub label: Option<String>,
}

impl WorldMapRoute {
    /// A planned route between two places.
    pub fn new(from: impl Into<WorldMapPlace>, to: impl Into<WorldMapPlace>) -> Self {
        Self {
            from: from.into(),
            to: to.into(),
            status: WorldMapRouteStatus::default(),
            id: None,
            label: None,
        }
    }

    /// Sets the status.
    #[must_use]
    pub fn with_status(mut self, status: WorldMapRouteStatus) -> Self {
        self.status = status;
        self
    }

    /// Sets the id.
    #[must_use]
    pub fn with_id(mut self, id: impl Into<String>) -> Self {
        self.id = Some(id.into());
        self
    }

    /// Names the route.
    #[must_use]
    pub fn with_label(mut self, label: impl Into<String>) -> Self {
        self.label = Some(label.into());
        self
    }
}

/// Copy for [`WorldMapRoute`]s. Blank text falls back to the default.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct WorldMapRouteLabels {
    /// Names a coordinate that has no label. Takes `{latitude}` and `{longitude}`.
    pub coordinates: String,
    /// The status of a route that is done.
    pub done: String,
    /// Spoken label of a route with a label of its own. Takes `{label}` and `{status}`.
    pub labeled: String,
    /// Name of the list of routes.
    pub list: String,
    /// The status of a route that is planned.
    pub planned: String,
    /// Spoken label of a route. Takes `{from}`, `{to}` and `{status}`.
    pub route: String,
}

impl Default for WorldMapRouteLabels {
    fn default() -> Self {
        Self {
            coordinates: "latitude {latitude}, longitude {longitude}".into(),
            done: "done".into(),
            labeled: "{label}, {status}".into(),
            list: "Routes".into(),
            planned: "planned".into(),
            route: "{from} to {to}, {status}".into(),
        }
    }
}

impl WorldMapRouteLabels {
    /// Fills blank copy with the default text.
    pub(super) fn or_defaults(&self) -> Self {
        let defaults = Self::default();
        let text = |value: &String, default: String| {
            if value.trim().is_empty() {
                default
            } else {
                value.clone()
            }
        };

        Self {
            coordinates: text(&self.coordinates, defaults.coordinates),
            done: text(&self.done, defaults.done),
            labeled: text(&self.labeled, defaults.labeled),
            list: text(&self.list, defaults.list),
            planned: text(&self.planned, defaults.planned),
            route: text(&self.route, defaults.route),
        }
    }

    fn status(&self, status: WorldMapRouteStatus) -> &str {
        match status {
            WorldMapRouteStatus::Planned => &self.planned,
            WorldMapRouteStatus::Done => &self.done,
        }
    }
}

/// The place on a route nearest to a point.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct WorldMapRouteNearest {
    /// Distance in `viewBox` units, or infinity when the point isn't finite.
    pub distance: f64,
    /// Where the nearest point is, from 0 at the start to 1 at the end.
    pub progress: f64,
}

/// A quadratic Bézier curve in `viewBox` units.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct WorldMapRouteCurve {
    /// Where the curve starts.
    pub start: WorldMapPoint,
    /// The control point. It may sit above the map; the curve doesn't.
    pub control: WorldMapPoint,
    /// Where the curve ends.
    pub end: WorldMapPoint,
}

impl WorldMapRouteCurve {
    /// A point on the curve, from 0 at its start to 1 at its end. Other values count as the
    /// nearer end, and NaN as the start. Equal steps are close to evenly spaced along the line,
    /// not exactly.
    pub fn point(self, progress: f64) -> WorldMapPoint {
        // NaN fails the comparison.
        let along = if progress > 0.0 {
            progress.min(1.0)
        } else {
            0.0
        };
        let left = 1.0 - along;
        let blend = |start: f64, control: f64, end: f64| {
            left * left * start + 2.0 * left * along * control + along * along * end
        };

        WorldMapPoint {
            x: blend(self.start.x, self.control.x, self.end.x),
            y: blend(self.start.y, self.control.y, self.end.y),
        }
    }

    /// The place on the curve nearest to `point`.
    ///
    /// The squared distance has at most two valleys along the curve. Its slope is a cubic, which
    /// is cheap to evaluate, so this looks for each valley instead of measuring many points.
    pub fn nearest(self, point: WorldMapPoint) -> WorldMapRouteNearest {
        let Self {
            start,
            control,
            end,
        } = self;
        // From the point, the curve is at a·t² + 2b·t + c.
        let ax = start.x - 2.0 * control.x + end.x;
        let ay = start.y - 2.0 * control.y + end.y;
        let bx = control.x - start.x;
        let by = control.y - start.y;
        let cx = start.x - point.x;
        let cy = start.y - point.y;
        let cubic = ax * ax + ay * ay;
        let square = 3.0 * (ax * bx + ay * by);
        let linear = 2.0 * (bx * bx + by * by) + ax * cx + ay * cy;
        let constant = bx * cx + by * cy;
        let slope = |t: f64| ((cubic * t + square) * t + linear) * t + constant;
        let mut nearest = WorldMapRouteNearest {
            distance: f64::INFINITY,
            progress: 0.0,
        };
        let mut compare = |t: f64| {
            let distance = ((ax * t + 2.0 * bx) * t + cx).hypot((ay * t + 2.0 * by) * t + cy);

            if distance < nearest.distance {
                nearest = WorldMapRouteNearest {
                    distance,
                    progress: t,
                };
            }
        };

        compare(0.0);
        compare(1.0);

        let mut before = slope(0.0);

        for step in 1..=NEAREST_STEPS {
            let to = f64::from(step) / f64::from(NEAREST_STEPS);
            let after = slope(to);

            if before < 0.0 && after >= 0.0 {
                let from = f64::from(step - 1) / f64::from(NEAREST_STEPS);

                compare(find_valley(slope, from, to));
            }

            before = after;
        }

        nearest
    }

    /// Length of the curve, measured in short straight steps.
    fn measure(self) -> f64 {
        let mut length = 0.0;
        let mut previous = self.start;

        for step in 1..=LENGTH_STEPS {
            let point = self.point(f64::from(step) / f64::from(LENGTH_STEPS));

            length += (point.x - previous.x).hypot(point.y - previous.y);
            previous = point;
        }

        length
    }

    /// SVG path data. The coordinates of a resolved route are already rounded.
    fn path(self) -> String {
        let Self {
            start,
            control,
            end,
        } = self;

        format!(
            "M{} {}Q{} {} {} {}",
            start.x, start.y, control.x, control.y, end.x, end.y
        )
    }
}

/// Halves a range that starts where `slope` is negative and ends where it isn't.
fn find_valley(slope: impl Fn(f64) -> f64, from: f64, to: f64) -> f64 {
    let mut low = from;
    let mut high = to;

    for _ in 0..NEAREST_REFINEMENTS {
        let middle = f64::midpoint(low, high);

        if slope(middle) < 0.0 {
            low = middle;
        } else {
            high = middle;
        }
    }

    f64::midpoint(low, high)
}

/// A validated route, ready to draw.
#[derive(Clone, Debug, PartialEq)]
pub struct WorldMapResolvedRoute {
    /// Unique identifier.
    pub id: String,
    /// Spoken label, such as `Colombia to Japan, planned`.
    pub label: String,
    /// Planned or done.
    pub status: WorldMapRouteStatus,
    /// The line of the route.
    pub curve: WorldMapRouteCurve,
    /// Length of the curve in `viewBox` units.
    pub length: f64,
    /// SVG path data for the curve.
    pub path: String,
}

struct RoutePlace {
    key: String,
    label: String,
    point: WorldMapPoint,
}

struct RouteDraft<'a> {
    from: RoutePlace,
    to: RoutePlace,
    status: WorldMapRouteStatus,
    id: Option<&'a str>,
    label: Option<&'a str>,
}

struct RouteContext<'a, K, V> {
    countries: &'a [WorldMapCountry],
    country_labels: &'a [(K, V)],
    labels: &'a WorldMapRouteLabels,
}

/// Two decimals stay under a tenth of a pixel at the map's largest zoom and keep path data short.
fn round(value: f64) -> f64 {
    round_to(value, 100.0)
}

fn round_point(x: f64, y: f64) -> WorldMapPoint {
    WorldMapPoint {
        x: round(x),
        y: round(y),
    }
}

fn read_text(value: Option<&str>) -> Option<&str> {
    value.map(str::trim).filter(|text| !text.is_empty())
}

impl<K: AsRef<str>, V: AsRef<str>> RouteContext<'_, K, V> {
    fn country(&self, country_id: &str) -> Option<RoutePlace> {
        let country = find_world_map_country(self.countries, country_id)?;
        // NaN is in no range.
        let in_frame = (0.0..=WORLD_MAP_VIEW_BOX_WIDTH).contains(&country.label_x)
            && (0.0..=WORLD_MAP_VIEW_BOX_HEIGHT).contains(&country.label_y);

        in_frame.then(|| RoutePlace {
            key: country.id.clone().into_owned(),
            label: resolve_world_map_country_label(country, self.country_labels).to_owned(),
            point: round_point(country.label_x, country.label_y),
        })
    }

    fn coordinate(&self, latitude: f64, longitude: f64, label: Option<&str>) -> Option<RoutePlace> {
        let in_band = (WORLD_MAP_LATITUDE_MIN..=WORLD_MAP_LATITUDE_MAX).contains(&latitude)
            && (-180.0..=180.0).contains(&longitude);

        if !in_band {
            return None;
        }

        let point = project_world_map_coordinate(longitude, latitude)?;
        let label = read_text(label).map_or_else(
            || {
                fill_template(
                    &self.labels.coordinates,
                    &[
                        ("latitude", &round_to(latitude, 10.0).to_string()),
                        ("longitude", &round_to(longitude, 10.0).to_string()),
                    ],
                )
            },
            str::to_owned,
        );

        Some(RoutePlace {
            key: format!("{},{}", round(latitude), round(longitude)),
            label,
            point: round_point(point.x, point.y),
        })
    }

    fn place(&self, place: &WorldMapPlace) -> Option<RoutePlace> {
        match place {
            WorldMapPlace::Country(id) => self.country(id),
            WorldMapPlace::Coordinate {
                latitude,
                longitude,
                label,
            } => self.coordinate(*latitude, *longitude, label.as_deref()),
        }
    }

    fn parse<'a>(&self, route: &'a WorldMapRoute) -> Option<RouteDraft<'a>> {
        let from = self.place(&route.from)?;
        let to = self.place(&route.to)?;

        (from.point != to.point).then(|| RouteDraft {
            from,
            to,
            status: route.status,
            id: read_text(route.id.as_deref()),
            label: read_text(route.label.as_deref()),
        })
    }

    fn label(&self, draft: &RouteDraft<'_>) -> String {
        let status = self.labels.status(draft.status);

        match draft.label {
            Some(label) => fill_template(
                &self.labels.labeled,
                &[("label", label), ("status", status)],
            ),
            None => fill_template(
                &self.labels.route,
                &[
                    ("from", &draft.from.label),
                    ("to", &draft.to.label),
                    ("status", status),
                ],
            ),
        }
    }
}

/// An id made from both places, with a number when an earlier route has the same one.
fn create_route_id(draft: &RouteDraft<'_>, ids: &mut HashSet<String>) -> String {
    let base = format!("{}-{}", draft.from.key, draft.to.key);
    let mut id = base.clone();
    let mut copy = 2;

    while ids.contains(&id) {
        id = format!("{base}-{copy}");
        copy += 1;
    }

    ids.insert(id.clone());
    id
}

/// The bits of a rounded point, which has neither NaN nor `-0`, so equal points have equal keys.
type PointKey = (u64, u64);

/// The same key for both directions, so a way back is counted as a repeat of the way there.
fn pair_key(draft: &RouteDraft<'_>) -> (PointKey, PointKey) {
    let key = |point: WorldMapPoint| (point.x.to_bits(), point.y.to_bits());
    let from = key(draft.from.point);
    let to = key(draft.to.point);

    if from < to { (from, to) } else { (to, from) }
}

/// The highest control point whose curve still stays below the top margin. Measured from that
/// margin, a curve from `a` to `b` touches it when its control point is at `-√(a × b)`.
fn highest_control(start: f64, end: f64) -> f64 {
    let top = TOP_MARGIN.min(start).min(end);

    top - ((start - top) * (end - top)).sqrt()
}

fn shift_to_middle(value: f64, size: f64, shift: f64) -> f64 {
    if value < size / 2.0 {
        value + shift
    } else {
        value - shift
    }
}

/// Bends a route toward the top of the map. A repeat of the same pair, in either direction, takes
/// the next lane: its control point moves across the line rather than along it, toward the middle
/// of the map, where there is always room. After `MAX_LANES` lines, repeats share a lane again.
fn create_curve(start: WorldMapPoint, end: WorldMapPoint, repeat: u32) -> WorldMapRouteCurve {
    let distance = (end.x - start.x).hypot(end.y - start.y);
    let shift = f64::from(repeat % MAX_LANES) * MIN_LANE_STEP.max(distance * LANE_STEP);
    let is_flat = (end.x - start.x).abs() >= (end.y - start.y).abs();
    let highest = highest_control(start.y, end.y);
    let x = f64::midpoint(start.x, end.x);
    let y = highest.max(f64::midpoint(start.y, end.y) - distance * ROUTE_LIFT);
    let control = if is_flat {
        let shifted = shift_to_middle(y, WORLD_MAP_VIEW_BOX_HEIGHT, shift);

        round_point(x, shifted.max(highest).min(WORLD_MAP_VIEW_BOX_HEIGHT))
    } else {
        let shifted = shift_to_middle(x, WORLD_MAP_VIEW_BOX_WIDTH, shift);

        round_point(shifted.clamp(0.0, WORLD_MAP_VIEW_BOX_WIDTH), y)
    };

    WorldMapRouteCurve {
        start,
        control,
        end,
    }
}

/// Validates routes and resolves them for drawing.
///
/// Like markers, a route that can't be drawn is dropped: an unknown country, a place outside the
/// map, the same start and end, or an id seen earlier. Only the first 300 routes are read.
/// `countries` should be normalized, as returned by
/// [`normalize_world_map_countries`](super::normalize_world_map_countries). `country_labels` pairs
/// a country id with a label, like [`resolve_world_map_country_label`] takes.
pub fn resolve_world_map_routes<K, V>(
    routes: &[WorldMapRoute],
    countries: &[WorldMapCountry],
    country_labels: &[(K, V)],
    labels: &WorldMapRouteLabels,
) -> Vec<WorldMapResolvedRoute>
where
    K: AsRef<str>,
    V: AsRef<str>,
{
    if routes.is_empty() {
        return Vec::new();
    }

    let labels = labels.or_defaults();
    let context = RouteContext {
        countries,
        country_labels,
        labels: &labels,
    };
    // Ids from the consumer are collected first, so a generated one never takes theirs.
    let mut ids: HashSet<String> = HashSet::new();
    let drafts: Vec<RouteDraft<'_>> = routes
        .iter()
        .take(MAX_ROUTES)
        .filter_map(|route| context.parse(route))
        .filter(|draft| draft.id.is_none_or(|id| ids.insert(id.to_owned())))
        .collect();
    let mut repeats: HashMap<(PointKey, PointKey), u32> = HashMap::new();

    drafts
        .iter()
        .map(|draft| {
            let repeat = repeats.entry(pair_key(draft)).or_default();
            let curve = create_curve(draft.from.point, draft.to.point, *repeat);

            *repeat += 1;

            WorldMapResolvedRoute {
                id: draft
                    .id
                    .map_or_else(|| create_route_id(draft, &mut ids), str::to_owned),
                label: context.label(draft),
                status: draft.status,
                curve,
                length: round(curve.measure()),
                path: curve.path(),
            }
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use std::borrow::Cow;

    use super::super::model::WorldMapBounds;
    use super::*;

    const NO_LABELS: &[(&str, &str)] = &[];

    fn country(id: &str, name: &str, label_x: f64, label_y: f64) -> WorldMapCountry {
        WorldMapCountry {
            id: Cow::Owned(id.to_owned()),
            name: Cow::Owned(name.to_owned()),
            path: Cow::Borrowed("M0 0Z"),
            label_x,
            label_y,
            bounds: WorldMapBounds::new(0.0, 0.0, 1.0, 1.0),
        }
    }

    /// The countries of `packages/core/src/world-map-routes.test.ts`, and one without an anchor.
    fn countries() -> [WorldMapCountry; 5] {
        [
            country("CO", "Colombia", 297.1234, 222.5678),
            country("JP", "Japan", 883.4567, 135.9876),
            country("CL", "Chile", 297.1234, 340.0),
            country("XX", "Elsewhere", 1200.0, 100.0),
            country("NA", "Nowhere", f64::NAN, 100.0),
        ]
    }

    fn route(from: impl Into<WorldMapPlace>, to: impl Into<WorldMapPlace>) -> WorldMapRoute {
        WorldMapRoute::new(from, to)
    }

    fn resolve(routes: &[WorldMapRoute]) -> Vec<WorldMapResolvedRoute> {
        let labels = WorldMapRouteLabels::default();

        resolve_world_map_routes(routes, &countries(), NO_LABELS, &labels)
    }

    fn resolve_one(route: WorldMapRoute) -> WorldMapResolvedRoute {
        let mut routes = resolve(&[route]);

        assert_eq!(routes.len(), 1, "expected the route to resolve");
        routes.remove(0)
    }

    fn ids(routes: &[WorldMapResolvedRoute]) -> Vec<&str> {
        routes.iter().map(|route| route.id.as_str()).collect()
    }

    fn paths(routes: &[WorldMapRoute]) -> Vec<String> {
        resolve(routes)
            .into_iter()
            .map(|route| route.path)
            .collect()
    }

    fn point(x: f64, y: f64) -> WorldMapPoint {
        WorldMapPoint { x, y }
    }

    fn gap(a: WorldMapPoint, b: WorldMapPoint) -> f64 {
        (a.x - b.x).hypot(a.y - b.y)
    }

    fn sample(curve: WorldMapRouteCurve, count: u32) -> impl Iterator<Item = WorldMapPoint> {
        (0..=count).map(move |step| curve.point(f64::from(step) / f64::from(count)))
    }

    /// Whether the whole curve stays inside the view box.
    fn stays_inside(curve: WorldMapRouteCurve) -> bool {
        sample(curve, 64).all(|point| {
            (0.0..=WORLD_MAP_VIEW_BOX_WIDTH).contains(&point.x)
                && (0.0..=WORLD_MAP_VIEW_BOX_HEIGHT).contains(&point.y)
        })
    }

    /// Corners, edges, neighbors a hair apart, and places in the middle of the map.
    fn extreme_places() -> Vec<(f64, f64)> {
        [84.0, 83.95, 83.0, 60.0, 12.0, 0.0, -59.9, -60.0]
            .into_iter()
            .flat_map(|latitude| {
                [-180.0, -179.95, -90.0, 0.0, 0.5, 90.0, 180.0]
                    .map(|longitude| (latitude, longitude))
            })
            .collect()
    }

    #[test]
    fn rounds_like_javascript() {
        // `Math.round(value * 100) / 100` for each value, as Node prints it.
        for (value, expected) in [
            (-0.125, "-0.12"),
            (0.125, "0.13"),
            (-0.001, "0"),
            (-0.005, "0"),
            (1.005, "1"),
            (2.675, "2.68"),
            (-37.625, "-37.62"),
            (12.5, "12.5"),
            (300.0, "300"),
        ] {
            assert_eq!(round(value).to_string(), expected, "{value}");
        }

        assert_eq!(round_to(1.25, 10.0).to_string(), "1.3");
        assert_eq!(round_to(-1.25, 10.0).to_string(), "-1.2");
        assert_eq!(round_to(-0.04, 10.0).to_string(), "0");
    }

    #[test]
    fn matches_the_path_data_of_lumen_core() {
        // Every expected value is the output of `resolveLumenWorldMapRoutes`.
        assert_eq!(
            paths(&[
                route("CO", "JP"),
                route("JP", "CO"),
                route("CO", "JP"),
                route("CO", "JP"),
                route("CO", "JP"),
            ]),
            [
                "M297.12 222.57Q590.29 -22.24 883.46 135.99",
                "M883.46 135.99Q590.29 78.52 297.12 222.57",
                "M297.12 222.57Q590.29 179.28 883.46 135.99",
                "M297.12 222.57Q590.29 280.04 883.46 135.99",
                "M297.12 222.57Q590.29 -22.24 883.46 135.99",
            ]
        );
        assert_eq!(
            paths(&[route("CO", "CL"), route("CL", "CO")]),
            [
                "M297.12 222.57Q297.12 241.36 297.12 340",
                "M297.12 340Q317.08 241.36 297.12 222.57",
            ]
        );
        assert_eq!(
            paths(&[
                route((70.0, -170.0), (65.0, 170.0)),
                route((-60.0, -180.0), (-60.0, 180.0)),
                route((84.0, -180.0), (84.0, 180.0)),
                route((4.711, -74.072), "JP"),
                route((0.0, -0.001), (-0.001, 10.0)),
                route((1.25, -1.25), (-1.35, 0.05)),
                route((-17.0, 178.0), (-13.0, -172.0)),
            ]),
            [
                "M27.78 38.89Q500 -37.25 972.22 52.78",
                "M0 400Q500 60 1000 400",
                "M0 0Q500 0 1000 0",
                "M294.24 220.25Q588.85 -24.25 883.46 135.99",
                "M500 233.33Q513.89 223.89 527.78 233.34",
                "M496.53 229.86Q498.34 230.73 500.14 237.08",
                "M994.44 280.56Q508.33 -55.58 22.22 269.44",
            ]
        );
    }

    #[test]
    fn resolves_two_countries_into_a_curve_and_a_spoken_label() {
        let resolved = resolve_one(route(" co ", "jp"));

        assert_eq!(resolved.id, "CO-JP");
        assert_eq!(resolved.label, "Colombia to Japan, planned");
        assert_eq!(resolved.status, WorldMapRouteStatus::Planned);
        assert_eq!(resolved.curve.start, point(297.12, 222.57));
        assert_eq!(resolved.curve.end, point(883.46, 135.99));
        assert_eq!(resolved.length.to_string(), "634.91");
    }

    #[test]
    fn accepts_coordinates_and_names_the_ones_without_a_label() {
        let named = resolve_one(
            route((4.711, -74.072, " Bogotá "), "JP").with_status(WorldMapRouteStatus::Done),
        );

        assert_eq!(named.id, "4.71,-74.07-JP");
        assert_eq!(named.label, "Bogotá to Japan, done");

        for unnamed in [
            route((4.711, -74.072), "JP"),
            route((4.711, -74.072, "  "), String::from("JP")),
        ] {
            assert_eq!(
                resolve_one(unnamed).label,
                "latitude 4.7, longitude -74.1 to Japan, planned"
            );
        }

        assert_eq!(
            resolve_one(route((1.25, -1.25), (-1.35, 0.05))).label,
            "latitude 1.3, longitude -1.2 to latitude -1.3, longitude 0.1, planned"
        );
    }

    #[test]
    fn drops_routes_that_cannot_be_drawn_and_keeps_the_others() {
        for invalid in [
            route("CO", "ZZ"),
            route("CO", "XX"),
            route("CO", "NA"),
            route("CO", ""),
            route(" ", "JP"),
            route("CO", " co "),
            route((1.0, 2.0), (1.0, 2.0, "Here")),
            route("CO", (84.1, 0.0)),
            route("CO", (-60.1, 0.0)),
            route("CO", (0.0, 180.1)),
            route("CO", (0.0, -180.1)),
            route("CO", (f64::NAN, 0.0)),
            route("CO", (0.0, f64::NAN)),
            route((f64::INFINITY, 0.0), "JP"),
            route((0.0, f64::INFINITY), "JP"),
            route((f64::NEG_INFINITY, f64::NEG_INFINITY), "JP"),
        ] {
            let resolved = resolve(&[invalid.clone(), route("CO", "JP")]);

            assert_eq!(ids(&resolved), ["CO-JP"], "{invalid:?}");
        }

        assert_eq!(resolve(&[]), Vec::new());
        assert_eq!(
            resolve_world_map_routes(
                &[route("CO", "JP")],
                &[],
                NO_LABELS,
                &WorldMapRouteLabels::default()
            ),
            Vec::new()
        );
    }

    #[test]
    fn drops_a_repeated_id_and_ignores_blank_text() {
        let routes = resolve(&[
            route("CO", "JP").with_id(" trip "),
            route("CL", "JP").with_id("trip"),
            route("CL", "JP").with_id(" ").with_label(" "),
        ]);

        assert_eq!(ids(&routes), ["trip", "CL-JP"]);
        assert_eq!(routes[1].label, "Chile to Japan, planned");
    }

    #[test]
    fn keeps_generated_ids_unique_without_taking_one_from_the_consumer() {
        let routes = resolve(&[
            route("CO", "JP"),
            route("CO", "JP"),
            route("JP", "CO"),
            route("CL", "JP").with_id("CO-JP"),
        ]);

        assert_eq!(ids(&routes), ["CO-JP-2", "CO-JP-3", "JP-CO", "CO-JP"]);
    }

    #[test]
    fn reads_only_the_first_routes_of_a_long_list() {
        let routes = resolve(&vec![route("CO", "JP"); MAX_ROUTES + 50]);
        let unique: HashSet<&str> = ids(&routes).into_iter().collect();

        assert_eq!(routes.len(), MAX_ROUTES);
        assert_eq!(unique.len(), MAX_ROUTES);

        let mut late = vec![route("CO", "ZZ"); MAX_ROUTES];
        late.push(route("CO", "JP"));

        assert_eq!(resolve(&late), Vec::new());
    }

    #[test]
    fn translates_every_part_of_a_label() {
        let labels = WorldMapRouteLabels {
            coordinates: "{latitude}° / {longitude}°".into(),
            done: "hecho".into(),
            planned: " ".into(),
            route: "De {from} a {to}: {status}".into(),
            ..WorldMapRouteLabels::default()
        };
        let routes = resolve_world_map_routes(
            &[
                route("CO", "JP").with_status(WorldMapRouteStatus::Done),
                route("CO", (1.26, -2.0)),
            ],
            &countries(),
            &[("JP", " Japón ")],
            &labels,
        );

        assert_eq!(routes[0].label, "De Colombia a Japón: hecho");
        // Blank copy falls back to the default.
        assert_eq!(routes[1].label, "De Colombia a 1.3° / -2°: planned");
    }

    #[test]
    fn never_expands_a_placeholder_inside_a_name() {
        let routes = resolve_world_map_routes(
            &[route("CO", "JP")],
            &countries(),
            &[("CO", "{to}{from}"), ("JP", "{status}")],
            &WorldMapRouteLabels::default(),
        );

        assert_eq!(routes[0].label, "{to}{from} to {status}, planned");
    }

    #[test]
    fn adds_the_status_to_the_label_of_a_route() {
        let named = route("CO", "JP")
            .with_label(" Honeymoon {status} ")
            .with_status(WorldMapRouteStatus::Done);
        let labels = WorldMapRouteLabels {
            done: "hecho".into(),
            labeled: "{status}: {label}".into(),
            ..WorldMapRouteLabels::default()
        };

        assert_eq!(resolve_one(named.clone()).label, "Honeymoon {status}, done");
        assert_eq!(
            resolve_world_map_routes(&[named], &countries(), NO_LABELS, &labels)[0].label,
            "hecho: Honeymoon {status}"
        );
    }

    #[test]
    fn curves_stay_inside_the_map_and_both_directions_stay_apart() {
        let places = extreme_places();

        for (index, from) in places.iter().enumerate() {
            for to in &places[index + 1..] {
                let routes = resolve(&[route(*from, *to), route(*to, *from)]);

                assert_eq!(routes.len(), 2, "{from:?} to {to:?}");
                assert!(stays_inside(routes[0].curve), "{from:?} to {to:?}");
                assert!(stays_inside(routes[1].curve), "{to:?} to {from:?}");
                // At least half a lattice cell of the dotted map, also for a very short hop.
                assert!(
                    gap(routes[0].curve.point(0.5), routes[1].curve.point(0.5)) > 1.9,
                    "{from:?} to {to:?}"
                );
            }
        }
    }

    #[test]
    fn curves_keep_a_margin_below_the_top_edge() {
        let curve = resolve_one(route((70.0, -170.0), (65.0, 170.0))).curve;
        let top = sample(curve, 500).fold(f64::INFINITY, |top, point| top.min(point.y));

        assert!(curve.control.y < 0.0);
        assert!((3.9..4.1).contains(&top), "{top}");
    }

    #[test]
    fn points_run_from_the_start_to_the_end() {
        let curve = resolve_one(route("CO", "JP")).curve;

        for progress in [0.0, -4.0, f64::NAN, f64::NEG_INFINITY] {
            assert_eq!(curve.point(progress), curve.start);
        }

        for progress in [1.0, 7.0, f64::INFINITY] {
            assert_eq!(curve.point(progress), curve.end);
        }

        assert!(gap(curve.point(0.25), point(443.705, 125.355)) < 1e-9);
    }

    #[test]
    fn the_nearest_point_matches_brute_force_samples() {
        let curves = [
            resolve_one(route("CO", "JP")).curve,
            resolve_one(route("CO", "CL")).curve,
            resolve_one(route("CO", (4.0, -73.0))).curve,
            WorldMapRouteCurve {
                start: point(100.0, 100.0),
                control: point(500.0, 200.0),
                end: point(900.0, 300.0),
            },
            WorldMapRouteCurve {
                start: point(460.0, 390.0),
                control: point(500.0, -900.0),
                end: point(540.0, 390.0),
            },
        ];

        for curve in curves {
            for step in 0..40_u32 {
                let place = point(f64::from(step * 271 % 1000), f64::from(step * 157 % 400));
                let sampled = sample(curve, 4000)
                    .map(|other| gap(place, other))
                    .fold(f64::INFINITY, f64::min);
                let difference = curve.nearest(place).distance - sampled;

                // Samples can only miss the nearest point, so the helper is never farther.
                assert!(difference < 0.001, "{curve:?} from {place:?}");
                assert!(difference > -0.4, "{curve:?} from {place:?}");
            }
        }

        let nearest = curves[0].nearest(point(500.0, 200.0));

        assert!((nearest.distance - 91.502_848_070_040_39).abs() < 1e-9);
        assert!((nearest.progress - 0.282_338_351_011_276_25).abs() < 1e-9);
    }

    #[test]
    fn the_nearest_point_is_infinitely_far_from_a_point_that_is_not_finite() {
        let curve = resolve_one(route("CO", "JP")).curve;

        for place in [point(f64::NAN, 0.0), point(0.0, f64::INFINITY)] {
            assert!(curve.nearest(place).distance.is_infinite());
        }
    }
}
