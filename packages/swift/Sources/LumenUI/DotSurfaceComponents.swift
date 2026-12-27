import SwiftUI

/// What a `LumenDotSurface` is waiting for.
public enum LumenDotSurfaceStatus: Sendable {
    /// The dots hold the shape of the surface in the danger color.
    case error
    /// The surface is loose dots.
    case pending
    /// The dots settle and the content shows.
    case ready
}

/// The surface as dots, from loose to settled.
final class LumenDotSurfaceScene: LumenDotScene {
    struct Input: Equatable {
        let status: LumenDotSurfaceStatus
        let radius: Double
    }

    private struct Place: Equatable {
        let size: CGSize
        let radius: Double
    }

    /// Below this looseness a dot takes the tone and turns solid.
    private static let joined = 0.45

    /// Whether the finished content shows.
    private(set) var isSettled: Bool
    private(set) var scatter: Double
    private(set) var failure: Double
    private var dots: [LumenDotSurfaceDot] = []
    private var gap = 0.0
    private var place: Place?

    init(status: LumenDotSurfaceStatus) {
        scatter = LumenDotSurfaceModel.scatter(status)
        failure = status == .error ? 1 : 0
        isSettled = status == .ready
    }

    func draw(_ input: Input, size: CGSize, frame: LumenDotFrame, into batch: inout LumenDotBatch) -> LumenDotPace {
        let status = input.status
        let target = LumenDotSurfaceModel.scatter(status)
        let failed = status == .error ? 1.0 : 0
        scatter = frame.follow(scatter, target, rate: status == .pending ? LumenDotSurfaceModel.looseRate
                                                                         : LumenDotSurfaceModel.settleRate)
        failure = frame.follow(failure, failed, rate: LumenDotSurfaceModel.failureRate)
        // The content fades in as the last dots reach their places.
        isSettled = status == .ready && scatter < LumenDotSurfaceModel.settledScatter
        if status == .ready, scatter == 0 { return .rest }

        let next = Place(size: size, radius: input.radius)
        if next != place {
            place = next
            (dots, gap) = LumenDotSurfaceModel.layout(width: size.width, height: size.height, radius: input.radius)
        }

        let shake = frame.isStill ? 0 : LumenDotSurfaceModel.shake(failure: failure, time: frame.time)
        let moment = LumenDotSurfaceMoment(gap: gap, width: size.width, height: size.height, scatter: scatter,
                                           time: frame.time)
        batch.opacity = status == .ready ? lumenClampDot(scatter * 6) : 1

        for dot in dots {
            let placed = LumenDotSurfaceModel.place(dot, at: moment)
            var ink: LumenDotInk = dot.hue >= 0.78 ? .spark : dot.hue >= 0.5 ? .second : .main
            var alpha = placed.alpha
            if failure > 0.5 {
                ink = .danger
                alpha = 0.85
            } else if placed.loose < Self.joined {
                ink = .main
                alpha += (0.85 - alpha) * (1 - placed.loose / Self.joined)
            }
            batch.add(ink, alpha: alpha, x: placed.x + shake, y: placed.y, radius: placed.radius,
                      flatness: placed.flatness, angle: dot.phase)
        }

        if status == .pending { return scatter > 0.98 ? .drift : .move }
        return scatter == target && failure == failed ? .rest : .move
    }

    /// Finished content must not wait for someone to scroll to it: VoiceOver can read it from here.
    func leave(_ input: Input) {
        guard input.status == .ready else { return }
        scatter = 0
        failure = 0
        isSettled = true
    }
}

/// A surface that comes apart into dots while it is pending and settles into its content, for content
/// that arrives after a wait, such as a card being added to a wallet.
///
/// The surface takes the size of its content from the start, so give pending content its final size.
/// Until it is ready, the content is invisible and can't be focused, pressed or read by assistive
/// technology. Set the status from the real request, never from a timer. After an error, put the reason
/// and a way to retry beside the surface.
public struct LumenDotSurface<Content: View>: View {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.isLuminanceReduced) private var isLuminanceReduced
    @Environment(\.lumenTheme) private var theme
    @StateObject private var driver: LumenDotDriver<LumenDotSurfaceScene>

    private let content: Content
    private let label: String?
    private let radius: LumenSurfaceRadius
    private let status: LumenDotSurfaceStatus
    private let tone: LumenDotTone

    /// - Parameters:
    ///   - status: Whether the content is on its way, here, or not coming.
    ///   - label: Says what the surface is doing, such as "Adding card". Change it together with
    ///     `status`: VoiceOver reads it on the surface until the content shows, and announces each change.
    ///   - tone: The color of the dots.
    ///   - radius: The corners of the content, which the dots follow.
    public init(
        status: LumenDotSurfaceStatus = .pending,
        label: String? = nil,
        tone: LumenDotTone = .brand,
        radius: LumenSurfaceRadius = .lg,
        @ViewBuilder content: () -> Content
    ) {
        self.status = status
        self.label = label
        self.tone = tone
        self.radius = radius
        self.content = content()
        _driver = StateObject(wrappedValue: LumenDotDriver(LumenDotSurfaceScene(status: status)))
    }

    public var body: some View {
        let isStill = LumenDotMotion.holdsStill(reduceMotion: reduceMotion, isLuminanceReduced: isLuminanceReduced)
        let showsContent = status == .ready && (isStill || driver.status.isSettled)

        VStack { content }
            .opacity(showsContent ? 1 : 0)
            .animation(showsContent && !isStill ? .easeInOut(duration: 0.35) : nil, value: showsContent)
            .disabled(!showsContent)
            .allowsHitTesting(showsContent)
            .accessibilityHidden(!showsContent)
            .overlay {
                LumenDotLayer(driver: driver,
                              input: LumenDotSurfaceScene.Input(status: status, radius: theme.surfaceRadius(radius)),
                              palette: tone.palette(theme), bleed: 0.2)
            }
            .overlay {
                if let label, !showsContent {
                    Color.clear
                        .allowsHitTesting(false)
                        .accessibilityElement()
                        .accessibilityLabel(Text(verbatim: label))
                        .accessibilityAddTraits(status == .pending ? .updatesFrequently : [])
                }
            }
            .lumenAnnouncesChanges(of: label ?? "")
    }
}
