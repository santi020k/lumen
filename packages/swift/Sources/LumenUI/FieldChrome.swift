import SwiftUI

/// Protects host state as well as disabling native editing for read-only and disabled inputs.
func lumenEditableTextBinding(_ text: Binding<String>, readOnly: Bool, enabled: Bool) -> Binding<String> {
    Binding(get: { text.wrappedValue }, set: { value in
        if enabled && !readOnly { text.wrappedValue = value }
    })
}

/// What a field reports about itself. The surrounding look decides how it is drawn.
package struct LumenFieldState: Equatable, Sendable {
    let focused: Bool
    let invalid: Bool
    let readOnly: Bool
    let disabled: Bool

    package init(focused: Bool = false, invalid: Bool = false, readOnly: Bool = false, disabled: Bool = false) {
        self.focused = focused && !disabled && !readOnly
        self.invalid = invalid
        self.readOnly = readOnly
        self.disabled = disabled
    }

    /// Read-only and disabled fields share the muted fill.
    var muted: Bool { readOnly || disabled }

    /// Disabled fields mute their text; every look and state otherwise keeps the ink.
    func foreground(_ theme: LumenTheme) -> Color {
        disabled ? theme.colors.inkMuted : theme.colors.ink
    }
}

/// The full-strength line under a filled or underlined field.
struct LumenFieldLine: Equatable {
    let color: Color
    let width: CGFloat
}

/// The chrome a text field draws for one interaction state, matching the web `.ui-input` states.
struct LumenFieldChrome: Equatable {
    let background: Color
    let border: Color
    let borderWidth: CGFloat
    /// The color of the soft focus halo drawn outside the field edge, nil at rest. The halo is
    /// `LumenControlMetrics.focusHaloWidth` wide at `focusHaloOpacity`.
    let haloColor: Color?
    let foreground: Color
    let shadow: LumenResolvedShadow?
    var bottomLine: LumenFieldLine? = nil
    /// Whether the field drops its rounded corners.
    var square = false
    /// Whether the field takes the theme's medium radius instead of the control radius.
    var roundCorners = false
    /// The shadow drawn inside the field's edge, which sets an inset field into the surface.
    var innerShadow: LumenResolvedShadow? = nil

    /// - Focused fields draw a 2-point brand edge with a halo instead of the resting shadow.
    /// - Invalid fields mix danger into the line at rest and switch the focus edge and halo to danger.
    /// - Read-only fields are quiet filled fields; disabled fields also mute their text.
    static func resolve(theme: LumenTheme, focused: Bool, invalid: Bool, readOnly: Bool, disabled: Bool) -> Self {
        resolve(theme: theme, state: LumenFieldState(focused: focused, invalid: invalid, readOnly: readOnly,
                                                     disabled: disabled))
    }

    /// The chrome of one state in the surrounding look. Focus and errors always show an edge.
    ///
    /// - Filled fields trade the box for a tint with a full-strength bottom line; underlined fields
    ///   keep only that line, which thickens with focus; quiet fields draw nothing at rest.
    /// - Without a pointer there is no hover to reveal a quiet field, so its tint stays.
    /// - Soft fields rest on a brand tint with rounder corners and no frame, and deepen the tint on
    ///   hover; inset fields keep their frame and an inner shadow, focus included.
    /// - Read-only and disabled fields in every look share the muted fill and drop their shadows.
    /// - Increased contrast gives filled, quiet and soft fields their full border back.
    /// - A field joined to a `LumenFieldSet` draws nothing: its cell shows the state.
    static func resolve(theme: LumenTheme, state: LumenFieldState, variant: LumenFieldVariant = .outline,
                        hovered: Bool = false, hasPointer: Bool = LumenFieldLook.platformHasPointer,
                        increasedContrast: Bool = false, joined: Bool = false) -> Self {
        let foreground = state.foreground(theme)
        guard !joined else {
            return Self(background: .clear, border: .clear, borderWidth: 0, haloColor: nil, foreground: foreground,
                        shadow: nil, square: true)
        }
        let ring = state.invalid ? theme.colors.danger : theme.colors.brand
        let edge: Color = if state.focused {
            ring
        } else if state.invalid {
            lumenColorMix(theme.colors.danger, LumenColorMix.invalidBorder, theme.colors.line)
        } else {
            variant == .outline ? theme.colors.line : LumenFieldLook.restingEdge(theme)
        }
        let borderWidth = state.focused
            ? max(LumenControlMetrics.focusRingWidth, theme.controlBorderWidth)
            : theme.controlBorderWidth
        let halo = state.focused ? ring : nil
        let framed = state.focused || state.invalid || increasedContrast
        switch variant {
        case .outline:
            return Self(background: state.muted ? theme.colors.surfaceMuted : theme.colors.surface,
                        border: edge, borderWidth: borderWidth, haloColor: halo, foreground: foreground,
                        shadow: state.muted || state.focused ? nil : theme.depthShadow(.sm))
        case .filled:
            return Self(background: state.muted ? theme.colors.surfaceMuted : LumenFieldLook.tint(theme),
                        border: framed ? edge : .clear, borderWidth: borderWidth, haloColor: halo,
                        foreground: foreground, shadow: nil,
                        bottomLine: state.muted || state.focused
                            ? nil : LumenFieldLine(color: edge, width: LumenFieldLook.lineWidth))
        case .underline:
            let width = state.focused ? LumenFieldLook.focusedLineWidth : LumenFieldLook.lineWidth
            return Self(background: state.muted ? theme.colors.surfaceMuted : .clear, border: .clear,
                        borderWidth: 0, haloColor: nil, foreground: foreground, shadow: nil,
                        bottomLine: LumenFieldLine(color: edge, width: width), square: true)
        case .quiet:
            let tinted = state.muted || !hasPointer || (hovered && !state.focused)
            return Self(background: tinted ? theme.colors.surfaceMuted : .clear,
                        border: framed ? edge : .clear, borderWidth: borderWidth, haloColor: halo,
                        foreground: foreground, shadow: nil)
        case .soft:
            let background: Color = if state.muted {
                theme.colors.surfaceMuted
            } else {
                hasPointer && hovered && !state.focused ? LumenFieldLook.softHoverTint(theme) : LumenFieldLook.softTint(theme)
            }
            return Self(background: background, border: framed ? edge : .clear, borderWidth: borderWidth,
                        haloColor: halo, foreground: foreground, shadow: nil, roundCorners: true)
        case .inset:
            return Self(background: state.muted ? theme.colors.surfaceMuted : LumenFieldLook.insetFill(theme),
                        border: edge, borderWidth: borderWidth, haloColor: halo, foreground: foreground,
                        shadow: nil, innerShadow: state.muted ? nil : LumenFieldLook.well)
        }
    }

    /// A hairline box whose edge only changes color with its state, as the phone field draws its
    /// default look. The hairline is half a point, all inside the edge.
    static func hairline(theme: LumenTheme, state: LumenFieldState) -> Self {
        let border: Color = if state.invalid {
            theme.colors.danger
        } else {
            state.focused ? theme.colors.brand : theme.colors.line
        }
        return Self(background: state.readOnly ? theme.colors.surfaceMuted : theme.colors.surface, border: border,
                    borderWidth: 0.5, haloColor: nil, foreground: theme.colors.ink, shadow: nil)
    }
}

/// Colors and geometry shared by the field looks.
enum LumenFieldLook {
    /// The bottom line of filled and underlined fields.
    static let lineWidth: CGFloat = 1.5
    static let focusedLineWidth: CGFloat = 3
    /// The share of the strong surface in a filled field's tint.
    static let tintWeight = 0.62
    /// The distance from the field's edge to its text.
    static let boxedPadding: CGFloat = LumenSpacing.md
    static let quietPadding: CGFloat = LumenSpacing.sm

    /// Whether the platform reports a pointer over a field. Gaze on visionOS isn't reported to apps.
    static var platformHasPointer: Bool {
        #if os(macOS) || targetEnvironment(macCatalyst)
        true
        #else
        false
        #endif
    }

    /// The edge a field without a box rests on, with at least 3:1 contrast on the surface. A clear
    /// radio mark uses the same mix.
    static func restingEdge(_ theme: LumenTheme) -> Color { LumenRadioIndicatorStyle.border(theme) }

    static func tint(_ theme: LumenTheme) -> Color {
        lumenColorMix(theme.colors.surfaceStrong, tintWeight, theme.colors.surfaceMuted)
    }

    /// The share of the soft brand color in a soft field's tint, at rest and under a pointer.
    static let softTintWeight = 0.45
    static let softHoverTintWeight = 0.55
    /// The share of the muted surface in an inset field's fill.
    static let insetFillWeight = 0.7

    static func softTint(_ theme: LumenTheme) -> Color {
        lumenColorMix(theme.colors.brandSoft, softTintWeight, theme.colors.surfaceMuted)
    }

    static func softHoverTint(_ theme: LumenTheme) -> Color {
        lumenColorMix(theme.colors.brandSoft, softHoverTintWeight, theme.colors.surfaceStrong)
    }

    static func insetFill(_ theme: LumenTheme) -> Color {
        lumenColorMix(theme.colors.surfaceMuted, insetFillWeight, theme.colors.canvas)
    }

    /// The `inset 0 1px 2px` shadow at 10% black inside an inset field.
    static let well = LumenResolvedShadow(color: .black, opacity: 0.1, radius: 1, x: 0, y: 1)

    /// The corner radius a field draws: none for square looks, the medium radius for soft fields and
    /// the control radius otherwise.
    static func cornerRadius(_ chrome: LumenFieldChrome, theme: LumenTheme) -> CGFloat {
        if chrome.square { return 0 }
        return chrome.roundCorners ? theme.surfaceRadius(.md) : theme.controlRadius
    }

    /// The fill of a `LumenFieldSet` frame, which follows the tinted looks.
    static func setFill(_ theme: LumenTheme, variant: LumenFieldVariant) -> Color {
        switch variant {
        case .filled: tint(theme)
        case .soft: softTint(theme)
        case .inset: insetFill(theme)
        case .outline, .underline, .quiet: theme.colors.surface
        }
    }

    /// `resting` is the padding a control uses in the default box. It already allows for the
    /// control's own insets, so other looks shift it by the same distance and text stays aligned
    /// across controls. A zero padding stays zero.
    static func horizontalPadding(resting: CGFloat, variant: LumenFieldVariant, joined: Bool) -> CGFloat {
        guard resting > 0, !joined else { return resting }
        switch variant {
        case .outline, .filled, .soft, .inset: return resting
        case .underline: return resting - boxedPadding
        case .quiet: return resting - boxedPadding + quietPadding
        }
    }
}

/// Field heights. Large fields stay taller than large buttons, as `.ui-input--lg` (3.25rem) does.
enum LumenFieldMetrics {
    static let largeHeight: CGFloat = 52

    static func minHeight(_ size: LumenControlSize, density: LumenControlDensity) -> CGFloat {
        guard size == .lg, density == .regular else { return LumenButtonMetrics.resolve(size, density: density).minHeight }
        return largeHeight
    }

    /// A frame that also holds its label is at least 56 points tall, and taller for large fields.
    static func frameMinHeight(_ resting: CGFloat, labelInside: Bool) -> CGFloat {
        labelInside ? max(LumenInsideLabelMetrics.fieldHeight, resting + LumenInsideLabelMetrics.growth) : resting
    }
}

/// A label inside a field's frame: a caption line 8 points from the top, with the value below it.
enum LumenInsideLabelMetrics {
    static let fieldHeight: CGFloat = 56
    static let growth: CGFloat = 12
    static let labelTop: CGFloat = LumenSpacing.sm
    /// Where the value starts and ends, `1.45rem` and `0.35rem` on the web. The top follows the
    /// caption size.
    static let valueTop: CGFloat = 23
    static let valueBottom: CGFloat = 5
    /// Keeps a long label clear of a trailing icon or button.
    static let trailing: CGFloat = 40
}

/// Draws resolved field chrome: a filled shape with the resting shadow, an inside border and the
/// focus halo outside the edge. The halo never takes hits or accessibility focus.
struct LumenFieldChromeModifier: ViewModifier {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    let chrome: LumenFieldChrome
    let cornerRadius: CGFloat
    var animated = true

    func body(content: Content) -> some View {
        let shape = RoundedRectangle(cornerRadius: cornerRadius, style: .continuous)
        let halo = LumenControlMetrics.focusHaloWidth
        let animation: Animation? = reduceMotion || !animated ? nil : .easeOut(duration: LumenMotion.standardDuration)
        content
            .background {
                Group {
                    if let well = chrome.innerShadow {
                        shape.fill(chrome.background.shadow(.inner(color: well.color.opacity(well.opacity),
                                                                   radius: well.radius, x: well.x, y: well.y)))
                    } else {
                        shape.fill(chrome.background).lumenShadow(chrome.shadow)
                    }
                }
                .animation(animation, value: chrome)
            }
            .overlay(alignment: .bottom) {
                if let line = chrome.bottomLine {
                    // The line follows the frame's rounded corners.
                    Color.clear
                        .overlay(alignment: .bottom) { Rectangle().fill(line.color).frame(height: line.width) }
                        .clipShape(shape)
                        .animation(animation, value: chrome)
                        .allowsHitTesting(false)
                        .accessibilityHidden(true)
                }
            }
            .overlay {
                shape.strokeBorder(chrome.border, lineWidth: chrome.borderWidth)
                    .animation(animation, value: chrome)
                    .allowsHitTesting(false)
            }
            .overlay {
                RoundedRectangle(cornerRadius: cornerRadius + halo, style: .continuous)
                    .strokeBorder((chrome.haloColor ?? .clear).opacity(LumenControlMetrics.focusHaloOpacity),
                                  lineWidth: halo)
                    .padding(-halo)
                    .animation(animation, value: chrome)
                    .allowsHitTesting(false)
                    .accessibilityHidden(true)
            }
    }
}

/// Horizontal padding that follows the surrounding look. `resting` is the padding in the default box.
package struct LumenFieldEdgeInset: ViewModifier {
    @Environment(\.lumenFieldSetScope) private var scope
    @Environment(\.lumenFieldVariant) private var variant
    private let edges: Edge.Set
    private let resting: CGFloat

    package init(_ edges: Edge.Set, resting: CGFloat = LumenSpacing.md) {
        self.edges = edges
        self.resting = resting
    }

    package func body(content: Content) -> some View {
        content.padding(edges, LumenFieldLook.horizontalPadding(resting: resting, variant: variant, joined: scope != nil))
    }
}

/// Keeps a field's value, and anything before it, below a label drawn inside the frame. Without one
/// it adds `resting` vertical padding. Trailing icons and buttons don't take it and stay centered.
package struct LumenFieldValueInset: ViewModifier {
    @Environment(\.lumenInsideFieldLabel) private var insideLabel
    @ScaledMetric(relativeTo: .caption) private var top: CGFloat = LumenInsideLabelMetrics.valueTop
    private let resting: CGFloat

    package init(resting: CGFloat = 0) {
        self.resting = resting
    }

    package func body(content: Content) -> some View {
        content
            .padding(.top, insideLabel == nil ? resting : top)
            .padding(.bottom, insideLabel == nil ? resting : LumenInsideLabelMetrics.valueBottom)
    }
}

/// What the fields in a view tell the label and the field set cell around them.
struct LumenFieldReport: Equatable, Sendable {
    /// Whether a control draws the shared field frame, so a label can sit inside or beside it.
    var framed = false
    var focused = false
    var invalid = false
    var muted = false

    func merging(_ other: Self) -> Self {
        Self(framed: framed || other.framed, focused: focused || other.focused, invalid: invalid || other.invalid,
             muted: muted || other.muted)
    }
}

struct LumenFieldReportKey: PreferenceKey {
    static let defaultValue = LumenFieldReport()
    static func reduce(value: inout LumenFieldReport, nextValue: () -> LumenFieldReport) {
        value = value.merging(nextValue())
    }
}

/// The frame every Lumen field draws: padding, height, chrome and an inside label, all resolved from
/// the surrounding look. Fields only describe their state and content.
package struct LumenFieldFrame: ViewModifier {
    /// How the default look is drawn.
    package enum Outline: Sendable {
        case standard
        /// See `LumenFieldChrome.hairline`.
        case hairline
    }

    @Environment(\.colorSchemeContrast) private var contrast
    @Environment(\.lumenFieldSetScope) private var scope
    @Environment(\.lumenFieldVariant) private var variant
    @Environment(\.lumenInsideFieldLabel) private var insideLabel
    @Environment(\.lumenTheme) private var theme
    @State private var hovered = false
    private let state: LumenFieldState
    private let minHeight: CGFloat?
    private let fixesHeight: Bool
    private let horizontalPadding: CGFloat
    private let clips: Bool
    private let outline: Outline

    /// - Parameters:
    ///   - minHeight: The field's height in the default look, or nil when its content sets it.
    ///   - fixesHeight: Keeps the field at `minHeight` unless its label sits inside.
    ///   - horizontalPadding: The padding in the default look. Pass 0 when parts of the field pad
    ///     themselves with `LumenFieldEdgeInset`.
    ///   - clips: Clips content that reaches the edge, such as addon fills and scrolling text.
    package init(_ state: LumenFieldState, minHeight: CGFloat? = nil, fixesHeight: Bool = false,
                 horizontalPadding: CGFloat = LumenSpacing.md, clips: Bool = false, outline: Outline = .standard) {
        self.state = state
        self.minHeight = minHeight
        self.fixesHeight = fixesHeight
        self.horizontalPadding = horizontalPadding
        self.clips = clips
        self.outline = outline
    }

    private var drawsHairline: Bool { outline == .hairline && variant == .outline && scope == nil }

    private var chrome: LumenFieldChrome {
        drawsHairline
            ? .hairline(theme: theme, state: state)
            : .resolve(theme: theme, state: state, variant: variant, hovered: hovered,
                       increasedContrast: contrast == .increased, joined: scope != nil)
    }

    package func body(content: Content) -> some View {
        let chrome = self.chrome
        let radius = LumenFieldLook.cornerRadius(chrome, theme: theme)
        let height = minHeight.map { LumenFieldMetrics.frameMinHeight($0, labelInside: insideLabel != nil) }
        content
            .modifier(LumenFieldEdgeInset(.horizontal, resting: horizontalPadding))
            .frame(minHeight: height, maxHeight: fixesHeight && insideLabel == nil ? height : nil)
            .modifier(LumenFieldClip(cornerRadius: clips ? radius : nil))
            .modifier(LumenFieldChromeModifier(chrome: chrome, cornerRadius: radius, animated: !drawsHairline))
            .overlay(alignment: .topLeading) {
                if let insideLabel {
                    // The field's own name and its label group speak for this copy.
                    LumenFieldCaptionLabel(label: insideLabel)
                        .lineLimit(1)
                        .padding(.top, LumenInsideLabelMetrics.labelTop)
                        .modifier(LumenFieldEdgeInset(.leading))
                        .padding(.trailing, LumenInsideLabelMetrics.trailing)
                        .allowsHitTesting(false)
                        .accessibilityHidden(true)
                }
            }
            // Only quiet and soft fields change on hover, so other looks never redraw for it.
            .lumenHover(Binding(get: { hovered }, set: { if variant.tracksHover { hovered = $0 } }))
            .preference(key: LumenFieldReportKey.self,
                        value: LumenFieldReport(framed: true, focused: state.focused, invalid: state.invalid,
                                                muted: state.muted))
    }
}

private struct LumenFieldClip: ViewModifier {
    let cornerRadius: CGFloat?

    @ViewBuilder
    func body(content: Content) -> some View {
        if let cornerRadius {
            content.clipShape(RoundedRectangle(cornerRadius: cornerRadius, style: .continuous))
        } else {
            content
        }
    }
}

/// The line between a field and its addon. A label inside the frame spans both, so it hides the line.
package struct LumenFieldAddonDivider: View {
    @Environment(\.lumenInsideFieldLabel) private var insideLabel
    @Environment(\.lumenTheme) private var theme

    package init() {}

    package var body: some View {
        if insideLabel == nil {
            Rectangle().fill(theme.colors.line).frame(width: 1)
        }
    }
}

/// The shared visible label of field-like components, as the default theme's web `.ui-label`
/// (weight 550, drawn semibold): ink, callout size, in the theme's font.
struct LumenFieldLabelStyle: ViewModifier {
    @Environment(\.lumenTheme) private var theme

    func body(content: Content) -> some View {
        content
            .font(theme.font(.callout, weight: .semibold))
            .foregroundStyle(theme.colors.ink)
    }
}

extension View {
    /// Styles a field's visible label with the shared field label style.
    func lumenFieldLabel() -> some View {
        modifier(LumenFieldLabelStyle())
    }
}

/// A label in the caption size, for a field's frame and for the cells of a field set.
struct LumenFieldCaptionLabel: View {
    @Environment(\.lumenTheme) private var theme
    let label: LumenFieldLabel

    var body: some View {
        HStack(spacing: LumenSpacing.xs) {
            label.content.text
            if label.required { LumenRequiredMark() }
        }
        .font(theme.font(.caption, weight: .medium))
        .foregroundStyle(theme.colors.inkMuted)
    }
}

struct LumenRequiredMark: View {
    @Environment(\.lumenTheme) private var theme

    var body: some View {
        Text("*").foregroundStyle(theme.statusText(theme.colors.danger)).accessibilityLabel("Required")
    }
}
