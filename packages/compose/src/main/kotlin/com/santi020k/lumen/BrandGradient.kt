package com.santi020k.lumen

import androidx.compose.foundation.background
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.LinearGradientShader
import androidx.compose.ui.graphics.RectangleShape
import androidx.compose.ui.graphics.Shader
import androidx.compose.ui.graphics.ShaderBrush
import androidx.compose.ui.graphics.Shape
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.sin

/**
 * A brand gradient that a named theme paints on its large filled brand surfaces: primary buttons
 * and icon buttons, the solid neutral badge, progress fills and selected calendar days.
 *
 * [angle] follows CSS `linear-gradient`: 0 points up, 90 to the right, and 135 runs from the
 * top-start corner to the bottom-end one. Like the web, the angle is physical, so right-to-left
 * layouts don't mirror it. Each scheme lists at least two stops; generated themes list three,
 * with the scheme's `brandSolid` in the middle. Disabled actions, tones and the outline,
 * secondary and quiet variants stay solid, and focus rings, borders, text and charts keep
 * `brandSolid`. When Android asks for more contrast, every surface draws the solid `brandSolid`
 * fill instead, as the web does under `prefers-contrast: more`.
 */
@Immutable
data class LumenBrandGradient(
    val angle: Float,
    val light: List<Color>,
    val dark: List<Color>
) {
    init {
        require(angle.isFinite() && angle in 0f..360f)
        require(light.size >= 2 && dark.size >= 2)
    }

    /** The stops for the light or the dark scheme. */
    fun colors(isDark: Boolean): List<Color> = if (isDark) dark else light

    /**
     * A linear gradient for the light or the dark scheme. The brush fits itself to the area it
     * fills, so pass it to `Modifier.background(brush, shape)` or a `DrawScope` call.
     */
    fun brush(isDark: Boolean): Brush = LumenAngleGradientBrush(angle, colors(isDark))
}

/** A linear gradient whose start and end follow the CSS angle across the size it is drawn at. */
private data class LumenAngleGradientBrush(val angle: Float, val stops: List<Color>) : ShaderBrush() {
    override fun createShader(size: Size): Shader {
        val (start, end) = lumenGradientPoints(angle, size)
        return LinearGradientShader(from = start, to = end, colors = stops)
    }
}

/**
 * The start and end of a CSS gradient line at [angle] across [size]. The line passes through the
 * center and is long enough that the first and last stops reach the corners, as in CSS.
 */
internal fun lumenGradientPoints(angle: Float, size: Size): Pair<Offset, Offset> {
    val radians = Math.toRadians(angle.toDouble())
    val dx = sin(radians).toFloat()
    val dy = -cos(radians).toFloat()
    val half = (abs(size.width * dx) + abs(size.height * dy)) / 2f
    val centerX = size.width / 2f
    val centerY = size.height / 2f
    return Offset(centerX - dx * half, centerY - dy * half) to Offset(centerX + dx * half, centerY + dy * half)
}

/**
 * The brush for [gradient] in the enclosing scheme, or null when there is no gradient or the
 * system asks for more contrast, so the surface keeps its solid fill.
 */
@Composable
internal fun lumenBrandBrush(gradient: LumenBrandGradient?): Brush? {
    val isDark = LocalLumenTheme.current.isDark
    val shown = lumenShownBrandGradient(gradient, increasedContrast = LocalLumenIncreasedContrast.current)
    return remember(shown, isDark) { shown?.brush(isDark) }
}

/**
 * Increased contrast turns every gradient back into its solid `brandSolid` fill, as the web's
 * `prefers-contrast: more` and forced colors do. Labels keep `onBrand` either way.
 */
internal fun lumenShownBrandGradient(gradient: LumenBrandGradient?, increasedContrast: Boolean): LumenBrandGradient? =
    if (increasedContrast) null else gradient

/** Fills [shape] with [brush] when there is one, else with the solid [color]. */
internal fun Modifier.lumenFill(color: Color, brush: Brush?, shape: Shape = RectangleShape): Modifier =
    if (brush == null) background(color, shape) else background(brush, shape)

/**
 * A primary action paints the theme's gradient while it is enabled or loading, without a tone,
 * and when the theme's primary actions use the brand rather than ink. A loading action keeps its
 * palette, so it keeps the gradient too and dims it as it dims a solid fill, as on the web. A
 * disabled action takes the flat neutral fill.
 */
internal fun lumenButtonBrandGradient(
    theme: LumenNamedTheme?,
    intent: LumenButtonIntent,
    tone: LumenButtonTone?,
    enabled: Boolean,
    loading: Boolean
): LumenBrandGradient? =
    if (intent == LumenButtonIntent.Primary && tone == null && theme?.inkActions != true && (enabled || loading)) {
        theme?.brandGradient
    } else {
        null
    }

/** Only the solid neutral badge, the web's `.ui-badge--default`, takes the theme's gradient. */
internal fun lumenBadgeBrandGradient(
    theme: LumenNamedTheme?,
    tone: LumenBadgeTone,
    variant: LumenBadgeVariant
): LumenBrandGradient? =
    if (variant == LumenBadgeVariant.Solid && tone == LumenBadgeTone.Neutral) theme?.brandGradient else null

/**
 * A selected day takes the theme's gradient. A disabled selected day keeps it too, and the cell's
 * disabled opacity fades the gradient as it fades a solid fill, as the web's disabled day does.
 */
internal fun lumenCalendarDayBrandGradient(theme: LumenNamedTheme?, selected: Boolean): LumenBrandGradient? =
    if (selected) theme?.brandGradient else null

/**
 * Under a gradient, a border drawn in the solid fill color would frame the gradient, so it turns
 * transparent and the gradient reaches the edge, as the web's border-box fill does. Other borders,
 * such as an offset theme's line outline, stay.
 */
internal fun lumenGradientBorder(border: Color, fill: Color, gradient: Boolean): Color =
    if (gradient && border == fill) Color.Transparent else border
