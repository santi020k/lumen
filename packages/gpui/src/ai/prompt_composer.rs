use gpui_kit::assets::IconName;
use gpui_kit::component::button::{Button, ButtonVariants as _};
use gpui_kit::component::input::{InputEvent, Textarea, TextareaState};
use gpui_kit::component::{ActiveTheme as _, Disableable as _, Sizable as _, h_flex, v_flex};
use gpui_kit::{
    App, AppContext as _, Context, Entity, EventEmitter, IntoElement, ParentElement as _, Render,
    SharedString, Styled as _, Subscription, Window, div, prelude::FluentBuilder as _,
};

use super::state::{
    PromptComposerSubmitDetail, can_submit_prompt_composer, normalize_prompt_composer_limit,
};

/// What a [`PromptComposer`] reports to the view that owns it.
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum PromptComposerEvent {
    /// The person sent a prompt. The composer has already cleared itself.
    Submit(PromptComposerSubmitDetail),
    /// The person asked to stop the pending response.
    Stop,
    /// The text changed.
    Change,
}

/// A multi-line prompt field with a send button that turns into a stop button while a response is
/// pending, like Lumen's `PromptComposer` on the web.
///
/// `Enter` sends and `Shift+Enter` inserts a newline. A blank prompt, or one longer than the
/// limit, is never sent. Create it in a window and subscribe to its events:
///
/// ```no_run
/// # use gpui_kit::{AppContext as _, Context, Entity, IntoElement, Render, Window};
/// # use lumen_gpui::{PromptComposer, PromptComposerEvent};
/// struct Chat {
///     composer: Entity<PromptComposer>,
/// }
///
/// impl Chat {
///     fn new(window: &mut Window, cx: &mut Context<Self>) -> Self {
///         let composer = cx.new(|cx| PromptComposer::new("Ask Lumen…", window, cx));
///         cx.subscribe_in(&composer, window, |chat, composer, event, _, cx| {
///             if let PromptComposerEvent::Submit(detail) = event {
///                 // Send `detail.text` to the model, then show the response as pending.
///                 composer.update(cx, |composer, cx| composer.set_pending(true, cx));
///             }
///         })
///         .detach();
///         Self { composer }
///     }
/// }
///
/// impl Render for Chat {
///     fn render(&mut self, _: &mut Window, _: &mut Context<Self>) -> impl IntoElement {
///         self.composer.clone()
///     }
/// }
/// ```
pub struct PromptComposer {
    input: Entity<TextareaState>,
    pending: bool,
    disabled: bool,
    max_length: u32,
    label: SharedString,
    send_label: SharedString,
    stop_label: SharedString,
    _subscription: Subscription,
}

impl EventEmitter<PromptComposerEvent> for PromptComposer {}

impl PromptComposer {
    /// An empty composer showing `placeholder`, limited to 4000 characters.
    pub fn new(
        placeholder: impl Into<SharedString>,
        window: &mut Window,
        cx: &mut Context<Self>,
    ) -> Self {
        let placeholder = placeholder.into();
        let input = cx.new(|cx| {
            let mut state = TextareaState::new(window, cx)
                .placeholder(placeholder)
                .auto_grow(1, 8);
            state.set_submit_on_enter(true, cx);
            state
        });
        let subscription = cx.subscribe_in(&input, window, Self::on_input_event);

        Self {
            input,
            pending: false,
            disabled: false,
            max_length: normalize_prompt_composer_limit(None),
            label: SharedString::from("Prompt"),
            send_label: SharedString::from("Send"),
            stop_label: SharedString::from("Stop"),
            _subscription: subscription,
        }
    }

    /// Accepts at most `limit` UTF-16 code units, like the browser's `maxlength`. Zero restores
    /// the 4000 default.
    #[must_use]
    pub const fn max_length(mut self, limit: u32) -> Self {
        self.max_length = normalize_prompt_composer_limit(Some(limit));
        self
    }

    /// The field's accessible name. Defaults to `Prompt`.
    #[must_use]
    pub fn label(mut self, label: impl Into<SharedString>) -> Self {
        self.label = label.into();
        self
    }

    /// The send button's text. Defaults to `Send`.
    #[must_use]
    pub fn send_label(mut self, label: impl Into<SharedString>) -> Self {
        self.send_label = label.into();
        self
    }

    /// The stop button's text. Defaults to `Stop`.
    #[must_use]
    pub fn stop_label(mut self, label: impl Into<SharedString>) -> Self {
        self.stop_label = label.into();
        self
    }

    /// Shows the stop button instead of the send button while a response is pending.
    pub fn set_pending(&mut self, pending: bool, cx: &mut Context<Self>) {
        self.pending = pending;
        cx.notify();
    }

    /// Whether a response is pending.
    pub const fn is_pending(&self) -> bool {
        self.pending
    }

    /// Disables the field and its buttons.
    pub fn set_disabled(&mut self, disabled: bool, cx: &mut Context<Self>) {
        self.disabled = disabled;
        self.input
            .update(cx, |input, cx| input.set_disabled(disabled, cx));
        cx.notify();
    }

    /// The current text.
    pub fn value(&self, cx: &App) -> SharedString {
        self.input.read(cx).value()
    }

    /// Replaces the text, for example with a suggested prompt.
    pub fn set_value(
        &mut self,
        value: impl Into<SharedString>,
        window: &mut Window,
        cx: &mut Context<Self>,
    ) {
        let value = value.into();
        self.input
            .update(cx, |input, cx| input.set_value(value, window, cx));
        cx.notify();
    }

    /// Moves keyboard focus to the field.
    pub fn focus(&self, window: &mut Window, cx: &mut Context<Self>) {
        self.input.update(cx, |input, cx| input.focus(window, cx));
    }

    /// Whether the current text can be sent now.
    pub fn can_submit(&self, cx: &App) -> bool {
        !self.pending
            && !self.disabled
            && can_submit_prompt_composer(&self.value(cx), self.max_length)
    }

    /// Sends the current text as if the person pressed send. Returns whether it was sent.
    pub fn submit(&mut self, window: &mut Window, cx: &mut Context<Self>) -> bool {
        if !self.can_submit(cx) {
            return false;
        }

        let text = self.value(cx).trim().to_string();
        self.input.update(cx, |input, cx| input.clean(window, cx));
        cx.emit(PromptComposerEvent::Submit(PromptComposerSubmitDetail {
            text,
        }));
        cx.notify();
        true
    }

    fn on_input_event(
        &mut self,
        _input: &Entity<TextareaState>,
        event: &InputEvent,
        window: &mut Window,
        cx: &mut Context<Self>,
    ) {
        match event {
            InputEvent::PressEnter { shift: false, .. } => {
                self.submit(window, cx);
            }
            InputEvent::Change => {
                cx.emit(PromptComposerEvent::Change);
                cx.notify();
            }
            _ => {}
        }
    }
}

impl Render for PromptComposer {
    fn render(&mut self, _window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let theme = cx.theme();
        let length = self.value(cx).encode_utf16().count();
        let limit = usize::try_from(self.max_length).unwrap_or(usize::MAX);
        let over_limit = length > limit;
        // Show the count once the prompt nears its limit.
        let show_count = length.saturating_mul(5) >= limit.saturating_mul(4);
        let can_submit = self.can_submit(cx);
        let count_color = if over_limit {
            theme.danger
        } else {
            theme.muted_foreground
        };

        let action = if self.pending {
            Button::new("stop")
                .outline()
                .small()
                .icon(IconName::Square)
                .label(self.stop_label.clone())
                .disabled(self.disabled)
                .on_click(cx.listener(|_, _, _, cx| cx.emit(PromptComposerEvent::Stop)))
        } else {
            Button::new("send")
                .primary()
                .small()
                .icon(IconName::ArrowUp)
                .label(self.send_label.clone())
                .disabled(!can_submit)
                .on_click(cx.listener(|composer, _, window, cx| {
                    composer.submit(window, cx);
                }))
        };

        v_flex()
            .w_full()
            .gap_2()
            .p_2()
            .border_1()
            .border_color(if over_limit {
                theme.danger
            } else {
                theme.border
            })
            .rounded(theme.radius_lg)
            .bg(theme.background)
            .child(
                Textarea::new(&self.input)
                    .appearance(false)
                    .aria_label(self.label.clone())
                    .disabled(self.disabled),
            )
            .child(
                h_flex()
                    .gap_2()
                    .child(
                        div()
                            .flex_1()
                            .text_xs()
                            .text_color(count_color)
                            .when(show_count, |this| this.child(format!("{length}/{limit}"))),
                    )
                    .child(action),
            )
    }
}
