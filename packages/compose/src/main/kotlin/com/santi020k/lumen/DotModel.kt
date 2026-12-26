package com.santi020k.lumen

import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.atan2
import kotlin.math.ceil
import kotlin.math.cos
import kotlin.math.exp
import kotlin.math.floor
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sin
import kotlin.math.sqrt

/*
 * The dot components without a screen: where every dot sits, how it moves and how big it is at a
 * moment in time. This is a port of packages/core/src/dot-model.ts and dot-status-lattice.ts, and
 * DotModelTest compares it with their reference values. Change a number there first. Lengths are in
 * density-independent pixels and times in seconds. Dots live in flat arrays, so a frame of
 * thousands allocates nothing.
 */

private const val DotFullTurn = PI * 2

/** Every still frame shows the same moment, so repainting one never makes it jump. */
internal const val DotStillTime = 6.0

internal fun dotClamp(value: Double, minimum: Double = 0.0, maximum: Double = 1.0): Double =
    min(maximum, max(minimum, value))

/** Smooth 0 to 1 ramp between two edges. */
internal fun dotRamp(from: Double, to: Double, value: Double): Double {
    val position = dotClamp((value - from) / (to - from))
    return position * position * (3 - 2 * position)
}

/** Slow start, slow end. */
internal fun dotEase(value: Double): Double {
    if (value < 0.5) return 4 * value * value * value
    val rest = 2 - 2 * value
    return 1 - rest * rest * rest / 2
}

/** 1 at zero, falling to nothing on both sides. */
internal fun dotPeak(value: Double): Double = exp(-(value * value))

/** Moves a value toward its target and lands on it once it is close enough. */
internal fun dotFollow(value: Double, target: Double, elapsed: Double, rate: Double): Double =
    if (abs(target - value) < 0.001) target else value + (target - value) * (1 - exp(-elapsed * rate))

/** A repeatable random sequence, so a component looks the same after every resize. */
internal class DotRandom(private var state: Int) {
    fun next(): Double {
        state += 0x6d2b79f5
        var mixed = (state xor (state ushr 15)) * (1 or state)
        mixed = mixed xor (mixed + (mixed xor (mixed ushr 7)) * (61 or mixed))
        return (mixed xor (mixed ushr 14)).toUInt().toDouble() / 4_294_967_296.0
    }
}

/** An area the dots keep clear of. */
internal data class DotRect(val left: Float, val top: Float, val right: Float, val bottom: Float) {
    /** Distance from a point to this area; 0 inside it. */
    fun distanceTo(x: Double, y: Double): Double =
        hypot(max(max(left - x, 0.0), x - right), max(max(top - y, 0.0), y - bottom))
}

// Field

internal object DotFieldMotion {
    /** From this lift on, a dot takes the tone instead of the quiet color. */
    const val LitLift = 0.3

    /** How far a pointer pushes the dots right under it. */
    const val PushDistance = 9.0
    const val PushRate = 9.0
    const val PushReach = 85.0

    /** Ripples that run at once; a new one replaces the oldest. */
    const val RippleLimit = 4
    const val RippleSeconds = 2.2

    /** Distance a ripple travels in a second. */
    const val RippleSpeed = 340.0
}

private const val DotFieldLimit = 6_000

internal class DotFieldLattice(val count: Int, val gap: Double, val x: FloatArray, val y: FloatArray, val presence: FloatArray) {
    val pushX = FloatArray(count)
    val pushY = FloatArray(count)

    companion object {
        val Empty = DotFieldLattice(0, 16.0, FloatArray(0), FloatArray(0), FloatArray(0))
    }
}

/** The ripples that are still running, oldest first. */
internal class DotRipples {
    val age = DoubleArray(DotFieldMotion.RippleLimit)
    val x = DoubleArray(DotFieldMotion.RippleLimit)
    val y = DoubleArray(DotFieldMotion.RippleLimit)
    var count = 0
        private set

    fun add(atX: Double, atY: Double, startAge: Double = 0.0) {
        if (count == DotFieldMotion.RippleLimit) removeFirst()
        age[count] = startAge
        x[count] = atX
        y[count] = atY
        count += 1
    }

    fun advance(elapsed: Double) {
        for (index in 0 until count) age[index] += elapsed
        while (count > 0 && age[0] >= DotFieldMotion.RippleSeconds) removeFirst()
    }

    fun clear() {
        count = 0
    }

    private fun removeFirst() {
        for (index in 1 until count) {
            age[index - 1] = age[index]
            x[index - 1] = x[index]
            y[index - 1] = y[index]
        }
        count -= 1
    }
}

/** Places the lattice and fades it out around [quiet], so the content stays readable. */
internal fun dotFieldLattice(width: Double, height: Double, baseGap: Double, quiet: DotRect?): DotFieldLattice {
    val gap = max(baseGap, sqrt(width * height / DotFieldLimit))
    val columns = ceil(width / gap).toInt()
    val rows = ceil(height / gap).toInt()
    val startX = (width - (columns - 1) * gap) / 2
    val startY = (height - (rows - 1) * gap) / 2
    val xs = FloatArray(columns * rows)
    val ys = FloatArray(columns * rows)
    val presences = FloatArray(columns * rows)
    var count = 0
    for (row in 0 until rows) {
        for (column in 0 until columns) {
            val x = startX + column * gap
            val y = startY + row * gap
            val edge = dotClamp(min(min(x, width - x), min(y, height - y)) / 48 + 0.3)
            val presence = if (quiet == null) edge else edge * dotRamp(10.0, 96.0, quiet.distanceTo(x, y))
            if (presence <= 0.04) continue
            xs[count] = x.toFloat()
            ys[count] = y.toFloat()
            presences[count] = presence.toFloat()
            count += 1
        }
    }
    return DotFieldLattice(count, gap, xs, ys, presences)
}

/** How far the slow wave and the ripples raise a dot; about 0 to 1.7. */
internal fun dotFieldLift(x: Double, y: Double, time: Double, ripples: DotRipples): Double {
    val wave = 0.5 +
        0.5 * sin(x * 0.011 + time * 0.55 + 1.6 * sin(y * 0.013 - time * 0.4)) * cos(y * 0.012 + time * 0.3)
    var lift = wave * wave * 0.85
    for (index in 0 until ripples.count) {
        val age = ripples.age[index]
        val distance = hypot(x - ripples.x[index], y - ripples.y[index])
        lift += 0.9 * dotPeak((distance - age * DotFieldMotion.RippleSpeed) / 30) * (1 - age / DotFieldMotion.RippleSeconds)
    }
    return lift
}

/** How strongly a pointer at this distance raises and pushes a dot. */
internal fun dotFieldNear(distance: Double): Double = dotPeak(distance / DotFieldMotion.PushReach)

internal fun dotFieldAlpha(lift: Double): Double = if (lift > 0.62) 0.9 else 0.3 + 0.35 * lift

internal fun dotFieldRadius(presence: Double, gap: Double, lift: Double): Double =
    presence * gap * (0.07 + 0.27 * min(1.25, lift))

// Surface

internal object DotSurfaceMotion {
    const val FailureRate = 5.0

    /** Follow rate of the scatter while pending. */
    const val LooseRate = 2.6

    /** Follow rate of the scatter toward ready and error. */
    const val SettleRate = 2.2

    /** Below this scatter the finished content shows. */
    const val SettledScatter = 0.2
}

private const val DotSurfaceLimit = 3_600

/** A regular lattice with seeded variation for size, tumble and stray dust. */
internal class DotSurfaceLattice(val width: Double, val height: Double, val gap: Double, capacity: Int) {
    var count = 0
        private set
    val x = FloatArray(capacity)
    val y = FloatArray(capacity)

    /** Distance a stray dot leaves the surface, or 0 for a dot that stays. */
    val drift = FloatArray(capacity)

    /** Below 0.5 the tone, below 0.78 its companion, above that the spark color. */
    val hue = FloatArray(capacity)
    val phase = FloatArray(capacity)
    val scale = FloatArray(capacity)
    val speed = FloatArray(capacity)

    /** Reads the seven random values of a dot, whether or not the rounded corner keeps it. */
    fun add(atX: Double, atY: Double, random: DotRandom, isKept: Boolean) {
        drift[count] = if (random.next() < 0.13) random.next().toFloat() else 0f
        hue[count] = random.next().toFloat()
        phase[count] = (random.next() * DotFullTurn).toFloat()
        scale[count] = random.next().toFloat()
        speed[count] = (0.6 + random.next() * 0.9).toFloat()
        x[count] = atX.toFloat()
        y[count] = atY.toFloat()
        if (isKept) count += 1
    }

    companion object {
        val Empty = DotSurfaceLattice(0.0, 0.0, 8.0, 0)
    }
}

internal fun dotSurfaceLattice(width: Double, height: Double, radius: Double): DotSurfaceLattice {
    val gap = max(dotClamp(width / 60, 5.0, 9.0), sqrt(width * height / DotSurfaceLimit))
    val columns = max(1, floor(width / gap + 0.5).toInt())
    val rows = max(1, floor(height / gap + 0.5).toInt())
    val random = DotRandom(7)
    val corner = min(radius, min(width, height) / 2)
    // One spare place, because a dot that a corner removes is written before it is dropped.
    val lattice = DotSurfaceLattice(width, height, gap, columns * rows + 1)
    for (row in 0 until rows) {
        for (column in 0 until columns) {
            val x = (column + 0.5) * width / columns
            val y = (row + 0.5) * height / rows
            val dx = max(max(corner - x, x - (width - corner)), 0.0)
            val dy = max(max(corner - y, y - (height - corner)), 0.0)
            lattice.add(x, y, random, corner == 0.0 || dx * dx + dy * dy <= corner * corner)
        }
    }
    return lattice
}

/** Where one surface dot is at a moment. Reused for every dot of a frame. */
internal class DotSurfacePlacement {
    var alpha = 0.0

    /** Height of the tumbling dot as a share of its width. */
    var flatness = 1.0

    /** How loose this dot is; the right edge of the surface lets go first. */
    var loose = 0.0
    var radius = 0.0
    var x = 0.0
    var y = 0.0
}

/** Places one dot for a moment; [scatter] is 1 when fully loose and 0 when settled. */
internal fun DotSurfaceLattice.place(index: Int, scatter: Double, time: Double, placed: DotSurfacePlacement) {
    val homeX = x[index].toDouble()
    val homeY = y[index].toDouble()
    val phase = phase[index].toDouble()
    val scale = scale[index].toDouble()
    val speed = speed[index].toDouble()
    val drift = drift[index].toDouble()
    val loose = dotClamp(scatter * 1.7 - (1 - homeX / width) * 0.7)
    val flow = sin(homeX * 0.018 + time * 0.8) * cos(homeY * 0.022 - time * 0.6)
    val turn = time * speed + phase
    placed.x = homeX + loose * gap * (cos(turn) * 0.42 * scale + flow * 0.5)
    placed.y = homeY + loose * gap * (sin(turn * 0.9) * 0.42 * scale + flow * 0.35)
    if (drift > 0) {
        val fromX = homeX / width - 0.5
        val fromY = homeY / height - 0.5
        val distance = hypot(fromX, fromY)
        val length = if (distance == 0.0) 1.0 else distance
        val reach = max(width, height) * 0.2
        val away = loose * drift * drift * reach * (0.75 + 0.25 * sin(time * 0.7 + phase))
        placed.x += fromX / length * away
        placed.y += fromY / length * away
    }
    val sweep = (time * 0.42) % 2.3 - 0.4
    val light = dotPeak(((homeX + homeY * 0.45) / width - sweep) * 5) * loose
    val shine = 0.5 + 0.5 * sin(time * 1.8 * speed + phase)
    val twinkle = shine * shine
    placed.alpha = dotClamp(0.35 + 0.35 * twinkle + 0.5 * light - (if (drift > 0) 0.15 else 0.0), 0.15)
    placed.flatness = 1 - loose * 0.75 * abs(sin(time * 1.2 * speed + phase))
    placed.loose = loose
    placed.radius = gap * (0.4 * (1 - loose) + loose * (0.1 + 0.3 * twinkle * scale + 0.16 * light))
}

/** Sideways offset of the whole surface while it turns into an error; [failure] runs from 0 to 1. */
internal fun dotSurfaceShake(failure: Double, time: Double): Double = sin(time * 34) * failure * (1 - failure) * 16

// Shape

internal object DotShapeMotion {
    /** How long a new dot takes to appear, so the first shape doesn't start as a full box of loose dots. */
    const val AppearSeconds = 0.35

    /** How long one dot travels. */
    const val FlightSeconds = 0.95

    /** How long until the last dot of a change leaves. */
    const val LongestDelay = 0.8
    const val PushDistance = 40.0
    const val PushRate = 10.0
    const val PushReach = 96.0

    /** Dot radius as a share of the gap. */
    const val Radius = 0.38
    const val ResizeRate = 5.0
}

/** Exact dot counts outside these bounds are clamped, so a count can't request unbounded work. */
internal val DotShapeCounts: IntRange = 40..5_000

private const val DotShapeLimit = 5_000

/** Whether a point is inside the shape. */
internal fun interface DotMask {
    fun contains(x: Double, y: Double): Boolean
}

/** A growing list of points without a box for each one. */
internal class DotPoints(capacity: Int = 256) {
    var x = FloatArray(capacity)
        private set
    var y = FloatArray(capacity)
        private set
    var count = 0
        private set

    fun add(atX: Float, atY: Float) {
        if (count == x.size) {
            val capacity = max(256, count * 2)
            x = x.copyOf(capacity)
            y = y.copyOf(capacity)
        }
        x[count] = atX
        y[count] = atY
        count += 1
    }
}

private fun dotHexPoints(mask: DotMask, width: Double, height: Double, gap: Double, limit: Int): DotPoints {
    val points = DotPoints()
    val rowGap = gap * 0.866
    var row = 0
    while (row * rowGap < height && points.count <= limit) {
        val y = row * rowGap + gap / 2
        var x = if (row % 2 == 0) gap / 2 else gap
        while (x < width) {
            if (mask.contains(x, y)) points.add(x.toFloat(), y.toFloat())
            x += gap
        }
        row += 1
    }
    return points
}

/** Space between dots for a text size, before a count tightens it. */
internal fun dotShapeGap(fontSize: Double): Double = dotClamp(fontSize / 22, 3.2, 14.0)

internal class DotShapeLattice(val gap: Double, val points: DotPoints)

/**
 * Fills a shape with a hexagonal lattice. With [count] the lattice tightens until the shape holds
 * exactly that many dots; a shape too small for them gets as many as fit.
 */
internal fun dotShapeLattice(mask: DotMask, width: Double, height: Double, count: Int?, startGap: Double): DotShapeLattice {
    if (count == null) {
        var gap = startGap
        var points = dotHexPoints(mask, width, height, gap, DotShapeLimit)
        while (points.count > DotShapeLimit) {
            gap *= 1.2
            points = dotHexPoints(mask, width, height, gap, DotShapeLimit)
        }
        return DotShapeLattice(gap, points)
    }

    var low = 1.5
    var high = max(low, sqrt(width * height / count) * 2)
    var gap = low
    var points = DotPoints(0)
    repeat(14) {
        val middle = (low + high) / 2
        val found = dotHexPoints(mask, width, height, middle, DotShapeLimit * 4)
        if (found.count >= count) {
            points = found
            gap = middle
            low = middle
        } else {
            high = middle
        }
    }
    if (points.count == 0) points = dotHexPoints(mask, width, height, gap, DotShapeLimit)

    // Remove the few extra dots evenly instead of from one side.
    val extra = points.count - count
    if (extra <= 0) return DotShapeLattice(gap, points)
    val every = points.count.toDouble() / extra
    val kept = DotPoints(count)
    for (index in 0 until points.count) {
        if (kept.count < count && floor((index + 1) / every) == floor(index / every)) {
            kept.add(points.x[index], points.y[index])
        }
    }
    return DotShapeLattice(gap, kept)
}

/** The dots of a shape: where each one left from, where it belongs and where it is now. */
internal class DotShapeDots(val count: Int) {
    val bend = FloatArray(count)
    val delay = FloatArray(count)
    val fromX = FloatArray(count)
    val fromY = FloatArray(count)
    val homeX = FloatArray(count)
    val homeY = FloatArray(count)
    val pushX = FloatArray(count)
    val pushY = FloatArray(count)
    val x = FloatArray(count)
    val y = FloatArray(count)

    /** A dot appears once, as it first sets off, and keeps its opacity in later shapes. */
    val opacity = FloatArray(count)

    /** Moves a dot along its curve; [age] is the number of seconds since the shape changed. */
    fun move(index: Int, age: Double) {
        opacity[index] = max(opacity[index], dotClamp((age - delay[index]) / DotShapeMotion.AppearSeconds).toFloat())
        val travel = dotEase(dotClamp((age - delay[index]) / DotShapeMotion.FlightSeconds))
        x[index] = (fromX[index] + (homeX[index] - fromX[index]) * travel).toFloat()
        y[index] = (fromY[index] + (homeY[index] - fromY[index]) * travel + sin(travel * PI) * bend[index]).toFloat()
    }
}

/** Sends the dots of the [previous] shape, or loose ones the first time, to the points of a new one. */
internal fun dotShapeGather(
    points: DotPoints,
    previous: DotShapeDots?,
    width: Double,
    height: Double,
    random: DotRandom
): DotShapeDots {
    val dots = DotShapeDots(points.count)
    val order = (0 until points.count).sortedBy { points.x[it] }
    order.forEachIndexed { index, point ->
        val origin = if (previous == null || previous.count == 0) {
            -1
        } else {
            (index.toLong() * previous.count / points.count).toInt()
        }
        dots.homeX[index] = points.x[point]
        dots.homeY[index] = points.y[point]
        dots.bend[index] = ((random.next() - 0.5) * height * 0.7).toFloat()
        dots.delay[index] = (random.next() * 0.45 + index.toDouble() / points.count * 0.35).toFloat()
        if (previous == null || origin < 0) {
            dots.fromX[index] = (width * random.next()).toFloat()
            dots.fromY[index] = (height * (random.next() * 1.6 - 0.3)).toFloat()
        } else {
            dots.fromX[index] = previous.x[origin]
            dots.fromY[index] = previous.y[origin]
            dots.opacity[index] = previous.opacity[origin]
        }
        dots.x[index] = dots.fromX[index]
        dots.y[index] = dots.fromY[index]
    }
    return dots
}

/** How far a pointer at this distance pushes a dot away. */
internal fun dotShapePush(distance: Double): Double {
    if (distance >= DotShapeMotion.PushReach) return 0.0
    val near = 1 - distance / DotShapeMotion.PushReach
    return near * near * DotShapeMotion.PushDistance
}

// Status

internal object DotStatusMotion {
    /** Diameter of a mark dot, in lattice cells. */
    const val MarkDiameter = 0.92

    /** Length of one loading loop. */
    const val PulseSeconds = 1.6

    /** Diameter of a resting dot, in lattice cells. */
    const val RestDiameter = 0.2
    const val RestOpacity = 0.35

    /** How long a dot takes to join or leave a result. */
    const val SettleSeconds = 0.45

    /** How long each step waits before it settles. */
    const val StepDelay = 0.016
}

/** Steps of the clockwise orbit; the ring dots share them by angle. */
private const val DotOrbitSteps = 16

private val DotSmallCheck = listOf(".....", "....#", "#..#.", ".##..", ".....")
private val DotSmallCross = listOf("#...#", ".#.#.", "..#..", ".#.#.", "#...#")
private val DotLargeCheck = listOf(
    ".........", "........#", ".......##", "......##.", "#....##..", "##..##...", ".####....", "..##.....", "........."
)
private val DotLargeCross = listOf(
    ".........", ".#.....#.", "..#...#..", "...#.#...", "....#....", "...#.#...", "..#...#..", ".#.....#.", "........."
)

/** The status lattice, row by row, with [grid] dots a side and [steps] steps in one loop. */
internal class DotStatusLattice(val grid: Int, val steps: Int, val step: IntArray, val check: BooleanArray, val cross: BooleanArray)

private fun dotStatusStep(pattern: LumenDotStatusPattern, column: Int, row: Int, grid: Int): Int {
    if (pattern == LumenDotStatusPattern.Scan) return column
    val middle = (grid - 1) / 2.0
    val x = column - middle
    val y = row - middle
    val distance = hypot(x, y)
    if (pattern == LumenDotStatusPattern.Ripple) return floor(distance * 2 + 0.5).toInt()
    // The orbit is a ring: its corners and center rest.
    if (distance > middle + 0.5 || distance < middle * 0.45) return -1
    val turn = atan2(x, -y) / DotFullTurn
    return floor((turn + 1 + 0.5 / DotOrbitSteps) * DotOrbitSteps).toInt() % DotOrbitSteps
}

/** Lists the lattice row by row. The small size keeps five dots a side so it reads inline. */
internal fun dotStatusLattice(pattern: LumenDotStatusPattern, isSmall: Boolean): DotStatusLattice {
    val grid = if (isSmall) 5 else 9
    val check = if (isSmall) DotSmallCheck else DotLargeCheck
    val cross = if (isSmall) DotSmallCross else DotLargeCross
    val steps = when (pattern) {
        LumenDotStatusPattern.Orbit -> DotOrbitSteps
        LumenDotStatusPattern.Scan -> grid
        LumenDotStatusPattern.Ripple -> floor(hypot(grid - 1.0, grid - 1.0) + 0.5).toInt() + 1
    }
    return DotStatusLattice(
        grid = grid,
        steps = steps,
        step = IntArray(grid * grid) { dotStatusStep(pattern, it % grid, it / grid, grid) },
        check = BooleanArray(grid * grid) { check[it / grid][it % grid] == '#' },
        cross = BooleanArray(grid * grid) { cross[it / grid][it % grid] == '#' }
    )
}

/** Diameter of a loading dot, in cells. A resting dot has step `-1`. */
internal fun dotStatusPulse(step: Int, steps: Int, time: Double): Double {
    if (step < 0) return DotStatusMotion.RestDiameter
    val turns = time / DotStatusMotion.PulseSeconds - step.toDouble() / steps
    val phase = turns - floor(turns)
    if (phase >= 0.6) return DotStatusMotion.RestDiameter
    val rise = if (phase < 0.22) phase / 0.22 else 1 - (phase - 0.22) / 0.38
    return DotStatusMotion.RestDiameter +
        (DotStatusMotion.MarkDiameter - DotStatusMotion.RestDiameter) * (0.5 - 0.5 * cos(rise * PI))
}

/** Diameter of a loading dot under reduced motion, where the pattern reads as a gradient of sizes. */
internal fun dotStatusStill(step: Int, steps: Int): Double = 0.18 + 0.62 * max(0, step) / steps
