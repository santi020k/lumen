import SwiftUI

/// The theme color that lit and settled dots take.
public enum LumenDotTone: Sendable {
    case accent
    case brand
    /// The soft ink color.
    case neutral

    /// The tone, then the companion and spark colors that some loose dots take.
    func palette(_ theme: LumenTheme) -> LumenDotPalette {
        let colors = theme.colors
        return switch self {
        case .accent: LumenDotPalette(main: colors.accent, second: colors.brand, spark: colors.inkSoft,
                                      danger: colors.danger)
        case .brand: LumenDotPalette(main: colors.brand, second: colors.accent, spark: colors.inkSoft,
                                     danger: colors.danger)
        case .neutral: LumenDotPalette(main: colors.inkSoft, second: colors.inkMuted, spark: colors.brand,
                                       danger: colors.danger)
        }
    }
}

/// How close together the dots of a `LumenDotField` sit.
public enum LumenDotDensity: Sendable {
    case high
    case low
    case medium

    var spacing: Double {
        switch self {
        case .high: 12
        case .low: 22
        case .medium: 16
        }
    }
}

/// The lattice, its wave, its ripples and the dots a pointer pushes.
final class LumenDotFieldScene: LumenDotScene {
    struct Input: Equatable {
        let spacing: Double
        var quiet: LumenDotRect?
        var isInteractive = true
    }

    private struct Place: Equatable {
        let size: CGSize
        let spacing: Double
        let quiet: LumenDotRect?
    }

    private(set) var dots: [LumenDotFieldDot] = []
    private(set) var ripples: [LumenDotFieldRipple] = []
    var pointer: CGPoint?
    private var gap = 0.0
    private var place: Place?

    func press(_ point: CGPoint) {
        ripples = ripples.suffix(LumenDotFieldModel.rippleLimit - 1)
            + [LumenDotFieldRipple(age: 0, x: point.x, y: point.y)]
    }

    func draw(_ input: Input, size: CGSize, frame: LumenDotFrame, into batch: inout LumenDotBatch) -> LumenDotPace {
        let next = Place(size: size, spacing: input.spacing, quiet: input.quiet)
        if next != place {
            place = next
            (dots, gap) = LumenDotFieldModel.layout(width: size.width, height: size.height, spacing: input.spacing,
                                                    quiet: input.quiet.map { [$0] } ?? [])
        }

        for index in ripples.indices { ripples[index].age += frame.elapsed }
        ripples.removeAll { frame.isStill || $0.age >= LumenDotFieldModel.rippleSeconds }

        let pointer = input.isInteractive && !frame.isStill ? pointer : nil
        let settle = frame.progress(rate: LumenDotFieldModel.pushRate)
        var isMoving = pointer != nil || !ripples.isEmpty

        for index in dots.indices {
            var dot = dots[index]
            var lift = LumenDotFieldModel.lift(x: dot.x, y: dot.y, time: frame.time, ripples: ripples)
            var targetX = 0.0, targetY = 0.0
            if let pointer {
                let awayX = dot.x - pointer.x
                let awayY = dot.y - pointer.y
                let distance = max(hypot(awayX, awayY), .ulpOfOne)
                let near = LumenDotFieldModel.near(distance)
                lift += near * 0.7
                targetX = awayX / distance * near * LumenDotFieldModel.pushDistance
                targetY = awayY / distance * near * LumenDotFieldModel.pushDistance
            }
            dot.pushX += (targetX - dot.pushX) * settle
            dot.pushY += (targetY - dot.pushY) * settle
            dots[index] = dot
            if abs(dot.pushX) + abs(dot.pushY) > 0.2 { isMoving = true }

            batch.add(lift > LumenDotFieldModel.litLift ? .main : .second, alpha: LumenDotFieldModel.alpha(lift: lift),
                      x: dot.x + dot.pushX, y: dot.y + dot.pushY,
                      radius: LumenDotFieldModel.radius(presence: dot.presence, gap: gap, lift: lift))
        }
        return isMoving ? .move : .drift
    }
}

/// A lattice of dots with a slow wave through it, for heroes and empty areas.
///
/// The field fills the space it is offered and centers its content at the content's own size. A press
/// sends a ripple and a pointer pushes the dots aside; neither takes a touch from the content or from a
/// scroll view or button around the field. With Reduce Motion the field is a still picture. Use one
/// large field per screen.
public struct LumenDotField<Content: View>: View {
    @Environment(\.lumenTheme) private var theme
    @StateObject private var driver = LumenDotDriver(LumenDotFieldScene())

    private let calm: Bool
    private let content: Content
    private let density: LumenDotDensity
    private let interactive: Bool
    private let tone: LumenDotTone

    /// - Parameters:
    ///   - density: How close together the dots sit.
    ///   - tone: The color of raised dots. The quiet ones take the muted ink color.
    ///   - calm: Keeps dots away from the frame of the content. Give the content its own size: content
    ///     that stretches over the field leaves no room for dots.
    ///   - interactive: Presses send ripples and a pointer pushes the dots.
    public init(
        density: LumenDotDensity = .medium,
        tone: LumenDotTone = .brand,
        calm: Bool = true,
        interactive: Bool = true,
        @ViewBuilder content: () -> Content
    ) {
        self.density = density
        self.tone = tone
        self.calm = calm
        self.interactive = interactive
        self.content = content()
    }

    public var body: some View {
        LumenDotFieldLayout {
            VStack { content }
                .anchorPreference(key: LumenDotQuietKey.self, value: .bounds) { $0 }
        }
        .backgroundPreferenceValue(LumenDotQuietKey.self) { anchor in
            GeometryReader { proxy in
                LumenDotLayer(driver: driver,
                              input: LumenDotFieldScene.Input(spacing: density.spacing,
                                                              quiet: quiet(anchor.map { proxy[$0] }),
                                                              isInteractive: interactive),
                              palette: palette, pointer: interactive ? pointer : nil)
            }
            .clipped()
        }
    }

    private var palette: LumenDotPalette {
        var palette = tone.palette(theme)
        palette.second = theme.colors.inkMuted
        return palette
    }

    private var pointer: LumenDotPointer {
        LumenDotPointer { [driver] in
            driver.scene.pointer = $0
            driver.wake()
        } press: { [driver] in
            driver.scene.press($0)
            driver.wake()
        }
    }

    private func quiet(_ frame: CGRect?) -> LumenDotRect? {
        guard calm, let frame, frame.width > 1, frame.height > 1 else { return nil }
        return LumenDotRect(left: frame.minX, top: frame.minY, right: frame.maxX, bottom: frame.maxY)
    }
}

public extension LumenDotField where Content == EmptyView {
    /// A plain field, for the background of another view.
    init(density: LumenDotDensity = .medium, tone: LumenDotTone = .brand, interactive: Bool = true) {
        self.init(density: density, tone: tone, calm: false, interactive: interactive) { EmptyView() }
    }
}

private struct LumenDotQuietKey: PreferenceKey {
    static let defaultValue: Anchor<CGRect>? = nil

    static func reduce(value: inout Anchor<CGRect>?, nextValue: () -> Anchor<CGRect>?) { value = value ?? nextValue() }
}

/// Fills the offered space, at least as large as the content, and centers the content in it.
struct LumenDotFieldLayout: Layout {
    /// The height in a scroll view, which offers none.
    static let openHeight: CGFloat = 192

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let content = subviews.first?.sizeThatFits(proposal) ?? .zero
        return CGSize(width: max(content.width, proposal.width ?? 0),
                      height: max(content.height, proposal.height ?? Self.openHeight))
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        subviews.first?.place(at: CGPoint(x: bounds.midX, y: bounds.midY), anchor: .center,
                              proposal: ProposedViewSize(bounds.size))
    }
}
