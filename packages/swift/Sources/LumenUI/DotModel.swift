import Foundation

// The dot components without a view: where every dot sits, how it moves and how big it is at a moment
// in time. This is a port of packages/core/src/dot-model.ts and dot-status-lattice.ts, and DotTests
// compares it with the numbers those files produce, so change a value there first.

private let fullTurn = Double.pi * 2

func lumenClampDot(_ value: Double, _ lower: Double = 0, _ upper: Double = 1) -> Double {
    min(upper, max(lower, value))
}

/// Smooth 0-1 ramp between two edges.
func lumenRampDot(from: Double, to: Double, _ value: Double) -> Double {
    let position = lumenClampDot((value - from) / (to - from))
    return position * position * (3 - 2 * position)
}

/// Slow start, slow end.
func lumenEaseDot(_ value: Double) -> Double {
    let rest = 2 - 2 * value
    return value < 0.5 ? 4 * value * value * value : 1 - rest * rest * rest / 2
}

/// 1 at zero, falling to nothing on both sides.
func lumenPeakDot(_ value: Double) -> Double { exp(-(value * value)) }

/// The time a frame is drawn at, in seconds.
struct LumenDotFrame: Equatable {
    /// Every still frame shows the same moment, so repainting one never makes it jump.
    static let stillTime = 6.0

    /// Seconds since the previous frame, capped so a paused app doesn't jump. 0 when still.
    let elapsed: Double
    /// Draw the finished state for the current input instead of animating toward it.
    let isStill: Bool
    let time: Double

    static let still = LumenDotFrame(elapsed: 0, isStill: true, time: stillTime)

    /// The share of a distance covered in this frame at `rate`.
    func progress(rate: Double) -> Double { isStill ? 1 : 1 - exp(-elapsed * rate) }

    /// Moves a value toward its target; a still frame lands on it at once.
    func follow(_ value: Double, _ target: Double, rate: Double) -> Double {
        isStill || abs(target - value) < 0.001 ? target : value + (target - value) * progress(rate: rate)
    }
}

/// A repeatable random sequence, so a component looks the same after every resize.
struct LumenDotRandom {
    private var state: UInt32

    init(seed: UInt32) { state = seed }

    mutating func next() -> Double {
        state &+= 0x6d2b_79f5
        var mixed = (state ^ (state >> 15)) &* (1 | state)
        mixed ^= mixed &+ (mixed ^ (mixed >> 7)) &* (61 | mixed)
        return Double(mixed ^ (mixed >> 14)) / 4_294_967_296
    }
}

struct LumenDotRect: Equatable {
    let left: Double
    let top: Double
    let right: Double
    let bottom: Double

    /// Distance from a point to this rectangle; 0 inside it.
    func distance(x: Double, y: Double) -> Double {
        hypot(max(left - x, 0, x - right), max(top - y, 0, y - bottom))
    }
}

// MARK: - Field

struct LumenDotFieldDot {
    /// How visible the dot is, from the calm zone and the edges.
    let presence: Double
    let x: Double
    let y: Double
    var pushX = 0.0
    var pushY = 0.0
}

struct LumenDotFieldRipple {
    /// Seconds since the press.
    var age: Double
    let x: Double
    let y: Double
}

enum LumenDotFieldModel {
    /// From this lift on, a dot takes the tone instead of the quiet color.
    static let litLift = 0.3
    /// Points a pointer pushes the dots right under it.
    static let pushDistance = 9.0
    static let pushRate = 9.0
    static let pushReach = 85.0
    /// Ripples that run at once; a new one replaces the oldest.
    static let rippleLimit = 4
    static let rippleSeconds = 2.2
    /// Points a second.
    static let rippleSpeed = 340.0
    static let maxDots = 6000

    /// Places the lattice and fades it out around the quiet areas, so the words stay readable.
    static func layout(width: Double, height: Double, spacing: Double, quiet: [LumenDotRect],
                       limit: Int = maxDots) -> (dots: [LumenDotFieldDot], gap: Double) {
        let gap = max(spacing, sqrt(width * height / Double(limit)))
        let columns = max(0, Int((width / gap).rounded(.up)))
        let rows = max(0, Int((height / gap).rounded(.up)))
        let startX = (width - Double(columns - 1) * gap) / 2
        let startY = (height - Double(rows - 1) * gap) / 2
        var dots: [LumenDotFieldDot] = []
        dots.reserveCapacity(rows * columns)

        for row in 0..<rows {
            for column in 0..<columns {
                let x = startX + Double(column) * gap
                let y = startY + Double(row) * gap
                let edge = lumenClampDot(min(x, width - x, y, height - y) / 48 + 0.3)
                let distance = quiet.map { $0.distance(x: x, y: y) }.min() ?? .infinity
                let presence = edge * lumenRampDot(from: 10, to: 96, distance)
                if presence > 0.04 { dots.append(LumenDotFieldDot(presence: presence, x: x, y: y)) }
            }
        }
        return (dots, gap)
    }

    /// How far the slow wave and the ripples raise a dot; about 0 to 1.7.
    static func lift(x: Double, y: Double, time: Double, ripples: [LumenDotFieldRipple]) -> Double {
        let bend = 1.6 * sin(y * 0.013 - time * 0.4)
        let wave = 0.5 + 0.5 * sin(x * 0.011 + time * 0.55 + bend) * cos(y * 0.012 + time * 0.3)
        var lift = wave * wave * 0.85
        for ripple in ripples {
            let distance = hypot(x - ripple.x, y - ripple.y)
            lift += 0.9 * lumenPeakDot((distance - ripple.age * rippleSpeed) / 30) * (1 - ripple.age / rippleSeconds)
        }
        return lift
    }

    /// How strongly a pointer at this distance raises and pushes a dot.
    static func near(_ distance: Double) -> Double { lumenPeakDot(distance / pushReach) }

    static func alpha(lift: Double) -> Double { lift > 0.62 ? 0.9 : 0.3 + 0.35 * lift }

    static func radius(presence: Double, gap: Double, lift: Double) -> Double {
        presence * gap * (0.07 + 0.27 * min(1.25, lift))
    }
}

// MARK: - Surface

struct LumenDotSurfaceDot {
    /// Distance a stray dot leaves the surface, or 0 for a dot that stays.
    let drift: Double
    /// Below 0.5 the tone, below 0.78 its companion, above that the spark color.
    let hue: Double
    let phase: Double
    let scale: Double
    let speed: Double
    let x: Double
    let y: Double
}

struct LumenDotSurfaceMoment {
    let gap: Double
    let width: Double
    let height: Double
    /// 1 is fully loose, 0 is settled.
    let scatter: Double
    let time: Double
}

struct LumenDotSurfacePlacement {
    let x: Double
    let y: Double
    let radius: Double
    /// Height of the tumbling dot as a share of its width.
    let flatness: Double
    let alpha: Double
    /// How loose this dot is; the right edge of the surface lets go first.
    let loose: Double
}

enum LumenDotSurfaceModel {
    static let failureRate = 5.0
    /// Follow rate of the scatter while pending.
    static let looseRate = 2.6
    /// Follow rate of the scatter toward `ready` and `error`.
    static let settleRate = 2.2
    /// Below this scatter the finished content shows.
    static let settledScatter = 0.2
    static let maxDots = 3600

    /// How scattered the lattice rests in each status; an error keeps a slightly loose edge.
    static func scatter(_ status: LumenDotSurfaceStatus) -> Double {
        switch status {
        case .pending: 1
        case .ready: 0
        case .error: 0.14
        }
    }

    /// A regular lattice over the surface, with seeded variation for size, tumble and stray dust.
    static func layout(width: Double, height: Double, radius: Double,
                       limit: Int = maxDots) -> (dots: [LumenDotSurfaceDot], gap: Double) {
        let gap = max(lumenClampDot(width / 60, 5, 9), sqrt(width * height / Double(limit)))
        let columns = max(1, Int((width / gap).rounded()))
        let rows = max(1, Int((height / gap).rounded()))
        let corner = min(radius, width / 2, height / 2)
        var random = LumenDotRandom(seed: 7)
        var dots: [LumenDotSurfaceDot] = []
        dots.reserveCapacity(rows * columns)

        for row in 0..<rows {
            for column in 0..<columns {
                let x = (Double(column) + 0.5) * width / Double(columns)
                let y = (Double(row) + 0.5) * height / Double(rows)
                // The order of these calls is part of the layout.
                let drift = random.next() < 0.13 ? random.next() : 0
                let hue = random.next()
                let phase = random.next() * fullTurn
                let scale = random.next()
                let speed = 0.6 + random.next() * 0.9
                let dx = max(corner - x, x - (width - corner), 0)
                let dy = max(corner - y, y - (height - corner), 0)
                guard corner == 0 || dx * dx + dy * dy <= corner * corner else { continue }
                dots.append(LumenDotSurfaceDot(drift: drift, hue: hue, phase: phase, scale: scale, speed: speed,
                                               x: x, y: y))
            }
        }
        return (dots, gap)
    }

    /// Places one dot for a moment.
    static func place(_ dot: LumenDotSurfaceDot, at moment: LumenDotSurfaceMoment) -> LumenDotSurfacePlacement {
        let gap = moment.gap, width = moment.width, height = moment.height, time = moment.time
        let loose = lumenClampDot(moment.scatter * 1.7 - (1 - dot.x / width) * 0.7)
        let flow = sin(dot.x * 0.018 + time * 0.8) * cos(dot.y * 0.022 - time * 0.6)
        let turn = time * dot.speed + dot.phase
        var x = dot.x + loose * gap * (cos(turn) * 0.42 * dot.scale + flow * 0.5)
        var y = dot.y + loose * gap * (sin(turn * 0.9) * 0.42 * dot.scale + flow * 0.35)

        if dot.drift > 0 {
            let fromX = dot.x / width - 0.5
            let fromY = dot.y / height - 0.5
            let distance = hypot(fromX, fromY)
            let length = distance == 0 ? 1 : distance
            let reach = max(width, height) * 0.2
            let away = loose * dot.drift * dot.drift * reach * (0.75 + 0.25 * sin(time * 0.7 + dot.phase))
            x += fromX / length * away
            y += fromY / length * away
        }

        let sweep = (time * 0.42).truncatingRemainder(dividingBy: 2.3) - 0.4
        let light = lumenPeakDot(((dot.x + dot.y * 0.45) / width - sweep) * 5) * loose
        let glint = 0.5 + 0.5 * sin(time * 1.8 * dot.speed + dot.phase)
        let twinkle = glint * glint
        return LumenDotSurfacePlacement(
            x: x, y: y,
            radius: gap * (0.4 * (1 - loose) + loose * (0.1 + 0.3 * twinkle * dot.scale + 0.16 * light)),
            flatness: 1 - loose * 0.75 * abs(sin(time * 1.2 * dot.speed + dot.phase)),
            alpha: lumenClampDot(0.35 + 0.35 * twinkle + 0.5 * light - (dot.drift > 0 ? 0.15 : 0), 0.15),
            loose: loose
        )
    }

    /// Sideways offset of the whole surface while it turns into an error; `failure` runs from 0 to 1.
    static func shake(failure: Double, time: Double) -> Double { sin(time * 34) * failure * (1 - failure) * 16 }
}

// MARK: - Shape

struct LumenDotPoint: Equatable {
    let x: Double
    let y: Double
}

struct LumenDotShapeDot {
    let bend: Double
    let delay: Double
    let fromX: Double
    let fromY: Double
    let homeX: Double
    let homeY: Double
    /// Rises from 0 to 1 as a new dot sets off. Dots of an earlier shape keep theirs.
    var opacity: Double
    var x: Double
    var y: Double
    var pushX = 0.0
    var pushY = 0.0

    /// Moves the dot along its curve; `age` is the number of seconds since the shape changed.
    mutating func move(age: Double) {
        let travel = lumenEaseDot(lumenClampDot((age - delay) / LumenDotShapeModel.flightSeconds))
        // A dot never fades back, so a shape that is laid out again in flight doesn't blink.
        opacity = max(opacity, lumenClampDot((age - delay) / LumenDotShapeModel.appearSeconds))
        x = fromX + (homeX - fromX) * travel
        y = fromY + (homeY - fromY) * travel + sin(travel * .pi) * bend
    }
}

enum LumenDotShapeModel {
    /// Seconds a new dot takes to fade in as it sets off.
    static let appearSeconds = 0.35
    /// Seconds one dot travels.
    static let flightSeconds = 0.95
    /// Seconds until the last dot of a change leaves.
    static let longestDelay = 0.8
    static let pushDistance = 40.0
    static let pushRate = 10.0
    static let pushReach = 96.0
    /// Dot radius as a share of the gap.
    static let radius = 0.38
    static let resizeRate = 5.0
    static let maxDots = 5000
    /// Exact dot counts outside these bounds are clamped, so a caller can't request unbounded work.
    static let countBounds = 40...5000

    /// Space between dots for a text size, before a `count` tightens it.
    static func gap(fontSize: Double) -> Double { lumenClampDot(fontSize / 22, 3.2, 14) }

    /// An exact number of dots, or nil to let the size decide.
    static func normalized(count: Int?) -> Int? {
        guard let count, count > 0 else { return nil }
        return min(countBounds.upperBound, max(countBounds.lowerBound, count))
    }

    /// Fills a shape with a hexagonal lattice. With `count` the lattice tightens until the shape holds
    /// exactly that many dots; a shape too small for them gets as many as fit.
    static func layout(width: Double, height: Double, count: Int?, gap startingGap: Double,
                       mask: (Double, Double) -> Bool) -> (points: [LumenDotPoint], gap: Double) {
        guard let count else {
            var gap = startingGap
            var points = lattice(width: width, height: height, gap: gap, limit: maxDots, mask: mask)
            while points.count > maxDots {
                gap *= 1.2
                points = lattice(width: width, height: height, gap: gap, limit: maxDots, mask: mask)
            }
            return (points, gap)
        }

        var low = 1.5
        var high = max(low, sqrt(width * height / Double(count)) * 2)
        var gap = low
        var points: [LumenDotPoint] = []
        for _ in 0..<14 {
            let middle = (low + high) / 2
            let found = lattice(width: width, height: height, gap: middle, limit: maxDots * 4, mask: mask)
            if found.count >= count {
                points = found
                gap = middle
                low = middle
            } else {
                high = middle
            }
        }
        if points.isEmpty { points = lattice(width: width, height: height, gap: gap, limit: maxDots, mask: mask) }

        // Remove the few extra dots evenly instead of from one side.
        let extra = points.count - count
        if extra > 0 {
            let every = Double(points.count) / Double(extra)
            let kept = points.enumerated().filter { index, _ in
                (Double(index + 1) / every).rounded(.down) == (Double(index) / every).rounded(.down)
            }
            points = kept.prefix(count).map(\.element)
        }
        return (points, gap)
    }

    private static func lattice(width: Double, height: Double, gap: Double, limit: Int,
                                mask: (Double, Double) -> Bool) -> [LumenDotPoint] {
        let rowGap = gap * 0.866
        var points: [LumenDotPoint] = []
        var row = 0
        while Double(row) * rowGap < height && points.count <= limit {
            let y = Double(row) * rowGap + gap / 2
            var x = row.isMultiple(of: 2) ? gap / 2 : gap
            while x < width {
                if mask(x, y) { points.append(LumenDotPoint(x: x, y: y)) }
                x += gap
            }
            row += 1
        }
        return points
    }

    /// Points from left to right. Points in one column keep their order.
    static func ordered(_ points: [LumenDotPoint]) -> [LumenDotPoint] {
        points.enumerated()
            .sorted { ($0.element.x, $0.offset) < ($1.element.x, $1.offset) }
            .map(\.element)
    }

    /// Sends the dots of the previous shape, or loose ones the first time, to the points of a new one.
    static func gather(_ points: [LumenDotPoint], from previous: [LumenDotShapeDot], width: Double, height: Double,
                       random: inout LumenDotRandom) -> [LumenDotShapeDot] {
        var dots: [LumenDotShapeDot] = []
        dots.reserveCapacity(points.count)
        for (index, point) in ordered(points).enumerated() {
            let origin = previous.isEmpty ? nil : previous[index * previous.count / points.count]
            // The order of these calls is part of the flight.
            let bend = (random.next() - 0.5) * height * 0.7
            let delay = random.next() * 0.45 + Double(index) / Double(points.count) * 0.35
            let fromX = origin?.x ?? width * random.next()
            let fromY = origin?.y ?? height * (random.next() * 1.6 - 0.3)
            // A dot waits where it starts, so a second layout before the first frame still finds it loose.
            dots.append(LumenDotShapeDot(bend: bend, delay: delay, fromX: fromX, fromY: fromY,
                                         homeX: point.x, homeY: point.y, opacity: origin?.opacity ?? 0,
                                         x: fromX, y: fromY))
        }
        return dots
    }

    /// Points a pointer at this distance pushes a dot away.
    static func push(_ distance: Double) -> Double {
        guard distance < pushReach else { return 0 }
        let near = 1 - distance / pushReach
        return near * near * pushDistance
    }
}

// MARK: - Status

struct LumenDotStatusDot: Equatable {
    let column: Int
    let row: Int
    /// Position in the loading loop; -1 rests.
    let step: Int
    /// Whether this dot draws the check.
    let success: Bool
    /// Whether this dot draws the cross.
    let error: Bool
}

struct LumenDotStatusLattice: Equatable {
    let dots: [LumenDotStatusDot]
    /// Dots per side.
    let grid: Int
    /// Steps in one loop.
    let steps: Int
}

enum LumenDotStatusModel {
    /// Diameter of a mark dot, in lattice cells.
    static let markDiameter = 0.92
    /// Seconds of one loading loop.
    static let pulseSeconds = 1.6
    /// Diameter of a resting dot, in lattice cells.
    static let restDiameter = 0.2
    static let restOpacity = 0.35
    /// Seconds a dot takes to join or leave a result.
    static let settleSeconds = 0.45
    /// Seconds a dot takes to fade to or from its resting opacity.
    static let fadeSeconds = 0.3
    /// Seconds each step waits before it settles.
    static let stepDelay = 0.016

    /// Steps of the clockwise orbit; the ring dots share them by angle.
    private static let orbitSteps = 16

    private static let smallMarks = (
        success: [".....", "....#", "#..#.", ".##..", "....."],
        error: ["#...#", ".#.#.", "..#..", ".#.#.", "#...#"]
    )

    private static let marks = (
        success: [
            ".........",
            "........#",
            ".......##",
            "......##.",
            "#....##..",
            "##..##...",
            ".####....",
            "..##.....",
            "........."
        ],
        error: [
            ".........",
            ".#.....#.",
            "..#...#..",
            "...#.#...",
            "....#....",
            "...#.#...",
            "..#...#..",
            ".#.....#.",
            "........."
        ]
    )

    /// Lists the lattice row by row. The small size keeps five dots a side so it reads inline.
    static func lattice(_ pattern: LumenDotStatusPattern, isSmall: Bool) -> LumenDotStatusLattice {
        let marks = isSmall ? smallMarks : marks
        let grid = marks.success.count
        var dots: [LumenDotStatusDot] = []
        for (row, rows) in zip(marks.success, marks.error).enumerated() {
            for (column, cells) in zip(rows.0, rows.1).enumerated() {
                dots.append(LumenDotStatusDot(column: column, row: row,
                                              step: step(pattern, column: column, row: row, grid: grid),
                                              success: cells.0 == "#", error: cells.1 == "#"))
            }
        }
        return LumenDotStatusLattice(dots: dots, grid: grid, steps: steps(pattern, grid: grid))
    }

    private static func step(_ pattern: LumenDotStatusPattern, column: Int, row: Int, grid: Int) -> Int {
        let middle = Double(grid - 1) / 2
        let x = Double(column) - middle
        let y = Double(row) - middle
        let distance = hypot(x, y)
        switch pattern {
        case .scan:
            return column
        case .ripple:
            return Int((distance * 2).rounded())
        case .orbit:
            // The orbit is a ring: its corners and center rest.
            guard distance <= middle + 0.5, distance >= middle * 0.45 else { return -1 }
            let turn = atan2(x, -y) / fullTurn
            let steps = Double(orbitSteps)
            return Int(((turn + 1 + 0.5 / steps) * steps).rounded(.down)) % orbitSteps
        }
    }

    private static func steps(_ pattern: LumenDotStatusPattern, grid: Int) -> Int {
        switch pattern {
        case .orbit: orbitSteps
        case .scan: grid
        case .ripple: Int(hypot(Double(grid - 1), Double(grid - 1)).rounded()) + 1
        }
    }

    /// Diameter of a loading dot, in cells. A resting dot has step -1.
    static func pulse(step: Int, steps: Int, time: Double) -> Double {
        guard step >= 0 else { return restDiameter }
        let turns = time / pulseSeconds - Double(step) / Double(steps)
        let phase = turns - turns.rounded(.down)
        guard phase < 0.6 else { return restDiameter }
        let rise = phase < 0.22 ? phase / 0.22 : 1 - (phase - 0.22) / 0.38
        return restDiameter + (markDiameter - restDiameter) * (0.5 - 0.5 * cos(rise * .pi))
    }

    /// Diameter of a loading dot with Reduce Motion, where the pattern reads as a gradient of sizes.
    static func still(step: Int, steps: Int) -> Double { 0.18 + 0.62 * Double(max(0, step)) / Double(steps) }

    /// The curve a dot settles along. It passes its target a little before it lands.
    static func settle(_ progress: Double) -> Double { bezier(0.34, 1.56, 0.64, 1, progress) }

    /// The curve a dot fades along.
    static func fade(_ progress: Double) -> Double { bezier(0.25, 0.1, 0.25, 1, progress) }

    /// CSS `cubic-bezier()` at a share of its duration.
    private static func bezier(_ x1: Double, _ y1: Double, _ x2: Double, _ y2: Double, _ progress: Double) -> Double {
        guard progress > 0 else { return 0 }
        guard progress < 1 else { return 1 }
        func curve(_ first: Double, _ second: Double, _ position: Double) -> Double {
            let rest = 1 - position
            return 3 * rest * rest * position * first + 3 * rest * position * position * second
                + position * position * position
        }
        var lower = 0.0, upper = 1.0
        for _ in 0..<16 {
            let middle = (lower + upper) / 2
            if curve(x1, x2, middle) < progress { lower = middle } else { upper = middle }
        }
        return curve(y1, y2, (lower + upper) / 2)
    }
}
