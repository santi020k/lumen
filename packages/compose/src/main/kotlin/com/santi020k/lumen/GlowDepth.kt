package com.santi020k.lumen

import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.drawWithCache
import androidx.compose.ui.draw.dropShadow
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Outline
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathOperation
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.unit.dp

/** The brand hairline opacity of the glow mode in light and dark schemes, as on the web. */
internal const val LumenGlowHairlineLightOpacity = 0.1f
internal const val LumenGlowHairlineDarkOpacity = 0.22f

/** The white opacity of the lit top edge that dark glow surfaces draw inside their shape. */
internal const val LumenGlowTopEdgeOpacity = 0.08f

/**
 * The glow mode at [level], from the web's `glow` shadow recipe. Every level has a one-pixel brand
 * hairline. Light schemes add a short ink contact shadow, then brand-tinted ambient shadows on the
 * medium and large levels. Dark schemes light the top edge, then add a centered brand bloom over a
 * black depth shadow on the medium level and a wider bloom on the large one. [elevationScale]
 * scales the blurred shadows' geometry; the hairline and the top edge stay one pixel.
 */
internal fun lumenGlowDepth(
    level: LumenShadowLevel,
    colors: LumenColorPalette,
    isDark: Boolean,
    elevationScale: Float = 1f
): LumenDepth.Glow {
    val brand = colors.brandSolid
    val medium = level != LumenShadowLevel.Sm
    val large = level == LumenShadowLevel.Lg
    val shadows = if (isDark) {
        listOfNotNull(
            LumenShadowToken(brand, 0.35f, 0.dp, 0.dp, 24.dp, (-6).dp).takeIf { medium },
            LumenShadowToken(Color.Black, 0.6f, 0.dp, 12.dp, 32.dp, (-12).dp).takeIf { medium },
            LumenShadowToken(brand, 0.4f, 0.dp, 0.dp, 48.dp, (-12).dp).takeIf { large }
        )
    } else {
        listOfNotNull(
            LumenShadowToken(colors.ink, 0.06f, 0.dp, 1.dp, 2.dp, 0.dp),
            LumenShadowToken(brand, 0.22f, 0.dp, 8.dp, 24.dp, (-8).dp).takeIf { medium },
            LumenShadowToken(brand, 0.28f, 0.dp, 24.dp, 56.dp, (-16).dp).takeIf { large }
        )
    }

    return LumenDepth.Glow(
        hairline = brand.copy(alpha = if (isDark) LumenGlowHairlineDarkOpacity else LumenGlowHairlineLightOpacity),
        shadows = shadows.map { it.scaled(elevationScale) },
        topEdge = if (isDark) Color.White.copy(alpha = LumenGlowTopEdgeOpacity) else null
    )
}

/**
 * Draws [depth] around [shape]: the blurred shadows at the bottom, the hairline above them, and the
 * lit top edge over the surface. The web draws that edge as an inset shadow beneath the content;
 * here it sits on top, where padding keeps it clear of text and icons.
 */
internal fun Modifier.lumenGlow(depth: LumenDepth.Glow, shape: Shape): Modifier {
    val shadowed = depth.shadows.asReversed().fold(this) { modifier, shadow ->
        modifier.dropShadow(shape, shadow.toShadow())
    }
    val outlined = shadowed.drawBehind { drawLumenRing(shape, depth.hairline) }
    val edge = depth.topEdge ?: return outlined
    return outlined.lumenTopEdge(shape, edge)
}

/** A one-pixel [color] band along the top of [shape] that follows its corners, like CSS `inset 0 1px 0`. */
private fun Modifier.lumenTopEdge(shape: Shape, color: Color): Modifier = drawWithCache {
    val outline = shape.createOutline(size, layoutDirection, this)
    val body = Path().apply { addLumenOutline(outline) }
    val lowered = Path().apply {
        addLumenOutline(outline)
        translate(Offset(0f, 1.dp.toPx()))
    }
    val edge = Path().apply { op(body, lowered, PathOperation.Difference) }
    onDrawWithContent {
        drawContent()
        drawPath(edge, color)
    }
}

private fun Path.addLumenOutline(outline: Outline) {
    when (outline) {
        is Outline.Rectangle -> addRect(outline.rect)
        is Outline.Rounded -> addRoundRect(outline.roundRect)
        is Outline.Generic -> addPath(outline.path)
    }
}
