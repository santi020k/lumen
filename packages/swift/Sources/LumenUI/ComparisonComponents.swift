#if os(iOS) || os(macOS) || os(visionOS)
import SwiftUI

public enum LumenImageComparisonMode: String, CaseIterable, Sendable {
    case reveal
    case sideBySide = "side-by-side"
    case before
    case after
}

/// Controlled visible-after fraction with native slider interaction and application-owned images.
public struct LumenImageComparison<Before: View, After: View>: View {
    @Binding private var value: Double
    @Environment(\.layoutDirection) private var direction
    @Environment(\.locale) private var locale
    @Environment(\.lumenTheme) private var theme
    private let label: String
    private let beforeLabel: String
    private let afterLabel: String
    private let mode: LumenImageComparisonMode
    private let ratio: CGFloat
    private let before: Before
    private let after: After

    public init(_ label: String, value: Binding<Double>, beforeLabel: String = "Before", afterLabel: String = "After",
                aspectRatio: CGFloat = 16 / 9, mode: LumenImageComparisonMode = .reveal, @ViewBuilder before: () -> Before, @ViewBuilder after: () -> After) {
        self.mode = mode
        self.label = label
        _value = value
        self.beforeLabel = beforeLabel
        self.afterLabel = afterLabel
        ratio = aspectRatio.isFinite && (0.1...10).contains(aspectRatio) ? aspectRatio : 16 / 9
        self.before = before()
        self.after = after()
    }
    private var position: Double { value.isFinite ? min(1, max(0, value)) : 0.5 }
    private var sliderBinding: Binding<Double> { Binding(get: { position }, set: { value = min(1, max(0, $0)) }) }
    private var valueLabel: String {
        let formatter = NumberFormatter()
        formatter.locale = locale
        formatter.numberStyle = .percent
        return afterLabel + " " + (formatter.string(from: NSNumber(value: position)) ?? "")
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.sm) {
            if mode == .reveal {
                GeometryReader { geometry in
                    ZStack {
                        before.frame(width: geometry.size.width, height: geometry.size.height).clipped()
                        after.frame(width: geometry.size.width, height: geometry.size.height).clipped()
                            .mask(alignment: direction == .rightToLeft ? .trailing : .leading) {
                                Rectangle().frame(width: geometry.size.width * position)
                            }
                        LumenImageComparisonDivider()
                            .frame(height: geometry.size.height)
                            .position(x: geometry.size.width * (direction == .rightToLeft ? 1 - position : position), y: geometry.size.height / 2)
                    }
                }
                .aspectRatio(ratio, contentMode: .fit)
                .modifier(LumenImageComparisonFrame())
                .accessibilityHidden(true)
                HStack(spacing: LumenSpacing.lg) {
                    frameLabel(afterLabel)
                    Spacer(minLength: 0)
                    frameLabel(beforeLabel)
                }
                LumenSlider("\(label)", value: sliderBinding, in: 0...1, step: 0.01, valueLabel: valueLabel)
                    .accessibilityLabel(Text(verbatim: label))
            } else {
                Text(verbatim: label)
                alternatePreview
            }
        }
    }

    @ViewBuilder private var alternatePreview: some View {
        switch mode {
        case .sideBySide:
            HStack(alignment: .top, spacing: LumenSpacing.sm) {
                labeledPreview(before, label: beforeLabel)
                labeledPreview(after, label: afterLabel)
            }
        case .before:
            labeledPreview(before, label: beforeLabel)
        case .after:
            labeledPreview(after, label: afterLabel)
        case .reveal:
            EmptyView()
        }
    }

    private func labeledPreview<Content: View>(_ content: Content, label: String) -> some View {
        VStack(alignment: .leading, spacing: LumenSpacing.xs) {
            content
                .frame(maxWidth: .infinity)
                .aspectRatio(ratio, contentMode: .fit)
                .clipped()
                .modifier(LumenImageComparisonFrame())
                .accessibilityHidden(true)
            frameLabel(label)
        }
    }

    private func frameLabel(_ text: String) -> some View {
        Text(verbatim: text)
            .lumenFont(size: LumenImageComparisonMetrics.labelSize, relativeTo: .footnote)
            .foregroundStyle(theme.colors.inkSoft)
    }
}

/// Comparison geometry from `.ui-image-comparison`: a 2-point surface divider outlined by 20% ink, and
/// a 36-point surface handle with a hairline border, a soft shadow and a `chevrons-left-right` glyph.
enum LumenImageComparisonMetrics {
    static let dividerWidth: CGFloat = 2
    static let dividerOutline: CGFloat = 1
    static let dividerOutlineOpacity = 0.2
    static let handleSize: CGFloat = 36
    static let handleGlyphSize: CGFloat = 16
    static let handleShadowOpacity = 0.18
    static let handleShadowRadius: CGFloat = 5
    static let handleShadowY: CGFloat = 2
    static let labelSize: CGFloat = 13
}

/// The reveal divider: a full-height hairline with a round handle at its middle. It is decorative;
/// the slider below is the accessible control.
struct LumenImageComparisonDivider: View {
    @Environment(\.lumenTheme) private var theme

    var body: some View {
        let metrics = LumenImageComparisonMetrics.self
        ZStack {
            Rectangle().fill(theme.colors.ink.opacity(metrics.dividerOutlineOpacity))
                .frame(width: metrics.dividerWidth + metrics.dividerOutline * 2)
            Rectangle().fill(theme.colors.surface).frame(width: metrics.dividerWidth)
            Circle().fill(theme.colors.surface)
                .overlay(Circle().strokeBorder(theme.colors.line, lineWidth: theme.appearance.borderWidth))
                .frame(width: metrics.handleSize, height: metrics.handleSize)
                .shadow(color: theme.colors.ink.opacity(metrics.handleShadowOpacity), radius: metrics.handleShadowRadius,
                        x: 0, y: metrics.handleShadowY)
            LumenGlyph(.chevronsLeftRight, size: metrics.handleGlyphSize, relativeTo: .body, color: theme.colors.ink)
        }
        .frame(width: metrics.handleSize)
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }
}

/// The comparison frame: the muted surface behind the media, the theme radius and the card hairline.
private struct LumenImageComparisonFrame: ViewModifier {
    @Environment(\.colorSchemeContrast) private var contrast
    @Environment(\.lumenTheme) private var theme

    func body(content: Content) -> some View {
        let shape = RoundedRectangle(cornerRadius: theme.surfaceRadius(.md), style: .continuous)
        content
            .background(theme.colors.surfaceMuted)
            .clipShape(shape)
            .overlay { shape.strokeBorder(theme.cardBorder(increasedContrast: contrast == .increased), lineWidth: theme.appearance.borderWidth) }
    }
}
#endif
