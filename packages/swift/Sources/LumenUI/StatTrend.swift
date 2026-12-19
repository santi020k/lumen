import SwiftUI

public enum LumenStatTrendDirection: Sendable {
    case up
    case down

    var icon: LumenIconSource { self == .up ? .arrowUp : .arrowDown }
}

public enum LumenStatTrendTone: Sendable {
    case neutral
    case success
    case warning
    case danger
}

/// Host-localized change text. Direction and tone are independent: a decrease can be positive.
public struct LumenStatTrend {
    let label: LocalizedStringKey
    let direction: LumenStatTrendDirection
    let tone: LumenStatTrendTone

    public init(_ label: LocalizedStringKey, direction: LumenStatTrendDirection,
                tone: LumenStatTrendTone = .neutral) {
        self.label = label; self.direction = direction; self.tone = tone
    }
}

struct LumenStatTrendStyle: Equatable {
    let fill: Color
    let text: Color

    static func resolve(theme: LumenTheme, tone: LumenStatTrendTone) -> Self {
        let hue: Color
        switch tone {
        case .neutral:
            return Self(fill: lumenColorMix(theme.colors.inkMuted, 0.08, theme.colors.surface), text: theme.colors.inkMuted)
        case .success: hue = theme.colors.success
        case .warning: hue = theme.colors.warning
        case .danger: hue = theme.colors.danger
        }
        return Self(fill: lumenColorMix(hue, 0.12, theme.colors.surface), text: theme.toneText(hue, weight: 0.6))
    }
}

struct LumenStatTrendPill: View {
    @Environment(\.lumenTheme) private var theme
    let trend: LumenStatTrend

    var body: some View {
        let style = LumenStatTrendStyle.resolve(theme: theme, tone: trend.tone)
        HStack(spacing: LumenSpacing.xs) {
            LumenGlyph(trend.direction.icon, size: 12, relativeTo: .caption, color: style.text)
            Text(trend.label)
                .lumenFont(size: 12, weight: .semibold, relativeTo: .caption, monospacedDigits: true)
                .fixedSize(horizontal: false, vertical: true)
        }
        .foregroundStyle(style.text)
        .padding(.vertical, 2)
        .padding(.leading, 6)
        .padding(.trailing, 8)
        .background(style.fill, in: Capsule())
        .accessibilityElement(children: .combine)
    }
}
