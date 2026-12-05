package com.santi020k.lumen

import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Test

class BrandGradientTest {
    private val aura = LumenNamedThemes.Aura
    private val gradient = requireNotNull(aura.brandGradient)

    @Test
    fun gradientPointsFollowTheCssAngleAndReachTheCorners() {
        val square = Size(100f, 100f)
        assertPoints(lumenGradientPoints(0f, square), Offset(50f, 100f), Offset(50f, 0f))
        assertPoints(lumenGradientPoints(90f, square), Offset(0f, 50f), Offset(100f, 50f))
        assertPoints(lumenGradientPoints(180f, square), Offset(50f, 0f), Offset(50f, 100f))
        assertPoints(lumenGradientPoints(135f, square), Offset(0f, 0f), Offset(100f, 100f))
        // On a wide button the line grows until the perpendiculars through both corners meet its ends.
        assertPoints(lumenGradientPoints(135f, Size(200f, 100f)), Offset(25f, -25f), Offset(175f, 125f))
        assertPoints(lumenGradientPoints(360f, square), Offset(50f, 100f), Offset(50f, 0f))
    }

    @Test
    fun brandGradientsNeedTwoStopsPerSchemeAndAnAngleWithinOneTurn() {
        val stops = listOf(Color.Red, Color.Blue)
        val custom = LumenBrandGradient(90f, light = stops, dark = stops.reversed())
        assertEquals(stops, custom.colors(isDark = false))
        assertEquals(stops.reversed(), custom.colors(isDark = true))
        assertThrows(IllegalArgumentException::class.java) { LumenBrandGradient(90f, listOf(Color.Red), stops) }
        assertThrows(IllegalArgumentException::class.java) { LumenBrandGradient(90f, stops, emptyList()) }
        assertThrows(IllegalArgumentException::class.java) { LumenBrandGradient(-1f, stops, stops) }
        assertThrows(IllegalArgumentException::class.java) { LumenBrandGradient(361f, stops, stops) }
        assertThrows(IllegalArgumentException::class.java) { LumenBrandGradient(Float.NaN, stops, stops) }
    }

    @Test
    fun brushesAreStablePerScheme() {
        assertEquals(gradient.brush(isDark = false), gradient.brush(isDark = false))
        assertEquals(gradient.brush(isDark = true), gradient.brush(isDark = true))
        assertNotEquals(gradient.brush(isDark = false), gradient.brush(isDark = true))
    }

    @Test
    fun onlyAnEnabledOrLoadingPrimaryActionWithoutAToneTakesTheGradient() {
        val primary = LumenButtonIntent.Primary
        assertEquals(gradient, lumenButtonBrandGradient(aura, primary, null, enabled = true, loading = false))
        // A loading action keeps its palette, so it keeps the gradient too, as on the web and SwiftUI.
        assertEquals(gradient, lumenButtonBrandGradient(aura, primary, null, enabled = true, loading = true))
        assertEquals(gradient, lumenButtonBrandGradient(aura, primary, null, enabled = false, loading = true))
        // A disabled action takes the flat neutral fill.
        assertNull(lumenButtonBrandGradient(aura, primary, null, enabled = false, loading = false))
        for (tone in LumenButtonTone.entries) {
            assertNull(lumenButtonBrandGradient(aura, primary, tone, enabled = true, loading = false))
            assertNull(lumenButtonBrandGradient(aura, primary, tone, enabled = true, loading = true))
        }
        for (intent in LumenButtonIntent.entries.filter { it != primary }) {
            assertNull(lumenButtonBrandGradient(aura, intent, null, enabled = true, loading = false))
            assertNull(lumenButtonBrandGradient(aura, intent, null, enabled = true, loading = true))
        }
        // Ink actions fill with ink, never the brand gradient.
        assertNull(lumenButtonBrandGradient(aura.copy(inkActions = true), primary, null, enabled = true, loading = false))
        assertNull(lumenButtonBrandGradient(null, primary, null, enabled = true, loading = false))
    }

    @Test
    fun theGradientReplacesABorderInTheFillColorOnly() {
        val colors = aura.light
        val primary = lumenIntentButtonPalette(colors, LumenButtonIntent.Primary)
        assertEquals(Color.Transparent, lumenGradientBorder(primary.border, primary.background, gradient = true))
        assertEquals(primary.border, lumenGradientBorder(primary.border, primary.background, gradient = false))
        // An offset theme's line outline stays visible over a gradient.
        assertEquals(colors.line, lumenGradientBorder(colors.line, primary.background, gradient = true))
    }

    @Test
    fun onlyTheSolidNeutralBadgeAndSelectedDaysTakeTheGradient() {
        for (tone in LumenBadgeTone.entries) {
            for (variant in LumenBadgeVariant.entries) {
                val expected = if (tone == LumenBadgeTone.Neutral && variant == LumenBadgeVariant.Solid) gradient else null
                assertEquals(expected, lumenBadgeBrandGradient(aura, tone, variant))
            }
        }
        assertNull(lumenBadgeBrandGradient(null, LumenBadgeTone.Neutral, LumenBadgeVariant.Solid))

        assertEquals(gradient, lumenCalendarDayBrandGradient(aura, selected = true))
        assertNull(lumenCalendarDayBrandGradient(aura, selected = false))
        assertNull(lumenCalendarDayBrandGradient(null, selected = true))
    }

    @Test
    fun aDisabledSelectedDayKeepsItsFillAndFadesWithTheCell() {
        val colors = aura.light
        val day = lumenCalendarDayStyle(
            colors, selected = true, today = false, outside = false, disabled = true, pressed = false, hasEvents = false
        )
        // The gradient sits in the same faded layer as this fill, as the web lowers the cell's opacity.
        assertEquals(gradient, lumenCalendarDayBrandGradient(aura, selected = true))
        assertEquals(colors.brandSolid, day.fill)
        assertEquals(colors.onBrand, day.text)
        assertEquals(LumenCalendarDisabledOpacity, day.alpha)
    }

    @Test
    fun increasedContrastTurnsEveryGradientBackIntoItsSolidFill() {
        assertFalse(lumenIncreasedContrast(contrastLevel = 0f, highContrastText = false))
        // A reduced system contrast level keeps the gradient.
        assertFalse(lumenIncreasedContrast(contrastLevel = -1f, highContrastText = false))
        assertFalse(lumenIncreasedContrast(contrastLevel = Float.NaN, highContrastText = false))
        assertTrue(lumenIncreasedContrast(contrastLevel = 0.5f, highContrastText = false))
        assertTrue(lumenIncreasedContrast(contrastLevel = 1f, highContrastText = false))
        assertTrue(lumenIncreasedContrast(contrastLevel = 0f, highContrastText = true))
        assertTrue(lumenIncreasedContrast(contrastLevel = -1f, highContrastText = true))

        assertEquals(gradient, lumenShownBrandGradient(gradient, increasedContrast = false))
        assertNull(lumenShownBrandGradient(gradient, increasedContrast = true))
        assertNull(lumenShownBrandGradient(null, increasedContrast = false))
        assertNull(lumenShownBrandGradient(null, increasedContrast = true))
    }

    @Test
    fun lightGlowPairsTheBrandHairlineWithAContactShadowAndBrandAmbientLight() {
        val light = aura.light
        val hairline = light.brandSolid.copy(alpha = LumenGlowHairlineLightOpacity)
        val contact = LumenShadowToken(light.ink, 0.06f, 0.dp, 1.dp, 2.dp, 0.dp)
        val medium = LumenShadowToken(light.brandSolid, 0.22f, 0.dp, 8.dp, 24.dp, (-8).dp)
        val large = LumenShadowToken(light.brandSolid, 0.28f, 0.dp, 24.dp, 56.dp, (-16).dp)

        assertEquals(
            LumenDepth.Glow(hairline, listOf(contact), topEdge = null),
            lumenDepth(LumenThemeElevation.Glow, LumenShadowLevel.Sm, light, isDark = false)
        )
        assertEquals(
            LumenDepth.Glow(hairline, listOf(contact, medium), topEdge = null),
            lumenDepth(LumenThemeElevation.Glow, LumenShadowLevel.Md, light, isDark = false)
        )
        assertEquals(
            LumenDepth.Glow(hairline, listOf(contact, medium, large), topEdge = null),
            lumenDepth(LumenThemeElevation.Glow, LumenShadowLevel.Lg, light, isDark = false)
        )
    }

    @Test
    fun darkGlowLightsTheTopEdgeAndBloomsOnlyOnOverlays() {
        val dark = aura.dark
        val hairline = dark.brandSolid.copy(alpha = LumenGlowHairlineDarkOpacity)
        val edge = Color.White.copy(alpha = LumenGlowTopEdgeOpacity)
        val bloom = LumenShadowToken(dark.brandSolid, 0.35f, 0.dp, 0.dp, 24.dp, (-6).dp)
        val depth = LumenShadowToken(Color.Black, 0.6f, 0.dp, 12.dp, 32.dp, (-12).dp)
        val wideBloom = LumenShadowToken(dark.brandSolid, 0.4f, 0.dp, 0.dp, 48.dp, (-12).dp)

        // Cards take the small level: the hairline and the lit edge, without a bloom.
        assertEquals(
            LumenDepth.Glow(hairline, emptyList(), edge),
            lumenDepth(LumenThemeElevation.Glow, LumenShadowLevel.Sm, dark, isDark = true)
        )
        assertEquals(
            LumenDepth.Glow(hairline, listOf(bloom, depth), edge),
            lumenDepth(LumenThemeElevation.Glow, LumenShadowLevel.Md, dark, isDark = true)
        )
        assertEquals(
            LumenDepth.Glow(hairline, listOf(bloom, depth, wideBloom), edge),
            lumenDepth(LumenThemeElevation.Glow, LumenShadowLevel.Lg, dark, isDark = true)
        )
    }

    @Test
    fun glowScalesItsBlurredLayersAndKeepsCardsOnTheFullLine() {
        val light = aura.light
        val doubled = lumenGlowDepth(LumenShadowLevel.Md, light, isDark = false, elevationScale = 2f)
        assertEquals(LumenShadowToken(light.brandSolid, 0.22f, 0.dp, 16.dp, 48.dp, (-16).dp), doubled.shadows[1])
        assertEquals(light.brandSolid.copy(alpha = LumenGlowHairlineLightOpacity), doubled.hairline)
        assertEquals(
            LumenDepth.None,
            lumenDepth(LumenThemeElevation.Glow, LumenShadowLevel.Lg, light, isDark = false, elevationScale = 0f)
        )
        assertEquals(light.line, lumenCardPalette(light, LumenCardVariant.Default, LumenThemeElevation.Glow).border)
        assertEquals(LumenShadowLevel.Sm, lumenCardShadowLevel(LumenCardVariant.Default, aura.flatCards))
        assertEquals(LumenShadowLevel.Sm, lumenButtonShadowLevel(LumenButtonIntent.Primary, enabled = true, loading = false))
    }

    private fun assertPoints(points: Pair<Offset, Offset>, start: Offset, end: Offset) {
        assertEquals(start.x, points.first.x, Tolerance)
        assertEquals(start.y, points.first.y, Tolerance)
        assertEquals(end.x, points.second.x, Tolerance)
        assertEquals(end.y, points.second.y, Tolerance)
    }

    private companion object {
        const val Tolerance = 0.001f
    }
}
