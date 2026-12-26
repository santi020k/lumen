//! `LumenFormSection` and `LumenFormActions`, like Lumen's web `FormSection` and `FormActions`.

use gpui_kit::base::LogicalStyledExt as _;
use gpui_kit::component::{ActiveTheme as _, h_flex, live_region::LiveRegion, v_flex};
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::{
    AnyElement, App, ElementId, FontWeight, InteractiveElement as _, IntoElement, ParentElement,
    RenderOnce, Role, SharedString, StatefulInteractiveElement as _, Styled as _,
    TestSupportExt as _, Window, div, px,
};

use super::non_blank;

/// Part of a form with a title and optional description. The text sits beside the fields from about
/// 640 px of width and above them in narrower forms.
///
/// ```no_run
/// # use gpui_kit::{Entity, ParentElement as _};
/// # use lumen_gpui::{Input, InputState, LumenFormSection};
/// # fn profile(name: &Entity<InputState>) -> LumenFormSection {
/// LumenFormSection::new("profile", "Profile")
///     .description("Shown to everyone in the workspace.")
///     .divider(false)
///     .child(Input::new(name).aria_label("Name"))
/// # }
/// ```
#[derive(IntoElement)]
pub struct LumenFormSection {
    id: ElementId,
    title: SharedString,
    description: Option<SharedString>,
    heading_level: usize,
    divider: bool,
    children: Vec<AnyElement>,
}

impl LumenFormSection {
    /// A section with a stable `id` and a `title` that names it.
    pub fn new(id: impl Into<ElementId>, title: impl Into<SharedString>) -> Self {
        Self {
            id: id.into(),
            title: title.into(),
            description: None,
            heading_level: 2,
            divider: true,
            children: Vec::new(),
        }
    }

    /// Supporting sentence under the title.
    #[must_use]
    pub fn description(mut self, description: impl Into<SharedString>) -> Self {
        self.description = non_blank(description);
        self
    }

    /// The title's heading level for assistive technology, from 1 to 6. Defaults to 2.
    #[must_use]
    pub fn heading_level(mut self, level: usize) -> Self {
        self.heading_level = level.clamp(1, 6);
        self
    }

    /// Draws a hairline under the section. Turn it off for the last section, or before sticky
    /// actions.
    #[must_use]
    pub const fn divider(mut self, divider: bool) -> Self {
        self.divider = divider;
        self
    }
}

/// Children are the fields, in a column.
impl ParentElement for LumenFormSection {
    fn extend(&mut self, elements: impl IntoIterator<Item = AnyElement>) {
        self.children.extend(elements);
    }
}

impl RenderOnce for LumenFormSection {
    fn render(self, _window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = cx.theme();
        h_flex()
            .id(self.id)
            .test_support()
            .role(Role::Group)
            .aria_label(self.title.clone())
            .flex_row_dir(cx)
            .flex_wrap()
            .items_start()
            .w_full()
            .gap_x(px(40.))
            .gap_y(px(16.))
            .py(px(24.))
            .when(self.divider, |section| {
                section.border_b_1().border_color(theme.border)
            })
            // Both columns grow in the same 5:8 proportion they start with, and the fields wrap
            // below the text once the section can't hold both starting widths and the gap.
            .child(
                v_flex()
                    .flex_grow(5.)
                    .flex_basis(px(230.))
                    .min_w_0()
                    .gap(px(4.))
                    .child(
                        div()
                            .id("title")
                            .test_support()
                            .role(Role::Heading)
                            .aria_level(self.heading_level)
                            .aria_label(self.title.clone())
                            .font_weight(FontWeight::SEMIBOLD)
                            .text_color(theme.foreground)
                            .child(self.title),
                    )
                    .when_some(self.description, |header, description| {
                        header.child(
                            div()
                                .text_sm()
                                .text_color(theme.muted_foreground)
                                .child(description),
                        )
                    }),
            )
            .child(
                v_flex()
                    .id("fields")
                    .test_support()
                    .flex_grow(8.)
                    .flex_basis(px(368.))
                    .min_w_0()
                    .gap(px(16.))
                    .children(self.children),
            )
    }
}

/// The closing row of a form: an optional status, then its buttons at the end. The buttons wrap
/// below the status when the row is narrow.
///
/// ```no_run
/// # use gpui_kit::ParentElement as _;
/// # use lumen_gpui::{Button, ButtonVariant, LumenFormActions};
/// let actions = LumenFormActions::new("actions")
///     .status("Unsaved changes")
///     .child(Button::new("discard").label("Discard").variant(ButtonVariant::Outline))
///     .child(Button::new("save").label("Save"));
/// ```
#[derive(IntoElement)]
pub struct LumenFormActions {
    id: ElementId,
    status: SharedString,
    sticky: bool,
    children: Vec<AnyElement>,
}

impl LumenFormActions {
    /// A row with a stable `id`.
    pub fn new(id: impl Into<ElementId>) -> Self {
        Self {
            id: id.into(),
            status: SharedString::default(),
            sticky: false,
            children: Vec::new(),
        }
    }

    /// Short state before the buttons, such as "Unsaved changes". Assistive technology announces
    /// each change politely. Pass an empty string while there is nothing to say.
    #[must_use]
    pub fn status(mut self, status: impl Into<SharedString>) -> Self {
        self.status = status.into();
        self
    }

    /// Gives the row a background, a hairline above it and its own padding, so it can stay under a
    /// form that scrolls. Place it after the scrolling element, outside it.
    #[must_use]
    pub const fn sticky(mut self, sticky: bool) -> Self {
        self.sticky = sticky;
        self
    }
}

/// Children are the buttons, usually with the main action last.
impl ParentElement for LumenFormActions {
    fn extend(&mut self, elements: impl IntoIterator<Item = AnyElement>) {
        self.children.extend(elements);
    }
}

impl RenderOnce for LumenFormActions {
    fn render(self, _window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = cx.theme();
        let quiet = self.status.trim().is_empty();
        // The region stays in the tree without text, so the first status is announced as a change.
        let status = LiveRegion::new("status", self.status);
        let status = if quiet {
            status.absolute().size_0().overflow_hidden()
        } else {
            status
                .flex_grow(1.)
                .flex_basis(px(160.))
                .min_w_0()
                .text_sm()
                .text_color(theme.muted_foreground)
        };
        h_flex()
            .id(self.id)
            .test_support()
            .flex_row_dir(cx)
            .flex_wrap()
            .justify_flex_end()
            .w_full()
            .gap_x(px(16.))
            .gap_y(px(8.))
            .when(self.sticky, |row| {
                row.px(px(16.))
                    .py(px(12.))
                    .border_t_1()
                    .border_color(theme.border)
                    .bg(theme.background)
            })
            .child(status)
            .child(
                h_flex()
                    .flex_row_dir(cx)
                    .flex_wrap()
                    .justify_flex_end()
                    .gap_2()
                    .children(self.children),
            )
    }
}
