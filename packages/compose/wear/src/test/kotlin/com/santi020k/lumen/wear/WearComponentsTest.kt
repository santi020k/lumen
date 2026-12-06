package com.santi020k.lumen

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.luminance
import androidx.compose.ui.unit.dp
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class WearComponentsTest {
    @Test
    fun progressValuesClampAndRejectInvalidInput() {
        assertEquals(LumenWearProgressValue(10f, 10f), LumenWearProgressValue.resolve(12f, 10f))
        assertEquals(LumenWearProgressValue(10f, 0f), LumenWearProgressValue.resolve(-2f, 10f))
        assertEquals(
            LumenWearProgressValue(1f, 0f),
            LumenWearProgressValue.resolve(Float.NaN, Float.POSITIVE_INFINITY)
        )
    }

    @Test
    fun actionMetricsKeepRoundTargetsUsable() {
        assertEquals(LumenWearActionMetrics(48.dp, 2.dp), LumenWearActionMetrics.resolve(20.dp, 1.dp))
        assertEquals(LumenWearActionMetrics(120.dp, 4.dp), LumenWearActionMetrics.resolve(120.dp, 4.dp))
        assertEquals(
            LumenWearActionMetrics(120.dp, 4.dp),
            LumenWearActionMetrics.resolve(Float.POSITIVE_INFINITY.dp, Float.NaN.dp)
        )
    }

    @Test
    fun tonesUseCanonicalSemanticColors() {
        assertEquals(LumenColors.Light.brandSolid, lumenWearColor(LumenColors.Light, LumenWearTone.Brand))
        assertEquals(LumenColors.Dark.danger, lumenWearColor(LumenColors.Dark, LumenWearTone.Danger))
        assertEquals(LumenColors.Dark.inkMuted, lumenWearColor(LumenColors.Dark, LumenWearTone.Neutral))
    }

    @Test
    fun progressBoundariesHaveStableFractions() {
        assertEquals(0f, LumenWearProgressValue.resolve(Float.NEGATIVE_INFINITY, 60f).fraction, 0f)
        assertEquals(0f, LumenWearProgressValue.resolve(0f, 0f).fraction, 0f)
        assertEquals(1f, LumenWearProgressValue.resolve(Float.MAX_VALUE, Float.MIN_VALUE).fraction, 0f)
        assertEquals(0.5f, LumenWearProgressValue.resolve(30f, 60f).fraction, 0f)
    }

    @Test
    fun everyActionToneHasReadableContentInBothSchemes() {
        val palettes = listOf(LumenColors.Light, LumenColors.Dark, LumenNamedThemes.Signal.light, LumenNamedThemes.Signal.dark)
        for (palette in palettes) {
            for (tone in LumenWearTone.entries) {
                val fill = lumenWearColor(palette, tone).luminance()
                val ink = lumenWearActionForeground(palette, tone).luminance()
                val contrast = (maxOf(fill, ink) + 0.05f) / (minOf(fill, ink) + 0.05f)
                assertTrue("$tone foreground contrast was $contrast", contrast >= 4.5f)
            }
        }
    }

    @Test
    fun customPaletteFallbackKeepsReadablePreferredColorsAndRepairsUnclearPairs() {
        assertEquals(Color.White, lumenWearReadableForeground(Color.Black, Color.White))
        assertEquals(Color.Black, lumenWearReadableForeground(Color.White, Color.White))
        assertEquals(Color.White, lumenWearReadableForeground(Color.Black, Color.Black))
    }

}
