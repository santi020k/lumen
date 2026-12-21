//! A controlled picker for one frame in an ordered sequence.

use std::cell::Cell;
use std::rc::Rc;

use gpui_kit::base::{A11yDisabledExt as _, LayoutDirection};
use gpui_kit::component::{ActiveTheme as _, Theme, h_flex};
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::{
    AnyElement, App, Div, ElementId, FocusHandle, InteractiveElement as _, IntoElement,
    Orientation, ParentElement as _, Pixels, RenderOnce, Role, ScrollHandle, SharedString,
    StatefulInteractiveElement as _, Styled, TestSupportExt as _, Window, div, px,
};

use super::non_blank;

/// A noninteractive thumbnail and its accessible name, such as "Frame 4 at 120 ms".
pub struct FilmstripItem {
    label: SharedString,
    media: AnyElement,
    disabled: bool,
}

impl FilmstripItem {
    /// Supply a thumbnail sized to its parent. Blank names fall back to the frame number.
    pub fn new(label: impl Into<SharedString>, media: impl IntoElement) -> Self {
        Self {
            label: label.into(),
            media: media.into_any_element(),
            disabled: false,
        }
    }

    /// Keep the frame visible but skip it during navigation and selection.
    #[must_use]
    pub const fn disabled(mut self, disabled: bool) -> Self {
        self.disabled = disabled;
        self
    }
}

type Change = Rc<dyn Fn(&usize, &mut Window, &mut App)>;

/// A horizontal, single-selection list of frames. The caller owns the zero-based index.
///
/// Tab enters the strip once. Left and Right select adjacent available frames in reading
/// order. Home and End jump to the first and last available frames. Enter or Space selects
/// the focused frame. A new external selection scrolls into view without taking focus.
/// Scope application shortcuts with the `LumenFilmstrip` key context.
///
/// ```no_run
/// # use gpui_kit::{Styled as _, div};
/// # use lumen_gpui::{Filmstrip, FilmstripItem};
/// let frames = Filmstrip::new("frames")
///     .aria_label("Animation frames")
///     .items([
///         FilmstripItem::new("Start", div().size_full()),
///         FilmstripItem::new("Finish", div().size_full()),
///     ])
///     .selected(0)
///     .on_change(|index, _, _| println!("Requested frame {index}"));
/// ```
#[derive(IntoElement)]
pub struct Filmstrip {
    id: ElementId,
    label: SharedString,
    items: Vec<FilmstripItem>,
    selected: Option<usize>,
    width: Pixels,
    height: Pixels,
    on_change: Option<Change>,
}

impl Filmstrip {
    /// Give linked strips distinct, stable IDs so each retains its own focus and scroll state.
    pub fn new(id: impl Into<ElementId>) -> Self {
        Self {
            id: id.into(),
            label: "Frames".into(),
            items: Vec::new(),
            selected: None,
            width: px(72.),
            height: px(45.),
            on_change: None,
        }
    }

    /// Names the sequence for assistive technology.
    #[must_use]
    pub fn aria_label(mut self, label: impl Into<SharedString>) -> Self {
        if let Some(label) = non_blank(label) {
            self.label = label;
        }
        self
    }

    /// Appends frames in sequence order.
    #[must_use]
    pub fn items(mut self, items: impl IntoIterator<Item = FilmstripItem>) -> Self {
        self.items.extend(items);
        self
    }

    /// Sets the size of each thumbnail. Defaults to 72 by 45 pixels.
    /// Non-finite or nonpositive dimensions leave the current size in place.
    #[must_use]
    pub fn thumbnail_size(mut self, width: Pixels, height: Pixels) -> Self {
        if [width, height]
            .into_iter()
            .all(|n| f32::from(n).is_finite() && n > px(0.))
        {
            self.width = width;
            self.height = height;
        }
        self
    }

    /// Select a zero-based frame. `None` and out-of-range indices leave all frames unselected.
    #[must_use]
    pub fn selected(mut self, index: impl Into<Option<usize>>) -> Self {
        self.selected = index.into();
        self
    }

    /// Requests a different frame. Without a handler all frames are disabled.
    #[must_use]
    pub fn on_change(mut self, handler: impl Fn(&usize, &mut Window, &mut App) + 'static) -> Self {
        self.on_change = Some(Rc::new(handler));
        self
    }

    fn focus_handles(&self, window: &mut Window, cx: &mut App) -> Vec<Option<FocusHandle>> {
        window.with_id(self.id.clone(), |window| {
            self.items
                .iter()
                .enumerate()
                .map(|(i, item)| {
                    (!item.disabled && self.on_change.is_some()).then(|| {
                        window
                            .use_keyed_state(i, cx, |_, cx| cx.focus_handle())
                            .read(cx)
                            .clone()
                    })
                })
                .collect()
        })
    }
}

#[derive(Default)]
struct Viewport {
    scroll: ScrollHandle,
    selected: Cell<Option<usize>>,
    focused: Cell<Option<usize>>,
}

impl Viewport {
    // Reveal transitions only. A refresh must not undo a user's manual scroll.
    fn reveal(&self, selected: Option<usize>, focused: Option<usize>) {
        let selection_changed = self.selected.replace(selected) != selected;
        let focus_changed = self.focused.replace(focused) != focused;
        let target = selected
            .filter(|_| selection_changed)
            .or_else(|| focused.filter(|_| focus_changed));
        if let Some(index) = target {
            self.scroll.scroll_to_item(index);
        }
    }
}

struct Navigation {
    focus: Vec<Option<FocusHandle>>,
    selected: Option<usize>,
    rtl: bool,
    on_change: Option<Change>,
}

impl Navigation {
    fn select(&self, index: usize, window: &mut Window, cx: &mut App) {
        if let Some(handle) = &self.focus[index] {
            handle.focus(window, cx);
            if self.selected != Some(index)
                && let Some(change) = &self.on_change
            {
                change(&index, window, cx);
            }
        }
    }

    fn key(&self, index: usize, key: &str, window: &mut Window, cx: &mut App) {
        let enabled = |&i: &usize| self.focus[i].is_some();
        let end = self.focus.len();
        let target = match key {
            "home" => (0..end).find(enabled),
            "end" => (0..end).rev().find(enabled),
            "left" | "right" if (key == "left") != self.rtl => (0..index).rev().find(enabled),
            "left" | "right" => (index + 1..end).find(enabled),
            _ => return,
        };
        cx.stop_propagation();
        window.prevent_default();
        if let Some(target) = target {
            self.select(target, window, cx);
        }
    }
}

// Keep selection distinct from the focus ring, even without color.
fn selection_marker(theme: &Theme) -> Div {
    div()
        .absolute()
        .bottom(px(2.))
        .right(px(2.))
        .size(px(8.))
        .rounded_full()
        .bg(theme.primary)
        .border_1()
        .border_color(theme.primary_foreground)
}

impl RenderOnce for Filmstrip {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let total = self.items.len();
        let selected = self.selected.filter(|&index| index < total);
        let rtl = LayoutDirection::global(cx).is_rtl();
        let focus = self.focus_handles(window, cx);
        let focused = focus
            .iter()
            .position(|handle| handle.as_ref().is_some_and(|f| f.is_focused(window)));
        let entry = focused
            .or_else(|| selected.filter(|&i| focus[i].is_some()))
            .or_else(|| focus.iter().position(Option::is_some));
        let nav = Rc::new(Navigation {
            focus,
            selected,
            rtl,
            on_change: self.on_change,
        });
        let state = window.use_keyed_state(self.id.clone(), cx, |_, _| Viewport::default());
        let viewport = state.read(cx);
        // ScrollHandle addresses physical children. Reverse them explicitly in RTL so
        // overflow is always reachable with GPUI's negative horizontal scroll offsets.
        let physical = |i| if rtl { total - 1 - i } else { i };
        let anchor = selected.or(entry).or((total > 0).then_some(0));
        viewport.reveal(anchor.map(physical), focused.map(physical));
        let theme = cx.theme();
        let (ring, hover) = (theme.foreground, theme.primary_hover);
        let mut thumbnails = Vec::with_capacity(total);
        for (index, item) in self.items.into_iter().enumerate() {
            let active = selected == Some(index);
            let disabled = nav.focus[index].is_none();
            let label =
                non_blank(item.label).unwrap_or_else(|| format!("Frame {}", index + 1).into());
            let thumbnail = div()
                .id(index)
                .test_support()
                .role(Role::ListBoxOption)
                .aria_label(label)
                .aria_selected(active)
                .aria_position_in_set(index + 1)
                .aria_size_of_set(total)
                .relative()
                .flex_none()
                .w(self.width)
                .h(self.height)
                .when(rtl && index + 1 == total, Styled::ml_auto)
                .rounded_sm()
                .overflow_hidden()
                .bg(theme.muted)
                .border_2()
                .border_color(if active { theme.primary } else { theme.border })
                .when(item.disabled, |d| d.opacity(0.5))
                .when_some(nav.focus[index].as_ref(), |d, focus| {
                    let keys = nav.clone();
                    let click = nav.clone();
                    d.track_focus(focus)
                        .tab_index(0)
                        .tab_stop(entry == Some(index))
                        .cursor_pointer()
                        .hover(move |s| s.border_color(hover))
                        .focus_visible(move |s| s.border_color(ring))
                        .on_key_down(move |event, window, cx| {
                            if !event.keystroke.modifiers.modified() && !window.default_prevented()
                            {
                                keys.key(index, &event.keystroke.key, window, cx);
                            }
                        })
                        .on_click(move |_, window, cx| click.select(index, window, cx))
                })
                .child(item.media)
                .children(active.then(|| selection_marker(theme)))
                .a11y_disabled(disabled);
            thumbnails.push(thumbnail);
        }
        if rtl {
            thumbnails.reverse();
        }
        h_flex()
            .id(self.id)
            .test_support()
            .key_context("LumenFilmstrip")
            .role(Role::ListBox)
            .aria_orientation(Orientation::Horizontal)
            .aria_label(self.label)
            .w_full()
            .min_w_0()
            .flex_none()
            .gap_1()
            .overflow_x_scroll()
            .restrict_scroll_to_axis()
            .track_scroll(&viewport.scroll)
            .children(thumbnails)
            .a11y_disabled(entry.is_none())
    }
}
