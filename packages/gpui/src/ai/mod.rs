//! AI workbench widgets that match Lumen's `PromptComposer`, `StreamMessage`, `ToolActivity`,
//! `ApprovalCard`, and `Reasoning` contracts on the web, Dioxus, and native platforms.
//!
//! They show application-owned state; none of them calls a model or performs the requested
//! operation. Each emits a typed request that the application must still authorize.

mod approval_card;
mod prompt_composer;
mod reasoning;
mod response;
mod reveal;
mod state;
mod stream_message;
mod tool_activity;

use gpui_kit::component::tag::Tag;
use gpui_kit::component::{Sizable as _, Size};
use gpui_kit::{IntoElement, ParentElement as _, SharedString};

pub use approval_card::ApprovalCard;
pub use prompt_composer::{PromptComposer, PromptComposerEvent};
pub use reasoning::Reasoning;
pub use response::{MessageActions, PromptSuggestions, SourceCitation};
pub use state::{
    ApprovalCardResponse, ApprovalCardResponseDetail, ApprovalCardStatus, MessageAction,
    MessageFeedback, PROMPT_COMPOSER_DEFAULT_LIMIT, PromptComposerSubmitDetail, PromptSuggestion,
    PromptSuggestionDetail, ReasoningDisclosure, ReasoningOpenOptions, SourceCitationDetail,
    StreamMessageStatus, ToolActivityStatus, can_submit_prompt_composer,
    normalize_prompt_composer_limit, resolve_reasoning_open,
};
pub use stream_message::StreamMessage;
pub use tool_activity::ToolActivity;

/// Semantic color of a status tag.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(crate) enum StatusTone {
    Neutral,
    Brand,
    Success,
    Warning,
    Danger,
}

/// A small status tag. The status is shown as text, never by color alone.
pub(crate) fn status_tag(tone: StatusTone, label: SharedString) -> impl IntoElement {
    let tag = match tone {
        StatusTone::Neutral => Tag::secondary(),
        StatusTone::Brand => Tag::primary(),
        StatusTone::Success => Tag::success(),
        StatusTone::Warning => Tag::warning(),
        StatusTone::Danger => Tag::danger(),
    };

    tag.outline()
        .rounded_full()
        .with_size(Size::XSmall)
        .child(label)
}
