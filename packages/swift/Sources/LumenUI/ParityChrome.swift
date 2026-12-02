import SwiftUI

/// A catalog icon at an explicit point size that scales with Dynamic Type.
///
/// A nil `color` inherits the surrounding foreground style. `rotation` is applied before the
/// right-to-left mirror, so a rotated disclosure chevron still points down after mirroring.
struct LumenGlyph: View {
    @ScaledMetric private var size: CGFloat
    private let name: LumenIconName
    private let color: Color?
    private let rotation: Angle
    private let mirrorsInRightToLeft: Bool

    init(_ name: LumenIconName, size: CGFloat, relativeTo style: Font.TextStyle = .body, color: Color? = nil,
         rotation: Angle = .zero, mirrorsInRightToLeft: Bool = false) {
        self.name = name
        _size = ScaledMetric(wrappedValue: size, relativeTo: style)
        self.color = color
        self.rotation = rotation
        self.mirrorsInRightToLeft = mirrorsInRightToLeft
    }

    var body: some View {
        Image(name.assetName, bundle: .module)
            .resizable()
            .scaledToFit()
            .frame(width: size, height: size)
            .foregroundStyle(color.map { AnyShapeStyle($0) } ?? AnyShapeStyle(.foreground))
            .rotationEffect(rotation)
            .flipsForRightToLeftLayoutDirection(mirrorsInRightToLeft)
            .accessibilityHidden(true)
    }
}

extension View {
    /// Tracks pointer hover where the platform has a pointer; a no-op elsewhere.
    @ViewBuilder
    func lumenHover(_ hovering: Binding<Bool>) -> some View {
        #if os(iOS) || os(macOS) || os(visionOS)
        onHover { hovering.wrappedValue = $0 }
        #else
        self
        #endif
    }
}

/// Touch target and visible sizes shared by the quiet controls in this file.
enum LumenQuietControlMetrics {
    /// The minimum hit target for touch: 44 points, as Apple's guidelines require.
    static let hitTarget: CGFloat = LumenControlMetrics.mdHeight
    /// The visible square of a ghost icon button, matching the web `2.25rem` icon controls.
    static let ghostIconSize: CGFloat = LumenControlMetrics.smHeight
    /// The glyph inside a ghost icon button.
    static let ghostGlyphSize: CGFloat = 16
    /// Opacity of a disabled quiet control, as `.ui-segmented` and `.ui-calendar__nav` use.
    static let disabledOpacity = 0.5
}

/// Ghost icon buttons: no fill at rest, a muted fill while pressed or hovered, and a 44-point hit
/// target around a smaller visible square.
struct LumenGhostIconButtonStyle: ButtonStyle {
    var visualSize: CGFloat = LumenQuietControlMetrics.ghostIconSize

    func makeBody(configuration: Configuration) -> some View {
        LumenGhostIconButtonBody(configuration: configuration, visualSize: visualSize)
    }
}

private struct LumenGhostIconButtonBody: View {
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenTheme) private var theme
    @State private var hovering = false
    let configuration: ButtonStyleConfiguration
    let visualSize: CGFloat

    var body: some View {
        let active = isEnabled && (configuration.isPressed || hovering)
        let foreground = active ? theme.colors.ink : theme.colors.inkSoft
        configuration.label
            .foregroundStyle(foreground)
            .frame(width: visualSize, height: visualSize)
            .background {
                RoundedRectangle(cornerRadius: theme.controlRadius, style: .continuous)
                    .fill(active ? theme.colors.surfaceMuted : .clear)
            }
            .frame(minWidth: LumenQuietControlMetrics.hitTarget, minHeight: LumenQuietControlMetrics.hitTarget)
            .contentShape(Rectangle())
            .opacity(isEnabled ? 1 : LumenQuietControlMetrics.disabledOpacity)
            .lumenHover($hovering)
    }
}

/// A ghost icon button from the shared catalog with a host-localized accessible name.
struct LumenGhostIconButton: View {
    let icon: LumenIconName
    let label: String
    var mirrorsInRightToLeft = false
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            LumenGlyph(icon, size: LumenQuietControlMetrics.ghostGlyphSize, mirrorsInRightToLeft: mirrorsInRightToLeft)
        }
        .buttonStyle(LumenGhostIconButtonStyle())
        .accessibilityLabel(Text(verbatim: label))
    }
}

/// The fill of a quiet list row: selection wins over the pressed or hovered highlight.
enum LumenRowFill {
    static func resolve(theme: LumenTheme, selected: Bool, highlighted: Bool) -> Color {
        if selected { return theme.colors.brandSoft }
        return highlighted ? theme.colors.surfaceMuted : .clear
    }
}

/// Visible row geometry for quiet list rows such as tree items, cascader options and commands.
struct LumenRowMetrics: Equatable, Sendable {
    let minHeight: CGFloat
    let verticalPadding: CGFloat
    let horizontalPadding: CGFloat

    /// `.ui-tree` items: 2rem tall with 0.25rem × 0.5rem padding.
    static let tree = Self(minHeight: 32, verticalPadding: 4, horizontalPadding: 8)
    /// Cascader and tree-select options: 0.375rem × 0.5rem padding.
    static let option = Self(minHeight: 32, verticalPadding: 6, horizontalPadding: 8)
    /// `.ui-command` results: 2.25rem tall with 0.5rem × 0.625rem padding.
    static let command = Self(minHeight: 36, verticalPadding: 8, horizontalPadding: 10)
}

/// A pressable row: no border, a small radius, and a fill only while pressed, hovered or selected.
/// The visible row keeps its web height while the hit target grows to 44 points.
/// `highlighted` keeps the pressed fill on, as a command palette does for its active result.
struct LumenRowButtonStyle: ButtonStyle {
    var selected = false
    var highlighted = false
    var metrics: LumenRowMetrics = .tree

    func makeBody(configuration: Configuration) -> some View {
        LumenRowButtonBody(configuration: configuration, selected: selected, highlighted: highlighted, metrics: metrics)
    }
}

private struct LumenRowButtonBody: View {
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenTheme) private var theme
    @State private var hovering = false
    let configuration: ButtonStyleConfiguration
    let selected: Bool
    let highlighted: Bool
    let metrics: LumenRowMetrics

    var body: some View {
        let fill = LumenRowFill.resolve(theme: theme, selected: selected,
                                        highlighted: highlighted || (isEnabled && (configuration.isPressed || hovering)))
        configuration.label
            .padding(.vertical, metrics.verticalPadding)
            .padding(.horizontal, metrics.horizontalPadding)
            .frame(maxWidth: .infinity, minHeight: metrics.minHeight, alignment: .leading)
            .background {
                RoundedRectangle(cornerRadius: theme.controlRadius, style: .continuous).fill(fill)
            }
            .frame(maxWidth: .infinity, minHeight: LumenQuietControlMetrics.hitTarget)
            .contentShape(Rectangle())
            .lumenHover($hovering)
    }
}

/// A compact checkbox mark for rows that carry multi-selection: an 18-point box with a 4-point
/// radius, a line border when clear and a solid brand fill with a check when checked.
struct LumenCheckIndicator: View {
    @Environment(\.lumenTheme) private var theme
    @ScaledMetric(relativeTo: .callout) private var size: CGFloat = 18
    let checked: Bool

    var body: some View {
        let shape = RoundedRectangle(cornerRadius: 4, style: .continuous)
        ZStack {
            shape.fill(checked ? theme.colors.brandSolid : theme.colors.surface)
            shape.strokeBorder(checked ? theme.colors.brandSolid : theme.colors.line, lineWidth: theme.controlBorderWidth)
            if checked {
                LumenGlyph(.check, size: 12, relativeTo: .callout, color: theme.colors.onBrand)
            }
        }
        .frame(width: size, height: size)
        .accessibilityHidden(true)
    }
}

/// A floating or framed surface: the surface fill, a hairline line border and an optional depth
/// token. Content is clipped to the shape; the shadow and border are not.
struct LumenPanelChrome: ViewModifier {
    @Environment(\.lumenTheme) private var theme
    var radius: LumenSurfaceRadius = .md
    var depth: LumenDepthLevel? = nil

    func body(content: Content) -> some View {
        let shape = RoundedRectangle(cornerRadius: theme.surfaceRadius(radius), style: .continuous)
        content
            .clipShape(shape)
            .background {
                shape.fill(theme.colors.surface).lumenShadow(depth.flatMap { theme.depthShadow($0) })
            }
            .overlay {
                shape.strokeBorder(theme.colors.line, lineWidth: theme.appearance.borderWidth)
                    .allowsHitTesting(false)
            }
    }
}

/// A one-point horizontal rule.
struct LumenHairline: View {
    let color: Color

    var body: some View {
        Rectangle().fill(color).frame(height: 1).accessibilityHidden(true)
    }
}
