//! AI workbench widgets that match Lumen's `PromptComposer`, `StreamMessage`, `ToolActivity`,
//! `ApprovalCard`, and `Reasoning` contracts on the web, Dioxus, `lumen-gpui`, and the native
//! platforms.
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

pub use approval_card::ApprovalCard;
pub(crate) use prompt_composer::bind_keys as bind_prompt_composer_keys;
pub use prompt_composer::{PROMPT_COMPOSER_CONTEXT, PromptComposer, PromptComposerEvent};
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
