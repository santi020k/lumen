package com.santi020k.lumen

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class ControlAppearancesTest {
    private val palettes = listOf(LumenColors.Light, LumenColors.Dark)

    @Test fun defaultsAreTheFirstAppearance() {
        assertEquals(LumenCheckboxAppearance.Solid, LumenCheckboxAppearance.entries.first())
        assertEquals(LumenRadioAppearance.Ring, LumenRadioAppearance.entries.first())
        assertEquals(LumenTabsAppearance.Track, LumenTabsAppearance.entries.first())
        assertEquals(LumenSegmentedControlAppearance.Standard, LumenSegmentedControlAppearance.entries.first())
        assertEquals(LumenToggleAppearance.Standard, LumenToggleAppearance.entries.first())
        assertEquals(LumenToggleGroupAppearance.Connected, LumenToggleGroupAppearance.entries.first())
        assertEquals(LumenSliderAppearance.Continuous, LumenSliderAppearance.entries.first())
        assertEquals(LumenRatingAppearance.Stars, LumenRatingAppearance.entries.first())
        assertEquals(LumenTextFieldAppearance.Outlined, LumenTextFieldAppearance.entries.first())
    }

    @Test fun checkboxesDrawTheEmptyBoxInMutedInk() {
        for (colors in palettes) {
            for (appearance in LumenCheckboxAppearance.entries) {
                assertEquals(colors.inkMuted, lumenCheckboxPaint(colors, appearance).uncheckedBorder)
            }
            val solid = lumenCheckboxPaint(colors, LumenCheckboxAppearance.Solid)
            assertEquals(colors.brandSolid, solid.checkedBox)
            assertEquals(colors.onBrand, solid.checkmark)
            val tinted = lumenCheckboxPaint(colors, LumenCheckboxAppearance.Tinted)
            assertEquals(colors.brandSoft, tinted.checkedBox)
            assertEquals(colors.brand, tinted.checkmark)
            val outlined = lumenCheckboxPaint(colors, LumenCheckboxAppearance.Outlined)
            assertEquals(Color.Transparent, outlined.checkedBox)
            assertEquals(colors.brandSolid, outlined.checkedBorder)
            assertEquals(colors.brandSolid, outlined.checkmark)
        }
    }

    @Test fun newCheckboxAppearancesKeepTheSolidPaintAndPickTheirShape() {
        for (colors in palettes) {
            val solid = lumenCheckboxPaint(colors, LumenCheckboxAppearance.Solid)
            for (appearance in listOf(LumenCheckboxAppearance.Rounded, LumenCheckboxAppearance.Circular,
                LumenCheckboxAppearance.Card, LumenCheckboxAppearance.Descriptive)) {
                assertEquals(solid, lumenCheckboxPaint(colors, appearance))
            }
        }
        assertEquals(LumenCheckboxShape.Rounded, lumenCheckboxShape(LumenCheckboxAppearance.Rounded))
        assertEquals(LumenCheckboxShape.Circle, lumenCheckboxShape(LumenCheckboxAppearance.Circular))
        for (appearance in listOf(LumenCheckboxAppearance.Solid, LumenCheckboxAppearance.Tinted, LumenCheckboxAppearance.Outlined,
            LumenCheckboxAppearance.Compact, LumenCheckboxAppearance.Card, LumenCheckboxAppearance.Descriptive)) {
            assertEquals(LumenCheckboxShape.Square, lumenCheckboxShape(appearance))
        }
    }

    @Test fun radioAppearancesFrameAndWrapOnlyWhereTheyShould() {
        assertEquals(setOf(LumenRadioAppearance.Row, LumenRadioAppearance.Tile, LumenRadioAppearance.Icon),
            LumenRadioAppearance.entries.filter(::lumenRadioIsFramed).toSet())
        assertEquals(setOf(LumenRadioAppearance.Tile, LumenRadioAppearance.Icon, LumenRadioAppearance.Horizontal),
            LumenRadioAppearance.entries.filter(::lumenRadioIsWrapping).toSet())
    }

    @Test fun radiosDrawTheEmptyRingInSoftInkAndTintTheSelectedRow() {
        for (colors in palettes) {
            for (appearance in LumenRadioAppearance.entries) {
                val paint = lumenRadioPaint(colors, appearance)
                assertEquals(colors.brandSolid, paint.selected)
                assertEquals(colors.inkSoft, paint.unselected)
            }
            assertEquals(colors.onBrand, lumenRadioPaint(colors, LumenRadioAppearance.Solid).dot)
            assertEquals(colors.brandSoft, lumenRadioRowPaint(colors, selected = true).fill)
            assertEquals(Color.Transparent, lumenRadioRowPaint(colors, selected = false).fill)
            assertEquals(colors.line, lumenRadioRowPaint(colors, selected = false).border)
        }
    }

    @Test fun tabsKeepTheTrackLookAndMarkTheOtherAppearances() {
        val colors = LumenColors.Light
        assertEquals(LumenTabPaint(colors.surface, colors.ink, Color.Transparent), lumenTabPaint(colors, LumenTabsAppearance.Track, true))
        assertEquals(LumenTabPaint(Color.Transparent, colors.inkSoft, Color.Transparent), lumenTabPaint(colors, LumenTabsAppearance.Track, false))
        assertEquals(colors.ink, lumenTabPaint(colors, LumenTabsAppearance.Track, false, pressed = true).text)
        assertEquals(colors.brand, lumenTabPaint(colors, LumenTabsAppearance.Underline, true).indicator)
        assertEquals(Color.Transparent, lumenTabPaint(colors, LumenTabsAppearance.Underline, false).indicator)
        assertEquals(Color.Transparent, lumenTabPaint(colors, LumenTabsAppearance.Underline, true).fill)
        val pill = lumenTabPaint(colors, LumenTabsAppearance.Pill, true)
        assertEquals(colors.brandSoft, pill.fill)
        assertEquals(colors.brand, pill.text)
        assertEquals(colors.brand.copy(alpha = LumenTabPillBorderAlpha), pill.border)
        assertEquals(Color.Transparent, lumenTabPaint(colors, LumenTabsAppearance.Pill, false).border)
        assertEquals(Color.Transparent, lumenTabPaint(colors, LumenTabsAppearance.Track, true).border)
    }

    @Test fun tabStylesKeepLabelsAndNameIconOnlyAndBadgedTabs() {
        val icons = mapOf("inbox" to LumenChromeIcons.ChevronDown)
        assertEquals(LumenTabsStyle(LumenTabsAppearance.Track), LumenTabsStyle())
        // Icon-only hides a label only when there is an icon to show instead.
        assertTrue(lumenTabShowsLabel(LumenTabsStyle(icons = icons), "inbox"))
        assertFalse(lumenTabShowsLabel(LumenTabsStyle(icons = icons, iconOnly = true), "inbox"))
        assertTrue(lumenTabShowsLabel(LumenTabsStyle(icons = icons, iconOnly = true), "archive"))
        assertEquals("Inbox", lumenTabAccessibleName("Inbox", null))
        assertEquals("Inbox", lumenTabAccessibleName("Inbox", " "))
        assertEquals("Inbox, 3", lumenTabAccessibleName("Inbox", "3"))
        val colors = LumenColors.Light
        assertEquals(LumenTabBadgePaint(colors.brandSolid, colors.onBrand), lumenTabBadgePaint(colors, selected = true))
        assertEquals(LumenTabBadgePaint(colors.surfaceStrong, colors.ink), lumenTabBadgePaint(colors, selected = false))
    }

    @Test fun overflowingTabListsCueOnlyTheEdgesThatScroll() {
        assertEquals(LumenOverflowCue(start = false, end = false), lumenOverflowCue(canScrollBackward = false, canScrollForward = false))
        assertEquals(LumenOverflowCue(start = false, end = true), lumenOverflowCue(canScrollBackward = false, canScrollForward = true))
        assertEquals(LumenOverflowCue(start = true, end = true), lumenOverflowCue(canScrollBackward = true, canScrollForward = true))
        assertEquals(LumenOverflowCue(start = true, end = false), lumenOverflowCue(canScrollBackward = true, canScrollForward = false))
    }

    @Test fun numberedRatingsFillOnlyTheChosenNumber() {
        assertEquals(listOf(3), (1..5).filter { lumenRatingIsActive(LumenRatingAppearance.Numbers, it, 3) })
        assertEquals(listOf(1, 2, 3), (1..5).filter { lumenRatingIsActive(LumenRatingAppearance.Stars, it, 3) })
        assertEquals(listOf(1, 2, 3), (1..5).filter { lumenRatingIsActive(LumenRatingAppearance.Hearts, it, 3) })
        assertEquals(emptyList<Int>(), (1..5).filter { lumenRatingIsActive(LumenRatingAppearance.Numbers, it, 0) })
    }

    @Test fun steppedSlidersReportTheStopTheThumbShows() {
        val range = 0f..100f
        assertEquals(60f, lumenSliderStepValue(63.4f, range, 9), 0.0001f)
        assertEquals(70f, lumenSliderStepValue(65f, range, 9), 0.0001f)
        assertEquals(0f, lumenSliderStepValue(-20f, range, 9), 0.0001f)
        assertEquals(100f, lumenSliderStepValue(140f, range, 9), 0.0001f)
        assertEquals(100f, lumenSliderStepValue(99.9f, range, 9), 0.0001f)
        // Continuous sliders, empty ranges and non-finite values pass through.
        assertEquals(63.4f, lumenSliderStepValue(63.4f, range, 0), 0.0001f)
        assertEquals(5f, lumenSliderStepValue(5f, 5f..5f, 4), 0.0001f)
        assertTrue(lumenSliderStepValue(Float.NaN, range, 9).isNaN())
        // A huge step count stays within the range instead of overflowing.
        val fine = lumenSliderStepValue(33.3f, range, Int.MAX_VALUE)
        assertTrue(fine in range)
    }

    @Test fun steppedSlidersRoundHalfStepsUp() {
        val range = 0f..100f
        // Half steps round up, including those half-to-even rounding would send down.
        assertEquals(10f, lumenSliderStepValue(5f, range, 9), 0.0001f)
        assertEquals(30f, lumenSliderStepValue(25f, range, 9), 0.0001f)
        assertEquals(40f, lumenSliderStepValue(35f, range, 9), 0.0001f)
        assertEquals(100f, lumenSliderStepValue(95f, range, 9), 0.0001f)
        assertEquals(60f, lumenSliderStepValue(64.99f, range, 9), 0.0001f)
        assertEquals(0f, lumenSliderStepValue(4.99f, range, 9), 0.0001f)
        // Offset and negative ranges round half steps toward the end.
        assertEquals(15f, lumenSliderStepValue(12.5f, 10f..20f, 1), 0.0001f)
        assertEquals(-5f, lumenSliderStepValue(-7.5f, -10f..10f, 3), 0.0001f)
        assertEquals(5f, lumenSliderStepValue(2.5f, -10f..10f, 3), 0.0001f)
        // Non-finite values and spans still pass through.
        assertEquals(Float.POSITIVE_INFINITY, lumenSliderStepValue(Float.POSITIVE_INFINITY, range, 9), 0f)
        assertEquals(1f, lumenSliderStepValue(1f, -Float.MAX_VALUE..Float.MAX_VALUE, 9), 0f)
        assertEquals(5f, lumenSliderStepValue(5f, 10f..0f, 4), 0f)
    }

    @Test fun insideFieldLabelsUseSoftInkForContrast() {
        for (colors in palettes) {
            assertEquals(colors.inkSoft, lumenFieldLabelColor(colors, inside = true))
            assertEquals(colors.ink, lumenFieldLabelColor(colors, inside = false))
        }
    }

    @Test fun segmentedStandardKeepsTheWebMetrics() {
        val standard = lumenSegmentedMetrics(LumenSegmentedControlAppearance.Standard)
        assertEquals(LumenSegmentedMetrics(LumenSpacing.Xs, 14.dp, 6.dp, 14.sp, 21.sp), standard)
        assertEquals(standard, lumenSegmentedMetrics(LumenSegmentedControlAppearance.Fill))
        val compact = lumenSegmentedMetrics(LumenSegmentedControlAppearance.Compact)
        assertEquals(LumenSpacing.Sm, compact.hitInset)
        assertEquals(13.sp, compact.fontSize)
    }

    @Test fun toggleGroupsFrameOnlyTheConnectedLook() {
        val colors = LumenColors.Light
        assertEquals(Color.Transparent, lumenToggleButtonBorder(colors, LumenToggleGroupAppearance.Connected, active = false))
        assertEquals(colors.line, lumenToggleButtonBorder(colors, LumenToggleGroupAppearance.Separated, active = false))
        assertEquals(colors.line, lumenToggleButtonBorder(colors, LumenToggleGroupAppearance.Pill, active = false))
        for (appearance in LumenToggleGroupAppearance.entries) {
            assertEquals(colors.brand.copy(alpha = 0.28f), lumenToggleButtonBorder(colors, appearance, active = true))
        }
    }

    @Test fun steppedSlidersMarkUpToTwentyIntervals() {
        assertEquals(0, lumenSliderSteppedTickCount(0))
        assertEquals(0, lumenSliderSteppedTickCount(-3))
        assertEquals(5, lumenSliderSteppedTickCount(3))
        assertEquals(21, lumenSliderSteppedTickCount(19))
        assertEquals(0, lumenSliderSteppedTickCount(20))
        assertEquals(0, lumenSliderSteppedTickCount(Int.MAX_VALUE))
        // The continuous track keeps its ten-interval limit.
        assertEquals(0, lumenSliderTickCount(19))
    }

    @Test fun sliderValueBubbleFollowsTheThumbInsideTheTrack() {
        assertEquals(0f, lumenSliderBubbleLeft(0f, rtl = false, trackWidth = 200f, thumbWidth = 20f, width = 40f))
        assertEquals(80f, lumenSliderBubbleLeft(0.5f, rtl = false, trackWidth = 200f, thumbWidth = 20f, width = 40f))
        assertEquals(160f, lumenSliderBubbleLeft(1f, rtl = false, trackWidth = 200f, thumbWidth = 20f, width = 40f))
        assertEquals(160f, lumenSliderBubbleLeft(0f, rtl = true, trackWidth = 200f, thumbWidth = 20f, width = 40f))
        // A bubble wider than the slider pins to its start instead of throwing.
        assertEquals(0f, lumenSliderBubbleLeft(0.5f, rtl = false, trackWidth = 20f, thumbWidth = 20f, width = 40f))
    }

    @Test fun ratingMarksTakeTheirHue() {
        for (colors in palettes) {
            assertEquals(lumenRatingStarColor(colors, true), lumenRatingMarkColor(colors, LumenRatingAppearance.Stars, true))
            assertEquals(lumenRatingStarColor(colors, false), lumenRatingMarkColor(colors, LumenRatingAppearance.Stars, false))
            assertEquals(colors.danger, lumenRatingMarkColor(colors, LumenRatingAppearance.Hearts, true))
            assertEquals(colors.brandSolid, lumenRatingMarkColor(colors, LumenRatingAppearance.Numbers, true))
            assertEquals(colors.line, lumenRatingMarkColor(colors, LumenRatingAppearance.Numbers, false))
        }
    }

    @Test fun textFieldsReuseTheSharedFieldVariants() {
        assertNull(lumenTextFieldVariant(LumenTextFieldAppearance.Outlined))
        assertEquals(LumenFieldVariant.Filled, lumenTextFieldVariant(LumenTextFieldAppearance.Filled))
        assertEquals(LumenFieldVariant.Underline, lumenTextFieldVariant(LumenTextFieldAppearance.Minimal))
    }
}
