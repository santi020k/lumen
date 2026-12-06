package com.santi020k.lumen

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class FormParityTest {
    private val light = LumenColors.Light
    private val dark = LumenColors.Dark
    private val invalidRest = Color(0xFFC35B58)

    @Test
    fun fieldChromeRestsOnTheSmallShadowWithAHairline() {
        assertEquals(
            LumenFieldChrome(light.surface, light.line, 1.dp, Color.Transparent, light.ink, raised = true),
            lumenFieldChrome(light, enabled = true, readOnly = false, invalid = false, focused = false)
        )
        assertEquals(1.5.dp, lumenFieldChrome(light, true, false, false, false, restBorderWidth = 1.5.dp).borderWidth)
    }

    @Test
    fun focusedFieldChromeDrawsABrandEdgeAndHaloInsteadOfTheShadow() {
        val focused = lumenFieldChrome(light, enabled = true, readOnly = false, invalid = false, focused = true)
        assertEquals(light.brand, focused.border)
        assertEquals(LumenControlMetrics.FocusRingWidth, focused.borderWidth)
        assertEquals(light.brand.copy(alpha = LumenControlMetrics.FocusHaloOpacity), focused.halo)
        assertFalse(focused.raised)
    }

    @Test
    fun invalidFieldChromeMixesDangerAtRestAndUsesADangerHaloWhenFocused() {
        val rest = lumenFieldChrome(light, enabled = true, readOnly = false, invalid = true, focused = false)
        assertEquals(invalidRest, rest.border)
        assertEquals(1.dp, rest.borderWidth)
        assertEquals(Color.Transparent, rest.halo)
        assertTrue(rest.raised)

        val focused = lumenFieldChrome(light, enabled = true, readOnly = false, invalid = true, focused = true)
        assertEquals(light.danger, focused.border)
        assertEquals(light.danger.copy(alpha = LumenControlMetrics.FocusHaloOpacity), focused.halo)
    }

    @Test
    fun readOnlyAndDisabledFieldChromeUseTheMutedSurface() {
        assertEquals(dark.surfaceMuted, lumenFieldChrome(dark, true, readOnly = true, invalid = false, focused = false).container)
        assertEquals(
            LumenFieldChrome(light.surfaceMuted, light.line, 1.dp, Color.Transparent, light.inkMuted, raised = false),
            lumenFieldChrome(light, enabled = false, readOnly = false, invalid = true, focused = true)
        )
    }

    @Test
    fun fieldMessagesPreferErrorsAndMixErrorTextTowardInk() {
        assertEquals("Hint", lumenFieldSupportingText("Hint", null))
        assertEquals("Required", lumenFieldSupportingText("Hint", "Required"))
        assertNull(lumenFieldSupportingText(null, null))
        // color-mix(in srgb, danger 65%, ink), as the web .ui-field__error.
        assertEquals(Color(0xFF852422), lumenFieldErrorTextColor(light))
    }

    @Test
    fun fieldsKeepTheTouchTargetAndMaterialMinimumWidth() {
        assertEquals(48.dp, LumenFieldMinHeight)
        assertEquals(280.dp, LumenFieldMinWidth)
        assertEquals(12.dp, lumenFieldContentPadding(singleLine = true).calculateTopPadding())
        assertEquals(10.dp, lumenFieldContentPadding(singleLine = false).calculateBottomPadding())
    }

    @Test
    fun listOptionsFollowTheWebSelectedHighlightedAndDisabledStates() {
        assertEquals(
            LumenListOptionStyle(Color.Transparent, light.ink, LumenTypography.RegularWeight, showsCheck = false, alpha = 1f),
            lumenListOptionStyle(light, selected = false, highlighted = false, enabled = true)
        )
        assertEquals(
            LumenListOptionStyle(light.surfaceMuted, light.ink, LumenTypography.RegularWeight, showsCheck = false, alpha = 1f),
            lumenListOptionStyle(light, selected = false, highlighted = true, enabled = true)
        )
        val selected = LumenListOptionStyle(light.brandSoft, light.brand, LumenTypography.MediumWeight, showsCheck = true, alpha = 1f)
        assertEquals(selected, lumenListOptionStyle(light, selected = true, highlighted = false, enabled = true))
        assertEquals(selected, lumenListOptionStyle(light, selected = true, highlighted = true, enabled = true))
        assertEquals(
            LumenListOptionStyle(
                Color.Transparent,
                light.ink,
                LumenTypography.RegularWeight,
                showsCheck = true,
                alpha = LumenControlMetrics.DisabledOpacity
            ),
            lumenListOptionStyle(light, selected = true, highlighted = true, enabled = false)
        )
        assertFalse(lumenListOptionStyle(light, selected = false, highlighted = false, enabled = false).showsCheck)
    }

    @Test
    fun listSurfaceMetricsMatchTheWebListBox() {
        assertEquals(6.dp, LumenListSurfacePadding)
        assertEquals(10.dp, LumenListOptionPadding.calculateTopPadding())
        assertEquals(16.dp, LumenListCheckSize)
    }

    @Test
    fun multiSelectSummaryShowsThePromptUntilSomethingIsSelected() {
        val count: (Int) -> String = { "$it selected" }
        assertEquals("Choose options", lumenMultiSelectSummary(0, "Choose options", count))
        assertEquals("1 selected", lumenMultiSelectSummary(1, "Choose options", count))
        assertEquals("12 selected", lumenMultiSelectSummary(12, "Choose options", count))
    }

    @Test
    fun otpCodesOfSixAndEightDigitsSplitIntoTwoGroups() {
        assertEquals(listOf(3, 3), lumenOtpGroups(6))
        assertEquals(listOf(4, 4), lumenOtpGroups(8))
        assertEquals(listOf(4), lumenOtpGroups(4))
        assertEquals(listOf(1), lumenOtpGroups(1))
        assertEquals(listOf(12), lumenOtpGroups(12))
        for (length in 1..12) assertEquals(length, lumenOtpGroups(length).sum())
    }

    @Test
    fun otpRowWidthAddsCellsGapsAndTheDash() {
        assertEquals(40.dp, lumenOtpRowMaxWidth(1))
        assertEquals(178.dp, lumenOtpRowMaxWidth(4))
        assertEquals(284.dp, lumenOtpRowMaxWidth(6))
        assertEquals(376.dp, lumenOtpRowMaxWidth(8))
    }

    @Test
    fun otpActiveCellFollowsTheNextDigitOnlyWhileFocusedAndEnabled() {
        assertEquals(0, lumenOtpActiveCell(filled = 0, length = 6, focused = true, enabled = true))
        assertEquals(3, lumenOtpActiveCell(filled = 3, length = 6, focused = true, enabled = true))
        assertEquals(5, lumenOtpActiveCell(filled = 6, length = 6, focused = true, enabled = true))
        assertNull(lumenOtpActiveCell(filled = 2, length = 6, focused = false, enabled = true))
        assertNull(lumenOtpActiveCell(filled = 2, length = 6, focused = true, enabled = false))
        assertNull(lumenOtpActiveCell(filled = 0, length = 0, focused = true, enabled = true))
    }

    @Test
    fun otpCellsShowBrandFocusOverInvalidEdges() {
        assertEquals(
            LumenOtpCellChrome(light.line, Color.Transparent, raised = true),
            lumenOtpCellChrome(light, active = false, invalid = false)
        )
        assertEquals(
            LumenOtpCellChrome(invalidRest, Color.Transparent, raised = true),
            lumenOtpCellChrome(light, active = false, invalid = true)
        )
        val active = LumenOtpCellChrome(light.brand, light.brand.copy(alpha = LumenControlMetrics.FocusHaloOpacity), raised = false)
        assertEquals(active, lumenOtpCellChrome(light, active = true, invalid = false))
        assertEquals(active, lumenOtpCellChrome(light, active = true, invalid = true))
    }

    @Test
    fun otpCellsShowDigitsBulletsOrNothing() {
        assertEquals("1", lumenOtpCellText("12", 0, masked = false))
        assertEquals("•", lumenOtpCellText("12", 1, masked = true))
        assertEquals("", lumenOtpCellText("12", 2, masked = false))
        assertEquals("", lumenOtpCellText("", 0, masked = true))
    }
}
