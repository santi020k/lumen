//! A vertical map of changes within an image, document or file.

use std::ops::Range;
use std::rc::Rc;

use gpui_kit::base::A11yDisabledExt as _;
use gpui_kit::component::{ActiveTheme as _, StyledExt as _, tooltip::Tooltip};
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::{
    App, ElementId, FocusHandle, Hsla, InteractiveElement as _, IntoElement, Orientation,
    ParentElement as _, RenderOnce, Role, SharedString, StatefulInteractiveElement as _,
    StyleRefinement, Styled, TestSupportExt as _, Window, div, px, relative,
};

use super::non_blank;

fn clipped(span: &Range<f32>) -> Option<Range<f32>> {
    (span.start.is_finite() && span.end.is_finite() && span.start <= span.end)
        .then(|| span.start.clamp(0., 1.)..span.end.clamp(0., 1.))
}

/// A changed region. Its accessible name also appears as the marker's tooltip.
#[derive(Clone, Debug)]
pub struct ChangeMarker {
    span: Range<f32>,
    label: SharedString,
}

impl ChangeMarker {
    /// Fractions of the full content height, from the top (0) to the bottom (1).
    /// Equal endpoints mark a single location. Blank labels default to “Change 1” and so on.
    pub fn new(span: Range<f32>, label: impl Into<SharedString>) -> Self {
        Self {
            span,
            label: label.into(),
        }
    }
}

type Select = Rc<dyn Fn(&usize, &mut Window, &mut App)>;

/// A controlled vertical list of jump targets. The rail fills its parent's height and defaults
/// to 18 pixels wide. Use `Styled` to adjust its size. The host owns scrolling and selection.
///
/// Tab enters the selected marker or the first one. Up, Down, Home and End move focus and
/// request a jump. Click, Enter or Space jumps again, even to the current marker.
/// The key context is `LumenChangeMinimap`. Without a handler the map is read-only.
///
/// ```no_run
/// # use lumen_gpui::{ChangeMarker, ChangeMinimap};
/// let rail = ChangeMinimap::new("changes", [
///     ChangeMarker::new(0.08..0.12, "Header"),
///     ChangeMarker::new(0.82..0.90, "Footer"),
/// ])
/// .viewport(0.0..0.25)
/// .selected(0)
/// .on_select(|index, _, _| println!("Jump to {index}"));
/// ```
#[derive(IntoElement)]
pub struct ChangeMinimap {
    id: ElementId,
    label: SharedString,
    markers: Vec<(usize, ChangeMarker)>,
    selected: Option<usize>,
    viewport: Option<Range<f32>>,
    color: Option<Hsla>,
    select: Option<Select>,
    style: StyleRefinement,
}

impl ChangeMinimap {
    /// Supply markers in reading order. Ranges are clamped to 0–1. Reversed or non-finite
    /// ranges are skipped without renumbering the remaining markers.
    pub fn new(id: impl Into<ElementId>, markers: impl IntoIterator<Item = ChangeMarker>) -> Self {
        let markers = markers
            .into_iter()
            .enumerate()
            .filter_map(|(index, mut marker)| {
                marker.span = clipped(&marker.span)?;
                Some((index, marker))
            })
            .collect();
        Self {
            id: id.into(),
            label: "Changes".into(),
            markers,
            selected: None,
            viewport: None,
            color: None,
            select: None,
            style: StyleRefinement::default(),
        }
    }

    /// Names the group of changes.
    #[must_use]
    pub fn aria_label(mut self, label: impl Into<SharedString>) -> Self {
        if let Some(label) = non_blank(label) {
            self.label = label;
        }
        self
    }

    /// Highlights the marker at this zero-based source index, or none.
    #[must_use]
    pub fn selected(mut self, index: impl Into<Option<usize>>) -> Self {
        self.selected = index.into();
        self
    }

    /// Shows the visible fraction of the document behind the markers. Pass `None` while
    /// waiting for layout. Empty, reversed and non-finite viewports are hidden.
    #[must_use]
    pub fn viewport(mut self, span: impl Into<Option<Range<f32>>>) -> Self {
        self.viewport = span
            .into()
            .as_ref()
            .and_then(clipped)
            .filter(|s| !s.is_empty());
        self
    }

    /// Uses a custom marker color in place of the theme's primary color.
    #[must_use]
    pub fn marker_color(mut self, color: impl Into<Hsla>) -> Self {
        self.color = Some(color.into());
        self
    }

    /// Requests a jump by zero-based source index. Return the selection through
    /// [`selected`](Self::selected) on the next render.
    #[must_use]
    pub fn on_select(mut self, handler: impl Fn(&usize, &mut Window, &mut App) + 'static) -> Self {
        self.select = Some(Rc::new(handler));
        self
    }

    fn navigation(&self, window: &mut Window, cx: &mut App) -> (Option<Rc<Navigation>>, usize) {
        let Some(select) = self.select.as_ref().filter(|_| !self.markers.is_empty()) else {
            return (None, 0);
        };
        let targets: Vec<_> = window.with_id(self.id.clone(), |window| {
            self.markers
                .iter()
                .map(|(index, _)| {
                    let focus = window
                        .use_keyed_state(*index, cx, |_, cx| cx.focus_handle())
                        .read(cx)
                        .clone();
                    (*index, focus)
                })
                .collect()
        });
        let entry = targets
            .iter()
            .position(|(_, focus)| focus.is_focused(window))
            .or_else(|| {
                targets
                    .iter()
                    .position(|(index, _)| Some(*index) == self.selected)
            })
            .unwrap_or(0);
        let navigation = Navigation {
            targets,
            select: select.clone(),
        };
        (Some(Rc::new(navigation)), entry)
    }
}

impl Styled for ChangeMinimap {
    fn style(&mut self) -> &mut StyleRefinement {
        &mut self.style
    }
}

struct Navigation {
    targets: Vec<(usize, FocusHandle)>,
    select: Select,
}

impl Navigation {
    fn jump(&self, position: usize, window: &mut Window, cx: &mut App) {
        let (index, focus) = &self.targets[position];
        focus.focus(window, cx);
        (self.select)(index, window, cx);
    }

    fn key(&self, position: usize, key: &str, window: &mut Window, cx: &mut App) {
        let last = self.targets.len() - 1;
        let next = match key {
            "up" => position.saturating_sub(1),
            "down" => (position + 1).min(last),
            "home" => 0,
            "end" => last,
            _ => return,
        };
        cx.stop_propagation();
        if next != position {
            self.jump(next, window, cx);
        }
    }
}

impl RenderOnce for ChangeMinimap {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let total = self.markers.len();
        let (navigation, entry) = self.navigation(window, cx);
        let theme = cx.theme();
        let color = self.color.unwrap_or(theme.primary);
        let ring = if color == theme.ring {
            theme.primary_foreground
        } else {
            theme.ring
        };
        let rail = div()
            .id(self.id)
            .test_support()
            .key_context("LumenChangeMinimap")
            .role(Role::ListBox)
            .aria_orientation(Orientation::Vertical)
            .aria_label(self.label)
            .relative()
            .w(px(18.))
            .h_full()
            .flex_none()
            .overflow_hidden()
            .bg(theme.muted)
            .refine_style(&self.style)
            .children(self.viewport.map(|span| {
                div()
                    .id("viewport")
                    .test_support()
                    .absolute()
                    .left_0()
                    .w_full()
                    .top(relative(span.start))
                    .h(relative(span.end - span.start))
                    .bg(theme.border)
            }));
        let disabled = navigation.is_none();
        rail.children(
            self.markers
                .into_iter()
                .enumerate()
                .map(|(position, (index, marker))| {
                    let label = non_blank(marker.label)
                        .unwrap_or_else(|| format!("Change {}", index + 1).into());
                    let selected = self.selected == Some(index);
                    let inset = px(if selected { 1. } else { 2. });
                    let span = marker.span;
                    div()
                        .id(index)
                        .test_support()
                        .role(Role::ListBoxOption)
                        .aria_label(label.clone())
                        .aria_selected(selected)
                        .aria_position_in_set(position + 1)
                        .aria_size_of_set(total)
                        .absolute()
                        .left(inset)
                        .right(inset)
                        // Expand small targets toward the center so even the last row stays clickable.
                        .map(|d| {
                            if span.start < 0.5 {
                                d.top(relative(span.start))
                            } else {
                                d.bottom(relative(1. - span.end))
                            }
                        })
                        .h(relative(span.end - span.start))
                        .min_h(px(6.))
                        .rounded_sm()
                        .bg(color)
                        .opacity(if selected { 1. } else { 0.55 })
                        .when_some(navigation.clone(), |item, nav| {
                            let keyboard = nav.clone();
                            item.track_focus(&nav.targets[position].1)
                                .tab_index(0)
                                .tab_stop(entry == position)
                                .cursor_pointer()
                                .block_mouse_except_scroll()
                                .hover(|s| s.opacity(1.))
                                .focus_visible(move |s| s.opacity(1.).border_1().border_color(ring))
                                .tooltip(move |window, cx| {
                                    Tooltip::new(label.clone()).build(window, cx)
                                })
                                .on_key_down(move |event, window, cx| {
                                    if !event.keystroke.modifiers.modified() {
                                        keyboard.key(position, &event.keystroke.key, window, cx);
                                    }
                                })
                                .on_click(move |_, window, cx| nav.jump(position, window, cx))
                        })
                        .a11y_disabled(disabled)
                }),
        )
        .a11y_disabled(disabled)
    }
}
