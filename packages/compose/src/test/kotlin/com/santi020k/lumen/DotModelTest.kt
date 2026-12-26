package com.santi020k.lumen

import kotlin.math.hypot
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

/**
 * Compares the Kotlin port with the values the browser draws. `scripts/generate-dot-fixtures.mjs`
 * writes the reference file and documents the inputs and outputs of each case.
 */
class DotModelTest {
    private class Reference(val name: String, val inputs: List<Double>, val outputs: List<Double>) {
        fun input(index: Int): Double = inputs[index]
        fun whole(index: Int): Int = inputs[index].toInt()
        override fun toString(): String = "$name|${inputs.joinToString(",")}"
    }

    private val references: List<Reference> = requireNotNull(javaClass.getResourceAsStream("/lumen-dot-reference.txt"))
        .bufferedReader()
        .useLines { lines ->
            lines.filter { it.isNotBlank() }.map { line ->
                val (name, inputs, outputs) = line.split('|')
                Reference(name, inputs.split(',').map(String::toDouble), outputs.split(',').map(String::toDouble))
            }.toList()
        }

    /** Checks every case with this name; [places] are the outputs that hold a position. */
    private fun check(name: String, places: (index: Int) -> Boolean = { false }, compute: (Reference) -> List<Number>) {
        val cases = references.filter { it.name == name }
        assertTrue("No reference for $name", cases.isNotEmpty())
        for (case in cases) {
            val actual = compute(case).map(Number::toDouble)
            assertEquals("$case has another number of outputs", case.outputs.size, actual.size)
            for ((index, expected) in case.outputs.withIndex()) {
                assertEquals("$case, output $index", expected, actual[index], if (places(index)) 0.01 else 0.001)
            }
        }
    }

    /** First, last and evenly spread indexes, as in the script. */
    private fun spread(length: Int): List<Int> = listOf(0, 1, length / 3, length / 2, length - 1).distinct()

    private fun circle(width: Double, height: Double, radius: Double) =
        DotMask { x, y -> hypot(x - width / 2, y - height / 2) <= radius }

    private fun shape(case: Reference): DotShapeLattice = dotShapeLattice(
        circle(case.input(0), case.input(1), case.input(2)),
        case.input(0),
        case.input(1),
        case.whole(3).takeIf { it > 0 },
        case.input(4)
    )

    @Test fun coversEveryReference() {
        assertEquals(
            setOf(
                "random", "follow", "field-layout", "field-lift", "field-near", "surface-layout", "surface-dot",
                "surface-shake", "shape-layout", "shape-dot", "shape-push", "status-lattice", "status-pulse"
            ),
            references.map { it.name }.toSet()
        )
    }

    @Test fun repeatsTheRandomSequence() = check("random") { case ->
        val random = DotRandom(case.whole(0))
        List(8) { random.next() }
    }

    @Test fun followsAndLandsOnTheTarget() = check("follow") { case ->
        listOf(dotFollow(case.input(0), case.input(1), case.input(2), case.input(3)))
    }

    @Test fun placesTheField() = check("field-layout", places = { it >= 2 && (it - 2) % 4 in 1..2 }) { case ->
        val gap = LumenDotDensity.entries[case.whole(2)].gap
        val quiet = case.inputs.drop(3).map(Double::toFloat)
            .takeIf { it.isNotEmpty() }
            ?.let { (left, top, right, bottom) -> DotRect(left, top, right, bottom) }
        val lattice = dotFieldLattice(case.input(0), case.input(1), gap, quiet)
        listOf(lattice.gap, lattice.count) + spread(lattice.count).flatMap {
            listOf(it, lattice.x[it], lattice.y[it], lattice.presence[it])
        }
    }

    @Test fun raisesTheField() = check("field-lift") { case ->
        val ripples = DotRipples()
        case.inputs.drop(3).chunked(3).forEach { (age, x, y) -> ripples.add(x, y, age) }
        val lift = dotFieldLift(case.input(0), case.input(1), case.input(2), ripples)
        listOf(lift, dotFieldAlpha(lift), dotFieldRadius(1.0, 16.0, lift))
    }

    @Test fun pushesTheField() = check("field-near") { case -> listOf(dotFieldNear(case.input(0))) }

    @Test fun placesTheSurface() = check("surface-layout", places = { it >= 2 && (it - 2) % 8 in 1..2 }) { case ->
        val lattice = dotSurfaceLattice(case.input(0), case.input(1), case.input(2))
        listOf(lattice.gap, lattice.count) + spread(lattice.count).flatMap {
            listOf(
                it, lattice.x[it], lattice.y[it], lattice.drift[it],
                lattice.hue[it], lattice.phase[it], lattice.scale[it], lattice.speed[it]
            )
        }
    }

    @Test fun movesTheSurface() = check("surface-dot", places = { it < 2 }) { case ->
        val placed = DotSurfacePlacement()
        dotSurfaceLattice(case.input(0), case.input(1), case.input(2))
            .place(case.whole(3), case.input(4), case.input(5), placed)
        listOf(placed.x, placed.y, placed.radius, placed.flatness, placed.alpha, placed.loose)
    }

    @Test fun shakesTheSurface() = check("surface-shake") { case ->
        listOf(dotSurfaceShake(case.input(0), case.input(1)))
    }

    @Test fun fillsTheShape() = check("shape-layout", places = { it >= 2 && (it - 2) % 3 != 0 }) { case ->
        val lattice = shape(case)
        val points = lattice.points
        listOf(lattice.gap, points.count) + spread(points.count).flatMap { listOf(it, points.x[it], points.y[it]) }
    }

    @Test fun gathersAndMovesTheShape() = check("shape-dot", places = { it >= 2 }) { case ->
        val dots = dotShapeGather(shape(case).points, null, case.input(0), case.input(1), DotRandom(11))
        val index = case.whole(5)
        dots.move(index, case.input(6))
        listOf(dots.bend[index], dots.delay[index], dots.fromX[index], dots.fromY[index], dots.x[index], dots.y[index])
    }

    @Test fun pushesTheShape() = check("shape-push") { case -> listOf(dotShapePush(case.input(0))) }

    @Test fun ordersTheStatus() = check("status-lattice") { case ->
        val lattice = dotStatusLattice(LumenDotStatusPattern.entries[case.whole(0)], case.whole(1) == 5)
        assertEquals(case.whole(1), lattice.grid)
        listOf(lattice.steps) + lattice.step.indices.flatMap {
            listOf(lattice.step[it], (if (lattice.check[it]) 1 else 0) + if (lattice.cross[it]) 2 else 0)
        }
    }

    @Test fun pulsesTheStatus() = check("status-pulse") { case ->
        listOf(
            dotStatusPulse(case.whole(0), case.whole(1), case.input(2)),
            dotStatusStill(case.whole(0), case.whole(1))
        )
    }

    @Test fun keepsTheNewestRipples() {
        val ripples = DotRipples()
        repeat(6) { ripples.add(it.toDouble(), 0.0) }
        assertEquals(DotFieldMotion.RippleLimit, ripples.count)
        assertEquals(2.0, ripples.x[0], 0.0)
        ripples.advance(DotFieldMotion.RippleSeconds)
        assertEquals(0, ripples.count)
    }

    @Test fun boundsTheWorkOfHugeAndTinyShapes() {
        val everything = DotMask { _, _ -> true }
        assertTrue(dotShapeLattice(everything, 4_000.0, 4_000.0, null, 3.2).points.count <= 5_000)
        assertEquals(5_000, dotShapeLattice(everything, 2_000.0, 1_000.0, 5_000, 6.0).points.count)
        assertTrue(dotShapeLattice(everything, 20.0, 20.0, 5_000, 6.0).points.count in 1..5_000)
        assertEquals(0, dotShapeLattice({ _, _ -> false }, 200.0, 100.0, 100, 6.0).points.count)
        assertTrue(dotFieldLattice(6_000.0, 4_000.0, 12.0, null).count <= 6_200)
        assertTrue(dotSurfaceLattice(3_000.0, 2_000.0, 16.0).count <= 3_700)
    }

    @Test fun sendsTheSameDotsToTheNextShape() {
        val first = dotShapeGather(shape(references.first { it.name == "shape-layout" }).points, null, 200.0, 100.0, DotRandom(11))
        for (index in 0 until first.count) first.move(index, Double.POSITIVE_INFINITY)
        val next = dotShapeLattice(circle(120.0, 100.0, 40.0), 120.0, 100.0, 60, 6.0)
        val second = dotShapeGather(next.points, first, 120.0, 100.0, DotRandom(11))
        assertEquals(60, second.count)
        for (index in 0 until second.count) {
            val origin = index * first.count / second.count
            assertEquals(first.x[origin], second.fromX[index], 0f)
            assertEquals(first.y[origin], second.fromY[index], 0f)
        }
    }
}
