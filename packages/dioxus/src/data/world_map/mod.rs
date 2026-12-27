//! `WorldMap`: an interactive dotted or solid world map with highlighted countries, location
//! markers, routes, country selection, and zoom and pan that work without JavaScript.

// cspell:words figcaption onmousedown onmousemove onmouseup onresize onwheel

#[rustfmt::skip]
mod countries;
mod model;
mod routes;

pub use model::*;
pub use routes::*;

use std::rc::Rc;

use dioxus::html::geometry::WheelDelta;
use dioxus::prelude::*;

use crate::class::compose;
use crate::hooks::{use_controllable, use_unique_id};
use crate::icons::{lucide, native_role_color};
use crate::inputs::number_field_host::use_scripting;
use crate::motion::{DotCanvas, use_dot_canvas};
use crate::{Button, ButtonSize, ButtonVariant, Icon};

/// Copy for the [`WorldMap`] zoom controls.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct WorldMapZoomLabels {
    /// Fit button text.
    pub fit: String,
    /// Name of the zoom level output.
    pub level: String,
    /// Reset button text.
    pub reset: String,
    /// Prefix of the viewport region name.
    pub viewport: String,
    /// Name of the zoom-in button.
    pub zoom_in: String,
    /// Name of the zoom-out button.
    pub zoom_out: String,
}

impl Default for WorldMapZoomLabels {
    fn default() -> Self {
        Self {
            fit: "Fit highlighted countries".into(),
            level: "Zoom level".into(),
            reset: "Reset zoom".into(),
            viewport: "Map viewport".into(),
            zoom_in: "Zoom in".into(),
            zoom_out: "Zoom out".into(),
        }
    }
}

/// The view a [`WorldMap`] starts with.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
#[non_exhaustive]
pub enum WorldMapInitialView {
    /// The whole map.
    World,
    /// Fitted to the highlighted countries.
    Highlighted,
}

impl WorldMapInitialView {
    /// The `data-initial-view` value.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::World => "world",
            Self::Highlighted => "highlighted",
        }
    }
}

/// Props for [`WorldMap`].
#[derive(Props, Clone, PartialEq)]
pub struct WorldMapProps {
    /// Accessible name of the map image.
    #[props(into)]
    pub label: String,
    /// Country geometry, usually `world_map_countries().to_vec()`. Invalid and duplicate
    /// entries are dropped.
    pub countries: Vec<WorldMapCountry>,
    /// Highlighted country ids (case-insensitive). Unknown ids are ignored.
    #[props(default)]
    pub highlighted_countries: Vec<String>,
    /// Location markers. Invalid markers are dropped.
    #[props(default)]
    pub markers: Vec<WorldMapMarker>,
    /// Routes between places. Routes that can't be drawn are dropped, and the land under each
    /// line gives way to it.
    #[props(default)]
    pub routes: Vec<WorldMapRoute>,
    /// Country label overrides as `(id, label)` pairs.
    #[props(default)]
    pub labels: Vec<(String, String)>,
    /// Dotted (default) or solid land.
    #[props(default)]
    pub variant: WorldMapVariant,
    /// Lets users select countries by clicking or with the country list.
    #[props(default = true)]
    pub interactive: bool,
    /// Shows the zoom controls and lets users zoom and pan.
    #[props(default = true)]
    pub zoomable: bool,
    /// The first view once the map is mounted.
    pub initial_view: Option<WorldMapInitialView>,
    /// Plays the entrance and marker animations (reduced motion turns them off).
    #[props(default = true)]
    pub animated: bool,
    /// How the map arrives, and whether its planned routes move, while `animated` is set.
    #[props(default)]
    pub entrance: WorldMapEntrance,
    /// Controlled selected country id.
    #[props(into)]
    pub selected_country: Option<String>,
    /// Initially selected country id when uncontrolled.
    #[props(into)]
    pub default_selected_country: Option<String>,
    /// Called with the selected country id, or an empty string when the selection clears.
    pub on_selected_country_change: Option<EventHandler<String>>,
    /// Called with details of a newly selected country.
    pub on_country_select: Option<EventHandler<WorldMapSelectDetail>>,
    /// Heading above the map.
    #[props(into)]
    pub heading: Option<String>,
    /// Description under the heading.
    #[props(into)]
    pub description: Option<String>,
    /// Caption under the map.
    #[props(into)]
    pub caption: Option<String>,
    /// Label and placeholder of the country list. Defaults to `Choose a country`.
    #[props(default = "Choose a country".to_string(), into)]
    pub list_label: String,
    /// Copy for the zoom controls.
    #[props(default)]
    pub zoom_labels: WorldMapZoomLabels,
    /// Copy for the spoken route labels and the name of their list.
    #[props(default)]
    pub route_labels: WorldMapRouteLabels,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<figure>` or global attribute.
    #[props(extends = GlobalAttributes, extends = figure)]
    pub attributes: Vec<Attribute>,
}

#[derive(Clone, Copy, Debug, PartialEq)]
struct Drag {
    x: f64,
    y: f64,
    start: WorldMapView,
    moved: bool,
}

/// The lines of the routes, painted by the stylesheet.
///
/// Dioxus Native draws an inline SVG as an isolated image, which the stylesheet doesn't reach. A
/// curve without paints would be a filled black shape there, so it gets literal ones.
#[component]
fn RouteLayer(routes: Rc<[WorldMapResolvedRoute]>) -> Element {
    let native = use_scripting() == Some(false);

    rsx! {
        g { "aria-hidden": "true", class: "ui-world-map__routes",
            for route in routes.iter() {
                path {
                    key: "{route.id}",
                    class: "ui-world-map__route",
                    d: "{route.path}",
                    "data-status": route.status.as_str(),
                    "data-ui-world-map-route": "{route.id}",
                    ..route_paints(native, route.status),
                }
            }
        }
    }
}

/// Literal paints for Dioxus Native with the widths of the stylesheet, sorted by name like Dioxus
/// compares them. A dash can't be empty there, so a dot is 0.1 long. Other renderers
/// get none, so their markup stays the same as lumen-react's.
fn route_paints(native: bool, status: WorldMapRouteStatus) -> Vec<Attribute> {
    if !native {
        return Vec::new();
    }

    let planned = status == WorldMapRouteStatus::Planned;
    // Only a custom palette has a literal accent. The dots still tell a planned route apart.
    // Outside a `LumenTheme`, Blitz replaces `currentColor` with the color of the text around it.
    let color = planned
        .then(|| native_role_color("accent"))
        .flatten()
        .or_else(|| native_role_color("brand"))
        .unwrap_or_else(|| "currentColor".to_owned());
    let mut paints = vec![
        Attribute::new("fill", "none", None, false),
        Attribute::new("stroke", color, None, false),
    ];

    if planned {
        paints.push(Attribute::new("stroke-dasharray", "0.1 5.4", None, false));
    }

    paints.push(Attribute::new("stroke-linecap", "round", None, false));
    paints.push(Attribute::new(
        "stroke-width",
        if planned { "2.75" } else { "2.25" },
        None,
        false,
    ));
    paints
}

/// An interactive world map.
///
/// Zoom and pan change the SVG `viewBox` instead of scrolling a scaled plot, so they work on
/// every renderer: the zoom buttons, `+`, `-`, and `0` on the focused viewport, arrow keys to
/// pan, Ctrl or Cmd with the wheel, and dragging when zoomed in (where the renderer reports
/// pointer events). Like lumen-react, the first render keeps the zoom controls disabled until the
/// component is mounted.
#[component]
#[allow(clippy::too_many_lines)]
pub fn WorldMap(props: WorldMapProps) -> Element {
    let assembles = props.animated && props.entrance == WorldMapEntrance::Assemble;
    let animated = if assembles {
        "assemble"
    } else if props.animated {
        "true"
    } else {
        "false"
    };
    let canvas = use_dot_canvas(assembles.then_some(DotCanvas::Map));
    let unique = use_unique_id();
    let neutral_pattern = format!("{unique}-dot-neutral");
    let highlight_pattern = format!("{unique}-dot-highlight");
    let route_room = format!("{unique}-route-room");
    let countries: Rc<[WorldMapCountry]> =
        Rc::from(normalize_world_map_countries(&props.countries));
    let highlighted: Rc<[String]> = Rc::from(normalize_world_map_highlighted(
        &props.highlighted_countries,
        &countries,
    ));
    let markers = normalize_world_map_markers(&props.markers);
    let labels: Rc<[(String, String)]> = Rc::from(props.labels.clone());
    let route_labels = props.route_labels.or_defaults();
    let routes: Rc<[WorldMapResolvedRoute]> = Rc::from(resolve_world_map_routes(
        &props.routes,
        &countries,
        &labels,
        &route_labels,
    ));
    let selection = use_controllable(
        props.selected_country.clone(),
        || props.default_selected_country.clone().unwrap_or_default(),
        props.on_selected_country_change,
    );
    let mut hovered = use_signal(|| None::<String>);
    let mut view = use_signal(WorldMapView::default);
    let mut enhanced = use_signal(|| false);
    let mut drag = use_signal(|| None::<Drag>);
    let mut suppress_click = use_signal(|| false);
    let mut viewport_size = use_signal(|| None::<(f64, f64)>);
    let initial_view = props.initial_view;
    let fit_countries = countries.clone();
    let fit_highlighted = highlighted.clone();

    use_effect(move || {
        if initial_view == Some(WorldMapInitialView::Highlighted)
            && let Some(fitted) = WorldMapView::fit_highlighted(&fit_countries, &fit_highlighted)
        {
            view.set(fitted);
        }

        enhanced.set(true);
    });

    let selected_id =
        find_world_map_country(&countries, &selection.get()).map(|country| country.id.to_string());
    let active_id = hovered().or_else(|| selected_id.clone());
    let active_label = active_id
        .as_deref()
        .and_then(|id| find_world_map_country(&countries, id))
        .map(|country| resolve_world_map_country_label(country, &labels).to_string());
    let selected_path = selected_id
        .as_deref()
        .and_then(|id| find_world_map_country(&countries, id))
        .map_or(String::new(), |country| country.path.to_string());
    let interactive = props.interactive;
    let zoomable = props.zoomable;
    let on_country_select = props.on_country_select;
    let select_countries = countries.clone();
    let select_highlighted = highlighted.clone();
    let select_labels = labels.clone();
    let select_country = move |id: String| {
        let country = find_world_map_country(&select_countries, &id);
        let current = selection.peek();

        if country.map(|country| country.id.as_ref())
            == find_world_map_country(&select_countries, &current)
                .map(|country| country.id.as_ref())
        {
            return;
        }

        selection.set(country.map_or_else(String::new, |country| country.id.to_string()));

        if let (Some(country), Some(handler)) = (country, on_country_select) {
            handler.call(world_map_select_detail(
                country,
                &select_highlighted,
                &select_labels,
            ));
        }
    };
    let current_view = view();
    let show = enhanced();
    let can_fit = !highlighted.is_empty();
    let class = compose([Some("ui-world-map"), props.class.as_deref()]);
    let variant = props.variant;
    let dotted = variant == WorldMapVariant::Dotted;
    let zoom_labels = props.zoom_labels.clone();
    let fit_target = WorldMapView::fit_highlighted(&countries, &highlighted);
    let pan_step = |view: &WorldMapView| view.view_box().width * 0.1;

    rsx! {
        figure {
            class,
            "data-animated": animated,
            "data-initial-view": initial_view.map(WorldMapInitialView::as_str),
            "data-interactive": "{interactive}",
            "data-slot": "world-map",
            "data-ui-dots-root": canvas,
            "data-variant": variant.as_str(),
            ..props.attributes,
            if props.heading.is_some() || props.description.is_some() {
                header { class: "ui-world-map__heading",
                    if let Some(heading) = props.heading.clone() {
                        h3 { "{heading}" }
                    }
                    if let Some(description) = props.description.clone() {
                        p { "{description}" }
                    }
                }
            }
            if zoomable {
                div { class: "ui-world-map__zoom-controls", "data-slot": "world-map-zoom-controls",
                    Button {
                        aria_label: "{zoom_labels.zoom_out}",
                        "data-ui-world-map-zoom": "out",
                        disabled: !show || !current_view.can_zoom_out(),
                        size: ButtonSize::Icon,
                        variant: ButtonVariant::Outline,
                        onclick: move |_| {
                            let next = view.peek().zoom_out();
                            view.set(next);
                        },
                        Icon { icon: &lucide::MINUS }
                    }
                    output {
                        aria_label: "{zoom_labels.level}",
                        aria_live: "polite",
                        "data-ui-world-map-zoom-status": "true",
                        "{current_view.zoom_percent()}"
                    }
                    Button {
                        aria_label: "{zoom_labels.zoom_in}",
                        "data-ui-world-map-zoom": "in",
                        disabled: !show || !current_view.can_zoom_in(),
                        size: ButtonSize::Icon,
                        variant: ButtonVariant::Outline,
                        onclick: move |_| {
                            let next = view.peek().zoom_in();
                            view.set(next);
                        },
                        Icon { icon: &lucide::PLUS }
                    }
                    Button {
                        "data-ui-world-map-zoom": "fit",
                        disabled: !show || !can_fit,
                        size: ButtonSize::Sm,
                        variant: ButtonVariant::Outline,
                        onclick: move |_| {
                            if let Some(fitted) = fit_target {
                                view.set(fitted);
                            }
                        },
                        "{zoom_labels.fit}"
                    }
                    Button {
                        "data-ui-world-map-zoom": "reset",
                        disabled: !show || !current_view.can_zoom_out(),
                        size: ButtonSize::Sm,
                        variant: ButtonVariant::Outline,
                        onclick: move |_| view.set(WorldMapView::default()),
                        "{zoom_labels.reset}"
                    }
                }
            }
            div { class: "ui-world-map__frame", "data-slot": "world-map-frame",
                div {
                    aria_label: "{zoom_labels.viewport}: {props.label}",
                    class: "ui-world-map__viewport",
                    "data-pan-enabled": (show && zoomable).then(|| (current_view.zoom > 1.0).to_string()),
                    "data-panning": drag().is_some_and(|drag| drag.moved).then_some(""),
                    "data-ui-world-map-viewport": "true",
                    role: "region",
                    tabindex: zoomable.then_some("0"),
                    onmounted: move |event| async move {
                        if let Ok(rect) = event.get_client_rect().await {
                            viewport_size.set(Some((rect.width(), rect.height())));
                        }
                    },
                    onresize: move |event| {
                        if let Ok(size) = event.get_border_box_size() {
                            viewport_size.set(Some((size.width, size.height)));
                        }
                    },
                    onkeydown: move |event| {
                        if !zoomable {
                            return;
                        }

                        let current = *view.peek();
                        let step = pan_step(&current);
                        let next = match event.key() {
                            Key::ArrowLeft => current.pan_by(-step, 0.0),
                            Key::ArrowRight => current.pan_by(step, 0.0),
                            Key::ArrowUp => current.pan_by(0.0, -step),
                            Key::ArrowDown => current.pan_by(0.0, step),
                            Key::Character(text) if text == "+" || text == "=" => current.zoom_in(),
                            Key::Character(text) if text == "-" => current.zoom_out(),
                            Key::Character(text) if text == "0" => WorldMapView::default(),
                            _ => return,
                        };

                        event.prevent_default();
                        view.set(next);
                    },
                    onwheel: move |event| {
                        let modifiers = event.modifiers();

                        if !zoomable || !(modifiers.ctrl() || modifiers.meta()) {
                            return;
                        }

                        event.prevent_default();
                        let height = viewport_size.peek().map_or(400.0, |(_, height)| height);
                        let delta = match event.delta() {
                            WheelDelta::Pixels(pixels) => pixels.y,
                            WheelDelta::Lines(lines) => lines.y * 16.0,
                            WheelDelta::Pages(pages) => pages.y * height,
                        };

                        let next = view.peek().zoom_by_wheel(delta, None);
                        view.set(next);
                    },
                    onmousedown: move |event| {
                        let primary = event.trigger_button().is_none_or(|button| button == dioxus::html::input_data::MouseButton::Primary);

                        if !zoomable || !primary || view.peek().zoom <= 1.0 {
                            return;
                        }

                        let point = event.client_coordinates();
                        drag.set(Some(Drag { x: point.x, y: point.y, start: *view.peek(), moved: false }));
                    },
                    onmousemove: move |event| {
                        let Some(mut current) = *drag.peek() else {
                            return;
                        };

                        let point = event.client_coordinates();
                        let (dx, dy) = (point.x - current.x, point.y - current.y);

                        if !current.moved && !world_map_pan_threshold_reached(dx, dy) {
                            return;
                        }

                        current.moved = true;
                        drag.set(Some(current));
                        let (width, height) = viewport_size.peek().unwrap_or((WORLD_MAP_VIEW_BOX_WIDTH, WORLD_MAP_VIEW_BOX_HEIGHT));
                        view.set(current.start.drag_by(dx, dy, width, height));
                        event.prevent_default();
                    },
                    onmouseup: move |_| {
                        suppress_click.set(drag.peek().is_some_and(|drag| drag.moved));
                        drag.set(None);
                    },
                    onmouseleave: move |_| drag.set(None),
                    svg {
                        "aria-label": "{props.label}",
                        class: "ui-world-map__plot",
                        role: "img",
                        view_box: "{current_view.view_box_attribute()}",
                        if dotted {
                            defs {
                                pattern { height: "4", id: "{neutral_pattern}", "patternUnits": "userSpaceOnUse", width: "4",
                                    circle { class: "ui-world-map__dot ui-world-map__dot--neutral", cx: "2", cy: "2", r: "1.1" }
                                }
                                pattern { height: "4", id: "{highlight_pattern}", "patternUnits": "userSpaceOnUse", width: "4",
                                    circle { class: "ui-world-map__dot ui-world-map__dot--highlight", cx: "2", cy: "2", r: "1.1" }
                                }
                            }
                        }
                        if !routes.is_empty() {
                            mask { id: "{route_room}",
                                rect { fill: "white", height: "400", width: "1000" }
                                for route in routes.iter() {
                                    path { key: "{route.id}", class: "ui-world-map__route-room", d: "{route.path}" }
                                }
                            }
                        }
                        g {
                            "aria-hidden": "true",
                            class: "ui-world-map__countries",
                            "mask": (!routes.is_empty()).then(|| format!("url(#{route_room})")),
                            for country in countries.iter() {
                                {
                                    let is_highlighted = highlighted.iter().any(|id| *id == country.id);
                                    let is_selected = selected_id.as_deref() == Some(country.id.as_ref());
                                    let country_class = compose([
                                        Some("ui-world-map__country"),
                                        is_highlighted.then_some("ui-world-map__country--highlighted"),
                                        is_selected.then_some("ui-world-map__country--selected"),
                                    ]);
                                    let fill = dotted.then(|| format!("url(#{})", if is_highlighted { &highlight_pattern } else { &neutral_pattern }));
                                    let (click_id, hover_id) = (country.id.to_string(), country.id.to_string());
                                    let select_country = select_country.clone();

                                    rsx! {
                                        path {
                                            key: "{country.id}",
                                            class: country_class,
                                            d: "{country.path}",
                                            fill,
                                            fill_rule: "evenodd",
                                            onclick: move |_| {
                                                if suppress_click() {
                                                    suppress_click.set(false);
                                                    return;
                                                }

                                                if interactive {
                                                    select_country(click_id.clone());
                                                }
                                            },
                                            onmouseenter: move |_| hovered.set(Some(hover_id.clone())),
                                            onmouseleave: move |_| hovered.set(None),
                                            title { "{resolve_world_map_country_label(country, &labels)}" }
                                        }
                                    }
                                }
                            }
                        }
                        if !routes.is_empty() {
                            RouteLayer { routes: routes.clone() }
                        }
                        if !markers.is_empty() {
                            g { "aria-hidden": "true", class: "ui-world-map__markers",
                                for marker in markers.iter() {
                                    if let Some(point) = marker.point() {
                                        circle { key: "{marker.id}", class: "ui-world-map__marker", cx: "{point.x}", cy: "{point.y}", r: "4",
                                            title { "{marker.label}" }
                                        }
                                    }
                                }
                            }
                        }
                        path { "aria-hidden": "true", class: "ui-world-map__selection", d: "{selected_path}" }
                    }
                }
                if let Some(label) = active_label {
                    span { class: "ui-world-map__inspection", "{label}" }
                }
            }
            if interactive {
                label { class: "ui-world-map__select-label",
                    span { "{props.list_label}" }
                    select {
                        class: "ui-select ui-world-map__select",
                        oninput: move |event| select_country(event.value()),
                        option { selected: selected_id.is_none(), value: "", "{props.list_label}" }
                        for country in countries.iter() {
                            option {
                                key: "{country.id}",
                                selected: selected_id.as_deref() == Some(country.id.as_ref()),
                                value: "{country.id}",
                                "{resolve_world_map_country_label(country, &labels)}"
                            }
                        }
                    }
                }
            }
            if !highlighted.is_empty() {
                ul { aria_label: "Highlighted countries", class: "ui-world-map__highlights",
                    for id in highlighted.iter() {
                        if let Some(country) = find_world_map_country(&countries, id) {
                            li { key: "{id}", "{resolve_world_map_country_label(country, &labels)}" }
                        }
                    }
                }
            }
            if !markers.is_empty() {
                ul { aria_label: "Map markers", class: "ui-sr-only",
                    for marker in markers.iter() {
                        li { key: "{marker.id}", "{marker.label}" }
                    }
                }
            }
            if !routes.is_empty() {
                ul { aria_label: "{route_labels.list}", class: "ui-sr-only",
                    for route in routes.iter() {
                        li { key: "{route.id}", "{route.label}" }
                    }
                }
            }
            if let Some(caption) = props.caption.clone() {
                figcaption { "{caption}" }
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::LumenTheme;
    use crate::inputs::number_field_host::set_scripting_for_tests;

    /// A map with a planned and a done route, on a renderer with or without scripting.
    fn trips(scripting: Option<bool>) -> String {
        set_scripting_for_tests(scripting);
        let html = dioxus_ssr::render_element(rsx! {
            LumenTheme {
                WorldMap {
                    countries: Vec::new(),
                    label: "Trips",
                    routes: vec![
                        WorldMapRoute::new((4.7, -74.1, "Bogotá"), (38.7, -9.1, "Lisbon")),
                        WorldMapRoute::new((38.7, -9.1, "Lisbon"), (35.7, 139.7, "Tokyo"))
                            .with_status(WorldMapRouteStatus::Done),
                    ],
                }
            }
        });
        set_scripting_for_tests(None);
        html
    }

    /// The tags with exactly this class, in order.
    fn tags<'a>(html: &'a str, class: &str) -> Vec<&'a str> {
        let class = format!("class=\"{class}\"");

        html.split('<').filter(|tag| tag.contains(&class)).collect()
    }

    fn mask_id(html: &str) -> &str {
        html.split_once("<mask id=\"")
            .and_then(|(_, rest)| rest.split_once('"'))
            .map(|(id, _)| id)
            .expect("the map has a mask")
    }

    #[test]
    fn the_land_gives_way_to_routes_through_a_mask_of_its_own() {
        let html = trips(None);
        let id = mask_id(&html);

        assert!(id.ends_with("-route-room"), "{id}");
        assert!(
            tags(&html, "ui-world-map__countries")[0].contains(&format!("mask=\"url(#{id})\"")),
            "{html}"
        );
        assert_eq!(tags(&html, "ui-world-map__route-room").len(), 2);
        assert_eq!(tags(&html, "ui-world-map__route").len(), 2);
        // Two maps on one page never share a mask.
        assert_ne!(id, mask_id(&trips(None)));
    }

    #[test]
    fn a_map_without_routes_has_no_route_markup() {
        let html = dioxus_ssr::render_element(rsx! {
            WorldMap {
                countries: Vec::new(),
                label: "Trips",
                routes: vec![WorldMapRoute::new("ZZ", (f64::NAN, 0.0))],
            }
        });

        assert!(!html.contains("mask"), "{html}");
        assert!(!html.contains("route"), "{html}");
        assert!(!html.contains("Routes"), "{html}");
    }

    #[test]
    fn routes_have_literal_paints_on_native_only() {
        let native = trips(Some(false));
        let lines = tags(&native, "ui-world-map__route");

        for line in &lines {
            assert!(line.contains("fill=\"none\""), "{line}");
            assert!(line.contains("stroke=\"rgb("), "{line}");
        }

        // The pattern tells the status apart, also in one color.
        assert!(lines[0].contains("stroke-dasharray="), "{}", lines[0]);
        assert!(!lines[1].contains("stroke-dasharray="), "{}", lines[1]);

        for scripting in [None, Some(true)] {
            for line in tags(&trips(scripting), "ui-world-map__route") {
                assert!(!line.contains("stroke"), "{line}");
                assert!(!line.contains("fill"), "{line}");
            }
        }
    }
}
