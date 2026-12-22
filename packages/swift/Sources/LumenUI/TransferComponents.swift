#if os(iOS) || os(macOS) || os(visionOS)
import SwiftUI

public struct LumenTransfer: View {
    @Binding private var value: LumenTransferValue
    @Environment(\.colorSchemeContrast) private var contrast
    @Environment(\.isEnabled) private var enabled
    @Environment(\.lumenTheme) private var theme
    @State private var listHeights: [LumenTransferSide: CGFloat] = [:]
    private let label: String
    private let items: [LumenTransferItem]
    private let readOnly: Bool
    private let loading: Bool
    private let error: String?
    private let sourceTitle: String
    private let targetTitle: String
    private let moveToTargetLabel: String
    private let moveToSourceLabel: String
    private let emptyLabel: String
    private let loadingLabel: String
    private let invalidLabel: String
    private let checkedLabel: String
    private let uncheckedLabel: String
    private let formatCount: (Int) -> String
    public init(_ label: String, items: [LumenTransferItem], value: Binding<LumenTransferValue>, readOnly: Bool = false,
        loading: Bool = false, error: String? = nil, sourceTitle: String = "Available", targetTitle: String = "Selected",
        moveToTargetLabel: String = "Move to selected", moveToSourceLabel: String = "Move to available", emptyLabel: String = "No items",
        loadingLabel: String = "Loading", invalidLabel: String = "Invalid transfer", checkedLabel: String = "Checked", uncheckedLabel: String = "Not checked",
        formatCount: @escaping (Int) -> String = { String($0) }) {
        self.label = label; self.items = items; _value = value; self.readOnly = readOnly; self.loading = loading; self.error = error
        self.sourceTitle = sourceTitle; self.targetTitle = targetTitle; self.moveToTargetLabel = moveToTargetLabel; self.moveToSourceLabel = moveToSourceLabel
        self.emptyLabel = emptyLabel; self.loadingLabel = loadingLabel; self.invalidLabel = invalidLabel
        self.checkedLabel = checkedLabel; self.uncheckedLabel = uncheckedLabel; self.formatCount = formatCount
    }
    private var status: String? {
        if let error { return error }
        if loading { return loadingLabel }
        if lumenTransferLists(items: items, value: value) == nil { return invalidLabel }
        return nil
    }
    private var locked: Bool { !enabled || readOnly || status != nil }
    public var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.sm) {
            Text(verbatim: label).lumenFieldLabel().accessibilityAddTraits(.isHeader)
            if let status { LumenText(.verbatim(status), tone: error != nil ? .danger : .muted) }
            else if let lists = lumenTransferLists(items: items, value: value) {
                panel(.source, title: sourceTitle, items: lists.source)
                // The panels stack vertically, so the bordered move controls point down to the
                // target list and up to the source list.
                HStack(spacing: LumenSpacing.sm) {
                    moveButton(.target, icon: .chevronDown, label: moveToTargetLabel)
                    moveButton(.source, icon: .chevronUp, label: moveToSourceLabel)
                }
                .frame(maxWidth: .infinity)
                panel(.target, title: targetTitle, items: lists.target)
            }
        }.accessibilityElement(children: .contain).accessibilityLabel(label)
    }

    /// One framed list, as `.ui-transfer__panel`: a quiet header with the title at the start and the
    /// count at the end over a hairline, then flat rows that tint brand soft while checked.
    private func panel(_ side: LumenTransferSide, title: String, items panelItems: [LumenTransferItem]) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack(alignment: .firstTextBaseline, spacing: LumenSpacing.sm) {
                Text(verbatim: title)
                    .lumenFont(size: LumenTransferMetrics.titleSize, weight: .semibold, relativeTo: .footnote)
                    .foregroundStyle(theme.colors.inkSoft)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .accessibilityAddTraits(.isHeader)
                Text(verbatim: formatCount(panelItems.count))
                    .lumenFont(size: LumenTransferMetrics.countSize, weight: .medium, relativeTo: .caption,
                               monospacedDigits: true)
                    .foregroundStyle(theme.colors.inkMuted)
            }
            .padding(.horizontal, LumenTransferMetrics.headerHorizontalPadding)
            .padding(.top, LumenSpacing.md)
            .padding(.bottom, LumenTransferMetrics.headerBottomPadding)
            LumenHairline(color: theme.cardBorder(increasedContrast: contrast == .increased))
            if panelItems.isEmpty {
                Text(verbatim: emptyLabel)
                    .lumenFont(size: LumenTransferMetrics.titleSize, relativeTo: .footnote)
                    .foregroundStyle(theme.colors.inkMuted)
                    .multilineTextAlignment(.center)
                    .frame(maxWidth: .infinity)
                    .padding(LumenSpacing.lg)
            } else {
                ScrollView {
                    VStack(alignment: .leading, spacing: 0) {
                        ForEach(panelItems) { item in row(item) }
                    }
                    .padding(LumenTransferMetrics.listPadding)
                    .onGeometryChange(for: CGFloat.self) { proxy in proxy.size.height } action: { height in
                        listHeights[side] = height
                    }
                }
                .frame(height: LumenTransferMetrics.listHeight(content: listHeights[side]))
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .modifier(LumenPanelChrome(radius: .md, depth: .sm, usesCardBorder: true))
        .accessibilityElement(children: .contain).accessibilityLabel(title)
    }

    private func row(_ item: LumenTransferItem) -> some View {
        let checked = value.checkedIds.contains(item.id)
        let name = item.label.isEmpty ? item.id : item.label
        return LumenCheckbox(name, isChecked: Binding(get: { value.checkedIds.contains(item.id) }, set: { next in
            if !locked, let update = toggleLumenTransferItem(items: items, value: value, id: item.id, checked: next) { value = update }
        }), description: item.detail)
            .padding(.horizontal, LumenSpacing.sm)
            .background {
                RoundedRectangle(cornerRadius: theme.surfaceRadius(.sm), style: .continuous)
                    .fill(checked && !item.disabled ? theme.colors.brandSoft : .clear)
            }
            .disabled(locked || item.disabled)
            .accessibilityLabel([name, item.detail ?? ""].filter { !$0.isEmpty }.joined(separator: ", "))
            .accessibilityValue(checked ? checkedLabel : uncheckedLabel)
    }

    private func moveButton(_ side: LumenTransferSide, icon: LumenIconSource, label: String) -> some View {
        LumenIconButton(icon, label: .localized(LocalizedStringKey(label)), intent: .outline,
                        disabled: locked || moveLumenTransferItems(items: items, value: value, to: side) == nil) {
            if !locked, let next = moveLumenTransferItems(items: items, value: value, to: side) { value = next }
        }
    }
}

/// Panel geometry from `.ui-transfer__panel`: a 0.875rem header inset, 13-point titles over
/// 12-point counts, and a 0.375rem list inset. Lists hug their rows up to a scrolling cap.
enum LumenTransferMetrics {
    static let titleSize: CGFloat = 13
    static let countSize: CGFloat = 12
    static let headerHorizontalPadding: CGFloat = 14
    static let headerBottomPadding: CGFloat = 10
    static let listPadding: CGFloat = 6
    static let maxListHeight: CGFloat = 240

    /// The list viewport: its measured rows, capped so long lists scroll; the cap until measured.
    static func listHeight(content: CGFloat?) -> CGFloat {
        guard let content, content.isFinite else { return maxListHeight }
        return min(max(content, 0), maxListHeight)
    }
}
#endif
