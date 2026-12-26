// cspell:words Autocapitalization
import Foundation
import SwiftUI

// App support screens that most products repeat: an About header, external links, diagnostics
// export and clearing, and a bug or idea feedback form. Every label, link and action comes from the
// app, so each product keeps its own localization, routing and backend.

// MARK: - App version

/// The marketing version and build number of an app bundle.
public struct LumenAppVersion: Equatable, Sendable {
    public let version: String
    public let build: String

    public init(version: String, build: String) {
        self.version = version
        self.build = build
    }

    /// Reads `CFBundleShortVersionString` and `CFBundleVersion`, or returns nil when either is missing.
    public init?(bundle: Bundle = .main) {
        guard
            let version = bundle.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String,
            let build = bundle.object(forInfoDictionaryKey: "CFBundleVersion") as? String,
            !version.isEmpty, !build.isEmpty
        else { return nil }
        self.init(version: version, build: build)
    }

    /// Formats the pair with a localized pattern such as `"Version %@ (%@)"`.
    public func formatted(_ format: String = "Version %@ (%@)") -> String {
        String(format: format, version, build)
    }
}

// MARK: - Feedback model

/// Whether a feedback message reports a problem or suggests an idea.
public enum LumenFeedbackKind: String, CaseIterable, Identifiable, Sendable {
    case bug
    case idea

    public var id: Self { self }
}

/// A trimmed, validated feedback message that is ready to send.
public struct LumenFeedbackSubmission: Equatable, Sendable {
    public let kind: LumenFeedbackKind
    public let subject: String
    public let details: String
    /// The reply address, or nil when the person left it empty.
    public let email: String?
}

/// The editable state of a feedback form, with the limits and checks the form applies.
public struct LumenFeedbackDraft: Equatable, Sendable {
    public static let subjectLength = 5 ... 120
    public static let detailsLength = 20 ... 2_000
    public static let emailMaximumLength = 254

    public var kind: LumenFeedbackKind
    public var subject: String { didSet { subject = String(subject.prefix(Self.subjectLength.upperBound)) } }
    public var details: String { didSet { details = String(details.prefix(Self.detailsLength.upperBound)) } }
    public var email: String { didSet { email = String(email.prefix(Self.emailMaximumLength)) } }

    public init(kind: LumenFeedbackKind = .bug, subject: String = "", details: String = "", email: String = "") {
        self.kind = kind
        self.subject = String(subject.prefix(Self.subjectLength.upperBound))
        self.details = String(details.prefix(Self.detailsLength.upperBound))
        self.email = String(email.prefix(Self.emailMaximumLength))
    }

    /// The message to send, or nil while a field is too short, too long, or the email is malformed.
    public var submission: LumenFeedbackSubmission? {
        let subject = subject.trimmingCharacters(in: .whitespacesAndNewlines)
        let details = details.trimmingCharacters(in: .whitespacesAndNewlines)
        let email = email.trimmingCharacters(in: .whitespacesAndNewlines)
        guard
            Self.subjectLength.contains(subject.count),
            Self.detailsLength.contains(details.count),
            email.isEmpty || Self.isEmail(email)
        else { return nil }
        return LumenFeedbackSubmission(kind: kind, subject: subject, details: details, email: email.isEmpty ? nil : email)
    }

    public var canSubmit: Bool { submission != nil }

    /// Clears the message and keeps the chosen kind.
    public mutating func reset() {
        self = LumenFeedbackDraft(kind: kind)
    }

    static func isEmail(_ value: String) -> Bool {
        value.range(of: #"^[^\s@]+@[^\s@]+\.[^\s@]+$"#, options: .regularExpression) != nil
    }
}

#if os(iOS) || os(macOS) || os(visionOS)

    // MARK: - About

    /// The top of an About screen: the app's mark, a short story, and its version.
    public struct LumenAboutHeader<Brand: View>: View {
        private let brand: Brand
        private let story: LumenTextContent?
        private let version: LumenTextContent?

        /// - Parameters:
        ///   - story: One or two sentences about the app.
        ///   - version: Usually `LumenAppVersion()?.formatted(...)`, wrapped in `.verbatim`.
        public init(story: LumenTextContent? = nil, version: LumenTextContent? = nil, @ViewBuilder brand: () -> Brand) {
            self.brand = brand()
            self.story = story
            self.version = version
        }

        public var body: some View {
            VStack(spacing: LumenSpacing.md) {
                brand
                if let story {
                    LumenText(story, tone: .soft)
                }
                if let version {
                    LumenText(version, variant: .caption, tone: .muted)
                        .monospacedDigit()
                        .textSelection(.enabled)
                }
            }
            .multilineTextAlignment(.center)
            .fixedSize(horizontal: false, vertical: true)
            .frame(maxWidth: .infinity)
        }
    }

    /// A settings row that opens a web page, such as the website, terms or privacy policy.
    public struct LumenExternalLinkRow: View {
        @Environment(\.lumenTheme) private var theme
        private let title: String
        private let destination: URL
        private let source: LumenIconSource?

        /// A link row led by an SF Symbol. `LumenIcons` adds `icon:` for the shared Lumen catalog.
        public init(_ title: String, destination: URL, systemName: String? = nil) {
            self.init(title, destination: destination, source: systemName.map(LumenIconSource.system))
        }

        package init(_ title: String, destination: URL, source: LumenIconSource?) {
            self.title = title
            self.destination = destination
            self.source = source
        }

        public var body: some View {
            LumenLink(destination: destination) {
                row
                    .accessibilityElement(children: .ignore)
                    .accessibilityLabel(Text(verbatim: title))
                    .accessibilityAddTraits(.isLink)
            }
            .buttonStyle(.plain)
        }

        private var row: some View {
            LumenSettingsRow(LocalizedStringKey(title), description: nil, source: source, action: nil) { indicator }
        }

        private var indicator: some View {
            Image(systemName: "arrow.up.right")
                .font(.footnote)
                .foregroundStyle(theme.colors.inkSoft)
                .accessibilityHidden(true)
        }
    }

    // MARK: - Diagnostics

    /// Exports an on-device diagnostic report through the share sheet and clears it after a
    /// confirmation. `clear` returns false when the history could not be removed.
    public struct LumenDiagnosticsControls: View {
        /// The text of every control, so the app can localize it.
        public struct Labels: Sendable {
            public var export: String
            public var clear: String
            public var clearTitle: String
            public var clearMessage: String
            public var cancel: String
            public var clearFailedTitle: String
            public var clearFailedMessage: String?
            public var dismiss: String

            public init(
                export: String = "Export Diagnostic Report",
                clear: String = "Clear Diagnostic History",
                clearTitle: String = "Clear Diagnostic History?",
                clearMessage: String = "This permanently removes the diagnostic events stored on this device.",
                cancel: String = "Cancel",
                clearFailedTitle: String = "Could Not Clear Diagnostics",
                clearFailedMessage: String? = nil,
                dismiss: String = "OK"
            ) {
                self.export = export
                self.clear = clear
                self.clearTitle = clearTitle
                self.clearMessage = clearMessage
                self.cancel = cancel
                self.clearFailedTitle = clearFailedTitle
                self.clearFailedMessage = clearFailedMessage
                self.dismiss = dismiss
            }
        }

        private let report: String
        private let canClear: Bool
        private let labels: Labels
        private let clear: () -> Bool

        @State private var isConfirmingClear = false
        @State private var showsClearFailure = false

        public init(report: String, canClear: Bool, labels: Labels = Labels(), clear: @escaping () -> Bool) {
            self.report = report
            self.canClear = canClear
            self.labels = labels
            self.clear = clear
        }

        public var body: some View {
            VStack(alignment: .leading, spacing: LumenSpacing.sm) {
                LumenShareButton(item: report) {
                    Label(labels.export, systemImage: "square.and.arrow.up")
                        .frame(maxWidth: .infinity)
                }
                .accessibilityIdentifier("export-diagnostic-report")

                LumenButton(intent: .quiet, tone: .danger, role: .destructive, disabled: !canClear, action: {
                    isConfirmingClear = true
                }) {
                    Label(labels.clear, systemImage: "trash")
                        .frame(maxWidth: .infinity)
                }
                .accessibilityIdentifier("clear-diagnostic-history")
            }
            .lumenAlertDialog(
                isPresented: $isConfirmingClear,
                title: LocalizedStringKey(labels.clearTitle),
                description: LocalizedStringKey(labels.clearMessage),
                confirmLabel: LocalizedStringKey(labels.clear),
                cancelLabel: LocalizedStringKey(labels.cancel),
                confirmRole: .destructive
            ) {
                if !clear() { showsClearFailure = true }
            }
            .alert(Text(verbatim: labels.clearFailedTitle), isPresented: $showsClearFailure) {
                Button(labels.dismiss, role: .cancel) {}
            } message: {
                if let message = labels.clearFailedMessage { Text(verbatim: message) }
            }
        }
    }

    // MARK: - Feedback form

    /// A bug report or idea form: kind, subject, details and an optional reply email, with length
    /// limits, validation, a loading submit button, and success and failure alerts.
    ///
    /// `send` delivers the message; throw to show `failureMessage(error)`. `attachment` shows what a
    /// bug report includes, such as a diagnostics summary.
    public struct LumenFeedbackForm<Attachment: View>: View {
        /// The text of every field and message, so the app can localize it.
        public struct Labels: Sendable {
            public var kind: String
            public var bug: String
            public var idea: String
            public var subject: String
            public var bugPlaceholder: String
            public var ideaPlaceholder: String
            public var email: String
            public var emailFooter: String
            public var sendBug: String
            public var sendIdea: String
            public var sentTitle: String
            public var bugSent: String
            public var ideaSent: String
            public var failedTitle: String
            public var done: String

            public init(
                kind: String = "Type",
                bug: String = "Problem",
                idea: String = "Idea",
                subject: String = "Subject",
                bugPlaceholder: String = "What happened, and what did you expect?",
                ideaPlaceholder: String = "What would you like to see?",
                email: String = "Email (optional)",
                emailFooter: String = "Add an email only if you want a reply.",
                sendBug: String = "Send Report",
                sendIdea: String = "Send Idea",
                sentTitle: String = "Thank You",
                bugSent: String = "Your report was sent.",
                ideaSent: String = "Your idea was sent.",
                failedTitle: String = "Could Not Send",
                done: String = "Done"
            ) {
                self.kind = kind
                self.bug = bug
                self.idea = idea
                self.subject = subject
                self.bugPlaceholder = bugPlaceholder
                self.ideaPlaceholder = ideaPlaceholder
                self.email = email
                self.emailFooter = emailFooter
                self.sendBug = sendBug
                self.sendIdea = sendIdea
                self.sentTitle = sentTitle
                self.bugSent = bugSent
                self.ideaSent = ideaSent
                self.failedTitle = failedTitle
                self.done = done
            }
        }

        private enum Field { case subject, details, email }

        private let labels: Labels
        private let send: @Sendable (LumenFeedbackSubmission) async throws -> Void
        private let failureMessage: (Error) -> String
        private let attachment: Attachment

        @State private var draft: LumenFeedbackDraft
        @State private var isSending = false
        @State private var showsSuccess = false
        @State private var failure: String?
        @FocusState private var focusedField: Field?

        public init(
            initialKind: LumenFeedbackKind = .bug,
            labels: Labels = Labels(),
            failureMessage: @escaping (Error) -> String = { _ in "Try again in a moment." },
            send: @escaping @Sendable (LumenFeedbackSubmission) async throws -> Void,
            @ViewBuilder attachment: () -> Attachment
        ) {
            self.labels = labels
            self.send = send
            self.failureMessage = failureMessage
            self.attachment = attachment()
            _draft = State(initialValue: LumenFeedbackDraft(kind: initialKind))
        }

        public var body: some View {
            VStack(alignment: .leading, spacing: LumenSpacing.lg) {
                LumenSegmentedControl(
                    labels.kind,
                    selection: $draft.kind,
                    options: [
                        LumenSelectionOption(labels.bug, value: .bug),
                        LumenSelectionOption(labels.idea, value: .idea),
                    ]
                )
                // Edits made while sending would be missing from the submission and lost on reset.
                .disabled(isSending)
                .accessibilityIdentifier("feedback-kind")

                LumenTextField(labels.subject, text: $draft.subject)
                    .focused($focusedField, equals: .subject)
                    .disabled(isSending)
                    .accessibilityIdentifier("feedback-subject")
                    .modifier(SentenceCapitalization())

                LumenTextarea(
                    .verbatim(draft.kind == .bug ? labels.bugPlaceholder : labels.ideaPlaceholder),
                    text: $draft.details,
                    lineLimit: 5 ... 10
                )
                .focused($focusedField, equals: .details)
                .disabled(isSending)
                .accessibilityIdentifier("feedback-details")
                .modifier(SentenceCapitalization())

                VStack(alignment: .leading, spacing: LumenSpacing.xs) {
                    LumenTextField(labels.email, text: $draft.email)
                        .focused($focusedField, equals: .email)
                        .disabled(isSending)
                        .autocorrectionDisabled()
                        .accessibilityIdentifier("feedback-email")
                        .modifier(EmailKeyboard())
                    LumenText(.verbatim(labels.emailFooter), variant: .caption, tone: .muted)
                }

                if draft.kind == .bug {
                    attachment
                        .disabled(isSending)
                }

                LumenButton(
                    loading: isSending,
                    loadingAccessibilityValue: .verbatim(sendLabel),
                    disabled: !draft.canSubmit,
                    action: submit
                ) {
                    Text(verbatim: sendLabel).frame(maxWidth: .infinity)
                }
                .accessibilityIdentifier("submit-feedback")
            }
            .alert(Text(verbatim: labels.sentTitle), isPresented: $showsSuccess) {
                Button(labels.done, role: .cancel) {}
            } message: {
                Text(verbatim: draft.kind == .bug ? labels.bugSent : labels.ideaSent)
            }
            .alert(
                Text(verbatim: labels.failedTitle),
                isPresented: Binding(get: { failure != nil }, set: { if !$0 { failure = nil } })
            ) {
                Button(labels.done, role: .cancel) {}
            } message: {
                Text(verbatim: failure ?? "")
            }
        }

        private var sendLabel: String { draft.kind == .bug ? labels.sendBug : labels.sendIdea }

        private func submit() {
            guard let submission = draft.submission, !isSending else { return }
            isSending = true
            focusedField = nil
            Task { @MainActor in
                defer { isSending = false }
                do {
                    try await send(submission)
                    draft.reset()
                    showsSuccess = true
                } catch {
                    failure = failureMessage(error)
                }
            }
        }
    }

    public extension LumenFeedbackForm where Attachment == EmptyView {
        init(
            initialKind: LumenFeedbackKind = .bug,
            labels: Labels = Labels(),
            failureMessage: @escaping (Error) -> String = { _ in "Try again in a moment." },
            send: @escaping @Sendable (LumenFeedbackSubmission) async throws -> Void
        ) {
            self.init(initialKind: initialKind, labels: labels, failureMessage: failureMessage, send: send) {
                EmptyView()
            }
        }
    }

    private struct SentenceCapitalization: ViewModifier {
        func body(content: Content) -> some View {
            #if os(iOS) || os(visionOS)
                content.textInputAutocapitalization(.sentences)
            #else
                content
            #endif
        }
    }

    private struct EmailKeyboard: ViewModifier {
        func body(content: Content) -> some View {
            #if os(iOS) || os(visionOS)
                content.keyboardType(.emailAddress).textContentType(.emailAddress).textInputAutocapitalization(.never)
            #else
                content
            #endif
        }
    }

#endif
