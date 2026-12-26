package com.santi020k.lumen

import androidx.compose.ui.graphics.Color
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class DotsThemeTreatmentTest {
    private val others = with(LumenNamedThemes) {
        listOf(Paper, Luminous, Voltage, Signal, Classic, Studio, Mono, Aura, Santi020k)
    }

    @Test
    fun onlyTheDotsStyleCarriesTheTreatmentsAndRecolorsKeepThem() {
        assertTrue(LumenNamedThemes.Dots.hasDotsTreatments())
        others.forEach { assertFalse(it.hasDotsTreatments()) }
        assertFalse((null as LumenNamedTheme?).hasDotsTreatments())

        val teal = LumenNamedThemes.Dots.copy(
            light = LumenNamedThemes.Dots.light.copy(brandSolid = Color(0xFF0F766E)),
            dark = LumenNamedThemes.Dots.dark.copy(brandSolid = Color(0xFF5EEAD4))
        )
        assertTrue(teal.hasDotsTreatments())
        // The Dots colors on another theme's structure are not the Dots theme.
        val dotsColors = LumenNamedThemes.Paper.copy(light = LumenNamedThemes.Dots.light, dark = LumenNamedThemes.Dots.dark)
        assertFalse(dotsColors.hasDotsTreatments())
    }

    @Test
    fun halftoneFadesBrandDotsOverTheTopBandOfDefaultCardsInBothSchemes() {
        for ((isDark, alpha) in listOf(false to 0.3f, true to 0.38f)) {
            val values = LumenNamedThemes.Dots.values(isDark)
            val halftone = requireNotNull(lumenCardHalftone(LumenNamedThemes.Dots, values, LumenCardVariant.Default, false))
            assertEquals(values.colors.brandSolid, halftone.color)
            assertEquals(alpha, halftone.alpha, 0f)
            assertEquals(alpha, halftone.alphaAt(0f, 16f), 0f)
            assertTrue(halftone.alphaAt(9f, 16f) < halftone.alphaAt(3f, 16f))
            assertEquals(0f, halftone.alphaAt(16f, 16f), 0f)
            assertEquals(0f, halftone.alphaAt(40f, 16f), 0f)
            assertEquals(0f, halftone.alphaAt(-1f, 16f), 0f)
            assertEquals(0f, halftone.alphaAt(Float.NaN, 16f), 0f)
            assertEquals(0f, halftone.alphaAt(4f, 0f), 0f)
        }
        assertEquals(16f, LumenCardHalftoneBand.value, 0f)
        assertEquals(6f, LumenCardHalftonePitch.value, 0f)
    }

    @Test
    fun halftoneFollowsARecoloredBrand() {
        val brand = Color(0xFF0F766E)
        val teal = LumenNamedThemes.Dots.copy(light = LumenNamedThemes.Dots.light.copy(brandSolid = brand))
        val halftone = lumenCardHalftone(teal, teal.values(false), LumenCardVariant.Default, false)
        assertEquals(brand, halftone?.color)
    }

    @Test
    fun halftoneSkipsTonalCardsHighContrastGlassAndOtherThemes() {
        val dots = LumenNamedThemes.Dots
        for (isDark in listOf(false, true)) {
            val values = dots.values(isDark)
            LumenCardVariant.entries.filter { it != LumenCardVariant.Default }.forEach { variant ->
                assertNull(lumenCardHalftone(dots, values, variant, false))
            }
            assertNull(lumenCardHalftone(dots, values, LumenCardVariant.Default, increasedContrast = true))
            val glass = values.copy(appearance = LumenThemePreset.Glass.appearance)
            assertNull(lumenCardHalftone(dots, glass, LumenCardVariant.Default, false))
            others.forEach { assertNull(lumenCardHalftone(it, it.values(isDark), LumenCardVariant.Default, false)) }
            assertNull(lumenCardHalftone(null, LumenThemeValues.preset(LumenThemePreset.Default, isDark), LumenCardVariant.Default, false))
        }
    }

    @Test
    fun halftoneGridTilesFromTheTopEdgeWithinTheBand() {
        val (columns, rows) = lumenCardHalftoneGrid(width = 20f, pitch = 6f, band = 16f)
        assertEquals(listOf(3f, 9f, 15f, 21f), columns)
        assertEquals(listOf(3f, 9f, 15f), rows)
        assertTrue(lumenCardHalftoneGrid(0f, 6f, 16f).first.isEmpty())
        assertTrue(lumenCardHalftoneGrid(Float.POSITIVE_INFINITY, 6f, 16f).first.isEmpty())
        assertTrue(lumenCardHalftoneGrid(20f, 0f, 16f).second.isEmpty())
    }

    @Test
    fun skeletonsDefaultToDotsOnlyInTheDotsTheme() {
        assertEquals(LumenSkeletonPattern.Dots, lumenDefaultSkeletonPattern(LumenNamedThemes.Dots))
        others.forEach { assertEquals(LumenSkeletonPattern.Solid, lumenDefaultSkeletonPattern(it)) }
        assertEquals(LumenSkeletonPattern.Solid, lumenDefaultSkeletonPattern(null))
    }

    @Test
    fun increasedContrastTurnsDefaultDotsSkeletonsSolid() {
        val dots = LumenNamedThemes.Dots
        val teal = dots.copy(light = dots.light.copy(brandSolid = Color(0xFF0F766E)))
        for (theme in listOf(dots, teal)) {
            assertEquals(LumenSkeletonPattern.Dots, lumenDefaultSkeletonPattern(theme, increasedContrast = false))
            assertEquals(LumenSkeletonPattern.Solid, lumenDefaultSkeletonPattern(theme, increasedContrast = true))
        }
        // Other themes stay solid either way.
        others.forEach { assertEquals(LumenSkeletonPattern.Solid, lumenDefaultSkeletonPattern(it, increasedContrast = true)) }
        assertEquals(LumenSkeletonPattern.Solid, lumenDefaultSkeletonPattern(null, increasedContrast = true))
    }
}
