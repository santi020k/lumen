package com.santi020k.lumen

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class NativeParityAdditionsTest {
    @Test fun trendToneDoesNotInferWhetherAnIncreaseIsGood() {
        val decrease = LumenStatTrend("Reduced 12%", LumenStatTrendDirection.Down, LumenMetricTone.Success)
        val increase = LumenStatTrend("Increased 12%", LumenStatTrendDirection.Up, LumenMetricTone.Success)
        for (colors in listOf(LumenColors.Light, LumenColors.Dark)) {
            assertEquals(lumenStatTrendPalette(colors, increase.tone), lumenStatTrendPalette(colors, decrease.tone))
            val success = lumenStatTrendPalette(colors, decrease.tone)
            assertEquals(lumenColorMix(colors.success, colors.ink, 0.6f), success.foreground)
            assertEquals(colors.success.copy(alpha = 0.12f), success.background)
            val neutral = lumenStatTrendPalette(colors, LumenMetricTone.Neutral)
            assertEquals(colors.inkMuted, neutral.foreground)
            assertEquals(colors.inkMuted.copy(alpha = 0.08f), neutral.background)
        }
    }

    @Test fun currentTimeMarkerIsLimitedToItsDayAndVisibleRange() {
        val day = LumenCalendarDay(2026, 3, 8)
        val now = LumenScheduleNow(day, 615, "Current time, 10:15")
        assertEquals(135, lumenScheduleNowOffset(now, day, 8, 18))
        assertEquals(0, lumenScheduleNowOffset(now.copy(minute = 480), day, 8, 18))
        assertNull(lumenScheduleNowOffset(null, day, 8, 18))
        assertNull(lumenScheduleNowOffset(now, LumenCalendarDay(2026, 3, 9), 8, 18))
        for (minute in listOf(-1, 479, 1080, 1440, Int.MAX_VALUE)) {
            assertNull(lumenScheduleNowOffset(now.copy(minute = minute), day, 8, 18))
        }
        assertNull(lumenScheduleNowOffset(now, day, 18, 8))
        assertNull(lumenScheduleNowOffset(now, day, Int.MIN_VALUE, Int.MAX_VALUE))
    }

    @Test fun kanbanMovesRetainOptionalLocalizedMetadata() {
        val card = LumenKanbanCard("design", "Design", meta = "Design team · Due today")
        val columns = listOf(LumenKanbanColumnData("todo", "To do", listOf(card)), LumenKanbanColumnData("done", "Done", emptyList()))
        assertEquals(card.meta, LumenKanbanModel(columns).moving("design", "done", 0)?.last()?.cards?.first()?.meta)
        assertNull(LumenKanbanCard("plain", "Plain card").meta)
    }

    @Test fun classicKeepsFullBordersAndOnlyCardsLoseTheirDepth() {
        assertTrue(LumenNamedThemes.Classic.flatCards)
        assertFalse(LumenNamedThemes.Paper.flatCards)
        for (colors in listOf(LumenColors.Light, LumenColors.Dark)) {
            assertEquals(colors.line, lumenCardPalette(colors, LumenCardVariant.Default, null, flatCards = true).border)
            assertEquals(lumenColorMix(colors.line, colors.surface, LumenColorMix.CardBorder),
                lumenCardPalette(colors, LumenCardVariant.Default, null).border)
        }
        for (variant in LumenCardVariant.entries) assertNull(lumenCardShadowLevel(variant, flatCards = true))
        assertEquals(LumenShadowLevel.Sm, lumenCardShadowLevel(LumenCardVariant.Default))
        assertTrue(lumenDepth(null, LumenShadowLevel.Lg, LumenColors.Light, false) != LumenDepth.None)
    }
}
