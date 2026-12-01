//! AI surfaces: `PromptComposer`, `StreamMessage`, `SourceCitation`, `ToolActivity`, and
//! `ApprovalCard`.
//!
//! They show application-owned state; none of them calls a model or performs the requested
//! operation. Each emits a typed request that the application must still authorize.

// cspell:words hexdigit onreset

use dioxus::prelude::*;

use crate::class::compose;
use crate::hooks::{use_controllable, use_unique_id};
use crate::{Button, ButtonVariant, Label};

const VERTICAL_STACK_GROUP: &str = "ui-stack ui-stack--vertical ui-stack--gap-group ui-stack--align-stretch ui-stack--justify-start";
const VERTICAL_STACK_RELATED: &str = "ui-stack ui-stack--vertical ui-stack--gap-related ui-stack--align-stretch ui-stack--justify-start";
const HORIZONTAL_STACK_RELATED: &str = "ui-stack ui-stack--horizontal ui-stack--gap-related ui-stack--align-stretch ui-stack--justify-start ui-stack--wrap";

/// Default most characters a [`PromptComposer`] accepts.
pub const PROMPT_COMPOSER_DEFAULT_LIMIT: u32 = 4000;

/// A usable prompt length limit: 1 to `i32::MAX`, defaulting to 4000 for zero.
pub fn normalize_prompt_composer_limit(limit: Option<u32>) -> u32 {
    match limit {
        None | Some(0) => PROMPT_COMPOSER_DEFAULT_LIMIT,
        Some(limit) => limit.min(2_147_483_647),
    }
}

/// Whether a prompt can be sent: not blank and within `limit` UTF-16 code units, like the
/// browser's `maxlength`.
pub fn can_submit_prompt_composer(text: &str, limit: u32) -> bool {
    !text.trim().is_empty()
        && text.encode_utf16().count()
            <= usize::try_from(normalize_prompt_composer_limit(Some(limit))).unwrap_or(usize::MAX)
}

/// The request a [`PromptComposer`] emits when the user sends a prompt.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct PromptComposerSubmitDetail {
    /// The prompt, trimmed.
    pub text: String,
}

/// Props for [`PromptComposer`].
#[derive(Props, Clone, PartialEq)]
pub struct PromptComposerProps {
    /// Controlled prompt text.
    #[props(into)]
    pub value: Option<String>,
    /// Initial text when uncontrolled; also the value a form reset restores.
    #[props(default, into)]
    pub default_value: String,
    /// Called with the text on every edit.
    pub on_value_change: Option<EventHandler<String>>,
    /// Called with the trimmed prompt when the user sends it.
    pub on_prompt_submit: Option<EventHandler<PromptComposerSubmitDetail>>,
    /// Called when the user asks to stop a pending response.
    pub on_stop: Option<EventHandler<()>>,
    /// Disables the input and both buttons.
    #[props(default)]
    pub disabled: bool,
    /// Marks a response in progress: disables sending and shows the stop button.
    #[props(default)]
    pub pending: bool,
    /// Sends on Enter; Shift+Enter still inserts a new line.
    #[props(default)]
    pub submit_on_enter: bool,
    /// Most characters accepted. Defaults to 4000.
    pub max_length: Option<u32>,
    /// Visible label of the input. Defaults to `Message`.
    #[props(default = "Message".to_string(), into)]
    pub label: String,
    /// Send button text. Defaults to `Send`.
    #[props(default = "Send".to_string(), into)]
    pub send_label: String,
    /// Stop button text. Defaults to `Stop`.
    #[props(default = "Stop".to_string(), into)]
    pub stop_label: String,
    /// Form id. The input id becomes `{id}-input`; generated when unset.
    #[props(into)]
    pub id: Option<String>,
    /// Extra controls before the send button, such as an attachment button.
    pub actions: Option<Element>,
    /// Extra classes appended after the Lumen classes.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<form>` or global attribute.
    #[props(extends = GlobalAttributes, extends = form)]
    pub attributes: Vec<Attribute>,
    /// Content after the buttons, such as a hint.
    pub children: Element,
}

/// An accessible prompt input with send and stop requests.
///
/// The form never submits to a server: sending calls `on_prompt_submit` with the trimmed text.
#[component]
pub fn PromptComposer(props: PromptComposerProps) -> Element {
    let generated = use_unique_id();
    let input_id = props
        .id
        .as_ref()
        .map_or(generated, |id| format!("{id}-input"));
    let default_value = props.default_value.clone();
    let draft = use_controllable(
        props.value.clone(),
        || props.default_value.clone(),
        props.on_value_change,
    );
    let text = draft.get();
    let limit = normalize_prompt_composer_limit(props.max_length);
    let (disabled, pending) = (props.disabled, props.pending);
    let send_disabled = disabled || pending || !can_submit_prompt_composer(&text, limit);
    let submit_on_enter = props.submit_on_enter;
    let (on_submit, on_stop) = (props.on_prompt_submit, props.on_stop);
    let class = compose([Some("ui-form ui-prompt-composer"), props.class.as_deref()]);
    let submit = move || {
        let current = draft.peek();

        if disabled || pending || !can_submit_prompt_composer(&current, limit) {
            return;
        }

        if let Some(handler) = on_submit {
            handler.call(PromptComposerSubmitDetail {
                text: current.trim().to_string(),
            });
        }
    };

    rsx! {
        form {
            aria_busy: pending.then_some("true"),
            class,
            "data-disabled": "{disabled}",
            "data-pending": "{pending}",
            "data-status": if pending { "submitting" } else { "idle" },
            "data-submit-on-enter": "{submit_on_enter}",
            "data-ui-prompt-composer": "true",
            id: props.id.clone(),
            method: "post",
            onsubmit: move |event| {
                event.prevent_default();
                submit();
            },
            onreset: move |_| {
                if !draft.is_controlled() {
                    draft.set(default_value.clone());
                }
            },
            ..props.attributes,
            Label { r#for: "{input_id}", "{props.label}" }
            textarea {
                class: "ui-textarea",
                "data-ui-prompt-input": "true",
                disabled,
                id: "{input_id}",
                maxlength: "{limit}",
                name: "prompt",
                required: true,
                rows: "3",
                value: "{text}",
                oninput: move |event| draft.set(event.value()),
                onkeydown: move |event| {
                    let modifiers = event.modifiers();

                    if !submit_on_enter || event.key() != Key::Enter || event.is_composing()
                        || modifiers.shift() || modifiers.alt() || modifiers.ctrl() || modifiers.meta()
                    {
                        return;
                    }

                    event.prevent_default();
                    submit();
                },
            }
            div {
                class: HORIZONTAL_STACK_RELATED,
                "data-direction": "horizontal",
                "data-ui-stack": "true",
                if let Some(actions) = props.actions {
                    {actions}
                }
                Button {
                    "data-ui-prompt-send": "true",
                    disabled: send_disabled,
                    r#type: "submit",
                    // Dioxus Native reports no submit events, so the button sends the prompt itself
                    // and keeps the browser from submitting the form again.
                    onclick: move |event: MouseEvent| {
                        event.prevent_default();
                        submit();
                    },
                    "{props.send_label}"
                }
                Button {
                    "data-ui-prompt-stop": "true",
                    disabled,
                    hidden: !pending,
                    variant: ButtonVariant::Secondary,
                    onclick: move |_| {
                        if pending
                            && !disabled
                            && let Some(handler) = on_stop
                        {
                            handler.call(());
                        }
                    },
                    "{props.stop_label}"
                }
            }
            {props.children}
        }
    }
}

/// Lifecycle of a [`StreamMessage`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum StreamMessageStatus {
    /// Not started.
    #[default]
    Idle,
    /// Content is arriving; the content region is marked busy.
    Streaming,
    /// Finished.
    Complete,
    /// Failed.
    Error,
    /// Stopped by the user.
    Canceled,
}

impl StreamMessageStatus {
    /// The `data-status` value.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Idle => "idle",
            Self::Streaming => "streaming",
            Self::Complete => "complete",
            Self::Error => "error",
            Self::Canceled => "canceled",
        }
    }
}

/// Props for [`StreamMessage`].
#[derive(Props, Clone, PartialEq)]
pub struct StreamMessageProps {
    /// Lifecycle state.
    #[props(default)]
    pub status: StreamMessageStatus,
    /// Concise status announced politely, such as `Writing a reply`.
    #[props(into)]
    pub status_label: String,
    /// Accessible name of the message. Defaults to `Assistant`.
    #[props(default = "Assistant".to_string(), into)]
    pub label: String,
    /// Controls after the status, such as copy or retry.
    pub actions: Option<Element>,
    /// Citations shown after the message, usually [`SourceCitation`]s.
    pub sources: Option<Element>,
    /// Extra classes appended after the Lumen classes.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<article>` or global attribute.
    #[props(extends = GlobalAttributes, extends = article)]
    pub attributes: Vec<Attribute>,
    /// The streamed content. It is not a live region, so tokens are not announced one by one.
    pub children: Element,
}

/// An assistant message that separates streaming content from concise status announcements.
#[component]
pub fn StreamMessage(props: StreamMessageProps) -> Element {
    let class = compose([
        Some("ui-message ui-message--assistant ui-stream-message"),
        props.class.as_deref(),
    ]);
    let streaming = props.status == StreamMessageStatus::Streaming;

    rsx! {
        article {
            aria_label: "{props.label}",
            class,
            "data-from": "assistant",
            "data-status": props.status.as_str(),
            ..props.attributes,
            div {
                aria_busy: if streaming { "true" } else { "false" },
                aria_live: "off",
                class: "ui-prose",
                "data-slot": "prose",
                "data-ui-stream-content": "true",
                {props.children}
            }
            div {
                class: HORIZONTAL_STACK_RELATED,
                "data-direction": "horizontal",
                "data-ui-stack": "true",
                span { aria_live: "polite", role: "status", "{props.status_label}" }
                if let Some(actions) = props.actions {
                    {actions}
                }
            }
            if let Some(sources) = props.sources {
                {sources}
            }
        }
    }
}

fn is_unsafe_url_character(character: char) -> bool {
    u32::from(character) <= 32 || character == '\u{7f}' || character == '\\'
}

fn is_forbidden_host_character(byte: u8) -> bool {
    !byte.is_ascii_graphic()
        || matches!(
            byte,
            b'#' | b'%'
                | b'/'
                | b':'
                | b'<'
                | b'>'
                | b'?'
                | b'@'
                | b'['
                | b'\\'
                | b']'
                | b'^'
                | b'|'
        )
}

const HEX_DIGITS: &[u8; 16] = b"0123456789ABCDEF";

fn percent_encode(out: &mut String, text: &str, extra: &[u8]) {
    for character in text.chars() {
        if character.is_ascii() && !extra.contains(&(character as u8)) {
            out.push(character);
        } else {
            let mut buffer = [0; 4];

            for byte in character.encode_utf8(&mut buffer).bytes() {
                out.push('%');
                out.push(char::from(HEX_DIGITS[usize::from(byte >> 4)]));
                out.push(char::from(HEX_DIGITS[usize::from(byte & 0x0f)]));
            }
        }
    }
}

fn is_dot_segment(segment: &str, double: bool) -> bool {
    let lower = segment.to_ascii_lowercase();

    if double {
        matches!(lower.as_str(), ".." | ".%2e" | "%2e." | "%2e%2e")
    } else {
        matches!(lower.as_str(), "." | "%2e")
    }
}

/// Resolves `rest` (`/path?query#fragment`) the way the URL parser serializes it.
fn serialize_path(rest: &str) -> String {
    let (before_fragment, fragment) = match rest.split_once('#') {
        Some((head, fragment)) => (head, Some(fragment)),
        None => (rest, None),
    };
    let (path, query) = match before_fragment.split_once('?') {
        Some((path, query)) => (path, Some(query)),
        None => (before_fragment, None),
    };
    let mut segments: Vec<&str> = Vec::new();
    let raw: Vec<&str> = path.split('/').skip(1).collect();

    for (index, segment) in raw.iter().enumerate() {
        let last = index + 1 == raw.len();

        if is_dot_segment(segment, true) {
            segments.pop();

            if last {
                segments.push("");
            }
        } else if is_dot_segment(segment, false) {
            if last {
                segments.push("");
            }
        } else {
            segments.push(segment);
        }
    }

    let mut out = String::new();

    if segments.is_empty() {
        out.push('/');
    }

    for segment in segments {
        out.push('/');
        percent_encode(&mut out, segment, b"\"<>`{}");
    }

    if let Some(query) = query {
        out.push('?');
        percent_encode(&mut out, query, b"\"<>'");
    }

    if let Some(fragment) = fragment {
        out.push('#');
        percent_encode(&mut out, fragment, b"\"<>`");
    }

    out
}

fn web_citation_href(value: &str) -> Option<String> {
    let (scheme, rest) = value.split_once(':')?;
    let scheme = scheme.to_ascii_lowercase();
    let default_port = match scheme.as_str() {
        "http" => "80",
        "https" => "443",
        _ => return None,
    };
    let rest = rest.trim_start_matches('/');
    let authority_end = rest.find(['/', '?', '#']).unwrap_or(rest.len());
    let (authority, path) = rest.split_at(authority_end);

    if authority.contains('@') {
        return None;
    }

    let (host, port) = if let Some(inner) = authority.strip_prefix('[') {
        let (address, after) = inner.split_once(']')?;

        if address.is_empty()
            || !address
                .bytes()
                .all(|byte| byte.is_ascii_hexdigit() || byte == b':' || byte == b'.')
        {
            return None;
        }

        (
            format!("[{}]", address.to_ascii_lowercase()),
            after.strip_prefix(':'),
        )
    } else {
        let (host, port) = match authority.split_once(':') {
            Some((host, port)) => (host, Some(port)),
            None => (authority, None),
        };

        if host.is_empty() || host.bytes().any(is_forbidden_host_character) {
            return None;
        }

        (host.to_ascii_lowercase(), port)
    };

    let port = match port {
        None | Some("") => None,
        Some(port) if port.len() <= 5 && port.bytes().all(|byte| byte.is_ascii_digit()) => {
            let number: u32 = port.parse().ok()?;

            if number > 65_535 {
                return None;
            }

            let number = number.to_string();
            (number != default_port).then_some(number)
        }
        Some(_) => return None,
    };

    let mut href = format!("{scheme}://{host}");

    if let Some(port) = port {
        href.push(':');
        href.push_str(&port);
    }

    let path = if path.starts_with('/') {
        path.to_string()
    } else {
        format!("/{path}")
    };
    href.push_str(&serialize_path(&path));

    Some(href)
}

/// A safe citation destination: an `http` or `https` URL without credentials (serialized the way
/// the browser URL parser does for common inputs), or a local absolute path such as `/docs`.
/// Executable schemes, protocol-relative URLs, and URLs with control characters, spaces, or
/// backslashes return `None`.
pub fn resolve_source_citation_href(value: &str) -> Option<String> {
    if value.chars().any(is_unsafe_url_character) {
        return None;
    }

    if value.starts_with('/') && !value.starts_with("//") {
        return Some(value.to_string());
    }

    web_citation_href(value)
}

/// Props for [`SourceCitation`].
#[derive(Props, Clone, PartialEq)]
pub struct SourceCitationProps {
    /// Destination. Unsafe values render the citation as plain text.
    #[props(into)]
    pub href: String,
    /// Visible name of the source.
    #[props(into)]
    pub label: String,
    /// Extra classes appended after the Lumen classes.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<a>` or global attribute.
    #[props(extends = GlobalAttributes, extends = a)]
    pub attributes: Vec<Attribute>,
    /// Text after the label, such as a page number.
    pub children: Element,
}

/// A named source link restricted to safe web URLs and local paths.
#[component]
pub fn SourceCitation(props: SourceCitationProps) -> Element {
    let href = resolve_source_citation_href(&props.href);

    if let Some(href) = href {
        let class = compose([Some("ui-link ui-source-citation"), props.class.as_deref()]);

        return rsx! {
            a {
                class,
                "data-slot": "link",
                "data-variant": "default",
                href,
                rel: "noopener noreferrer",
                ..props.attributes,
                "{props.label}"
                {props.children}
            }
        };
    }

    let class = compose([Some("ui-source-citation"), props.class.as_deref()]);

    rsx! {
        span { class, "{props.label}" {props.children} }
    }
}

/// Lifecycle of a [`ToolActivity`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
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
    /// The `data-status` value.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Queued => "queued",
            Self::Running => "running",
            Self::Success => "success",
            Self::Error => "error",
            Self::Canceled => "canceled",
        }
    }
}

/// Props for [`ToolActivity`].
#[derive(Props, Clone, PartialEq)]
pub struct ToolActivityProps {
    /// Summary text naming the tool call.
    #[props(into)]
    pub label: String,
    /// Lifecycle state.
    #[props(default)]
    pub status: ToolActivityStatus,
    /// Concise status, exposed as a status region.
    #[props(into)]
    pub status_label: String,
    /// Controlled disclosure state.
    pub open: Option<bool>,
    /// Initial disclosure state when uncontrolled.
    #[props(default)]
    pub default_open: bool,
    /// Called with the new disclosure state.
    pub on_open_change: Option<EventHandler<bool>>,
    /// Extra classes appended after the Lumen classes.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<details>` or global attribute.
    #[props(extends = GlobalAttributes, extends = details)]
    pub attributes: Vec<Attribute>,
    /// Tool input, progress, or results.
    pub children: Element,
}

/// A disclosure of application-owned tool progress and results.
#[component]
pub fn ToolActivity(props: ToolActivityProps) -> Element {
    let open = use_controllable(props.open, || props.default_open, props.on_open_change);
    let class = compose([
        Some("ui-collapsible ui-tool-activity"),
        props.class.as_deref(),
    ]);

    rsx! {
        details {
            class,
            "data-status": props.status.as_str(),
            "data-ui-collapsible": "true",
            open: open.get(),
            ..props.attributes,
            summary {
                onclick: move |event| {
                    event.prevent_default();
                    open.set(!open.peek());
                },
                "{props.label}"
            }
            div {
                class: VERTICAL_STACK_RELATED,
                "data-direction": "vertical",
                "data-ui-stack": "true",
                span { role: "status", "{props.status_label}" }
                {props.children}
            }
        }
    }
}

/// State of an [`ApprovalCard`] request.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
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
    /// The `data-status` value.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Pending => "pending",
            Self::Approved => "approved",
            Self::Rejected => "rejected",
        }
    }
}

/// The decision an [`ApprovalCard`] requests.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum ApprovalCardResponse {
    /// Approve the request.
    Approve,
    /// Reject the request.
    Reject,
}

impl ApprovalCardResponse {
    /// The `data-ui-approval-response` value.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Approve => "approve",
            Self::Reject => "reject",
        }
    }
}

/// The request an [`ApprovalCard`] emits. The application must still authorize the operation.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct ApprovalCardResponseDetail {
    /// The pending request id.
    pub request_id: String,
    /// The decision.
    pub response: ApprovalCardResponse,
}

/// Props for [`ApprovalCard`].
#[derive(Props, Clone, PartialEq)]
pub struct ApprovalCardProps {
    /// Heading and accessible name, such as `Delete 3 files`.
    #[props(into)]
    pub label: String,
    /// Application-owned id of the pending request.
    #[props(into)]
    pub request_id: String,
    /// Request state; only pending requests accept a decision.
    #[props(default)]
    pub status: ApprovalCardStatus,
    /// Concise status, exposed as a status region.
    #[props(into)]
    pub status_label: String,
    /// Disables both buttons.
    #[props(default)]
    pub disabled: bool,
    /// Approve button text. Defaults to `Approve`.
    #[props(default = "Approve".to_string(), into)]
    pub approve_label: String,
    /// Reject button text. Defaults to `Reject`.
    #[props(default = "Reject".to_string(), into)]
    pub reject_label: String,
    /// Called with the decision.
    pub on_response: Option<EventHandler<ApprovalCardResponseDetail>>,
    /// Extra classes appended after the Lumen classes.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<div>` or global attribute.
    #[props(extends = GlobalAttributes, extends = div)]
    pub attributes: Vec<Attribute>,
    /// Details of the request.
    pub children: Element,
}

/// Collects an explicit decision for an application-owned pending request.
#[component]
pub fn ApprovalCard(props: ApprovalCardProps) -> Element {
    // The markup of a comfortable default `Card`, written out so the root can spread attributes.
    let class = compose([
        Some("ui-card ui-card--comfortable ui-approval-card"),
        props.class.as_deref(),
    ]);
    let locked = props.disabled || props.status != ApprovalCardStatus::Pending;
    let buttons_disabled = locked || props.request_id.is_empty();
    let respond = {
        let request_id = props.request_id.clone();
        let on_response = props.on_response;

        move |response: ApprovalCardResponse| {
            if buttons_disabled {
                return;
            }

            if let Some(handler) = on_response {
                handler.call(ApprovalCardResponseDetail {
                    request_id: request_id.clone(),
                    response,
                });
            }
        }
    };
    let approve = respond.clone();

    rsx! {
        div {
            aria_label: "{props.label}",
            class,
            "data-density": "comfortable",
            "data-disabled": "{props.disabled}",
            "data-request-id": "{props.request_id}",
            "data-slot": "card",
            "data-status": props.status.as_str(),
            "data-ui-approval-card": "true",
            "data-variant": "default",
            ..props.attributes,
            div {
                class: VERTICAL_STACK_GROUP,
                "data-direction": "vertical",
                "data-ui-stack": "true",
                strong { "{props.label}" }
                {props.children}
                span { role: "status", "{props.status_label}" }
                div {
                    class: HORIZONTAL_STACK_RELATED,
                    "data-direction": "horizontal",
                    "data-ui-stack": "true",
                    Button {
                        "data-ui-approval-response": "approve",
                        disabled: locked,
                        onclick: move |_| approve(ApprovalCardResponse::Approve),
                        "{props.approve_label}"
                    }
                    Button {
                        "data-ui-approval-response": "reject",
                        disabled: locked,
                        variant: ButtonVariant::Secondary,
                        onclick: move |_| respond(ApprovalCardResponse::Reject),
                        "{props.reject_label}"
                    }
                }
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::{
        can_submit_prompt_composer, normalize_prompt_composer_limit, resolve_source_citation_href,
    };

    #[test]
    fn prompt_limits_follow_lumen_core() {
        assert_eq!(normalize_prompt_composer_limit(None), 4000);
        assert_eq!(normalize_prompt_composer_limit(Some(0)), 4000);
        assert_eq!(
            normalize_prompt_composer_limit(Some(u32::MAX)),
            2_147_483_647
        );
        assert!(can_submit_prompt_composer(" hi ", 4000));
        assert!(!can_submit_prompt_composer("   ", 4000));
        assert!(!can_submit_prompt_composer("hello", 4));
        // Limits count UTF-16 code units like the browser.
        assert!(!can_submit_prompt_composer("😀😀", 3));
    }

    #[test]
    fn citations_accept_only_safe_destinations() {
        let cases = [
            (
                "https://example.com/report",
                Some("https://example.com/report"),
            ),
            ("HTTPS://Example.COM", Some("https://example.com/")),
            (
                "http://example.com:80/a?b=c#d",
                Some("http://example.com/a?b=c#d"),
            ),
            (
                "https://example.com:8443/x/../y/./z",
                Some("https://example.com:8443/y/z"),
            ),
            (
                "https://example.com/a\"b<c>",
                Some("https://example.com/a%22b%3Cc%3E"),
            ),
            (
                "https://example.com/café",
                Some("https://example.com/caf%C3%A9"),
            ),
            ("https:example.com", Some("https://example.com/")),
            ("/docs/guide", Some("/docs/guide")),
            ("//evil.example", None),
            ("javascript:alert(1)", None),
            ("https://user:pass@example.com", None),
            ("https://example.com/a b", None),
            ("https://exa\\mple.com", None),
            ("https://example.com:99999", None),
            ("https://", None),
            ("data:text/html,hi", None),
            ("", None),
        ];

        for (input, expected) in cases {
            assert_eq!(
                resolve_source_citation_href(input).as_deref(),
                expected,
                "{input}"
            );
        }
    }

    #[test]
    fn citation_resolution_is_linear_for_long_input() {
        let long = format!("https://example.com/{}", "a/".repeat(100_000));
        assert!(resolve_source_citation_href(&long).is_some());
        assert!(resolve_source_citation_href(&"/".repeat(200_000)).is_none());
    }
}
