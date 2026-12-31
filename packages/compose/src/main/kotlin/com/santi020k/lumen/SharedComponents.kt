package com.santi020k.lumen

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.Image
import androidx.compose.foundation.LocalIndication
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.drawWithCache
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.BlendMode
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.CompositingStrategy
import androidx.compose.ui.graphics.PointMode
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.inset
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.painter.Painter
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.progressBarRangeInfo
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlin.math.ceil

enum class LumenCardVariant {
    Accent,
    Default,
    Destructive,
    Muted,
    Success,
    Warning
}

@Immutable
data class LumenCardPalette(
    val background: Color,
    val border: Color
)

/**
 * The card fill and border for [variant] with the default depth. A default card's border mixes the
 * line color toward the surface, a muted card has no visible edge, and tones mix into the surface
 * so the card stays opaque.
 */
fun lumenCardPalette(colors: LumenColorPalette, variant: LumenCardVariant): LumenCardPalette =
    lumenCardPalette(colors, variant, elevation = null)

/** Named themes with their own elevation keep the full line color for the default card border. */
internal fun lumenCardPalette(
    colors: LumenColorPalette,
    variant: LumenCardVariant,
    elevation: LumenThemeElevation?,
    flatCards: Boolean = false
): LumenCardPalette {
    val tone = when (variant) {
        LumenCardVariant.Default -> return LumenCardPalette(
            background = colors.surface,
            border = if (elevation == null && !flatCards) {
                lumenColorMix(colors.line, colors.surface, LumenColorMix.CardBorder)
            } else {
                colors.line
            }
        )
        LumenCardVariant.Muted -> return LumenCardPalette(colors.surfaceMuted, Color.Transparent)
        LumenCardVariant.Accent -> LumenMetricTone.Accent
        LumenCardVariant.Destructive -> LumenMetricTone.Danger
        LumenCardVariant.Success -> LumenMetricTone.Success
        LumenCardVariant.Warning -> LumenMetricTone.Warning
    }
    val surface = lumenToneSurface(colors, tone)

    return LumenCardPalette(background = surface.background, border = surface.border)
}

/** The height of the Dots halftone band at the top of a card. */
internal val LumenCardHalftoneBand: Dp = 16.dp

/** The distance between halftone dot centers. */
internal val LumenCardHalftonePitch: Dp = 6.dp

/** The solid core of the web's `radial-gradient(circle closest-side, … 70%, transparent)` tile. */
internal const val LumenCardHalftoneDotScale: Float = 0.7f
internal const val LumenCardHalftoneLightAlpha: Float = 0.3f
internal const val LumenCardHalftoneDarkAlpha: Float = 0.38f

/**
 * The Dots halftone edge (`dots.css`): still brand dots that fade out over the top band of a
 * standard raised card. Its color follows the scope's solid brand, so a palette recolors it.
 */
@Immutable
internal data class LumenCardHalftone(val color: Color, val alpha: Float) {
    /** The alpha of a dot centered [y] below the top edge, fading to zero at [band]. */
    fun alphaAt(y: Float, band: Float): Float =
        if (!y.isFinite() || y < 0f || !band.isFinite() || band <= 0f) 0f else alpha * (1f - y / band).coerceAtLeast(0f)
}

/**
 * Only default cards on a solid appearance in a Dots scope take the halftone. Muted and tonal cards
 * stay flat, and increased contrast drops the decoration.
 */
internal fun lumenCardHalftone(
    named: LumenNamedTheme?,
    values: LumenThemeValues,
    variant: LumenCardVariant,
    increasedContrast: Boolean
): LumenCardHalftone? {
    if (!named.hasDotsTreatments() || variant != LumenCardVariant.Default || increasedContrast) return null
    if (values.appearance.material != LumenSurfaceMaterial.Solid) return null
    val alpha = if (values.isDark) LumenCardHalftoneDarkAlpha else LumenCardHalftoneLightAlpha
    return LumenCardHalftone(values.colors.brandSolid, alpha)
}

/** Dot centers tiled from the top-start corner across [width] and down through [band]. */
internal fun lumenCardHalftoneGrid(width: Float, pitch: Float, band: Float): Pair<List<Float>, List<Float>> {
    if (!width.isFinite() || width <= 0f || !pitch.isFinite() || pitch <= 0f || !band.isFinite() || band <= 0f) {
        return emptyList<Float>() to emptyList()
    }
    val columns = List(ceil(width / pitch).toInt()) { pitch / 2 + it * pitch }
    val rows = List(ceil(band / pitch).toInt()) { pitch / 2 + it * pitch }
    return columns to rows
}

private fun Modifier.lumenCardHalftone(halftone: LumenCardHalftone): Modifier = drawWithCache {
    val band = LumenCardHalftoneBand.toPx()
    val pitch = LumenCardHalftonePitch.toPx()
    val (columns, rows) = lumenCardHalftoneGrid(size.width, pitch, band)
    val diameter = pitch * LumenCardHalftoneDotScale
    val layers = rows.mapNotNull { y ->
        val alpha = halftone.alphaAt(y, band)
        if (alpha <= 0f) null else halftone.color.copy(alpha = alpha) to columns.map { Offset(it, y) }
    }
    onDrawBehind {
        layers.forEach { (color, points) -> drawPoints(points, PointMode.Points, color, diameter, StrokeCap.Round) }
    }
}

/** Tonal muted cards have no floating edge; every other card takes the small depth. */
internal fun lumenCardShadowLevel(variant: LumenCardVariant, flatCards: Boolean = false): LumenShadowLevel? =
    if (flatCards || variant == LumenCardVariant.Muted) null else LumenShadowLevel.Sm

/** Cards travel half as far as compact controls, matching the React Native card. */
internal fun lumenCardPressScale(pressed: Boolean, intensity: LumenMotionIntensity): Float =
    if (pressed) (1f + intensity.pressScale) / 2f else 1f

@Composable
private fun Modifier.lumenCardInteraction(enabled: Boolean, onClick: (() -> Unit)?): Modifier {
    if (onClick == null) return this
    val interaction = remember { MutableInteractionSource() }
    val target = clickable(
        interactionSource = interaction,
        indication = LocalIndication.current,
        enabled = enabled,
        role = Role.Button,
        onClick = onClick
    )
    if (!enabled || lumenReducedMotion()) return target

    val pressed by interaction.collectIsPressedAsState()
    val intensity = LocalLumenMotionIntensity.current
    val scale by animateFloatAsState(
        lumenCardPressScale(pressed, intensity),
        intensity.pressSpring.spec(),
        label = "card press"
    )
    // Transform the surface and shadow inside the stationary hit target.
    return target.graphicsLayer {
        scaleX = scale
        scaleY = scale
    }
}

@Composable
fun LumenCard(
    modifier: Modifier = Modifier,
    variant: LumenCardVariant = LumenCardVariant.Default,
    padding: LumenSurfacePadding = LumenSurfacePadding.Xl,
    radius: LumenSurfaceRadius = LumenSurfaceRadius.Lg,
    onClick: (() -> Unit)? = null,
    enabled: Boolean = true,
    content: @Composable () -> Unit
) {
    val theme = LocalLumenTheme.current
    val colors = theme.colors
    val named = LocalLumenNamedTheme.current
    val palette = lumenCardPalette(colors, variant, named?.elevation, named?.flatCards == true)

    val shape = RoundedCornerShape(radius.scoped(theme.appearance.radiusScale))
    val depth = lumenCardShadowLevel(variant, named?.flatCards == true)?.let { lumenScopedDepth(it) } ?: LumenDepth.None
    val halftone = lumenCardHalftone(named, theme, variant, LocalLumenIncreasedContrast.current)
    // Drawn behind the content inside the clipped surface, so it never changes layout.
    val halftoneModifier = halftone?.let { Modifier.lumenCardHalftone(it) } ?: Modifier

    Surface(
        modifier = modifier
            .lumenCardInteraction(enabled, onClick)
            .lumenDepth(depth, shape),
        color = palette.background,
        contentColor = colors.ink,
        shape = shape,
        border = androidx.compose.foundation.BorderStroke(
            lumenStructuralBorderWidth(named, theme.appearance.borderWidth.dp),
            palette.border
        )
    ) {
        Box(modifier = halftoneModifier.padding(padding.value * theme.appearance.spacingScale)) {
            content()
        }
    }
}

enum class LumenAlertVariant {
    Default,
    Destructive,
    Success,
    Warning
}

@Immutable
internal data class LumenAlertPalette(
    val background: Color,
    val border: Color,
    val foreground: Color
)

/**
 * Tones mix into the surface so an alert stays opaque; text keeps ink in every variant. Inline tone
 * alerts drop the border, as on the web: the tint alone marks the block, one step stronger than a
 * floating toast's (9% danger and success, 12% warning).
 */
internal fun lumenAlertPalette(
    colors: LumenColorPalette,
    variant: LumenAlertVariant
): LumenAlertPalette {
    val (tone, mix) = when (variant) {
        LumenAlertVariant.Default -> return LumenAlertPalette(colors.surface, colors.line, colors.ink)
        LumenAlertVariant.Destructive -> colors.danger to LumenAlertToneFillMix
        LumenAlertVariant.Success -> colors.success to LumenAlertToneFillMix
        LumenAlertVariant.Warning -> colors.warning to LumenAlertWarningFillMix
    }

    return LumenAlertPalette(lumenColorMix(tone, colors.surface, mix), Color.Transparent, colors.ink)
}

/** The share of danger or success in an inline alert's fill, as on the web. */
internal const val LumenAlertToneFillMix = 0.09f

/** The share of warning in an inline alert's fill, as on the web. */
internal const val LumenAlertWarningFillMix = 0.12f

/** The leading status icon for each alert tone. */
internal fun lumenAlertIconName(variant: LumenAlertVariant): LumenIconResource = when (variant) {
    LumenAlertVariant.Default -> LumenChromeIcons.Info
    LumenAlertVariant.Destructive -> LumenChromeIcons.CircleExclamationPoint
    LumenAlertVariant.Success -> LumenChromeIcons.CircleCheck
    LumenAlertVariant.Warning -> LumenChromeIcons.TriangleExclamationPoint
}

/** The alert icon color: brand for a neutral alert, else the tone. */
internal fun lumenAlertIconColor(colors: LumenColorPalette, variant: LumenAlertVariant): Color = when (variant) {
    LumenAlertVariant.Default -> colors.brand
    LumenAlertVariant.Destructive -> colors.danger
    LumenAlertVariant.Success -> colors.success
    LumenAlertVariant.Warning -> colors.warning
}

/** A neutral alert floats at the small depth; tone alerts sit flat in the page. */
internal fun lumenAlertShadowLevel(variant: LumenAlertVariant): LumenShadowLevel? =
    if (variant == LumenAlertVariant.Default) LumenShadowLevel.Sm else null

/**
 * An inline message. A leading [icon] in the tone color sits in its own column beside the content,
 * as the web alert with a first-child icon; pass `null` to hide it.
 */
@Composable
fun LumenAlert(
    modifier: Modifier = Modifier,
    variant: LumenAlertVariant = LumenAlertVariant.Default,
    icon: LumenIconResource? = lumenAlertIconName(variant),
    content: @Composable () -> Unit
) {
    val theme = LocalLumenTheme.current
    val palette = lumenAlertPalette(theme.colors, variant)
    val shape = RoundedCornerShape(LumenSurfaceRadius.Md.scoped(theme.appearance.radiusScale))
    val depth = lumenAlertShadowLevel(variant)?.let { lumenScopedDepth(it) } ?: LumenDepth.None
    val borderWidth = lumenStructuralBorderWidth(LocalLumenNamedTheme.current, theme.appearance.borderWidth.dp)

    Surface(
        modifier = modifier.lumenDepth(depth, shape),
        color = palette.background,
        contentColor = palette.foreground,
        shape = shape,
        border = androidx.compose.foundation.BorderStroke(borderWidth, palette.border)
    ) {
        Row(
            modifier = Modifier.padding(horizontal = LumenSpacing.Lg, vertical = 14.dp),
            horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Md),
            verticalAlignment = Alignment.Top
        ) {
            if (icon != null) {
                LumenIcon(
                    name = icon,
                    contentDescription = null,
                    modifier = Modifier.padding(top = 1.dp),
                    tint = lumenAlertIconColor(theme.colors, variant)
                )
            }
            Box(modifier = Modifier.weight(1f)) {
                content()
            }
        }
    }
}

@Immutable
data class LumenProgressValue(
    val max: Float,
    val value: Float
) {
    val fraction: Float get() = value / max

    companion object {
        fun resolve(value: Float, max: Float): LumenProgressValue {
            val safeMax = if (max.isFinite() && max > 0f) max else 100f
            val finiteValue = if (value.isFinite()) value else 0f

            return LumenProgressValue(
                max = safeMax,
                value = finiteValue.coerceIn(0f, safeMax)
            )
        }
    }
}

/**
 * Geometry of a segmented progress track: equal rounded cells split by narrow transparent gaps.
 * The fill runs continuously through the cells, so a value can end partway through one. Lengths
 * are in the caller's unit, pixels while drawing.
 */
internal object LumenProgressSegments {
    const val Maximum: Int = 24
    val Gap: Dp = 3.dp

    /** One cell draws the plain track; requests are bounded to 1 through 24. */
    fun count(requested: Int): Int = requested.coerceIn(1, Maximum)

    /** The gap narrows on small tracks so every cell stays at least as wide as a gap. */
    fun gap(width: Float, segments: Int, preferred: Float): Float {
        val cells = count(segments)
        if (cells == 1 || !width.isFinite() || width <= 0f) return 0f
        val safePreferred = if (preferred.isFinite()) preferred.coerceAtLeast(0f) else 0f
        return minOf(safePreferred, width / (2 * cells - 1))
    }

    fun cellWidth(width: Float, segments: Int, preferred: Float): Float {
        val cells = count(segments)
        if (!width.isFinite() || width <= 0f) return 0f
        return (width - (cells - 1) * gap(width, cells, preferred)) / cells
    }

    /**
     * Where the fill ends in track space. Whole cells end at a cell's trailing edge, and the
     * remainder covers the same share of the next cell.
     */
    fun fillExtent(fraction: Float, width: Float, segments: Int, preferred: Float): Float {
        val cells = count(segments)
        if (!width.isFinite() || width <= 0f) return 0f
        val safeFraction = if (fraction.isFinite()) fraction.coerceIn(0f, 1f) else 0f
        val filled = safeFraction * cells
        val whole = minOf((cells - 1).toFloat(), kotlin.math.floor(filled))
        val extent = filled * cellWidth(width, cells, preferred) + whole * gap(width, cells, preferred)
        return extent.coerceAtMost(width)
    }
}

/** A continuous progress track. */
@Composable
fun LumenProgress(
    value: Float,
    modifier: Modifier = Modifier,
    max: Float = 100f,
    label: String? = null
) = LumenProgress(value, modifier, max, label, segments = 1)

/**
 * A determinate bar. [segments] splits the track into that many equal cells, from 1 (a plain
 * track) through 24. Value changes animate with Lumen's standard motion, or jump when the system
 * turns animations off.
 */
@Composable
fun LumenProgress(
    value: Float,
    modifier: Modifier = Modifier,
    max: Float = 100f,
    label: String? = null,
    segments: Int
) {
    val colors = LocalLumenTheme.current.colors
    val progress = LumenProgressValue.resolve(value, max)
    val count = LumenProgressSegments.count(segments)
    // Only the drawing moves. Accessibility reads the target value at once.
    val reduced = lumenReducedMotion()
    val duration = LocalLumenMotionIntensity.current.scaleMillis(LumenMotion.StandardDurationMillis)
    val fraction by animateFloatAsState(
        progress.fraction,
        lumenChevronSpec(reduced, duration),
        label = "progress fill"
    )
    // The gradient spans the filled part, as the web bar's does.
    val brush = lumenBrandBrush(LocalLumenNamedTheme.current?.brandGradient)
    val semanticsModifier = Modifier.semantics {
        progressBarRangeInfo = ProgressBarRangeInfo(progress.value, 0f..progress.max)
        if (label != null) contentDescription = label
    }

    if (count == 1) {
        Box(
            modifier = modifier
                .then(semanticsModifier)
                .fillMaxWidth()
                .height(LumenSpacing.Sm)
                .clip(RoundedCornerShape(LumenRadius.Full))
                .background(colors.surfaceStrong)
        ) {
            Box(
                modifier = Modifier
                    .fillMaxWidth(fraction)
                    .fillMaxHeight()
                    .lumenFill(colors.brandSolid, brush)
            )
        }
        return
    }

    Box(
        modifier = modifier
            .then(semanticsModifier)
            .fillMaxWidth()
            .height(LumenSpacing.Sm)
            // An offscreen layer keeps the gaps transparent: the fill paints only over the cells.
            .graphicsLayer { compositingStrategy = CompositingStrategy.Offscreen }
            .drawBehind {
                val preferred = LumenProgressSegments.Gap.toPx()
                val gap = LumenProgressSegments.gap(size.width, count, preferred)
                val cell = LumenProgressSegments.cellWidth(size.width, count, preferred)
                val corner = CornerRadius(minOf(size.height, cell) / 2f)

                for (index in 0 until count) {
                    drawRoundRect(
                        color = colors.surfaceStrong,
                        topLeft = Offset(index * (cell + gap), 0f),
                        size = Size(cell, size.height),
                        cornerRadius = corner
                    )
                }

                val extent = LumenProgressSegments.fillExtent(fraction, size.width, count, preferred)
                if (extent > 0f) {
                    // Inset the scope so a gradient spans the filled run rather than the track.
                    val remaining = (size.width - extent).coerceAtLeast(0f)
                    val left = if (layoutDirection == LayoutDirection.Rtl) remaining else 0f
                    inset(left, 0f, remaining - left, 0f) {
                        if (brush == null) {
                            drawRect(colors.brandSolid, blendMode = BlendMode.SrcAtop)
                        } else {
                            drawRect(brush, blendMode = BlendMode.SrcAtop)
                        }
                    }
                }
            }
    )
}

enum class LumenAvatarSize(val dimension: Dp) {
    Sm(32.dp),
    Md(40.dp),
    Lg(56.dp)
}

/**
 * A round avatar uses half its side. A rounded square takes the theme's medium surface radius,
 * capped so a large theme radius can't turn it back into a circle.
 */
internal fun LumenAvatarSize.cornerRadius(rounded: Boolean, themeRadius: Dp): Dp {
    val half = dimension / 2
    if (!rounded) return half
    val cap = dimension / 4
    return if (themeRadius.value.isFinite()) minOf(cap, themeRadius.coerceAtLeast(0.dp)) else cap
}

/** A circular portrait or initials. */
@Composable
fun LumenAvatar(
    modifier: Modifier = Modifier,
    painter: Painter? = null,
    fallback: String = "?",
    size: LumenAvatarSize = LumenAvatarSize.Md,
    label: String? = null
) = LumenAvatar(modifier, painter, fallback, size, label, rounded = false)

/**
 * An avatar: [painter] cropped to the shape, or [fallback] initials in 14 sp bold ink on surface
 * muted inside a line hairline. The avatar is round unless [rounded] asks for a rounded square
 * with the theme's medium radius.
 */
@Composable
fun LumenAvatar(
    modifier: Modifier = Modifier,
    painter: Painter? = null,
    fallback: String = "?",
    size: LumenAvatarSize = LumenAvatarSize.Md,
    label: String? = null,
    rounded: Boolean
) {
    val theme = LocalLumenTheme.current
    val colors = theme.colors
    val shape = if (rounded) {
        RoundedCornerShape(size.cornerRadius(true, LumenSurfaceRadius.Md.scoped(theme.appearance.radiusScale)))
    } else {
        CircleShape
    }

    Box(
        modifier = modifier
            .size(size.dimension)
            .clip(shape)
            .background(colors.surfaceMuted)
            .border(1.dp, colors.line, shape)
            .clearAndSetSemantics {
                if (label != null) contentDescription = label
            },
        contentAlignment = Alignment.Center
    ) {
        if (painter == null) {
            Text(
                text = fallback,
                color = colors.ink,
                maxLines = 1,
                style = lumenTextStyle(LumenTypography.SmSize, LumenTypography.BoldWeight, 20.sp)
            )
        } else {
            Image(
                painter = painter,
                contentDescription = null,
                modifier = Modifier.fillMaxWidth().fillMaxHeight(),
                contentScale = ContentScale.Crop
            )
        }
    }
}
