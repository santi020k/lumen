#if os(iOS) || os(macOS) || os(visionOS)
import SwiftUI

public struct LumenTagItem: Identifiable, Equatable, Sendable {
    public let id: String
    public let label: String
    public let removable: Bool
    public let isDisabled: Bool

    public init(id: String, label: String, removable: Bool = true, isDisabled: Bool = false) {
        self.id = id; self.label = label; self.removable = removable; self.isDisabled = isDisabled
    }
}

func lumenTagRemovalFocusOrder(_ tags: [LumenTagItem], removing id: String) -> [String] {
    guard let index = tags.firstIndex(where: { $0.id == id }) else { return [] }
    return (Array(tags.dropFirst(index + 1)) + Array(tags.prefix(index).reversed()))
        .filter { $0.removable && !$0.isDisabled }.map(\.id)
}

public struct LumenTagGroup: View {
    @Environment(\.lumenTheme) private var theme
    @Environment(\.isEnabled) private var isEnabled
    @AccessibilityFocusState private var accessibleFocus: String?
    @AccessibilityFocusState private var groupFocused: Bool
    @FocusState private var keyboardFocus: String?
    @State private var pendingRemoval: String?
    @State private var focusCandidates: [String] = []
    private let label: String
    private let tags: [LumenTagItem]
    private let removeLabel: (String) -> String
    private let onRemove: ((String) -> Void)?

    public init(_ label: String, tags: [LumenTagItem],
                removeLabel: @escaping (String) -> String = { "Remove \($0)" }, onRemove: ((String) -> Void)? = nil) {
        self.label = label; self.tags = tags; self.removeLabel = removeLabel; self.onRemove = onRemove
    }

    public var body: some View {
        LumenFlowLayout(spacing: LumenSpacing.sm) {
            ForEach(lumenEverydayValidIDs(tags.map(\.id)) ? tags : []) { tag in
                HStack(spacing: 6) {
                    Text(verbatim: tag.label).font(theme.font(.caption, weight: .semibold)).foregroundStyle(theme.colors.ink)
                    if tag.removable, let onRemove {
                        Button {
                            guard isEnabled && !tag.isDisabled else { return }
                            pendingRemoval = tag.id
                            focusCandidates = lumenTagRemovalFocusOrder(tags, removing: tag.id)
                            onRemove(tag.id)
                        } label: {
                            LumenGlyph(.x, size: 12, relativeTo: .caption, color: theme.colors.inkSoft)
                                .frame(width: 18, height: 18)
                                .background(Circle().fill(theme.colors.ink.opacity(0.1)))
                                .frame(width: 44, height: 44).contentShape(Rectangle())
                        }
                        .buttonStyle(.plain).disabled(tag.isDisabled)
                        .accessibilityLabel(Text(verbatim: removeLabel(tag.label)))
                        .accessibilityFocused($accessibleFocus, equals: tag.id)
                        .focused($keyboardFocus, equals: tag.id)
                        .padding(-13)
                    }
                }
                .padding(.horizontal, 9).padding(.vertical, 4).frame(minHeight: 28)
                .background(RoundedRectangle(cornerRadius: theme.surfaceRadius(.sm)).fill(theme.colors.brandSoft))
                .overlay(RoundedRectangle(cornerRadius: theme.surfaceRadius(.sm)).strokeBorder(theme.colors.line, lineWidth: 1))
                .padding(.vertical, 8)
                .opacity(tag.isDisabled || !isEnabled ? 0.6 : 1)
                .accessibilityElement(children: .contain)
            }
        }
        .frame(minHeight: tags.isEmpty ? 44 : 0, alignment: .leading)
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(verbatim: label))
        .accessibilityFocused($groupFocused)
        .lumenOnValueChange(of: tags) { current in
            guard let pendingRemoval, !current.contains(where: { $0.id == pendingRemoval }) else { return }
            let available = lumenEverydayValidIDs(current.map(\.id))
                ? Set(current.filter { $0.removable && !$0.isDisabled }.map(\.id)) : []
            let next = focusCandidates.first(where: { available.contains($0) })
            accessibleFocus = next; keyboardFocus = next; groupFocused = next == nil
            self.pendingRemoval = nil; focusCandidates = []
        }
    }
}

public struct LumenDescriptionItem: Equatable, Sendable {
    public let label: String
    public let value: String

    public init(_ label: String, value: String) { self.label = label; self.value = value }
}

func lumenDescriptionColumnCount(_ requested: Int, itemCount: Int) -> Int {
    max(1, min(requested, max(1, itemCount)))
}

public struct LumenDescriptions: View {
    @Environment(\.lumenTheme) private var theme
    @Environment(\.colorSchemeContrast) private var contrast
    private let items: [LumenDescriptionItem]
    private let columns: Int
    private let label: String

    public init(items: [LumenDescriptionItem], columns: Int = 1, label: String = "") {
        self.items = items; self.columns = columns; self.label = label
    }

    public var body: some View {
        let count = lumenDescriptionColumnCount(columns, itemCount: items.count)
        let line = theme.cardBorder(increasedContrast: contrast == .increased)
        LazyVGrid(columns: Array(repeating: GridItem(.flexible(minimum: 0), spacing: 1), count: count), spacing: 1) {
            ForEach(Array(items.enumerated()), id: \.offset) { _, item in
                VStack(alignment: .leading, spacing: LumenSpacing.xs) {
                    Text(verbatim: item.label).font(theme.font(.caption, weight: .regular)).foregroundStyle(theme.colors.inkSoft)
                    Text(verbatim: item.value).font(theme.font(.callout, weight: .regular)).foregroundStyle(theme.colors.ink)
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
                .padding(.vertical, LumenSpacing.md).padding(.horizontal, LumenSpacing.lg)
                .background(theme.colors.surface)
                .accessibilityElement(children: .combine)
            }
        }
        // The 1-point gaps draw the dividers in the frame's softened line, as the web grid gap does.
        .background(line)
        // Descriptions use the web component's 8-point frame rather than the card radius. Cells clip to
        // the 7-point inner radius, as overflow: hidden does, so the frame stays whole at the corners.
        .clipShape(RoundedRectangle(cornerRadius: 7))
        .padding(1)
        .background(RoundedRectangle(cornerRadius: 8).fill(line))
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(verbatim: label))
    }
}

public enum LumenStatusDotTone: Sendable { case current, neutral, brand, success, warning, danger }

/// The web pulse's cubic-bezier(0, 0, .2, 1), sampled without a persistent animation task.
func lumenStatusDotPulse(_ elapsed: TimeInterval) -> (scale: Double, opacity: Double) {
    guard elapsed.isFinite else { return (1, 0) }
    let remainder = elapsed.truncatingRemainder(dividingBy: 1.6)
    let progress = (remainder < 0 ? remainder + 1.6 : remainder) / 1.6
    var lower = 0.0, upper = 1.0
    for _ in 0..<16 {
        let t = (lower + upper) / 2
        let x = 0.6 * t * t + 0.4 * t * t * t
        if x < progress { lower = t } else { upper = t }
    }
    let t = (lower + upper) / 2
    let eased = 3 * t * t - 2 * t * t * t
    return (1 + 1.4 * eased, 0.7 * (1 - eased))
}

public struct LumenStatusDot: View {
    @Environment(\.lumenTheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    private let tone: LumenStatusDotTone
    private let pulse: Bool
    private let label: String?

    public init(tone: LumenStatusDotTone = .current, pulse: Bool = false, label: String? = nil) {
        self.tone = tone; self.pulse = pulse
        self.label = label.flatMap { $0.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty ? nil : $0 }
    }

    public var body: some View {
        mark
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(Text(verbatim: label ?? ""))
            .accessibilityAddTraits(.isImage)
            .accessibilityHidden(label == nil)
    }

    @ViewBuilder private var mark: some View {
        if let color { animatedMark.foregroundStyle(color) } else { animatedMark }
    }

    @ViewBuilder private var animatedMark: some View {
        if pulse && !reduceMotion {
            TimelineView(.animation) { context in
                let pulse = lumenStatusDotPulse(context.date.timeIntervalSinceReferenceDate)
                // A filled halo, as the web ::after, React Native and Compose pulses draw.
                Circle().fill(.foreground).frame(width: 8, height: 8)
                    .background(Circle().fill(.foreground)
                        .scaleEffect(pulse.scale).opacity(pulse.opacity))
            }
        } else {
            Circle().fill(.foreground).frame(width: 8, height: 8)
        }
    }

    private var color: Color? {
        switch tone {
        case .current: nil
        case .neutral: theme.colors.inkMuted
        case .brand: theme.colors.brand
        case .success: theme.colors.success
        case .warning: theme.colors.warning
        case .danger: theme.colors.danger
        }
    }
}
#endif
