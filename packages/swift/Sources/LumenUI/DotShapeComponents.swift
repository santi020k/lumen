import CoreGraphics
import SwiftUI

/// Which points of an area are inside a drawing.
struct LumenDotMask {
    /// Enough samples for a large mark, so an oversized one can't request unbounded memory.
    private static let maxSamples = 2_000_000.0

    private let alpha: [UInt8]
    private let columns: Int
    private let rows: Int
    private let scale: Double

    /// Draws into an opacity bitmap whose first row is the top of the area.
    init?(size: CGSize, draw: (CGContext, CGFloat) -> Void) {
        guard size.width.isFinite, size.height.isFinite, size.width >= 1, size.height >= 1 else { return nil }
        let scale = min(2, sqrt(Self.maxSamples / (size.width * size.height)))
        let columns = Int((size.width * scale).rounded(.up))
        let rows = Int((size.height * scale).rounded(.up))
        var alpha = [UInt8](repeating: 0, count: columns * rows)
        let isDrawn = alpha.withUnsafeMutableBytes { bytes in
            guard let context = CGContext(data: bytes.baseAddress, width: columns, height: rows, bitsPerComponent: 8,
                                          bytesPerRow: columns, space: CGColorSpaceCreateDeviceGray(),
                                          bitmapInfo: CGImageAlphaInfo.alphaOnly.rawValue) else { return false }
            draw(context, scale)
            return true
        }
        guard isDrawn else { return nil }
        self.alpha = alpha
        self.columns = columns
        self.rows = rows
        self.scale = scale
    }

    /// The inside of a path that starts at the top left of the area.
    init?(path: Path, size: CGSize) {
        self.init(size: size) { context, scale in
            context.translateBy(x: 0, y: CGFloat(context.height))
            context.scaleBy(x: scale, y: -scale)
            context.addPath(path.cgPath)
            context.fillPath()
        }
    }

    /// The visible parts of a view this package builds. It is drawn as a second copy, which is not safe
    /// for content of the app: that would create its state again and repeat its tasks.
    @MainActor
    init?(drawing view: some View, size: CGSize) {
        self.init(size: size) { context, scale in
            let renderer = ImageRenderer(content: view.frame(width: size.width, height: size.height))
            renderer.scale = scale
            guard let image = renderer.cgImage else { return }
            context.draw(image, in: CGRect(x: 0, y: 0, width: context.width, height: context.height))
        }
    }

    func contains(_ x: Double, _ y: Double) -> Bool {
        let column = Int(x * scale)
        let row = Int(y * scale)
        guard (0..<columns).contains(column), (0..<rows).contains(row) else { return false }
        return alpha[row * columns + column] > 127
    }
}

/// The dots of a word or a mark, and their flight from one to the next.
final class LumenDotShapeScene: LumenDotScene {
    struct Input: Equatable {
        var isInteractive = true
    }

    /// What the dots draw. Changing it starts a flight.
    enum Drawing: Equatable {
        case text(String)
        /// A shape's path in a fixed square, so its identity doesn't depend on its size.
        case path(Path)
    }

    private(set) var age = 0.0
    private(set) var dots: [LumenDotShapeDot] = []
    var pointer: CGPoint?
    private var drawing: Drawing?
    private var gap = 0.0
    private var radius = 0.0
    private var random = LumenDotRandom(seed: 11)

    /// Whether the last dot reached its place.
    private var isGathered: Bool { age >= LumenDotShapeModel.flightSeconds + LumenDotShapeModel.longestDelay }

    /// Sends the dots to their places. A resize keeps landed dots in place. A new drawing gathers them
    /// from where they are now, and so does one that is laid out again in flight.
    func show(_ drawing: Drawing, points: [LumenDotPoint], gap: Double, size: CGSize) {
        age = drawing != self.drawing || !isGathered ? 0 : .infinity
        self.drawing = drawing
        self.gap = gap
        dots = LumenDotShapeModel.gather(points, from: dots, width: size.width, height: size.height, random: &random)
    }

    func draw(_ input: Input, size: CGSize, frame: LumenDotFrame, into batch: inout LumenDotBatch) -> LumenDotPace {
        age = frame.isStill ? .infinity : age + frame.elapsed
        radius += (gap * LumenDotShapeModel.radius - radius)
            * (radius == 0 ? 1 : frame.progress(rate: LumenDotShapeModel.resizeRate))

        let pointer = input.isInteractive && !frame.isStill ? pointer : nil
        let settle = frame.progress(rate: LumenDotShapeModel.pushRate)
        var isMoving = pointer != nil || !isGathered || abs(gap * LumenDotShapeModel.radius - radius) > 0.01

        for index in dots.indices {
            dots[index].move(age: age)
            var dot = dots[index]
            var targetX = 0.0, targetY = 0.0
            if let pointer {
                let awayX = dot.homeX - pointer.x
                let awayY = dot.homeY - pointer.y
                let distance = max(hypot(awayX, awayY), .ulpOfOne)
                let push = LumenDotShapeModel.push(distance)
                targetX = awayX / distance * push
                targetY = awayY / distance * push
            }
            dot.pushX += (targetX - dot.pushX) * settle
            dot.pushY += (targetY - dot.pushY) * settle
            dots[index] = dot
            if abs(dot.pushX) + abs(dot.pushY) > 0.1 { isMoving = true }
            batch.add(.main, alpha: dot.opacity, x: dot.x + dot.pushX, y: dot.y + dot.pushY, radius: radius)
        }
        return isMoving ? .move : .rest
    }
}

/// A short text or one vector shape drawn in dots. A new value sends the same dots to the new shape.
///
/// Text uses the surrounding `font`, or the theme's bold font at 64 points, and follows Dynamic Type.
/// It stays on one line and shrinks to the width it is offered. Assistive technology reads it as
/// ordinary text. A shape fills its frame.
public struct LumenDotShape: View {
    private enum Source {
        case text(String)
        case shape(AnyShape, label: String?)
    }

    /// Everything the places of the dots depend on.
    private struct Arrangement: Equatable {
        let drawing: LumenDotShapeScene.Drawing
        let size: CGSize
        let count: Int?
        let font: Font
        let bold: Bool
    }

    @Environment(\.self) private var environment
    @Environment(\.font) private var font
    @Environment(\.legibilityWeight) private var legibilityWeight
    @Environment(\.lumenTheme) private var theme
    @ScaledMetric(relativeTo: .largeTitle) private var pointSize: CGFloat = 64
    @State private var isDrawn = false
    @StateObject private var driver = LumenDotDriver(LumenDotShapeScene())

    private let count: Int?
    private let interactive: Bool
    private let source: Source
    private let tone: LumenDotTone

    /// Draws a text, such as a number.
    ///
    /// - Parameters:
    ///   - text: The text, shown as it is.
    ///   - count: An exact number of dots, from 40 to 5,000. By default the size decides.
    ///   - tone: The color of the dots.
    ///   - interactive: A pointer pushes the dots apart.
    public init(text: String, count: Int? = nil, tone: LumenDotTone = .brand, interactive: Bool = true) {
        source = .text(text.trimmingCharacters(in: .whitespacesAndNewlines))
        self.count = LumenDotShapeModel.normalized(count: count)
        self.tone = tone
        self.interactive = interactive
    }

    /// Draws a SwiftUI shape or path.
    ///
    /// - Parameters:
    ///   - shape: The mark, filled. Give the view a frame with the mark's proportions.
    ///   - label: Names the mark. Without it, assistive technology skips the mark as decoration.
    ///   - count: An exact number of dots, from 40 to 5,000. By default the size decides.
    ///   - tone: The color of the dots.
    ///   - interactive: A pointer pushes the dots apart.
    public init(
        shape: some Shape,
        label: String? = nil,
        count: Int? = nil,
        tone: LumenDotTone = .brand,
        interactive: Bool = true
    ) {
        source = .shape(AnyShape(shape), label: label)
        self.count = LumenDotShapeModel.normalized(count: count)
        self.tone = tone
        self.interactive = interactive
    }

    public var body: some View {
        // The drawing itself stays in place under the dots. It gives the view its size, shows until the
        // dots are placed, and is what assistive technology reads.
        drawing(color: isDrawn ? .clear : color)
            .background {
                GeometryReader { proxy in
                    let arrangement = arrangement(proxy.size)
                    Color.clear
                        .onAppear { place(arrangement) }
                        .lumenOnValueChange(of: arrangement, perform: place)
                }
            }
            .overlay {
                LumenDotLayer(driver: driver, input: LumenDotShapeScene.Input(isInteractive: interactive),
                              palette: LumenDotPalette(main: color), bleed: 0.3,
                              pointer: interactive ? pointer : nil)
            }
    }

    @ViewBuilder private func drawing(color: Color) -> some View {
        switch source {
        case let .text(text):
            label(text).foregroundStyle(color)
        case let .shape(shape, name):
            shape.fill(color)
                .accessibilityElement(children: .ignore)
                .accessibilityLabel(Text(verbatim: name ?? ""))
                .accessibilityAddTraits(.isImage)
                .accessibilityHidden(name == nil)
        }
    }

    private func label(_ text: String) -> some View {
        Text(verbatim: text).font(resolvedFont).lineLimit(1).minimumScaleFactor(0.1)
    }

    private var color: Color { tone.palette(theme).main ?? theme.colors.brand }

    private var resolvedFont: Font { font ?? theme.font(size: pointSize, weight: .bold, relativeTo: .largeTitle) }

    private var pointer: LumenDotPointer {
        LumenDotPointer { [driver] in
            driver.scene.pointer = $0
            driver.wake()
        }
    }

    private func arrangement(_ size: CGSize) -> Arrangement {
        let drawing: LumenDotShapeScene.Drawing = switch source {
        case let .text(text): .text(text)
        case let .shape(shape, _): .path(shape.path(in: CGRect(x: 0, y: 0, width: 100, height: 100)))
        }
        return Arrangement(drawing: drawing, size: size, count: count, font: resolvedFont,
                           bold: legibilityWeight == .bold)
    }

    private func place(_ arrangement: Arrangement) {
        let size = arrangement.size
        let mask: LumenDotMask?
        // A line of text is about 1.2 times as tall as its font size.
        let fontSize: Double
        switch source {
        case let .text(text):
            mask = LumenDotMask(drawing: label(text).foregroundStyle(.black).environment(\.self, environment), size: size)
            fontSize = size.height / 1.2
        case let .shape(shape, _):
            mask = LumenDotMask(path: shape.path(in: CGRect(origin: .zero, size: size)), size: size)
            fontSize = size.height
        }
        guard let mask else { return }
        let placed = LumenDotShapeModel.layout(width: size.width, height: size.height, count: arrangement.count,
                                               gap: LumenDotShapeModel.gap(fontSize: fontSize), mask: mask.contains)
        driver.scene.show(arrangement.drawing, points: placed.points, gap: placed.gap, size: size)
        isDrawn = !placed.points.isEmpty
        driver.wake()
    }
}
