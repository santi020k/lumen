#if os(iOS) || os(macOS) || os(visionOS)
import SwiftUI

func toggleLumenMultiSelection(_ values: Set<String>, value: String) -> Set<String> {
    var proposal = values
    if proposal.contains(value) { proposal.remove(value) } else { proposal.insert(value) }
    return proposal
}

/// Immediate controlled selection; the application supplies search results and owns requests.
public struct LumenMultiSelect: View {
    @Binding private var values: Set<String>
    @Binding private var query: String
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenControlDensity) private var density
    @Environment(\.lumenTheme) private var theme
    @State private var open = false
    private let label: String
    private let options: [LumenAutocompleteOption<String>]
    private let description: String?
    private let errorMessage: String?
    private let loading: Bool
    private let resultsErrorMessage: String?
    private let onRetry: (() -> Void)?
    private let readOnly: Bool
    private let chooseLabel: String
    private let searchLabel: String
    private let clearSearchLabel: String
    private let doneLabel: String
    private let emptyLabel: String
    private let loadingLabel: String
    private let retryLabel: String
    private let selectionLabel: (Int) -> String
    private let removeLabel: (String) -> String

    public init(_ label: String, values: Binding<Set<String>>, query: Binding<String>, options: [LumenAutocompleteOption<String>],
                description: String? = nil, errorMessage: String? = nil, loading: Bool = false, resultsErrorMessage: String? = nil,
                onRetry: (() -> Void)? = nil, readOnly: Bool = false, chooseLabel: String = "Choose options",
                searchLabel: String = "Search options", clearSearchLabel: String = "Clear search", doneLabel: String = "Done",
                emptyLabel: String = "No matching options", loadingLabel: String = "Loading options", retryLabel: String = "Retry",
                selectionLabel: @escaping (Int) -> String = { "\($0) selected" },
                removeLabel: @escaping (String) -> String = { "Remove \($0)" }) {
        precondition(Set(options.map(\.value)).count == options.count, "MultiSelect values must be unique")
        precondition(options.allSatisfy { !$0.value.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty && !$0.label.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty }, "MultiSelect values and labels must be nonempty")
        self.label = label
        _values = values
        _query = query
        self.options = options
        self.description = description
        self.errorMessage = errorMessage
        self.loading = loading
        self.resultsErrorMessage = resultsErrorMessage
        self.onRetry = onRetry
        self.readOnly = readOnly
        self.chooseLabel = chooseLabel
        self.searchLabel = searchLabel
        self.clearSearchLabel = clearSearchLabel
        self.doneLabel = doneLabel
        self.emptyLabel = emptyLabel
        self.loadingLabel = loadingLabel
        self.retryLabel = retryLabel
        self.selectionLabel = selectionLabel
        self.removeLabel = removeLabel
    }

    private var editable: Bool { isEnabled && !readOnly }
    private var presentation: Binding<Bool> { Binding(get: { open && editable }, set: { open = $0 && editable }) }
    private var queryBinding: Binding<String> { Binding(get: { query }, set: { if editable { query = $0 } }) }

    public var body: some View {
        LumenFieldGroup(.verbatim(label), description: description.map(LumenTextContent.verbatim), errorMessage: errorMessage.map(LumenTextContent.verbatim)) {
            trigger
            if !values.isEmpty {
                // Selected values read as removable chips; unavailable values keep their raw value.
                LumenFlowLayout(spacing: LumenSpacing.xs) {
                    ForEach(values.sorted(), id: \.self) { value in
                        let option = options.first { $0.value == value }
                        let name = option?.label ?? value
                        let remove: (() -> Void)? = editable && option?.disabled != true ? { _ = values.remove(value) } : nil
                        LumenChip(content: .verbatim(name), removeLabel: .verbatim(removeLabel(name)), onRemove: remove)
                    }
                }
            }
        }
        .task(id: editable) { if !editable { open = false } }
        .lumenSheetContent(isPresented: presentation, title: .verbatim(label), scrollable: false, actions: {
            LumenButton(.verbatim(doneLabel)) { open = false }
        }) {
            VStack(alignment: .leading, spacing: LumenSpacing.md) {
                LumenSearchField(searchLabel, text: queryBinding, clearLabel: clearSearchLabel)
                    .accessibilityLabel(Text(verbatim: searchLabel))
                results
            }
        }
    }

    /// A field-styled trigger that summarizes the selection and opens the option sheet.
    private var trigger: some View {
        let chrome = LumenFieldChrome.resolve(theme: theme, focused: open && editable, invalid: errorMessage != nil,
                                              readOnly: readOnly, disabled: !isEnabled)
        return Button { if editable { open = true } } label: {
            HStack(spacing: LumenSpacing.sm) {
                Text(verbatim: values.isEmpty ? chooseLabel : selectionLabel(values.count))
                    .font(theme.font(.callout, weight: .regular))
                    .foregroundStyle(values.isEmpty ? theme.colors.inkMuted : chrome.foreground)
                    .lineLimit(1)
                    .frame(maxWidth: .infinity, alignment: .leading)
                LumenGlyph(.chevronDown, size: LumenQuietControlMetrics.ghostGlyphSize, relativeTo: .callout,
                           color: theme.colors.inkMuted)
            }
            .padding(.horizontal, LumenSpacing.md)
            .frame(minHeight: LumenFieldMetrics.minHeight(.md, density: density))
            .modifier(LumenFieldChromeModifier(chrome: chrome, cornerRadius: theme.controlRadius))
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .disabled(!editable)
        .accessibilityLabel(Text(verbatim: chooseLabel))
        .accessibilityValue(Text(verbatim: selectionLabel(values.count)))
    }

    /// Options float in the shared option list surface, with a check on every selected option.
    private var results: some View {
        VStack(alignment: .leading, spacing: 0) {
            if loading {
                LumenOptionStatusRow(text: loadingLabel, loading: true)
            } else if let resultsErrorMessage {
                LumenOptionStatusRow(text: resultsErrorMessage)
                if let onRetry {
                    LumenButton(.verbatim(retryLabel)) { if editable { onRetry() } }
                        .padding(.horizontal, LumenSpacing.xs)
                        .padding(.bottom, LumenSpacing.xs)
                }
            } else if options.isEmpty {
                LumenOptionStatusRow(text: emptyLabel)
            } else {
                LumenOptionStack(count: options.count) {
                    ForEach(options) { option in
                        let selected = values.contains(option.value)
                        Button {
                            if editable && !option.disabled { values = toggleLumenMultiSelection(values, value: option.value) }
                        } label: {
                            VStack(alignment: .leading, spacing: 2) {
                                Text(verbatim: option.label)
                                if let description = option.description {
                                    Text(verbatim: description)
                                        .font(theme.font(.caption, weight: .regular))
                                        .foregroundStyle(theme.colors.inkMuted)
                                }
                            }
                        }
                        .buttonStyle(LumenOptionButtonStyle(selected: selected))
                        .disabled(!editable || option.disabled)
                        .accessibilityAddTraits(selected ? .isSelected : [])
                    }
                }
            }
        }
        .modifier(LumenOptionListSurface())
    }
}
#endif
