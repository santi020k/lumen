// cspell:words argb lerp
package com.santi020k.lumen

import androidx.compose.runtime.Immutable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import kotlin.math.roundToInt

/** Weights resolve to 0.01 % steps, so token floats such as 0.55f mix with exact decimal weights. */
private const val LumenMixWeightSteps = 10_000

/** The share of a tone in the text of tone-secondary and tone-quiet buttons, as on the web. */
internal const val LumenToneTextMix = 0.55f

/** The share of a tone in the fill of a tone-secondary button, as on the web. */
internal const val LumenToneButtonSurfaceMix = 0.08f

/**
 * Mixes two colors like CSS `color-mix(in srgb, first weight, second)`. Each gamma-encoded 0–255
 * sRGB channel becomes round(first × weight + second × (1 − weight)), rounding halves up. Inputs are
 * read as opaque and the result is opaque. Unlike androidx `lerp`, which interpolates in Oklab,
 * this matches the browser result for the web adapters' derived borders and surfaces.
 */
internal fun lumenColorMix(first: Color, second: Color, firstWeight: Float): Color {
    require(firstWeight.isFinite() && firstWeight in 0f..1f) { "Mix weight must be between 0 and 1." }
    val weight = (firstWeight * LumenMixWeightSteps).roundToInt()
    val firstArgb = first.toArgb()
    val secondArgb = second.toArgb()

    fun channel(shift: Int): Int {
        val a = (firstArgb shr shift) and 0xFF
        val b = (secondArgb shr shift) and 0xFF
        return (a * weight + b * (LumenMixWeightSteps - weight) + LumenMixWeightSteps / 2) / LumenMixWeightSteps
    }

    return Color(red = channel(16), green = channel(8), blue = channel(0))
}

/** An opaque tone fill and its hairline border, mixed into the surface and line colors. */
@Immutable
internal data class LumenToneSurface(
    val background: Color,
    val border: Color
)

internal fun lumenToneSurface(
    colors: LumenColorPalette,
    tone: Color,
    surfaceWeight: Float,
    borderWeight: Float
): LumenToneSurface = LumenToneSurface(
    background = lumenColorMix(tone, colors.surface, surfaceWeight),
    border = lumenColorMix(tone, colors.line, borderWeight)
)

/**
 * The tone surface for [tone]. Warning mixes slightly more of its hue so the lighter yellow still
 * reads; every other tone shares the danger and success weights.
 */
internal fun lumenToneSurface(colors: LumenColorPalette, tone: LumenMetricTone): LumenToneSurface {
    val color = lumenMetricColor(colors, tone)
    return when (tone) {
        LumenMetricTone.Warning ->
            lumenToneSurface(colors, color, LumenColorMix.WarningToneSurface, LumenColorMix.WarningToneBorder)
        LumenMetricTone.Success ->
            lumenToneSurface(colors, color, LumenColorMix.SuccessToneSurface, LumenColorMix.SuccessToneBorder)
        LumenMetricTone.Accent, LumenMetricTone.Brand, LumenMetricTone.Danger, LumenMetricTone.Neutral ->
            lumenToneSurface(colors, color, LumenColorMix.DangerToneSurface, LumenColorMix.DangerToneBorder)
    }
}
