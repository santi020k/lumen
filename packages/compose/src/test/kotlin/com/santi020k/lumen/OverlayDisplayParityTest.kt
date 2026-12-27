package com.santi020k.lumen

import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class OverlayDisplayParityTest {
    private val light = LumenColors.Light
    private val dark = LumenColors.Dark

    @Test
    fun everyOverlayUsesOneInkTintedScrimInLightAndBlackInDark() {
        val lightScrim = lumenScrimColor(isDark = false)
        // hsl(240 16% 8%) at 48 %, as the web backdrop. Color keeps 8-bit alpha.
        assertEquals(Color(0xFF111118).copy(alpha = 0.48f), lightScrim)
        assertEquals(0.48f, lightScrim.alpha, 0.005f)
        val darkScrim = lumenScrimColor(isDark = true)
        assertEquals(Color.Black.copy(alpha = 0.6f), darkScrim)
        assertEquals(0.6f, darkScrim.alpha, 0.005f)
        // Dialog windows dim with black at the same opacity as the drawn scrim.
        assertEquals(0.48f, lumenScrimDimAmount(isDark = false), 0f)
        assertEquals(0.6f, lumenScrimDimAmount(isDark = true), 0f)
    }

    @Test
    fun scrollEdgeDividersAppearOnlyWhileTheBodyScrolls() {
        assertEquals(LumenScrollEdges(top = false, bottom = false), lumenScrollEdges(true, false, false))
        assertEquals(LumenScrollEdges(top = true, bottom = false), lumenScrollEdges(true, true, false))
        assertEquals(LumenScrollEdges(top = false, bottom = true), lumenScrollEdges(true, false, true))
        assertEquals(LumenScrollEdges(top = true, bottom = true), lumenScrollEdges(true, true, true))
        // Without a heading there is nothing to separate at the top.
        assertEquals(LumenScrollEdges(top = false, bottom = true), lumenScrollEdges(false, true, true))
    }

    @Test
    fun menuRowsUseInkAndMixDangerTowardInkForDestructiveActions() {
        assertEquals(LumenMenuItemStyle(light.ink, light.inkSoft, 1f), lumenMenuItemStyle(light, destructive = false, enabled = true))
        val danger = lumenColorMix(light.danger, light.ink, LumenFieldErrorTextMix)
        assertEquals(LumenMenuItemStyle(danger, danger, 1f), lumenMenuItemStyle(light, destructive = true, enabled = true))
        val override = Color(0xFF8A1C1C)
        assertEquals(LumenMenuItemStyle(override, override, 1f), lumenMenuItemStyle(light, true, true, statusText = override))
        val disabled = LumenMenuItemStyle(dark.inkMuted, dark.inkMuted, LumenMenuDisabledOpacity)
        assertEquals(disabled, lumenMenuItemStyle(dark, destructive = false, enabled = false))
        assertEquals(disabled, lumenMenuItemStyle(dark, destructive = true, enabled = false))
        assertEquals(0.62f, LumenMenuDisabledOpacity, 0f)
        assertEquals(4.dp, LumenMenuInset)
        assertEquals(160.dp, LumenMenuMinWidth)
        // The web's 0.375rem 0.5rem row padding; the row keeps the 48 dp hit slot around it.
        assertEquals(PaddingValues(horizontal = 8.dp, vertical = 6.dp), LumenMenuItemPadding)
    }

    @Test
    fun menuItemsAcceptACatalogIconNameWithoutAVector() {
        val named = LumenMenuItem("Duplicate", leadingIconName = LumenChromeIcons.Copy) {}
        assertEquals(LumenChromeIcons.Copy, named.leadingIconName)
        assertEquals(null, named.leadingIcon)

        val plain = LumenMenuItem("Archive", enabled = false) {}
        assertEquals(null, plain.leadingIconName)
        assertEquals(null, plain.leadingIcon)
        assertFalse(plain.enabled)
    }

    @Test
    fun menuSeparatorSetsTheFirstDestructiveRunApart() {
        val items = listOf(false, false, true, true)
        assertEquals(listOf(false, false, true, false), items.indices.map { lumenMenuSeparatorBefore(items, it) })
        assertFalse(lumenMenuSeparatorBefore(listOf(true, false), 0))
        assertFalse(lumenMenuSeparatorBefore(listOf(true, true), 1))
        assertFalse(lumenMenuSeparatorBefore(emptyList(), 0))
        assertFalse(lumenMenuSeparatorBefore(listOf(false, true), 5))
    }

    @Test
    fun tooltipsAreInvertedInEitherScheme() {
        assertEquals(LumenTooltipStyle(light.ink, light.canvas), lumenTooltipStyle(light))
        assertEquals(LumenTooltipStyle(dark.ink, dark.canvas), lumenTooltipStyle(dark))
        // The web's 16 rem.
        assertEquals(256.dp, LumenTooltipMaxWidth)
    }

    @Test
    fun selectedNavigationDestinationSitsOnABrandSoftPillWithAnInkLabel() {
        assertEquals(
            LumenNavigationItemStyle(light.brand, light.ink, light.brandSoft),
            lumenNavigationItemStyle(light, selected = true, enabled = true)
        )
        assertEquals(
            LumenNavigationItemStyle(light.inkMuted, light.inkMuted, Color.Transparent),
            lumenNavigationItemStyle(light, selected = false, enabled = true)
        )
        val disabled = lumenNavigationItemStyle(dark, selected = false, enabled = false)
        assertEquals(dark.inkMuted.copy(alpha = LumenNavigationDisabledOpacity), disabled.icon)
        assertEquals(dark.inkMuted.copy(alpha = LumenNavigationDisabledOpacity), disabled.label)
        assertEquals(dark.brandSoft, lumenNavigationItemStyle(dark, selected = true, enabled = false).indicator)
    }

    @Test
    fun topAppBarHairlineAppearsOnlyWhenContentScrollsBeneath() {
        assertTrue(lumenTopAppBarShowsHairline(hasScrollBehavior = false, overlappedFraction = 0f))
        assertFalse(lumenTopAppBarShowsHairline(hasScrollBehavior = true, overlappedFraction = 0f))
        assertFalse(lumenTopAppBarShowsHairline(hasScrollBehavior = true, overlappedFraction = 0.01f))
        assertTrue(lumenTopAppBarShowsHairline(hasScrollBehavior = true, overlappedFraction = 1f))
        assertEquals(56.dp, LumenTopAppBarHeight)
    }

    @Test
    fun countPillsAreSoftInkOnSurfaceMutedInsideALineHairline() {
        assertEquals(LumenCountPillStyle(light.surfaceMuted, light.line, light.inkSoft), lumenCountPillStyle(light))
        assertEquals(LumenCountPillStyle(dark.surfaceMuted, dark.line, dark.inkSoft), lumenCountPillStyle(dark))
        assertEquals(22.dp, LumenCountPillMinHeight)
        assertEquals(700, LumenCountPillWeight)
        assertEquals(PaddingValues(horizontal = 8.dp), LumenCountPillPadding)
        // Section titles track as the web's -0.01em.
        assertEquals(-0.01f, LumenSectionTitleTracking, 0f)
    }

    @Test
    fun skeletonDotsCenterThinLinesAndScaleWithDensity() {
        val thin = lumenSkeletonDots(Size(20f, 3f), 5f)
        assertEquals(4, thin.size)
        assertEquals(Offset(2.5f, 1.5f), thin.first())
        assertEquals(Offset(17.5f, 1.5f), thin.last())
        val block = lumenSkeletonDots(Size(32f, 32f), 10f)
        assertEquals(9, block.size)
        assertEquals(Offset(16f, 16f), block[4])
        assertTrue(lumenSkeletonDots(Size.Zero, 5f).isEmpty())
    }

    @Test
    fun skeletonPulsesSlowlyAndStaysStillWhenAnimationsAreRemoved() {
        assertEquals(LumenSkeletonMotion(animated = true, minAlpha = 0.55f, halfCycleMillis = 800), lumenSkeletonMotion(false))
        assertEquals(LumenSkeletonMotion(animated = false, minAlpha = 1f, halfCycleMillis = 0), lumenSkeletonMotion(true))
        assertEquals(1_600, LumenSkeletonPulseCycleMillis)
        // CSS ease-in-out, as the web keyframes.
        assertEquals(CubicBezierEasing(0.42f, 0f, 0.58f, 1f), LumenSkeletonPulseEasing)
    }

    @Test
    fun onlyAZeroAnimatorScaleCountsAsReducedMotion() {
        assertTrue(lumenReducedMotion(0f))
        assertFalse(lumenReducedMotion(1f))
        assertFalse(lumenReducedMotion(0.5f))
        assertFalse(lumenReducedMotion(10f))
    }

    @Test
    fun spinnerIsACompactBrandRingOnALineTrack() {
        assertEquals(20.dp, LumenSpinnerSize)
        assertEquals(2.5.dp, LumenSpinnerStrokeWidth)
        assertEquals(light.line, lumenSpinnerTrackColor(light, tint = null))
        assertEquals(Color.Transparent, lumenSpinnerTrackColor(light, tint = light.onBrand))
    }

    @Test
    fun gaugeRingMatchesTheOtherNativeAdaptersAndClampsItsSweep() {
        assertEquals(108.dp, LumenGaugeMetrics.Size)
        assertEquals(10.dp, LumenGaugeMetrics.StrokeWidth)
        assertEquals(44.dp, LumenGaugeMetrics.Radius)
        // The centerline oval sits 10 dp inside the square, leaving 5 dp outside the stroke.
        assertEquals(10.dp, lumenGaugeArcInset())
        assertEquals(-90f, LumenGaugeMetrics.StartAngle, 0f)
        assertEquals(0f, lumenGaugeSweep(0f), 0f)
        assertEquals(259.2f, lumenGaugeSweep(0.72f), 0.001f)
        assertEquals(360f, lumenGaugeSweep(1f), 0f)
        assertEquals(360f, lumenGaugeSweep(4f), 0f)
        assertEquals(0f, lumenGaugeSweep(-1f), 0f)
        assertEquals(0f, lumenGaugeSweep(Float.NaN), 0f)
        assertEquals(0f, lumenGaugeSweep(Float.POSITIVE_INFINITY), 0f)
    }

    @Test
    fun agendaHairlinesUseTheCardBorderMix() {
        // The agenda and schedule rules use the line mixed 55 % toward the surface.
        assertEquals(
            lumenColorMix(light.line, light.surface, LumenColorMix.CardBorder),
            lumenCardPalette(light, LumenCardVariant.Default, elevation = null).border
        )
        assertEquals(0.55f, LumenColorMix.CardBorder, 0f)
    }

    @Test
    fun scheduleEventsAreBrandSoftBlocksWithABrandBar() {
        val rest = lumenScheduleEventChrome(light, pressed = false, dimmed = false)
        assertEquals(LumenScheduleEventChrome(light.brandSoft, light.brand, light.ink, light.inkSoft, 1f), rest)
        val pressed = lumenScheduleEventChrome(light, pressed = true, dimmed = false)
        assertEquals(lumenColorMix(light.brand, light.brandSoft, LumenScheduleEventPressedMix), pressed.fill)
        val dimmed = lumenScheduleEventChrome(dark, pressed = true, dimmed = true)
        assertEquals(dark.brandSoft, dimmed.fill)
        assertEquals(LumenControlMetrics.DisabledOpacity, dimmed.alpha, 0f)
        assertEquals(3.dp, LumenScheduleEventBarWidth)
    }

    @Test
    fun kanbanColumnsAreQuietLanesAndCardsAreTheOnlyFramedLayer() {
        val chrome = lumenKanbanChrome(light)
        assertEquals(light.surfaceMuted, chrome.columnFill)
        assertEquals(12.dp, chrome.columnPadding)
        assertEquals(8.dp, chrome.columnGap)
        assertEquals(light.surface, chrome.cardFill)
        assertEquals(lumenColorMix(light.line, light.surface, LumenColorMix.CardBorder), chrome.cardBorder)
        assertEquals(LumenShadowLevel.Sm, chrome.cardShadow)
        assertEquals(14.dp, chrome.cardHorizontalPadding)
        assertEquals(12.dp, chrome.cardVerticalPadding)
        assertEquals(13.sp, LumenKanbanTitleSize)
        // Named themes with their own elevation keep the full line for the card edge.
        assertEquals(light.line, lumenKanbanChrome(light, LumenThemeElevation.Ring).cardBorder)
    }

    @Test
    fun kanbanMoveControlsPointTowardTheirDestination() {
        assertEquals(LumenChromeIcons.ChevronLeft, lumenKanbanMoveIcon(fromColumn = 1, toColumn = 0, fromIndex = 0, toIndex = 2))
        assertEquals(LumenChromeIcons.ChevronRight, lumenKanbanMoveIcon(fromColumn = 1, toColumn = 3, fromIndex = 2, toIndex = 0))
        assertEquals(LumenChromeIcons.ArrowUp, lumenKanbanMoveIcon(fromColumn = 0, toColumn = 0, fromIndex = 2, toIndex = 1))
        assertEquals(LumenChromeIcons.ArrowDown, lumenKanbanMoveIcon(fromColumn = 0, toColumn = 0, fromIndex = 0, toIndex = 1))
        // Move controls keep the Android hit slot around their smaller visual.
        assertTrue(LumenKanbanMoveVisualSize < LumenMinTouchTarget)
    }
}
