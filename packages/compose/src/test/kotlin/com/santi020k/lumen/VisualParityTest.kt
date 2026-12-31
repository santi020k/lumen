package com.santi020k.lumen

import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Shapes
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.DpOffset
import androidx.compose.ui.unit.dp
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Test

class VisualParityTest {
    private val light = LumenColors.Light
    private val dark = LumenColors.Dark

    @Test
    fun cardPressIsSubtlerThanACompactControlAndAlwaysReturnsToRest() {
        for (intensity in LumenMotionIntensity.entries) {
            assertEquals(1f, lumenCardPressScale(false, intensity), 0f)
            assertEquals((1f + intensity.pressScale) / 2f, lumenCardPressScale(true, intensity), 0f)
        }
    }

    @Test
    fun colorMixMatchesCssSrgbChannelArithmetic() {
        // color-mix(in srgb, line 55%, surface) for the default light and dark card borders.
        assertEquals(Color(0xFFE4E4E8), lumenColorMix(light.line, light.surface, LumenColorMix.CardBorder))
        assertEquals(Color(0xFF33333B), lumenColorMix(dark.line, dark.surface, LumenColorMix.CardBorder))
        // color-mix(in srgb, danger 70%, line) for an invalid field at rest.
        assertEquals(Color(0xFFC35B58), lumenColorMix(light.danger, light.line, LumenColorMix.InvalidBorder))
        assertEquals(Color(0xFF752322), lumenColorMix(light.danger, light.ink, LumenToneTextMix))
    }

    @Test
    fun colorMixHandlesEndpointsHalvesAndTranslucentInput() {
        assertEquals(light.danger, lumenColorMix(light.danger, light.surface, 1f))
        assertEquals(light.surface, lumenColorMix(light.danger, light.surface, 0f))
        assertEquals(Color(0xFF010101), lumenColorMix(Color(0xFF000000), Color(0xFF010101), 0.5f))
        assertEquals(Color(0xFFFF0000), lumenColorMix(Color(0x80FF0000), Color.Black, 1f))
        assertEquals(1f, lumenColorMix(Color.Transparent, Color.Transparent, 0.5f).alpha)
        assertThrows(IllegalArgumentException::class.java) { lumenColorMix(light.ink, light.surface, 1.5f) }
        assertThrows(IllegalArgumentException::class.java) { lumenColorMix(light.ink, light.surface, Float.NaN) }
    }

    @Test
    fun toneSurfacesMixIntoSurfaceAndLine() {
        assertEquals(
            LumenToneSurface(Color(0xFFFBF2F2), Color(0xFFCAA6AA)),
            lumenToneSurface(light, LumenMetricTone.Danger)
        )
        assertEquals(
            LumenToneSurface(Color(0xFFF8F3EB), Color(0xFFC3AE98)),
            lumenToneSurface(light, LumenMetricTone.Warning)
        )
        assertEquals(Color(0xFFF1F6F4), lumenToneSurface(light, LumenMetricTone.Success).background)
        for (tone in LumenMetricTone.entries) {
            val surface = lumenToneSurface(dark, tone)
            assertEquals(1f, surface.background.alpha)
            assertEquals(1f, surface.border.alpha)
        }
    }

    @Test
    fun defaultDepthDrawsTheSchemeTokenShadow() {
        assertEquals(LumenDepth.Token(LumenShadows.Light.sm), lumenDepth(null, LumenShadowLevel.Sm, light, isDark = false))
        assertEquals(LumenDepth.Token(LumenShadows.Dark.sm), lumenDepth(null, LumenShadowLevel.Sm, dark, isDark = true))
        assertEquals(LumenDepth.Token(LumenShadows.Light.lg), lumenDepth(null, LumenShadowLevel.Lg, light, isDark = false))
        assertEquals(LumenDepth.Token(LumenShadows.Dark.md), lumenDepth(null, LumenShadowLevel.Md, dark, isDark = true))
    }

    @Test
    fun namedTreatmentsKeepTheirDepthAndDarkSoftAvoidsTheBrandGlow() {
        assertEquals(
            LumenDepth.Soft(light.brandSolid.copy(alpha = LumenSoftShadowOpacity), LumenElevation.Raised),
            lumenDepth(LumenThemeElevation.Soft, LumenShadowLevel.Sm, light, isDark = false)
        )
        assertEquals(
            LumenDepth.Soft(light.brandSolid.copy(alpha = LumenSoftShadowOpacity), LumenElevation.Overlay),
            lumenDepth(LumenThemeElevation.Soft, LumenShadowLevel.Lg, light, isDark = false)
        )
        assertEquals(
            LumenDepth.Token(LumenShadows.Dark.sm),
            lumenDepth(LumenThemeElevation.Soft, LumenShadowLevel.Sm, dark, isDark = true)
        )
        assertEquals(
            LumenDepth.Ring(dark.ink.copy(alpha = LumenRingOpacity)),
            lumenDepth(LumenThemeElevation.Ring, LumenShadowLevel.Sm, dark, isDark = true)
        )
        assertEquals(
            LumenDepth.Offset(light.line, LumenOffsetShadowDistance),
            lumenDepth(LumenThemeElevation.Offset, LumenShadowLevel.Sm, light, isDark = false)
        )
    }

    @Test
    fun elevationScaleFlattensOrScalesShadowGeometry() {
        for (elevation in listOf(null) + LumenThemeElevation.entries) {
            assertEquals(LumenDepth.None, lumenDepth(elevation, LumenShadowLevel.Sm, light, false, elevationScale = 0f))
        }
        val doubled = lumenDepth(null, LumenShadowLevel.Md, light, isDark = false, elevationScale = 2f)
        assertEquals(
            LumenDepth.Token(LumenShadowToken(Color(0xFF1A1A23), 0.14f, 0.dp, 8.dp, 24.dp, (-6).dp)),
            doubled
        )
    }

    @Test
    fun tokenShadowsKeepCssBoxShadowGeometry() {
        val shadow = LumenShadows.Light.md.toShadow()
        assertEquals(12.dp, shadow.radius)
        assertEquals((-3).dp, shadow.spread)
        assertEquals(DpOffset(0.dp, 4.dp), shadow.offset)
        assertEquals(0.14f, shadow.alpha)
        assertEquals(Color(0xFF1A1A23), shadow.color)
    }

    @Test
    fun cardBordersMixTowardTheSurfaceUnlessAThemeOwnsElevation() {
        assertEquals(LumenCardPalette(light.surface, Color(0xFFE4E4E8)), lumenCardPalette(light, LumenCardVariant.Default))
        assertEquals(Color(0xFF33333B), lumenCardPalette(dark, LumenCardVariant.Default).border)
        for (elevation in LumenThemeElevation.entries) {
            assertEquals(light.line, lumenCardPalette(light, LumenCardVariant.Default, elevation).border)
        }
        assertEquals(LumenCardPalette(light.surfaceMuted, Color.Transparent), lumenCardPalette(light, LumenCardVariant.Muted))
        assertEquals(LumenShadowLevel.Sm, lumenCardShadowLevel(LumenCardVariant.Default))
        assertEquals(LumenShadowLevel.Sm, lumenCardShadowLevel(LumenCardVariant.Success))
        assertNull(lumenCardShadowLevel(LumenCardVariant.Muted))
    }

    @Test
    fun alertsUseOpaqueToneSurfacesInkTextAndNeutralDepthOnly() {
        assertEquals(LumenAlertPalette(light.surface, light.line, light.ink), lumenAlertPalette(light, LumenAlertVariant.Default))
        // Inline tone alerts drop the border and tint one step stronger than a toast, as on the web.
        assertEquals(
            LumenAlertPalette(lumenColorMix(light.danger, light.surface, LumenAlertToneFillMix), Color.Transparent, light.ink),
            lumenAlertPalette(light, LumenAlertVariant.Destructive)
        )
        assertEquals(dark.ink, lumenAlertPalette(dark, LumenAlertVariant.Warning).foreground)
        assertEquals(LumenShadowLevel.Sm, lumenAlertShadowLevel(LumenAlertVariant.Default))
        for (variant in listOf(LumenAlertVariant.Destructive, LumenAlertVariant.Success, LumenAlertVariant.Warning)) {
            assertNull(lumenAlertShadowLevel(variant))
        }
        assertEquals(LumenShadowLevel.Lg, LumenToastShadowLevel)
    }

    @Test
    fun bannersUseOpaqueToneSurfacesAndLeadingToneIcons() {
        assertEquals(
            LumenBannerPalette(light.brand, light.surface, light.line),
            lumenBannerPalette(light, LumenBannerVariant.Default)
        )
        assertEquals(
            LumenBannerPalette(light.warning, Color(0xFFF8F3EB), Color(0xFFC3AE98)),
            lumenBannerPalette(light, LumenBannerVariant.Warning)
        )
        assertEquals(LumenChromeIcons.TriangleExclamationPoint, lumenStatusBarIconName(LumenBannerVariant.Warning.metricTone()))
        assertEquals(LumenChromeIcons.OctagonX, lumenStatusBarIconName(LumenBannerVariant.Destructive.metricTone()))
        assertEquals(LumenChromeIcons.Info, lumenStatusBarIconName(LumenBannerVariant.Default.metricTone()))
    }

    @Test
    fun badgesUseOpaqueToneSurfacesAndReadableText() {
        assertEquals(LumenBadgePalette(light.surfaceMuted, light.line, light.inkSoft), lumenBadgePalette(light, LumenBadgeTone.Neutral))
        assertEquals(
            LumenBadgePalette(Color(0xFFF8F3EB), Color(0xFFC3AE98), light.ink),
            lumenBadgePalette(light, LumenBadgeTone.Warning)
        )
        assertEquals(Color(0xFF1A523D), lumenBadgePalette(light, LumenBadgeTone.Success).foreground)
        assertEquals(light.danger, lumenBadgePalette(light, LumenBadgeTone.Danger).foreground)
        assertEquals(Color.Blue, lumenBadgePalette(light, LumenBadgeTone.Danger, statusText = Color.Blue).foreground)
    }

    @Test
    fun buttonPalettesFollowTheWebIntentsAndToneRules() {
        assertEquals(
            LumenButtonPalette(light.surfaceMuted, Color.Transparent, light.ink),
            lumenIntentButtonPalette(light, LumenButtonIntent.Secondary)
        )
        assertEquals(
            LumenButtonPalette(light.brandSolid, light.brandSolid, light.onBrand),
            lumenIntentButtonPalette(light, LumenButtonIntent.Primary)
        )
        assertEquals(
            LumenButtonPalette(dark.ink, dark.ink, dark.surface),
            lumenIntentButtonPalette(dark, LumenButtonIntent.Primary, inkActions = true)
        )
        assertEquals(
            LumenButtonPalette(Color(0xFFFAEEED), Color.Transparent, Color(0xFF752322)),
            lumenToneButtonPalette(light, LumenButtonIntent.Secondary, LumenButtonTone.Danger)
        )
        assertEquals(FontWeight(600), LumenButtonLabelWeight)
    }

    @Test
    fun disabledButtonsAreNeutralAndLoadingButtonsKeepTheirPalette() {
        val primary = lumenIntentButtonPalette(light, LumenButtonIntent.Primary)
        val neutral = LumenButtonPalette(light.surfaceMuted, light.line, light.inkMuted)
        for (intent in LumenButtonIntent.entries.filter { it != LumenButtonIntent.Quiet }) {
            assertEquals(neutral, lumenDisabledButtonPalette(light, intent))
        }
        assertEquals(
            LumenButtonPalette(Color.Transparent, Color.Transparent, dark.inkMuted),
            lumenDisabledButtonPalette(dark, LumenButtonIntent.Quiet)
        )
        assertEquals(neutral, lumenShownButtonPalette(primary, light, LumenButtonIntent.Primary, enabled = false, loading = false))
        assertEquals(primary, lumenShownButtonPalette(primary, light, LumenButtonIntent.Primary, enabled = false, loading = true))
        assertEquals(primary, lumenShownButtonPalette(primary, light, LumenButtonIntent.Primary, enabled = true, loading = false))
    }

    @Test
    fun onlyActivePrimaryButtonsTakeTheSmallDepth() {
        assertEquals(LumenShadowLevel.Sm, lumenButtonShadowLevel(LumenButtonIntent.Primary, enabled = true, loading = false))
        assertEquals(LumenShadowLevel.Sm, lumenButtonShadowLevel(LumenButtonIntent.Primary, enabled = true, loading = true))
        assertNull(lumenButtonShadowLevel(LumenButtonIntent.Primary, enabled = false, loading = false))
        assertNull(lumenButtonShadowLevel(LumenButtonIntent.Secondary, enabled = true, loading = false))
        assertNull(lumenButtonShadowLevel(LumenButtonIntent.Danger, enabled = true, loading = false))
    }

    @Test
    fun fieldPalettesFollowFocusInvalidReadOnlyAndDisabledStates() {
        assertEquals(
            LumenFieldPalette(light.surface, light.line, light.ink),
            lumenFieldPalette(light, enabled = true, readOnly = false, invalid = false, focused = false)
        )
        assertEquals(light.brand, lumenFieldPalette(light, true, false, invalid = false, focused = true).border)
        assertEquals(Color(0xFFC35B58), lumenFieldPalette(light, true, false, invalid = true, focused = false).border)
        assertEquals(light.danger, lumenFieldPalette(light, true, false, invalid = true, focused = true).border)
        assertEquals(dark.surfaceMuted, lumenFieldPalette(dark, true, readOnly = true, invalid = false, focused = false).container)
        assertEquals(
            LumenFieldPalette(light.surfaceMuted, light.line, light.inkMuted),
            lumenFieldPalette(light, enabled = false, readOnly = false, invalid = true, focused = true)
        )
    }

    @Test
    fun materialShapesFollowLumenRadiiInsteadOfMaterialDefaults() {
        val shapes = lumenMaterialShapes(radii = null, scale = 1f)
        assertEquals(RoundedCornerShape(LumenRadius.Sm), shapes.extraSmall)
        assertEquals(RoundedCornerShape(LumenRadius.Sm), shapes.small)
        assertEquals(RoundedCornerShape(LumenRadius.Md), shapes.medium)
        assertEquals(RoundedCornerShape(LumenRadius.Lg), shapes.large)
        assertEquals(RoundedCornerShape(LumenRadius.Lg), shapes.extraLarge)

        val classic = lumenMaterialShapes(LumenThemeRadii(6f, 10f, 12f), scale = 1f)
        assertEquals(RoundedCornerShape(6.dp), classic.extraSmall)
        assertEquals(RoundedCornerShape(12.dp), classic.extraLarge)

        assertTrue(lumenInheritsShapes(Shapes(), scoped = null))
        assertTrue(lumenInheritsShapes(shapes, scoped = shapes))
        assertFalse(lumenInheritsShapes(shapes, scoped = null))
        assertFalse(lumenInheritsShapes(Shapes(extraLarge = RoundedCornerShape(2.dp)), scoped = shapes))
    }

    @Test
    fun controlMetricsDriveButtonAndIconButtonHeights() {
        assertEquals(LumenControlMetrics.SmHeight, LumenButtonMetrics.resolve(LumenControlSize.Sm).minHeight)
        assertEquals(LumenControlMetrics.MdHeight, LumenButtonMetrics.resolve(LumenControlSize.Md).minHeight)
        assertEquals(LumenControlMetrics.LgHeight, LumenButtonMetrics.resolve(LumenControlSize.Lg).minHeight)
        assertEquals(LumenControlMetrics.LgHeight, LumenIconButtonMetrics.resolve(LumenControlSize.Lg).touchTarget)
    }
}
