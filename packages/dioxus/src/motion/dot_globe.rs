//! `DotGlobe`: a globe of dots with routes.
// cspell:words España hecho Machu Picchu

use std::collections::HashSet;

use dioxus::prelude::*;

use super::DotTone;
use super::dot_canvas::{DotCanvas, use_dot_canvas};
use super::dot_globe_places::DOT_GLOBE_PLACES;
use super::shared::{is_blank, js_number, js_round};
use crate::class::compose;
use crate::inputs::number_field_host::use_scripting;
use crate::navigation::util::format_template;

/// More routes than this are left out.
const ROUTE_LIMIT: usize = 300;

/// The route list on Dioxus Native, which can't draw the globe: visible text over the disc.
const NATIVE_LIST: &str = "position: absolute; inset: 0; width: auto; height: auto; margin: 0; \
    padding: 22% 18%; overflow-y: auto; clip-path: none; white-space: normal;";

/// Whether a route of a [`DotGlobe`] has happened.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum DotGlobeRouteStatus {
    /// Draws a loose line that flows.
    #[default]
    Planned,
    /// Draws a settled line.
    Done,
}

impl DotGlobeRouteStatus {
    /// The `data-status` value.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Planned => "planned",
            Self::Done => "done",
        }
    }
}

/// One end of a [`DotGlobeRoute`]. Country ids convert from text: `"CO".into()`.
#[derive(Clone, Debug, PartialEq)]
#[non_exhaustive]
pub enum DotGlobePlace {
    /// A country by its `WorldMap` id, in any case.
    Country(String),
    /// A coordinate in degrees.
    Coordinate {
        /// Spoken name. Without it the coordinates are read out.
        label: Option<String>,
        /// Latitude, from -90 to 90.
        latitude: f64,
        /// Longitude, from -180 to 180.
        longitude: f64,
    },
}

impl DotGlobePlace {
    /// A coordinate in degrees.
    pub fn at(latitude: f64, longitude: f64) -> Self {
        Self::Coordinate {
            label: None,
            latitude,
            longitude,
        }
    }

    /// A coordinate in degrees with a spoken name, such as a city.
    pub fn named(label: impl Into<String>, latitude: f64, longitude: f64) -> Self {
        Self::Coordinate {
            label: Some(label.into()),
            latitude,
            longitude,
        }
    }
}

impl From<&str> for DotGlobePlace {
    fn from(id: &str) -> Self {
        Self::Country(id.to_string())
    }
}

impl From<String> for DotGlobePlace {
    fn from(id: String) -> Self {
        Self::Country(id)
    }
}

/// One route of a [`DotGlobe`]. Routes with an unknown place or the same place twice are left out.
#[derive(Clone, Debug, PartialEq)]
pub struct DotGlobeRoute {
    /// Where the route starts.
    pub from: DotGlobePlace,
    /// Where the route ends.
    pub to: DotGlobePlace,
    /// Stable id. Defaults to both places, such as `CO-JP`.
    pub id: Option<String>,
    /// Names the route instead of its places. The status is still added to the spoken label.
    pub label: Option<String>,
    /// Whether the route has happened.
    pub status: DotGlobeRouteStatus,
}

impl DotGlobeRoute {
    /// A planned route.
    pub fn new(from: impl Into<DotGlobePlace>, to: impl Into<DotGlobePlace>) -> Self {
        Self {
            from: from.into(),
            to: to.into(),
            id: None,
            label: None,
            status: DotGlobeRouteStatus::Planned,
        }
    }

    /// Sets the stable id.
    #[must_use]
    pub fn with_id(mut self, id: impl Into<String>) -> Self {
        self.id = Some(id.into());
        self
    }

    /// Names the route instead of its places.
    #[must_use]
    pub fn with_label(mut self, label: impl Into<String>) -> Self {
        self.label = Some(label.into());
        self
    }

    /// Sets whether the route has happened.
    #[must_use]
    pub fn with_status(mut self, status: DotGlobeRouteStatus) -> Self {
        self.status = status;
        self
    }
}

/// Copy for a [`DotGlobe`]. A blank text falls back to the default.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct DotGlobeLabels {
    /// Names a coordinate without a label, with `{latitude}` and `{longitude}`.
    pub coordinates: String,
    /// Status of a done route.
    pub done: String,
    /// Names a route with a label of its own and the tag, with `{label}` and `{status}`.
    pub labeled: String,
    /// Name of the route list.
    pub list: String,
    /// Status of a planned route.
    pub planned: String,
    /// Names a route, with `{from}`, `{to}` and `{status}`.
    pub route: String,
}

impl Default for DotGlobeLabels {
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

impl DotGlobeLabels {
    /// Replaces blank texts with the default copy.
    fn resolved(self) -> Self {
        let defaults = Self::default();
        let pick = |own: String, default: String| if is_blank(&own) { default } else { own };

        Self {
            coordinates: pick(self.coordinates, defaults.coordinates),
            done: pick(self.done, defaults.done),
            labeled: pick(self.labeled, defaults.labeled),
            list: pick(self.list, defaults.list),
            planned: pick(self.planned, defaults.planned),
            route: pick(self.route, defaults.route),
        }
    }
}

/// A known place, named and rounded to a tenth of a degree.
struct Place {
    key: String,
    label: String,
    latitude: String,
    longitude: String,
}

/// One listed route, like the views of `createLumenDotGlobeModel` in `lumen-core`.
#[derive(Clone, Debug, PartialEq)]
struct RouteView {
    /// Country or coordinates of the start, as `CO` or `4.6 -74.1`.
    from: String,
    id: String,
    /// Spoken label with the status, such as "Colombia to Japan, planned".
    label: String,
    /// Longitude and latitude of both ends, as they travel in the page.
    points: String,
    status: DotGlobeRouteStatus,
    /// Text of the tag on the chosen place, such as "Japan, planned".
    tag: String,
    to: String,
}

fn filled(text: Option<&str>) -> Option<String> {
    text.map(str::trim)
        .filter(|text| !text.is_empty())
        .map(str::to_string)
}

fn read_coordinate(value: f64, bound: f64) -> Option<String> {
    (value.is_finite() && value.abs() <= bound).then(|| js_number(js_round(value * 10.0) / 10.0))
}

fn read_place(
    place: &DotGlobePlace,
    labels: &DotGlobeLabels,
    country_labels: &[(String, String)],
) -> Option<Place> {
    match place {
        DotGlobePlace::Country(id) => {
            let id = id.trim().to_uppercase();
            let (_, name, longitude, latitude) = DOT_GLOBE_PLACES
                .iter()
                .find(|(country, ..)| *country == id)?;
            let own = country_labels.iter().rev().find(|(key, _)| *key == id);

            Some(Place {
                key: id,
                label: filled(own.map(|(_, label)| label.as_str()))
                    .unwrap_or_else(|| (*name).to_string()),
                latitude: js_number(*latitude),
                longitude: js_number(*longitude),
            })
        }
        DotGlobePlace::Coordinate {
            label,
            latitude,
            longitude,
        } => {
            let latitude = read_coordinate(*latitude, 90.0)?;
            let longitude = read_coordinate(*longitude, 180.0)?;

            Some(Place {
                key: format!("{latitude} {longitude}"),
                label: filled(label.as_deref()).unwrap_or_else(|| {
                    format_template(
                        &labels.coordinates,
                        &[("latitude", &latitude), ("longitude", &longitude)],
                    )
                }),
                latitude,
                longitude,
            })
        }
    }
}

fn read_route(
    route: &DotGlobeRoute,
    labels: &DotGlobeLabels,
    country_labels: &[(String, String)],
) -> Option<RouteView> {
    let from = read_place(&route.from, labels, country_labels)?;
    let to = read_place(&route.to, labels, country_labels)?;

    if from.key == to.key {
        return None;
    }

    let status = match route.status {
        DotGlobeRouteStatus::Planned => &labels.planned,
        DotGlobeRouteStatus::Done => &labels.done,
    };
    let label = filled(route.label.as_deref());
    let labeled =
        |label: &str| format_template(&labels.labeled, &[("label", label), ("status", status)]);

    Some(RouteView {
        id: filled(route.id.as_deref()).unwrap_or_else(|| format!("{}-{}", from.key, to.key)),
        label: label.as_deref().map_or_else(
            || {
                format_template(
                    &labels.route,
                    &[("from", &from.label), ("status", status), ("to", &to.label)],
                )
            },
            labeled,
        ),
        points: format!(
            "{} {} {} {}",
            from.longitude, from.latitude, to.longitude, to.latitude
        ),
        status: route.status,
        tag: labeled(label.as_deref().unwrap_or(&to.label)),
        from: from.key,
        to: to.key,
    })
}

/// Drops routes with an unknown place and repeated ids. A route keeps the first id it claims.
fn globe_routes(
    routes: &[DotGlobeRoute],
    labels: &DotGlobeLabels,
    country_labels: &[(String, String)],
) -> Vec<RouteView> {
    let mut seen = HashSet::new();

    routes
        .iter()
        .take(ROUTE_LIMIT)
        .filter_map(|route| read_route(route, labels, country_labels))
        .filter(|view| seen.insert(view.id.clone()))
        .collect()
}

/// Props for [`DotGlobe`].
#[derive(Props, Clone, PartialEq)]
pub struct DotGlobeProps {
    /// Names the globe, such as "Flights this year".
    #[props(into)]
    pub label: String,
    /// Routes to draw, up to 300.
    pub routes: Vec<DotGlobeRoute>,
    /// Id of the route to turn to.
    #[props(into)]
    pub selected: Option<String>,
    /// Lets people turn the globe by dragging or with the arrow keys.
    #[props(default = true)]
    pub interactive: bool,
    /// Color of the done routes.
    #[props(default)]
    pub tone: DotTone,
    /// Country names as `(id, name)` pairs, for other languages.
    #[props(default)]
    pub country_labels: Vec<(String, String)>,
    /// Copy for the routes.
    #[props(default)]
    pub labels: DotGlobeLabels,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<div>` or global attribute.
    #[props(extends = GlobalAttributes, extends = div)]
    pub attributes: Vec<Attribute>,
}

/// A globe of dots with routes. Done routes are settled lines, and planned ones flow.
///
/// The routes are a list for assistive technology. Dioxus Native, which has no canvas, shows that
/// list instead of the globe.
#[component]
pub fn DotGlobe(props: DotGlobeProps) -> Element {
    let canvas = use_dot_canvas(Some(DotCanvas::Globe));
    let list_style = (use_scripting() == Some(false)).then_some(NATIVE_LIST);
    let labels = props.labels.resolved();
    let routes = globe_routes(&props.routes, &labels, &props.country_labels);
    let class = compose([Some("ui-dot-globe"), props.class.as_deref()]);

    rsx! {
        div {
            aria_label: props.label,
            class,
            "data-interactive": props.interactive.then_some(""),
            "data-selected": props.selected,
            "data-slot": "dot-globe",
            "data-tone": props.tone.as_str(),
            "data-ui-dots-root": canvas,
            role: "group",
            ..props.attributes,
            ul {
                aria_label: labels.list,
                class: "ui-dot-globe__routes",
                "data-slot": "dot-globe-routes",
                role: "list",
                style: list_style,
                for route in routes {
                    li {
                        key: "{route.id}",
                        "data-from": route.from,
                        "data-points": route.points,
                        "data-route": "{route.id}",
                        "data-status": route.status.as_str(),
                        "data-tag": route.tag,
                        "data-to": route.to,
                        "{route.label}"
                    }
                }
            }
            span {
                aria_hidden: "true",
                class: "ui-dot-globe__tag",
                "data-slot": "dot-globe-tag",
                hidden: true,
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::{
        DotGlobe, DotGlobeLabels, DotGlobePlace, DotGlobeRoute, DotGlobeRouteStatus, ROUTE_LIMIT,
        globe_routes,
    };
    use crate::inputs::number_field_host::set_scripting_for_tests;
    use dioxus::prelude::*;

    #[test]
    fn a_route_between_countries_gets_its_names_id_and_points() {
        let labels = DotGlobeLabels::default();
        let routes = globe_routes(
            &[
                DotGlobeRoute::new(" co ", "JP"),
                DotGlobeRoute::new("CO", "ES").with_status(DotGlobeRouteStatus::Done),
            ],
            &labels,
            &[("ES".to_string(), "España".to_string())],
        );

        assert_eq!(routes[0].id, "CO-JP");
        assert_eq!(routes[0].label, "Colombia to Japan, planned");
        assert_eq!(routes[0].tag, "Japan, planned");
        assert_eq!(routes[0].points.split(' ').count(), 4);
        assert_eq!(routes[1].label, "Colombia to España, done");
    }

    #[test]
    fn coordinates_are_rounded_named_and_bounded() {
        let labels = DotGlobeLabels::default();
        let routes = globe_routes(
            &[
                DotGlobeRoute::new(
                    DotGlobePlace::at(4.6097, -74.0817),
                    DotGlobePlace::named(" Oslo ", 59.91, 10.75),
                ),
                DotGlobeRoute::new(DotGlobePlace::at(91.0, 0.0), "CO"),
                DotGlobeRoute::new(DotGlobePlace::at(0.0, f64::NAN), "CO"),
            ],
            &labels,
            &[],
        );

        assert_eq!(routes.len(), 1);
        assert_eq!(routes[0].from, "4.6 -74.1");
        assert_eq!(routes[0].id, "4.6 -74.1-59.9 10.8");
        assert_eq!(routes[0].points, "-74.1 4.6 10.8 59.9");
        assert_eq!(
            routes[0].label,
            "latitude 4.6, longitude -74.1 to Oslo, planned"
        );
    }

    #[test]
    fn labels_replace_places_and_unusable_routes_are_dropped() {
        let labels = DotGlobeLabels {
            done: "hecho".into(),
            list: " ".into(),
            ..DotGlobeLabels::default()
        }
        .resolved();
        let routes = globe_routes(
            &[
                DotGlobeRoute::new("CO", "PE")
                    .with_id("trip")
                    .with_label("Machu Picchu")
                    .with_status(DotGlobeRouteStatus::Done),
                DotGlobeRoute::new("CO", "JP").with_id("trip"),
                DotGlobeRoute::new("CO", "co"),
                DotGlobeRoute::new("CO", "??"),
            ],
            &labels,
            &[],
        );

        assert_eq!(labels.list, "Routes");
        assert_eq!(routes.len(), 1);
        assert_eq!(routes[0].label, "Machu Picchu, hecho");
        assert_eq!(routes[0].tag, "Machu Picchu, hecho");
    }

    #[test]
    fn routes_stop_at_the_limit() {
        let many: Vec<DotGlobeRoute> = (0..ROUTE_LIMIT + 5)
            .map(|index| DotGlobeRoute::new("CO", "JP").with_id(index.to_string()))
            .collect();

        assert_eq!(
            globe_routes(&many, &DotGlobeLabels::default(), &[]).len(),
            ROUTE_LIMIT
        );
    }

    #[test]
    fn native_shows_the_route_list() {
        let render = |scripting| {
            set_scripting_for_tests(scripting);
            let html = dioxus_ssr::render_element(rsx! {
                DotGlobe { label: "Trips", routes: vec![DotGlobeRoute::new("CO", "JP")] }
            });
            set_scripting_for_tests(None);
            html
        };

        assert!(!render(None).contains("style="));
        assert!(!render(Some(true)).contains("style="));
        assert!(render(Some(false)).contains("position: absolute"));
    }
}
