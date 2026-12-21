//! Framework-independent state for the AI widgets, shared with `lumen-dioxus` and
//! `@santi020k/lumen-core` so every Lumen platform resolves the same transitions.

/// Lifecycle of a [`StreamMessage`](super::StreamMessage) or a [`Reasoning`](super::Reasoning).
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum StreamMessageStatus {
    /// Not started.
    #[default]
    Idle,
    /// Content is arriving.
    Streaming,
    /// Finished.
    Complete,
    /// Failed.
    Error,
    /// Stopped by the user.
    Canceled,
}

impl StreamMessageStatus {
    /// The status name Lumen uses on every platform, such as `streaming`.
    pub const fn as_str(self) -> &'static str {
        match self {
            Self::Idle => "idle",
            Self::Streaming => "streaming",
            Self::Complete => "complete",
            Self::Error => "error",
            Self::Canceled => "canceled",
        }
    }

    /// Whether content is still arriving.
    pub const fn is_streaming(self) -> bool {
        matches!(self, Self::Streaming)
    }
}

/// Lifecycle of a [`ToolActivity`](super::ToolActivity).
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum ToolActivityStatus {
    /// Waiting to run.
    #[default]
    Queued,
    /// In progress.
    Running,
    /// Finished successfully.
    Success,
    /// Failed.
    Error,
    /// Stopped.
    Canceled,
}

impl ToolActivityStatus {
    /// The status name Lumen uses on every platform, such as `running`.
    pub const fn as_str(self) -> &'static str {
        match self {
            Self::Queued => "queued",
            Self::Running => "running",
            Self::Success => "success",
            Self::Error => "error",
            Self::Canceled => "canceled",
        }
    }
}

/// State of an [`ApprovalCard`](super::ApprovalCard) request.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum ApprovalCardStatus {
    /// Waiting for a decision; the buttons are enabled.
    #[default]
    Pending,
    /// Approved.
    Approved,
    /// Rejected.
    Rejected,
}

impl ApprovalCardStatus {
    /// The status name Lumen uses on every platform, such as `pending`.
    pub const fn as_str(self) -> &'static str {
        match self {
            Self::Pending => "pending",
            Self::Approved => "approved",
            Self::Rejected => "rejected",
        }
    }

    /// Whether the request still waits for a decision.
    pub const fn is_pending(self) -> bool {
        matches!(self, Self::Pending)
    }
}

/// The decision an [`ApprovalCard`](super::ApprovalCard) requests.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
pub enum ApprovalCardResponse {
    /// Approve the request.
    Approve,
    /// Reject the request.
    Reject,
}

impl ApprovalCardResponse {
    /// The response name Lumen uses on every platform: `approve` or `reject`.
    pub const fn as_str(self) -> &'static str {
        match self {
            Self::Approve => "approve",
            Self::Reject => "reject",
        }
    }

    /// The status the application usually moves to after it authorizes this response.
    pub const fn resulting_status(self) -> ApprovalCardStatus {
        match self {
            Self::Approve => ApprovalCardStatus::Approved,
            Self::Reject => ApprovalCardStatus::Rejected,
        }
    }
}

/// The request an [`ApprovalCard`](super::ApprovalCard) emits. The application must still
/// authorize the operation.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct ApprovalCardResponseDetail {
    /// The id of the request being answered.
    pub request_id: String,
    /// The requested decision.
    pub response: ApprovalCardResponse,
}

/// The inputs of [`resolve_reasoning_open`].
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct ReasoningOpenOptions {
    /// The status before the change.
    pub previous: StreamMessageStatus,
    /// The new status.
    pub next: StreamMessageStatus,
    /// Whether the disclosure is open now.
    pub open: bool,
    /// The person opened or closed the disclosure themselves; their choice always wins.
    pub user_toggled: bool,
    /// Close once when streaming ends.
    pub collapse_on_complete: bool,
}

/// Whether a [`Reasoning`](super::Reasoning) disclosure is open after its status changes, like
/// `resolveLumenReasoningOpen` in `@santi020k/lumen-core`.
///
/// It opens when streaming starts and closes once when streaming ends (unless
/// `collapse_on_complete` is off). Once the person has opened or closed it, their choice wins.
pub fn resolve_reasoning_open(options: ReasoningOpenOptions) -> bool {
    let ReasoningOpenOptions {
        previous,
        next,
        open,
        user_toggled,
        collapse_on_complete,
    } = options;

    if user_toggled || previous == next {
        return open;
    }

    if next.is_streaming() {
        return true;
    }

    if previous.is_streaming() && collapse_on_complete {
        return false;
    }

    open
}

/// Disclosure state for a [`Reasoning`](super::Reasoning) that an application keeps in its view.
///
/// Call [`set_status`](Self::set_status) as the stream progresses and [`toggle`](Self::toggle)
/// from the widget's `on_toggle` handler.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct ReasoningDisclosure {
    open: bool,
    status: StreamMessageStatus,
    user_toggled: bool,
    collapse_on_complete: bool,
}

impl ReasoningDisclosure {
    /// Starts idle. A `None` default opens the disclosure only while streaming.
    pub const fn new(default_open: Option<bool>) -> Self {
        Self {
            open: match default_open {
                Some(open) => open,
                None => false,
            },
            status: StreamMessageStatus::Idle,
            user_toggled: false,
            collapse_on_complete: true,
        }
    }

    /// Keeps the disclosure open after streaming ends.
    #[must_use]
    pub const fn keep_open_on_complete(mut self) -> Self {
        self.collapse_on_complete = false;
        self
    }

    /// Whether the disclosure is open.
    pub const fn is_open(&self) -> bool {
        self.open
    }

    /// The status the disclosure last followed.
    pub const fn status(&self) -> StreamMessageStatus {
        self.status
    }

    /// Follows a status change: opens when streaming starts and closes once when it ends.
    pub fn set_status(&mut self, next: StreamMessageStatus) {
        self.open = resolve_reasoning_open(ReasoningOpenOptions {
            previous: self.status,
            next,
            open: self.open,
            user_toggled: self.user_toggled,
            collapse_on_complete: self.collapse_on_complete,
        });
        self.status = next;
    }

    /// Opens or closes the disclosure for the person. Their choice then wins over status changes.
    pub const fn toggle(&mut self) {
        self.open = !self.open;
        self.user_toggled = true;
    }
}

impl Default for ReasoningDisclosure {
    fn default() -> Self {
        Self::new(None)
    }
}

/// Default most characters a [`PromptComposer`](super::PromptComposer) accepts.
pub const PROMPT_COMPOSER_DEFAULT_LIMIT: u32 = 4000;

/// A usable prompt length limit: 1 to `i32::MAX`, defaulting to 4000 for zero.
pub const fn normalize_prompt_composer_limit(limit: Option<u32>) -> u32 {
    match limit {
        None | Some(0) => PROMPT_COMPOSER_DEFAULT_LIMIT,
        Some(limit) if limit > 2_147_483_647 => 2_147_483_647,
        Some(limit) => limit,
    }
}

/// Whether a prompt can be sent: not blank and within `limit` UTF-16 code units, like the
/// browser's `maxlength`.
pub fn can_submit_prompt_composer(text: &str, limit: u32) -> bool {
    !text.trim().is_empty()
        && text.encode_utf16().count()
            <= usize::try_from(normalize_prompt_composer_limit(Some(limit))).unwrap_or(usize::MAX)
}

/// The request a [`PromptComposer`](super::PromptComposer) emits when the user sends a prompt.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct PromptComposerSubmitDetail {
    /// The prompt, trimmed.
    pub text: String,
}

#[cfg(test)]
mod tests {
    use super::*;

    const fn options(
        previous: StreamMessageStatus,
        next: StreamMessageStatus,
        open: bool,
    ) -> ReasoningOpenOptions {
        ReasoningOpenOptions {
            previous,
            next,
            open,
            user_toggled: false,
            collapse_on_complete: true,
        }
    }

    #[test]
    fn reasoning_opens_while_streaming_and_closes_once_after() {
        use StreamMessageStatus::{Complete, Idle, Streaming};

        assert!(resolve_reasoning_open(options(Idle, Streaming, false)));
        assert!(!resolve_reasoning_open(options(Streaming, Complete, true)));
        assert!(resolve_reasoning_open(options(Complete, Complete, true)));
        assert!(resolve_reasoning_open(options(Idle, Complete, true)));
    }

    #[test]
    fn reasoning_respects_the_person_and_keep_open() {
        use StreamMessageStatus::{Complete, Streaming};

        let toggled = ReasoningOpenOptions {
            user_toggled: true,
            ..options(Streaming, Complete, true)
        };
        assert!(resolve_reasoning_open(toggled));

        let keep = ReasoningOpenOptions {
            collapse_on_complete: false,
            ..options(Streaming, Complete, true)
        };
        assert!(resolve_reasoning_open(keep));
    }

    #[test]
    fn disclosure_tracks_status_and_toggles() {
        let mut disclosure = ReasoningDisclosure::default();
        assert!(!disclosure.is_open());

        disclosure.set_status(StreamMessageStatus::Streaming);
        assert!(disclosure.is_open());

        disclosure.set_status(StreamMessageStatus::Complete);
        assert!(!disclosure.is_open());
        assert_eq!(disclosure.status(), StreamMessageStatus::Complete);

        disclosure.toggle();
        disclosure.set_status(StreamMessageStatus::Streaming);
        disclosure.set_status(StreamMessageStatus::Complete);
        assert!(
            disclosure.is_open(),
            "a person's choice wins over later status changes"
        );

        let mut kept = ReasoningDisclosure::new(Some(true)).keep_open_on_complete();
        kept.set_status(StreamMessageStatus::Streaming);
        kept.set_status(StreamMessageStatus::Complete);
        assert!(kept.is_open());
    }

    #[test]
    fn prompt_limits_match_the_browser() {
        assert_eq!(normalize_prompt_composer_limit(None), 4000);
        assert_eq!(normalize_prompt_composer_limit(Some(0)), 4000);
        assert_eq!(normalize_prompt_composer_limit(Some(12)), 12);
        assert_eq!(
            normalize_prompt_composer_limit(Some(u32::MAX)),
            2_147_483_647
        );

        assert!(!can_submit_prompt_composer("   \n", 10));
        assert!(can_submit_prompt_composer(" hi ", 10));
        assert!(!can_submit_prompt_composer("hello", 4));
        // An emoji outside the BMP counts as two UTF-16 code units, like `maxlength`.
        assert!(!can_submit_prompt_composer("😀", 1));
        assert!(can_submit_prompt_composer("😀", 2));
    }

    #[test]
    fn long_prompts_stay_linear() {
        let prompt = "a".repeat(200_000);
        assert!(!can_submit_prompt_composer(&prompt, 0));
        assert!(can_submit_prompt_composer(&prompt, 200_000));
    }

    #[test]
    fn status_names_match_the_other_platforms() {
        assert_eq!(StreamMessageStatus::Canceled.as_str(), "canceled");
        assert_eq!(ToolActivityStatus::Running.as_str(), "running");
        assert_eq!(ApprovalCardStatus::Pending.as_str(), "pending");
        assert_eq!(ApprovalCardResponse::Reject.as_str(), "reject");
        assert_eq!(
            ApprovalCardResponse::Approve.resulting_status(),
            ApprovalCardStatus::Approved
        );
    }
}

/// A rating for an assistant response.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum MessageFeedback {
    /// Helpful response.
    Positive,
    /// Unhelpful response.
    Negative,
}

impl MessageFeedback {
    /// Press the selected rating again to clear it.
    #[must_use]
    pub fn toggle(self, current: Option<Self>) -> Option<Self> {
        (current != Some(self)).then_some(self)
    }
}

/// An application-owned response action.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
#[non_exhaustive]
pub enum MessageAction {
    /// Request a copy of the response.
    Copy,
    /// Request a fresh response.
    Regenerate,
    /// Replace or clear the current rating.
    Feedback(Option<MessageFeedback>),
}

/// A suggested prompt, with optional text distinct from its label.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct PromptSuggestion {
    /// Visible button label.
    pub label: String,
    /// Prompt text, defaulting to the label.
    pub value: Option<String>,
}

impl PromptSuggestion {
    /// Show the prompt itself as the button label.
    pub fn new(label: impl Into<String>) -> Self {
        Self {
            label: label.into(),
            value: None,
        }
    }

    /// Give a short label a longer prompt.
    #[must_use]
    pub fn value(mut self, value: impl Into<String>) -> Self {
        self.value = Some(value.into());
        self
    }

    /// Discard blank buttons and fall back to the visible label for a blank prompt.
    pub fn resolve(&self, index: usize) -> Option<PromptSuggestionDetail> {
        let label = self.label.trim();
        if label.is_empty() {
            return None;
        }
        let value = self
            .value
            .as_deref()
            .map(str::trim)
            .filter(|s| !s.is_empty())
            .unwrap_or(label);
        Some(PromptSuggestionDetail {
            index,
            label: label.into(),
            value: value.into(),
        })
    }
}

/// A chosen prompt. The host decides whether to insert or submit it.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct PromptSuggestionDetail {
    /// Index in the original collection.
    pub index: usize,
    /// Visible text.
    pub label: String,
    /// Resolved prompt text.
    pub value: String,
}

/// Untrusted citation metadata handed back to the host for navigation.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct SourceCitationDetail {
    /// Label of the source.
    pub title: String,
    /// An application-defined document identifier or location.
    pub source: String,
}

#[cfg(test)]
mod response_tests {
    use super::*;

    #[test]
    fn ratings_toggle_or_replace() {
        use MessageFeedback::{Negative, Positive};
        assert_eq!(Positive.toggle(None), Some(Positive));
        assert_eq!(Positive.toggle(Some(Positive)), None);
        assert_eq!(Negative.toggle(Some(Positive)), Some(Negative));
    }

    #[test]
    fn suggestions_keep_original_indices_and_skip_blank_labels() {
        assert!(
            PromptSuggestion::new("  ")
                .value("hidden")
                .resolve(0)
                .is_none()
        );
        let detail = PromptSuggestion::new(" Explain ")
            .value(" ")
            .resolve(2)
            .unwrap();
        assert_eq!((detail.index, detail.value.as_str()), (2, "Explain"));
        assert_eq!(
            PromptSuggestion::new("More")
                .value(" Show details ")
                .resolve(3)
                .unwrap()
                .value,
            "Show details"
        );
    }
}
