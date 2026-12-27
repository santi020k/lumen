use gpui::{
    App, ElementId, InteractiveElement as _, IntoElement, ParentElement as _, RenderOnce,
    SharedString, Styled as _, Window, div,
};
use gpui_base::TestSupportExt as _;
use gpui_component::button::{Button, ButtonVariants as _};
use gpui_component::{Disableable as _, Sizable as _};

use super::state::{
    MessageAction, MessageFeedback, PromptSuggestion, PromptSuggestionDetail, SourceCitationDetail,
};
use std::rc::Rc;

type Request<T> = Rc<dyn Fn(&T, &mut Window, &mut App)>;

fn request_button<T: 'static>(
    id: impl Into<ElementId>,
    label: SharedString,
    detail: T,
    callback: Option<Request<T>>,
) -> Button {
    let button = Button::new(id)
        .small()
        .outline()
        .label(label)
        .disabled(callback.is_none());
    if let Some(callback) = callback {
        button.on_click(move |_, window, cx| callback(&detail, window, cx))
    } else {
        button
    }
}

/// Copy, regenerate and rate a response without performing any of those operations.
#[derive(IntoElement)]
pub struct MessageActions {
    id: ElementId,
    feedback: Option<MessageFeedback>,
    callback: Option<Request<MessageAction>>,
    labels: [SharedString; 4],
}

impl MessageActions {
    /// Create an inactive action group until an action handler is supplied.
    pub fn new(id: impl Into<ElementId>) -> Self {
        Self {
            id: id.into(),
            feedback: None,
            callback: None,
            labels: ["Copy", "Regenerate", "Helpful", "Unhelpful"].map(SharedString::from),
        }
    }
    /// Localize copy, regenerate, positive and negative actions respectively.
    #[must_use]
    pub fn labels(mut self, labels: [SharedString; 4]) -> Self {
        self.labels = labels;
        self
    }
    /// Supply the current application-owned rating.
    #[must_use]
    pub fn feedback(mut self, feedback: Option<MessageFeedback>) -> Self {
        self.feedback = feedback;
        self
    }
    /// Handle a request, applying the new feedback value on the next render.
    #[must_use]
    pub fn on_action(
        mut self,
        handler: impl Fn(&MessageAction, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.callback = Some(Rc::new(handler));
        self
    }
}

impl RenderOnce for MessageActions {
    fn render(self, _window: &mut Window, _cx: &mut App) -> impl IntoElement {
        use MessageFeedback::{Negative, Positive};
        let [copy, regenerate, positive, negative] = self.labels;
        let rating = |id: &'static str, label, kind: MessageFeedback| {
            let button = request_button(
                id,
                label,
                MessageAction::Feedback(kind.toggle(self.feedback)),
                self.callback.clone(),
            );
            if self.feedback == Some(kind) {
                button.primary()
            } else {
                button
            }
        };
        div()
            .id(self.id)
            .test_support()
            .flex()
            .flex_wrap()
            .gap_2()
            .child(request_button(
                "copy",
                copy,
                MessageAction::Copy,
                self.callback.clone(),
            ))
            .child(request_button(
                "regenerate",
                regenerate,
                MessageAction::Regenerate,
                self.callback.clone(),
            ))
            .child(rating("positive", positive, Positive))
            .child(rating("negative", negative, Negative))
    }
}

/// Wrapping prompt starters. Choosing a button emits its resolved text and original index.
#[derive(IntoElement)]
pub struct PromptSuggestions {
    id: ElementId,
    suggestions: Vec<PromptSuggestion>,
    callback: Option<Request<PromptSuggestionDetail>>,
}

impl PromptSuggestions {
    /// Build a group of suggestions.
    pub fn new(
        id: impl Into<ElementId>,
        suggestions: impl IntoIterator<Item = PromptSuggestion>,
    ) -> Self {
        Self {
            id: id.into(),
            suggestions: suggestions.into_iter().collect(),
            callback: None,
        }
    }
    /// Receive a selected prompt. Suggestions stay disabled without a handler.
    #[must_use]
    pub fn on_select(
        mut self,
        handler: impl Fn(&PromptSuggestionDetail, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.callback = Some(Rc::new(handler));
        self
    }
}

impl RenderOnce for PromptSuggestions {
    fn render(self, _window: &mut Window, _cx: &mut App) -> impl IntoElement {
        let buttons = self
            .suggestions
            .into_iter()
            .enumerate()
            .filter_map(|(index, item)| {
                let detail = item.resolve(index)?;
                Some(request_button(
                    ("suggestion", index),
                    detail.label.clone().into(),
                    detail,
                    self.callback.clone(),
                ))
            });
        div()
            .id(self.id)
            .test_support()
            .flex()
            .flex_wrap()
            .gap_2()
            .children(buttons)
    }
}

/// A cited source. The host resolves and validates destinations before navigation.
#[derive(IntoElement)]
pub struct SourceCitation {
    id: ElementId,
    detail: SourceCitationDetail,
    callback: Option<Request<SourceCitationDetail>>,
}

impl SourceCitation {
    /// Show a source title and retain its application-defined location.
    pub fn new(
        id: impl Into<ElementId>,
        title: impl Into<String>,
        source: impl Into<String>,
    ) -> Self {
        Self {
            id: id.into(),
            detail: SourceCitationDetail {
                title: title.into(),
                source: source.into(),
            },
            callback: None,
        }
    }
    /// Handle a request to inspect the source.
    #[must_use]
    pub fn on_open(
        mut self,
        handler: impl Fn(&SourceCitationDetail, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.callback = Some(Rc::new(handler));
        self
    }
}

impl RenderOnce for SourceCitation {
    fn render(self, _window: &mut Window, _cx: &mut App) -> impl IntoElement {
        let label = if self.detail.title.trim().is_empty() {
            self.detail.source.trim()
        } else {
            self.detail.title.trim()
        };
        let label = if label.is_empty() { "Source" } else { label };
        let callback = self
            .callback
            .filter(|_| !self.detail.source.trim().is_empty());
        request_button(self.id, label.to_owned().into(), self.detail, callback)
    }
}
