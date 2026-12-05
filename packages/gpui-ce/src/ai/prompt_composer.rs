use gpui::{
    App, AppContext as _, ColorExt as _, Context, Entity, EntityInputHandler as _, EventEmitter,
    FocusHandle, Focusable, InteractiveElement as _, IntoElement, KeyBinding, ParentElement as _,
    Render, SharedString, StatefulInteractiveElement as _, Styled as _, Subscription, Window, div,
    prelude::FluentBuilder as _, px,
};
use gpui_ce_elements::editable_text::{
    EditableTextState, StringStorage, TextChanged,
    actions::{Enter, Tab},
    text_area,
};
use lumen_gpui_theme::icons::lucide;

use super::state::{
    PromptComposerSubmitDetail, can_submit_prompt_composer, normalize_prompt_composer_limit,
};
use crate::button::{Button, focus_ring};
use crate::icon::LumenIcon;
use crate::theme::ActiveTheme as _;

/// The key context a [`PromptComposer`] sets, for application key bindings.
pub const PROMPT_COMPOSER_CONTEXT: &str = "LumenPromptComposer";

gpui::actions!(
    lumen_prompt_composer,
    [
        /// Inserts a newline in a [`PromptComposer`](crate::PromptComposer) instead of sending.
        InsertNewline
    ]
);

/// Binds Shift+Enter to a newline inside a [`PromptComposer`]; [`crate::init`] calls it.
pub(crate) fn bind_keys(cx: &mut App) {
    cx.bind_keys([KeyBinding::new(
        "shift-enter",
        InsertNewline,
        Some(PROMPT_COMPOSER_CONTEXT),
    )]);
}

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
/// `Enter` sends, `Shift+Enter` inserts a newline, and `Tab` moves focus on. A blank prompt, or one
/// longer than the limit, is never sent. It needs the key bindings [`init`](crate::init) installs. Create it as
/// an entity and subscribe to its events:
///
/// ```no_run
/// # use gpui::{AppContext as _, Context, Entity, IntoElement, Render, Window};
/// # use lumen_gpui_ce::{PromptComposer, PromptComposerEvent};
/// struct Chat {
///     composer: Entity<PromptComposer>,
/// }
///
/// impl Chat {
///     fn new(cx: &mut Context<Self>) -> Self {
///         let composer = cx.new(|cx| PromptComposer::new("Ask Lumen…", cx));
///         cx.subscribe(&composer, |_chat, composer, event, cx| {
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
    input: Entity<EditableTextState>,
    placeholder: SharedString,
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
    pub fn new(placeholder: impl Into<SharedString>, cx: &mut Context<Self>) -> Self {
        let input = cx.new(|cx| EditableTextState::new(StringStorage::default(), cx));
        let subscription = cx.subscribe(&input, |_, _, _: &TextChanged, cx| {
            cx.emit(PromptComposerEvent::Change);
            cx.notify();
        });

        Self {
            input,
            placeholder: placeholder.into(),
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

    /// Makes the field read-only and disables its buttons.
    pub fn set_disabled(&mut self, disabled: bool, cx: &mut Context<Self>) {
        self.disabled = disabled;
        cx.notify();
    }

    /// The current text.
    pub fn value(&self, cx: &App) -> SharedString {
        SharedString::from(self.input.read(cx).as_str().to_string())
    }

    /// Replaces the text, for example with a suggested prompt.
    pub fn set_value(&mut self, value: &str, cx: &mut Context<Self>) {
        self.input.update(cx, |input, cx| input.emplace(value, cx));
        cx.notify();
    }

    /// Moves keyboard focus to the field.
    pub fn focus(&self, window: &mut Window, cx: &mut Context<Self>) {
        window.focus(&self.input.focus_handle(cx), cx);
    }

    /// Whether the current text can be sent now.
    pub fn can_submit(&self, cx: &App) -> bool {
        !self.pending
            && !self.disabled
            && can_submit_prompt_composer(self.input.read(cx).as_str(), self.max_length)
    }

    /// Sends the current text as if the person pressed send. Returns whether it was sent.
    pub fn submit(&mut self, cx: &mut Context<Self>) -> bool {
        if !self.can_submit(cx) {
            return false;
        }

        let text = self.input.read(cx).as_str().trim().to_string();
        self.input.update(cx, |input, cx| input.emplace("", cx));
        cx.emit(PromptComposerEvent::Submit(PromptComposerSubmitDetail {
            text,
        }));
        cx.notify();
        true
    }
}

impl PromptComposer {
    /// Send, or Stop while a response is pending.
    fn action_button(&self, can_submit: bool, cx: &Context<Self>) -> Button {
        if self.pending {
            Button::new("stop")
                .outline()
                .small()
                .icon(LumenIcon::from_svg(&lucide::SQUARE))
                .label(self.stop_label.clone())
                .disabled(self.disabled)
                .on_click(cx.listener(|composer, _, window, cx| {
                    cx.emit(PromptComposerEvent::Stop);
                    // The stop button goes away, so keep focus in the field.
                    composer.focus(window, cx);
                }))
        } else {
            Button::new("send")
                .primary()
                .small()
                .icon(LumenIcon::from_svg(&lucide::ARROW_UP))
                .label(self.send_label.clone())
                .disabled(!can_submit)
                .on_click(cx.listener(|composer, _, window, cx| {
                    if composer.submit(cx) {
                        // The empty composer disables send, so keep focus in the field.
                        composer.focus(window, cx);
                    }
                }))
        }
    }
}

impl Focusable for PromptComposer {
    fn focus_handle(&self, cx: &App) -> FocusHandle {
        self.input.focus_handle(cx)
    }
}

impl Render for PromptComposer {
    fn render(&mut self, window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let theme = cx.theme();
        let colors = theme.colors;
        let base = theme.typography.font_size_base;
        let length = self.input.read(cx).as_str().encode_utf16().count();
        let limit = usize::try_from(self.max_length).unwrap_or(usize::MAX);
        let over_limit = length > limit;
        // Show the count once the prompt nears its limit.
        let show_count = length.saturating_mul(5) >= limit.saturating_mul(4);
        let can_submit = self.can_submit(cx);
        let focused = self.input.focus_handle(cx).is_focused(window);
        let count_color = if over_limit {
            colors.danger
        } else {
            colors.ink_muted
        };
        let border = if over_limit {
            colors.danger
        } else if focused {
            colors.brand
        } else {
            colors.line
        };

        let action = self.action_button(can_submit, cx);

        div()
            .key_context(PROMPT_COMPOSER_CONTEXT)
            // Enter sends. The text area inserts a newline for Enter, so catch the action on its
            // way down, before the field sees it; Shift+Enter inserts the newline instead.
            .capture_action(cx.listener(|composer, _: &Enter, _, cx| {
                cx.stop_propagation();
                composer.submit(cx);
            }))
            // The text area inserts a tab character for Tab; a prompt field moves focus instead,
            // so keyboard users can reach the send button and leave the field.
            .capture_action(|_: &Tab, window, cx| {
                cx.stop_propagation();
                window.focus_next(cx);
            })
            .on_action(cx.listener(|composer, _: &InsertNewline, window, cx| {
                if !composer.disabled {
                    composer.input.update(cx, |input, cx| {
                        input.replace_text_in_range(None, "\n", window, cx);
                    });
                }
            }))
            .flex()
            .flex_col()
            .w_full()
            .gap_2()
            .p_2()
            .border_1()
            .border_color(border)
            .rounded(theme.card_radius())
            .bg(colors.surface)
            .when(focused && !over_limit, |this| {
                this.shadow(focus_ring(theme))
            })
            .child(
                div()
                    .id("prompt-scroll")
                    // The text area doesn't register a tab stop, so Shift+Tab couldn't return to
                    // it. Track its focus handle here to put the field in the tab order.
                    .track_focus(&self.input.focus_handle(cx).tab_stop(true))
                    .px_1()
                    .max_h(px(base * 1.5 * 8.))
                    .overflow_y_scroll()
                    .child(
                        text_area("prompt")
                            .state(self.input.downgrade())
                            .aria_label(self.label.clone())
                            .placeholder(self.placeholder.clone())
                            .accepts_input(!self.disabled)
                            .placeholder_color(colors.ink_muted)
                            .selection_color(colors.brand.opacity(0.25))
                            .caret_color(colors.brand)
                            .marked_color(colors.brand)
                            .w_full()
                            .min_h(px(base * 1.5))
                            .text_color(colors.ink)
                            .text_size(theme.text_size())
                            .font_family(theme.font_family())
                            .line_height(px(base * 1.5)),
                    ),
            )
            .child(
                div()
                    .flex()
                    .items_center()
                    .gap_2()
                    .child(
                        div()
                            .flex_1()
                            .text_size(px(base - 2.))
                            .text_color(count_color)
                            .when(show_count, |this| this.child(format!("{length}/{limit}"))),
                    )
                    .child(action),
            )
    }
}
