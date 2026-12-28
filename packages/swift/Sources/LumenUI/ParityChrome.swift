import SwiftUI

/// An icon at an explicit point size that scales with Dynamic Type.
///
/// LumenUI's own chrome passes SF Symbols from `ChromeIcons.swift`; catalog icons from `LumenIcons`
/// arrive as asset sources. A nil `color` inherits the surrounding foreground style. `rotation` is
/// applied before the right-to-left mirror, so a rotated disclosure chevron still points down after
/// mirroring.
package struct LumenGlyph: View {
    /// SF Symbols fill more of their frame than the 24-point catalog artwork, which keeps a 2-point
    /// inset, so a symbol draws at this share of the glyph size to match the catalog's optical size.
    static let symbolScale: CGFloat = 0.8

    @ScaledMetric private var size: CGFloat
    private let source: LumenIconSource
    private let color: Color?
    private let rotation: Angle
    private let mirrorsInRightToLeft: Bool

    package init(_ source: LumenIconSource, size: CGFloat, relativeTo style: Font.TextStyle = .body,
                 color: Color? = nil, rotation: Angle = .zero, mirrorsInRightToLeft: Bool = false) {
        self.source = source
        _size = ScaledMetric(wrappedValue: size, relativeTo: style)
        self.color = color
        self.rotation = rotation
        self.mirrorsInRightToLeft = mirrorsInRightToLeft
    }

    package var body: some View {
        glyph
            .frame(width: size, height: size)
            .foregroundStyle(Self.fill(color))
            .rotationEffect(rotation)
            .flipsForRightToLeftLayoutDirection(mirrorsInRightToLeft)
            .accessibilityHidden(true)
    }

    @ViewBuilder private var glyph: some View {
        switch source {
        case let .asset(name, bundle):
            Image(name, bundle: bundle)
                .resizable()
                .scaledToFit()
        case let .system(name):
            Image(systemName: name)
                .font(.system(size: size * Self.symbolScale, weight: .medium))
        }
    }

    /// The glyph's fill: the explicit color, or the first level of the inherited foreground style.
    ///
    /// `.foreground` would not inherit here: set as the foreground style it resolves against itself
    /// and falls back to the default primary, dropping a tint set by a parent or a button style.
    static func fill(_ color: Color?) -> AnyShapeStyle {
        color.map { AnyShapeStyle($0) } ?? AnyShapeStyle(HierarchicalShapeStyle.primary)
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

/// A ghost icon button with a host-localized accessible name. `visualSize` shrinks the pressed square
/// inside a control shorter than the default square.
struct LumenGhostIconButton: View {
    let icon: LumenIconSource
    let label: String
    var mirrorsInRightToLeft = false
    var visualSize: CGFloat = LumenQuietControlMetrics.ghostIconSize
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            LumenGlyph(icon, size: LumenQuietControlMetrics.ghostGlyphSize, mirrorsInRightToLeft: mirrorsInRightToLeft)
        }
        .buttonStyle(LumenGhostIconButtonStyle(visualSize: visualSize))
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
/// radius, a muted-ink border when clear and enabled (the line when disabled), and a solid brand fill
/// with a check when checked. `appearance` picks the tinted, outlined or compact mark.
/// `tint` replaces the brand-solid fill; selection cards pass the brand, as the web card's accent color.
struct LumenCheckIndicator: View {
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenTheme) private var theme
    @ScaledMetric(relativeTo: .callout) private var size: CGFloat = 18
    @ScaledMetric(relativeTo: .callout) private var compactSize: CGFloat = LumenCheckIndicatorPalette.compactSize
    let checked: Bool
    var indeterminate = false
    var tint: Color?
    /// Nil keeps the default mark; selection cards and lists leave it unset.
    var appearance: LumenCheckboxAppearance? = nil
    /// The mark's outline; `square` keeps the default box.
    var shape: LumenCheckboxMarkShape = .square

    var body: some View {
        let side = appearance == .compact ? compactSize : size
        let outline = self.shape
        let shape = RoundedRectangle(
            cornerRadius: LumenCheckIndicatorPalette.cornerRadius(outline, side: side, compact: appearance == .compact),
            style: outline == .circular ? .circular : .continuous
        )
        let palette = LumenCheckIndicatorPalette.resolve(theme: theme, appearance: appearance, tint: tint,
                                                         marked: checked || indeterminate, enabled: isEnabled)
        ZStack {
            shape.fill(palette.fill)
            shape.strokeBorder(palette.border, lineWidth: theme.controlBorderWidth)
            if checked || indeterminate {
                LumenGlyph(indeterminate ? .minus : .check, size: appearance == .compact ? 10 : 12,
                           relativeTo: .callout, color: palette.glyph)
            }
        }
        .frame(width: side, height: side)
        .accessibilityHidden(true)
    }
}

/// Enabled empty boxes use muted ink so their outline stands apart from divider lines.
struct LumenCheckIndicatorPalette: Equatable {
    static let compactSize: CGFloat = 16

    /// The mark's corner radius: 4 points (3 compact) for `square`, a third of the side for
    /// `rounded`, and half the side for `circular`.
    static func cornerRadius(_ shape: LumenCheckboxMarkShape, side: CGFloat, compact: Bool) -> CGFloat {
        switch shape {
        case .square: compact ? 3 : 4
        case .rounded: side / 3
        case .circular: side / 2
        }
    }

    let fill: Color
    let border: Color
    let glyph: Color

    static func resolve(theme: LumenTheme, appearance: LumenCheckboxAppearance?, tint: Color? = nil,
                        marked: Bool, enabled: Bool) -> Self {
        let colors = theme.colors
        let solid = tint ?? colors.brandSolid
        guard marked else {
            return Self(fill: colors.surface, border: enabled ? colors.inkMuted : colors.line, glyph: .clear)
        }
        switch appearance {
        case .tinted:
            let brand = tint ?? colors.brand
            return Self(fill: colors.brandSoft, border: brand, glyph: brand)
        case .outlined:
            return Self(fill: colors.surface, border: solid, glyph: solid)
        case nil, .solid, .compact:
            return Self(fill: solid, border: solid, glyph: colors.onBrand)
        }
    }
}

/// A radio mark from `.ui-radio-group input[type="radio"]`: a round well with a muted border when
/// clear, and a brand-solid ring around an on-brand dot when selected. It shares the check
/// indicator's size so checkbox and radio rows line up. `tint` replaces the brand-solid ring;
/// selection cards pass the brand, as the web card's checked radio does.
struct LumenRadioIndicator: View {
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenTheme) private var theme
    @ScaledMetric(relativeTo: .callout) private var size: CGFloat = 18
    let selected: Bool
    var tint: Color?
    /// Draws an on-brand check instead of the dot, for `LumenRadioGroupAppearance.solid`.
    var showsCheck = false

    var body: some View {
        let ring = tint ?? theme.colors.brandSolid
        ZStack {
            Circle().fill(selected ? ring : theme.colors.surface)
            Circle().strokeBorder(selected ? ring : LumenRadioIndicatorStyle.emptyBorder(theme, enabled: isEnabled),
                                  lineWidth: theme.controlBorderWidth)
            if selected && showsCheck {
                LumenGlyph(.check, size: 12, relativeTo: .callout, color: theme.colors.onBrand)
            } else if selected {
                Circle().fill(theme.colors.onBrand)
                    .frame(width: size * LumenRadioIndicatorStyle.dotRatio, height: size * LumenRadioIndicatorStyle.dotRatio)
            }
        }
        .frame(width: size, height: size)
        .accessibilityHidden(true)
    }
}

enum LumenRadioIndicatorStyle {
    /// The web dot: a 1rem control less its border and 0.25rem inset ring leaves 0.375rem.
    static let dotRatio: CGFloat = 0.375
    /// The clear border mixes 70% of the muted ink into the line, as the web radio does.
    static let borderWeight = 0.7

    static func border(_ theme: LumenTheme) -> Color {
        lumenColorMix(theme.colors.inkMuted, borderWeight, theme.colors.line)
    }

    /// The empty radio ring. Enabled rings take the full muted ink, as empty checkboxes do, so an
    /// unselected option stands apart from divider lines; disabled rings fall back to the line.
    static func emptyBorder(_ theme: LumenTheme, enabled: Bool) -> Color {
        enabled ? theme.colors.inkMuted : theme.colors.line
    }
}

/// A floating or framed surface: the surface fill, a hairline line border and an optional depth
/// token. Content is clipped to the shape; the shadow and border are not.
///
/// `usesCardBorder` draws the softer card border the web gives panels such as Agenda and Schedule
/// (`--_ui-surface-line`); increased contrast restores the full line.
struct LumenPanelChrome: ViewModifier {
    @Environment(\.colorSchemeContrast) private var contrast
    @Environment(\.lumenTheme) private var theme
    var radius: LumenSurfaceRadius = .md
    var depth: LumenDepthLevel? = nil
    var usesCardBorder = false

    func body(content: Content) -> some View {
        let shape = RoundedRectangle(cornerRadius: theme.surfaceRadius(radius), style: .continuous)
        let border = usesCardBorder ? theme.cardBorder(increasedContrast: contrast == .increased) : theme.colors.line
        content
            .clipShape(shape)
            .modifier(LumenSurfaceDepth(shape: shape, level: depth, fill: theme.colors.surface,
                                        borderWidth: theme.appearance.borderWidth,
                                        edgeHeight: theme.surfaceRadius(radius)))
            .overlay {
                shape.strokeBorder(border, lineWidth: theme.appearance.borderWidth)
                    .allowsHitTesting(false)
            }
    }
}

/// Text at a web point size in the theme family. The size follows Dynamic Type relative to `style`,
/// and `tracking` is letter spacing in em, scaled with the size.
struct LumenScaledFont: ViewModifier {
    @Environment(\.lumenTheme) private var theme
    @ScaledMetric private var size: CGFloat
    private let weight: Font.Weight
    private let tracking: CGFloat
    private let monospacedDigits: Bool
    private let style: Font.TextStyle

    init(size: CGFloat, weight: Font.Weight, relativeTo style: Font.TextStyle, tracking: CGFloat, monospacedDigits: Bool) {
        _size = ScaledMetric(wrappedValue: size, relativeTo: style)
        self.style = style
        self.weight = weight
        self.tracking = tracking
        self.monospacedDigits = monospacedDigits
    }

    func body(content: Content) -> some View {
        let font = theme.font(size: size, weight: weight, relativeTo: style)
        content
            .font(monospacedDigits ? font.monospacedDigit() : font)
            .tracking(tracking * size)
    }
}

extension View {
    /// Sets the theme family at a web point size that still scales with Dynamic Type.
    func lumenFont(size: CGFloat, weight: Font.Weight = .regular, relativeTo style: Font.TextStyle = .body,
                   tracking: CGFloat = 0, monospacedDigits: Bool = false) -> some View {
        modifier(LumenScaledFont(size: size, weight: weight, relativeTo: style, tracking: tracking,
                                 monospacedDigits: monospacedDigits))
    }

    /// A pointer tooltip on macOS, where an icon-only control otherwise hides its name from mouse
    /// users. Touch platforms already speak the accessibility label, so they add nothing.
    @ViewBuilder
    func lumenPointerHelp(_ text: String) -> some View {
        #if os(macOS)
        help(Text(verbatim: text))
        #else
        self
        #endif
    }
}

/// The one modal scrim every Lumen overlay draws (`.ui-dialog::backdrop`, `.ui-tour__backdrop`).
///
/// Light schemes use the web's ink-tinted `hsl(240 16% 8% / 0.48)`. Dark surfaces sit close to that
/// tint, so dark schemes use black at 60% to keep the layer apart, and Reduce Transparency uses the
/// denser 60% wash the web gives `prefers-reduced-transparency`.
struct LumenScrim: Equatable {
    let color: Color
    let opacity: Double

    var fill: Color { color.opacity(opacity) }

    /// `hsl(240 16% 8%)` in 8-bit sRGB.
    static let lightTint = Color(.sRGB, red: 17 / 255, green: 17 / 255, blue: 24 / 255, opacity: 1)
    static let darkTint = Color(.sRGB, red: 0, green: 0, blue: 0, opacity: 1)
    static let lightOpacity = 0.48
    static let denseOpacity = 0.6

    static func resolve(scheme: LumenColorScheme, reduceTransparency: Bool) -> Self {
        switch scheme {
        case .light, .system: Self(color: lightTint, opacity: reduceTransparency ? denseOpacity : lightOpacity)
        case .dark: Self(color: darkTint, opacity: denseOpacity)
        }
    }
}

/// The count pill beside a section or column title (`.ui-section-header__count`): small bold
/// tabular digits in the soft ink on a muted capsule with a hairline line border.
struct LumenCountPillStyle: Equatable {
    let fill: Color
    let border: Color
    let foreground: Color

    static let fontSize: CGFloat = 12
    static let weight: Font.Weight = .bold
    static let horizontalPadding: CGFloat = 8
    static let verticalPadding: CGFloat = 2
    /// `1.375rem`.
    static let minHeight: CGFloat = 22
    static let borderWidth: CGFloat = 1

    static func resolve(theme: LumenTheme) -> Self {
        Self(fill: theme.colors.surfaceMuted, border: theme.colors.line, foreground: theme.colors.inkSoft)
    }
}

/// A count pill that shows host-resolved text verbatim, so Markdown characters stay literal.
struct LumenCountPill: View {
    @Environment(\.lumenTheme) private var theme
    @ScaledMetric(relativeTo: .caption) private var minHeight: CGFloat = LumenCountPillStyle.minHeight
    let text: String

    var body: some View {
        let style = LumenCountPillStyle.resolve(theme: theme)
        Text(verbatim: text)
            .lumenFont(size: LumenCountPillStyle.fontSize, weight: LumenCountPillStyle.weight, relativeTo: .caption,
                       monospacedDigits: true)
            .foregroundStyle(style.foreground)
            .lineLimit(1)
            .padding(.horizontal, LumenCountPillStyle.horizontalPadding)
            .padding(.vertical, LumenCountPillStyle.verticalPadding)
            .frame(minHeight: minHeight)
            .background(Capsule().fill(style.fill))
            .overlay(Capsule().strokeBorder(style.border, lineWidth: LumenCountPillStyle.borderWidth))
    }
}

/// A one-point horizontal rule.
struct LumenHairline: View {
    let color: Color

    var body: some View {
        Rectangle().fill(color).frame(height: 1).accessibilityHidden(true)
    }
}
