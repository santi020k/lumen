package com.santi020k.lumen

import androidx.compose.ui.input.key.Key
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class ImageComparisonControlsTest {
    @Test
    fun dragPositionFollowsTheLeadingEdge() {
        assertEquals(0.25f, lumenComparisonPositionAt(75f, 300f, rtl = false), 0.00001f)
        assertEquals(0.75f, lumenComparisonPositionAt(75f, 300f, rtl = true), 0.00001f)
        assertEquals(0f, lumenComparisonPositionAt(-40f, 300f, rtl = false), 0.00001f)
        assertEquals(1f, lumenComparisonPositionAt(900f, 300f, rtl = false), 0.00001f)
        assertEquals(0.5f, lumenComparisonPositionAt(Float.NaN, 300f, rtl = false), 0.00001f)
        assertEquals(0.5f, lumenComparisonPositionAt(10f, 0f, rtl = false), 0.00001f)
    }

    @Test
    fun arrowKeysFollowTheDisplayedDivider() {
        assertEquals(true, lumenComparisonArrowIncreases(Key.DirectionRight, rtl = false))
        assertEquals(false, lumenComparisonArrowIncreases(Key.DirectionRight, rtl = true))
        assertEquals(false, lumenComparisonArrowIncreases(Key.DirectionLeft, rtl = false))
        assertEquals(true, lumenComparisonArrowIncreases(Key.DirectionLeft, rtl = true))
        assertEquals(true, lumenComparisonArrowIncreases(Key.DirectionUp, rtl = true))
        assertEquals(false, lumenComparisonArrowIncreases(Key.DirectionDown, rtl = false))
        assertNull(lumenComparisonArrowIncreases(Key.Enter, rtl = false))
    }

    @Test
    fun dragAndAdjustmentsCompleteOneEditEach() {
        val completed = mutableListOf<Pair<Float, Float>>()
        val editing = LumenComparisonEditing().apply {
            position = 0.5f
            onValueChange = { position = it }
            onEditingCompleted = { start, end -> completed += start to end }
        }
        editing.change(0.6f)
        editing.change(0.8f)
        editing.finish()
        editing.adjust(0.8f + LumenComparisonAdjustmentStep)
        editing.adjust(2f)
        editing.adjust(1f)
        assertEquals(listOf(0.5f to 0.8f, 0.8f to 0.85f, 0.85f to 1f), completed)
    }

    @Test
    fun overlayLabelsStayLegible() {
        assertEquals(0.88f, LumenComparisonOverlayLabelAlpha, 0.00001f)
        assertEquals(0.01f, LumenComparisonKeyStep, 0.00001f)
        assertEquals(0.05f, LumenComparisonAdjustmentStep, 0.00001f)
    }
}
