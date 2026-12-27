package com.santi020k.lumen

import org.junit.Assert.*
import org.junit.Test

class GaugeTest {
    @Test fun gaugeSizesAndDecimalValues() {
        assertEquals(listOf(72, 108, 144), LumenGaugeSize.entries.map { it.diameter })
        assertEquals(0.85f, lumenGaugeArcs(8.5f / 10f, null).single().filledEnd, 0.0001f)
    }

    @Test fun segmentedGaugesRetainPartialFillAndGaps() {
        val arcs = lumenGaugeArcs(0.5f, 5)
        assertEquals(5, arcs.size)
        assertEquals(arcs[0].end, arcs[0].filledEnd, 0f)
        assertEquals(0.5f, arcs[2].filledEnd, 0f)
        assertEquals(arcs[3].start, arcs[3].filledEnd, 0f)
        assertTrue(arcs[1].start > arcs[0].end)
    }
    @Test fun invalidCountsFallBackAndUnsafeValuesClamp() {
        for (count in listOf(null, -1, 0, 1, 25)) {
            assertEquals(listOf(LumenGaugeArc(0f, 1f, 0.5f)), lumenGaugeArcs(0.5f, count))
        }
        assertTrue(lumenGaugeArcs(Float.NaN, 24).all { it.filledEnd == it.start })
        assertTrue(lumenGaugeArcs(-1f, 2).all { it.filledEnd == it.start })
        assertTrue(lumenGaugeArcs(2f, 24).all { it.filledEnd == it.end })
    }
}
