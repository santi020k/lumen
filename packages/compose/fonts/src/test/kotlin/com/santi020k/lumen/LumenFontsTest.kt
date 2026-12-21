package com.santi020k.lumen

import androidx.compose.material3.Typography
import androidx.compose.ui.text.font.FontListFontFamily
import androidx.compose.ui.text.font.ResourceFont
import com.santi020k.lumen.fonts.R
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertSame
import org.junit.Assert.assertTrue
import org.junit.Test

class LumenFontsTest {
    @Test
    fun everyNamedThemeFamilyHasABundledFace() {
        assertEquals(setOf("Inter", "Manrope", "Bricolage Grotesque", "Montserrat", "Geist", "JetBrains Mono"), LumenFonts.families)
        val themes = with(LumenNamedThemes) { listOf(Paper, Luminous, Voltage, Signal, Classic, Studio, Mono, Aura, Santi020k) }
        themes.mapNotNull { it.typography?.family }.forEach { family ->
            assertTrue("$family has no bundled face", family in LumenFonts.families)
        }
        assertEquals(R.font.lumen_inter, lumenBundledFontFaces.getValue("Inter").resource)
        assertEquals(R.font.lumen_manrope, lumenBundledFontFaces.getValue("Manrope").resource)
        assertEquals(R.font.lumen_montserrat, lumenBundledFontFaces.getValue("Montserrat").resource)
        assertEquals(R.font.lumen_geist, lumenBundledFontFaces.getValue("Geist").resource)
        assertEquals(R.font.lumen_jetbrains_mono, lumenBundledFontFaces.getValue("JetBrains Mono").resource)
    }

    @Test
    fun variableFontFamilyCoversBodyAndHeadingWeights() {
        assertEquals(listOf(400, 500, 600, 700, 800), lumenFontWeights(800))
        assertEquals(listOf(400, 500, 600, 700), lumenFontWeights(600))

        val face = LumenBundledFontFace(resource = 7, minWeight = 200, maxWeight = 750)
        val family = face.fontFamily(lumenFontWeights(800))
        assertTrue(family is FontListFontFamily)
        val fonts = (family as FontListFontFamily).fonts.filterIsInstance<ResourceFont>()
        assertEquals(listOf(400, 500, 600, 700, 800), fonts.map { it.weight.weight })
        assertTrue(fonts.all { it.resId == 7 })
        // The weight axis stops at the face's maximum.
        assertEquals(750f, fonts.last().variationSettings.settings.single().toVariationValue(null))
    }

    @Test
    fun bundledFontsFallBackToTheInheritedFamilyBeforeApi26() {
        val typography = LumenThemeTypography("Inter", headingWeight = 800, headingTracking = -0.04f)
        assertSame(typography, typography.withBundledFont(sdkInt = 25))
        assertNull(lumenBundledFontFamily("Inter", lumenFontWeights(700), sdkInt = 23))

        val base = Typography()
        assertSame(base, lumenBundledTypography("Inter", base, sdkInt = 25))
    }

    @Test
    fun withBundledFontSetsTheThemeFontAndKeepsItsHeadingStyle() {
        val typography = LumenThemeTypography("Manrope", headingWeight = 800, headingTracking = -0.03f)
        val bundled = typography.withBundledFont(sdkInt = 34)
        assertEquals(lumenBundledFontFamily("Manrope", lumenFontWeights(800), 34), bundled.fontFamily)
        assertEquals(800, bundled.headingWeight)
        assertEquals(-0.03f, bundled.headingTracking)

        val unknown = LumenThemeTypography("Display", headingWeight = 700, headingTracking = 0f)
        assertSame(unknown, unknown.withBundledFont(sdkInt = 34))
        assertSame(LumenNamedThemes.Paper, LumenNamedThemes.Paper.withBundledFont())
    }

    @Test
    fun bundledTypographyPutsTheFaceOnEveryStyle() {
        val base = Typography()
        val bundled = lumenBundledTypography("Inter", base, sdkInt = 34)
        val family = lumenBundledFontFamily("Inter", lumenFontWeights(800), 34)
        listOf(bundled.displayLarge, bundled.titleLarge, bundled.bodyLarge, bundled.labelSmall).forEach { style ->
            assertEquals(family, style.fontFamily)
        }
        assertEquals(base.bodyLarge.fontWeight, bundled.bodyLarge.fontWeight)
        assertEquals(base.headlineSmall.letterSpacing, bundled.headlineSmall.letterSpacing)
    }
}
