#if os(iOS) || os(macOS) || os(visionOS)
import SwiftUI

struct LumenInlineDraft {
    private(set) var editing = false
    var text = ""
    private(set) var error: LumenTextContent?

    mutating func begin(_ value: String) {
        editing = true
        text = value
        error = nil
    }

    mutating func cancel() { self = Self() }

    mutating func save(validate: (String) -> LumenTextContent?) -> String? {
        guard editing else { return nil }
        let value = text.trimmingCharacters(in: .whitespacesAndNewlines)
        error = validate(value)
        guard error == nil else { return nil }
        cancel()
        return value
    }
}

/// Edits a private draft and writes a changed, validated value to the binding on Save.
public struct LumenInlineEdit: View {
    @Binding private var value: String
    @State private var draft = LumenInlineDraft()
    @FocusState private var fieldFocused: Bool
    @AccessibilityFocusState private var editFocused: Bool

    private let label: LumenTextContent
    private let editLabel: LumenTextContent
    private let saveLabel: LumenTextContent
    private let cancelLabel: LumenTextContent
    private let validate: (String) -> LumenTextContent?

    public init(
        _ label: LumenTextContent,
        value: Binding<String>,
        editLabel: LumenTextContent = .localizedKey("Edit"),
        saveLabel: LumenTextContent = .localizedKey("Save"),
        cancelLabel: LumenTextContent = .localizedKey("Cancel"),
        validate: @escaping (String) -> LumenTextContent? = { _ in nil }
    ) {
        self.label = label
        _value = value
        self.editLabel = editLabel
        self.saveLabel = saveLabel
        self.cancelLabel = cancelLabel
        self.validate = validate
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.sm) {
            LumenText(label, variant: .label)
            if draft.editing {
                LumenTextField(label, text: $draft.text, errorMessage: draft.error)
                    .focused($fieldFocused)
                    .onAppear { fieldFocused = true }
                    .onSubmit(save)
                    .submitScope()
                if let error = draft.error { LumenText(error, variant: .caption, tone: .danger) }
                LumenButtonGroup {
                    LumenButton(saveLabel, action: save)
                    LumenButton(cancelLabel, intent: .quiet, role: .cancel) { draft.cancel() }
                        .keyboardShortcut(.cancelAction)
                }
            } else {
                LumenText(.verbatim(value))
                LumenButton(editLabel, intent: .secondary) { draft.begin(value) }
                    .accessibilityFocused($editFocused)
            }
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(label.text)
        .lumenOnValueChange(of: draft.editing) { editing in
            if !editing { editFocused = true }
        }
    }

    private func save() {
        guard let next = draft.save(validate: validate) else {
            fieldFocused = true
            return
        }
        if value != next { value = next }
    }
}
#endif
