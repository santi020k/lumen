import SwiftUI
#if canImport(UIKit) && !os(watchOS)
import UIKit
#elseif canImport(AppKit)
import AppKit
#endif

// The canvas layer behind the dot components. A scene places dots; this file owns what they share:
// one canvas over or behind its host, the frame loop, and the rules for when nothing should move. The
// loop is a timeline around the canvas alone, so no frame evaluates the content around it. It stops
// when a scene rests, off screen, in the background and with Reduce Motion.

/// How often a scene needs a new frame.
enum LumenDotPace: Equatable {
    /// Nothing moves, so the loop stops.
    case rest
    /// Slow movement at about 30 frames a second.
    case drift
    /// Full rate.
    case move
}

/// The colors a scene draws with, by role.
enum LumenDotInk: Int, CaseIterable {
    case main
    case second
    case spark
    case danger
}

struct LumenDotPalette: Equatable {
    /// Nil draws with the foreground style around the component.
    let main: Color?
    var second: Color?
    var spark: Color?
    var danger: Color?

    func shading(_ ink: LumenDotInk) -> GraphicsContext.Shading {
        let color = switch ink {
        case .main: main
        case .second: second ?? main
        case .spark: spark ?? main
        case .danger: danger ?? main
        }
        return color.map { .color($0) } ?? .foreground
    }
}

/// Collects dots by color and opacity, so thousands of them take a handful of fills.
struct LumenDotBatch {
    static let alphaSteps = 20

    /// Opacity of the whole batch.
    var opacity = 1.0
    private(set) var count = 0
    private var paths = [Path](repeating: Path(), count: LumenDotInk.allCases.count * (alphaSteps + 1))

    var fillCount: Int { paths.filter { !$0.isEmpty }.count }

    mutating func add(_ ink: LumenDotInk, alpha: Double, x: Double, y: Double, radius: Double,
                      flatness: Double = 1, angle: Double = 0) {
        let step = Int((lumenClampDot(alpha) * Double(Self.alphaSteps)).rounded())
        guard radius >= 0.15, step > 0 else { return }
        let slot = ink.rawValue * (Self.alphaSteps + 1) + step
        let height = radius * flatness
        count += 1
        if flatness == 1 {
            paths[slot].addEllipse(in: CGRect(x: x - radius, y: y - radius, width: radius * 2, height: radius * 2))
        } else {
            let turn = CGAffineTransform(translationX: x, y: y).rotated(by: angle)
            paths[slot].addEllipse(in: CGRect(x: -radius, y: -height, width: radius * 2, height: height * 2),
                                   transform: turn)
        }
    }

    func paint(_ palette: LumenDotPalette, in context: inout GraphicsContext) {
        for ink in LumenDotInk.allCases {
            let shading = palette.shading(ink)
            for step in 1...Self.alphaSteps {
                let path = paths[ink.rawValue * (Self.alphaSteps + 1) + step]
                guard !path.isEmpty else { continue }
                context.opacity = Double(step) / Double(Self.alphaSteps) * opacity
                context.fill(path, with: shading)
            }
        }
    }
}

/// Places the dots of one component. It keeps the state that changes between frames.
@MainActor
protocol LumenDotScene: AnyObject {
    associatedtype Input: Equatable

    /// Whether the dots reached the finished state of their input.
    var isSettled: Bool { get }

    /// Adds the dots of a frame for a host of `size`, and says how soon the next one is due.
    func draw(_ input: Input, size: CGSize, frame: LumenDotFrame, into batch: inout LumenDotBatch) -> LumenDotPace

    /// Runs when the input changes off screen, where nobody sees it animate.
    func leave(_ input: Input)
}

extension LumenDotScene {
    var isSettled: Bool { false }

    func leave(_ input: Input) {}
}

/// Runs a scene. The view observes it, and it only publishes when the loop has to start, slow down
/// or stop, never for each frame.
@MainActor
final class LumenDotDriver<Scene: LumenDotScene>: ObservableObject {
    struct Status: Equatable {
        var pace = LumenDotPace.rest
        var isSettled = false
        /// Repaints a loop that is stopped.
        var revision = 0
    }

    let scene: Scene
    @Published private(set) var status: Status
    private var next: Status
    private var isPublishing = false
    private var last: Double?

    init(_ scene: Scene) {
        self.scene = scene
        let status = Status(isSettled: scene.isSettled)
        self.status = status
        next = status
    }

    /// Draws again after something other than the scene's input changed.
    func wake() {
        next.pace = .move
        if status.pace == .rest { next.revision += 1 }
        if status != next { status = next }
    }

    /// The frame for a clock reading, measured from the previous one.
    func frame(at clock: Double, isStill: Bool) -> LumenDotFrame {
        guard !isStill else {
            last = nil
            return .still
        }
        defer { last = clock }
        return LumenDotFrame(elapsed: last.map { lumenClampDot(clock - $0, 0, 0.05) } ?? 0, isStill: false, time: clock)
    }

    func paint(_ input: Scene.Input, size: CGSize, frame: LumenDotFrame) -> LumenDotBatch {
        var batch = LumenDotBatch()
        guard size.width > 0, size.height > 0, size.width.isFinite, size.height.isFinite else { return batch }
        let pace = scene.draw(input, size: size, frame: frame, into: &batch)
        next.pace = frame.isStill ? .rest : pace
        // A loop that rested has no previous frame to measure from.
        if next.pace == .rest { last = nil }
        publish()
        return batch
    }

    func leave(_ input: Scene.Input) {
        scene.leave(input)
        publish()
    }

    /// Painting happens inside a view update, where publishing is not allowed, so it waits its turn.
    private func publish() {
        next.isSettled = scene.isSettled
        guard next != status, !isPublishing else { return }
        isPublishing = true
        Task { @MainActor [weak self] in
            guard let self else { return }
            isPublishing = false
            if status != next { status = next }
        }
    }
}

enum LumenDotMotion {
    /// Whether to draw one settled frame for each change instead of moving. Always On displays hold
    /// still too.
    static func holdsStill(reduceMotion: Bool, isLuminanceReduced: Bool) -> Bool { reduceMotion || isLuminanceReduced }
}

/// Reports where a pointer hovers and where presses land, in the host's coordinates.
struct LumenDotPointer {
    let hover: @MainActor (CGPoint?) -> Void
    var press: (@MainActor (CGPoint) -> Void)?
}

/// Draws a scene over the frame it is given, and `bleed` past it for loose dots. It's decoration, so
/// it never takes touches or focus and assistive technology skips it.
struct LumenDotLayer<Scene: LumenDotScene>: View {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.isLuminanceReduced) private var isLuminanceReduced
    @Environment(\.scenePhase) private var scenePhase
    @State private var isPresented = false
    @State private var isSuspended = false
    @State private var isWindowHidden = false

    @ObservedObject var driver: LumenDotDriver<Scene>
    let input: Scene.Input
    let palette: LumenDotPalette
    /// Room around the host, as a share of its larger side.
    var bleed = 0.0
    var pointer: LumenDotPointer?

    var body: some View {
        GeometryReader { proxy in
            let reach = (max(proxy.size.width, proxy.size.height) * bleed).rounded()
            LumenDotCanvas(driver: driver, status: driver.status, input: input, palette: palette, reach: reach,
                           isRunning: isPresented && !isSuspended && !isWindowHidden && isInView(proxy),
                           isStill: isStill)
                .frame(width: proxy.size.width + reach * 2, height: proxy.size.height + reach * 2)
                .offset(x: -reach, y: -reach)
        }
        .background { probe }
        .allowsHitTesting(false)
        .accessibilityHidden(true)
        .onAppear { isPresented = true }
        .onDisappear { isPresented = false }
        // The phase starts as `.background` outside a SwiftUI scene, so only a change to it counts.
        .lumenOnValueChange(of: scenePhase) { isSuspended = $0 == .background }
    }

    private var isStill: Bool {
        LumenDotMotion.holdsStill(reduceMotion: reduceMotion, isLuminanceReduced: isLuminanceReduced)
    }

    /// Whether the host is within 64 points of what its scroll views show.
    private func isInView(_ proxy: GeometryProxy) -> Bool {
        let host = CGRect(origin: .zero, size: proxy.size).insetBy(dx: -64, dy: -64)
        #if os(visionOS)
        return [Axis.horizontal, .vertical].allSatisfy { proxy.bounds(of: .scrollView(axis: $0))?.intersects(host) ?? true }
        #else
        if #available(iOS 17, macOS 14, tvOS 17, watchOS 10, *) {
            return [Axis.horizontal, .vertical].allSatisfy {
                proxy.bounds(of: .scrollView(axis: $0))?.intersects(host) ?? true
            }
        }
        // Earlier systems can't name the scroll view, but a window never reaches past these edges.
        let frame = proxy.frame(in: .global)
        return frame.maxX > -64 && frame.maxY > -64 && frame.minX < 8192 && frame.minY < 8192
        #endif
    }

    @ViewBuilder private var probe: some View {
        #if os(iOS) || os(macOS) || os(visionOS)
        // Dots that hold still ignore the pointer, and a stopped loop without one has nothing to watch for.
        let pointer = isStill ? nil : pointer
        if pointer != nil || isWindowHidden || driver.status.pace != .rest {
            LumenDotProbe(pointer: pointer) { isWindowHidden = $0 }
                // Image renderers draw a warning in place of platform views.
                .opacity(0)
        }
        #endif
    }
}

/// The loop itself.
private struct LumenDotCanvas<Scene: LumenDotScene>: View {
    private struct Change: Equatable {
        let input: Scene.Input
        let isRunning: Bool
    }

    let driver: LumenDotDriver<Scene>
    let status: LumenDotDriver<Scene>.Status
    let input: Scene.Input
    let palette: LumenDotPalette
    let reach: CGFloat
    let isRunning: Bool
    let isStill: Bool

    var body: some View {
        TimelineView(.animation(minimumInterval: status.pace == .drift ? 1.0 / 30 : nil,
                                paused: status.pace == .rest || !isRunning || isStill)) { timeline in
            Canvas { context, size in
                let host = CGSize(width: size.width - reach * 2, height: size.height - reach * 2)
                let frame = driver.frame(at: timeline.date.timeIntervalSinceReferenceDate, isStill: isStill)
                let batch = driver.paint(input, size: host, frame: frame)
                context.translateBy(x: reach, y: reach)
                batch.paint(palette, in: &context)
            }
        }
        .onAppear { if !isRunning { driver.leave(input) } }
        .lumenOnValueChange(of: Change(input: input, isRunning: isRunning)) {
            if !$0.isRunning { driver.leave($0.input) }
        }
    }
}

#if os(iOS) || os(macOS) || os(visionOS)
/// An invisible platform view that watches a pointer without taking part in gestures, so content and
/// the scroll views and buttons around it keep every touch. It also reports when its window is hidden.
#if os(macOS)
private struct LumenDotProbe: NSViewRepresentable {
    let pointer: LumenDotPointer?
    let onHide: (Bool) -> Void

    func makeNSView(context: Context) -> LumenDotProbeView { LumenDotProbeView() }

    func updateNSView(_ view: LumenDotProbeView, context: Context) {
        view.onHide = onHide
        view.pointer = pointer
    }

    static func dismantleNSView(_ view: LumenDotProbeView, coordinator: ()) { view.stop() }
}

private final class LumenDotProbeView: NSView {
    var onHide: ((Bool) -> Void)?
    var pointer: LumenDotPointer? { didSet { watchPresses() } }
    private var isWindowHidden = false
    private var monitor: Any?
    private weak var observedWindow: NSWindow?

    override init(frame: NSRect) {
        super.init(frame: frame)
        // The area follows the visible part of the view by itself.
        addTrackingArea(NSTrackingArea(rect: .zero, options: [.activeInKeyWindow, .inVisibleRect, .mouseEnteredAndExited,
                                                             .mouseMoved], owner: self))
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { nil }

    override var isFlipped: Bool { true }

    override func hitTest(_ point: NSPoint) -> NSView? { nil }

    override func viewDidMoveToWindow() {
        super.viewDidMoveToWindow()
        let center = NotificationCenter.default
        let name = NSWindow.didChangeOcclusionStateNotification
        if let observedWindow { center.removeObserver(self, name: name, object: observedWindow) }
        observedWindow = window
        if let window { center.addObserver(self, selector: #selector(occlusionChanged), name: name, object: window) }
        watchPresses()
        occlusionChanged()
    }

    @objc private func occlusionChanged() {
        let isHidden = window.map { !$0.occlusionState.contains(.visible) } ?? true
        guard isHidden != isWindowHidden else { return }
        isWindowHidden = isHidden
        // The window can change during a view update, where state must not.
        Task { @MainActor [weak self] in self?.onHide?(isHidden) }
    }

    private func watchPresses() {
        guard pointer?.press != nil, window != nil else { return stop() }
        guard monitor == nil else { return }
        monitor = NSEvent.addLocalMonitorForEvents(matching: .leftMouseDown) { [weak self] event in
            self?.press(event)
            return event
        }
    }

    func stop() {
        if let monitor { NSEvent.removeMonitor(monitor) }
        monitor = nil
    }

    private func press(_ event: NSEvent) {
        guard event.window === window else { return }
        let location = convert(event.locationInWindow, from: nil)
        if bounds.contains(location) { pointer?.press?(location) }
    }

    override func mouseEntered(with event: NSEvent) { hover(event) }

    override func mouseMoved(with event: NSEvent) { hover(event) }

    override func mouseExited(with event: NSEvent) { pointer?.hover(nil) }

    private func hover(_ event: NSEvent) { pointer?.hover(convert(event.locationInWindow, from: nil)) }
}
#else
private struct LumenDotProbe: UIViewRepresentable {
    let pointer: LumenDotPointer?
    let onHide: (Bool) -> Void

    func makeUIView(context: Context) -> LumenDotProbeView { LumenDotProbeView() }

    func updateUIView(_ view: LumenDotProbeView, context: Context) {
        view.onHide = onHide
        view.pointer = pointer
    }

    static func dismantleUIView(_ view: LumenDotProbeView, coordinator: ()) { view.stop() }
}

private final class LumenDotProbeView: UIView, UIGestureRecognizerDelegate {
    var onHide: ((Bool) -> Void)?
    var pointer: LumenDotPointer? { didSet { watchPointer() } }
    private var isWindowHidden = false
    private var recognizers: [UIGestureRecognizer] = []

    override init(frame: CGRect) {
        super.init(frame: frame)
        isUserInteractionEnabled = false
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { nil }

    override func didMoveToWindow() {
        super.didMoveToWindow()
        stop()
        watchPointer()
        let isHidden = window == nil
        guard isHidden != isWindowHidden else { return }
        isWindowHidden = isHidden
        // The window can change during a view update, where state must not.
        Task { @MainActor [weak self] in self?.onHide?(isHidden) }
    }

    /// The recognizers sit on the screen's own view, because this one is behind the content.
    private func watchPointer() {
        guard pointer != nil, window != nil else { return stop() }
        guard recognizers.isEmpty else { return }
        var host: UIView = self
        while let parent = host.superview, !(host.next is UIViewController), !(parent is UIWindow) { host = parent }
        let press = LumenDotPressRecognizer(target: nil, action: nil)
        press.onPress = { [weak self] in self?.press($0) }
        recognizers = [press, UIHoverGestureRecognizer(target: self, action: #selector(hover))]
        for recognizer in recognizers {
            recognizer.cancelsTouchesInView = false
            recognizer.delaysTouchesEnded = false
            recognizer.delegate = self
            host.addGestureRecognizer(recognizer)
        }
    }

    func stop() {
        for recognizer in recognizers { recognizer.view?.removeGestureRecognizer(recognizer) }
        recognizers = []
    }

    private func press(_ touch: UITouch) {
        let location = touch.location(in: self)
        if bounds.contains(location) { pointer?.press?(location) }
    }

    @objc private func hover(_ recognizer: UIHoverGestureRecognizer) {
        let location = recognizer.location(in: self)
        let isInside = [.began, .changed].contains(recognizer.state) && bounds.contains(location)
        pointer?.hover(isInside ? location : nil)
    }

    func gestureRecognizer(_ recognizer: UIGestureRecognizer,
                           shouldRecognizeSimultaneouslyWith other: UIGestureRecognizer) -> Bool { true }
}

/// Watches for a tap and always fails, so no other gesture ever waits for it or loses to it.
private final class LumenDotPressRecognizer: UIGestureRecognizer {
    var onPress: ((UITouch) -> Void)?
    private var start: CGPoint?

    override func touchesBegan(_ touches: Set<UITouch>, with event: UIEvent) {
        guard start == nil, touches.count == 1, let touch = touches.first else { return state = .failed }
        start = touch.location(in: nil)
    }

    override func touchesMoved(_ touches: Set<UITouch>, with event: UIEvent) {
        guard let start, let end = touches.first?.location(in: nil) else { return }
        // A finger that travels is scrolling.
        if hypot(end.x - start.x, end.y - start.y) > 10 { state = .failed }
    }

    override func touchesEnded(_ touches: Set<UITouch>, with event: UIEvent) {
        if state == .possible, start != nil, let touch = touches.first { onPress?(touch) }
        state = .failed
    }

    override func touchesCancelled(_ touches: Set<UITouch>, with event: UIEvent) { state = .failed }

    override func reset() {
        super.reset()
        start = nil
    }

    override func canPrevent(_ other: UIGestureRecognizer) -> Bool { false }

    override func canBePrevented(by other: UIGestureRecognizer) -> Bool { false }
}
#endif
#endif
