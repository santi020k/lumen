#if os(iOS) || os(macOS) || os(visionOS)
import SwiftUI

struct LumenDialogSubmission {
    private(set) var pending = false
    private(set) var failed = false
    private(set) var errors = LumenFormErrors()

    var firstInvalidField: String? { errors.fields.first(where: \.focusable)?.name }

    mutating func begin() {
        guard !pending else { return }
        errors = LumenFormErrors()
        failed = false
        pending = true
    }

    /// A missing result means transport failure. Only an explicit, empty result closes the sheet.
    mutating func finish(_ result: LumenFormErrors?) -> Bool {
        guard pending else { return false }
        pending = false
        failed = result == nil
        errors = result ?? LumenFormErrors()
        return !failed && errors.isEmpty
    }
}

/// A sheet with a host-owned draft. Match the field names in the returned errors to
/// the focus binding passed to the content builder.
public struct LumenDialogForm<Fields: View>: View {
    @Environment(\.dismiss) private var dismiss
    @State private var submission = LumenDialogSubmission()
    @FocusState private var focusedField: String?
    @AccessibilityFocusState private var failureFocused: Bool

    private let title: LumenTextContent
    private let description: LumenTextContent?
    private let submitLabel: LumenTextContent
    private let cancelLabel: LumenTextContent
    private let loadingLabel: LumenTextContent
    private let failureLabel: LumenTextContent
    private let errorHeading: LumenTextContent
    private let initialFocus: String?
    private let submit: @MainActor () async throws -> LumenFormErrors
    private let fields: (FocusState<String?>.Binding, LumenFormErrors) -> Fields

    public init(
        _ title: LumenTextContent,
        description: LumenTextContent? = nil,
        submitLabel: LumenTextContent = .localizedKey("Save"),
        cancelLabel: LumenTextContent = .localizedKey("Cancel"),
        loadingLabel: LumenTextContent = .localizedKey("Saving"),
        failureLabel: LumenTextContent = .localizedKey("Could not save. Try again."),
        errorHeading: LumenTextContent = .localizedKey("There is a problem"),
        initialFocus: String? = nil,
        submit: @escaping @MainActor () async throws -> LumenFormErrors,
        @ViewBuilder fields: @escaping (FocusState<String?>.Binding, LumenFormErrors) -> Fields
    ) {
        self.title = title
        self.description = description
        self.submitLabel = submitLabel
        self.cancelLabel = cancelLabel
        self.loadingLabel = loadingLabel
        self.failureLabel = failureLabel
        self.errorHeading = errorHeading
        self.initialFocus = initialFocus
        self.submit = submit
        self.fields = fields
    }

    public var body: some View {
        LumenSheetLayout(title: title, description: description, scrollable: true,
                         sheetContent: form, actions: actions)
            .interactiveDismissDisabled(submission.pending)
            .onAppear { focusedField = initialFocus }
            .task(id: submission.pending) {
                guard submission.pending, !Task.isCancelled else { return }
                let result = try? await submit()
                guard !Task.isCancelled else { return }
                if submission.finish(result) {
                    dismiss()
                } else {
                    focusedField = submission.firstInvalidField
                    failureFocused = submission.failed
                }
            }
    }

    private var form: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.md) {
            if submission.failed {
                LumenText(failureLabel, tone: .danger).accessibilityFocused($failureFocused)
            }
            LumenErrorSummary(errorHeading, errors: submission.errors) { field in
                focusedField = field.name
            }
            fields($focusedField, submission.errors)
                .disabled(submission.pending)
                .onSubmit(of: .text, requestSubmission)
        }
    }

    private var actions: some View {
        LumenButtonGroup {
            LumenButton(cancelLabel, intent: .quiet, role: .cancel, disabled: submission.pending) {
                guard !submission.pending else { return }
                dismiss()
            }
            .keyboardShortcut(.cancelAction)
            LumenButton(submitLabel, loading: submission.pending, loadingAccessibilityValue: loadingLabel,
                        action: requestSubmission)
                .keyboardShortcut(.defaultAction)
        }
    }

    private func requestSubmission() {
        guard !submission.pending else { return }
        focusedField = nil
        submission.begin()
    }
}
#endif
