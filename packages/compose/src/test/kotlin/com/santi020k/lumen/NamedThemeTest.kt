package com.santi020k.lumen

import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Typography
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.luminance
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.em
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Test

class NamedThemeTest {
    @Test
    fun onlySystemFollowsTheDeviceAppearance() {
        for (systemDark in listOf(false, true, false)) {
            assertEquals(systemDark, LumenColorScheme.System.isDark(systemDark))
            assertTrue(LumenColorScheme.Dark.isDark(systemDark))
            assertFalse(LumenColorScheme.Light.isDark(systemDark))
        }
    }

    @Test
    fun classicPreservesTealActionsAndNamesMontserrat() {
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
            assertNull(theme.brandGradient)
        }
        assertEquals(RoundedCornerShape(LumenSurfaceRadius.Sm.value), lumenActionShape(null))
        assertEquals(1.dp, lumenStructuralBorderWidth(LumenNamedThemes.Paper, 1.dp))
        assertEquals(LumenButtonMetrics.resolve(LumenControlSize.Md), lumenButtonMetrics(LumenControlSize.Md, null))
        assertEquals(LumenSpacing.Sm, lumenButtonVerticalPadding(null))
    }

    @Test
    fun foundationPresetsAndSanti020kUseTheFoundationHeadingStyleInTheSystemFont() {
        // The foundation scope (default or Glass) has no named theme. It names Inter, as on the web,
        // and draws the system font until an app adds lumen-compose-fonts and opts in.
        assertEquals(LumenFoundationTypography, lumenScopeTypography(null))
        assertEquals("Inter", LumenFoundationTypography.family)
        assertNull(LumenFoundationTypography.fontFamily)
        assertEquals(700, LumenFoundationTypography.headingWeight)
        // santi020k names Inter like the site and keeps the foundation heading style.
        assertEquals(LumenFoundationTypography, lumenScopeTypography(LumenNamedThemes.Santi020k))
        assertNull(lumenScopeTypography(LumenNamedThemes.Paper))
    }

    @Test
    fun newThemesCarryTheirTypographyShapeElevationAndDensity() {
        val dots = LumenNamedThemes.Dots
        assertEquals("Geist", dots.typography?.family)
        assertEquals(LumenThemeRadii(8f, 14f, 22f), dots.radii)
        assertEquals(LumenThemeElevation.Ring, dots.elevation)
        assertEquals(CircleShape, lumenActionShape(dots))
        assertEquals(Color(0xFFBE4804), dots.values(false).colors.brandSolid)
        assertEquals(Color(0xFFFF8B33), dots.values(true).colors.brandSolid)

        val luminous = LumenNamedThemes.Luminous
        assertEquals("Manrope", luminous.typography?.family)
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
        assertEquals(10f, classic.radii?.md)
        assertNull(classic.controlShape)
        assertNull(classic.elevation)
        assertEquals(Color(0xFF0E6077), classic.light.brand)
        assertEquals(Color(0xFF115869), classic.light.brandSolid)
        assertEquals(Color.White, classic.lightOnSuccess)
        assertEquals(classic.dark.canvas, classic.darkOnSuccess)

        val studio = LumenNamedThemes.Studio
        assertEquals("Inter", studio.typography?.family)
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
    fun auraCarriesGeistGlowRoundedRadiiAndAGradientAroundItsSolidBrand() {
        val aura = LumenNamedThemes.Aura
        assertEquals("Geist", aura.typography?.family)
        assertEquals(600, aura.typography?.headingWeight)
        assertEquals(-0.03f, aura.typography?.headingTracking)
        assertEquals(LumenThemeRadii(8f, 12f, 20f), aura.radii)
        assertEquals(LumenControlShape.Rounded, aura.controlShape)
        assertEquals(RoundedCornerShape(8.dp), lumenActionShape(aura))
        assertEquals(LumenThemeElevation.Glow, aura.elevation)
        assertEquals(1.dp, lumenStructuralBorderWidth(aura, 2.dp))
        assertEquals(LumenThemeDensity.Comfortable, aura.density)
        assertEquals(LumenButtonMetrics.resolve(LumenControlSize.Md), lumenButtonMetrics(LumenControlSize.Md, aura.density))
        assertFalse(aura.inkActions)
        assertFalse(aura.flatCards)

        val gradient = requireNotNull(aura.brandGradient)
        assertEquals(135f, gradient.angle)
        for (dark in listOf(false, true)) {
            val colors = aura.values(dark).colors
            val stops = gradient.colors(dark)
            assertEquals(3, stops.size)
            // The solid brand is the middle stop, so a solid fallback looks like the gradient's average.
            assertEquals(colors.brandSolid, stops[1])
            assertEquals(
                colors.brandSolid,
                lumenIntentButtonPalette(colors, LumenButtonIntent.Primary, aura.inkActions).background
            )
            // The label stays readable on every stop: white on the light stops, dark indigo on the dark ones.
            for (stop in stops) assertTrue(contrast(stop, colors.onBrand) >= 4.5f)
        }
        assertEquals(Color.White, aura.light.onBrand)
        assertTrue(aura.dark.onBrand.luminance() < aura.dark.brandSolid.luminance())
    }

    @Test
    fun onlyAuraPaintsABrandGradientOrOwnsTheButtonTouchSlot() {
        val solid = listOf(
            LumenNamedThemes.Paper,
            LumenNamedThemes.Santi020k,
            LumenNamedThemes.Luminous,
            LumenNamedThemes.Voltage,
            LumenNamedThemes.Signal,
            LumenNamedThemes.Classic,
            LumenNamedThemes.Mono,
            LumenNamedThemes.Studio,
            LumenNamedThemes.Dots
        )
        for (theme in solid) {
            assertNull(theme.brandGradient)
            assertNotEquals(LumenThemeElevation.Glow, theme.elevation)
            assertFalse(lumenButtonOwnsTouchSlot(theme))
            assertNull(lumenButtonBrandGradient(theme, LumenButtonIntent.Primary, null, enabled = true, loading = false))
            assertNull(lumenBadgeBrandGradient(theme, LumenBadgeTone.Neutral, LumenBadgeVariant.Solid))
            assertNull(lumenCalendarDayBrandGradient(theme, selected = true))
        }
        assertFalse(lumenButtonOwnsTouchSlot(null))
        assertTrue(lumenButtonOwnsTouchSlot(LumenNamedThemes.Aura))
        // Glow alone needs the visible-button slot too, so its hairline hugs the button.
        assertTrue(lumenButtonOwnsTouchSlot(LumenNamedThemes.Aura.copy(brandGradient = null)))
        assertTrue(lumenButtonOwnsTouchSlot(LumenNamedThemes.Paper.copy(brandGradient = LumenNamedThemes.Aura.brandGradient)))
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
    fun namedThemesDrawTheSystemFontUntilAnAppOptsIn() {
        assertEquals("JetBrains Mono", LumenNamedThemes.Mono.typography?.family)
        with(LumenNamedThemes) { listOf(Paper, Luminous, Voltage, Signal, Classic, Studio, Mono, Aura, Dots, Santi020k) }
            .mapNotNull { it.typography }
            .forEach { assertNull(it.fontFamily) }
    }

    @Test
    fun headingFamilyCanBeSetIndependentlyOfTheBodyOrAnExplicitTypography() {
        val theme = LumenThemeTypography("Body", 700, 0f, FontFamily.SansSerif, FontFamily.Serif)
        val paired = Typography().withLumenTypography(theme, theme.fontFamily)
        assertEquals(FontFamily.Serif, paired.headlineMedium.fontFamily)
        assertEquals(FontFamily.Serif, paired.titleLarge.fontFamily)
        assertEquals(FontFamily.SansSerif, paired.bodyMedium.fontFamily)
        assertEquals(FontFamily.SansSerif, paired.labelSmall.fontFamily)
        val supplied = Typography().withLumenTypography(theme, null, null)
        assertEquals(Typography().headlineMedium.fontFamily, supplied.headlineMedium.fontFamily)
    }

    @Test
    fun scopedTypographyAppliesFamilyEverywhereAndHeadingTreatmentToHeadings() {
        val theme = LumenThemeTypography("Display", headingWeight = 650, headingTracking = -0.03f)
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
        assertThrows(IllegalArgumentException::class.java) { LumenThemeTypography(" ", 700, 0f) }
        assertThrows(IllegalArgumentException::class.java) { LumenThemeTypography("Display", 0, 0f) }
        assertThrows(IllegalArgumentException::class.java) { LumenThemeTypography("Display", 1001, 0f) }
        assertThrows(IllegalArgumentException::class.java) { LumenThemeTypography("Display", 700, Float.NaN) }
        val base = LumenNamedThemes.Paper
        assertThrows(IllegalArgumentException::class.java) { base.copy(borderWidth = 0.5f) }
        assertThrows(IllegalArgumentException::class.java) { base.copy(borderWidth = 3.5f) }
        assertThrows(IllegalArgumentException::class.java) { base.copy(borderWidth = Float.NaN) }
        assertEquals(3f, base.copy(borderWidth = 3f).borderWidth)
    }

    @Test
    fun themesWithoutAFontKeepTheInheritedFamily() {
        val typography = LumenThemeTypography("Display", headingWeight = 800, headingTracking = -0.04f)
        assertNull(lumenScopedFontFamily(typography, inheritsTypography = true))

        val base = Typography()
        val themed = base.withLumenTypography(typography, lumenScopedFontFamily(typography, true))
        assertEquals(base.bodyLarge.fontFamily, themed.bodyLarge.fontFamily)
        assertEquals(base.headlineSmall.fontFamily, themed.headlineSmall.fontFamily)
        assertEquals(FontWeight(800), themed.headlineSmall.fontWeight)
        assertEquals((-0.04f).em, themed.headlineSmall.letterSpacing)
    }

    @Test
    fun suppliedTypographyKeepsItsFontFamilies() {
        val typography = LumenThemeTypography(
            "Display",
            headingWeight = 700,
            headingTracking = -0.03f,
            fontFamily = FontFamily.Monospace
        )
        assertNull(lumenScopedFontFamily(typography, inheritsTypography = false))
        assertEquals(FontFamily.Monospace, lumenScopedFontFamily(typography, inheritsTypography = true))

        val supplied = Typography(bodyLarge = Typography().bodyLarge.copy(fontFamily = FontFamily.Serif))
        val themed = supplied.withLumenTypography(typography, lumenScopedFontFamily(typography, false))
        assertEquals(FontFamily.Serif, themed.bodyLarge.fontFamily)
        assertEquals(FontWeight(700), themed.titleLarge.fontWeight)
    }

    @Test
    fun offsetCardShadowMatchesTheWebSmallOffset() {
        assertEquals(2.dp, LumenOffsetShadowDistance)
    }

    /** The WCAG contrast ratio between two opaque colors. */
    private fun contrast(first: Color, second: Color): Float {
        val (light, dark) = listOf(first.luminance(), second.luminance()).sortedDescending()
        return (light + 0.05f) / (dark + 0.05f)
    }
}
