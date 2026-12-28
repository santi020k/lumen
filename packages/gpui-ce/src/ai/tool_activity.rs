use std::rc::Rc;

use gpui::{
    AnyElement, App, ElementId, InteractiveElement as _, IntoElement, ParentElement, RenderOnce,
    Role, SharedString, StatefulInteractiveElement as _, Styled as _, Window, div,
    prelude::FluentBuilder as _, px,
};
use lumen_gpui_theme::icons::{IconSvg, lucide};

use super::reveal;
use super::state::ToolActivityStatus;
use crate::badge::{Badge, BadgeTone};
use crate::button::Button;
use crate::icon::LumenIcon;
use crate::spinner::Spinner;
use crate::theme::ActiveTheme as _;

type ToggleHandler = Rc<dyn Fn(&bool, &mut Window, &mut App)>;

/// One tool call in an agent run, with its status and an expandable body for its input or output,
/// like Lumen's `ToolActivity` on the web.
///
/// The body fades in as it opens and is removed at once as it closes, so it can't be pressed,
/// focused or read while hidden. With `App::reduce_motion` it appears without motion.
///
/// ```no_run
/// # use gpui::{Context, IntoElement, ParentElement as _, Render, Window};
/// # use lumen_gpui_ce::{ToolActivity, ToolActivityStatus};
/// struct Run {
///     open: bool,
/// }
///
/// impl Render for Run {
///     fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
///         ToolActivity::new("search", "Searched the docs")
///             .status(ToolActivityStatus::Success)
///             .status_label("Done")
///             .open(self.open)
///             .on_toggle(cx.listener(|run, open: &bool, _, cx| {
///                 run.open = *open;
///                 cx.notify();
///             }))
///             .child("3 results for “release branch”.")
///     }
/// }
/// ```
#[derive(IntoElement)]
pub struct ToolActivity {
    id: ElementId,
    label: SharedString,
    status: ToolActivityStatus,
    status_label: Option<SharedString>,
    open: bool,
    on_toggle: Option<ToggleHandler>,
    children: Vec<AnyElement>,
}

impl ToolActivity {
    /// A queued tool call. `label` names it, such as `Searched the docs`.
    pub fn new(id: impl Into<ElementId>, label: impl Into<SharedString>) -> Self {
        Self {
            id: id.into(),
            label: label.into(),
            status: ToolActivityStatus::Queued,
            status_label: None,
            open: false,
            on_toggle: None,
            children: Vec::new(),
        }
    }

    /// The call's lifecycle.
    #[must_use]
    pub const fn status(mut self, status: ToolActivityStatus) -> Self {
        self.status = status;
        self
    }

    /// The status text, such as `Running`. Localize it; it defaults to English.
    #[must_use]
    pub fn status_label(mut self, label: impl Into<SharedString>) -> Self {
        self.status_label = Some(label.into());
        self
    }

    /// Whether the body is shown.
    #[must_use]
    pub const fn open(mut self, open: bool) -> Self {
        self.open = open;
        self
    }

    /// Runs when the person opens or closes the body, with the state it asks for. Without a
    /// handler the header is not interactive.
    #[must_use]
    pub fn on_toggle(mut self, handler: impl Fn(&bool, &mut Window, &mut App) + 'static) -> Self {
        self.on_toggle = Some(Rc::new(handler));
        self
    }
}

impl ParentElement for ToolActivity {
    fn extend(&mut self, elements: impl IntoIterator<Item = AnyElement>) {
        self.children.extend(elements);
    }
}

const fn status_style(status: ToolActivityStatus) -> (BadgeTone, &'static str, &'static IconSvg) {
    match status {
        ToolActivityStatus::Running => (BadgeTone::Brand, "Running", &lucide::LOADER_CIRCLE),
        ToolActivityStatus::Success => (BadgeTone::Success, "Done", &lucide::CIRCLE_CHECK),
        ToolActivityStatus::Error => (BadgeTone::Danger, "Failed", &lucide::CIRCLE_X),
        ToolActivityStatus::Canceled => (BadgeTone::Neutral, "Canceled", &lucide::BAN),
        _ => (BadgeTone::Neutral, "Queued", &lucide::SQUARE_TERMINAL),
    }
}

impl RenderOnce for ToolActivity {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let open = self.open;
        let has_body = !self.children.is_empty();
        let shows_body = open && has_body;
        let shown = reveal::shown(&self.id, shows_body, window, cx);
        let theme = cx.theme();
        let colors = theme.colors;
        let (tone, default_label, icon) = status_style(self.status);
        let status_label = self
            .status_label
            .unwrap_or_else(|| SharedString::from(default_label));
        let on_toggle = self.on_toggle;
        let interactive = has_body && on_toggle.is_some();
        let running = self.status == ToolActivityStatus::Running;
        let text_size = px(theme.typography.font_size_base - 1.);

        let header: AnyElement = if interactive {
            // A running call stays operable, so its spinner sits beside the button instead of
            // replacing it as a loading button would.
            let button = Button::new("toggle")
                .ghost()
                .small()
                .label(self.label.clone())
                .expanded(open)
                .text_color(colors.ink)
                .when(!running, |button| button.icon(LumenIcon::from_svg(icon)))
                .on_click(move |_, window, cx| {
                    if let Some(handler) = &on_toggle {
                        handler(&!open, window, cx);
                    }
                });

            div()
                .flex()
                .items_center()
                .gap_1()
                .when(running, |this| {
                    this.pl_2().child(Spinner::new().size(px(14.)))
                })
                .child(button)
                .into_any_element()
        } else {
            div()
                .flex()
                .items_center()
                .gap_2()
                .px_2()
                .text_size(text_size)
                .text_color(colors.ink)
                .child(if running {
                    Spinner::new().size(px(14.)).into_any_element()
                } else {
                    LumenIcon::from_svg(icon).size(px(14.)).into_any_element()
                })
                .child(self.label.clone())
                .into_any_element()
        };

        div()
            .id(self.id)
            .role(Role::Group)
            .aria_label(self.label)
            .flex()
            .flex_col()
            .w_full()
            .border_1()
            .border_color(colors.line)
            .rounded(px(theme.radii.md))
            .bg(colors.surface)
            .overflow_hidden()
            .child(
                div()
                    .flex()
                    .items_center()
                    .justify_between()
                    .min_h(px(36.))
                    .gap_2()
                    .p_1()
                    .pr_2()
                    .child(header)
                    .child(Badge::new(status_label).tone(tone)),
            )
            .when(shows_body || shown.visible(), |this| {
                this.child(shown.body(shows_body, || {
                    div()
                        .px_3()
                        .py_2()
                        .border_t_1()
                        .border_color(colors.line)
                        .bg(colors.surface_muted)
                        .text_size(theme.mono_text_size())
                        .text_color(colors.ink_soft)
                        .font_family(theme.mono_font_family())
                        .children(self.children)
                }))
            })
    }
}
