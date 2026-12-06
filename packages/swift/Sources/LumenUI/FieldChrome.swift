import SwiftUI

/// Protects host state as well as disabling native editing for read-only and disabled inputs.
func lumenEditableTextBinding(_ text: Binding<String>, readOnly: Bool, enabled: Bool) -> Binding<String> {
    Binding(get: { text.wrappedValue }, set: { value in
        if enabled && !readOnly { text.wrappedValue = value }
    })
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

    /// - Focused fields draw a 2-point brand edge with a halo instead of the resting shadow.
    /// - Invalid fields mix danger into the line at rest and switch the focus edge and halo to danger.
    /// - Read-only fields are quiet filled fields; disabled fields also mute their text.
    static func resolve(theme: LumenTheme, focused: Bool, invalid: Bool, readOnly: Bool, disabled: Bool) -> Self {
        let focused = focused && !disabled && !readOnly
        let ring = invalid ? theme.colors.danger : theme.colors.brand
        let border: Color = if focused {
            ring
        } else if invalid {
            lumenColorMix(theme.colors.danger, LumenColorMix.invalidBorder, theme.colors.line)
        } else {
            theme.colors.line
        }
        let quiet = readOnly || disabled
        return Self(
            background: quiet ? theme.colors.surfaceMuted : theme.colors.surface,
            border: border,
            borderWidth: focused
                ? max(LumenControlMetrics.focusRingWidth, theme.controlBorderWidth)
                : theme.controlBorderWidth,
            haloColor: focused ? ring : nil,
            foreground: disabled ? theme.colors.inkMuted : theme.colors.ink,
            shadow: quiet || focused ? nil : theme.depthShadow(.sm)
        )
    }
}

/// Field heights. Large fields stay taller than large buttons, as `.ui-input--lg` (3.25rem) does.
enum LumenFieldMetrics {
    static let largeHeight: CGFloat = 52

    static func minHeight(_ size: LumenControlSize, density: LumenControlDensity) -> CGFloat {
        guard size == .lg, density == .regular else { return LumenButtonMetrics.resolve(size, density: density).minHeight }
        return largeHeight
    }
}

/// Draws resolved field chrome: a filled shape with the resting shadow, an inside border and the
/// focus halo outside the edge. The halo never takes hits or accessibility focus.
struct LumenFieldChromeModifier: ViewModifier {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    let chrome: LumenFieldChrome
    let cornerRadius: CGFloat

    func body(content: Content) -> some View {
        let shape = RoundedRectangle(cornerRadius: cornerRadius, style: .continuous)
        let halo = LumenControlMetrics.focusHaloWidth
        let animation: Animation? = reduceMotion ? nil : .easeOut(duration: LumenMotion.standardDuration)
        content
            .background {
                shape.fill(chrome.background)
                    .lumenShadow(chrome.shadow)
                    .animation(animation, value: chrome)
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
