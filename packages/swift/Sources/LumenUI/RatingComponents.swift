#if os(iOS) || os(macOS) || os(visionOS)
import SwiftUI

public struct LumenRatingModel: Equatable, Sendable {
    public let maximum: Int

    public init(maximum: Int = 5) {
        self.maximum = min(100, max(1, maximum))
    }

    public func resolved(_ value: Int) -> Int { min(maximum, max(0, value)) }
}

/// Star geometry and colors: solid stars, `warning` for the score and the quiet line color for
/// the rest of the scale, matching the web `.ui-rating`.
enum LumenRatingMetrics {
    static let starSize: CGFloat = 24

    static func isActive(_ option: Int, value: Int, model: LumenRatingModel) -> Bool {
        option >= 1 && option <= model.resolved(value)
    }

    static func starColor(active: Bool, theme: LumenTheme) -> Color {
        active ? theme.colors.warning : theme.colors.line
    }
}

/// A filled star traced from the shared catalog's rounded `star` icon on its 24-point grid.
/// Filling and stroking the outline at the icon's 2-unit width gives the web's solid star.
struct LumenSolidStar: Shape {
    private static let points: [CGPoint] = [
        CGPoint(x: 11.525, y: 2.295), CGPoint(x: 12.475, y: 2.295), CGPoint(x: 14.785, y: 6.974),
        CGPoint(x: 16.38, y: 8.134), CGPoint(x: 21.546, y: 8.89), CGPoint(x: 21.84, y: 9.794),
        CGPoint(x: 18.104, y: 13.432), CGPoint(x: 17.493, y: 15.31), CGPoint(x: 18.375, y: 20.45),
        CGPoint(x: 17.604, y: 21.01), CGPoint(x: 12.986, y: 18.582), CGPoint(x: 11.013, y: 18.582),
        CGPoint(x: 6.396, y: 21.01), CGPoint(x: 5.626, y: 20.45), CGPoint(x: 6.507, y: 15.311),
        CGPoint(x: 5.896, y: 13.432), CGPoint(x: 2.16, y: 9.795), CGPoint(x: 2.454, y: 8.891),
        CGPoint(x: 7.62, y: 8.135), CGPoint(x: 9.215, y: 6.975),
    ]

    func path(in rect: CGRect) -> Path {
        let scale = min(rect.width, rect.height) / 24
        let origin = CGPoint(x: rect.midX - 12 * scale, y: rect.midY - 12 * scale)
        var path = Path()
        path.addLines(Self.points.map { CGPoint(x: origin.x + $0.x * scale, y: origin.y + $0.y * scale) })
        path.closeSubpath()
        return path
    }
}

private struct LumenRatingStar: View {
    let color: Color
    let size: CGFloat

    var body: some View {
        let star = LumenSolidStar()
        star.fill(color)
            .overlay { star.stroke(color, style: StrokeStyle(lineWidth: size / 12, lineCap: .round, lineJoin: .round)) }
            .frame(width: size, height: size)
            .accessibilityHidden(true)
    }
}

public struct LumenRating: View {
    @Binding private var value: Int
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenTheme) private var theme
    @ScaledMetric(relativeTo: .title3) private var starSize: CGFloat = LumenRatingMetrics.starSize
    private let label: String
    private let model: LumenRatingModel
    private let readOnly: Bool
    private let formatOption: (Int, Int) -> String

    public init(_ label: String, value: Binding<Int>, maximum: Int = 5,
                readOnly: Bool = false,
                formatOption: @escaping (Int, Int) -> String = { "\($0) / \($1)" }) {
        self.label = label
        _value = value
        model = LumenRatingModel(maximum: maximum)
        self.readOnly = readOnly
        self.formatOption = formatOption
    }

    public var body: some View {
        // Stars sit edge to edge: each hit target is the only space between them.
        let target = max(LumenQuietControlMetrics.hitTarget, starSize)
        VStack(alignment: .leading, spacing: LumenSpacing.xs) {
            Text(label).foregroundStyle(theme.colors.ink)
            LazyVGrid(columns: [GridItem(.adaptive(minimum: target, maximum: target), spacing: 0)],
                      alignment: .leading, spacing: 0) {
                ForEach(1...model.maximum, id: \.self) { option in
                    let active = LumenRatingMetrics.isActive(option, value: value, model: model)
                    Button {
                        if isEnabled && !readOnly { value = option }
                    } label: {
                        LumenRatingStar(color: LumenRatingMetrics.starColor(active: active, theme: theme), size: starSize)
                            .animation(reduceMotion ? nil : .easeOut(duration: LumenMotion.fastDuration), value: active)
                            .frame(width: target, height: target)
                            .contentShape(Rectangle())
                    }
                    .buttonStyle(.plain)
                    .disabled(readOnly)
                    .accessibilityLabel(Text(formatOption(option, model.maximum)))
                    .accessibilityAddTraits(option == model.resolved(value) ? .isSelected : [])
                }
            }
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(label))
        .opacity(isEnabled ? 1 : LumenControlMetrics.disabledOpacity)
    }
}
#endif
