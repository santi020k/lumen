#if os(iOS) || os(macOS) || os(visionOS)
import SwiftUI

public struct LumenBreadcrumbItem: Identifiable, Equatable, Sendable {
    public let id: String
    public let label: String
    public let isDisabled: Bool

    public init(id: String, label: String, isDisabled: Bool = false) {
        self.id = id
        self.label = label
        self.isDisabled = isDisabled
    }
}

func lumenBreadcrumbHasValidIDs(_ items: [LumenBreadcrumbItem]) -> Bool {
    var ids = Set<String>()
    return items.allSatisfy { item in
        !item.id.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty && ids.insert(item.id).inserted
    }
}

/// Breadcrumb geometry from `.ui-breadcrumb`: a small chevron separator with 0.7rem and 0.75rem
/// margins. Links pad their hit area into those margins instead of widening the visible gap.
enum LumenBreadcrumbMetrics {
    static let separatorSize: CGFloat = 10
    static let separatorOpacity = 0.7
    static let separatorLeading: CGFloat = 11
    static let separatorTrailing: CGFloat = 12
    static let linkHitPadding: CGFloat = 8
}

public struct LumenBreadcrumb: View {
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenTheme) private var theme
    private let label: String
    private let items: [LumenBreadcrumbItem]
    private let currentLabel: String
    private let overflowLabel: String
    private let onNavigate: (String) -> Void

    public init(_ label: String, items: [LumenBreadcrumbItem], currentLabel: String = "Current",
                overflowLabel: String = "Show hidden locations",
                onNavigate: @escaping (String) -> Void) {
        self.label = label
        self.items = items
        self.currentLabel = currentLabel
        self.overflowLabel = overflowLabel
        self.onNavigate = onNavigate
    }

    public var body: some View {
        let visible = lumenBreadcrumbHasValidIDs(items) ? items : []
        ViewThatFits(in: .horizontal) {
            HStack(spacing: 0) {
                ForEach(Array(visible.enumerated()), id: \.element.id) { index, item in
                    let isCurrent = index == visible.count - 1
                    if index > 0 { separator(nextIsLink: !isCurrent) }
                    if isCurrent {
                        current(item)
                    } else {
                        link(item)
                    }
                }
            }
            .fixedSize(horizontal: true, vertical: false)
            if visible.count > 2, let first = visible.first, let last = visible.last {
                HStack(spacing: 0) {
                    link(first)
                    separator(nextIsLink: true)
                    overflow(Array(visible.dropFirst().dropLast()))
                    separator(nextIsLink: false)
                    current(last)
                }
                .fixedSize(horizontal: true, vertical: false)
            }
            if let last = visible.last {
                HStack(spacing: 0) {
                    if visible.count > 1 {
                        overflow(Array(visible.dropLast()))
                        separator(nextIsLink: false)
                    }
                    current(last).layoutPriority(1)
                }
            }
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(label))
    }

    private func current(_ item: LumenBreadcrumbItem) -> some View {
        Text(item.label)
            .font(theme.font(.callout, weight: .semibold))
            .foregroundStyle(theme.colors.ink)
            .lineLimit(1)
            .truncationMode(.tail)
            .frame(minHeight: LumenQuietControlMetrics.hitTarget)
            .accessibilityValue(Text(currentLabel)).accessibilityAddTraits(.isSelected)
    }

    private func overflow(_ hidden: [LumenBreadcrumbItem]) -> some View {
        Menu {
            ForEach(hidden) { item in
                Button(item.label) {
                    if isEnabled && !item.isDisabled { onNavigate(item.id) }
                }
                .disabled(item.isDisabled)
            }
        } label: {
            Text("…")
                .font(theme.font(.callout, weight: .medium))
                .foregroundStyle(theme.colors.inkSoft)
                .frame(minWidth: LumenQuietControlMetrics.hitTarget, minHeight: LumenQuietControlMetrics.hitTarget)
        }
        .accessibilityLabel(Text(overflowLabel))
    }

    private func separator(nextIsLink: Bool) -> some View {
        let hit = LumenBreadcrumbMetrics.linkHitPadding
        // Every separator follows a link, whose hit padding already covers part of the margin.
        return LumenGlyph(.chevronRight, size: LumenBreadcrumbMetrics.separatorSize, relativeTo: .callout,
                          color: theme.colors.inkMuted, mirrorsInRightToLeft: true)
            .opacity(LumenBreadcrumbMetrics.separatorOpacity)
            .padding(.leading, LumenBreadcrumbMetrics.separatorLeading - hit)
            .padding(.trailing, LumenBreadcrumbMetrics.separatorTrailing - (nextIsLink ? hit : 0))
    }

    private func link(_ item: LumenBreadcrumbItem) -> some View {
        let blocked = !isEnabled || item.isDisabled
        return Button {
            if isEnabled && !item.isDisabled { onNavigate(item.id) }
        } label: {
            Text(item.label)
                .font(theme.font(.callout, weight: .medium))
                .foregroundStyle(blocked ? theme.colors.inkMuted : theme.colors.inkSoft)
                .padding(.horizontal, LumenBreadcrumbMetrics.linkHitPadding)
                .frame(minWidth: LumenQuietControlMetrics.hitTarget, minHeight: LumenQuietControlMetrics.hitTarget)
                .contentShape(Rectangle())
        }
        .buttonStyle(.plain).disabled(item.isDisabled)
    }
}
#endif
