import SwiftUI

/// Geometry of the shared option list surface, matching the web `.ui-select__list` and
/// `.ui-list-box__list`: a padded card that stacks option rows without dividers.
package enum LumenOptionListMetrics {
    /// Inner padding between the surface edge and its rows (`0.35rem`).
    static let surfacePadding: CGFloat = 6
    /// Option row padding (`0.65rem 0.75rem`).
    static let optionVerticalPadding: CGFloat = 10
    static let optionHorizontalPadding: CGFloat = 12
    /// The trailing check on selected options.
    package static let checkSize: CGFloat = 16
    /// Section header letter spacing, in em.
    static let headerTracking: CGFloat = 0.04
    /// Lists longer than this scroll inside `maxHeight`; shorter lists hug their rows.
    static let scrollThreshold = 5
    /// The web list caps its height at `16rem`.
    static let maxHeight: CGFloat = 256
}

/// The look of one option row for its state.
///
/// Pressed, hovered and keyboard-active rows share the neutral muted fill, as menus do; only a
/// selected, enabled option takes the brand. Every selected option keeps its trailing check, and
/// disabled options fade to the shared disabled opacity.
struct LumenOptionStyle: Equatable {
    let fill: Color
    let foreground: Color
    let weight: Font.Weight
    let showsCheck: Bool
    let checkColor: Color
    let opacity: Double

    static func resolve(theme: LumenTheme, selected: Bool, highlighted: Bool, disabled: Bool) -> Self {
        let selectedLook = selected && !disabled
        let fill: Color = if selectedLook {
            theme.colors.brandSoft
        } else if highlighted && !disabled {
            theme.colors.surfaceMuted
        } else {
            .clear
        }
        return Self(fill: fill,
                    foreground: selectedLook ? theme.colors.brand : theme.colors.ink,
                    weight: selectedLook ? .medium : .regular,
                    showsCheck: selected,
                    checkColor: theme.colors.brand,
                    opacity: disabled ? LumenControlMetrics.disabledOpacity : 1)
    }
}

#if os(iOS) || os(macOS) || os(visionOS)
/// An option row: left-aligned text with a small radius, a 44-point minimum hit target and a
/// trailing brand check while selected. `highlighted` keeps the active fill on, as keyboard
/// navigation does for the active suggestion.
struct LumenOptionButtonStyle: ButtonStyle {
    var selected = false
    var highlighted = false
    /// Row padding; ListBox rows use the web `.ui-list-box__option` padding.
    var padding = EdgeInsets(top: LumenOptionListMetrics.optionVerticalPadding,
                             leading: LumenOptionListMetrics.optionHorizontalPadding,
                             bottom: LumenOptionListMetrics.optionVerticalPadding,
                             trailing: LumenOptionListMetrics.optionHorizontalPadding)

    func makeBody(configuration: Configuration) -> some View {
        LumenOptionButtonBody(configuration: configuration, selected: selected, highlighted: highlighted,
                              padding: padding)
    }
}

private struct LumenOptionButtonBody: View {
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenTheme) private var theme
    @State private var hovering = false
    let configuration: ButtonStyleConfiguration
    let selected: Bool
    let highlighted: Bool
    let padding: EdgeInsets

    var body: some View {
        let style = LumenOptionStyle.resolve(theme: theme, selected: selected,
                                             highlighted: highlighted || configuration.isPressed || hovering,
                                             disabled: !isEnabled)
        HStack(spacing: LumenSpacing.sm) {
            configuration.label
                .font(theme.font(.callout, weight: style.weight))
                .foregroundStyle(style.foreground)
                .multilineTextAlignment(.leading)
                .frame(maxWidth: .infinity, alignment: .leading)
            if style.showsCheck {
                LumenGlyph(.check, size: LumenOptionListMetrics.checkSize, relativeTo: .callout, color: style.checkColor)
            }
        }
        .padding(padding)
        .frame(maxWidth: .infinity, minHeight: LumenQuietControlMetrics.hitTarget, alignment: .leading)
        .background {
            RoundedRectangle(cornerRadius: theme.controlRadius, style: .continuous).fill(style.fill)
        }
        .contentShape(Rectangle())
        .opacity(style.opacity)
        .lumenHover($hovering)
    }
}

/// The floating card behind option rows: the surface fill, a hairline card border, the medium
/// radius and medium depth. Content is clipped to the shape; the border and shadow are not.
struct LumenOptionListSurface: ViewModifier {
    @Environment(\.colorSchemeContrast) private var contrast
    @Environment(\.lumenTheme) private var theme

    func body(content: Content) -> some View {
        let shape = RoundedRectangle(cornerRadius: theme.surfaceRadius(.md), style: .continuous)
        content
            .padding(LumenOptionListMetrics.surfacePadding)
            .frame(maxWidth: .infinity, alignment: .leading)
            .clipShape(shape)
            .modifier(LumenSurfaceDepth(shape: shape, level: .md, fill: theme.colors.surface,
                                        borderWidth: theme.appearance.borderWidth,
                                        edgeHeight: theme.surfaceRadius(.md)))
            .overlay {
                shape.strokeBorder(theme.cardBorder(increasedContrast: contrast == .increased),
                                   lineWidth: theme.appearance.borderWidth)
                    .allowsHitTesting(false)
            }
    }
}

/// Stacks option rows without dividers, scrolling inside the web height cap only when the list is
/// long enough to need it, so a short list never leaves empty space inside its surface.
struct LumenOptionStack<Content: View>: View {
    let count: Int
    @ViewBuilder let content: () -> Content

    var body: some View {
        if count > LumenOptionListMetrics.scrollThreshold {
            ScrollView {
                LazyVStack(alignment: .leading, spacing: 0, content: content)
            }
            .frame(maxHeight: LumenOptionListMetrics.maxHeight)
        } else {
            VStack(alignment: .leading, spacing: 0, content: content)
        }
    }
}

/// A section heading inside an option list: small, semibold, muted and uppercase.
struct LumenOptionSectionHeader: View {
    @Environment(\.lumenTheme) private var theme
    @ScaledMetric(relativeTo: .caption) private var fontSize: CGFloat = 12
    let title: String
    var horizontalPadding = LumenOptionListMetrics.optionHorizontalPadding

    var body: some View {
        Text(verbatim: title)
            .font(theme.font(.caption, weight: .semibold))
            .tracking(fontSize * LumenOptionListMetrics.headerTracking)
            .textCase(.uppercase)
            .foregroundStyle(theme.colors.inkMuted)
            .padding(.horizontal, horizontalPadding)
            .padding(.top, LumenSpacing.sm)
            .padding(.bottom, LumenSpacing.xs)
            .frame(maxWidth: .infinity, alignment: .leading)
            .accessibilityAddTraits(.isHeader)
    }
}

/// A non-interactive status row inside an option list, such as loading, empty or failed results.
struct LumenOptionStatusRow: View {
    @Environment(\.lumenTheme) private var theme
    let text: String
    var loading = false
    var horizontalPadding = LumenOptionListMetrics.optionHorizontalPadding

    var body: some View {
        HStack(spacing: LumenSpacing.sm) {
            if loading {
                ProgressView()
                    .controlSize(.small)
                    .tint(theme.colors.inkMuted)
                    .accessibilityHidden(true)
            }
            Text(verbatim: text)
                .font(theme.font(.callout, weight: .regular))
                .foregroundStyle(theme.colors.inkMuted)
                .frame(maxWidth: .infinity, alignment: .leading)
        }
        .padding(.vertical, LumenOptionListMetrics.optionVerticalPadding)
        .padding(.horizontal, horizontalPadding)
        .frame(maxWidth: .infinity, minHeight: LumenQuietControlMetrics.hitTarget, alignment: .leading)
        .accessibilityElement(children: .combine)
    }
}

/// Lays children out in rows, wrapping to a new row when the next child would overflow.
struct LumenFlowLayout: Layout {
    var spacing: CGFloat = LumenSpacing.sm
    /// The gap between wrapped rows; `nil` uses `spacing`.
    var lineSpacing: CGFloat? = nil

    private var rowGap: CGFloat { lineSpacing ?? spacing }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let rows = arrange(width: proposal.width ?? .infinity, subviews: subviews)
        let width = rows.map(\.width).max() ?? 0
        let height = rows.map(\.height).reduce(0, +) + rowGap * CGFloat(max(rows.count - 1, 0))
        return CGSize(width: proposal.width.map { min($0, width) } ?? width, height: height)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        var y = bounds.minY
        for row in arrange(width: bounds.width, subviews: subviews) {
            var x = bounds.minX
            for index in row.indices {
                let size = subviews[index].sizeThatFits(ProposedViewSize(width: bounds.width, height: nil))
                subviews[index].place(at: CGPoint(x: x, y: y + (row.height - size.height) / 2),
                                      proposal: ProposedViewSize(width: min(size.width, bounds.width), height: size.height))
                x += min(size.width, bounds.width) + spacing
            }
            y += row.height + rowGap
        }
    }

    private struct Row {
        var indices: [Int] = []
        var width: CGFloat = 0
        var height: CGFloat = 0
    }

    private func arrange(width: CGFloat, subviews: Subviews) -> [Row] {
        var rows: [Row] = []
        var current = Row()
        for index in subviews.indices {
            let size = subviews[index].sizeThatFits(ProposedViewSize(width: width.isFinite ? width : nil, height: nil))
            let itemWidth = width.isFinite ? min(size.width, width) : size.width
            let proposed = current.indices.isEmpty ? itemWidth : current.width + spacing + itemWidth
            if !current.indices.isEmpty && proposed > width {
                rows.append(current)
                current = Row()
            }
            current.width = current.indices.isEmpty ? itemWidth : current.width + spacing + itemWidth
            current.height = max(current.height, size.height)
            current.indices.append(index)
        }
        if !current.indices.isEmpty { rows.append(current) }
        return rows
    }
}
#endif
