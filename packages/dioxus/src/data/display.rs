//! `Rating`, `Timeline` and `TimelineItem`, and `Descriptions` with its composable parts.

use std::collections::HashMap;
use std::rc::Rc;

use dioxus::prelude::*;

use crate::class::compose;
use crate::hooks::use_controllable;
use crate::icons::{Icon, lucide};
use crate::navigation::util::is_rtl;
use crate::overlay::focus_element;

use super::stat::fill_template;

/// Props for [`Rating`].
#[derive(Props, Clone, PartialEq)]
pub struct RatingProps {
    /// Controlled value. Leave unset to let the rating manage itself.
    pub value: Option<f64>,
    /// Initial value when uncontrolled.
    #[props(default)]
    pub default_value: f64,
    /// Number of stars. Defaults to 5.
    #[props(default = 5)]
    pub max: u32,
    /// Form field name. When set, a hidden input submits the selected score.
    #[props(into)]
    pub name: Option<String>,
    /// Disables the stars and shows the rating as an image with a text alternative.
    #[props(default)]
    pub readonly: bool,
    /// Accessible name of each star, with `{star}` and `{max}` placeholders. Defaults to
    /// `Rate {star} out of {max}`.
    #[props(default = "Rate {star} out of {max}".to_string(), into)]
    pub star_label: String,
    /// Called with the star the user picked, from 1 to `max`.
    pub on_value_change: Option<EventHandler<f64>>,
    /// Extra classes appended after the Lumen classes.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<div>` or global attribute, such as the `aria_label` that names the rating.
    #[props(extends = GlobalAttributes, extends = div)]
    pub attributes: Vec<Attribute>,
}

/// The star a key selects, from 1 to `max`, moving like native radio buttons. `None` when the key
/// does nothing.
fn rating_key_star(key: &Key, star: u32, max: u32, rtl: bool) -> Option<u32> {
    let forward = match key {
        Key::ArrowDown => true,
        Key::ArrowUp => false,
        Key::ArrowRight => !rtl,
        Key::ArrowLeft => rtl,
        Key::Home => return Some(1),
        Key::End => return Some(max),
        _ => return None,
    };

    Some(match (forward, star) {
        (true, star) if star >= max => 1,
        (true, star) => star + 1,
        (false, star) if star <= 1 => max,
        (false, star) => star - 1,
    })
}

/// A fractional rating selects the whole star immediately below it.
fn rating_matches_star(value: f64, star: u32) -> bool {
    let start = f64::from(star);
    (start..start + 1.0).contains(&value)
}

/// A row of stars that works as one radio group: a click or an arrow key selects a star, and
/// `name` submits the score with a form. Name it with `aria_label` or `aria_labelledby`.
#[component]
pub fn Rating(props: RatingProps) -> Element {
    let rating = use_controllable(props.value, || props.default_value, props.on_value_change);
    let mut mounted = use_signal(HashMap::<u32, Rc<MountedData>>::new);
    let value = rating.get();
    let max = props.max;
    let readonly = props.readonly;
    let rtl = is_rtl(&props.attributes);
    let class = compose([
        Some("ui-rating"),
        readonly.then_some("ui-rating--readonly"),
        props.class.as_deref(),
    ]);
    let named = props
        .attributes
        .iter()
        .any(|attribute| matches!(attribute.name, "aria-label" | "aria-labelledby"));
    let tab_stop = value.max(1.0);

    rsx! {
        div {
            aria_label: (readonly && !named).then(|| format!("{value} out of {max}")),
            class,
            "data-max": "{max}",
            "data-readonly": if readonly { "true" } else { "false" },
            "data-ui-owner": "dioxus",
            "data-ui-rating": "true",
            "data-value": "{value}",
            role: if readonly { "img" } else { "radiogroup" },
            ..props.attributes,
            for star in 1..=max {
                button {
                    key: "{star}",
                    aria_checked: (!readonly).then(|| if rating_matches_star(value, star) { "true" } else { "false" }),
                    aria_label: fill_template(
                        &props.star_label,
                        &[("star", &star.to_string()), ("max", &max.to_string())],
                    ),
                    class: "ui-rating__star",
                    "data-active": if f64::from(star) <= value { "true" } else { "false" },
                    disabled: readonly,
                    role: (!readonly).then_some("radio"),
                    tabindex: (!readonly).then(|| if rating_matches_star(tab_stop, star) { "0" } else { "-1" }),
                    r#type: "button",
                    onclick: move |_| {
                        if !readonly {
                            rating.set(f64::from(star));
                        }
                    },
                    onkeydown: move |event: KeyboardEvent| {
                        let shortcut = event
                            .modifiers()
                            .intersects(Modifiers::ALT | Modifiers::CONTROL | Modifiers::META);

                        if readonly || shortcut || event.is_composing() {
                            return;
                        }

                        let Some(next) = rating_key_star(&event.key(), star, max, rtl) else {
                            return;
                        };

                        event.prevent_default();
                        rating.set(f64::from(next));
                        focus_element(mounted.peek().get(&next).cloned());
                    },
                    onmounted: move |event| {
                        mounted.write().insert(star, event.data());
                    },
                    Icon { icon: &lucide::STAR }
                }
            }
            if let Some(name) = props.name {
                input {
                    "data-ui-rating-input": "true",
                    disabled: value <= 0.0,
                    name,
                    r#type: "hidden",
                    value: "{value}",
                }
            }
        }
    }
}

/// Props for [`Timeline`].
#[derive(Props, Clone, PartialEq)]
pub struct TimelineProps {
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<ol>` or global attribute.
    #[props(extends = GlobalAttributes, extends = ol)]
    pub attributes: Vec<Attribute>,
    /// The [`TimelineItem`]s.
    pub children: Element,
}

/// An ordered list of events.
#[component]
pub fn Timeline(props: TimelineProps) -> Element {
    let class = compose([Some("ui-timeline"), props.class.as_deref()]);

    rsx! {
        ol { class, "data-slot": "timeline", ..props.attributes, {props.children} }
    }
}

/// Props for [`TimelineItem`].
#[derive(Props, Clone, PartialEq)]
pub struct TimelineItemProps {
    /// Content of the marker, such as a step number or an icon.
    pub dot: Option<Element>,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<li>` or global attribute.
    #[props(extends = GlobalAttributes, extends = li)]
    pub attributes: Vec<Attribute>,
    /// Event content.
    pub children: Element,
}

/// One event in a [`Timeline`]: a tail, a dot, and content.
#[component]
pub fn TimelineItem(props: TimelineItemProps) -> Element {
    let class = compose([Some("ui-timeline-item"), props.class.as_deref()]);

    rsx! {
        li { class, "data-slot": "timeline-item", ..props.attributes,
            div { class: "ui-timeline-item__tail", "data-slot": "timeline-item-tail" }
            div { class: "ui-timeline-item__dot", "data-slot": "timeline-item-dot",
                if let Some(dot) = props.dot {
                    {dot}
                }
            }
            div { class: "ui-timeline-item__content", "data-slot": "timeline-item-content", {props.children} }
        }
    }
}

/// One plain-text row of [`Descriptions`].
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct DescriptionsItem {
    /// The term.
    pub label: String,
    /// The detail.
    pub value: String,
}

impl DescriptionsItem {
    /// A row with a term and a detail.
    pub fn new(label: impl Into<String>, value: impl Into<String>) -> Self {
        Self {
            label: label.into(),
            value: value.into(),
        }
    }
}

/// Props for [`Descriptions`].
#[derive(Props, Clone, PartialEq)]
pub struct DescriptionsProps {
    /// Number of columns. Defaults to 1.
    #[props(default = 1)]
    pub columns: u32,
    /// Plain-text rows rendered before the children.
    #[props(default)]
    pub items: Vec<DescriptionsItem>,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<dl>` or global attribute.
    #[props(extends = GlobalAttributes, extends = dl)]
    pub attributes: Vec<Attribute>,
    /// Rich rows composed with [`DescriptionItem`], [`DescriptionTerm`], and [`DescriptionDetail`].
    pub children: Element,
}

/// A key-value description list laid out in columns.
#[component]
pub fn Descriptions(props: DescriptionsProps) -> Element {
    let class = compose([Some("ui-descriptions"), props.class.as_deref()]);
    let columns = props.columns;

    rsx! {
        dl {
            class,
            "data-columns": "{columns}",
            style: "--ui-descriptions-columns:{columns}",
            ..props.attributes,
            for (index, item) in props.items.into_iter().enumerate() {
                div { key: "{index}", class: "ui-descriptions__item",
                    dt { class: "ui-descriptions__term", "{item.label}" }
                    dd { class: "ui-descriptions__detail", "{item.value}" }
                }
            }
            {props.children}
        }
    }
}

/// Props for [`DescriptionItem`].
#[derive(Props, Clone, PartialEq)]
pub struct DescriptionItemProps {
    /// Extra classes appended after the Lumen classes.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<div>` or global attribute.
    #[props(extends = GlobalAttributes, extends = div)]
    pub attributes: Vec<Attribute>,
    /// A [`DescriptionTerm`] and its [`DescriptionDetail`]s.
    pub children: Element,
}

/// One rich row of [`Descriptions`].
#[component]
pub fn DescriptionItem(props: DescriptionItemProps) -> Element {
    let class = compose([
        Some("ui-description-item ui-descriptions__item"),
        props.class.as_deref(),
    ]);

    rsx! {
        div { class, "data-slot": "description-item", ..props.attributes, {props.children} }
    }
}

/// Props for [`DescriptionTerm`].
#[derive(Props, Clone, PartialEq)]
pub struct DescriptionTermProps {
    /// Extra classes appended after the Lumen classes.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<dt>` or global attribute.
    #[props(extends = GlobalAttributes, extends = dt)]
    pub attributes: Vec<Attribute>,
    /// The term.
    pub children: Element,
}

/// The term of a [`DescriptionItem`].
#[component]
pub fn DescriptionTerm(props: DescriptionTermProps) -> Element {
    let class = compose([
        Some("ui-description-term ui-descriptions__term"),
        props.class.as_deref(),
    ]);

    rsx! {
        dt { class, "data-slot": "description-term", ..props.attributes, {props.children} }
    }
}

/// Props for [`DescriptionDetail`].
#[derive(Props, Clone, PartialEq)]
pub struct DescriptionDetailProps {
    /// Extra classes appended after the Lumen classes.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<dd>` or global attribute.
    #[props(extends = GlobalAttributes, extends = dd)]
    pub attributes: Vec<Attribute>,
    /// The detail.
    pub children: Element,
}

/// The detail of a [`DescriptionItem`].
#[component]
pub fn DescriptionDetail(props: DescriptionDetailProps) -> Element {
    let class = compose([
        Some("ui-description-detail ui-descriptions__detail"),
        props.class.as_deref(),
    ]);

    rsx! {
        dd { class, "data-slot": "description-detail", ..props.attributes, {props.children} }
    }
}

#[cfg(test)]
mod tests {
    use super::{Key, rating_key_star, rating_matches_star};

    #[test]
    fn fractional_ratings_match_only_the_whole_star_below_them() {
        assert!(rating_matches_star(3.0, 3));
        assert!(rating_matches_star(3.5, 3));
        assert!(!rating_matches_star(3.5, 4));
        assert!(!rating_matches_star(4.0, 3));
        assert!(!rating_matches_star(0.5, 1));
        assert!(!rating_matches_star(7.0, 5));
        assert!(!rating_matches_star(f64::NAN, 1));
        assert!(!rating_matches_star(f64::INFINITY, 1));
        assert!(rating_matches_star(f64::from(u32::MAX), u32::MAX));
    }

    #[test]
    fn rating_keys_move_like_native_radios() {
        assert_eq!(rating_key_star(&Key::ArrowRight, 2, 5, false), Some(3));
        assert_eq!(rating_key_star(&Key::ArrowDown, 5, 5, false), Some(1));
        assert_eq!(rating_key_star(&Key::ArrowLeft, 1, 5, false), Some(5));
        assert_eq!(rating_key_star(&Key::ArrowUp, 3, 5, false), Some(2));
        assert_eq!(rating_key_star(&Key::Home, 3, 5, false), Some(1));
        assert_eq!(rating_key_star(&Key::End, 3, 5, false), Some(5));
        assert_eq!(rating_key_star(&Key::Enter, 3, 5, false), None);
    }

    #[test]
    fn horizontal_rating_keys_follow_the_reading_direction() {
        assert_eq!(rating_key_star(&Key::ArrowRight, 3, 5, true), Some(2));
        assert_eq!(rating_key_star(&Key::ArrowLeft, 3, 5, true), Some(4));
        assert_eq!(rating_key_star(&Key::ArrowDown, 3, 5, true), Some(4));
    }
}
