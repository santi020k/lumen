#if os(iOS) || os(macOS) || os(visionOS)
import SwiftUI

public struct LumenCascader: View {
    @Binding private var selectedPath: [String]
    @State private var panelState = LumenCascaderPanelState()
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.lumenMotionIntensity) private var motionIntensity
    @Environment(\.isEnabled) private var enabled
    @Environment(\.lumenControlDensity) private var density
    @Environment(\.lumenTheme) private var theme
    private let label: String
    private let model: LumenCascaderModel
    private let readOnly: Bool
    private let loading: Bool
    private let error: String?
    private let loadingLabel: String
    private let emptyLabel: String
    private let invalidLabel: String
    private let unknownSelectionLabel: String
    private let placeholder: String
    private let backLabel: String
    private let expandedLabel: String
    private let collapsedLabel: String
    private let formatDisclosure: (String) -> String
    public init(_ label: String, nodes: [LumenTreeNode], selectedPath: Binding<[String]>,
                readOnly: Bool = false, loading: Bool = false, error: String? = nil,
                loadingLabel: String = "Loading", emptyLabel: String = "No options", invalidLabel: String = "Invalid options",
                unknownSelectionLabel: String = "Unavailable selection", placeholder: String = "Select…", backLabel: String = "Back",
                expandedLabel: String = String(localized: "Expanded"), collapsedLabel: String = String(localized: "Collapsed"),
                formatDisclosure: @escaping (String) -> String = { "Open \($0)" }) {
        self.label = label; model = LumenCascaderModel(nodes: nodes); _selectedPath = selectedPath
        self.readOnly = readOnly; self.loading = loading; self.error = error; self.loadingLabel = loadingLabel
        self.emptyLabel = emptyLabel; self.invalidLabel = invalidLabel; self.unknownSelectionLabel = unknownSelectionLabel
        self.placeholder = placeholder; self.backLabel = backLabel
        self.expandedLabel = expandedLabel; self.collapsedLabel = collapsedLabel; self.formatDisclosure = formatDisclosure
    }
    private var selectionLabel: String {
        if selectedPath.isEmpty { return placeholder }
        guard model.isPathValid(selectedPath) else { return unknownSelectionLabel }
        return selectedPath.map { model.tree.node($0)?.label ?? $0 }.joined(separator: " / ")
    }
    public var body: some View {
        LumenFieldStack(LumenFieldLabel(content: .verbatim(label))) {
            // Loading, error and invalid graphs replace the trigger, so no stale action stays reachable.
            if loading || error != nil || !model.tree.valid {
                LumenText(.verbatim(selectionLabel))
                if loading { ProgressView().accessibilityLabel(Text(loadingLabel)); LumenText(.verbatim(loadingLabel)) }
                else if let error { LumenText(.verbatim(error)) }
                else { LumenText(.verbatim(invalidLabel)) }
            } else {
                trigger
                if panelState.open { panel.modifier(LumenFieldCellInset()).lumenDisclosureBody() }
            }
        } footer: {
            EmptyView()
        }
        // Opening and closing animate; browsing between columns keeps the panel's own updates.
        .lumenDisclosureMotion(panelState.open)
        .accessibilityElement(children: .contain).accessibilityLabel(Text(label))
    }

    /// A field-styled trigger showing the selected path and the Select chevron. It opens and closes the inline panel;
    /// a disabled cascader cannot open, and a read-only one opens to browse.
    private var trigger: some View {
        let state = LumenFieldState(focused: panelState.open, readOnly: readOnly, disabled: !enabled)
        return Button {
            LumenDisclosureMotion.toggle(reduceMotion: reduceMotion, intensity: motionIntensity) {
                panelState = panelState.toggled(enabled: enabled)
            }
        } label: {
            HStack(spacing: LumenSpacing.sm) {
                Text(selectionLabel)
                    .font(theme.font(.callout, weight: .regular))
                    .foregroundStyle(selectedPath.isEmpty ? theme.colors.inkMuted : state.foreground(theme))
                    .lineLimit(2)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .modifier(LumenFieldValueInset(resting: LumenSpacing.xs))
                // The Select chevron, turned over while the panel is open.
                LumenGlyph(.chevronDown, size: LumenQuietControlMetrics.ghostGlyphSize, relativeTo: .callout,
                           color: theme.colors.inkMuted, rotation: .degrees(panelState.open ? 180 : 0))
                    .animation(reduceMotion ? nil : .easeOut(duration: LumenMotion.standardDuration), value: panelState.open)
            }
            .modifier(LumenFieldFrame(state, minHeight: LumenFieldMetrics.minHeight(.md, density: density)))
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .accessibilityLabel(Text(verbatim: "\(label): \(selectionLabel)"))
        .accessibilityValue(Text(verbatim: panelState.open ? expandedLabel : collapsedLabel))
    }

    private var panel: some View {
        let parent = panelState.parent(in: model)
        let options = model.tree.childrenOf(parent?.id)
        return VStack(alignment: .leading, spacing: 0) {
            if let parent {
                Button { panelState = panelState.goingBack(in: model, enabled: enabled) } label: {
                    HStack(spacing: LumenTreeRowMetrics.gap) {
                        LumenGlyph(.chevronLeft, size: LumenTreeRowMetrics.chevronSize, relativeTo: .callout,
                                   color: theme.colors.inkMuted, mirrorsInRightToLeft: true)
                        Text(backLabel)
                            .font(theme.font(.callout, weight: .medium))
                            .foregroundStyle(theme.colors.inkSoft)
                    }
                }
                .buttonStyle(LumenRowButtonStyle(metrics: .option))
                Text(model.tree.path(parent.id).map(\.label).joined(separator: " / "))
                    .font(theme.font(.caption, weight: .medium))
                    .foregroundStyle(theme.colors.inkMuted)
                    .padding(.horizontal, LumenRowMetrics.option.horizontalPadding)
                    .padding(.bottom, LumenSpacing.xs)
                    .accessibilityAddTraits(.isHeader)
            }
            if options.isEmpty {
                LumenText(.verbatim(emptyLabel)).padding(LumenRowMetrics.option.horizontalPadding)
            }
            ForEach(options) { node in option(node) }
        }
        .padding(LumenSpacing.sm)
        .frame(maxWidth: .infinity, alignment: .leading)
        .modifier(LumenPanelChrome(radius: .md, depth: .lg))
    }

    private func option(_ node: LumenTreeNode) -> some View {
        let branch = !model.tree.childrenOf(node.id).isEmpty
        let disabled = model.tree.isDisabled(node.id)
        let blocked = !enabled || disabled || (!branch && (readOnly || !model.canSelect(node.id)))
        let selected = !branch && model.isPathValid(selectedPath) && selectedPath.last == node.id
        return Button {
            // A branch browses into its column; a leaf commits its path and closes the panel.
            let next = panelState.choosing(node.id, in: model, current: selectedPath, enabled: enabled, readOnly: readOnly)
            panelState = next.state
            if next.path != selectedPath { selectedPath = next.path }
        } label: {
            HStack(spacing: LumenSpacing.sm) {
                Text(node.label)
                    .font(theme.font(.callout, weight: selected ? .medium : .regular))
                    .foregroundStyle(disabled ? theme.colors.inkMuted : theme.colors.ink)
                    .frame(maxWidth: .infinity, alignment: .leading)
                if branch {
                    LumenGlyph(.chevronRight, size: LumenTreeRowMetrics.chevronSize, relativeTo: .callout,
                               color: theme.colors.inkMuted, mirrorsInRightToLeft: true)
                }
            }
        }
        .buttonStyle(LumenRowButtonStyle(selected: selected, metrics: .option))
        .disabled(blocked)
        .accessibilityLabel(Text(branch ? formatDisclosure(node.label) : node.label))
        .accessibilityAddTraits(selected ? .isSelected : [])
    }
}
#endif
