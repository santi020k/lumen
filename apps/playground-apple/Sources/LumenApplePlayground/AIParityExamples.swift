// cspell:words Asistente
import LumenIcons
import LumenUI
import SwiftUI

// Synthetic chat content: no real people, accounts or services.

struct MessageParityExample: View {
    var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.md) {
            LumenMessage("What changed in \(PlaygroundLinks.lumenRelease) for SwiftUI?", from: .user)
            LumenMessage(from: .assistant) {
                Text(verbatim: "You can now add icons, fonts, and phone support separately. Your app only bundles what it uses.")
            } avatar: {
                LumenAvatar(fallback: "AI", size: .sm)
            }
            LumenMessage(from: .user) {
                Text(verbatim: "Great, thanks!")
            } avatar: {
                LumenAvatar(fallback: "ME", size: .sm)
            }
            LumenMessage("Messages keep their text verbatim, so **Markdown** stays literal.")
        }
    }
}

struct StreamMessageParityExample: View {
    @State private var status = LumenStreamStatus.streaming

    private var statusLabel: String {
        switch status {
        case .idle: "Waiting to start"
        case .streaming: "Writing a response…"
        case .complete: "Response complete"
        case .error: "The response failed. Try again."
        case .canceled: "Response stopped"
        }
    }

    var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.xl) {
            LumenStreamMessage(status: status, statusLabel: statusLabel) {
                Text(verbatim: "Start with the release notes, then review the migration guide for renamed tokens.")
            }
            LumenButton(.verbatim("Next status"), intent: .secondary, size: .sm, action: advance)
            LumenStreamMessage(status: .complete, statusLabel: "Answered in 4 seconds") {
                Text(verbatim: "Install the package, wrap the root view in a theme and compose screens from Lumen components.")
            } actions: {
                #if os(iOS) || os(macOS) || os(visionOS)
                LumenMessageActions(messageId: "answer-1", copyValue: "Install the package, wrap the root view in a theme.",
                                    retry: true)
                #endif
            } sources: {
                HStack(spacing: LumenSpacing.sm) {
                    LumenSourceCitation("Getting started", href: "https://lumen.santi020k.com/docs")
                    LumenSourceCitation("Apple guide", href: "https://lumen.santi020k.com/docs/apple")
                }
            }
        }
    }

    private func advance() {
        let cases = LumenStreamStatus.allCases
        let index = cases.firstIndex(of: status) ?? 0
        status = cases[(index + 1) % cases.count]
    }
}

struct ApprovalCardParityExample: View {
    @State private var status = LumenApprovalStatus.pending
    @State private var disabled = false

    private var statusLabel: String {
        switch status {
        case .pending: "Waiting for your decision"
        case .approved: "Approved. The deployment will start shortly."
        case .rejected: "Rejected. Nothing was changed."
        }
    }

    var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.md) {
            LumenApprovalCard("Deploy release \(PlaygroundCatalog.lumenVersion)",
                              requestId: "deploy-\(PlaygroundCatalog.lumenVersion)", status: status, statusLabel: statusLabel,
                              disabled: disabled, onResponse: { _, response in
                status = response == .approve ? .approved : .rejected
            }) {
                Text(verbatim: "The assistant wants to publish the documentation site to the preview environment.")
            }
            LumenButton(.verbatim("Reset request"), intent: .secondary, size: .sm) { status = .pending }
            LumenToggle("Disabled", isOn: $disabled)
        }
    }
}

struct SourceCitationParityExample: View {
    var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.sm) {
            LumenText(.verbatim("Links open safe web destinations"), variant: .caption, tone: .muted)
            HStack(spacing: LumenSpacing.sm) {
                LumenSourceCitation("Lumen docs", href: "https://lumen.santi020k.com/docs")
                LumenSourceCitation("Apple guide", href: "https://lumen.santi020k.com/docs/apple")
            }
            LumenText(.verbatim("Unsafe or missing sources stay inert"), variant: .caption, tone: .muted)
            HStack(spacing: LumenSpacing.sm) {
                LumenSourceCitation("Script link", href: "javascript:alert(1)")
                LumenSourceCitation("Local note", href: nil)
            }
        }
    }
}

#if os(iOS) || os(macOS) || os(visionOS)
struct PromptComposerParityExample: View {
    @State private var draft = "Draft a short summary of the release notes"
    @State private var pending = false
    @State private var disabled = false
    @State private var submitOnEnter = true
    @State private var log = "Nothing sent yet"

    var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.md) {
            LumenPromptComposer(text: $draft, maxLength: 280, disabled: disabled, pending: pending,
                                submitOnEnter: submitOnEnter, onSubmit: { prompt in
                log = "Sent: \(prompt)"
                draft = ""
                pending = true
            }, onStop: {
                log = "Stopped the response"
                pending = false
            }) {
                LumenIconButton(name: .paperclip, label: "Attach a file", size: .sm) { log = "Attach requested" }
            }
            LumenText(.verbatim(log), variant: .caption, tone: .muted)
            LumenToggle("Pending response", isOn: $pending)
            LumenToggle("Disabled", isOn: $disabled)
            LumenToggle("Return sends", isOn: $submitOnEnter)
        }
    }
}

struct ReasoningParityExample: View {
    @State private var status = LumenStreamStatus.streaming

    var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.md) {
            LumenReasoning(status == .streaming ? "Thinking…" : "Thought for 12 seconds", status: status) {
                Text(verbatim: "The question asks for the native availability, so I checked each platform adapter.")
                Text(verbatim: "Composer input needs a multiline editor, which tvOS and watchOS lack.")
            }
            LumenButton(.verbatim(status == .streaming ? "Finish thinking" : "Think again"), intent: .secondary,
                        size: .sm) {
                status = status == .streaming ? .complete : .streaming
            }
            LumenReasoning("Thought for 4 seconds") {
                Text(verbatim: "Collapsed by default once the reasoning is complete.")
            }
        }
    }
}

struct MessageActionsParityExample: View {
    @State private var feedback: LumenMessageFeedback? = .positive
    @State private var log = "No action yet"

    var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.md) {
            LumenMessage("Here is a summary of the latest changes.")
            LumenMessageActions(messageId: "answer-2", copyValue: "Here is a summary of the latest changes.",
                                onCopy: { _, _ in log = "Copied the answer" }, retry: true,
                                onRetry: { _ in log = "Retry requested" }, feedback: $feedback,
                                onFeedback: { _, value in log = "Rating: \(value?.rawValue ?? "cleared")" })
            LumenText(.verbatim(log), variant: .caption, tone: .muted)
            LumenText(.verbatim("Disabled while streaming: copy stays available"), variant: .caption, tone: .muted)
            LumenMessageActions(messageId: "answer-3", copyValue: "Partial answer", retry: true, disabled: true)
        }
    }
}

struct PromptSuggestionsParityExample: View {
    @State private var disabled = false
    @State private var selected = "Choose a suggestion"

    private let suggestions = [
        LumenPromptSuggestion("Summarize this thread"),
        LumenPromptSuggestion("Translate", value: "Translate the last answer to Spanish"),
        LumenPromptSuggestion("Draft a reply"),
        LumenPromptSuggestion("Explain the migration steps for renamed tokens in plain language"),
        LumenPromptSuggestion("   ")
    ]

    var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.md) {
            LumenPromptSuggestions(suggestions, disabled: disabled) { selected = "Selected: \($0)" }
            LumenText(.verbatim(selected), variant: .caption, tone: .muted)
            LumenToggle("Disabled", isOn: $disabled)
        }
    }
}

struct ToolActivityParityExample: View {
    @State private var status = LumenToolStatus.running
    @State private var expanded = true

    private var statusLabel: String {
        switch status {
        case .queued: "Queued"
        case .running: "Searching 3 sources…"
        case .success: "Found 3 matching pages"
        case .error: "The search failed"
        case .canceled: "Search canceled"
        }
    }

    var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.md) {
            LumenToolActivity("Search documentation", status: status, statusLabel: statusLabel, isExpanded: $expanded) {
                Text(verbatim: "Query: “prompt composer keyboard”")
            }
            LumenButton(.verbatim("Next status"), intent: .secondary, size: .sm, action: advance)
            LumenToolActivity("Read release notes", status: .success, statusLabel: "Read 2 files") {
                Text(verbatim: "CHANGELOG.md, docs/migration.md")
            }
        }
    }

    private func advance() {
        let cases = LumenToolStatus.allCases
        let index = cases.firstIndex(of: status) ?? 0
        status = cases[(index + 1) % cases.count]
    }
}
#endif
