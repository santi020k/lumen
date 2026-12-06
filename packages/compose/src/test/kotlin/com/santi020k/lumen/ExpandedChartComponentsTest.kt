package com.santi020k.lumen

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.util.Locale

class ExpandedChartComponentsTest {
    @Test fun calendarKeepsUtcLeapDaysAndMissingDates() {
        val model = lumenCalendarModel(listOf(LumenCalendarHeatmapDatum("2024-02-29", 0.0)), "2024-02-28", "2024-03-01", 1, null)
        assertTrue(model.valid)
        assertEquals(listOf("2024-02-28", "2024-02-29", "2024-03-01"), model.cells.map { it.date })
        assertNull(model.cells.first().value)
        assertEquals(0.0, model.cells[1].value)
        assertEquals(2, model.cells.first().day)
        assertNull(lumenParseCalendarDate("2023-02-29"))
        assertNull(lumenParseCalendarDate("0000-01-01"))
        assertNotNull(lumenParseCalendarDate("1500-02-28"))
        assertNull(lumenParseCalendarDate("1500-02-29"))
    }
    @Test fun calendarRejectsDuplicateOutOfRangeAndTooLongRanges() {
        val row = LumenCalendarHeatmapDatum("2024-01-01", 1.0)
        assertFalse(lumenCalendarModel(listOf(row, row), row.date, row.date, 0, null).valid)
        assertFalse(lumenCalendarModel(listOf(row), "2024-02-01", "2024-02-02", 0, null).valid)
        assertFalse(lumenCalendarModel(listOf(row.copy(value = Double.NaN)), row.date, row.date, 0, null).valid)
        assertFalse(lumenCalendarModel(emptyList(), "2020-01-01", "2031-01-01", 0, null).valid)
        assertFalse(lumenCalendarModel(emptyList(), row.date, row.date, 2, null).valid)
    }
    @Test fun funnelPreservesZeroMissingAndOrderedStages() {
        val row = LumenFunnelDatum("a", "A", 0.0)
        assertTrue(lumenFunnelValid(listOf(row, row.copy(id = "b", value = null), row.copy(id = "c", value = 10.0))))
        assertFalse(lumenFunnelValid(listOf(row, row)))
        assertFalse(lumenFunnelValid(listOf(row.copy(value = -1.0))))
        assertFalse(lumenFunnelValid(listOf(row.copy(value = Double.POSITIVE_INFINITY))))
    }
    @Test fun boxesValidateOrderedStatisticsAndEncloseOutliers() {
        val row = LumenBoxPlotDatum("a", "A", -10.0, -2.0, 0.0, 4.0, 10.0, listOf(-20.0, 30.0))
        // The automatic domain shares core's nice axis; a supplied one stays exact.
        val nice = lumenChartNiceDomain(LumenChartDomain(-20.0, 30.0))
        assertEquals(nice.minimum..nice.maximum, lumenBoxPlotModel(listOf(row), null).domain)
        assertEquals(5.0, LumenBoxPlotTickCount, 0.0)
        assertEquals(-25.0..35.0, lumenBoxPlotModel(listOf(row), -25.0..35.0).domain)
        assertFalse(lumenBoxPlotModel(listOf(row.copy(q1 = 8.0)), null).valid)
        assertFalse(lumenBoxPlotModel(listOf(row.copy(median = null)), null).valid)
        assertFalse(lumenBoxPlotModel(listOf(row), -10.0..20.0).valid)
        val missing = LumenBoxPlotDatum("b", "B", null, null, null, null, null)
        assertTrue(lumenBoxPlotModel(listOf(missing), null).valid)
        assertFalse(lumenBoxPlotModel(listOf(missing.copy(outliers = listOf(1.0))), null).valid)
        assertFalse(lumenBoxPlotModel(listOf(row, row), null).valid)
    }
    @Test fun calendarRampStartsAtTheFloorAndLegendSamplesItInFourSteps() {
        assertEquals(0.15f, lumenCalendarHeatmapOpacity(0f), 1e-6f)
        assertEquals(1f, lumenCalendarHeatmapOpacity(1f), 1e-6f)
        assertEquals(0.15f, lumenCalendarHeatmapOpacity(-1f), 1e-6f)
        val expected = listOf(0.15f, 0.3625f, 0.575f, 0.7875f, 1f)
        assertEquals(expected.size, lumenCalendarHeatmapLegendOpacities.size)
        expected.zip(lumenCalendarHeatmapLegendOpacities).forEach { (step, opacity) -> assertEquals(step, opacity, 1e-6f) }
    }
    @Test fun boxAxisUsesTheSameFiveTickTargetAsCore() {
        val row = LumenBoxPlotDatum("a", "A", 43.0, 75.0, 100.0, 150.0, 187.0)
        val automatic = lumenBoxPlotModel(listOf(row), null)
        assertEquals(0.0..200.0, automatic.domain)
        assertEquals(listOf(0.0, 50.0, 100.0, 150.0, 200.0),
            lumenChartTicks(LumenChartDomain(automatic.domain.start, automatic.domain.endInclusive)))
        assertEquals(43.0..187.0, lumenBoxPlotModel(listOf(row), 43.0..187.0).domain)
    }

    @Test fun domainsKeepExtremeFiniteAndConstantValuesSafe() {
        val model = lumenExpandedDomain(listOf(-Double.MAX_VALUE, Double.MAX_VALUE), null)
        assertTrue(model.valid)
        assertEquals(0.5f, lumenChartRatio(0.0, model.domain), 0f)
        assertTrue(lumenExpandedDomain(listOf(Double.MAX_VALUE), null).valid)
        assertTrue(lumenExpandedDomain(listOf(0.0), null).valid)
    }

    @Test fun calendarMonthLabelsMarkEachMonthOnceAtItsFirstWeek() {
        val model = lumenCalendarModel(emptyList(), "2026-01-01", "2026-03-31", 0, null)
        val labels = lumenCalendarMonthLabels(model, Locale.US)
        assertEquals(listOf("Jan", "Feb", "Mar"), labels.map { it.text })
        // 1 January 2026 is a Thursday; 1 February and 1 March are Sundays that open weeks 5 and 9.
        assertEquals(listOf(0, 5, 9), labels.map { it.week })
        assertEquals(listOf("ene", "feb", "mar"), lumenCalendarMonthLabels(model, Locale.forLanguageTag("es")).map { it.text.lowercase(Locale.ROOT).trimEnd('.') })
    }

    @Test fun calendarCellsGrowToFillTheWidthWithinBounds() {
        assertEquals(20f, lumenCalendarHeatmapCellSize(260f, 13, 12f, 32f))
        assertEquals(32f, lumenCalendarHeatmapCellSize(400f, 5, 12f, 32f))
        assertEquals(12f, lumenCalendarHeatmapCellSize(300f, 53, 12f, 32f))
        assertEquals(12f, lumenCalendarHeatmapCellSize(300f, 0, 12f, 32f))
    }
}
