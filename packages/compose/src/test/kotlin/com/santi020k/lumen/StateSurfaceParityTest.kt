package com.santi020k.lumen

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class StateSurfaceParityTest {
    private val light = LumenColors.Light
    private val dark = LumenColors.Dark

    @Test
    fun ratingStarsUseWarningForTheScoreAndLineForTheRest() {
        assertEquals(light.warning, lumenRatingStarColor(light, active = true))
        assertEquals(light.line, lumenRatingStarColor(light, active = false))
        assertEquals(dark.warning, lumenRatingStarColor(dark, active = true))
        assertEquals(dark.line, lumenRatingStarColor(dark, active = false))
        assertEquals(24.dp, LumenRatingStarSize)
        // Each star keeps the Android minimum hit slot around the smaller solid visual.
        assertTrue(LumenMinTouchTarget >= 48.dp)
    }

    @Test
    fun solidStarIsBuiltOnceFromTheCatalogPath() {
        assertTrue(LumenSolidStar === LumenSolidStar)
        assertEquals(24f, LumenSolidStar.viewportWidth)
        assertEquals(24f, LumenSolidStar.viewportHeight)
        assertEquals(24.dp, LumenSolidStar.defaultWidth)
    }

    @Test
    fun statValuesMixStatusTonesWithInkAndKeepBrandAndNeutral() {
        assertEquals(light.brand, lumenStatValueColor(light, LumenMetricTone.Brand))
        assertEquals(light.ink, lumenStatValueColor(light, LumenMetricTone.Neutral))
        assertEquals(Color(0xFF1A4939), lumenStatValueColor(light, LumenMetricTone.Success))
        assertEquals(Color(0xFF752322), lumenStatValueColor(light, LumenMetricTone.Danger))
        assertEquals(
            lumenColorMix(light.warning, light.ink, LumenToneTextMix),
            lumenStatValueColor(light, LumenMetricTone.Warning)
        )
        assertEquals(
            lumenColorMix(dark.accent, dark.ink, LumenToneTextMix),
            lumenStatValueColor(dark, LumenMetricTone.Accent)
        )
    }

    @Test
    fun statIconTilesTintTheSurfaceByTone() {
        assertEquals(light.brandSoft, lumenStatIconFill(light, LumenMetricTone.Brand))
        assertEquals(light.brandSoft, lumenStatIconFill(light, LumenMetricTone.Neutral))
        assertEquals(light.brand, lumenStatIconColor(light, LumenMetricTone.Neutral))
        assertEquals(lumenStatValueColor(light, LumenMetricTone.Danger), lumenStatIconColor(light, LumenMetricTone.Danger))
        assertEquals(Color(0xFFF5ECE2), lumenStatIconFill(light, LumenMetricTone.Warning))
        assertEquals(Color(0xFFF7E5E4), lumenStatIconFill(light, LumenMetricTone.Danger))
        assertEquals(
            lumenColorMix(dark.success, dark.surface, LumenStatIconFillMix),
            lumenStatIconFill(dark, LumenMetricTone.Success)
        )
        // Every tinted tile stays opaque over page content.
        LumenMetricTone.entries.forEach { tone -> assertEquals(1f, lumenStatIconFill(light, tone).alpha) }
        assertEquals(32.dp, LumenStatIconSize)
    }

    @Test
    fun emptyStateDrawsAMutedDashedEdgeOverAnOpaqueQuietFill() {
        assertEquals(Color(0xFFA8A8B2), lumenEmptyStateBorder(light))
        assertEquals(Color(0xFFF7F7F9), lumenEmptyStateFill(light))
        assertEquals(lumenColorMix(dark.inkMuted, dark.line, LumenEmptyStateBorderMix), lumenEmptyStateBorder(dark))
        assertEquals(lumenColorMix(dark.surfaceMuted, dark.surface, LumenEmptyStateFillMix), lumenEmptyStateFill(dark))
        assertEquals(1f, lumenEmptyStateFill(dark).alpha)
    }

    @Test
    fun errorStateGraphicsCarryTheToneWhileOfflineStaysNeutral() {
        assertEquals(light.danger, lumenErrorStateGraphicColor(light, LumenErrorStateKind.Error))
        assertEquals(light.inkMuted, lumenErrorStateGraphicColor(light, LumenErrorStateKind.Offline))
        assertEquals(dark.danger, lumenErrorStateGraphicColor(dark, LumenErrorStateKind.Error))
    }

    @Test
    fun disclosureChevronTurnsOverWhenExpandedAndHeaderFillsOnlyWhilePressed() {
        assertEquals(0f, lumenDisclosureIndicatorRotation(expanded = false))
        assertEquals(180f, lumenDisclosureIndicatorRotation(expanded = true))
        assertEquals(light.surfaceMuted, lumenDisclosureHeaderFill(light, pressed = true))
        assertEquals(Color.Transparent, lumenDisclosureHeaderFill(light, pressed = false))
        assertEquals(56.dp, LumenDisclosureHeaderMinHeight)
        assertEquals(32.dp, LumenDisclosureIndicatorSize)
    }

    @Test
    fun unframedDisclosureUsesTheFlushInsetAndRowRadius() {
        assertEquals(LumenSpacing.Lg, lumenDisclosureInset(LumenDisclosureVariant.Default))
        assertEquals(LumenSurfaceRadius.Lg, lumenDisclosureHeaderRadius(LumenDisclosureVariant.Default))
        // As the web flush accordion item: a 4 dp inset, so the pressed fill doesn't touch the title.
        assertEquals(LumenSpacing.Xs, lumenDisclosureInset(LumenDisclosureVariant.Unframed))
        assertEquals(LumenSurfaceRadius.Md, lumenDisclosureHeaderRadius(LumenDisclosureVariant.Unframed))
    }
}
