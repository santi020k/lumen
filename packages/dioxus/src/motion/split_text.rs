//! Text split into masked words or characters that rise in sequence.
// cspell:words onfocusin onvisible

use dioxus::prelude::*;

use super::shared::{
    MotionDuration, MotionSupport, graphemes, merge_style, use_motion_support, use_reveal,
};
use crate::class::compose;

/// The element a [`SplitText`] renders, lumen-react's `as` prop.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum SplitTextElement {
    /// `<div>`.
    Div,
    /// `<h1>`.
    H1,
    /// `<h2>`.
    H2,
    /// `<h3>`.
    H3,
    /// `<h4>`.
    H4,
    /// `<h5>`.
    H5,
    /// `<h6>`.
    H6,
    /// `<p>`.
    P,
    /// `<span>`.
    #[default]
    Span,
}

/// How a [`SplitText`] label is split.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum SplitTextBy {
    /// One masked item per grapheme.
    Char,
    /// One masked item per word.
    #[default]
    Word,
    /// Words grouped into rendered lines. Grouping needs browser layout, so lumen-dioxus animates
    /// each word, like lumen-react before its layout pass.
    Line,
}

impl SplitTextBy {
    /// The `data-by` value.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Char => "char",
            Self::Word => "word",
            Self::Line => "line",
        }
    }
}

/// When a [`SplitText`] animates.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum SplitTextTrigger {
    /// On first paint, with a CSS animation.
    Load,
    /// Never on its own; an ancestor reveal (such as a bound `ScrollReveal`) drives it.
    None,
    /// When it scrolls into view.
    #[default]
    Visible,
}

impl SplitTextTrigger {
    /// The `data-trigger` value.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Load => "load",
            Self::None => "none",
            Self::Visible => "visible",
        }
    }
}

/// One masked, independently animated piece of text.
#[derive(Clone, Debug, PartialEq)]
pub(crate) struct SplitTextItem<'a> {
    pub(crate) index: u32,
    pub(crate) value: &'a str,
}

/// A word keeps its items together on one line; whitespace stays outside every mask.
#[derive(Clone, Debug, PartialEq)]
pub(crate) enum SplitTextPart<'a> {
    Space(&'a str),
    Word(Vec<SplitTextItem<'a>>),
}

/// Breaking whitespace only; no-break spaces stay inside words, like `lumen-core`.
fn is_breaking_space(character: char) -> bool {
    matches!(
        character,
        '\u{20}' | '\u{1680}' | '\u{2028}' | '\u{2029}' | '\u{205f}' | '\u{3000}' | '\t'..='\r'
    ) || (('\u{2000}'..='\u{200a}').contains(&character) && character != '\u{2007}')
}

/// Appends one run of text: whitespace as-is, a word as masked items.
fn push_run<'a>(
    parts: &mut Vec<SplitTextPart<'a>>,
    run: &'a str,
    space: bool,
    by: SplitTextBy,
    next_index: &mut u32,
) {
    if run.is_empty() {
        return;
    }

    if space {
        parts.push(SplitTextPart::Space(run));
        return;
    }

    let pieces = match by {
        SplitTextBy::Char => graphemes(run),
        SplitTextBy::Word | SplitTextBy::Line => vec![run],
    };
    let items = pieces
        .into_iter()
        .map(|piece| {
            let index = *next_index;
            *next_index = next_index.saturating_add(1);
            SplitTextItem {
                index,
                value: piece,
            }
        })
        .collect();

    parts.push(SplitTextPart::Word(items));
}

/// Splits a label into words and whitespace with one linear scan, like `splitLumenText`.
/// Character splitting keeps grapheme clusters whole. Returns the parts and the item count.
pub(crate) fn split_text(
    value: &str,
    by: SplitTextBy,
    offset: u32,
) -> (Vec<SplitTextPart<'_>>, u32) {
    let mut parts = Vec::new();
    let mut next_index = offset;
    let mut start = 0;
    let mut previous_space = None;

    for (index, character) in value.char_indices() {
        let space = is_breaking_space(character);

        if let Some(previous) = previous_space
            && previous != space
        {
            push_run(
                &mut parts,
                &value[start..index],
                previous,
                by,
                &mut next_index,
            );
            start = index;
        }

        previous_space = Some(space);
    }

    if let Some(space) = previous_space {
        push_run(&mut parts, &value[start..], space, by, &mut next_index);
    }

    (parts, next_index - offset)
}

/// A positive count, or `fallback` for zero, like `normalizeLumenSplitTextCount`.
fn positive_or(value: Option<u32>, fallback: u32) -> u32 {
    value.filter(|count| *count > 0).unwrap_or(fallback)
}

/// The custom properties every adapter writes, like `lumenSplitTextStyleProperties`:
/// `--ui-split-last` is the last stagger index, and `--ui-split-max-delay` caps the total wait.
fn split_style(stagger: Option<u32>, max_delay: Option<u32>, offset: u32, count: u32) -> String {
    let last = (offset + count).saturating_sub(1).max(1);
    let stagger = positive_or(stagger, 40);

    match max_delay {
        Some(max_delay) => format!(
            "--ui-split-stagger: {stagger}ms; --ui-split-last: {last}; --ui-split-max-delay: {max_delay}ms"
        ),
        None => format!("--ui-split-stagger: {stagger}ms; --ui-split-last: {last}"),
    }
}

/// Props for [`SplitText`].
#[derive(Props, Clone, PartialEq)]
pub struct SplitTextProps {
    /// The text to split.
    #[props(into)]
    pub text: String,
    /// The root element, lumen-react's `as`.
    #[props(default)]
    pub element: SplitTextElement,
    /// Split into words or characters.
    #[props(default)]
    pub by: SplitTextBy,
    /// Transition length of each item.
    #[props(default)]
    pub duration: MotionDuration,
    /// Starting stagger index, so several runs inside one heading continue one sequence.
    #[props(into)]
    pub offset: Option<u32>,
    /// Milliseconds between items. Defaults to 40; zero also uses the default.
    #[props(into)]
    pub stagger: Option<u32>,
    /// Longest wait, in milliseconds, before the last item starts; longer runs shorten the step.
    #[props(into)]
    pub max_delay: Option<u32>,
    /// When the items animate.
    #[props(default)]
    pub trigger: SplitTextTrigger,
    /// Inline style; the stagger is appended to it.
    #[props(into)]
    pub style: Option<String>,
    /// Extra classes appended after the Lumen classes.
    #[props(into)]
    pub class: Option<String>,
    /// Any other global attribute.
    #[props(extends = GlobalAttributes)]
    pub attributes: Vec<Attribute>,
}

fn render_part(part: SplitTextPart<'_>) -> Element {
    match part {
        SplitTextPart::Space(space) => rsx! { span { "data-ui-split-value": space.to_string() } },
        SplitTextPart::Word(items) => {
            let key = items.first().map_or(0, |item| item.index);

            rsx! {
                span { key: "{key}", class: "ui-split-text__word",
                    for item in items {
                        span { key: "{item.index}", class: "ui-split-text__mask",
                            span {
                                class: "ui-split-text__item",
                                "data-ui-split-value": item.value.to_string(),
                                style: "--ui-split-index: {item.index}",
                            }
                        }
                    }
                }
            }
        }
    }
}

macro_rules! split_root {
    ($tag:ident, $props:ident, $class:ident, $style:ident, $reveal:ident, $content:ident) => {
        rsx! {
            $tag {
                class: $class,
                "data-by": $props.by.as_str(),
                "data-trigger": $props.trigger.as_str(),
                "data-ui-split-text": "",
                "data-ui-scroll-reveal-bound": $reveal.bound_attribute(),
                style: $style,
                onvisible: move |event| $reveal.on_visible(&event),
                onfocusin: move |_| $reveal.on_focus_in(),
                ..$props.attributes,
                {$content}
            }
        }
    };
}

/// Splits text into masked spans that rise in sequence; assistive technology reads one visually
/// hidden copy.
///
/// `Load` animates with CSS in browsers and webviews. `Visible` reveals through `onvisible`;
/// reduced motion shows the fragments without animation. Renderers without JavaScript, including
/// Dioxus Native, show the full text directly rather than relying on generated `attr()` content.
#[component]
pub fn SplitText(props: SplitTextProps) -> Element {
    let reveal = use_reveal(true, props.trigger == SplitTextTrigger::Visible, None);
    let support = use_motion_support();
    let offset = positive_or(props.offset, 0);
    let (parts, count) = split_text(&props.text, props.by, offset);
    let duration = props.duration.class();
    let class = compose([
        Some("ui-split-text"),
        Some(duration.as_str()),
        props.class.as_deref(),
        reveal.revealed().then_some("is-revealed"),
    ]);
    let style = merge_style(
        props.style.as_deref(),
        &split_style(props.stagger, props.max_delay, offset, count),
    );
    let label = props.text.clone();
    let content = if matches!(support(), MotionSupport::Unsupported) {
        rsx! { {label} }
    } else {
        rsx! {
            span { class: "ui-sr-only ui-split-text__label", {label} }
            span { aria_hidden: "true", class: "ui-split-text__visual",
                for part in parts {
                    {render_part(part)}
                }
            }
        }
    };

    match props.element {
        SplitTextElement::Div => split_root!(div, props, class, style, reveal, content),
        SplitTextElement::H1 => split_root!(h1, props, class, style, reveal, content),
        SplitTextElement::H2 => split_root!(h2, props, class, style, reveal, content),
        SplitTextElement::H3 => split_root!(h3, props, class, style, reveal, content),
        SplitTextElement::H4 => split_root!(h4, props, class, style, reveal, content),
        SplitTextElement::H5 => split_root!(h5, props, class, style, reveal, content),
        SplitTextElement::H6 => split_root!(h6, props, class, style, reveal, content),
        SplitTextElement::P => split_root!(p, props, class, style, reveal, content),
        SplitTextElement::Span => split_root!(span, props, class, style, reveal, content),
    }
}

#[cfg(test)]
mod tests {
    use super::{SplitTextBy, SplitTextPart, positive_or, split_text};

    fn words(parts: &[SplitTextPart<'_>]) -> Vec<Vec<(u32, String)>> {
        parts
            .iter()
            .filter_map(|part| match part {
                SplitTextPart::Word(items) => Some(
                    items
                        .iter()
                        .map(|item| (item.index, item.value.to_string()))
                        .collect(),
                ),
                SplitTextPart::Space(_) => None,
            })
            .collect()
    }

    #[test]
    fn words_split_on_breaking_whitespace_only() {
        let (parts, count) = split_text("Ship\u{a0}it  now", SplitTextBy::Word, 0);

        assert_eq!(count, 2);
        assert_eq!(parts.len(), 3);
        assert_eq!(parts[1], SplitTextPart::Space("  "));
        assert_eq!(
            words(&parts),
            vec![
                vec![(0, "Ship\u{a0}it".to_string())],
                vec![(1, "now".to_string())]
            ]
        );
    }

    #[test]
    fn characters_continue_from_the_offset() {
        let (parts, count) = split_text(" Hi e\u{301}", SplitTextBy::Char, 3);

        assert_eq!(count, 3);
        assert_eq!(parts[0], SplitTextPart::Space(" "));
        assert_eq!(
            words(&parts),
            vec![
                vec![(3, "H".to_string()), (4, "i".to_string())],
                vec![(5, "e\u{301}".to_string())]
            ]
        );
    }

    #[test]
    fn empty_text_has_no_parts() {
        let (parts, count) = split_text("", SplitTextBy::Char, 0);

        assert_eq!(parts, Vec::new());
        assert_eq!(count, 0);
    }

    #[test]
    fn counts_fall_back_when_not_positive() {
        assert_eq!(positive_or(None, 40), 40);
        assert_eq!(positive_or(Some(0), 40), 40);
        assert_eq!(positive_or(Some(12), 40), 12);
    }

    #[test]
    fn long_text_splits_linearly() {
        let text = "ab ".repeat(50_000);
        let (parts, count) = split_text(&text, SplitTextBy::Char, 0);

        assert_eq!(count, 100_000);
        assert_eq!(parts.len(), 100_000);
    }
}
