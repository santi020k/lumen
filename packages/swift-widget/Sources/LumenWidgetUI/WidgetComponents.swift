import SwiftUI

#if canImport(WidgetKit) && !os(tvOS) && !os(visionOS)
import WidgetKit

public enum LumenWidgetTextContent {
    case localizedKey(LocalizedStringKey)
    case localizedResource(LocalizedStringResource)
    case verbatim(String)

    public static func localized(_ key: LocalizedStringKey) -> Self { .localizedKey(key) }
    public static func localized(_ resource: LocalizedStringResource) -> Self { .localizedResource(resource) }

    var text: Text {
        switch self {
        case let .localizedKey(key): Text(key)
        case let .localizedResource(resource): Text(resource)
        case let .verbatim(value): Text(verbatim: value)
        }
    }
}

public enum LumenWidgetTone: Sendable {
    case accent
    case danger
    case primary
    case secondary
    case success
    case warning
}

public enum LumenWidgetTextStyle: Sendable {
    case body
    case caption
    case label
    case metric
    case title

    var font: Font {
        switch self {
        case .body: .body
        case .caption: .caption
        case .label: .caption.weight(.semibold)
        case .metric: .title2.monospacedDigit().weight(.bold)
        case .title: .headline.weight(.bold)
        }
    }
}

enum LumenWidgetRenderingKind: Equatable, Sendable {
    case accented
    case fullColor
    case vibrant
}

enum LumenWidgetColorChoice: Equatable, Sendable {
    case accent
    case danger
    case primary
    case secondary
    case success
    case warning
}

func resolveLumenWidgetColorChoice(
    tone: LumenWidgetTone,
    rendering: LumenWidgetRenderingKind
) -> LumenWidgetColorChoice {
    guard rendering == .fullColor else {
        return tone == .secondary ? .secondary : .primary
    }

    return switch tone {
    case .accent: .accent
    case .danger: .danger
    case .primary: .primary
    case .secondary: .secondary
    case .success: .success
    case .warning: .warning
    }
}

func resolveLumenWidgetBorderWidth(increasedContrast: Bool) -> CGFloat {
    increasedContrast ? 2 : 1
}

func lumenWidgetRenderingKind(_ mode: WidgetRenderingMode) -> LumenWidgetRenderingKind {
    switch mode {
    case .accented: .accented
    case .fullColor: .fullColor
    case .vibrant: .vibrant
    default: .vibrant
    }
}

func lumenWidgetForeground(
    palette: LumenWidgetColorPalette,
    tone: LumenWidgetTone,
    rendering: LumenWidgetRenderingKind
) -> Color {
    switch resolveLumenWidgetColorChoice(tone: tone, rendering: rendering) {
    case .accent: palette.accent
    case .danger: palette.danger
    case .primary: Color.primary
    case .secondary: Color.secondary
    case .success: palette.success
    case .warning: palette.warning
    }
}

struct LumenWidgetProgressValue: Equatable {
    let value: Double
    let maximum: Double

    var fraction: Double { value / maximum }

    static func resolve(_ value: Double, maximum: Double) -> Self {
        let safeMaximum = maximum.isFinite && maximum > 0 ? maximum : 1
        let safeValue = value.isFinite ? min(max(value, 0), safeMaximum) : 0
        return Self(value: safeValue, maximum: safeMaximum)
    }
}

private struct LumenWidgetForegroundModifier: ViewModifier {
    @Environment(\.colorScheme) private var colorScheme
    @Environment(\.widgetRenderingMode) private var renderingMode

    let tone: LumenWidgetTone

    func body(content: Content) -> some View {
        content
            .foregroundStyle(lumenWidgetForeground(
                palette: colorScheme == .dark ? LumenWidgetColors.dark : LumenWidgetColors.light,
                tone: tone,
                rendering: lumenWidgetRenderingKind(renderingMode)
            ))
            .widgetAccentable(tone != .secondary)
    }
}

public struct LumenWidgetText: View {
    private let content: LumenWidgetTextContent
    private let style: LumenWidgetTextStyle
    private let tone: LumenWidgetTone

    public init(
        _ content: LocalizedStringKey,
        style: LumenWidgetTextStyle = .body,
        tone: LumenWidgetTone = .primary
    ) {
        self.content = .localized(content)
        self.style = style
        self.tone = tone
    }

    public init(
        _ content: LumenWidgetTextContent,
        style: LumenWidgetTextStyle = .body,
        tone: LumenWidgetTone = .primary
    ) {
        self.content = content
        self.style = style
        self.tone = tone
    }

    public var body: some View {
        content.text
            .font(style.font)
            .modifier(LumenWidgetForegroundModifier(tone: tone))
            .fixedSize(horizontal: false, vertical: true)
    }
}

public struct LumenWidgetIcon: View {
    private let label: LumenWidgetTextContent?
    private let size: CGFloat
    private let systemName: String
    private let tone: LumenWidgetTone

    public init(
        systemName: String,
        label: LumenWidgetTextContent? = nil,
        tone: LumenWidgetTone = .accent,
        size: CGFloat = 18
    ) {
        self.systemName = systemName
        self.label = label
        self.tone = tone
        self.size = size
    }

    public var body: some View {
        Image(systemName: systemName)
            .font(.system(size: size, weight: .semibold))
            .modifier(LumenWidgetForegroundModifier(tone: tone))
            .accessibilityHidden(label == nil)
            .accessibilityLabel(label?.text ?? Text(""))
    }
}

public struct LumenWidgetBadge: View {
    @Environment(\.colorScheme) private var colorScheme
    @Environment(\.colorSchemeContrast) private var contrast
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    @Environment(\.widgetRenderingMode) private var renderingMode

    private let iconSystemName: String?
    private let label: LumenWidgetTextContent
    private let tone: LumenWidgetTone

    public init(
        _ label: LumenWidgetTextContent,
        iconSystemName: String? = nil,
        tone: LumenWidgetTone = .accent
    ) {
        self.label = label
        self.iconSystemName = iconSystemName
        self.tone = tone
    }

    public var body: some View {
        HStack(spacing: LumenWidgetSpacing.xs) {
            if let iconSystemName {
                Image(systemName: iconSystemName).accessibilityHidden(true)
            }
            label.text
                .lineLimit(dynamicTypeSize.isAccessibilitySize ? nil : 2)
                .fixedSize(horizontal: false, vertical: true)
        }
        .font(.caption.weight(.semibold))
        .modifier(LumenWidgetForegroundModifier(tone: tone))
        .padding(.horizontal, LumenWidgetSpacing.sm)
        .padding(.vertical, LumenWidgetSpacing.xs)
        .background(foreground.opacity(contrast == .increased ? 0.16 : 0.08), in: Capsule())
        .overlay {
            Capsule().stroke(
                foreground.opacity(contrast == .increased ? 0.6 : 0.24),
                lineWidth: resolveLumenWidgetBorderWidth(increasedContrast: contrast == .increased)
            )
        }
        .accessibilityElement(children: .combine)
    }

    private var foreground: Color {
        lumenWidgetForeground(
            palette: colorScheme == .dark ? LumenWidgetColors.dark : LumenWidgetColors.light,
            tone: tone,
            rendering: lumenWidgetRenderingKind(renderingMode)
        )
    }
}

public struct LumenWidgetCompactStat: View {
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize

    private let detail: LumenWidgetTextContent?
    private let iconSystemName: String?
    private let label: LumenWidgetTextContent
    private let tone: LumenWidgetTone
    private let value: LumenWidgetTextContent

    public init(
        label: LumenWidgetTextContent,
        value: LumenWidgetTextContent,
        iconSystemName: String? = nil,
        tone: LumenWidgetTone = .accent,
        detail: LumenWidgetTextContent? = nil
    ) {
        self.label = label
        self.value = value
        self.iconSystemName = iconSystemName
        self.tone = tone
        self.detail = detail
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: LumenWidgetSpacing.xs) {
            HStack(spacing: LumenWidgetSpacing.xs) {
                if let iconSystemName {
                    LumenWidgetIcon(systemName: iconSystemName, tone: tone, size: 12)
                }
                LumenWidgetText(label, style: .label, tone: .secondary)
            }
            LumenWidgetText(value, style: .metric, tone: tone)
                .lineLimit(dynamicTypeSize.isAccessibilitySize ? nil : 1)
                .minimumScaleFactor(dynamicTypeSize.isAccessibilitySize ? 1 : 0.85)
            if let detail {
                LumenWidgetText(detail, style: .caption, tone: .secondary)
            }
        }
        .accessibilityElement(children: .combine)
    }
}

/// Determinate progress for compact widgets. The application owns the value and refresh policy.
public struct LumenWidgetProgress: View {
    @Environment(\.colorScheme) private var colorScheme
    @Environment(\.colorSchemeContrast) private var contrast
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    @Environment(\.widgetRenderingMode) private var renderingMode

    private let label: LumenWidgetTextContent
    private let progress: LumenWidgetProgressValue
    private let showsValue: Bool
    private let tone: LumenWidgetTone
    private let valueLabel: LumenWidgetTextContent?

    public init(
        _ label: LumenWidgetTextContent,
        value: Double,
        maximum: Double = 1,
        tone: LumenWidgetTone = .accent,
        showsValue: Bool = true,
        valueLabel: LumenWidgetTextContent? = nil
    ) {
        self.label = label
        self.progress = .resolve(value, maximum: maximum)
        self.tone = tone
        self.showsValue = showsValue
        self.valueLabel = valueLabel
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: LumenWidgetSpacing.sm) {
            if dynamicTypeSize.isAccessibilitySize {
                VStack(alignment: .leading, spacing: LumenWidgetSpacing.xs) {
                    labelContent
                    if showsValue { displayedValue }
                }
            } else {
                HStack(alignment: .firstTextBaseline, spacing: LumenWidgetSpacing.sm) {
                    labelContent
                    Spacer(minLength: LumenWidgetSpacing.zero)
                    if showsValue { displayedValue }
                }
            }
            GeometryReader { geometry in
                ZStack(alignment: .leading) {
                    Capsule().fill(trackColor)
                    Capsule()
                        .fill(foreground)
                        .frame(width: geometry.size.width * CGFloat(progress.fraction))
                }
            }
            .frame(height: contrast == .increased ? LumenWidgetSpacing.sm : LumenWidgetSpacing.xs)
            .widgetAccentable(tone != .secondary)
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(label.text)
        .accessibilityValue(accessibilityValue)
    }

    private var foreground: Color {
        lumenWidgetForeground(
            palette: palette,
            tone: tone,
            rendering: lumenWidgetRenderingKind(renderingMode)
        )
    }

    private var palette: LumenWidgetColorPalette {
        colorScheme == .dark ? LumenWidgetColors.dark : LumenWidgetColors.light
    }

    private var trackColor: Color {
        if lumenWidgetRenderingKind(renderingMode) == .fullColor {
            return contrast == .increased ? palette.inkMuted : palette.line
        }
        return Color.primary.opacity(contrast == .increased ? 0.4 : 0.16)
    }

    private var labelContent: some View {
        LumenWidgetText(label, style: .label, tone: .secondary)
            .layoutPriority(1)
    }

    private var displayedValue: some View {
        accessibilityValue
            .font(.caption.monospacedDigit().weight(.semibold))
            .modifier(LumenWidgetForegroundModifier(tone: tone))
            .fixedSize(horizontal: false, vertical: true)
    }

    private var accessibilityValue: Text {
        valueLabel?.text ?? Text(progress.fraction, format: .percent.precision(.fractionLength(0)))
    }
}
#endif
