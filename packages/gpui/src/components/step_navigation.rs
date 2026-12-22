//! Compact navigation through an ordered collection.

use std::rc::Rc;

use gpui_kit::assets::IconName;
use gpui_kit::base::{LayoutDirection, LogicalStyledExt as _};
use gpui_kit::component::{h_flex, live_region::LiveRegion};
use gpui_kit::{
    AnyElement, App, ElementId, InteractiveElement as _, IntoElement, ParentElement as _,
    RenderOnce, Role, SharedString, StatefulInteractiveElement as _, Styled as _,
    TestSupportExt as _, Window,
};

use super::{Button, ButtonSize, ButtonVariant, non_blank};

type ChangeHandler = Rc<dyn Fn(&usize, &mut Window, &mut App)>;

/// Previous and next buttons around a live position or a custom control.
///
/// Supply the current zero-based index on each render. With no selection, Next requests the
/// first item and Previous requests the last. Once selected, navigation stops at either end.
/// Both buttons are disabled for an empty collection or without an [`on_change`](Self::on_change)
/// handler.
///
/// ```no_run
/// # use lumen_gpui::StepNavigation;
/// let frames = StepNavigation::new("frames", 2, 12)
///     .aria_label("Frames")
///     .labels("Previous frame", "Next frame")
///     .value_label("32 ms · Frame 3 of 12")
///     .on_change(|index, _, _| println!("Requested frame {index}"));
/// ```
#[derive(IntoElement)]
pub struct StepNavigation {
    id: ElementId,
    current: Option<usize>,
    total: usize,
    aria_label: SharedString,
    labels: [SharedString; 2],
    tooltips: [Option<SharedString>; 2],
    value_label: Option<SharedString>,
    center: Option<AnyElement>,
    on_change: Option<ChangeHandler>,
}

impl StepNavigation {
    /// Pass an index or `None`. An index outside the collection also means no selection.
    pub fn new(id: impl Into<ElementId>, current: impl Into<Option<usize>>, total: usize) -> Self {
        Self {
            id: id.into(),
            current: current.into().filter(|&index| index < total),
            total,
            aria_label: "Items".into(),
            labels: ["Previous item".into(), "Next item".into()],
            tooltips: [None, None],
            value_label: None,
            center: None,
            on_change: None,
        }
    }

    /// Names the group, for example `Search results`.
    #[must_use]
    pub fn aria_label(mut self, label: impl Into<SharedString>) -> Self {
        if let Some(label) = non_blank(label) {
            self.aria_label = label;
        }
        self
    }

    /// Names the two buttons for assistive technology and their default tooltips.
    #[must_use]
    pub fn labels(
        mut self,
        previous: impl Into<SharedString>,
        next: impl Into<SharedString>,
    ) -> Self {
        if let Some(label) = non_blank(previous) {
            self.labels[0] = label;
        }
        if let Some(label) = non_blank(next) {
            self.labels[1] = label;
        }
        self
    }

    /// Override the tooltips, for example to show shortcuts bound by the application.
    #[must_use]
    pub fn tooltips(
        mut self,
        previous: impl Into<SharedString>,
        next: impl Into<SharedString>,
    ) -> Self {
        self.tooltips = [non_blank(previous), non_blank(next)];
        self
    }

    /// Localizes the visible and announced position. Defaults to `1 of 3` or `0 of 3` before selection.
    #[must_use]
    pub fn value_label(mut self, label: impl Into<SharedString>) -> Self {
        self.value_label = non_blank(label);
        self
    }

    /// Replace the position with a custom element, such as a menu for jumping to any item.
    #[must_use]
    pub fn center(mut self, element: impl IntoElement) -> Self {
        self.center = Some(element.into_any_element());
        self
    }

    /// Reports the requested zero-based index on click, Enter or Space.
    #[must_use]
    pub fn on_change(mut self, handler: impl Fn(&usize, &mut Window, &mut App) + 'static) -> Self {
        self.on_change = Some(Rc::new(handler));
        self
    }
}

impl RenderOnce for StepNavigation {
    fn render(self, _: &mut Window, cx: &mut App) -> impl IntoElement {
        // The one-based position is also the next zero-based index.
        let position = self.current.map_or(0, |index| index + 1);
        let previous = self.current.unwrap_or(self.total).checked_sub(1);
        let next = (position < self.total).then_some(position);
        let [back, forward] = if LayoutDirection::global(cx).is_rtl() {
            [IconName::ChevronRight, IconName::ChevronLeft]
        } else {
            [IconName::ChevronLeft, IconName::ChevronRight]
        };
        let button = |id: &'static str, icon: IconName, target: Option<usize>, side: usize| {
            let label = self.labels[side].clone();
            let button = Button::new(id)
                .variant(ButtonVariant::Outline)
                .size(ButtonSize::Sm)
                .icon(icon)
                .aria_label(label.clone())
                .tooltip(self.tooltips[side].clone().unwrap_or(label));
            if let Some((index, handler)) = target.zip(self.on_change.clone()) {
                button.on_click(move |_, window, cx| handler(&index, window, cx))
            } else {
                button.disabled(true)
            }
        };
        let center = self.center.unwrap_or_else(|| {
            let text = self
                .value_label
                .unwrap_or_else(|| format!("{position} of {}", self.total).into());
            LiveRegion::new("position", text)
                .text_xs()
                .whitespace_nowrap()
                .into_any_element()
        });
        h_flex()
            .id(self.id)
            .test_support()
            .role(Role::Group)
            .aria_label(self.aria_label)
            .flex_row_dir(cx)
            .flex_none()
            .gap_1p5()
            .child(button("previous", back, previous, 0))
            .child(center)
            .child(button("next", forward, next, 1))
    }
}
