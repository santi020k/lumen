#if os(iOS) || os(macOS) || os(visionOS)
import SwiftUI

public struct LumenTreeSelect: View {
    @Binding private var value: String?
    @State private var open = false
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.lumenMotionIntensity) private var motionIntensity
    @Environment(\.isEnabled) private var enabled
    @Environment(\.lumenControlDensity) private var density
    @Environment(\.lumenTheme) private var theme
    private let label: String
    private let model: LumenTreeSelectModel
    private let readOnly: Bool
    private let loading: Bool
    private let error: String?
    private let placeholder: String
    private let unknownSelectionLabel: String
    private let loadingLabel: String
    private let emptyLabel: String
    private let invalidLabel: String
    private let expandedLabel: String
    private let collapsedLabel: String
    private let formatOption: (String, [String], Int) -> String

    public init(_ label: String, nodes: [LumenTreeNode], value: Binding<String?>,
                readOnly: Bool = false, loading: Bool = false, error: String? = nil,
                placeholder: String = "Select…", unknownSelectionLabel: String = "Unavailable selection",
                loadingLabel: String = "Loading", emptyLabel: String = "No options",
                invalidLabel: String = "Invalid options", expandedLabel: String = String(localized: "Expanded"), collapsedLabel: String = String(localized: "Collapsed"),
                formatOption: @escaping (String, [String], Int) -> String = { _, path, level in "\(path.joined(separator: " / ")), level \(level)" }) {
        self.label = label; model = LumenTreeSelectModel(nodes: nodes); _value = value
        self.readOnly = readOnly; self.loading = loading; self.error = error
        self.placeholder = placeholder; self.unknownSelectionLabel = unknownSelectionLabel
        self.loadingLabel = loadingLabel; self.emptyLabel = emptyLabel; self.invalidLabel = invalidLabel
        self.expandedLabel = expandedLabel; self.collapsedLabel = collapsedLabel; self.formatOption = formatOption
    }
    private var selection: String { model.selectionLabel(value, placeholder: placeholder, unknownLabel: unknownSelectionLabel) }
    public var body: some View {
        LumenFieldStack(LumenFieldLabel(content: .verbatim(label))) {
            if loading || error != nil || !model.valid { LumenText(.verbatim(selection)) }
            if loading { LumenText(.verbatim(loadingLabel)) }
            else if let error { LumenText(.verbatim(error)) }
            else if !model.valid { LumenText(.verbatim(invalidLabel)) }
            else {
                trigger
                if open {
                    ScrollView {
                        LazyVStack(alignment: .leading, spacing: 0) {
                            if model.rows.isEmpty { LumenText(.verbatim(emptyLabel)) }
                            ForEach(model.rows) { row in option(row) }
                        }
                        .padding(LumenSpacing.sm)
                    }
                    .frame(maxHeight: 320)
                    .modifier(LumenPanelChrome(radius: .md, depth: .lg))
                    .modifier(LumenFieldCellInset())
                    .lumenDisclosureBody()
                }
            }
        } footer: {
            EmptyView()
        }
        .lumenDisclosureMotion(open)
        .accessibilityElement(children: .contain).accessibilityLabel(Text(label))
    }

    /// A field-styled trigger with a chevron that turns over while the panel is open.
    private var trigger: some View {
        let state = LumenFieldState(readOnly: readOnly, disabled: !enabled)
        return Button {
            guard enabled else { return }
            LumenDisclosureMotion.toggle(reduceMotion: reduceMotion, intensity: motionIntensity) { open.toggle() }
        } label: {
            HStack(spacing: LumenSpacing.sm) {
                Text(selection)
                    .font(theme.font(.callout, weight: .regular))
                    .foregroundStyle(value == nil ? theme.colors.inkMuted : state.foreground(theme))
                    .lineLimit(1)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .modifier(LumenFieldValueInset())
                LumenGlyph(.chevronDown, size: LumenQuietControlMetrics.ghostGlyphSize, relativeTo: .callout,
                           color: theme.colors.inkMuted, rotation: .degrees(open ? 180 : 0))
                    .animation(reduceMotion ? nil : .easeOut(duration: LumenMotion.standardDuration), value: open)
            }
            .modifier(LumenFieldFrame(state, minHeight: LumenFieldMetrics.minHeight(.md, density: density)))
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .accessibilityLabel(Text("\(label): \(selection)"))
        .accessibilityValue(Text(open ? expandedLabel : collapsedLabel))
    }

    /// Every branch is open in the panel, so parent chevrons point down.
    private func option(_ row: LumenTreeRow) -> some View {
        let blocked = readOnly || !model.canSelect(row.id)
        let selected = value == row.id
        let emphasized = row.hasChildren || selected
        let textColor: Color = if row.disabled {
            theme.colors.inkMuted
        } else {
            emphasized ? theme.colors.ink : theme.colors.inkSoft
        }
        return Button {
            guard enabled && !blocked else { return }
            let next = model.selecting(row.id, current: value)
            if next != value { value = next }
            open = false
        } label: {
            HStack(spacing: LumenTreeRowMetrics.gap) {
                if row.hasChildren {
                    LumenGlyph(.chevronRight, size: LumenTreeRowMetrics.chevronSize, relativeTo: .callout,
                               color: selected ? theme.colors.brand : theme.colors.inkMuted,
                               rotation: .degrees(90), mirrorsInRightToLeft: true)
                } else {
                    Color.clear.frame(width: LumenTreeRowMetrics.chevronSize, height: 1)
                }
                Text(row.node.label)
                    .font(theme.font(.callout, weight: emphasized ? .medium : .regular))
                    .foregroundStyle(textColor)
                    .frame(maxWidth: .infinity, alignment: .leading)
            }
        }
        .buttonStyle(LumenRowButtonStyle(selected: selected, metrics: .option))
        .disabled(blocked)
        .padding(.leading, LumenTreeIndentation.offset(depth: row.depth))
        .background(alignment: .leading) {
            ZStack(alignment: .leading) {
                ForEach(LumenTreeIndentation.guideOffsets(depth: row.depth), id: \.self) { offset in
                    Rectangle().fill(theme.colors.line).frame(width: 1).padding(.leading, offset - 0.5)
                }
            }
            .accessibilityHidden(true)
        }
        .accessibilityLabel(Text(formatOption(row.node.label, model.tree.path(row.id).map(\.label), row.depth + 1)))
        .accessibilityAddTraits(selected ? .isSelected : [])
    }
}
#endif
