package com.santi020k.lumen

import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Typography
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontListFontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.font.ResourceFont
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.em
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Test

class NamedThemeTest {
    @Test
    fun classicPreservesTealActionsAndBundledMontserrat() {
        val definition = LumenNamedThemes.Classic
        assertEquals("Montserrat", definition.typography?.family)
        assertEquals(LumenThemeRadii(6f, 10f, 12f), definition.radii)
        for (dark in listOf(false, true)) {
            val values = definition.values(dark)
            assertEquals(values.colors.brand, values.chartColors.series1)
        }
    }

    @Test
    fun customThemesOverrideOneRoleAndKeepTheirChartChoices() {
        val base = LumenNamedThemes.Santi020k
        val harbor = base.copy(light = base.light.copy(accent = Color.Blue))
        assertEquals(Color.Blue, harbor.values(false).colors.accent)
        assertEquals(Color.Blue, harbor.values(false).chartColors.series2)
        assertEquals(base.lightChartBrand, harbor.values(false).chartColors.series1)
        assertEquals(base.dark, harbor.values(true).colors)
        assertEquals(LumenChartColors.Light, LumenNamedThemes.Paper.values(false).chartColors)
    }

    @Test
    fun namedSurfaceRadiiRetainExplicitSquareSurfaces() {
        val radii = LumenThemeRadii(3f, 5f, 7f)
        assertEquals(0.dp, LumenSurfaceRadius.None.inTheme(radii, 1f))
        assertEquals(10.dp, LumenSurfaceRadius.Md.inTheme(radii, 2f))
        assertThrows(IllegalArgumentException::class.java) { LumenThemeRadii(1f, Float.NaN, 2f) }
    }

    @Test
    fun existingThemesKeepEveryNewTreatmentUnset() {
        val existing = listOf(
            LumenNamedThemes.Paper,
            LumenNamedThemes.Santi020k
        )
        for (theme in existing) {
            assertNull(theme.controlShape)
            assertNull(theme.elevation)
            assertNull(theme.borderWidth)
            assertNull(theme.density)
        }
        assertEquals(RoundedCornerShape(LumenSurfaceRadius.Sm.value), lumenActionShape(null))
        assertEquals(1.dp, lumenStructuralBorderWidth(LumenNamedThemes.Paper, 1.dp))
        assertEquals(LumenButtonMetrics.resolve(LumenControlSize.Md), lumenButtonMetrics(LumenControlSize.Md, null))
        assertEquals(LumenSpacing.Sm, lumenButtonVerticalPadding(null))
    }

    @Test
    fun foundationPresetsAndSanti020kUseInterWhilePaperKeepsTheSystemFont() {
        // The foundation scope (default or Glass) has no named theme and takes bundled Inter, as on the web.
        assertEquals(LumenFoundationTypography, lumenScopeTypography(null))
        assertEquals("Inter", LumenFoundationTypography.family)
        assertEquals(R.font.lumen_inter, LumenFoundationTypography.fontResource)
        // santi020k names Inter like the site and keeps the foundation heading style.
        assertEquals(LumenFoundationTypography, lumenScopeTypography(LumenNamedThemes.Santi020k))
        assertNull(lumenScopeTypography(LumenNamedThemes.Paper))
    }

    @Test
    fun newThemesCarryTheirTypographyShapeElevationAndDensity() {
        val luminous = LumenNamedThemes.Luminous
        assertEquals("Manrope", luminous.typography?.family)
        assertEquals(R.font.lumen_manrope, luminous.typography?.fontResource)
        assertEquals(700, luminous.typography?.headingWeight)
        assertEquals(LumenControlShape.Pill, luminous.controlShape)
        assertEquals(LumenThemeElevation.Soft, luminous.elevation)
        assertEquals(LumenThemeDensity.Comfortable, luminous.density)
        assertEquals(CircleShape, lumenActionShape(luminous))

        val voltage = LumenNamedThemes.Voltage
        assertEquals("Inter", voltage.typography?.family)
        assertEquals(LumenThemeElevation.Ring, voltage.elevation)
        assertEquals(LumenThemeDensity.Compact, voltage.density)
        assertEquals(RoundedCornerShape(6.dp), lumenActionShape(voltage))

        val signal = LumenNamedThemes.Signal
        assertEquals("Bricolage Grotesque", signal.typography?.family)
        assertEquals(800, signal.typography?.headingWeight)
        assertEquals(LumenThemeElevation.Offset, signal.elevation)
        assertEquals(1.5.dp, lumenStructuralBorderWidth(signal, 1.dp))
        assertEquals(1.5.dp, lumenDividerThickness(signal))
        assertEquals(1.dp, lumenDividerThickness(LumenNamedThemes.Paper))
        assertEquals(1.dp, lumenDividerThickness(null))

        val classic = LumenNamedThemes.Classic
        assertEquals("Montserrat", classic.typography?.family)
        assertEquals(R.font.lumen_montserrat, classic.typography?.fontResource)
        assertEquals(10f, classic.radii?.md)
        assertNull(classic.controlShape)
        assertNull(classic.elevation)
        assertEquals(Color(0xFF0E6077), classic.light.brand)
        assertEquals(Color(0xFF115869), classic.light.brandSolid)
        assertEquals(Color.White, classic.lightOnSuccess)
        assertEquals(classic.dark.canvas, classic.darkOnSuccess)

        val studio = LumenNamedThemes.Studio
        assertEquals("Inter", studio.typography?.family)
        assertEquals(R.font.lumen_inter, studio.typography?.fontResource)
        assertEquals(600, studio.typography?.headingWeight)
        assertEquals(-0.02f, studio.typography?.headingTracking)
        assertEquals(LumenThemeRadii(4f, 6f, 8f), studio.radii)
        assertEquals(LumenControlShape.Rounded, studio.controlShape)
        assertEquals(RoundedCornerShape(4.dp), lumenActionShape(studio))
        assertEquals(LumenThemeElevation.Ring, studio.elevation)
        assertEquals(LumenThemeDensity.Compact, studio.density)
        assertTrue(studio.flatCards)
    }

    @Test
    fun studioUsesInkActionsBlueBrandVioletAccentFlatCardsAndRingedOverlays() {
        val studio = LumenNamedThemes.Studio
        for (dark in listOf(false, true)) {
            val values = studio.values(dark)
            val colors = values.colors
            assertEquals(colors.ink, colors.brandSolid)
            assertEquals(
                colors.ink,
                lumenIntentButtonPalette(colors, LumenButtonIntent.Primary, studio.inkActions).background
            )
            assertEquals(colors.brand, values.chartColors.series1)
            assertTrue(colors.brand.blue > colors.brand.red && colors.brand.blue > colors.brand.green)
            assertNotEquals(colors.brand, colors.accent)
            assertEquals(colors.accent, values.chartColors.series2)
            assertTrue(colors.accent.blue > colors.accent.green && colors.accent.red > colors.accent.green)
            assertEquals(
                colors.line,
                lumenCardPalette(colors, LumenCardVariant.Default, studio.elevation, studio.flatCards).border
            )
            assertNull(lumenCardShadowLevel(LumenCardVariant.Default, studio.flatCards))
            assertEquals(
                LumenDepth.Ring(colors.ink.copy(alpha = LumenRingOpacity)),
                lumenDepth(studio.elevation, LumenShadowLevel.Md, colors, dark)
            )
        }
        assertEquals(Color(0xFF115FC5), studio.lightChartBrand)
        assertEquals(Color(0xFF6BABFA), studio.darkChartBrand)
        assertEquals(Color(0xFF6F42BD), studio.light.accent)
        assertEquals(Color(0xFFB697ED), studio.dark.accent)
        assertEquals(
            lumenButtonMetrics(LumenControlSize.Md, LumenThemeDensity.Compact),
            lumenButtonMetrics(LumenControlSize.Md, studio.density)
        )
        assertEquals(LumenSpacing.Xs, lumenButtonVerticalPadding(studio.density))
    }

    @Test
    fun compactDensityTrimsVisualHeightWithoutShrinkingTouchTargets() {
        val comfortable = lumenButtonMetrics(LumenControlSize.Md, LumenThemeDensity.Comfortable)
        val compact = lumenButtonMetrics(LumenControlSize.Md, LumenThemeDensity.Compact)
        assertEquals(LumenButtonMetrics.resolve(LumenControlSize.Md), comfortable)
        assertEquals(40.dp, compact.minHeight)
        assertEquals(comfortable.horizontalPadding, compact.horizontalPadding)
        assertEquals(LumenSpacing.Xs, lumenButtonVerticalPadding(LumenThemeDensity.Compact))
        assertEquals(LumenSpacing.Sm, lumenButtonVerticalPadding(LumenThemeDensity.Comfortable))
        assertEquals(
            LumenIconButtonMetrics.resolve(LumenControlSize.Sm).touchTarget,
            44.dp
        )
    }

    @Test
    fun variableFontFamilyCoversBodyAndHeadingWeights() {
        val typography = LumenThemeTypography("Display", fontResource = 7, headingWeight = 800, headingTracking = -0.04f)
        assertEquals(listOf(400, 500, 600, 700, 800), typography.fontWeights)
        assertEquals(listOf(400, 500, 600, 700), typography.copy(headingWeight = 600).fontWeights)

        val family = typography.fontFamily()
        assertTrue(family is FontListFontFamily)
        val fonts = (family as FontListFontFamily).fonts.filterIsInstance<ResourceFont>()
        assertEquals(typography.fontWeights, fonts.map { it.weight.weight })
        assertTrue(fonts.all { it.resId == 7 })
        assertEquals(800f, fonts.last().variationSettings.settings.single().toVariationValue(null))
    }

    @Test
    fun scopedTypographyAppliesFamilyEverywhereAndHeadingTreatmentToHeadings() {
        val theme = LumenThemeTypography("Display", fontResource = 7, headingWeight = 650, headingTracking = -0.03f)
        val family = FontFamily.Monospace
        val themed = Typography().withLumenTypography(theme, family)

        listOf(themed.displayLarge, themed.headlineSmall, themed.titleLarge).forEach { style ->
            assertEquals(family, style.fontFamily)
            assertEquals(FontWeight(650), style.fontWeight)
            assertEquals((-0.03f).em, style.letterSpacing)
        }
        listOf(themed.bodyLarge, themed.labelLarge, themed.titleMedium).forEach { style ->
            assertEquals(family, style.fontFamily)
        }
        assertEquals(Typography().bodyLarge.fontWeight, themed.bodyLarge.fontWeight)
        assertEquals(Typography().labelLarge.letterSpacing, themed.labelLarge.letterSpacing)
    }

    @Test
    fun newTreatmentsRejectInvalidValues() {
        assertThrows(IllegalArgumentException::class.java) { LumenThemeTypography(" ", 7, 700, 0f) }
        assertThrows(IllegalArgumentException::class.java) { LumenThemeTypography("Display", 0, 700, 0f) }
        assertThrows(IllegalArgumentException::class.java) { LumenThemeTypography("Display", 7, 0, 0f) }
        assertThrows(IllegalArgumentException::class.java) { LumenThemeTypography("Display", 7, 1001, 0f) }
        assertThrows(IllegalArgumentException::class.java) { LumenThemeTypography("Display", 7, 700, Float.NaN) }
        val base = LumenNamedThemes.Paper
        assertThrows(IllegalArgumentException::class.java) { base.copy(borderWidth = 0.5f) }
        assertThrows(IllegalArgumentException::class.java) { base.copy(borderWidth = 3.5f) }
        assertThrows(IllegalArgumentException::class.java) { base.copy(borderWidth = Float.NaN) }
        assertEquals(3f, base.copy(borderWidth = 3f).borderWidth)
    }

    @Test
    fun variableFontsFallBackToTheInheritedFamilyBeforeApi26() {
        val typography = LumenThemeTypography("Display", fontResource = 7, headingWeight = 800, headingTracking = -0.04f)
        assertNull(typography.fontFamilyOrNull(23))
        assertNull(typography.fontFamilyOrNull(25))
        assertEquals(typography.fontFamily(), typography.fontFamilyOrNull(26))

        val base = Typography()
        val themed = base.withLumenTypography(typography, typography.fontFamilyOrNull(23))
        assertEquals(base.bodyLarge.fontFamily, themed.bodyLarge.fontFamily)
        assertEquals(base.headlineSmall.fontFamily, themed.headlineSmall.fontFamily)
        assertEquals(FontWeight(800), themed.headlineSmall.fontWeight)
        assertEquals((-0.04f).em, themed.headlineSmall.letterSpacing)
    }

    @Test
    fun suppliedTypographyKeepsItsFontFamilies() {
        val typography = LumenThemeTypography("Display", fontResource = 7, headingWeight = 700, headingTracking = -0.03f)
        assertNull(lumenScopedFontFamily(typography, inheritsTypography = false, sdkInt = 34))
        assertNull(lumenScopedFontFamily(typography, inheritsTypography = true, sdkInt = 23))
        assertEquals(typography.fontFamily(), lumenScopedFontFamily(typography, inheritsTypography = true, sdkInt = 34))

        val supplied = Typography(bodyLarge = Typography().bodyLarge.copy(fontFamily = FontFamily.Serif))
        val themed = supplied.withLumenTypography(typography, lumenScopedFontFamily(typography, false, 34))
        assertEquals(FontFamily.Serif, themed.bodyLarge.fontFamily)
        assertEquals(FontWeight(700), themed.titleLarge.fontWeight)
    }

    @Test
    fun offsetCardShadowMatchesTheWebSmallOffset() {
        assertEquals(2.dp, LumenOffsetShadowDistance)
    }
}
