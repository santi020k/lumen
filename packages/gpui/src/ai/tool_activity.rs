use std::rc::Rc;

use gpui_kit::assets::IconName;
use gpui_kit::component::button::{Button, ButtonVariants as _};
use gpui_kit::component::spinner::Spinner;
use gpui_kit::component::{ActiveTheme as _, Icon, Sizable as _, h_flex, v_flex};
use gpui_kit::{
    AnyElement, App, ElementId, IntoElement, ParentElement, RenderOnce, SharedString, Styled as _,
    Window, div, prelude::FluentBuilder as _,
};

use super::reveal;
use super::state::ToolActivityStatus;
use super::{StatusTone, status_tag};

type ToggleHandler = Rc<dyn Fn(&bool, &mut Window, &mut App)>;

/// One tool call in an agent run, with its status and an expandable body for its input or output,
/// like Lumen's `ToolActivity` on the web.
///
/// The body fades in as it opens and is removed at once as it closes, so it can't be pressed,
/// focused or read while hidden. With `App::reduce_motion` it appears without motion.
///
/// ```no_run
/// # use gpui_kit::{Context, IntoElement, ParentElement as _, Render, Window};
/// # use lumen_gpui::{ToolActivity, ToolActivityStatus};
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

const fn status_style(status: ToolActivityStatus) -> (StatusTone, &'static str, IconName) {
    match status {
        ToolActivityStatus::Running => (StatusTone::Brand, "Running", IconName::LoaderCircle),
        ToolActivityStatus::Success => (StatusTone::Success, "Done", IconName::CircleCheck),
        ToolActivityStatus::Error => (StatusTone::Danger, "Failed", IconName::CircleX),
        ToolActivityStatus::Canceled => (StatusTone::Neutral, "Canceled", IconName::Ban),
        _ => (StatusTone::Neutral, "Queued", IconName::SquareTerminal),
    }
}

impl RenderOnce for ToolActivity {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let open = self.open;
        let has_body = !self.children.is_empty();
        let shows_body = open && has_body;
        let shown = reveal::shown(&self.id, shows_body, window, cx);
        let theme = cx.theme();
        let (tone, default_label, icon) = status_style(self.status);
        let status_label = self
            .status_label
            .unwrap_or_else(|| SharedString::from(default_label));
        let on_toggle = self.on_toggle;
        let interactive = has_body && on_toggle.is_some();

        let running = self.status == ToolActivityStatus::Running;
        let header: AnyElement = if interactive {
            Button::new(self.id)
                .ghost()
                .small()
                .icon(icon)
                .loading(running)
                .aria_expanded(open)
                .label(self.label)
                .on_click(move |_, window, cx| {
                    if let Some(handler) = &on_toggle {
                        handler(&!open, window, cx);
                    }
                })
                .into_any_element()
        } else {
            h_flex()
                .gap_2()
                .px_2()
                .text_sm()
                .child(if running {
                    Spinner::new().small().into_any_element()
                } else {
                    Icon::new(icon).small().into_any_element()
                })
                .child(self.label)
                .into_any_element()
        };

        v_flex()
            .w_full()
            .border_1()
            .border_color(theme.border)
            .rounded(theme.radius)
            .bg(theme.background)
            .child(
                h_flex()
                    .min_h_8()
                    .gap_2()
                    .p_1()
                    .pr_2()
                    .justify_between()
                    .child(header)
                    .child(status_tag(tone, status_label)),
            )
            .when(shows_body || shown.visible(), |this| {
                this.child(shown.body(shows_body, || {
                    div()
                        .px_3()
                        .py_2()
                        .border_t_1()
                        .border_color(theme.border)
                        .bg(theme.muted)
                        .text_sm()
                        .text_color(theme.muted_foreground)
                        .font_family(theme.mono_font_family.clone())
                        .children(self.children)
                }))
            })
    }
}
