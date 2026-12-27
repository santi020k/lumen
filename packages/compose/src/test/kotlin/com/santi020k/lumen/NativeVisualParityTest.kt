package com.santi020k.lumen

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.luminance
import androidx.compose.ui.state.ToggleableState
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

/** Tranche 5 of the native visual parity work: buttons, badges, sliders, alerts and art. */
class NativeVisualParityTest {
    private val light = LumenColors.Light
    private val dark = LumenColors.Dark

    @Test
    fun outlineButtonsUseASurfaceFillLineBorderAndBrandPress() {
        for (colors in listOf(light, dark)) {
            assertEquals(
                LumenButtonPalette(colors.surface, colors.line, colors.ink),
                lumenIntentButtonPalette(colors, LumenButtonIntent.Outline)
            )
            assertEquals(
                LumenButtonPalette(colors.surface, lumenColorMix(colors.brand, colors.surface, 0.48f), colors.brand),
                lumenIntentButtonPalette(colors, LumenButtonIntent.Outline, pressed = true)
            )
        }
        val danger = lumenToneButtonPalette(light, LumenButtonIntent.Outline, LumenButtonTone.Danger)
        assertEquals(light.surface, danger.background)
        assertEquals(lumenColorMix(light.danger, light.line, LumenToneTextMix), danger.border)
        assertEquals(lumenColorMix(light.danger, light.ink, LumenToneTextMix), danger.foreground)
    }

    @Test
    fun defaultThemeSecondaryButtonsUseBrandSoftAndNamedThemesKeepTheirFill() {
        for (colors in listOf(light, dark)) {
            assertEquals(
                LumenButtonPalette(colors.brandSoft, Color.Transparent, colors.brand),
                lumenIntentButtonPalette(colors, LumenButtonIntent.Secondary, defaultTheme = true)
            )
            assertEquals(
                LumenButtonPalette(lumenColorMix(colors.brand, colors.surface, 0.12f), Color.Transparent, colors.brand),
                lumenIntentButtonPalette(colors, LumenButtonIntent.Secondary, defaultTheme = true, pressed = true)
            )
            assertEquals(
                LumenButtonPalette(colors.surfaceMuted, Color.Transparent, colors.ink),
                lumenIntentButtonPalette(colors, LumenButtonIntent.Secondary, defaultTheme = false, pressed = true)
            )
        }
        // Disabled secondary and outline actions keep the neutral disabled palette.
        assertEquals(lumenDisabledButtonPalette(light, LumenButtonIntent.Outline), lumenShownButtonPalette(
            lumenIntentButtonPalette(light, LumenButtonIntent.Outline), light, LumenButtonIntent.Outline, enabled = false, loading = false
        ))
    }

    @Test
    fun loadingButtonsDimLikeReactNative() {
        assertEquals(0.8f, lumenButtonContentAlpha(loading = true))
        assertEquals(1f, lumenButtonContentAlpha(loading = false))
    }

    @Test
    fun badgeVariantsMatchTheWebSolidAndOutlineBadges() {
        assertEquals(
            lumenBadgePalette(light, LumenBadgeTone.Success),
            lumenBadgePalette(light, LumenBadgeTone.Success, variant = LumenBadgeVariant.Soft)
        )
        assertEquals(
            LumenBadgePalette(light.brandSolid, light.brandSolid, light.onBrand),
            lumenBadgePalette(light, LumenBadgeTone.Neutral, variant = LumenBadgeVariant.Solid)
        )
        assertEquals(
            LumenBadgePalette(dark.danger, dark.danger, dark.onDanger),
            lumenBadgePalette(dark, LumenBadgeTone.Danger, variant = LumenBadgeVariant.Solid)
        )
        assertEquals(
            LumenBadgePalette(Color.Transparent, light.line, light.inkSoft),
            lumenBadgePalette(light, LumenBadgeTone.Neutral, variant = LumenBadgeVariant.Outline)
        )
        val outline = lumenBadgePalette(light, LumenBadgeTone.Warning, variant = LumenBadgeVariant.Outline)
        assertEquals(Color.Transparent, outline.background)
        assertEquals(lumenColorMix(light.warning, light.line, LumenToneTextMix), outline.border)
        assertEquals(light.ink, outline.foreground)
        for (tone in LumenBadgeTone.entries) {
            val solid = lumenBadgePalette(light, tone, variant = LumenBadgeVariant.Solid)
            assertEquals(1f, solid.background.alpha)
            assertTrue(solid.foreground != solid.background)
        }
    }

    @Test
    fun slidersUseTheSelectedMetricToneUntilDisabled() {
        for (colors in listOf(light, dark, dark.copy(warning = Color.Magenta))) {
            val tones = mapOf(
                LumenMetricTone.Brand to colors.brand, LumenMetricTone.Accent to colors.accent,
                LumenMetricTone.Neutral to colors.inkMuted, LumenMetricTone.Success to colors.success,
                LumenMetricTone.Warning to colors.warning, LumenMetricTone.Danger to colors.danger
            )
            for (tone in LumenMetricTone.entries) {
                assertEquals(Color.Magenta, lumenSliderActiveColor(colors, true, tone, Color.Magenta))
                assertEquals(colors.inkMuted, lumenSliderActiveColor(colors, false, tone, Color.Magenta))
                assertEquals(tones.getValue(tone), lumenSliderActiveColor(colors, enabled = true, tone = tone))
                assertEquals(colors.inkMuted, lumenSliderActiveColor(colors, enabled = false, tone = tone))
            }
        }
    }

    @Test
    fun slidersDrawStepTicksOnlyForTenIntervalsOrFewer() {
        assertEquals(0, lumenSliderTickCount(0))
        assertEquals(0, lumenSliderTickCount(-4))
        assertEquals(3, lumenSliderTickCount(1))
        assertEquals(6, lumenSliderTickCount(4))
        assertEquals(11, lumenSliderTickCount(9))
        assertEquals(0, lumenSliderTickCount(10))
        assertEquals(0, lumenSliderTickCount(99))
        assertEquals(0, lumenSliderTickCount(Int.MAX_VALUE))
    }

    @Test
    fun sliderFractionsClampAndRejectInvalidRanges() {
        assertEquals(0.72f, lumenSliderFraction(72f, 0f..100f), 0.0001f)
        assertEquals(0f, lumenSliderFraction(-5f, 0f..100f))
        assertEquals(1f, lumenSliderFraction(500f, 0f..100f))
        assertEquals(0f, lumenSliderFraction(Float.NaN, 0f..100f))
        assertEquals(0f, lumenSliderFraction(3f, 3f..3f))
        assertEquals(0f, lumenSliderFraction(1f, -Float.MAX_VALUE..Float.MAX_VALUE))
        assertEquals(light.brand, lumenSliderActiveColor(light, enabled = true))
        assertEquals(light.inkMuted, lumenSliderActiveColor(light, enabled = false))
    }

    @Test
    fun indeterminateCheckboxesAreMixedAndBecomeChecked() {
        assertEquals(ToggleableState.Off, lumenCheckboxState(checked = false, indeterminate = false))
        assertEquals(ToggleableState.On, lumenCheckboxState(checked = true, indeterminate = false))
        assertEquals(ToggleableState.Indeterminate, lumenCheckboxState(checked = true, indeterminate = true))
        assertEquals(ToggleableState.Indeterminate, lumenCheckboxState(checked = false, indeterminate = true))
        assertTrue(lumenCheckboxNextValue(checked = false, indeterminate = false))
        assertFalse(lumenCheckboxNextValue(checked = true, indeterminate = false))
        assertTrue(lumenCheckboxNextValue(checked = false, indeterminate = true))
        assertTrue(lumenCheckboxNextValue(checked = true, indeterminate = true))
    }

    @Test
    fun alertsLeadWithAToneIconAndToneAlertsDropTheirBorder() {
        assertEquals(LumenChromeIcons.Info, lumenAlertIconName(LumenAlertVariant.Default))
        assertEquals(LumenChromeIcons.CircleExclamationPoint, lumenAlertIconName(LumenAlertVariant.Destructive))
        assertEquals(LumenChromeIcons.CircleCheck, lumenAlertIconName(LumenAlertVariant.Success))
        assertEquals(LumenChromeIcons.TriangleExclamationPoint, lumenAlertIconName(LumenAlertVariant.Warning))
        assertEquals(light.brand, lumenAlertIconColor(light, LumenAlertVariant.Default))
        assertEquals(dark.warning, lumenAlertIconColor(dark, LumenAlertVariant.Warning))
        assertEquals(light.line, lumenAlertPalette(light, LumenAlertVariant.Default).border)
        for (variant in listOf(LumenAlertVariant.Destructive, LumenAlertVariant.Success, LumenAlertVariant.Warning)) {
            val palette = lumenAlertPalette(dark, variant)
            assertEquals(Color.Transparent, palette.border)
            assertEquals(1f, palette.background.alpha)
        }
        assertEquals(
            lumenColorMix(light.warning, light.surface, LumenAlertWarningFillMix),
            lumenAlertPalette(light, LumenAlertVariant.Warning).background
        )
    }

    @Test
    fun illustrationStrokesDoNotScaleWithTheArtwork() {
        assertEquals(LumenGraphics.StandardStrokeWidth, lumenIllustrationStrokeWidth())
    }

    @Test
    fun auroraGlowsFadeFromTheToneAtTheWebPositions() {
        val medium = lumenAuroraGlows(LumenBackdropIntensity.Medium)
        assertEquals(2, medium.size)
        assertEquals(0.28f * LumenBackdropIntensity.Medium.opacity, medium[0].alpha, 0.0001f)
        assertEquals(0.2f * LumenBackdropIntensity.Medium.opacity, medium[1].alpha, 0.0001f)
        assertFalse(medium[0].secondary)
        assertTrue(medium[1].secondary)
        val strong = lumenAuroraGlows(LumenBackdropIntensity.Strong)
        assertTrue(strong.zip(lumenAuroraGlows(LumenBackdropIntensity.Subtle)).all { (a, b) -> a.alpha > b.alpha })
        val (radiusX, radiusY) = lumenFarthestCornerEllipse(18f, 8f, 100f, 100f)
        assertEquals(82f * 1.4142135f, radiusX, 0.001f)
        assertEquals(92f * 1.4142135f, radiusY, 0.001f)
    }

    @Test
    fun uncheckedSwitchKeepsItsThumbAndEdgeAtThreeToOneInEveryTheme() {
        // The generated object lists every theme, so a new one is measured without editing this test.
        val named = LumenNamedThemes::class.java.methods
            .filter { it.parameterCount == 0 && it.returnType == LumenNamedTheme::class.java }
            .associate { it.name.removePrefix("get") to it.invoke(LumenNamedThemes) as LumenNamedTheme }
        assertTrue("Found only ${named.keys}", named.size >= 9)

        val palettes = named.flatMap { (name, theme) -> listOf("$name light" to theme.light, "$name dark" to theme.dark) } +
            listOf("default light" to light, "default dark" to dark)
        for ((name, colors) in palettes) {
            val switch = lumenSwitchUncheckedPalette(colors)
            assertEquals(LumenSwitchUncheckedPalette(colors.inkMuted, colors.surfaceStrong, colors.inkMuted), switch)
            assertContrast("$name thumb", switch.thumb, switch.track)
            for (background in listOf(colors.canvas, colors.surface, colors.surfaceMuted, colors.surfaceStrong)) {
                assertContrast("$name edge", switch.border, background)
            }
            assertContrast("$name checked thumb", colors.onBrand, colors.brandSolid)
        }
    }

    /** WCAG 1.4.11 asks for 3:1 between a control's parts and what they sit on. */
    private fun assertContrast(part: String, first: Color, second: Color) {
        val (lighter, darker) = listOf(first.luminance(), second.luminance()).sortedDescending()
        val ratio = (lighter + 0.05f) / (darker + 0.05f)
        assertTrue("$part is $ratio:1", ratio >= 3f)
    }
}
