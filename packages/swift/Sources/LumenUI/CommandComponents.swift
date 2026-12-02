#if os(iOS) || os(macOS) || os(visionOS)
import SwiftUI

public struct LumenCommand: View {
    @Binding private var open: Bool
    @Binding private var query: String
    @Binding private var activeId: String?
    @Environment(\.isEnabled) private var enabled
    @Environment(\.lumenTheme) private var theme
    @FocusState private var searchFocused: Bool
    private let label: String
    private let groups: [LumenCommandGroup]
    private let onSelect: (LumenCommandItem) -> Void
    private let readOnly: Bool
    private let autoFocus: Bool
    private let loading: Bool
    private let error: String?
    private let searchLabel: String
    private let closeLabel: String
    private let previousLabel: String
    private let nextLabel: String
    private let selectLabel: String
    private let noActiveLabel: String
    private let emptyLabel: String
    private let loadingLabel: String
    private let invalidLabel: String
    private let formatCount: (Int) -> String
    private let formatActive: (LumenCommandItem) -> String
    public init(_ label: String, groups: [LumenCommandGroup], open: Binding<Bool>, query: Binding<String>, activeId: Binding<String?>,
        onSelect: @escaping (LumenCommandItem) -> Void, readOnly: Bool = false, autoFocus: Bool = true, loading: Bool = false, error: String? = nil,
        searchLabel: String = "Search commands", closeLabel: String = "Close commands", previousLabel: String = "Previous command",
        nextLabel: String = "Next command", selectLabel: String = "Run highlighted command", noActiveLabel: String = "No command highlighted",
        emptyLabel: String = "No matching commands", loadingLabel: String = "Loading", invalidLabel: String = "Invalid commands",
        formatCount: @escaping (Int) -> String = { String($0) }, formatActive: @escaping (LumenCommandItem) -> String = { $0.label.isEmpty ? $0.id : $0.label }) {
        self.label = label; self.groups = groups; _open = open; _query = query; _activeId = activeId; self.onSelect = onSelect
        self.readOnly = readOnly; self.autoFocus = autoFocus; self.loading = loading; self.error = error; self.searchLabel = searchLabel; self.closeLabel = closeLabel
        self.previousLabel = previousLabel; self.nextLabel = nextLabel; self.selectLabel = selectLabel; self.noActiveLabel = noActiveLabel
        self.emptyLabel = emptyLabel; self.loadingLabel = loadingLabel; self.invalidLabel = invalidLabel; self.formatCount = formatCount; self.formatActive = formatActive
    }
    private var status: String? {
        if let error { return error }
        if loading { return loadingLabel }
        if lumenCommandGroups(groups, query: query) == nil { return invalidLabel }
        return nil
    }
    private var locked: Bool { !enabled || readOnly || status != nil || !open }
    private func navigate(_ direction: LumenCommandNavigation) {
        if !locked, let next = moveLumenCommandActive(groups, query: query, activeId: activeId, direction: direction) { activeId = next }
    }
    private func select(_ id: String?) {
        if !locked, let item = resolveLumenCommandActive(groups, query: query, activeId: id) { activeId = item.id; onSelect(item) }
    }
    public var body: some View {
        if open {
            VStack(alignment: .leading, spacing: LumenSpacing.sm) {
                LumenText(.verbatim(label)).accessibilityAddTraits(.isHeader)
                // One framed palette: the search row is its header, separated by a hairline.
                VStack(alignment: .leading, spacing: 0) {
                    header
                    LumenHairline(color: theme.colors.line)
                    if let status {
                        LumenText(.verbatim(status))
                            .padding(.horizontal, LumenCommandMetrics.headerLeading)
                            .padding(.vertical, LumenSpacing.md)
                    } else if let filtered = lumenCommandGroups(groups, query: query) {
                        let active = resolveLumenCommandActive(groups, query: query, activeId: activeId)
                        results(filtered, active: active)
                        LumenHairline(color: theme.colors.line)
                        footer(active: active)
                    }
                }
                .modifier(LumenPanelChrome(radius: .lg, depth: .md))
            }.accessibilityElement(children: .contain).accessibilityLabel(label)
        }
    }

    private var header: some View {
        HStack(spacing: LumenSpacing.sm) {
            if status == nil {
                LumenGlyph(.search, size: LumenQuietControlMetrics.ghostGlyphSize, relativeTo: .callout,
                           color: theme.colors.inkMuted)
                TextField(text: Binding(get: { query }, set: { if !locked { query = $0 } })) {
                    Text(verbatim: searchLabel)
                }
                .textFieldStyle(.plain)
                .font(theme.font(.callout, weight: .regular))
                .foregroundStyle(theme.colors.ink)
                .disabled(locked).focused($searchFocused).onSubmit { select(activeId) }
                .task { if autoFocus && !locked { searchFocused = true } }
                .accessibilityValue(Text(verbatim: query))
            } else {
                Spacer(minLength: 0)
            }
            LumenGhostIconButton(icon: .x, label: closeLabel) { open = false }
                .keyboardShortcut(.escape, modifiers: [])
        }
        .padding(.leading, LumenCommandMetrics.headerLeading)
        .padding(.trailing, LumenSpacing.xs)
        .frame(minHeight: LumenQuietControlMetrics.hitTarget)
        .overlay(alignment: .bottom) {
            // A focused search row draws a brand underline instead of a field ring.
            Rectangle()
                .fill(searchFocused && status == nil ? theme.colors.brand : .clear)
                .frame(height: LumenControlMetrics.focusRingWidth)
                .accessibilityHidden(true)
        }
    }

    private func results(_ filtered: [LumenCommandGroup], active: LumenCommandItem?) -> some View {
        ScrollViewReader { proxy in
            ScrollView {
                VStack(alignment: .leading, spacing: 0) {
                    if filtered.isEmpty {
                        LumenText(.verbatim(emptyLabel))
                            .padding(.horizontal, LumenRowMetrics.command.horizontalPadding)
                            .padding(.vertical, LumenSpacing.sm)
                    }
                    ForEach(filtered) { group in
                        Text(group.label.isEmpty ? group.id : group.label)
                            .font(theme.font(.caption, weight: .medium))
                            .foregroundStyle(theme.colors.inkMuted)
                            .padding(.horizontal, LumenRowMetrics.command.horizontalPadding)
                            .padding(.top, LumenSpacing.sm)
                            .padding(.bottom, 2)
                            .accessibilityAddTraits(.isHeader)
                        ForEach(group.items) { item in row(item, active: item.id == active?.id) }
                    }
                }
                .padding(LumenCommandMetrics.listInset)
            }
            .frame(maxHeight: 240)
            .task(id: activeId) { if let active { proxy.scrollTo(active.id, anchor: .center) } }
            // The result count is announced with the list rather than printed above it.
            .accessibilityElement(children: .contain)
            .accessibilityLabel(Text(verbatim: formatCount(filtered.reduce(0) { $0 + $1.items.count })))
        }
    }

    private func row(_ item: LumenCommandItem, active: Bool) -> some View {
        let title = item.label.isEmpty ? item.id : item.label
        return Button { select(item.id) } label: {
            HStack(spacing: LumenCommandMetrics.rowGap) {
                VStack(alignment: .leading, spacing: 2) {
                    Text(verbatim: title)
                        .font(theme.font(.callout, weight: .regular))
                        .foregroundStyle(item.disabled ? theme.colors.inkMuted : theme.colors.ink)
                    if let detail = item.detail {
                        Text(verbatim: detail)
                            .font(theme.font(.caption, weight: .regular))
                            .foregroundStyle(theme.colors.inkMuted)
                    }
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                if let shortcut = item.shortcut {
                    Text(verbatim: shortcut)
                        .font(theme.font(.caption, weight: .medium))
                        .foregroundStyle(theme.colors.inkMuted)
                        .padding(.horizontal, 6)
                        .padding(.vertical, 2)
                        .background(theme.colors.surfaceMuted, in: RoundedRectangle(cornerRadius: 4, style: .continuous))
                }
            }
        }
        .buttonStyle(LumenRowButtonStyle(highlighted: active, metrics: .command))
        .disabled(locked || item.disabled)
        .accessibilityLabel([title, item.detail ?? "", item.shortcut ?? ""].filter { !$0.isEmpty }.joined(separator: ", "))
        .accessibilityAddTraits(active ? .isSelected : [])
        .id(item.id)
    }

    /// Navigation and run controls stay available as quiet controls; the highlighted command is
    /// their accessibility value instead of a printed line.
    private func footer(active: LumenCommandItem?) -> some View {
        let activeText = active.map(formatActive) ?? noActiveLabel
        return HStack(spacing: 0) {
            LumenGhostIconButton(icon: .chevronUp, label: previousLabel) { navigate(.previous) }
                .disabled(locked || moveLumenCommandActive(groups, query: query, activeId: activeId, direction: .previous) == nil)
                .keyboardShortcut(.upArrow, modifiers: [])
                .accessibilityValue(Text(verbatim: activeText))
            LumenGhostIconButton(icon: .chevronDown, label: nextLabel) { navigate(.next) }
                .disabled(locked || moveLumenCommandActive(groups, query: query, activeId: activeId, direction: .next) == nil)
                .keyboardShortcut(.downArrow, modifiers: [])
                .accessibilityValue(Text(verbatim: activeText))
            Spacer(minLength: LumenSpacing.sm)
            LumenButton(intent: .quiet, size: .sm, disabled: locked || active == nil, action: { select(activeId) }) {
                LumenText(.verbatim(selectLabel))
            }
            .frame(minHeight: LumenQuietControlMetrics.hitTarget)
            .accessibilityValue(Text(verbatim: activeText))
        }
        .padding(.horizontal, LumenSpacing.xs)
    }
}

/// Command palette geometry from `.ui-command`, in points.
enum LumenCommandMetrics {
    static let headerLeading: CGFloat = 14
    static let listInset: CGFloat = 6
    static let rowGap: CGFloat = 10
}
#endif
