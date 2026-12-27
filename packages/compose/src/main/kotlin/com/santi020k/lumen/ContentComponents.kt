// cspell:ignore drawscope
package com.santi020k.lumen

import androidx.compose.ui.res.stringResource
import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.ProvideTextStyle
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.State
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawWithCache
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PointMode
import androidx.compose.ui.graphics.RectangleShape
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.withTransform
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.progressBarRangeInfo
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlin.math.cos
import kotlin.math.hypot
import kotlin.math.sin

enum class LumenSkeletonPattern {
    Solid,
    Dots
}

enum class LumenSkeletonShape {
    Circle,
    Rectangle,
    Text
}

fun resolveLumenSkeletonHeight(height: Dp): Dp = if (height.value.isFinite() && height > 0.dp) {
    height
} else {
    16.dp
}

/** How a skeleton pulses: whether it animates, its lowest opacity, and each half of the cycle. */
@Immutable
internal data class LumenSkeletonMotion(
    val animated: Boolean,
    val minAlpha: Float,
    val halfCycleMillis: Int
)

/** The lowest opacity of the skeleton pulse, as the web's 0.55. */
internal const val LumenSkeletonPulseMinAlpha: Float = 0.55f

/** The skeleton pulse curve: CSS `ease-in-out`, as the web's `ui-skeleton-pulse`. */
internal val LumenSkeletonPulseEasing: CubicBezierEasing = CubicBezierEasing(0.42f, 0f, 0.58f, 1f)

/** One full skeleton pulse, from full opacity to [LumenSkeletonPulseMinAlpha] and back. */
internal const val LumenSkeletonPulseCycleMillis: Int = 1_600

/**
 * Skeletons pulse slowly between full opacity and [LumenSkeletonPulseMinAlpha]. With reduced
 * motion they stay static at full opacity.
 */
internal fun lumenSkeletonMotion(reducedMotion: Boolean): LumenSkeletonMotion = if (reducedMotion) {
    LumenSkeletonMotion(animated = false, minAlpha = 1f, halfCycleMillis = 0)
} else {
    LumenSkeletonMotion(animated = true, minAlpha = LumenSkeletonPulseMinAlpha, halfCycleMillis = LumenSkeletonPulseCycleMillis / 2)
}

/**
 * The pattern a skeleton takes without an explicit one: dots in the Dots theme, solid elsewhere.
 * When Android asks for more contrast, the Dots theme falls back to the solid fill, as the web does
 * under `prefers-contrast: more`.
 */
internal fun lumenDefaultSkeletonPattern(named: LumenNamedTheme?, increasedContrast: Boolean = false): LumenSkeletonPattern =
    if (named.hasDotsTreatments() && !increasedContrast) LumenSkeletonPattern.Dots else LumenSkeletonPattern.Solid

/**
 * A loading placeholder in surface strong with the small radius (the medium radius for
 * rectangles), or a grid of dots in the Dots theme unless the system asks for more contrast. It
 * pulses slowly unless the system removes animations.
 */
@Composable
fun LumenSkeleton(
    modifier: Modifier = Modifier,
    width: Dp? = null,
    height: Dp = 16.dp,
    shape: LumenSkeletonShape = LumenSkeletonShape.Text,
    label: String? = null
) = LumenSkeleton(
    lumenDefaultSkeletonPattern(LocalLumenNamedTheme.current, LocalLumenIncreasedContrast.current),
    modifier,
    width,
    height,
    shape,
    label
)

/** Fills the same placeholder with a solid surface or a grid of dots. */
@Composable
fun LumenSkeleton(
    pattern: LumenSkeletonPattern,
    modifier: Modifier = Modifier,
    width: Dp? = null,
    height: Dp = 16.dp,
    shape: LumenSkeletonShape = LumenSkeletonShape.Text,
    label: String? = null
) {
    val colors = LocalLumenTheme.current.colors
    val safeHeight = resolveLumenSkeletonHeight(height)
    val shapeModifier = when {
        shape == LumenSkeletonShape.Circle -> Modifier.size(safeHeight).clip(CircleShape)
        width != null -> Modifier.width(width).height(safeHeight)
        else -> Modifier.fillMaxWidth().height(safeHeight)
    }
    val cornerShape = when (shape) {
        LumenSkeletonShape.Circle -> CircleShape
        LumenSkeletonShape.Rectangle -> lumenScopedShape(LumenSurfaceRadius.Md)
        LumenSkeletonShape.Text -> lumenScopedShape(LumenSurfaceRadius.Sm)
    }
    val semanticsModifier = if (label == null) {
        Modifier.clearAndSetSemantics {}
    } else {
        Modifier.semantics {
            contentDescription = label
            progressBarRangeInfo = ProgressBarRangeInfo.Indeterminate
        }
    }
    val motion = lumenSkeletonMotion(lumenReducedMotion())
    val pulse: State<Float>? = if (motion.animated) {
        rememberInfiniteTransition(label = "Lumen skeleton pulse").animateFloat(
            initialValue = 1f,
            targetValue = motion.minAlpha,
            animationSpec = infiniteRepeatable(
                animation = tween(motion.halfCycleMillis, easing = LumenSkeletonPulseEasing),
                repeatMode = RepeatMode.Reverse
            ),
            label = "Lumen skeleton opacity"
        )
    } else {
        null
    }

    Box(
        modifier = modifier
            .then(shapeModifier)
            .then(semanticsModifier)
            // Reading the pulse while drawing keeps it from recomposing every frame.
            .graphicsLayer { alpha = pulse?.value ?: 1f }
            .clip(cornerShape)
            .then(
                when (pattern) {
                    LumenSkeletonPattern.Solid -> Modifier.background(colors.surfaceStrong)
                    LumenSkeletonPattern.Dots -> Modifier.drawWithCache {
                        val dots = lumenSkeletonDots(size, 5.dp.toPx())
                        val diameter = 2.3.dp.toPx()
                        val ink = colors.inkMuted.copy(alpha = 0.5f)
                        onDrawBehind {
                            drawPoints(dots, PointMode.Points, ink, diameter, StrokeCap.Round)
                        }
                    }
                }
            )
    )
}

// Keep a centered row on thin lines and bound the point count for very large surfaces.
internal fun lumenSkeletonDots(size: Size, spacing: Float): List<Offset> {
    if (size.width <= 0f || size.height <= 0f || !size.width.isFinite() || !size.height.isFinite()) return emptyList()
    val pitch = maxOf(spacing, maxOf(size.width, size.height) / 512f)
    val columns = (size.width / pitch).toInt().coerceAtLeast(1)
    val rows = (size.height / pitch).toInt().coerceAtLeast(1)
    val left = (size.width - (columns - 1) * pitch) / 2
    val top = (size.height - (rows - 1) * pitch) / 2
    return List(columns * rows) { index -> Offset(left + index % columns * pitch, top + index / columns * pitch) }
}

enum class LumenGraphicSize(val dimension: Dp) {
    Sm(LumenGraphics.SmFrameSize),
    Md(LumenGraphics.MdFrameSize),
    Lg(LumenGraphics.LgFrameSize)
}

enum class LumenGraphicTone {
    Accent,
    Brand,
    Neutral
}

enum class LumenGraphicVariant {
    Glow,
    Grid,
    Orbit
}

@Composable
fun LumenGraphic(
    modifier: Modifier = Modifier,
    label: String? = null,
    size: LumenGraphicSize = LumenGraphicSize.Md,
    tone: LumenGraphicTone = LumenGraphicTone.Brand,
    variant: LumenGraphicVariant = LumenGraphicVariant.Orbit,
    content: @Composable BoxScope.() -> Unit
) {
    val colors = LocalLumenTheme.current.colors
    val color = when (tone) {
        LumenGraphicTone.Accent -> colors.accent
        LumenGraphicTone.Brand -> colors.brand
        LumenGraphicTone.Neutral -> colors.inkMuted
    }
    val semanticsModifier = Modifier.clearAndSetSemantics {
        if (label != null) {
            contentDescription = label
        }
    }

    Box(
        modifier = modifier
            .size(size.dimension)
            .then(semanticsModifier),
        contentAlignment = Alignment.Center
    ) {
        Canvas(modifier = Modifier.matchParentSize()) {
            when (variant) {
                LumenGraphicVariant.Glow -> drawCircle(
                    brush = Brush.radialGradient(
                        colors = listOf(color.copy(alpha = 0.3f), color.copy(alpha = 0f)),
                        center = center,
                        radius = this.size.minDimension * 0.42f
                    ),
                    radius = this.size.minDimension * 0.42f
                )
                LumenGraphicVariant.Grid -> {
                    for (index in 0..6) {
                        val position = this.size.minDimension * (0.12f + (index * 0.76f / 6))
                        drawLine(
                            color = color.copy(alpha = 0.18f),
                            start = Offset(position, this.size.height * 0.12f),
                            end = Offset(position, this.size.height * 0.88f),
                            strokeWidth = 1.dp.toPx()
                        )
                        drawLine(
                            color = color.copy(alpha = 0.18f),
                            start = Offset(this.size.width * 0.12f, position),
                            end = Offset(this.size.width * 0.88f, position),
                            strokeWidth = 1.dp.toPx()
                        )
                    }
                }
                LumenGraphicVariant.Orbit -> {
                    for (ratio in listOf(0.9f, 0.62f, 0.34f)) {
                        drawCircle(
                            color = color.copy(alpha = 0.24f),
                            radius = this.size.minDimension * ratio / 2,
                            style = Stroke(width = 1.dp.toPx())
                        )
                    }
                    drawLine(
                        color = color.copy(alpha = 0.18f),
                        start = Offset(this.size.width * 0.14f, center.y),
                        end = Offset(this.size.width * 0.86f, center.y),
                        strokeWidth = 1.dp.toPx()
                    )
                    drawLine(
                        color = color.copy(alpha = 0.18f),
                        start = Offset(center.x, this.size.height * 0.14f),
                        end = Offset(center.x, this.size.height * 0.86f),
                        strokeWidth = 1.dp.toPx()
                    )
                }
            }
        }
        content()
    }
}

enum class LumenBackdropIntensity(val opacity: Float) {
    Subtle(0.4f),
    Medium(0.68f),
    Strong(1f)
}

enum class LumenBackdropTone {
    Accent,
    Brand,
    Neutral
}

enum class LumenBackdropVariant {
    Aurora,
    Dots,
    Grid,
    Rays
}

/**
 * One aurora glow: a center as fractions of the backdrop, the peak opacity, and the share of the
 * farthest-corner ellipse at which it fades out, as a CSS `radial-gradient(ellipse at x y, …)`.
 */
internal data class LumenAuroraGlow(
    val x: Float,
    val y: Float,
    val alpha: Float,
    val fadeStop: Float,
    val secondary: Boolean
)

/** The aurora's two radial glows, the tone at the top start and the secondary tone at the bottom end. */
internal fun lumenAuroraGlows(intensity: LumenBackdropIntensity): List<LumenAuroraGlow> = listOf(
    LumenAuroraGlow(x = 0.18f, y = 0.08f, alpha = 0.28f * intensity.opacity, fadeStop = 0.46f, secondary = false),
    LumenAuroraGlow(x = 0.86f, y = 0.92f, alpha = 0.2f * intensity.opacity, fadeStop = 0.48f, secondary = true)
)

/** The radii of a CSS farthest-corner ellipse centered at ([x], [y]) in a [width] by [height] box. */
internal fun lumenFarthestCornerEllipse(x: Float, y: Float, width: Float, height: Float): Pair<Float, Float> {
    val sqrt2 = 1.4142135f
    return maxOf(x, width - x) * sqrt2 to maxOf(y, height - y) * sqrt2
}

@Composable
fun LumenBackdrop(
    modifier: Modifier = Modifier,
    intensity: LumenBackdropIntensity = LumenBackdropIntensity.Medium,
    tone: LumenBackdropTone = LumenBackdropTone.Brand,
    variant: LumenBackdropVariant = LumenBackdropVariant.Aurora,
    content: @Composable BoxScope.() -> Unit
) {
    val colors = LocalLumenTheme.current.colors
    val color = when (tone) {
        LumenBackdropTone.Accent -> colors.accent
        LumenBackdropTone.Brand -> colors.brand
        LumenBackdropTone.Neutral -> colors.inkMuted
    }
    val secondaryColor = if (tone == LumenBackdropTone.Neutral) colors.surfaceStrong else colors.accent

    Box(modifier = modifier.heightIn(min = 160.dp).clip(RectangleShape)) {
        Canvas(modifier = Modifier.matchParentSize()) {
            when (variant) {
                LumenBackdropVariant.Aurora -> {
                    // Soft elliptical glows that fade to transparent, as the web aurora's radial gradients.
                    for (glow in lumenAuroraGlows(intensity)) {
                        val glowColor = if (glow.secondary) secondaryColor else color
                        val glowCenter = Offset(size.width * glow.x, size.height * glow.y)
                        val (radiusX, radiusY) = lumenFarthestCornerEllipse(glowCenter.x, glowCenter.y, size.width, size.height)
                        val radius = radiusY * glow.fadeStop
                        if (radius <= 0f || radiusY <= 0f) continue
                        withTransform({ scale(radiusX / radiusY, 1f, pivot = glowCenter) }) {
                            drawCircle(
                                brush = Brush.radialGradient(
                                    colors = listOf(glowColor.copy(alpha = glow.alpha), glowColor.copy(alpha = 0f)),
                                    center = glowCenter,
                                    radius = radius
                                ),
                                radius = radius,
                                center = glowCenter
                            )
                        }
                    }
                }
                LumenBackdropVariant.Dots -> {
                    for (row in 0 until 6) {
                        for (column in 0 until 8) {
                            drawCircle(
                                color = color.copy(alpha = 0.28f * intensity.opacity),
                                radius = 1.5.dp.toPx(),
                                center = Offset(
                                    (column + 0.5f) * size.width / 8,
                                    (row + 0.5f) * size.height / 6
                                )
                            )
                        }
                    }
                }
                LumenBackdropVariant.Grid -> {
                    for (index in 0..6) {
                        val x = index * size.width / 6
                        val y = index * size.height / 6
                        val lineColor = color.copy(alpha = 0.18f * intensity.opacity)
                        drawLine(lineColor, Offset(x, 0f), Offset(x, size.height), 1.dp.toPx())
                        drawLine(lineColor, Offset(0f, y), Offset(size.width, y), 1.dp.toPx())
                    }
                }
                LumenBackdropVariant.Rays -> {
                    val radius = hypot(size.width, size.height)
                    for (index in 0 until 12) {
                        val angle = index * Math.PI.toFloat() / 6
                        drawLine(
                            color = color.copy(alpha = 0.2f * intensity.opacity),
                            start = center,
                            end = Offset(
                                center.x + cos(angle) * radius,
                                center.y + sin(angle) * radius
                            ),
                            strokeWidth = 1.dp.toPx()
                        )
                    }
                }
            }
        }
        content()
    }
}

enum class LumenIllustrationSize(val dimension: Dp) {
    Sm(LumenGraphics.SmIllustrationSize),
    Md(LumenGraphics.MdIllustrationSize),
    Lg(LumenGraphics.LgIllustrationSize)
}

enum class LumenIllustrationTone {
    Accent,
    Auto,
    Brand,
    Neutral
}

enum class LumenIllustrationVariant {
    Empty,
    Error,
    Offline,
    Success
}

internal fun lumenIllustrationColor(
    colors: LumenColorPalette,
    tone: LumenIllustrationTone,
    variant: LumenIllustrationVariant
): Color = when (tone) {
    LumenIllustrationTone.Accent -> colors.accent
    LumenIllustrationTone.Brand -> colors.brand
    LumenIllustrationTone.Neutral -> colors.inkMuted
    LumenIllustrationTone.Auto -> when (variant) {
        LumenIllustrationVariant.Empty -> colors.brand
        LumenIllustrationVariant.Error -> colors.danger
        LumenIllustrationVariant.Offline -> colors.inkMuted
        LumenIllustrationVariant.Success -> colors.success
    }
}

/** The illustration stroke: the standard graphic stroke at every size, never scaled by the artwork. */
internal fun lumenIllustrationStrokeWidth(): Dp = LumenGraphics.StandardStrokeWidth

@Composable
fun LumenIllustration(
    modifier: Modifier = Modifier,
    variant: LumenIllustrationVariant = LumenIllustrationVariant.Empty,
    tone: LumenIllustrationTone = LumenIllustrationTone.Auto,
    size: LumenIllustrationSize = LumenIllustrationSize.Md,
    label: String? = null
) {
    val colors = LocalLumenTheme.current.colors
    val color = lumenIllustrationColor(colors, tone, variant)
    val semanticsModifier = if (label == null) {
        Modifier.clearAndSetSemantics {}
    } else {
        Modifier.semantics { contentDescription = label }
    }

    Canvas(modifier = modifier.size(size.dimension).then(semanticsModifier)) {
        val scale = this.size.minDimension / 120f
        // The stroke does not scale with the artwork, as the web's non-scaling 3 px stroke.
        val strokeWidth = lumenIllustrationStrokeWidth().toPx()
        val stroke = Stroke(width = strokeWidth, cap = StrokeCap.Round, join = StrokeJoin.Round)
        drawCircle(
            color.copy(alpha = LumenGraphics.WashOpacity),
            radius = this.size.minDimension * 0.41f
        )

        for (element in lumenIllustrationArtwork.getValue(variant)) {
            when (element) {
                is LumenIllustrationElement.Circle -> drawCircle(
                    color = color,
                    radius = element.radius * scale,
                    center = Offset(element.cx * scale, element.cy * scale),
                    style = stroke
                )
                is LumenIllustrationElement.RoundedRect -> drawRoundRect(
                    color = color,
                    topLeft = Offset(element.x * scale, element.y * scale),
                    size = Size(element.width * scale, element.height * scale),
                    cornerRadius = CornerRadius(element.radius * scale),
                    style = stroke
                )
                is LumenIllustrationElement.Line -> drawLine(
                    color = color,
                    start = Offset(element.points[0] * scale, element.points[1] * scale),
                    end = Offset(element.points[2] * scale, element.points[3] * scale),
                    strokeWidth = strokeWidth,
                    cap = StrokeCap.Round
                )
                is LumenIllustrationElement.Polygon -> drawPath(
                    path = illustrationPointPath(element.points, scale, closesPath = true),
                    color = color,
                    style = stroke
                )
                is LumenIllustrationElement.Polyline -> drawPath(
                    path = illustrationPointPath(element.points, scale, closesPath = false),
                    color = color,
                    style = stroke
                )
            }
        }
    }
}

private fun illustrationPointPath(
    points: List<Float>,
    scale: Float,
    closesPath: Boolean
): Path = Path().apply {
    if (points.size < 4) return@apply

    moveTo(points[0] * scale, points[1] * scale)

    for (index in 2 until points.size step 2) {
        lineTo(points[index] * scale, points[index + 1] * scale)
    }

    if (closesPath) close()
}

/** The web accordion header: at least 56 dp tall, with a 32 dp neutral circle holding the chevron. */
internal val LumenDisclosureHeaderMinHeight: Dp = 56.dp
internal val LumenDisclosureIndicatorSize: Dp = 32.dp

/** The disclosure chevron points down when collapsed and turns over when expanded. */
internal fun lumenDisclosureIndicatorRotation(expanded: Boolean): Float = if (expanded) 180f else 0f

/** The header fill: surface muted while pressed, else none. */
internal fun lumenDisclosureHeaderFill(colors: LumenColorPalette, pressed: Boolean): Color =
    if (pressed) colors.surfaceMuted else Color.Transparent

enum class LumenDisclosureVariant {
    /** A framed surface panel, as the web accordion item. */
    Default,

    /**
     * No surface, border or radius, as the web flush accordion item, so the disclosure can sit inside
     * a card or another panel without nesting one frame in another.
     */
    Unframed
}

/** The header and body inset: the framed panel's 16 dp, or the web flush item's 4 dp. */
internal fun lumenDisclosureInset(variant: LumenDisclosureVariant): Dp = when (variant) {
    LumenDisclosureVariant.Default -> LumenSpacing.Lg
    LumenDisclosureVariant.Unframed -> LumenSpacing.Xs
}

/** The header's pressed fill and focus ring shape: the panel's large radius, or the row radius unframed. */
internal fun lumenDisclosureHeaderRadius(variant: LumenDisclosureVariant): LumenSurfaceRadius = when (variant) {
    LumenDisclosureVariant.Default -> LumenSurfaceRadius.Lg
    LumenDisclosureVariant.Unframed -> LumenSurfaceRadius.Md
}

/**
 * A header button that shows or hides [content]. The default variant is a framed panel; use
 * [LumenDisclosureVariant.Unframed] inside a card so the disclosure doesn't draw a second frame.
 */
@Composable
fun LumenDisclosure(
    title: String,
    expanded: Boolean,
    onExpandedChange: (Boolean) -> Unit,
    modifier: Modifier = Modifier,
    description: String? = null,
    enabled: Boolean = true,
    graphic: (@Composable () -> Unit)? = null,
    variant: LumenDisclosureVariant = LumenDisclosureVariant.Default,
    content: @Composable () -> Unit
) {
    val theme = LocalLumenTheme.current
    val colors = theme.colors
    val named = LocalLumenNamedTheme.current
    val framed = variant == LumenDisclosureVariant.Default
    val shape = lumenScopedShape(lumenDisclosureHeaderRadius(variant))
    val inset = lumenDisclosureInset(variant)
    val expansionState = stringResource(if (expanded) R.string.lumen_expanded else R.string.lumen_collapsed)
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val focused by interaction.collectIsFocusedAsState()
    val rotation by animateFloatAsState(
        lumenDisclosureIndicatorRotation(expanded),
        lumenChevronSpec(lumenReducedMotion(), LumenMotion.StandardDurationMillis),
        label = "disclosure indicator"
    )
    val headerFill = lumenDisclosureHeaderFill(colors, pressed && enabled)

    val disclosure: @Composable () -> Unit = {
        Column {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .heightIn(min = LumenDisclosureHeaderMinHeight)
                    .clickable(
                        interactionSource = interaction,
                        indication = null,
                        enabled = enabled,
                        role = Role.Button,
                        onClick = { onExpandedChange(!expanded) }
                    )
                    .semantics(mergeDescendants = true) {
                        contentDescription = title
                        stateDescription = expansionState
                    }
                    // The framed panel clips the fill; an unframed header rounds its own.
                    .then(if (framed) Modifier.background(headerFill) else Modifier.background(headerFill, shape))
                    .lumenFocusRing(focused && enabled, colors.brand, shape)
                    .padding(horizontal = inset, vertical = LumenSpacing.Lg),
                horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Md),
                verticalAlignment = Alignment.CenterVertically
            ) {
                graphic?.invoke()
                Column(
                    modifier = Modifier.weight(1f),
                    verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)
                ) {
                    Text(
                        text = title,
                        color = colors.ink,
                        style = lumenTextStyle(15.sp, LumenTypography.SemiboldWeight, 22.5.sp)
                    )
                    if (description != null) {
                        Text(
                            text = description,
                            color = colors.inkMuted,
                            style = lumenTextStyle(13.sp, lineHeight = 19.5.sp)
                        )
                    }
                }
                Box(
                    modifier = Modifier
                        .size(LumenDisclosureIndicatorSize)
                        .clearAndSetSemantics {}
                        .background(colors.surfaceMuted, CircleShape),
                    contentAlignment = Alignment.Center
                ) {
                    LumenGlyph(LumenChromeIcons.ChevronDown, 16.dp, colors.inkSoft, rotation = rotation)
                }
            }
            LumenExpandableBody(expanded, durationMillis = LumenMotion.StandardDurationMillis, label = "disclosure body") {
                // The body continues the panel without a divider, like the web accordion.
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(start = inset, end = inset, bottom = LumenSpacing.Lg)
                ) {
                    CompositionLocalProvider(LocalContentColor provides colors.inkSoft) {
                        ProvideTextStyle(lumenTextStyle(14.sp, lineHeight = 21.sp)) {
                            content()
                        }
                    }
                }
            }
        }
    }

    if (framed) {
        Surface(
            modifier = modifier,
            color = colors.surface,
            contentColor = colors.ink,
            shape = shape,
            border = BorderStroke(
                lumenStructuralBorderWidth(named, theme.appearance.borderWidth.dp),
                lumenCardPalette(colors, LumenCardVariant.Default, named?.elevation, named?.flatCards == true).border
            ),
            content = disclosure
        )
    } else {
        Box(modifier = modifier) {
            CompositionLocalProvider(LocalContentColor provides colors.ink, content = disclosure)
        }
    }
}
