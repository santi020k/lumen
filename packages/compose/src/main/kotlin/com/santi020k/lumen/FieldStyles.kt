package com.santi020k.lumen

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.drawWithCache
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.RectangleShape
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.addOutline
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.clipPath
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

/** The share of muted ink in the edge of the opt-in field looks, which keeps it at 3:1 on the surface. */
internal const val LumenFieldEdgeMix: Float = 0.7f

/** The share of the strong surface in the tint of a filled field. */
internal const val LumenFieldFillMix: Float = 0.62f

/** The bottom line of a filled or underlined field, and its thickness while an underlined field has focus. */
internal val LumenFieldLineWidth: Dp = 1.5.dp
internal val LumenFieldFocusLineWidth: Dp = 3.dp

/** The resting edge of the opt-in field looks and of joined frames. */
internal fun lumenFieldEdgeColor(colors: LumenColorPalette): Color =
    lumenColorMix(colors.inkMuted, colors.line, LumenFieldEdgeMix)

/** The tint of a filled field. */
internal fun lumenFieldFillColor(colors: LumenColorPalette): Color =
    lumenColorMix(colors.surfaceStrong, colors.surfaceMuted, LumenFieldFillMix)

/** The share of the soft brand color in the tint of a soft field. */
internal const val LumenFieldSoftMix: Float = 0.45f

/** The share of the muted surface in the fill of an inset field. */
internal const val LumenFieldInsetMix: Float = 0.7f

/** The `inset 0 1px 2px` shadow of an inset field: 10% black fading out over [LumenFieldWellDepth]. */
internal const val LumenFieldWellAlpha: Float = 0.1f
internal val LumenFieldWellDepth: Dp = 3.dp

/** The tint of a soft field. */
internal fun lumenFieldSoftColor(colors: LumenColorPalette): Color =
    lumenColorMix(colors.brandSoft, colors.surfaceMuted, LumenFieldSoftMix)

/** The fill of an inset field. */
internal fun lumenFieldInsetColor(colors: LumenColorPalette): Color =
    lumenColorMix(colors.surfaceMuted, colors.canvas, LumenFieldInsetMix)

/** The fill of a [LumenFieldSet] frame, which follows the tinted looks. */
internal fun lumenFieldSetFill(colors: LumenColorPalette, variant: LumenFieldVariant): Color = when (variant) {
    LumenFieldVariant.Filled -> lumenFieldFillColor(colors)
    LumenFieldVariant.Soft -> lumenFieldSoftColor(colors)
    LumenFieldVariant.Inset -> lumenFieldInsetColor(colors)
    LumenFieldVariant.Outline, LumenFieldVariant.Underline, LumenFieldVariant.Quiet -> colors.surface
}

/**
 * The chrome of a field container in one state. [halo] is transparent unless the field is focused;
 * [raised] fields rest on the small token shadow, which the focus ring replaces as on the web.
 * Filled and underlined fields also draw a bottom [line]; inset fields draw a [well] inside the edge.
 */
@Immutable
internal data class LumenFieldChrome(
    val container: Color,
    val border: Color,
    val borderWidth: Dp,
    val halo: Color,
    val text: Color,
    val raised: Boolean,
    val line: Color = Color.Transparent,
    val lineWidth: Dp = 0.dp,
    val well: Boolean = false
)

/**
 * Resolves the web field chrome: a [restBorderWidth] line at rest on the small shadow; when
 * focused, a 2 dp brand edge with a [LumenControlMetrics.FocusHaloWidth] brand halo at
 * [LumenControlMetrics.FocusHaloOpacity] (danger for an invalid field); a muted fill when read-only
 * or disabled. Disabled fields are flat and never show focus. Every framed field resolves its chrome
 * here, so an opt-in [look] reaches all of them; the default look is the box above.
 */
internal fun lumenFieldChrome(
    colors: LumenColorPalette,
    enabled: Boolean,
    readOnly: Boolean,
    invalid: Boolean,
    focused: Boolean,
    restBorderWidth: Dp = 1.dp,
    look: LumenFieldLook = LumenFieldLook()
): LumenFieldChrome {
    val active = enabled && focused
    val palette = lumenFieldPalette(colors, enabled = enabled, readOnly = readOnly, invalid = invalid, focused = active)
    val tone = if (invalid) colors.danger else colors.brand
    val box = LumenFieldChrome(
        container = palette.container,
        border = palette.border,
        borderWidth = if (active) LumenControlMetrics.FocusRingWidth else restBorderWidth,
        halo = if (active) tone.copy(alpha = LumenControlMetrics.FocusHaloOpacity) else Color.Transparent,
        text = palette.text,
        raised = enabled && !active
    )
    if (!look.cell && look.variant == LumenFieldVariant.Outline) return box

    val editable = enabled && !readOnly
    val edge = if (!enabled || active || invalid) palette.border else lumenFieldEdgeColor(colors)
    // Focus and errors always show the full frame, and so does a system that asks for more contrast.
    val framed = active || (enabled && invalid) || look.increasedContrast
    val frame = if (framed) edge else Color.Transparent

    return when {
        // The field set draws the frame, the fill and the state of its cells.
        look.cell -> box.copy(
            container = Color.Transparent,
            border = Color.Transparent,
            borderWidth = restBorderWidth,
            halo = Color.Transparent,
            raised = false
        )
        look.variant == LumenFieldVariant.Underline -> box.copy(
            container = if (editable) Color.Transparent else palette.container,
            border = Color.Transparent,
            borderWidth = restBorderWidth,
            halo = Color.Transparent,
            raised = false,
            line = edge,
            lineWidth = if (active) LumenFieldFocusLineWidth else LumenFieldLineWidth
        )
        look.variant == LumenFieldVariant.Filled -> box.copy(
            container = if (editable) lumenFieldFillColor(colors) else palette.container,
            border = frame,
            raised = false,
            line = if (active || !enabled) Color.Transparent else edge,
            lineWidth = if (active || !enabled) 0.dp else LumenFieldLineWidth
        )
        // A soft field shows its edge only with focus, an error or increased contrast.
        look.variant == LumenFieldVariant.Soft -> box.copy(
            container = if (editable) lumenFieldSoftColor(colors) else palette.container,
            border = frame,
            raised = false
        )
        // An inset field keeps its edge, and its well stays under the focus ring as on the web.
        look.variant == LumenFieldVariant.Inset -> box.copy(
            container = if (editable) lumenFieldInsetColor(colors) else palette.container,
            border = edge,
            raised = false,
            well = editable
        )
        // Touch screens have no hover, so a quiet field keeps its muted fill at rest.
        else -> box.copy(container = colors.surfaceMuted, border = frame, raised = false)
    }
}

/** The theme-scoped geometry every field container shares: the small radius, shadow, and hairline width. */
@Immutable
internal class LumenFieldFrame(
    val shape: Shape,
    val cornerRadius: Dp,
    val depth: LumenDepth,
    val restBorderWidth: Dp
)

/** The corner radius token of [look]: none for an underline or a cell, medium for a soft field, small otherwise. */
internal fun lumenFieldRadius(look: LumenFieldLook): LumenSurfaceRadius = when {
    look.cell || look.variant == LumenFieldVariant.Underline -> LumenSurfaceRadius.None
    look.variant == LumenFieldVariant.Soft -> LumenSurfaceRadius.Md
    else -> LumenSurfaceRadius.Sm
}

/** The frame geometry of [look]. An underline and a cell of a field set have square corners. */
@Composable
internal fun lumenFieldFrame(look: LumenFieldLook = LumenFieldLook()): LumenFieldFrame {
    val token = lumenFieldRadius(look)
    val square = token == LumenSurfaceRadius.None
    val radius = if (square) 0.dp else token.scoped(LocalLumenTheme.current.appearance.radiusScale)
    return LumenFieldFrame(
        shape = if (square) RectangleShape else RoundedCornerShape(radius),
        cornerRadius = radius,
        depth = lumenScopedDepth(LumenShadowLevel.Sm),
        restBorderWidth = lumenStructuralBorderWidth(LocalLumenNamedTheme.current, 1.dp)
    )
}

/**
 * Draws [chrome] on a field container: the focus halo outside the shape, the small shadow at rest,
 * then the fill, the edge and the bottom line inside the shape.
 */
internal fun Modifier.lumenFieldChrome(chrome: LumenFieldChrome, frame: LumenFieldFrame): Modifier =
    lumenFocusHalo(chrome.halo, frame.cornerRadius)
        .lumenDepth(if (chrome.raised) frame.depth else LumenDepth.None, frame.shape)
        .background(chrome.container, frame.shape)
        .lumenFieldWell(chrome.well, frame.shape)
        .border(chrome.borderWidth, chrome.border, frame.shape)
        .lumenFieldLine(chrome.line, chrome.lineWidth, frame.shape)

/**
 * The inner shadow of an inset field: a [LumenFieldWellAlpha] black shade along the top of [shape],
 * fading out over [LumenFieldWellDepth] and cut by its corners, like the web's `inset 0 1px 2px`.
 */
internal fun Modifier.lumenFieldWell(visible: Boolean, shape: Shape): Modifier =
    if (!visible) {
        this
    } else {
        drawWithCache {
            val depth = LumenFieldWellDepth.toPx()
            val outline = Path().apply { addOutline(shape.createOutline(size, layoutDirection, this@drawWithCache)) }
            val shade = Brush.verticalGradient(
                0f to Color.Black.copy(alpha = LumenFieldWellAlpha),
                1f to Color.Transparent,
                startY = 0f,
                endY = depth
            )
            onDrawBehind {
                clipPath(outline) { drawRect(shade, size = Size(size.width, depth)) }
            }
        }
    }

/** A [width] line of [color] along the bottom of [shape], cut by its corners like an inset shadow. */
internal fun Modifier.lumenFieldLine(color: Color, width: Dp, shape: Shape): Modifier =
    if (color.alpha == 0f || width <= 0.dp) {
        this
    } else {
        drawWithCache {
            val line = width.toPx()
            val outline = Path().apply { addOutline(shape.createOutline(size, layoutDirection, this@drawWithCache)) }
            onDrawBehind {
                clipPath(outline) {
                    drawRect(color, topLeft = Offset(0f, size.height - line), size = Size(size.width, line))
                }
            }
        }
    }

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
