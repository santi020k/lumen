package com.santi020k.lumen

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

/** The container, border, and text colors of a field in one state. */
@Immutable
internal data class LumenFieldPalette(
    val container: Color,
    val border: Color,
    val text: Color
)

/**
 * Field colors that follow the web: a line border at rest and a brand border when focused, an
 * invalid border mixed from danger toward the line at rest and full danger when focused, a muted
 * read-only fill, and a neutral disabled field drawn at full opacity instead of faded.
 */
internal fun lumenFieldPalette(
    colors: LumenColorPalette,
    enabled: Boolean,
    readOnly: Boolean,
    invalid: Boolean,
    focused: Boolean
): LumenFieldPalette {
    if (!enabled) return LumenFieldPalette(colors.surfaceMuted, colors.line, colors.inkMuted)

    val border = when {
        invalid && focused -> colors.danger
        invalid -> lumenColorMix(colors.danger, colors.line, LumenColorMix.InvalidBorder)
        focused -> colors.brand
        else -> colors.line
    }

    return LumenFieldPalette(
        container = if (readOnly) colors.surfaceMuted else colors.surface,
        border = border,
        text = colors.ink
    )
}

/**
 * The chrome of a field container in one state. [halo] is transparent unless the field is focused;
 * [raised] fields rest on the small token shadow, which the focus ring replaces as on the web.
 */
@Immutable
internal data class LumenFieldChrome(
    val container: Color,
    val border: Color,
    val borderWidth: Dp,
    val halo: Color,
    val text: Color,
    val raised: Boolean
)

/**
 * Resolves the web field chrome: a [restBorderWidth] line at rest on the small shadow; when
 * focused, a 2 dp brand edge with a [LumenControlMetrics.FocusHaloWidth] brand halo at
 * [LumenControlMetrics.FocusHaloOpacity] (danger for an invalid field); a muted fill when read-only
 * or disabled. Disabled fields are flat and never show focus.
 */
internal fun lumenFieldChrome(
    colors: LumenColorPalette,
    enabled: Boolean,
    readOnly: Boolean,
    invalid: Boolean,
    focused: Boolean,
    restBorderWidth: Dp = 1.dp
): LumenFieldChrome {
    val active = enabled && focused
    val palette = lumenFieldPalette(colors, enabled = enabled, readOnly = readOnly, invalid = invalid, focused = active)
    val tone = if (invalid) colors.danger else colors.brand

    return LumenFieldChrome(
        container = palette.container,
        border = palette.border,
        borderWidth = if (active) LumenControlMetrics.FocusRingWidth else restBorderWidth,
        halo = if (active) tone.copy(alpha = LumenControlMetrics.FocusHaloOpacity) else Color.Transparent,
        text = palette.text,
        raised = enabled && !active
    )
}

/** The theme-scoped geometry every field container shares: the small radius, shadow, and hairline width. */
@Immutable
internal class LumenFieldFrame(
    val shape: Shape,
    val cornerRadius: Dp,
    val depth: LumenDepth,
    val restBorderWidth: Dp
)

@Composable
internal fun lumenFieldFrame(): LumenFieldFrame {
    val radius = LumenSurfaceRadius.Sm.scoped(LocalLumenTheme.current.appearance.radiusScale)
    return LumenFieldFrame(
        shape = RoundedCornerShape(radius),
        cornerRadius = radius,
        depth = lumenScopedDepth(LumenShadowLevel.Sm),
        restBorderWidth = lumenStructuralBorderWidth(LocalLumenNamedTheme.current, 1.dp)
    )
}

/**
 * Draws [chrome] on a field container: the focus halo outside the shape, the small shadow at rest,
 * then the fill and the edge inside the shape.
 */
internal fun Modifier.lumenFieldChrome(chrome: LumenFieldChrome, frame: LumenFieldFrame): Modifier =
    lumenFocusHalo(chrome.halo, frame.cornerRadius)
        .lumenDepth(if (chrome.raised) frame.depth else LumenDepth.None, frame.shape)
        .background(chrome.container, frame.shape)
        .border(chrome.borderWidth, chrome.border, frame.shape)

/**
 * A [LumenControlMetrics.FocusHaloWidth] ring of [color] just outside a rounded rectangle of
 * [cornerRadius], like the web's spread focus shadow. A transparent color draws nothing.
 */
internal fun Modifier.lumenFocusHalo(color: Color, cornerRadius: Dp): Modifier =
    if (color.alpha == 0f) {
        this
    } else {
        drawBehind {
            val halo = LumenControlMetrics.FocusHaloWidth.toPx()
            drawRoundRect(
                color = color,
                topLeft = Offset(-halo / 2f, -halo / 2f),
                size = Size(size.width + halo, size.height + halo),
                cornerRadius = CornerRadius(cornerRadius.toPx() + halo / 2f),
                style = Stroke(width = halo)
            )
        }
    }
