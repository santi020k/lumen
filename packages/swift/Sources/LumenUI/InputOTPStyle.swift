import SwiftUI

/// Segment geometry for the one-time-code field, matching the web `.ui-input-otp__segment`.
enum LumenOTPMetrics {
    /// Cells flex up to `2.5rem` wide.
    static let maxCellWidth: CGFloat = 40
    static let minCellHeight: CGFloat = 44
    static let gap: CGFloat = 6
    /// Digits are `1.125rem` at weight 500 with tabular figures.
    static let digitSize: CGFloat = 18
    /// The short dash between the two halves of a six- or eight-digit code.
    static let dashWidth: CGFloat = 8
    static let dashHeight: CGFloat = 2
    static let dashOpacity = 0.6
    /// The resting `0 1px 2px` shadow at 5% ink.
    static let shadowOpacity = 0.05
    /// Shown in filled cells of a masked code.
    static let maskCharacter = "•"
}

/// How a code splits into visual groups and where the caret sits.
enum LumenOTPLayout {
    /// Six- and eight-digit codes read as two equal halves; every other length is one group.
    static func groups(length: Int) -> [Range<Int>] {
        guard length > 0 else { return [] }
        switch length {
        case 6: return [0..<3, 3..<6]
        case 8: return [0..<4, 4..<8]
        default: return [0..<length]
        }
    }

    /// The cell after the last entered character, clamped to the last cell, as the web caret is.
    static func activeIndex(filled: Int, length: Int) -> Int {
        guard length > 0 else { return 0 }
        return min(length - 1, max(0, filled))
    }
}

/// The content and caret state of one decorative cell.
struct LumenOTPCell: Equatable {
    let character: String?
    let active: Bool

    /// One cell per position. Only a focused field marks its active cell; masked codes show a
    /// bullet instead of each entered character.
    static func cells(text: String, length: Int, focused: Bool, masked: Bool) -> [Self] {
        guard length > 0 else { return [] }
        let characters = Array(text.prefix(length)).map(String.init)
        let active = LumenOTPLayout.activeIndex(filled: characters.count, length: length)
        return (0..<length).map { index in
            let character = index < characters.count ? (masked ? LumenOTPMetrics.maskCharacter : characters[index]) : nil
            return Self(character: character, active: focused && index == active)
        }
    }
}

/// The chrome of one cell for its state.
///
/// - The active cell of a focused field takes a brand edge and a soft brand halo instead of the
///   resting shadow; the caret wins over an invalid edge, as on the web.
/// - Invalid cells mix danger into the line, like resting invalid fields.
/// - Disabled cells fade to the shared disabled opacity.
struct LumenOTPCellStyle: Equatable {
    let fill: Color
    let border: Color
    let borderWidth: CGFloat
    let haloColor: Color?
    let shadow: LumenResolvedShadow?
    let foreground: Color
    let opacity: Double
    var bottomLine: LumenFieldLine? = nil
    /// Whether the cell drops its rounded corners.
    var square = false
    /// Whether the cell takes the theme's medium radius, as soft fields do.
    var roundCorners = false
    /// The shadow inside an inset cell's edge.
    var innerShadow: LumenResolvedShadow? = nil

    /// Cells stay separate marks, so every look keeps an edge, a line or a tint on each of them. Soft
    /// cells rely on their tint at rest and take their edge back with the caret, an error or
    /// increased contrast.
    static func resolve(theme: LumenTheme, active: Bool, invalid: Bool, disabled: Bool,
                        variant: LumenFieldVariant = .outline, increasedContrast: Bool = false) -> Self {
        let active = active && !disabled
        let border: Color = if active {
            theme.colors.brand
        } else if invalid {
            lumenColorMix(theme.colors.danger, LumenColorMix.invalidBorder, theme.colors.line)
        } else if variant == .soft && !increasedContrast {
            .clear
        } else {
            variant == .outline ? theme.colors.line : LumenFieldLook.restingEdge(theme)
        }
        // Flat appearances and outline themes draw no blurred depth.
        let shadow = theme.depthShadow(.sm) == nil || active ? nil
            : LumenResolvedShadow(color: theme.colors.ink, opacity: LumenOTPMetrics.shadowOpacity, radius: 1, x: 0, y: 1)
        let fill: Color = switch variant {
        case .outline: theme.colors.surface
        case .filled: LumenFieldLook.tint(theme)
        case .soft: LumenFieldLook.softTint(theme)
        case .inset: LumenFieldLook.insetFill(theme)
        case .underline, .quiet: .clear
        }
        let underlined = variant == .underline
        let lineWidth = active ? LumenFieldLook.focusedLineWidth : LumenFieldLook.lineWidth
        return Self(fill: fill,
                    border: underlined ? .clear : border,
                    borderWidth: theme.controlBorderWidth,
                    haloColor: active && !underlined ? theme.colors.brand : nil,
                    shadow: variant == .outline ? shadow : nil,
                    foreground: theme.colors.ink,
                    opacity: disabled ? LumenControlMetrics.disabledOpacity : 1,
                    bottomLine: underlined ? LumenFieldLine(color: border, width: lineWidth) : nil,
                    square: underlined,
                    roundCorners: variant == .soft,
                    innerShadow: variant == .inset ? LumenFieldLook.well : nil)
    }

    /// The cell's corner radius: none when square, the medium radius when soft.
    func cornerRadius(theme: LumenTheme) -> CGFloat {
        if square { return 0 }
        return roundCorners ? theme.surfaceRadius(.md) : theme.controlRadius
    }
}
