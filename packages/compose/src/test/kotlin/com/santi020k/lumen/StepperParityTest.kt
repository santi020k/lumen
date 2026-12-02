package com.santi020k.lumen
import org.junit.Assert.*
import org.junit.Test
class StepperParityTest {
    @Test fun controlledBoundaries() {
        fun states(current: Int) = (0..2).map { resolveLumenStepState(it, current, 3) }
        assertEquals(listOf(LumenStepState.Current, LumenStepState.Upcoming, LumenStepState.Upcoming), states(0))
        assertEquals(listOf(LumenStepState.Complete, LumenStepState.Current, LumenStepState.Upcoming), states(1))
        assertEquals(List(3) { LumenStepState.Complete }, states(3))
        assertEquals(states(3), states(Int.MAX_VALUE))
        assertEquals(states(0), states(Int.MIN_VALUE))
    }
    @Test fun stableIDs() {
        assertTrue(isLumenStepItemsValid(emptyList()))
        assertTrue(isLumenStepItemsValid(listOf(LumenStepItem("one", "Uno"), LumenStepItem("two", "Dos"))))
        assertFalse(isLumenStepItemsValid(listOf(LumenStepItem("same", "Uno"), LumenStepItem("same", "Dos"))))
        assertFalse(isLumenStepItemsValid(listOf(LumenStepItem(" \n", "Uno"))))
    }
    @Test fun markerStylesFollowTheWebStates() {
        val colors = LumenColors.Light
        val upcoming = lumenStepMarkerStyle(colors, LumenStepState.Upcoming)
        assertEquals(LumenStepMarkerStyle(colors.surface, colors.line, colors.inkMuted, null, false), upcoming)
        val current = lumenStepMarkerStyle(colors, LumenStepState.Current)
        assertEquals(colors.brandSoft, current.fill)
        assertEquals(colors.brand, current.border)
        assertEquals(colors.brand, current.content)
        assertEquals(colors.brand.copy(alpha = 0.1f), current.ring)
        assertFalse(current.showsCheck)
        val complete = lumenStepMarkerStyle(colors, LumenStepState.Complete)
        assertEquals(LumenStepMarkerStyle(colors.brand, colors.brand, colors.onBrand, null, true), complete)
        for (state in LumenStepState.entries) {
            assertEquals(state == LumenStepState.Current, lumenStepMarkerStyle(LumenColors.Dark, state).ring != null)
        }
    }
    @Test fun titlesAndConnectorsFollowProgress() {
        val colors = LumenColors.Dark
        assertEquals(colors.inkMuted, lumenStepTitleColor(colors, LumenStepState.Upcoming))
        assertEquals(colors.inkSoft, lumenStepTitleColor(colors, LumenStepState.Complete))
        assertEquals(colors.ink, lumenStepTitleColor(colors, LumenStepState.Current))
        assertEquals(colors.brand, lumenStepConnectorColor(colors, LumenStepState.Complete))
        assertEquals(colors.line, lumenStepConnectorColor(colors, LumenStepState.Current))
        assertEquals(colors.line, lumenStepConnectorColor(colors, LumenStepState.Upcoming))
    }
}
