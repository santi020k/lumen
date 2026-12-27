package com.santi020k.lumen

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class PrecisionSliderTest {
    @Test
    fun neutralFractionNeedsAnInRangeValue() {
        assertEquals(0.5f, lumenSliderNeutralFraction(0f, -2f..2f))
        assertNull(lumenSliderNeutralFraction(null, -2f..2f))
        assertNull(lumenSliderNeutralFraction(3f, -2f..2f))
        assertNull(lumenSliderNeutralFraction(Float.NaN, -2f..2f))
        assertNull(lumenSliderNeutralFraction(1f, 1f..1f))
    }

    @Test
    fun activeSegmentFillsFromTheNeutralMarker() {
        assertEquals(0f..0.7f, lumenSliderActiveSpan(0.7f, null))
        assertEquals(0.2f..0.5f, lumenSliderActiveSpan(0.2f, 0.5f))
        assertEquals(0.5f..0.8f, lumenSliderActiveSpan(0.8f, 0.5f))
    }

    @Test
    fun resetUsesTheExplicitNeutralOrRangeStart() {
        assertEquals(1f, lumenSliderResetValue(1f, 0f, -2f..2f), 0.00001f)
        assertEquals(0f, lumenSliderResetValue(null, 0f, -2f..2f), 0.00001f)
        assertEquals(-2f, lumenSliderResetValue(null, null, -2f..2f), 0.00001f)
        assertEquals(0.5f, lumenSliderResetValue(Float.NaN, 0.5f, -2f..2f), 0.00001f)
        assertEquals(2f, lumenSliderResetValue(9f, null, -2f..2f), 0.00001f)
    }

    @Test
    fun detentsAreFiniteSortedUniqueAndInRange() {
        assertEquals(listOf(0f, 1f), lumenSliderDetents(listOf(1f, Float.NaN, -5f, 0f, 1f, Float.POSITIVE_INFINITY), -2f..2f))
    }

    @Test
    fun detentFiresOnReachingOrCrossingButNotLeaving() {
        val detents = listOf(0f, 1f)
        assertEquals(0f, lumenSliderCrossedDetent(-0.4f, 0.3f, detents))
        assertEquals(0f, lumenSliderCrossedDetent(-0.4f, 0f, detents))
        assertEquals(1f, lumenSliderCrossedDetent(1.4f, 0.6f, detents))
        assertNull(lumenSliderCrossedDetent(0f, 0.2f, detents))
        assertNull(lumenSliderCrossedDetent(0.2f, 0.6f, detents))
        assertNull(lumenSliderCrossedDetent(Float.NaN, 0.2f, detents))
    }

    @Test
    fun continuousValuesSnapNearADetent() {
        assertEquals(0f, lumenSliderSnapped(0.03f, listOf(0f), -2f..2f, 0), 0.00001f)
        assertEquals(0.05f, lumenSliderSnapped(0.05f, listOf(0f), -2f..2f, 0), 0.00001f)
        assertEquals(0.03f, lumenSliderSnapped(0.03f, listOf(0f), -2f..2f, 10), 0.00001f)
        assertEquals(0.03f, lumenSliderSnapped(0.03f, emptyList(), -2f..2f, 0), 0.00001f)
    }

    @Test
    fun sessionReportsOneChangePerEdit() {
        val session = LumenSliderEditSession()
        assertNull(session.finish())
        session.change(0.2f, 0.3f)
        session.change(0.3f, 0.9f)
        assertTrue(session.isEditing)
        assertEquals(0.2f to 0.9f, session.finish())
        assertFalse(session.isEditing)
        session.change(0.5f, 0.5f)
        assertNull(session.finish())
    }

    @Test
    fun editingSnapsTicksAndCompletesOnce() {
        val values = mutableListOf<Float>()
        val completed = mutableListOf<Pair<Float, Float>>()
        var ticks = 0
        val editing = LumenSliderEditing().apply {
            value = -0.5f
            range = -2f..2f
            precision = LumenSliderPrecision(neutralValue = 0f, hapticDetents = emptyList())
            onValueChange = { values += it }
            onEditingCompleted = { start, end -> completed += start to end }
            onDetent = { ticks++ }
        }
        editing.change(-0.2f)
        editing.change(0.02f)
        editing.change(0.5f)
        editing.finish()
        assertEquals(listOf(-0.2f, 0f, 0.5f), values)
        assertEquals(1, ticks)
        assertEquals(listOf(-0.5f to 0.5f), completed)
    }

    @Test
    fun resetRecordsOneChangeAndSeparateDragsStayIndependent() {
        val completed = mutableListOf<Pair<Float, Float>>()
        val editing = LumenSliderEditing().apply {
            value = 0.4f
            range = -2f..2f
            precision = LumenSliderPrecision(neutralValue = 0f, resettable = true)
            onValueChange = { value = it }
            onEditingCompleted = { start, end -> completed += start to end }
        }
        editing.change(1.5f)
        editing.finish()
        assertEquals(listOf(0.4f to 1.5f), completed)
        editing.reset()
        editing.finish()
        assertEquals(0f, editing.value, 0.00001f)
        assertEquals(listOf(0.4f to 1.5f, 1.5f to 0f), completed)
    }

    @Test
    fun resetIsIgnoredWhenDisabledOrNotResettable() {
        val completed = mutableListOf<Pair<Float, Float>>()
        val editing = LumenSliderEditing().apply {
            value = 0.4f
            precision = LumenSliderPrecision(neutralValue = 0f)
            onEditingCompleted = { start, end -> completed += start to end }
        }
        editing.reset()
        editing.precision = LumenSliderPrecision(resettable = true)
        editing.enabled = false
        editing.reset()
        assertTrue(completed.isEmpty())
    }

    @Test
    fun doubleTapRequiresTapsWithinSlop() {
        assertTrue(lumenIsTap(androidx.compose.ui.geometry.Offset(10f, 10f), androidx.compose.ui.geometry.Offset(13f, 10f), 8f))
        assertFalse(lumenIsTap(androidx.compose.ui.geometry.Offset(10f, 10f), androidx.compose.ui.geometry.Offset(40f, 10f), 8f))
    }
}
