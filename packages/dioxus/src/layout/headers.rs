//! Page structure and content lists: `PageHeader`, `SectionHeader`, `Hero`, `WorkspacePanel`,
//! `Steps`, `StepsItem`, `FeatureGrid`, and `FeatureGridItem`.

use dioxus::prelude::*;

use super::util::{attr, heading, heading_level, join_style};
use crate::class::compose;
use crate::hooks::use_id_or;
use crate::inputs::number_field_host::use_scripting;

/// Whether an element prop carries content, like `hasHeaderContent` in `@santi020k/lumen-react`.
pub(crate) fn has_content(element: &Element) -> bool {
    match element {
        Ok(node) => *node != VNode::placeholder(),
        Err(_) => true,
    }
}

fn optional(element: Option<&Element>) -> Option<Element> {
    element.filter(|content| has_content(content)).cloned()
}

#[derive(Clone, Copy, PartialEq)]
enum HeaderPart {
    Page,
    Section,
}

impl HeaderPart {
    fn name(self) -> &'static str {
        match self {
            Self::Page => "page-header",
            Self::Section => "section-header",
        }
    }
}

struct HeaderParts {
    actions: Option<Element>,
    body: Element,
    count: Option<String>,
    description: Option<Element>,
    eyebrow: Option<Element>,
    help: Option<Element>,
    leading: Option<Element>,
    level: u8,
    part: HeaderPart,
    title: Element,
}

fn header_parts(parts: HeaderParts) -> Element {
    let part = parts.part.name();
    let class = |name: &str| format!("ui-{part}__{name}");
    let slot = |name: &str| format!("{part}-{name}");
    let title_attributes = vec![
        attr("class", class("title")),
        attr("data-slot", slot("title")),
    ];
    let title = parts.title;
    let count = parts.count;
    let title_content = rsx! {
        {title}
        if let Some(count) = count {
            span { class: "ui-section-header__count", "data-slot": "section-header-count",
                span { class: "ui-sr-only", " (" }
                "{count}"
                span { class: "ui-sr-only", ")" }
            }
        }
    };
    let has_body = has_content(&parts.body);

    rsx! {
        if let Some(leading) = parts.leading {
            div { class: class("leading"), "data-slot": slot("leading"), {leading} }
        }
        div { class: class("content"), "data-slot": slot("content"),
            if let Some(eyebrow) = parts.eyebrow {
                p { class: format!("ui-eyebrow ui-{part}__eyebrow"), "data-slot": slot("eyebrow"), {eyebrow} }
            }
            {heading(parts.level, title_attributes, title_content)}
            if let Some(description) = parts.description {
                p { class: class("description"), "data-slot": slot("description"), {description} }
            }
            {parts.help}
        }
        if let Some(actions) = parts.actions {
            div { class: class("actions"), "data-slot": slot("actions"), {actions} }
        }
        if has_body {
            div { class: class("body"), "data-slot": slot("body"), {parts.body} }
        }
    }
}

/// Props for [`PageHeader`].
#[derive(Props, Clone, PartialEq)]
pub struct PageHeaderProps {
    /// The page title.
    pub title: Element,
    /// Short context label above the title.
    pub eyebrow: Option<Element>,
    /// Supporting sentence under the title.
    pub description: Option<Element>,
    /// Buttons or links beside the text.
    pub actions: Option<Element>,
    /// Icon or avatar tile before the text.
    pub leading: Option<Element>,
    /// Heading level for the title. Defaults to 1; values outside 1-6 clamp.
    pub heading_level: Option<i64>,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<header>` or global attribute.
    #[props(extends = GlobalAttributes, extends = header)]
    pub attributes: Vec<Attribute>,
    /// Extra content under the header, such as a meta row or tabs.
    pub children: Element,
}

/// The top of a page or app view: eyebrow, title, description, actions, and a leading tile.
#[component]
pub fn PageHeader(props: PageHeaderProps) -> Element {
    let class = compose([Some("ui-page-header"), props.class.as_deref()]);
    let parts = header_parts(HeaderParts {
        actions: optional(props.actions.as_ref()),
        body: props.children,
        count: None,
        description: optional(props.description.as_ref()),
        eyebrow: optional(props.eyebrow.as_ref()),
        help: None,
        leading: optional(props.leading.as_ref()),
        level: heading_level(props.heading_level, 1),
        part: HeaderPart::Page,
        title: props.title,
    });

    rsx! {
        header { class, "data-slot": "page-header", ..props.attributes, {parts} }
    }
}

/// Visual hierarchy of a section title, independent of its heading level.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum SectionHeaderSize {
    /// A compact heading inside a card.
    Sm,
    /// The default section heading.
    #[default]
    Md,
}

/// Props for [`SectionHeader`].
#[derive(Props, Clone, PartialEq)]
pub struct SectionHeaderProps {
    /// The section title.
    pub title: Element,
    /// Visual hierarchy; does not change `heading_level`.
    #[props(default)]
    pub size: SectionHeaderSize,
    /// Neutral count after the title, read as "Title (count)" by assistive technology. Blank
    /// values are ignored.
    #[props(into)]
    pub count: Option<String>,
    /// Short context label above the title.
    pub eyebrow: Option<Element>,
    /// Supporting sentence under the title.
    pub description: Option<Element>,
    /// Plain-text explanation available below the description.
    #[props(into)]
    pub help: Option<String>,
    /// Localized text on the help action.
    #[props(into)]
    pub help_label: Option<String>,
    /// Disclose the explanation in the page instead of a popover.
    #[props(default)]
    pub inline_help: bool,
    /// Buttons or links beside the text.
    pub actions: Option<Element>,
    /// Icon or avatar tile before the text.
    pub leading: Option<Element>,
    /// Heading level for the title. Defaults to 2; values outside 1-6 clamp.
    pub heading_level: Option<i64>,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<header>` or global attribute.
    #[props(extends = GlobalAttributes, extends = header)]
    pub attributes: Vec<Attribute>,
    /// Extra content under the header.
    pub children: Element,
}

#[component]
fn SectionHelp(text: String, label: String, inline: bool) -> Element {
    let native = use_scripting() == Some(false);
    let mut expanded = use_signal(|| false);
    let id = crate::hooks::use_unique_id();

    rsx! {
        div { class: "ui-section-header__help", "data-slot": "section-header-help",
            if native {
                // Blitz has neither top-layer popovers nor keyboard-generated button clicks.
                button {
                    r#type: "button",
                    aria_controls: id.clone(),
                    aria_expanded: expanded().to_string(),
                    onclick: move |_| expanded.toggle(),
                    onkeyup: move |event| {
                        if event.key() == Key::Enter || matches!(event.key(), Key::Character(key) if key == " ") {
                            event.prevent_default();
                            expanded.toggle();
                        }
                    },
                    "{label}"
                }
                p { id, hidden: !expanded(), "{text}" }
            } else if inline {
                details { summary { "{label}" } p { "{text}" } }
            } else {
                button { r#type: "button", popovertarget: id.clone(), "{label}" }
                div { id, popover: "auto", "{text}" }
            }
        }
    }
}

/// A heading row for a section inside a page, with an optional neutral count.
#[component]
pub fn SectionHeader(props: SectionHeaderProps) -> Element {
    let class = compose([
        Some("ui-section-header"),
        (props.size == SectionHeaderSize::Sm).then_some("ui-section-header--sm"),
        props.class.as_deref(),
    ]);
    let count = props
        .count
        .as_deref()
        .map(str::trim)
        .filter(|count| !count.is_empty())
        .map(str::to_string);
    let help = props.help.as_deref().map(str::trim).filter(|s| !s.is_empty()).map(|text| {
        let label = props.help_label.as_deref().map(str::trim).filter(|s| !s.is_empty()).unwrap_or("Help");
        rsx! { SectionHelp { text: text.to_owned(), label: label.to_owned(), inline: props.inline_help } }
    });
    let parts = header_parts(HeaderParts {
        actions: optional(props.actions.as_ref()),
        body: props.children,
        count,
        help,
        description: optional(props.description.as_ref()),
        eyebrow: optional(props.eyebrow.as_ref()),
        leading: optional(props.leading.as_ref()),
        level: heading_level(props.heading_level, 2),
        part: HeaderPart::Section,
        title: props.title,
    });

    rsx! {
        header { class, "data-slot": "section-header", ..props.attributes, {parts} }
    }
}

/// Arrangement of a [`Hero`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum HeroLayout {
    /// Copy beside the aside on wide containers, stacked otherwise.
    #[default]
    Split,
    /// Centered copy with the aside below.
    Centered,
}

impl HeroLayout {
    /// The class suffix and `data-layout` value.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Split => "split",
            Self::Centered => "centered",
        }
    }
}

/// Props for [`Hero`].
#[derive(Props, Clone, PartialEq)]
pub struct HeroProps {
    /// The hero title. It also names the section.
    pub title: Element,
    /// Short context label above the title.
    pub eyebrow: Option<Element>,
    /// Supporting paragraph under the title.
    pub description: Option<Element>,
    /// Calls to action.
    pub actions: Option<Element>,
    /// Small block under the actions, such as an install command.
    pub footnote: Option<Element>,
    /// Media or visual beside or below the copy.
    pub aside: Option<Element>,
    /// Arrangement.
    #[props(default)]
    pub layout: HeroLayout,
    /// Heading level for the title. Defaults to 1; values outside 1-6 clamp.
    pub heading_level: Option<i64>,
    /// Section id. The title id is `{id}-title`; generated when unset.
    #[props(into)]
    pub id: Option<String>,
    /// Extra classes appended after the Lumen classes.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<section>` or global attribute.
    #[props(extends = GlobalAttributes, extends = section)]
    pub attributes: Vec<Attribute>,
    /// Extra content under the copy.
    pub children: Element,
}

/// A landing hero labelled by its own heading.
#[component]
pub fn Hero(props: HeroProps) -> Element {
    let base_id = use_id_or(props.id.as_deref());
    let title_id = format!("{base_id}-title");
    let layout = props.layout.as_str();
    let layout_class = format!("ui-hero--{layout}");
    let class = compose([
        Some("ui-hero"),
        Some(layout_class.as_str()),
        props.class.as_deref(),
    ]);
    let title_attributes = vec![
        attr("class", "ui-hero__title"),
        attr("data-slot", "hero-title"),
        attr("id", title_id.clone()),
    ];
    let title = heading(
        heading_level(props.heading_level, 1),
        title_attributes,
        props.title,
    );
    let eyebrow = optional(props.eyebrow.as_ref());
    let description = optional(props.description.as_ref());
    let actions = optional(props.actions.as_ref());
    let footnote = optional(props.footnote.as_ref());
    let aside = optional(props.aside.as_ref());
    let has_body = has_content(&props.children);

    rsx! {
        section {
            aria_labelledby: title_id,
            class,
            "data-layout": layout,
            "data-slot": "hero",
            id: props.id,
            ..props.attributes,
            div { class: "ui-hero__content", "data-slot": "hero-content",
                if let Some(eyebrow) = eyebrow {
                    p { class: "ui-eyebrow ui-hero__eyebrow", "data-slot": "hero-eyebrow", {eyebrow} }
                }
                {title}
                if let Some(description) = description {
                    p { class: "ui-hero__description", "data-slot": "hero-description", {description} }
                }
                if let Some(actions) = actions {
                    div { class: "ui-hero__actions", "data-slot": "hero-actions", {actions} }
                }
                if let Some(footnote) = footnote {
                    div { class: "ui-hero__footnote", "data-slot": "hero-footnote", {footnote} }
                }
                if has_body {
                    div { class: "ui-hero__body", "data-slot": "hero-body", {props.children} }
                }
            }
            if let Some(aside) = aside {
                div { class: "ui-hero__aside", "data-slot": "hero-aside", {aside} }
            }
        }
    }
}

/// Arrangement of a [`WorkspacePanel`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum WorkspacePanelLayout {
    /// Header above the body at every width.
    #[default]
    Stack,
    /// Header beside the body once the panel itself is 56rem wide.
    Rail,
}

impl WorkspacePanelLayout {
    /// The `data-layout` value.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Stack => "stack",
            Self::Rail => "rail",
        }
    }
}

/// Props for [`WorkspacePanel`].
#[derive(Props, Clone, PartialEq)]
pub struct WorkspacePanelProps {
    /// The panel title. It also names the section.
    pub title: Element,
    /// Supporting sentence under the title.
    pub description: Option<Element>,
    /// Controls at the end of the header, such as a filter or a primary action.
    pub actions: Option<Element>,
    /// Arrangement. Give a rail panel its width from its parent.
    #[props(default)]
    pub layout: WorkspacePanelLayout,
    /// Spaces a group of controls or cards inside the body.
    #[props(default)]
    pub padded: bool,
    /// Heading level for the title. Defaults to 2; values outside 1-6 clamp.
    pub heading_level: Option<i64>,
    /// Section id. The title id is `{id}-title`; generated when unset.
    #[props(into)]
    pub id: Option<String>,
    /// Extra classes appended after the Lumen classes.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<section>` or global attribute.
    #[props(extends = GlobalAttributes, extends = section)]
    pub attributes: Vec<Attribute>,
    /// The panel's content.
    pub children: Element,
}

/// A titled panel that groups a heading, optional controls and the content they describe.
#[component]
pub fn WorkspacePanel(props: WorkspacePanelProps) -> Element {
    let base_id = use_id_or(props.id.as_deref());
    let title_id = format!("{base_id}-title");
    let class = compose([Some("ui-workspace-panel"), props.class.as_deref()]);
    let body_class = if props.padded {
        "ui-workspace-panel__body ui-workspace-panel__body--padded"
    } else {
        "ui-workspace-panel__body"
    };
    let title_attributes = vec![
        attr("class", "ui-workspace-panel__title"),
        attr("data-slot", "workspace-panel-title"),
        attr("id", title_id.clone()),
    ];
    let title = heading(
        heading_level(props.heading_level, 2),
        title_attributes,
        props.title,
    );
    let description = optional(props.description.as_ref());
    let actions = optional(props.actions.as_ref());

    rsx! {
        section {
            aria_labelledby: title_id,
            class,
            "data-layout": props.layout.as_str(),
            "data-slot": "workspace-panel",
            id: props.id,
            ..props.attributes,
            header { class: "ui-workspace-panel__header", "data-slot": "workspace-panel-header",
                div { class: "ui-workspace-panel__heading", "data-slot": "workspace-panel-heading",
                    {title}
                    if let Some(description) = description {
                        p {
                            class: "ui-workspace-panel__description",
                            "data-slot": "workspace-panel-description",
                            {description}
                        }
                    }
                }
                if let Some(actions) = actions {
                    div { class: "ui-workspace-panel__actions", "data-slot": "workspace-panel-actions", {actions} }
                }
            }
            div { class: body_class, "data-slot": "workspace-panel-body", {props.children} }
        }
    }
}

/// Arrangement of [`Steps`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum StepsLayout {
    /// Stacked numbered steps.
    #[default]
    List,
    /// Steps joined by a vertical connector between markers.
    Rail,
}

impl StepsLayout {
    /// The class suffix and `data-layout` value.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::List => "list",
            Self::Rail => "rail",
        }
    }
}

/// Largest absolute `start` accepted; larger values fall back to 1, like `lumen-core`.
const MAX_STEPS_START: i64 = 1_000_000;

/// The first number [`Steps`] shows, like `resolveLumenStepsStart` in `lumen-core`.
pub(crate) fn steps_start(start: Option<i64>) -> i64 {
    start
        .filter(|value| (-MAX_STEPS_START..=MAX_STEPS_START).contains(value))
        .unwrap_or(1)
}

/// Props for [`Steps`].
#[derive(Props, Clone, PartialEq)]
pub struct StepsProps {
    /// Arrangement.
    #[props(default)]
    pub layout: StepsLayout,
    /// First number shown. Values beyond one million in either direction use 1.
    pub start: Option<i64>,
    /// Inline style. The counter offset is appended after it.
    #[props(into)]
    pub style: Option<String>,
    /// Extra classes appended after the Lumen classes.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<ol>` or global attribute.
    #[props(extends = GlobalAttributes, extends = ol)]
    pub attributes: Vec<Attribute>,
    /// [`StepsItem`]s.
    pub children: Element,
}

/// Numbered documentation or quick-start steps. Numbering works without JavaScript.
#[component]
pub fn Steps(props: StepsProps) -> Element {
    let layout = props.layout.as_str();
    let layout_class = format!("ui-steps--{layout}");
    let class = compose([
        Some("ui-steps"),
        Some(layout_class.as_str()),
        props.class.as_deref(),
    ]);
    let start = steps_start(props.start);
    let offset = (start != 1).then(|| format!("--ui-steps-offset: {}", start - 1));
    let style = join_style([props.style.as_deref(), offset.as_deref()]);

    rsx! {
        ol {
            class,
            "data-layout": layout,
            "data-slot": "steps",
            role: "list",
            start: (start != 1).then(|| start.to_string()),
            style,
            ..props.attributes,
            {props.children}
        }
    }
}

/// Props for [`StepsItem`].
#[derive(Props, Clone, PartialEq)]
pub struct StepsItemProps {
    /// Step title.
    pub title: Element,
    /// Custom marker such as "01", "A", or an icon. Defaults to the step number.
    pub marker: Option<Element>,
    /// Exposes a custom marker to assistive technology when it adds meaning.
    #[props(default)]
    pub announce_marker: bool,
    /// Heading level for the title. Defaults to 3; values outside 1-6 clamp.
    pub heading_level: Option<i64>,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<li>` or global attribute.
    #[props(extends = GlobalAttributes, extends = li)]
    pub attributes: Vec<Attribute>,
    /// Step body: text, code, or links.
    pub children: Element,
}

/// One step inside [`Steps`]. The marker is hidden from screen readers unless announced.
#[component]
pub fn StepsItem(props: StepsItemProps) -> Element {
    let marker = optional(props.marker.as_ref());
    let hidden = !(marker.is_some() && props.announce_marker);
    let class = compose([Some("ui-steps__item"), props.class.as_deref()]);
    let title = has_content(&props.title).then(|| {
        heading(
            heading_level(props.heading_level, 3),
            vec![
                attr("class", "ui-steps__title"),
                attr("data-slot", "steps-title"),
            ],
            props.title.clone(),
        )
    });
    let has_body = has_content(&props.children);

    rsx! {
        li { class, "data-slot": "steps-item", ..props.attributes,
            span {
                aria_hidden: hidden.then_some("true"),
                class: "ui-steps__marker",
                "data-slot": "steps-marker",
                {marker}
            }
            div { class: "ui-steps__content", "data-slot": "steps-content",
                {title}
                if has_body {
                    div { class: "ui-steps__body", "data-slot": "steps-body", {props.children} }
                }
            }
        }
    }
}

/// Framing of a [`FeatureGrid`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum FeatureGridVariant {
    /// Features laid on the page.
    #[default]
    Plain,
    /// Each feature framed in a bordered surface.
    Card,
}

impl FeatureGridVariant {
    /// The class suffix and `data-variant` value.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Plain => "plain",
            Self::Card => "card",
        }
    }
}

/// Props for [`FeatureGrid`].
#[derive(Props, Clone, PartialEq)]
pub struct FeatureGridProps {
    /// Most columns on wide containers. Clamps to 2-4; defaults to 3.
    #[props(default = 3)]
    pub columns: u8,
    /// Framing.
    #[props(default)]
    pub variant: FeatureGridVariant,
    /// Extra classes appended after the Lumen classes.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<ul>` or global attribute.
    #[props(extends = GlobalAttributes, extends = ul)]
    pub attributes: Vec<Attribute>,
    /// [`FeatureGridItem`]s.
    pub children: Element,
}

/// A responsive list of product features.
#[component]
pub fn FeatureGrid(props: FeatureGridProps) -> Element {
    let columns = props.columns.clamp(2, 4).to_string();
    let variant = props.variant.as_str();
    let columns_class = format!("ui-feature-grid--columns-{columns}");
    let variant_class = format!("ui-feature-grid--{variant}");
    let class = compose([
        Some("ui-feature-grid"),
        Some(columns_class.as_str()),
        Some(variant_class.as_str()),
        props.class.as_deref(),
    ]);

    rsx! {
        ul {
            class,
            "data-columns": columns,
            "data-slot": "feature-grid",
            "data-variant": variant,
            role: "list",
            ..props.attributes,
            {props.children}
        }
    }
}

/// Props for [`FeatureGridItem`].
#[derive(Props, Clone, PartialEq)]
pub struct FeatureGridItemProps {
    /// Feature title.
    pub title: Element,
    /// Supporting sentence under the title.
    pub description: Option<Element>,
    /// Turns the title into a link. In the card variant the whole card becomes the target.
    #[props(into)]
    pub href: Option<String>,
    /// Decorative icon above the title. Takes precedence over `index`.
    pub icon: Option<Element>,
    /// Decorative index such as "01" above the title.
    pub index: Option<Element>,
    /// Heading level for the title. Defaults to 3; values outside 1-6 clamp.
    pub heading_level: Option<i64>,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<li>` or global attribute.
    #[props(extends = GlobalAttributes, extends = li)]
    pub attributes: Vec<Attribute>,
    /// Extra content under the description, such as secondary links.
    pub children: Element,
}

/// One feature inside [`FeatureGrid`]. Icon and index markers are decorative.
#[component]
pub fn FeatureGridItem(props: FeatureGridItemProps) -> Element {
    let class = compose([Some("ui-feature-grid__item"), props.class.as_deref()]);
    let icon = optional(props.icon.as_ref());
    let index = if icon.is_none() {
        optional(props.index.as_ref())
    } else {
        None
    };
    let description = optional(props.description.as_ref());
    let title_content = match props.href.clone() {
        Some(href) => rsx! {
            a { class: "ui-feature-grid__link", "data-slot": "feature-grid-link", href, {props.title.clone()} }
        },
        None => props.title.clone(),
    };
    let title = heading(
        heading_level(props.heading_level, 3),
        vec![
            attr("class", "ui-feature-grid__title"),
            attr("data-slot", "feature-grid-title"),
        ],
        title_content,
    );
    let has_body = has_content(&props.children);

    rsx! {
        li { class, "data-slot": "feature-grid-item", ..props.attributes,
            if let Some(icon) = icon {
                span { aria_hidden: "true", class: "ui-feature-grid__icon", "data-slot": "feature-grid-icon", {icon} }
            }
            if let Some(index) = index {
                span { aria_hidden: "true", class: "ui-feature-grid__index", "data-slot": "feature-grid-index", {index} }
            }
            {title}
            if let Some(description) = description {
                p { class: "ui-feature-grid__description", "data-slot": "feature-grid-description", {description} }
            }
            if has_body {
                div { class: "ui-feature-grid__body", "data-slot": "feature-grid-body", {props.children} }
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::steps_start;

    #[test]
    fn steps_start_falls_back_outside_the_range() {
        assert_eq!(steps_start(None), 1);
        assert_eq!(steps_start(Some(3)), 3);
        assert_eq!(steps_start(Some(-2)), -2);
        assert_eq!(steps_start(Some(1_000_000)), 1_000_000);
        assert_eq!(steps_start(Some(1_000_001)), 1);
        assert_eq!(steps_start(Some(i64::MIN)), 1);
    }
}
