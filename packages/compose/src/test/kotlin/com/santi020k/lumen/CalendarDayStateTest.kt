package com.santi020k.lumen

import androidx.compose.ui.graphics.Color
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class CalendarDayStateTest {
    private val colors = LumenColors.Light

    private fun style(
        selected: Boolean = false,
        today: Boolean = false,
        outside: Boolean = false,
        disabled: Boolean = false,
        pressed: Boolean = false,
        hasEvents: Boolean = false
    ): LumenCalendarDayStyle = lumenCalendarDayStyle(colors, selected, today, outside, disabled, pressed, hasEvents)

    @Test
    fun defaultDayIsAnInkNumeralWithoutFill() {
        assertEquals(
            LumenCalendarDayStyle(Color.Transparent, colors.ink, LumenTypography.RegularWeight, null, null, 1f),
            style()
        )
    }

    @Test
    fun outsideMonthDaysUseMutedInk() {
        val outside = style(outside = true)
        assertEquals(colors.inkMuted, outside.text)
        assertEquals(Color.Transparent, outside.fill)
        assertEquals(LumenTypography.RegularWeight, outside.weight)
    }

    @Test
    fun todayIsSemiboldInkWithABrandDotEvenOutsideTheMonth() {
        val today = style(today = true, outside = true)
        assertEquals(colors.ink, today.text)
        assertEquals(LumenTypography.SemiboldWeight, today.weight)
        assertEquals(colors.brand, today.todayDot)
        assertNull(today.eventDot)
    }

    @Test
    fun selectedDayFillsBrandSolidWithOnBrandText() {
        val selected = style(selected = true, outside = true)
        assertEquals(colors.brandSolid, selected.fill)
        assertEquals(colors.onBrand, selected.text)
        assertEquals(LumenTypography.SemiboldWeight, selected.weight)
        assertNull(selected.todayDot)
    }

    @Test
    fun selectedTodayTurnsItsDotsOnBrand() {
        val selectedToday = style(selected = true, today = true, hasEvents = true)
        assertEquals(colors.onBrand, selectedToday.todayDot)
        assertEquals(colors.onBrand, selectedToday.eventDot)
        assertEquals(colors.brandSolid, selectedToday.fill)
    }

    @Test
    fun eventsDrawAMutedDot() {
        assertEquals(colors.inkMuted, style(hasEvents = true).eventDot)
        assertNull(style().eventDot)
    }

    @Test
    fun disabledDaysFadeWithoutAPressedFill() {
        val disabled = style(disabled = true, pressed = true)
        assertEquals(LumenCalendarDisabledOpacity, disabled.alpha)
        assertEquals(Color.Transparent, disabled.fill)
        assertEquals(colors.brandSolid, style(selected = true, disabled = true).fill)
    }

    @Test
    fun pressedDaysFillSurfaceMutedButSelectionWins() {
        assertEquals(colors.surfaceMuted, style(pressed = true).fill)
        assertEquals(colors.brandSolid, style(pressed = true, selected = true).fill)
        assertEquals(colors.onBrand, style(pressed = true, selected = true).text)
    }
}
