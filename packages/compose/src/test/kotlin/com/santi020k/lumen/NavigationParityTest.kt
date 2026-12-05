package com.santi020k.lumen

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class NavigationParityTest {
    private val light = LumenColors.Light

    @Test
    fun treeIndentsTwentyDpPerLevelAndClampsDepth() {
        assertEquals(0.dp, lumenTreeIndent(0))
        assertEquals(20.dp, lumenTreeIndent(1))
        assertEquals(60.dp, lumenTreeIndent(3))
        assertEquals(160.dp, lumenTreeIndent(8))
        assertEquals(160.dp, lumenTreeIndent(20_000))
        assertEquals(0.dp, lumenTreeIndent(-1))
    }

    @Test
    fun treeGuidesRunUnderEachAncestorChevron() {
        assertTrue(lumenTreeGuideOffsets(0).isEmpty())
        assertEquals(listOf(15.dp), lumenTreeGuideOffsets(1))
        assertEquals(listOf(15.dp, 35.dp, 55.dp), lumenTreeGuideOffsets(3))
        assertEquals(LumenTreeMetrics.MaxIndentDepth, lumenTreeGuideOffsets(Int.MAX_VALUE).size)
        assertTrue(lumenTreeGuideOffsets(Int.MIN_VALUE).isEmpty())
        // Every guide sits inside the indent it belongs to.
        for (depth in 1..LumenTreeMetrics.MaxIndentDepth) {
            assertTrue(lumenTreeGuideOffsets(depth).last() < lumenTreeIndent(depth))
        }
    }

    @Test
    fun treeChevronTurnsDownWhenExpandedAndMirrorsWhenCollapsedInRtl() {
        assertEquals(0f, lumenTreeChevronRotation(expanded = false, rtl = false))
        assertEquals(180f, lumenTreeChevronRotation(expanded = false, rtl = true))
        assertEquals(90f, lumenTreeChevronRotation(expanded = true, rtl = false))
        assertEquals(90f, lumenTreeChevronRotation(expanded = true, rtl = true))
    }

    @Test
    fun treeRowTextSeparatesLeavesParentsSelectionAndDisabledRows() {
        val regular = LumenTypography.RegularWeight
        val medium = LumenTypography.MediumWeight
        assertEquals(LumenTreeRowText(light.inkSoft, regular), lumenTreeRowText(light, false, false, false, false))
        assertEquals(LumenTreeRowText(light.ink, medium), lumenTreeRowText(light, true, false, false, false))
        assertEquals(LumenTreeRowText(light.ink, medium), lumenTreeRowText(light, false, true, false, false))
        assertEquals(LumenTreeRowText(light.ink, regular), lumenTreeRowText(light, false, false, true, false))
        assertEquals(LumenTreeRowText(light.inkMuted, regular), lumenTreeRowText(light, false, true, true, true))
        assertEquals(LumenTreeRowText(light.inkMuted, medium), lumenTreeRowText(light, true, false, false, true))
    }

    @Test
    fun quietFillPrefersSelectionOverPress() {
        assertEquals(Color.Transparent, lumenQuietFill(light, selected = false, pressed = false))
        assertEquals(light.surfaceMuted, lumenQuietFill(light, selected = false, pressed = true))
        assertEquals(light.brandSoft, lumenQuietFill(light, selected = true, pressed = false))
        assertEquals(light.brandSoft, lumenQuietFill(light, selected = true, pressed = true))
    }

    @Test
    fun timelineRailRunsFromThisDotCenterIntoTheNextDot() {
        assertEquals(11f..111f, lumenTimelineRailSpan(itemHeight = 100f, dotTop = 5f, dotSize = 12f))
        assertEquals(11f..11f, lumenTimelineRailSpan(itemHeight = 0f, dotTop = 5f, dotSize = 12f))
        assertEquals(11f..11f, lumenTimelineRailSpan(itemHeight = -4f, dotTop = 5f, dotSize = 12f))
    }

    @Test
    fun segmentedSelectionLiftIsATwelvePercentInkHairlineShadow() {
        val shadow = lumenSegmentedSelectedShadow(light)
        assertEquals(LumenShadowToken(light.ink, 0.12f, 0.dp, 1.dp, 2.dp, 0.dp), shadow)
        assertEquals(LumenShadowToken(light.ink, 0.12f, 0.dp, 0.5.dp, 1.dp, 0.dp), shadow.scaled(0.5f))
    }

    @Test
    fun segmentedTrackHugsNaturalWidthsWhenTheyFit() {
        assertEquals(listOf(80, 120, 60), lumenSegmentedWidths(listOf(80, 120, 60), available = 400, spacing = 3, fill = false))
        assertEquals(listOf(80, 120, 60), lumenSegmentedWidths(listOf(80, 120, 60), available = 266, spacing = 3, fill = false))
        assertEquals(listOf(80, 120), lumenSegmentedWidths(listOf(80, 120), available = Int.MAX_VALUE, spacing = 3, fill = false))
        assertTrue(lumenSegmentedWidths(emptyList(), available = 400, spacing = 3, fill = false).isEmpty())
    }

    @Test
    fun overflowingSegmentsNarrowOnlyTheWidestToACommonCap() {
        // 194 px after two gaps: the 40 px segment keeps its width, and the other two share 154 px.
        assertEquals(listOf(40, 77, 77), lumenSegmentedWidths(listOf(40, 120, 90), available = 200, spacing = 3, fill = false))
        val widths = lumenSegmentedWidths(listOf(300, 300, 300), available = 150, spacing = 3, fill = false)
        assertEquals(listOf(48, 48, 48), widths)
        assertTrue(widths.sum() + 6 <= 150)
        assertEquals(listOf(0, 0), lumenSegmentedWidths(listOf(50, 50), available = 2, spacing = 3, fill = false))
    }

    @Test
    fun filledSegmentedTrackSharesTheWidthEquallyToThePixel() {
        assertEquals(listOf(98, 98, 98), lumenSegmentedWidths(listOf(10, 200, 40), available = 300, spacing = 3, fill = true))
        val widths = lumenSegmentedWidths(listOf(0, 0, 0), available = 301, spacing = 3, fill = true)
        assertEquals(listOf(99, 98, 98), widths)
        assertEquals(301, widths.sum() + 6)
        assertEquals(listOf(0, 0), lumenSegmentedWidths(listOf(0, 0), available = 1, spacing = 3, fill = true))
    }

    @Test
    fun tabsUseSemiboldInsteadOfJumpingToBold() {
        assertEquals(600, LumenTabLabelWeight)
        assertEquals(36.dp, LumenTabMinHeight)
        assertTrue(LumenMinTouchTarget >= 48.dp)
    }
}
