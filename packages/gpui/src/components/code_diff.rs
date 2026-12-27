//! A virtualized, unified code diff with application-supplied hunks and inline edits.

use std::ops::Range;
use std::rc::Rc;

use gpui::prelude::FluentBuilder as _;
use gpui::{
    AccessibleAction, AnyElement, App, ElementId, HighlightStyle, InteractiveElement as _,
    IntoElement, ListAlignment, ListOffset, ListState, MouseButton, ParentElement as _, Pixels,
    RenderOnce, Role, SharedString, StatefulInteractiveElement as _, Styled as _, StyledText,
    Window, div, list, px, transparent_black,
};
use gpui_base::TestSupportExt as _;
use gpui_component::{ActiveTheme as _, Theme, h_flex};

use super::non_blank;

const LINE_HEIGHT: f32 = 20.;
const MAX_LINE_BYTES: usize = 2_000;

type CustomRow = Box<dyn Fn(&mut Window, &mut App) -> AnyElement>;

enum Kind {
    Hunk,
    Context,
    Added,
    Removed,
    Custom(CustomRow),
}

/// One row of a unified diff. Line numbers are one-based. Use `None` to leave a number blank.
///
/// Build a line in reading order with [`text`](Self::text) and [`changed`](Self::changed).
/// The view expands tabs to four spaces and caps each displayed line at 2,000 UTF-8 bytes
/// plus an ellipsis. Keep the original source in the application.
pub struct CodeDiffRow {
    kind: Kind,
    old: Option<u32>,
    new: Option<u32>,
    text: String,
    changes: Vec<Range<usize>>,
    truncated: bool,
    label: Option<SharedString>,
}

impl CodeDiffRow {
    fn new(kind: Kind, old: Option<u32>, new: Option<u32>) -> Self {
        Self {
            kind,
            old,
            new,
            text: String::new(),
            changes: Vec::new(),
            truncated: false,
            label: None,
        }
    }

    /// A section header such as `@@ -12,7 +12,9 @@`.
    pub fn hunk(header: impl AsRef<str>) -> Self {
        Self::new(Kind::Hunk, None, None).text(header)
    }

    /// An unchanged line with numbers from both revisions.
    pub fn context(old: impl Into<Option<u32>>, new: impl Into<Option<u32>>) -> Self {
        Self::new(Kind::Context, old.into(), new.into())
    }

    /// A new line, numbered in the revised file.
    pub fn added(number: impl Into<Option<u32>>) -> Self {
        Self::new(Kind::Added, None, number.into())
    }

    /// A deleted line, numbered in the original file.
    pub fn removed(number: impl Into<Option<u32>>) -> Self {
        Self::new(Kind::Removed, number.into(), None)
    }

    /// A named, variable-height preview that scrolls with the code. The list calls `render`
    /// during layout near the viewport. Keep file loading and other side effects outside it.
    pub fn custom<E: IntoElement>(
        label: impl Into<SharedString>,
        render: impl Fn(&mut Window, &mut App) -> E + 'static,
    ) -> Self {
        let row = Box::new(move |window: &mut Window, cx: &mut App| {
            render(window, cx).into_any_element()
        });
        Self::new(Kind::Custom(row), None, None).aria_label(label)
    }

    /// Appends plain text to a line or header.
    #[must_use]
    pub fn text(mut self, text: impl AsRef<str>) -> Self {
        self.append(text.as_ref(), false);
        self
    }

    /// Appends a highlighted part of a line. Ranges follow the expanded UTF-8 text.
    #[must_use]
    pub fn changed(mut self, text: impl AsRef<str>) -> Self {
        self.append(text.as_ref(), true);
        self
    }

    /// Replaces the spoken line description, for example with a localized description.
    #[must_use]
    pub fn aria_label(mut self, label: impl Into<SharedString>) -> Self {
        self.label = non_blank(label);
        self
    }

    fn append(&mut self, text: &str, changed: bool) {
        if self.truncated || matches!(self.kind, Kind::Custom(_)) {
            return;
        }
        let start = self.text.len();
        for ch in text.chars() {
            let mut buffer = [0; 4];
            let piece = match ch {
                '\t' => "    ",
                '\n' | '\r' => " ",
                _ => ch.encode_utf8(&mut buffer),
            };
            if self.text.len() + piece.len() > MAX_LINE_BYTES {
                self.truncated = true;
                break;
            }
            self.text.push_str(piece);
        }
        let end = self.text.len();
        if changed && end > start {
            if let Some(last) = self.changes.last_mut()
                && last.end == start
            {
                last.end = end;
            } else {
                self.changes.push(start..end);
            }
        }
        if self.truncated {
            self.text.push('…');
        }
    }

    fn description(&self) -> SharedString {
        if let Some(label) = &self.label {
            return label.clone();
        }
        let number = |n: Option<u32>| n.map_or_else(String::new, |n| format!(" {n}"));
        let prefix = match self.kind {
            Kind::Custom(_) => return "Preview".into(),
            Kind::Hunk if self.text.trim().is_empty() => return "Hunk".into(),
            Kind::Hunk => return self.text.clone().into(),
            Kind::Added => format!("Added{}", number(self.new)),
            Kind::Removed => format!("Removed{}", number(self.old)),
            Kind::Context => format!("Original{}, revised{}", number(self.old), number(self.new)),
        };
        if self.text.is_empty() {
            return format!("{prefix} · blank line").into();
        }
        format!("{prefix} · {}", self.text).into()
    }

    fn content(&self, gutter: Pixels, window: &mut Window, cx: &mut App) -> AnyElement {
        match &self.kind {
            Kind::Custom(render) => render(window, cx),
            Kind::Hunk => {
                let theme = cx.theme();
                h_flex()
                    .w_full()
                    .h(px(28.))
                    .px_3()
                    .mt_2()
                    .bg(theme.muted)
                    .border_y_1()
                    .border_color(theme.border)
                    .font_family(theme.mono_font_family.clone())
                    .text_xs()
                    .text_color(theme.muted_foreground)
                    .child(div().min_w_0().truncate().child(self.text.clone()))
                    .into_any_element()
            }
            _ => self.line(gutter, cx.theme()),
        }
    }

    fn line(&self, gutter: Pixels, theme: &Theme) -> AnyElement {
        let (sign, accent) = match self.kind {
            Kind::Added => ("+", Some(theme.success)),
            Kind::Removed => ("−", Some(theme.danger)),
            _ => ("", None),
        };
        let mark = accent.unwrap_or(theme.primary).opacity(0.34);
        let highlights = self.changes.iter().cloned().map(|range| {
            (
                range,
                HighlightStyle {
                    background_color: Some(mark),
                    ..HighlightStyle::default()
                },
            )
        });
        let number = |n: Option<u32>| {
            div()
                .w(gutter)
                .flex_none()
                .pr_2()
                .text_right()
                .text_color(theme.muted_foreground)
                .child(n.map_or_else(String::new, |n| n.to_string()))
        };
        let text = if self.text.is_empty() {
            " ".to_owned()
        } else {
            self.text.clone()
        };
        h_flex()
            .w_full()
            .min_h(px(LINE_HEIGHT))
            .items_start()
            .when_some(accent, |row, color| row.bg(color.opacity(0.12)))
            .font_family(theme.mono_font_family.clone())
            .text_xs()
            .line_height(px(LINE_HEIGHT))
            .child(number(self.old))
            .child(number(self.new))
            .child(
                div()
                    .w(px(18.))
                    .flex_none()
                    .text_color(accent.unwrap_or(theme.muted_foreground))
                    .child(sign),
            )
            .child(
                div()
                    .flex_1()
                    .min_w_0()
                    .pr_6()
                    .text_color(theme.foreground)
                    .child(StyledText::new(text).with_highlights(highlights)),
            )
            .into_any_element()
    }
}

/// The rows and scroll position of one file. Keep the state in your view and replace it when
/// the diff changes. Clones share the same content, measurements and scroll position.
#[derive(Clone)]
pub struct CodeDiffState {
    rows: Rc<Vec<CodeDiffRow>>,
    list: ListState,
    gutter: Pixels,
}

impl CodeDiffState {
    /// Takes rows in document order. Rendering and measuring are limited to the viewport
    /// and a small buffer on either side.
    pub fn new(rows: impl IntoIterator<Item = CodeDiffRow>) -> Self {
        let rows: Vec<_> = rows.into_iter().collect();
        let wide = rows.iter().any(|row| row.old.max(row.new) > Some(99_999));
        Self {
            list: ListState::new(rows.len(), ListAlignment::Top, px(800.)),
            rows: Rc::new(rows),
            gutter: px(if wide { 88. } else { 48. }),
        }
    }
}

/// A read-only code comparison. Give the parent a definite width and height. Tab focuses
/// the list, the vertical arrows scroll by one line and Page Up and Page Down by a page.
/// Home and End move to the first and last rows.
///
/// ```no_run
/// use lumen_gpui::{CodeDiff, CodeDiffRow, CodeDiffState};
///
/// let diff = CodeDiffState::new([
///     CodeDiffRow::hunk("@@ -1,2 +1,2 @@"),
///     CodeDiffRow::context(1, 1).text("fn main() {"),
///     CodeDiffRow::removed(2).text("    run(").changed("1").text(");"),
///     CodeDiffRow::added(2).text("    run(").changed("2").text(");"),
/// ]);
/// let view = CodeDiff::new("patch", &diff).aria_label("Changes in main.rs");
/// ```
#[derive(IntoElement)]
pub struct CodeDiff {
    id: ElementId,
    state: CodeDiffState,
    label: SharedString,
}

impl CodeDiff {
    /// Displays a diff with a stable, unique ID.
    pub fn new(id: impl Into<ElementId>, state: &CodeDiffState) -> Self {
        Self {
            id: id.into(),
            state: state.clone(),
            label: "Code changes".into(),
        }
    }

    /// Names the list for assistive technology.
    #[must_use]
    pub fn aria_label(mut self, label: impl Into<SharedString>) -> Self {
        if let Some(label) = non_blank(label) {
            self.label = label;
        }
        self
    }
}

fn page_height(list: &ListState) -> Pixels {
    (list.viewport_bounds().size.height - px(LINE_HEIGHT)).max(px(LINE_HEIGHT))
}

impl RenderOnce for CodeDiff {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let focus = window
            .use_keyed_state(self.id.clone(), cx, |_, cx| {
                cx.focus_handle().tab_stop(true)
            })
            .read(cx)
            .clone();
        let CodeDiffState {
            rows,
            list: state,
            gutter,
        } = self.state;
        let (keys, up, down) = (state.clone(), state.clone(), state.clone());
        let ring = cx.theme().ring;
        div()
            .id(self.id)
            .test_support()
            .key_context("LumenCodeDiff")
            .role(Role::List)
            .aria_label(self.label)
            .track_focus(&focus)
            .size_full()
            .overflow_hidden()
            .border_1()
            .border_color(transparent_black())
            .focus_visible(move |s| s.border_color(ring))
            .on_mouse_down(MouseButton::Left, move |_, window, cx| {
                focus.focus(window, cx);
            })
            .on_key_down(move |event, window, cx| {
                if event.keystroke.modifiers.modified() {
                    return;
                }
                match event.keystroke.key.as_str() {
                    "up" => keys.scroll_by(px(-LINE_HEIGHT)),
                    "down" => keys.scroll_by(px(LINE_HEIGHT)),
                    "pageup" => keys.scroll_by(-page_height(&keys)),
                    "pagedown" => keys.scroll_by(page_height(&keys)),
                    "home" => keys.scroll_to(ListOffset::default()),
                    "end" => keys.scroll_to_end(),
                    _ => return,
                }
                cx.stop_propagation();
                window.prevent_default();
                window.refresh();
            })
            .on_a11y_action(AccessibleAction::ScrollUp, move |_, window, _| {
                up.scroll_by(-page_height(&up));
                window.refresh();
            })
            .on_a11y_action(AccessibleAction::ScrollDown, move |_, window, _| {
                down.scroll_by(page_height(&down));
                window.refresh();
            })
            .child(
                list(state, move |i, window, cx| {
                    let row = &rows[i];
                    div()
                        .id(("row", i))
                        .test_support()
                        .role(Role::ListItem)
                        .aria_position_in_set(i + 1)
                        .aria_size_of_set(rows.len())
                        .aria_label(row.description())
                        .w_full()
                        .child(row.content(gutter, window, cx))
                        .into_any_element()
                })
                .size_full()
                .pb_6(),
            )
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn expansion_keeps_adjacent_changes_on_utf8_boundaries() {
        let row = CodeDiffRow::added(1)
            .text("\tlet x = ")
            .changed("é")
            .changed("🍋")
            .text(";")
            .changed("\t終");
        assert_eq!(row.text, "    let x = é🍋;    終");
        assert_eq!(row.changes, [12..18, 19..26]);
        assert_eq!(&row.text[row.changes[0].clone()], "é🍋");
        assert_eq!(&row.text[row.changes[1].clone()], "    終");
    }

    #[test]
    fn huge_lines_stop_at_a_complete_character_and_never_mark_the_ellipsis() {
        let row = CodeDiffRow::removed(None)
            .text("x".repeat(MAX_LINE_BYTES - 3))
            .changed("é")
            .changed("🍋".repeat(100_000))
            .text("discarded");
        assert!(row.text.ends_with("é…"));
        assert_eq!(row.changes.len(), 1);
        assert_eq!(row.changes[0], MAX_LINE_BYTES - 3..MAX_LINE_BYTES - 1);
        let exact = CodeDiffRow::added(None).changed("x".repeat(MAX_LINE_BYTES));
        assert_eq!(exact.text.len(), MAX_LINE_BYTES);
        assert!(!exact.truncated);
        let longer = exact.changed("\t");
        assert_eq!(longer.text.len(), MAX_LINE_BYTES + '…'.len_utf8());
        assert_eq!(longer.changes.len(), 1);
        assert_eq!(longer.changes[0], 0..MAX_LINE_BYTES);
    }
}
