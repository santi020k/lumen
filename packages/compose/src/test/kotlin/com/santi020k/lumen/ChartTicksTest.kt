package com.santi020k.lumen

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import java.util.Locale
import kotlin.math.abs
import kotlin.math.floor
import kotlin.math.pow
import kotlin.math.round

/** Pins the Kotlin axis port to the fixtures in packages/core/src/charts.test.ts. */
class ChartTicksTest {
    private fun domain(minimum: Double, maximum: Double) = LumenChartDomain(minimum, maximum)

    private fun assertStrictlyIncreasingFinite(ticks: List<Double>) {
        assertTrue(ticks.all(Double::isFinite))
        assertTrue(ticks.zipWithNext().all { (previous, next) -> next > previous })
    }

    // A step derived by subtracting two ticks carries rounding error, so compare relative to it.
    private fun isWholeStep(value: Double, step: Double): Boolean = abs(value / step - round(value / step)) < 1e-6

    @Test fun createsSafeDomainsForEmptyFlatPositiveAndMixedValues() {
        assertEquals(domain(0.0, 1.0), lumenChartDataDomain(emptyList(), includeZero = true))
        assertEquals(domain(0.0, 5.0), lumenChartDataDomain(listOf(5.0), includeZero = true))
        assertEquals(domain(4.5, 5.5), lumenChartDataDomain(listOf(5.0), includeZero = false))
        assertEquals(domain(-4.0, 8.0), lumenChartDataDomain(listOf(-4.0, 8.0), includeZero = true))

        val largest = lumenChartDataDomain(listOf(Double.MAX_VALUE), includeZero = false)
        assertEquals(Double.MAX_VALUE, largest.maximum, 0.0)
        assertTrue(largest.minimum > 0 && largest.minimum < largest.maximum)
        assertEquals(domain(0.0, Double.MIN_VALUE * 2), lumenChartDataDomain(listOf(Double.MIN_VALUE), includeZero = false))
    }

    @Test fun scalesValuesAndCreatesDeterministicTicks() {
        val tenths = domain(0.0, 10.0)

        assertEquals(50f, lumenChartScale(5.0, tenths, 0f, 100f), 0f)
        assertEquals(listOf(0.0, 5.0, 10.0), lumenChartTicks(tenths, 3.0))
        assertEquals(101, lumenChartTicks(domain(0.0, 100.0), 101.0).size)
        assertEquals(50f, lumenChartScale(0.0, domain(-Double.MAX_VALUE, Double.MAX_VALUE), 0f, 100f), 0f)
        assertEquals(4f, lumenChartScale(1.0, domain(Double.NaN, 10.0), 4f, 100f), 0f)
    }

    @Test fun boundsTickGenerationToFiniteStrictlyMonotonicDistinctValues() {
        assertEquals(listOf(1e16, 1e16 + 2), lumenChartTicks(domain(1e16, 1e16 + 2)))
        assertEquals(listOf(2.0, 2.0000000000000004), lumenChartTicks(domain(2.0, 2.0000000000000004)))
        assertEquals(listOf(0.0, Double.MIN_VALUE * 2), lumenChartTicks(domain(0.0, Double.MIN_VALUE * 2)))
        assertEquals(listOf(0.0, 2.0, 4.0, 6.0, 8.0, 10.0), lumenChartTicks(domain(0.0, 10.0), Double.NaN))
        assertEquals(listOf(0.0, 2.0, 4.0, 6.0, 8.0, 10.0), lumenChartTicks(domain(0.0, 10.0), Double.POSITIVE_INFINITY))

        val capped = lumenChartTicks(domain(0.0, 10.0), 1_000_000_000.0)
        assertTrue(capped.size in 2..4_096 * 2)
        assertStrictlyIncreasingFinite(capped)

        assertEquals(
            listOf(1_794_835_801_010.0, 1_794_835_801_012.0, 1_794_835_801_014.0, 1_794_835_801_016.0, 1_794_835_801_018.0, 1_794_835_801_020.0),
            lumenChartTicks(domain(1_794_835_801_010.0, 1_794_835_801_020.0), 5.0)
        )

        val extreme = lumenChartTicks(domain(1.5e308, 1.79e308), 5.0)
        assertTrue(extreme.all(Double::isFinite))
        assertEquals(extreme.size, extreme.toSet().size)
    }

    @Test fun containsEveryTickInsideLargeOffsetExplicitDomains() {
        // Shared expected values from charts/lumen.chart-conformance.json tickBounds.
        val fixtures = listOf(
            domain(1e15 + 0.4, 1e15 + 3.4) to listOf(
                1e15 + 0.5, 1e15 + 1.0, 1e15 + 1.5, 1e15 + 2.0, 1e15 + 2.5, 1e15 + 3.0
            ),
            domain(-1e15 - 3.4, -1e15 - 0.4) to listOf(
                -1e15 - 3.0, -1e15 - 2.5, -1e15 - 2.0, -1e15 - 1.5, -1e15 - 1.0, -1e15 - 0.5
            ),
            domain(1e14 + 0.13, 1e14 + 1.13) to listOf(
                1e14 + 0.2, 1e14 + 0.4, 1e14 + 0.61, 1e14 + 0.8, 1e14 + 1.0
            ),
            domain(-1e14 - 1.13, -1e14 - 0.13) to listOf(
                -1e14 - 1.0, -1e14 - 0.8, -1e14 - 0.6, -1e14 - 0.4, -1e14 - 0.2
            )
        )

        for ((explicit, expected) in fixtures) {
            assertEquals(expected, lumenChartTicks(explicit))
            for (count in listOf(2.0, 5.0, 10.0, 100.0, 4_096.0)) {
                val ticks = lumenChartTicks(explicit, count)

                assertTrue(ticks.size >= 2)
                assertStrictlyIncreasingFinite(ticks)
                assertEquals(ticks.size, ticks.toSet().size)
                for (tick in ticks) {
                    assertTrue("$tick is outside $explicit", tick >= explicit.minimum && tick <= explicit.maximum)
                    assertTrue(lumenChartScale(tick, explicit, 0f, 100f) in 0f..100f)
                }
            }
        }
    }

    @Test fun preservesDecimalEndpointsAndFallsBackToNarrowRepresentableBounds() {
        assertEquals(listOf(0.1, 0.15, 0.2, 0.25, 0.3), lumenChartTicks(domain(0.1, 0.3)))
        assertEquals(listOf(0.1 + 0.2, 0.4, 0.5, 0.6), lumenChartTicks(domain(0.1 + 0.2, 0.6)))
        assertEquals(listOf(-0.6, -0.5, -0.4, -(0.1 + 0.2)), lumenChartTicks(domain(-0.6, -(0.1 + 0.2))))

        val positive = 1e15 + 0.4
        val negative = -1e15 - 0.4
        for (explicit in listOf(
            domain(positive, Math.nextUp(positive)),
            domain(negative, Math.nextUp(negative)),
            domain(1e16, 1e16 + 2),
            domain(-1e16 - 2, -1e16),
            domain(0.0, Double.MIN_VALUE * 2),
            domain(-Double.MIN_VALUE * 2, 0.0)
        )) {
            val ticks = lumenChartTicks(explicit)
            assertEquals(listOf(explicit.minimum, explicit.maximum), ticks)
            assertStrictlyIncreasingFinite(ticks)
        }
    }

    @Test fun roundsAuditedDocsDomainsOutToTicks() {
        data class Fixture(val values: List<Double>, val includeZero: Boolean, val expected: LumenChartDomain)

        listOf(
            Fixture(listOf(82.0, 104.0, 97.0, 128.0, 146.0, 120.0, 168.0, 154.0, 201.0, 238.0), false, domain(50.0, 250.0)),
            Fixture(listOf(0.0, 120.0, 205.0, 237.0, 217.0, 162.0, 148.0), true, domain(0.0, 250.0)),
            Fixture(listOf(12.0, 13.0, 14.0, 24.0, 27.0, 31.0), false, domain(10.0, 35.0)),
            Fixture(listOf(128.0, 146.0, 274.0, 250.0), true, domain(0.0, 300.0)),
            Fixture(listOf(18_420.0, 9_870.0, 6_320.0, 4_210.0), true, domain(0.0, 20_000.0)),
            Fixture(listOf(18.0, 96.0, 218.0, 302.0, 11.0), true, domain(0.0, 400.0)),
            Fixture(listOf(-40.0, 120.0), true, domain(-50.0, 150.0)),
            Fixture(listOf(-238.0, -82.0), false, domain(-250.0, -50.0)),
            Fixture(listOf(12.0, 18.0, 16.0), false, domain(12.0, 18.0))
        ).forEach { fixture ->
            val axis = lumenChartAxisDomain(fixture.values, fixture.includeZero)
            val ticks = lumenChartTicks(axis)

            assertEquals(fixture.expected, axis)
            assertEquals(axis.minimum, ticks.first(), 0.0)
            assertEquals(axis.maximum, ticks.last(), 0.0)
            assertTrue(ticks.size in 4..6)
        }
    }

    @Test fun prefersWholeStepsAndAvoidsFractionalQuarterSteps() {
        assertEquals(listOf(0.0, 25.0, 50.0, 75.0, 100.0), lumenChartTicks(lumenChartAxisDomain(listOf(0.0, 95.0))))
        assertEquals(listOf(12.0, 14.0, 16.0, 18.0), lumenChartTicks(lumenChartAxisDomain(listOf(12.0, 18.0), includeZero = false)))
        assertEquals(listOf(0.0, 0.2, 0.4, 0.6, 0.8, 1.0), lumenChartTicks(lumenChartAxisDomain(listOf(0.0, 0.93))))
        assertEquals(
            listOf(0.1, 0.15, 0.2, 0.25, 0.3),
            lumenChartTicks(lumenChartAxisDomain(listOf(0.1, 0.3), includeZero = false))
        )
    }

    @Test fun keepsGeneratedDomainsAndTicksConsistentForManyRandomExtents() {
        var seed = 7L
        fun random(): Double {
            seed = (seed * 16_807) % 2_147_483_647
            return seed / 2_147_483_647.0
        }

        repeat(2_000) {
            val scale = 10.0.pow(floor(random() * 16 - 8))
            val first = (random() - 0.3) * 1_000 * scale
            val second = first + random() * 1_000 * scale + 2.220446049250313e-16 * abs(first) * 64
            val axis = lumenChartAxisDomain(listOf(first, second), includeZero = false)
            val ticks = lumenChartTicks(axis)
            val step = ticks[1] - ticks[0]

            assertTrue(axis.minimum <= first && axis.maximum >= second)
            assertTrue(ticks.size in 3..7)
            assertTrue(abs(ticks.first() - axis.minimum) <= abs(step) * 1e-6)
            assertTrue(abs(ticks.last() - axis.maximum) <= abs(step) * 1e-6)
            assertTrue(ticks.all { tick -> isWholeStep(tick, step) })
        }
    }

    @Test fun keepsExplicitBoundsExactAndOnlyRoundsTheAutomaticSide() {
        val values = listOf(82.0, 238.0)

        assertEquals(domain(0.0, 250.0), lumenChartAxisDomain(values, includeZero = false, requestedMinimum = 0.0))
        assertEquals(domain(50.0, 240.0), lumenChartAxisDomain(values, includeZero = false, requestedMaximum = 240.0))
        assertEquals(domain(7.0, 237.0), lumenChartAxisDomain(values, false, requestedMinimum = 7.0, requestedMaximum = 237.0))
        assertEquals(
            domain(50.0, 250.0),
            lumenChartAxisDomain(values, false, requestedMinimum = Double.NaN, requestedMaximum = Double.POSITIVE_INFINITY)
        )
    }

    @Test fun usesAReadableUnitAxisWithoutUsableData() {
        listOf(
            emptyList(),
            listOf(null, null),
            listOf(0.0, 0.0, 0.0),
            listOf(Double.NaN, Double.POSITIVE_INFINITY, Double.NEGATIVE_INFINITY)
        ).forEach { values ->
            val axis = lumenChartAxisDomain(values)

            assertEquals(domain(0.0, 1.0), axis)
            assertEquals(listOf(0.0, 0.2, 0.4, 0.6, 0.8, 1.0), lumenChartTicks(axis))
        }
    }

    @Test fun handlesSingleValuesHugeRangesAndNumericExtremes() {
        assertEquals(domain(0.0, 5.0), lumenChartAxisDomain(listOf(5.0)))
        assertEquals(domain(45.0, 55.0), lumenChartAxisDomain(listOf(50.0), includeZero = false))
        assertEquals(domain(0.0, 1e16), lumenChartAxisDomain(listOf(0.0, 9e15)))

        listOf(
            listOf(Double.MAX_VALUE),
            listOf(-Double.MAX_VALUE, Double.MAX_VALUE),
            listOf(Double.MIN_VALUE),
            listOf(1e-300, 2e-300),
            listOf(1e16, 1e16 + 2),
            listOf(1.5e308, 1.79e308)
        ).forEach { values ->
            val axis = lumenChartAxisDomain(values, includeZero = false)
            val ticks = lumenChartTicks(axis)

            assertTrue(axis.minimum.isFinite() && axis.maximum.isFinite())
            assertTrue(axis.minimum <= values.min() && axis.maximum >= values.max())
            assertTrue(ticks.all(Double::isFinite))
            assertEquals(ticks.size, ticks.toSet().size)
        }
    }

    @Test fun returnsUnusableNiceDomainsUnchanged() {
        listOf(
            domain(Double.NaN, 1.0),
            domain(0.0, Double.POSITIVE_INFINITY),
            domain(5.0, 5.0),
            domain(10.0, 1.0),
            domain(-Double.MAX_VALUE, Double.MAX_VALUE)
        ).forEach { unusable -> assertEquals(unusable, lumenChartNiceDomain(unusable)) }

        assertEquals(domain(0.0, 250.0), lumenChartNiceDomain(domain(0.0, 238.0), Double.NaN))
        assertEquals(domain(-20.0, 40.0), lumenChartNiceDomain(domain(-20.0, 30.0), 3.0))
    }

    @Test fun groupsStandardLabelsAndSwitchesTheWholeAxisToCompactPastFiveCharacters() {
        fun format(ticks: List<Double>, maximumLength: Int = 5) = ticks.map(lumenChartTickFormatter(ticks, maximumLength))

        assertEquals(listOf("0", "500", "1,000", "1,500"), format(listOf(0.0, 500.0, 1_000.0, 1_500.0)))
        assertEquals(listOf("0", "5K", "10K", "15K", "20K"), format(listOf(0.0, 5_000.0, 10_000.0, 15_000.0, 20_000.0)))
        assertEquals(listOf("0", "2.5K", "5K", "7.5K", "10K"), format(listOf(0.0, 2_500.0, 5_000.0, 7_500.0, 10_000.0)))
        assertEquals(listOf("-20K", "0", "20K"), format(listOf(-20_000.0, 0.0, 20_000.0)))
        assertEquals(listOf("0", "0.25", "0.5"), format(listOf(0.0, 0.25, 0.5)))
        assertEquals(listOf("1M", "1.25M", "1.5M"), format(listOf(1_000_000.0, 1_250_000.0, 1_500_000.0)))
        assertEquals(listOf("0", "15,000"), format(listOf(0.0, 15_000.0), maximumLength = 10))
        assertEquals(listOf("0", "100,000,000T"), format(listOf(0.0, 1e20)))
    }

    @Test fun keepsApplicationFormattersAndFallsBackSafelyForNonFiniteTicks() {
        assertEquals(listOf("$0", "$15000"), LumenChartLabels(formatValue = { value -> "$" + value.toInt() }).formatTicks(listOf(0.0, 15_000.0)))
        assertEquals(listOf("0", "5K", "10K"), LumenChartLabels().formatTicks(listOf(0.0, 5_000.0, 10_000.0)))
        assertEquals("72", lumenFormatChartValue(72.0, Locale.US))
        assertEquals("1,000", lumenChartTickFormatter(listOf(Double.NaN, 1_000.0))(1_000.0))
        assertTrue(lumenChartTickFormatter(emptyList())(5.0).isNotEmpty())

        assertEquals(listOf("0", "2,500", "5,000"), LumenChartLabels().formatNumericTicks(listOf(0.0, 2_500.0, 5_000.0)))
        assertEquals(
            listOf("x0", "x5"),
            LumenChartLabels(formatX = { x -> "x" + (x as LumenChartX.Number).value.toInt() }).formatNumericTicks(listOf(0.0, 5.0))
        )
    }

    private val sevenUnitWidth: (String) -> Float = { label -> label.length * 7f }

    private fun categoryTicks(
        labels: List<String>,
        positions: List<Float>,
        bounds: ClosedFloatingPointRange<Float>? = null
    ): List<LumenChartCategoryTick> = lumenChartCategoryTicks(
        count = labels.size,
        gap = 8f,
        bounds = bounds,
        position = { index -> positions[index] },
        width = { index -> sevenUnitWidth(labels[index]) }
    )

    private fun evenPositions(count: Int, start: Float, end: Float): List<Float> =
        List(count) { index -> start + (if (count == 1) 0.5f else index / (count - 1f)) * (end - start) }

    private fun assertNoCollisions(ticks: List<LumenChartCategoryTick>) {
        ticks.zipWithNext().forEach { (previous, next) ->
            assertTrue(next.position - next.width / 2 - (previous.position + previous.width / 2) >= 8f)
        }
    }

    @Test fun keepsDenseEndpointLabelsApartWithoutRemovingObservations() {
        val labels = List(30) { index -> "Sep ${index + 1}" }
        val ticks = categoryTicks(labels, evenPositions(labels.size, 44f, 596f))

        assertEquals(0, ticks.first().index)
        assertEquals(29, ticks.last().index)
        assertFalse(ticks.any { it.index == 28 })
        assertTrue(ticks.size < labels.size)
        assertEquals(listOf(0, 3, 6, 9, 12, 15, 18, 21, 24, 29), ticks.map { it.index })
        assertNoCollisions(ticks)
    }

    @Test fun centresEveryLabelOnItsBandAndCullsOnlyRealCollisions() {
        val labels = listOf("Opening", "New sales", "Expansion", "Refunds", "Operating", "Fees", "Closing")
        val band = 528f / 7
        val positions = labels.indices.map { index -> 88 + band * (index + 0.5f) }
        val ticks = categoryTicks(labels, positions, 0f..640f)

        assertEquals(labels.indices.toList(), ticks.map { it.index })
        assertEquals(positions, ticks.map { it.position })
    }

    @Test fun movesEdgeLabelsInwardOnlyAsFarAsTheBoundsRequire() {
        val widths = listOf(24f, 84f)
        val ticks = lumenChartCategoryTicks(2, 8f, 0f..640f, { index -> listOf(8f, 632f)[index] }, { index -> widths[index] })

        assertEquals(12f, ticks[0].position, 0f)
        assertEquals(598f, ticks[1].position, 0f)
        assertEquals(50f, lumenChartCategoryTicks(1, 8f, Float.NaN..0f, { 50f }, { 21f }).single().position, 0f)
    }

    @Test fun thinsDenseLabelsToAnEvenStrideAndKeepsTheFinalObservation() {
        val labels = List(60) { index -> "D" + (index + 1).toString().padStart(2, '0') }
        val indexes = categoryTicks(labels, evenPositions(labels.size, 0f, 600f)).map { it.index }
        val strides = indexes.drop(1).dropLast(1).mapIndexed { position, index -> index - indexes[position] }

        assertEquals(0, indexes.first())
        assertEquals(59, indexes.last())
        assertEquals(1, strides.toSet().size)
        assertEquals((0..54 step 3).toList() + 59, indexes)
    }

    @Test fun selectsLabelsForAdversariallyLongAxesInBoundedTime() {
        val labels = List(100_000) { index -> "Label $index" }
        val started = System.nanoTime()
        val ticks = categoryTicks(labels, evenPositions(labels.size, 0f, 1_000f))

        assertTrue(System.nanoTime() - started < 2_000_000_000L)
        assertEquals(0, ticks.first().index)
        assertTrue(ticks.size in 2 until 40)
        assertTrue(categoryTicks(emptyList(), emptyList()).isEmpty())
    }

    @Test fun formatsDefaultValuesWithLocaleGroupingAndAtMostTwoTrimmedDecimals() {
        assertEquals("1,200", lumenFormatChartValue(1_200.0, Locale.US))
        assertEquals("88", lumenFormatChartValue(88.0, Locale.US))
        assertEquals("35.5", lumenFormatChartValue(35.5, Locale.US))
        assertEquals("35.46", lumenFormatChartValue(35.456, Locale.US))
        assertEquals("0.5", lumenFormatChartValue(0.5, Locale.US))
        assertEquals("-1,234.5", lumenFormatChartValue(-1_234.5, Locale.US))
        assertEquals("1,000,000,000", lumenFormatChartValue(1e9, Locale.US))
        assertEquals("100,000,000,000,000,000,000", lumenFormatChartValue(1e20, Locale.US))
        // Halves round away from zero, and a value that rounds to zero never shows a sign.
        assertEquals("0.13", lumenFormatChartValue(0.125, Locale.US))
        assertEquals("-0.13", lumenFormatChartValue(-0.125, Locale.US))
        assertEquals("0", lumenFormatChartValue(-0.001, Locale.US))
        assertEquals("0", lumenFormatChartValue(-0.0, Locale.US))
        assertEquals("∞", lumenFormatChartValue(Double.POSITIVE_INFINITY, Locale.US))
        assertEquals("-∞", lumenFormatChartValue(Double.NEGATIVE_INFINITY, Locale.US))
        assertEquals("NaN", lumenFormatChartValue(Double.NaN, Locale.US))
        assertEquals("1.200,5", lumenFormatChartValue(1_200.5, Locale.GERMANY))
        // The default formatter is still the identity value axes replace with the tick formatter.
        assertTrue(LumenChartLabels().formatValue === lumenDefaultChartValueFormat)
    }
}
