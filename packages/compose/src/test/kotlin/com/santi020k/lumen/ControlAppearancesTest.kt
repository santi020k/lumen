package com.santi020k.lumen

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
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

    @Test fun radiosDrawTheEmptyRingInMutedInkAndTintTheSelectedRow() {
        for (colors in palettes) {
            for (appearance in LumenRadioAppearance.entries) {
                val paint = lumenRadioPaint(colors, appearance)
                assertEquals(colors.brandSolid, paint.selected)
                assertEquals(colors.inkMuted, paint.unselected)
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
        assertEquals(colors.brandSolid, pill.fill)
        assertEquals(colors.onBrand, pill.text)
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
