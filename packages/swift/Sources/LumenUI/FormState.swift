import SwiftUI

// MARK: - Error lookup

extension LumenFormErrors {
    /// Every message for the field `name`, in order. Names compare after trimming.
    public func messages(for name: String) -> [String] {
        let key = name.trimmingCharacters(in: .whitespacesAndNewlines)
        return fields.filter { $0.name == key }.map(\.message)
    }

    /// The field's messages joined by line breaks, or nil when it has none.
    public func message(for name: String) -> String? {
        let messages = messages(for: name)
        return messages.isEmpty ? nil : messages.joined(separator: "\n")
    }

    /// The name of the first field error that can take focus.
    public var firstFocusableField: String? { fields.first(where: \.focusable)?.name }

    /// These errors without the field `name`; other fields and form messages stay.
    public func removingField(_ name: String) -> LumenFormErrors {
        let key = name.trimmingCharacters(in: .whitespacesAndNewlines)
        return LumenFormErrors(fields: fields.filter { $0.name != key }, form: form)
    }
}

// MARK: - Form state

/// Where a form submission stands.
public enum LumenFormStatus: Equatable, Sendable {
    /// Nothing is pending and no outcome is shown.
    case idle
    /// A submission is running; further submissions are ignored.
    case submitting
    /// The last submission returned no errors.
    case succeeded
    /// Local validation or the submission returned field or form errors.
    case invalid
    /// The submission threw an error other than cancellation.
    case failed
}

/// A request to move focus to a field. Each request is new, so asking for the same field twice
/// moves focus twice.
public struct LumenFormFocusRequest: Equatable, Sendable {
    public let field: String
    let id: Int
}

/// Opt-in submission state for a SwiftUI form. Values stay in the app: the state only keeps the
/// returned errors, the submission status and focus requests.
///
/// - `submit(validate:action:)` runs local, cross-field validation first, then the async action. It
///   ignores a second submission while one runs, drops a result that arrives after `reset()`, and
///   treats a cancelled task as no outcome. A thrown error sets `.failed`.
/// - Errors are normalized like `LumenFormErrors`. Read them per field with `message(for:)` and in
///   a summary with `errors`.
/// - `binding(for:_:)` clears a field's errors when its value changes, without touching other fields
///   or form messages.
/// - After invalid input, focus is requested for the first focusable field. Apply requests to a
///   `@FocusState` with `lumenFormFocus(_:focusedField:)`.
@MainActor
public final class LumenFormState: ObservableObject {
    @Published public private(set) var errors: LumenFormErrors
    @Published public private(set) var status: LumenFormStatus = .idle
    @Published public private(set) var focusRequest: LumenFormFocusRequest?
    /// The error the last submission threw, or nil.
    @Published public private(set) var failure: (any Error)?

    private let focusesFirstInvalidField: Bool
    private var generation = 0
    private var focusCount = 0

    /// - Parameter focusesFirstInvalidField: Request focus for the first focusable field with an
    ///   error after a submission is rejected. Defaults to true.
    public init(errors: LumenFormErrors = LumenFormErrors(), focusesFirstInvalidField: Bool = true) {
        self.errors = errors
        self.focusesFirstInvalidField = focusesFirstInvalidField
        status = errors.isEmpty ? .idle : .invalid
    }

    public var isSubmitting: Bool { status == .submitting }

    /// The field's messages joined by line breaks, for `errorMessage` on a labelled field.
    public func message(for name: String) -> LumenTextContent? {
        errors.message(for: name).map(LumenTextContent.verbatim)
    }

    public func messages(for name: String) -> [String] { errors.messages(for: name) }

    public func hasError(_ name: String) -> Bool { !errors.messages(for: name).isEmpty }

    /// Clears the errors of one field after the person edits it. Other fields and form messages stay.
    public func fieldDidChange(_ name: String) {
        guard status != .idle else { return }
        setErrors(errors.removingField(name))
    }

    /// A binding that clears the field's errors when a different value is written.
    public func binding<Value: Equatable>(for name: String, _ value: Binding<Value>) -> Binding<Value> {
        Binding {
            value.wrappedValue
        } set: { [weak self] next in
            let changed = value.wrappedValue != next
            value.wrappedValue = next
            if changed { self?.fieldDidChange(name) }
        }
    }

    /// Shows errors without a submission, for example from a server push. Non-empty errors set
    /// `.invalid`; empty ones return an invalid form to `.idle`.
    public func setErrors(_ errors: LumenFormErrors, focusFirstInvalid: Bool = false) {
        generation += 1
        self.errors = errors
        failure = nil
        focusRequest = nil
        status = errors.isEmpty ? .idle : .invalid
        if focusFirstInvalid { focusFirstInvalidField() }
    }

    /// Requests focus for a field, for example when the person picks it in an error summary.
    public func focus(_ name: String) {
        focusCount += 1
        focusRequest = LumenFormFocusRequest(field: name.trimmingCharacters(in: .whitespacesAndNewlines), id: focusCount)
    }

    /// Clears errors, the outcome and any focus request. A submission still running is ignored
    /// when it finishes.
    public func reset() {
        generation += 1
        errors = LumenFormErrors()
        status = .idle
        failure = nil
        focusRequest = nil
    }

    /// Validates and submits once. Returns true only when the action finished with no errors.
    ///
    /// - Parameters:
    ///   - validate: Local, synchronous checks, including rules that compare fields. Non-empty
    ///     errors stop the submission.
    ///   - action: Sends the values and returns the errors the receiver reported. Return empty
    ///     errors for success. Throwing sets `.failed`; cancellation leaves no outcome.
    @discardableResult
    public func submit(
        validate: () -> LumenFormErrors = { LumenFormErrors() },
        action: @MainActor () async throws -> LumenFormErrors
    ) async -> Bool {
        guard !isSubmitting, !Task.isCancelled else { return false }
        generation += 1
        let current = generation
        failure = nil
        focusRequest = nil
        errors = LumenFormErrors()
        status = .submitting
        let local = validate()
        guard current == generation else { return false }
        guard local.isEmpty else {
            reject(local)
            return false
        }
        do {
            let returned = try await action()
            guard current == generation else { return false }
            guard !Task.isCancelled else {
                status = .idle
                return false
            }
            guard returned.isEmpty else {
                reject(returned)
                return false
            }
            status = .succeeded
            return true
        } catch {
            guard current == generation else { return false }
            if error is CancellationError || Task.isCancelled {
                status = .idle
            } else {
                failure = error
                status = .failed
            }
            return false
        }
    }

    private func reject(_ errors: LumenFormErrors) {
        self.errors = errors
        status = .invalid
        focusFirstInvalidField()
    }

    private func focusFirstInvalidField() {
        guard focusesFirstInvalidField, let field = errors.firstFocusableField else { return }
        focus(field)
    }
}

// MARK: - Focus

extension View {
    /// Moves `focusedField` to each field the form state asks for: the first invalid field after a
    /// rejected submission and fields picked in an error summary. Use the field names in the errors
    /// as the `focused(_:equals:)` values.
    public func lumenFormFocus(_ form: LumenFormState, focusedField: FocusState<String?>.Binding) -> some View {
        lumenOnValueChange(of: form.focusRequest) { request in
            if let request { focusedField.wrappedValue = request.field }
        }
    }
}
