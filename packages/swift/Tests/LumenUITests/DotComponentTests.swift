#if os(macOS)
import AppKit
#endif
import SwiftUI
import Testing
@testable import LumenUI

private let size = CGSize(width: 340, height: 200)

private func moving(_ elapsed: Double, at time: Double = 10) -> LumenDotFrame {
    LumenDotFrame(elapsed: elapsed, isStill: false, time: time)
}

@Test func dotsHoldStillForReduceMotionAndAlwaysOnDisplays() {
    #expect(!LumenDotMotion.holdsStill(reduceMotion: false, isLuminanceReduced: false))
    #expect(LumenDotMotion.holdsStill(reduceMotion: true, isLuminanceReduced: false))
    #expect(LumenDotMotion.holdsStill(reduceMotion: false, isLuminanceReduced: true))
}

@MainActor
@Test func aStillFrameStopsTheLoopAndLandsOnItsTarget() async throws {
    let field = LumenDotDriver(LumenDotFieldScene())
    field.scene.press(CGPoint(x: 40, y: 40))
    field.wake()
    #expect(field.status.pace == .move)
    let first = field.paint(.init(spacing: 16), size: size, frame: field.frame(at: 100, isStill: true))
    let second = field.paint(.init(spacing: 16), size: size, frame: field.frame(at: 200, isStill: true))
    #expect(first.count > 0)
    #expect(first.count == second.count)
    #expect(field.scene.ripples.isEmpty)
    try await Task.sleep(for: .milliseconds(20))
    #expect(field.status.pace == .rest)

    let surface = LumenDotDriver(LumenDotSurfaceScene(status: .pending))
    _ = surface.paint(.init(status: .ready, radius: 16), size: size, frame: .still)
    #expect(surface.scene.scatter == 0)
    #expect(surface.scene.isSettled)

    let status = LumenDotStatusScene()
    var batch = LumenDotBatch()
    _ = status.draw(.init(status: .pending, pattern: .ripple, isSmall: false), size: size, frame: .still, into: &batch)
    _ = status.draw(.init(status: .success, pattern: .ripple, isSmall: false), size: size, frame: .still, into: &batch)
    // The check has 18 of the 81 dots.
    #expect(status.looks.filter { $0.diameter == LumenDotStatusModel.markDiameter }.count == 18)
}

@MainActor
@Test func aFrameTakesAHandfulOfFills() {
    let driver = LumenDotDriver(LumenDotFieldScene())
    let batch = driver.paint(.init(spacing: 12), size: CGSize(width: 1440, height: 900), frame: moving(0.016))
    #expect(batch.count > 3000)
    #expect(batch.count <= LumenDotFieldModel.maxDots + 200)
    #expect(batch.fillCount <= 40)
}

@MainActor
@Test func aLoopMeasuresFramesFromThePreviousOneAndNeverJumps() {
    let driver = LumenDotDriver(LumenDotFieldScene())
    #expect(driver.frame(at: 100, isStill: false).elapsed == 0)
    #expect(abs(driver.frame(at: 100.016, isStill: false).elapsed - 0.016) < 0.0001)
    #expect(driver.frame(at: 400, isStill: false).elapsed == 0.05)
    #expect(driver.frame(at: 401, isStill: true) == .still)
    #expect(driver.frame(at: 402, isStill: false).elapsed == 0)
}

@MainActor
@Test func aFieldStaysClearOfItsContentAndReactsToAPointer() {
    let scene = LumenDotFieldScene()
    let quiet = LumenDotRect(left: 120, top: 80, right: 220, bottom: 120)
    let input = LumenDotFieldScene.Input(spacing: 16, quiet: quiet)
    var batch = LumenDotBatch()
    #expect(scene.draw(input, size: size, frame: moving(0.016), into: &batch) == .drift)
    #expect(scene.dots.allSatisfy { quiet.distance(x: $0.x, y: $0.y) > 10 })

    scene.pointer = CGPoint(x: 30, y: 30)
    for _ in 0..<30 { #expect(scene.draw(input, size: size, frame: moving(0.05), into: &batch) == .move) }
    #expect(scene.dots.contains { hypot($0.pushX, $0.pushY) > 4 })

    var inert = input
    inert.isInteractive = false
    for _ in 0..<40 { _ = scene.draw(inert, size: size, frame: moving(0.05), into: &batch) }
    #expect(scene.dots.allSatisfy { abs($0.pushX) + abs($0.pushY) < 0.2 })

    for _ in 0..<9 { scene.press(.zero) }
    #expect(scene.ripples.count == LumenDotFieldModel.rippleLimit)
    for _ in 0..<50 { _ = scene.draw(input, size: size, frame: moving(0.05), into: &batch) }
    #expect(scene.ripples.isEmpty)
}

@MainActor
@Test func aSurfaceShowsItsContentOnceTheDotsAreNearlySettled() {
    let scene = LumenDotSurfaceScene(status: .pending)
    var batch = LumenDotBatch()
    #expect(!scene.isSettled)
    #expect(scene.draw(.init(status: .pending, radius: 16), size: size, frame: moving(0.016), into: &batch) == .drift)
    for _ in 0..<200 {
        let pace = scene.draw(.init(status: .ready, radius: 16), size: size, frame: moving(0.016), into: &batch)
        #expect(scene.isSettled == (scene.scatter < LumenDotSurfaceModel.settledScatter))
        #expect((pace == .rest) == (scene.scatter == 0))
        if pace == .rest { break }
    }
    for _ in 0..<250 { _ = scene.draw(.init(status: .ready, radius: 16), size: size, frame: moving(0.016), into: &batch) }
    #expect(scene.scatter == 0)

    // An error keeps a loose edge and never shows the content.
    var pace = LumenDotPace.move
    for _ in 0..<400 { pace = scene.draw(.init(status: .error, radius: 16), size: size, frame: moving(0.016), into: &batch) }
    #expect(pace == .rest)
    #expect(scene.failure == 1)
    #expect(scene.scatter == LumenDotSurfaceModel.scatter(.error))
    #expect(!scene.isSettled)
}

@MainActor
@Test func aSurfaceThatFinishesOffScreenShowsItsContentAtOnce() {
    let scene = LumenDotSurfaceScene(status: .pending)
    scene.leave(.init(status: .error, radius: 0))
    #expect(!scene.isSettled)
    scene.leave(.init(status: .ready, radius: 0))
    #expect(scene.isSettled)
    #expect(scene.scatter == 0)
    #expect(LumenDotSurfaceScene(status: .ready).isSettled)
}

@MainActor
@Test func aStatusSettlesStepByStepWithASlightOvershoot() {
    let scene = LumenDotStatusScene()
    let input = { LumenDotStatusScene.Input(status: $0, pattern: .scan, isSmall: false) }
    var batch = LumenDotBatch()
    // The first result shows at once.
    #expect(scene.draw(input(.success), size: size, frame: moving(0, at: 1), into: &batch) == .rest)
    _ = scene.draw(input(.pending), size: size, frame: moving(0.016, at: 2), into: &batch)
    #expect(scene.draw(input(.pending), size: size, frame: moving(0.016, at: 5), into: &batch) == .drift)

    var largest = 0.0
    var time = 5.0
    var pace = LumenDotPace.move
    while pace == .move, time < 7 {
        time += 0.016
        pace = scene.draw(input(.error), size: size, frame: moving(0.016, at: time), into: &batch)
        largest = max(largest, scene.looks.map(\.diameter).max() ?? 0)
    }
    #expect(pace == .rest)
    #expect(time < 6)
    #expect(largest > LumenDotStatusModel.markDiameter)
    #expect(largest < 1.05)
    let marks = scene.looks.filter { $0.opacity == 1 }
    #expect(marks.count == 13)
    #expect(marks.allSatisfy { abs($0.diameter - LumenDotStatusModel.markDiameter) < 0.001 })
}

private func row(_ offset: Double) -> [LumenDotPoint] {
    (0..<100).map { LumenDotPoint(x: Double($0) + offset, y: 20) }
}

@MainActor
@Test func aSecondLayoutKeepsAShapeInFlight() {
    let scene = LumenDotShapeScene()
    var batch = LumenDotBatch()
    // Fonts and stacks often settle a moment later, so a shape is laid out twice before its first frame.
    scene.show(.text("1"), points: row(0), gap: 6, size: size)
    let starts = scene.dots.map(\.x)
    scene.show(.text("1"), points: row(10), gap: 6, size: size)
    #expect(scene.dots.map(\.fromX) == starts)
    #expect(scene.draw(.init(), size: size, frame: moving(0.016), into: &batch) == .move)
    #expect(scene.dots.filter { abs($0.x - $0.homeX) + abs($0.y - $0.homeY) > 1 }.count > 90)

    // A resize in the middle sends the dots on from where they are.
    for _ in 0..<12 { _ = scene.draw(.init(), size: size, frame: moving(0.05), into: &batch) }
    let middle = scene.dots.map(\.x)
    scene.show(.text("1"), points: row(20), gap: 6, size: size)
    #expect(scene.age == 0)
    #expect(scene.dots.map(\.fromX) == middle)
    for _ in 0..<40 { _ = scene.draw(.init(), size: size, frame: moving(0.05), into: &batch) }
    #expect(zip(scene.dots, row(20)).allSatisfy { abs($0.x - $1.x) < 0.01 && abs($0.y - $1.y) < 0.01 })
}

@MainActor
@Test func aResizeAfterLandingPlacesTheDotsAtOnceAndANewValueMovesThem() {
    let scene = LumenDotShapeScene()
    var batch = LumenDotBatch()
    scene.show(.text("1"), points: row(0), gap: 6, size: size)
    var pace = LumenDotPace.move
    for _ in 0..<40 { pace = scene.draw(.init(), size: size, frame: moving(0.05), into: &batch) }
    #expect(pace == .rest)

    scene.show(.text("1"), points: row(30), gap: 6, size: size)
    #expect(scene.draw(.init(), size: size, frame: moving(0.016), into: &batch) == .rest)
    #expect(zip(scene.dots, row(30)).allSatisfy { abs($0.x - $1.x) < 0.01 && abs($0.y - $1.y) < 0.01 })

    // A new value starts from where the dots are.
    let landed = scene.dots.map(\.x)
    scene.show(.text("2"), points: row(80), gap: 6, size: size)
    #expect(scene.age == 0)
    #expect(scene.dots.map(\.fromX) == landed)
    #expect(scene.draw(.init(), size: size, frame: moving(0.05), into: &batch) == .move)
}

@MainActor
@Test func newDotsFadeInAndNeverFadeBack() {
    let scene = LumenDotShapeScene()
    var batch = LumenDotBatch()
    // A drawing that arrives late still fades in.
    for _ in 0..<60 { _ = scene.draw(.init(), size: size, frame: moving(0.05), into: &batch) }
    scene.show(.text("1"), points: row(0), gap: 6, size: size)
    #expect(scene.dots.allSatisfy { $0.opacity == 0 })
    _ = scene.draw(.init(), size: size, frame: moving(0), into: &batch)
    #expect(batch.count == 0)

    for _ in 0..<8 { _ = scene.draw(.init(), size: size, frame: moving(0.05), into: &batch) }
    let middle = scene.dots.map(\.opacity)
    #expect(middle.contains { $0 > 0 && $0 < 1 })

    // A second layout in flight starts the wait again, and no dot blinks out meanwhile.
    scene.show(.text("1"), points: row(20), gap: 6, size: size)
    #expect(scene.dots.map(\.opacity) == middle)
    var last = middle
    for _ in 0..<40 {
        _ = scene.draw(.init(), size: size, frame: moving(0.05), into: &batch)
        let next = scene.dots.map(\.opacity)
        #expect(zip(last, next).allSatisfy { $0 <= $1 })
        last = next
    }
    #expect(last.allSatisfy { $0 == 1 })

    // The next value reuses dots that are already there.
    scene.show(.text("2"), points: row(80), gap: 6, size: size)
    #expect(scene.dots.allSatisfy { $0.opacity == 1 })

    let still = LumenDotShapeScene()
    still.show(.text("1"), points: row(0), gap: 6, size: size)
    _ = still.draw(.init(), size: size, frame: .still, into: &batch)
    #expect(still.dots.allSatisfy { $0.opacity == 1 })
}

@Test func dotCountsAreBounded() {
    #expect(LumenDotShapeModel.normalized(count: nil) == nil)
    #expect(LumenDotShapeModel.normalized(count: 0) == nil)
    #expect(LumenDotShapeModel.normalized(count: -4) == nil)
    #expect(LumenDotShapeModel.normalized(count: 3) == 40)
    #expect(LumenDotShapeModel.normalized(count: 312) == 312)
    #expect(LumenDotShapeModel.normalized(count: .max) == 5000)
}

@MainActor
@Test func aDotMaskReadsPathsAndTextTheRightWayUp() throws {
    let area = CGSize(width: 40, height: 60)
    let top = try #require(LumenDotMask(path: Path(CGRect(x: 0, y: 0, width: 20, height: 30)), size: area))
    #expect(top.contains(5, 5))
    #expect(!top.contains(30, 5))
    #expect(!top.contains(5, 50))
    #expect(!top.contains(-1, 5))
    #expect(!top.contains(5, 600))

    let view = Color.black.frame(width: 20, height: 30).frame(width: 40, height: 60, alignment: .topLeading)
    let drawn = try #require(LumenDotMask(drawing: view, size: area))
    #expect(drawn.contains(5, 5))
    #expect(!drawn.contains(30, 5))
    #expect(!drawn.contains(5, 50))

    // An L has its foot at the bottom right.
    let letter = try #require(LumenDotMask(drawing: Text(verbatim: "L").font(.system(size: 60, weight: .black)), size: area))
    let counts = { (rows: Range<Int>) in
        rows.reduce(0) { total, y in total + (20..<40).filter { letter.contains(Double($0), Double(y)) }.count }
    }
    #expect(counts(30..<60) > counts(0..<30))

    #expect(LumenDotMask(path: Path(), size: .zero) == nil)
    #expect(LumenDotMask(path: Path(), size: CGSize(width: CGFloat.infinity, height: 10)) == nil)
}

#if os(macOS)
@MainActor
private func measuredSize(_ content: some View, width: CGFloat? = nil, height: CGFloat? = nil) -> CGSize {
    NSHostingView(rootView: content.frame(width: width, height: height).fixedSize()).fittingSize
}

@MainActor private final class ContentObservation {
    var isEnabled: Bool?
    var size: CGSize?
}

private struct ContentProbe: View {
    @Environment(\.isEnabled) private var isEnabled
    let observation: ContentObservation

    var body: some View {
        GeometryReader { proxy in
            // The system red is lighter than pure red (green near 0.42 on macOS), so use fixed sRGB red.
            Color(.sRGB, red: 1, green: 0, blue: 0)
                .onAppear {
                    observation.isEnabled = isEnabled
                    observation.size = proxy.size
                }
                .lumenOnValueChange(of: isEnabled) { observation.isEnabled = $0 }
        }
    }
}

@MainActor private final class SurfaceControl: ObservableObject {
    @Published var status = LumenDotSurfaceStatus.pending
}

private struct SurfaceFixture: View {
    @ObservedObject var control: SurfaceControl
    let observation: ContentObservation

    var body: some View {
        LumenDotSurface(status: control.status, label: "Adding card") {
            ContentProbe(observation: observation).frame(width: 120, height: 60)
        }
    }
}

/// Whether the middle of a hosted view shows the red content.
@MainActor
private func showsRed(_ host: NSView) throws -> Bool {
    let bitmap = try #require(host.bitmapImageRepForCachingDisplay(in: host.bounds))
    host.cacheDisplay(in: host.bounds, to: bitmap)
    let color = try #require(bitmap.colorAt(x: bitmap.pixelsWide / 2, y: bitmap.pixelsHigh / 2)?.usingColorSpace(.sRGB))
    return color.redComponent > 0.8 && color.greenComponent < 0.4 && color.alphaComponent > 0.9
}

@MainActor
@Test func pendingAndFailedContentKeepsItsSizeButStaysInvisibleAndDisabled() async throws {
    _ = NSApplication.shared
    let control = SurfaceControl()
    let observation = ContentObservation()
    let window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 200, height: 120), styleMask: [.borderless],
                          backing: .buffered, defer: false)
    window.isReleasedWhenClosed = false
    let host = NSHostingView(rootView: SurfaceFixture(control: control, observation: observation))
    window.contentView = host
    window.orderBack(nil)
    defer { window.close() }

    func wait(until condition: () throws -> Bool) async throws {
        for _ in 0..<200 where try !condition() {
            try await Task.sleep(for: .milliseconds(25))
            host.layoutSubtreeIfNeeded()
        }
    }

    try await wait { observation.isEnabled != nil }
    #expect(observation.isEnabled == false)
    #expect(observation.size == CGSize(width: 120, height: 60))
    #expect(try !showsRed(host))

    control.status = .error
    try await Task.sleep(for: .milliseconds(100))
    #expect(observation.isEnabled == false)
    #expect(try !showsRed(host))

    control.status = .ready
    try await wait { try observation.isEnabled == true && showsRed(host) }
    #expect(observation.isEnabled == true)
    #expect(try showsRed(host))

    control.status = .pending
    try await wait { observation.isEnabled == false }
    #expect(observation.isEnabled == false)
}

@MainActor
@Test func dotComponentsMeasureLikeTheirContent() {
    let card = Color.red.frame(width: 120, height: 60)
    for status in [LumenDotSurfaceStatus.pending, .ready, .error] {
        #expect(measuredSize(LumenDotSurface(status: status) { card }) == CGSize(width: 120, height: 60))
    }
    for (size, side) in [(LumenDotStatusSize.sm, 20.0), (.md, 48), (.lg, 96)] {
        #expect(measuredSize(LumenDotStatus(size: size)) == CGSize(width: side, height: side))
    }

    // A field fills what it is offered and has a height of its own in a scroll view.
    #expect(measuredSize(LumenDotField { card }, width: 300, height: 400) == CGSize(width: 300, height: 400))
    #expect(measuredSize(LumenDotField { card }, width: 300).height == LumenDotFieldLayout.openHeight)
    #expect(measuredSize(LumenDotField { Color.red.frame(height: 260) }, width: 300).height == 260)

    // Dynamic Type grows text unless the offered width is too small for it.
    let font = Font.system(size: 40, weight: .bold)
    let text = measuredSize(LumenDotShape(text: "320").font(font))
    #expect(text == measuredSize(Text(verbatim: "320").font(font)))
    #expect(measuredSize(LumenDotShape(text: "320").font(font), width: text.width / 2).height <= text.height)
}
#endif
