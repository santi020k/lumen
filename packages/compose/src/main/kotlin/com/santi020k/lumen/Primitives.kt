package com.santi020k.lumen

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.gestures.Orientation
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.TextAutoSize
import androidx.compose.foundation.text.input.InputTransformation
import androidx.compose.foundation.text.input.KeyboardActionHandler
import androidx.compose.foundation.text.input.OutputTransformation
import androidx.compose.foundation.text.input.TextFieldLineLimits
import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.IconButtonDefaults
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.LocalMinimumInteractiveComponentSize
import androidx.compose.material3.LocalTextStyle
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ProvideTextStyle
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.luminance
import androidx.compose.ui.graphics.painter.Painter
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.layout
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.vectorResource
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.error
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.isSpecified

private val defaultHeadlineFamily = androidx.compose.material3.Typography().headlineSmall.fontFamily
/** True inside a control or content slot whose icons and default text inherit [LocalContentColor]. */
internal val LocalLumenControlInheritsContentColor = staticCompositionLocalOf { false }

/** True inside a button label, where body [LumenText] takes the button's label style. */
internal val LocalLumenButtonLabel = staticCompositionLocalOf { false }

/** True inside a content slot, such as an accordion body, where body [LumenText] takes the slot's text style. */
internal val LocalLumenSlotBodyText = staticCompositionLocalOf { false }

enum class LumenTextTone {
    Danger,
    Default,
    Muted,
    Soft,
    Success,
    Warning
}

enum class LumenTextVariant {
    Body,
    Caption,
    Label,
    Title
}

/** Shared accessibility breakpoint for controls and layouts that need room for enlarged labels. */
@Composable
fun lumenUsesLargeText(): Boolean = LocalDensity.current.fontScale >= 2f

@Composable
fun LumenText(
    text: String,
    modifier: Modifier = Modifier,
    variant: LumenTextVariant = LumenTextVariant.Body,
    tone: LumenTextTone = LumenTextTone.Default,
    maxLines: Int = Int.MAX_VALUE,
    overflow: TextOverflow = TextOverflow.Clip,
    textAlign: TextAlign? = null,
    autoSize: TextAutoSize? = null
) {
    Text(
        text = text,
        modifier = modifier,
        color = lumenTextToneColor(tone),
        style = lumenTextVariantStyle(variant),
        maxLines = maxLines.coerceAtLeast(1),
        overflow = overflow,
        textAlign = textAlign,
        autoSize = autoSize
    )
}

/**
 * Text with inline spans in the same [variant] and [tone] as the string overload. Use it for an
 * inline [androidx.compose.ui.text.LinkAnnotation] link: span styles, including a link's
 * [androidx.compose.ui.text.TextLinkStyles], draw over the variant style and tone color.
 */
@Composable
fun LumenText(
    text: AnnotatedString,
    modifier: Modifier = Modifier,
    variant: LumenTextVariant = LumenTextVariant.Body,
    tone: LumenTextTone = LumenTextTone.Default,
    maxLines: Int = Int.MAX_VALUE,
    overflow: TextOverflow = TextOverflow.Clip,
    textAlign: TextAlign? = null,
    autoSize: TextAutoSize? = null
) {
    Text(
        text = text,
        modifier = modifier,
        color = lumenTextToneColor(tone),
        style = lumenTextVariantStyle(variant),
        maxLines = maxLines.coerceAtLeast(1),
        overflow = overflow,
        textAlign = textAlign,
        autoSize = autoSize
    )
}

/** A [LumenText] tone's color; the default tone inherits a control's content color inside one. */
@Composable
internal fun lumenTextToneColor(tone: LumenTextTone): Color {
    val theme = LocalLumenTheme.current
    return when (tone) {
        LumenTextTone.Danger -> lumenStatusTextColor(theme.colors.danger)
        LumenTextTone.Default -> if (LocalLumenControlInheritsContentColor.current) LocalContentColor.current else theme.colors.ink
        LumenTextTone.Muted -> theme.colors.inkMuted
        LumenTextTone.Soft -> theme.colors.inkSoft
        LumenTextTone.Success -> lumenStatusTextColor(theme.colors.success)
        LumenTextTone.Warning -> lumenStatusTextColor(theme.colors.warning)
    }
}

/** A [LumenText] variant's style; body text takes a button label's or content slot's style inside one. */
@Composable
internal fun lumenTextVariantStyle(variant: LumenTextVariant): TextStyle = when (variant) {
    // A body label inside a button reads as the button label: semibold, without body tracking.
    LumenTextVariant.Body -> if (LocalLumenButtonLabel.current || LocalLumenSlotBodyText.current) LocalTextStyle.current
        else MaterialTheme.typography.bodyLarge
    LumenTextVariant.Caption -> MaterialTheme.typography.bodySmall
    LumenTextVariant.Label -> MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.SemiBold)
    LumenTextVariant.Title -> MaterialTheme.typography.headlineSmall.let { headline ->
        headline.copy(
            fontFamily = if (LocalLumenNamedTheme.current?.serifHeadings == true &&
                headline.fontFamily == defaultHeadlineFamily) FontFamily.Serif else headline.fontFamily,
            fontWeight = LocalLumenNamedTheme.current?.typography?.let { FontWeight(it.headingWeight) }
                ?: FontWeight.Bold
        )
    }
}

enum class LumenSurfacePadding(val value: Dp) {
    None(0.dp),
    Sm(LumenSpacing.Sm),
    Md(LumenSpacing.Md),
    Lg(LumenSpacing.Lg),
    Xl(LumenSpacing.Xl)
}

enum class LumenSurfaceRadius(val value: Dp) {
    None(0.dp),
    Sm(LumenRadius.Sm),
    Md(LumenRadius.Md),
    Lg(LumenRadius.Lg),
    Xl(LumenRadius.Xl),
    Size2xl(LumenRadius.Size2xl),
    Size3xl(LumenRadius.Size3xl)
}

enum class LumenSurfaceTone {
    Canvas,
    Muted,
    Strong,
    Surface
}

@Composable
fun LumenSurface(
    modifier: Modifier = Modifier,
    tone: LumenSurfaceTone = LumenSurfaceTone.Surface,
    padding: LumenSurfacePadding = LumenSurfacePadding.Md,
    radius: LumenSurfaceRadius = LumenSurfaceRadius.Md,
    content: @Composable () -> Unit
) {
    val theme = LocalLumenTheme.current
    val colors = theme.colors
    val color = when (tone) {
        LumenSurfaceTone.Canvas -> colors.canvas
        LumenSurfaceTone.Muted -> colors.surfaceMuted
        LumenSurfaceTone.Strong -> colors.surfaceStrong
        LumenSurfaceTone.Surface -> colors.surface
    }

    Surface(
        modifier = modifier,
        color = color,
        shape = RoundedCornerShape(radius.scoped(theme.appearance.radiusScale))
    ) {
        androidx.compose.foundation.layout.Box(
            modifier = Modifier.padding(padding.value * theme.appearance.spacingScale),
            contentAlignment = Alignment.TopStart
        ) {
            content()
        }
    }
}

enum class LumenButtonIntent {
    Danger,
    /** A surface fill with a line border and ink label; pressing tints the border and label brand. */
    Outline,
    Primary,
    Quiet,
    Secondary,
    Success
}

enum class LumenButtonTone {
    Danger,
    Success
}

enum class LumenControlSize {
    Lg,
    Md,
    Sm
}

enum class LumenIconSize(val dimension: Dp) {
    Sm(16.dp),
    Md(20.dp),
    Lg(24.dp)
}

@Composable
fun LumenIcon(
    imageVector: ImageVector,
    modifier: Modifier = Modifier,
    contentDescription: String? = null,
    size: LumenIconSize = LumenIconSize.Md,
    tint: Color = if (LocalLumenControlInheritsContentColor.current) LocalContentColor.current else LocalLumenTheme.current.colors.ink
) {
    Icon(
        imageVector = imageVector,
        contentDescription = contentDescription,
        modifier = modifier.size(size.dimension),
        tint = tint
    )
}

@Composable
fun LumenIcon(
    name: LumenIconResource,
    modifier: Modifier = Modifier,
    contentDescription: String? = null,
    size: LumenIconSize = LumenIconSize.Md,
    tint: Color = if (LocalLumenControlInheritsContentColor.current) LocalContentColor.current else LocalLumenTheme.current.colors.ink
) {
    Icon(
        painter = lumenIconPainter(name),
        contentDescription = contentDescription,
        modifier = modifier.size(size.dimension),
        tint = tint
    )
}

/**
 * The painter for a Lumen icon, for slots that take a [Painter], such as [LumenImage] or a
 * Material `Icon`. The artwork is drawn in black; tint it where it is shown.
 */
@Composable
fun lumenIconPainter(name: LumenIconResource): Painter = painterResource(name.id)

/** An icon as an [ImageVector], for models that hold vectors, such as navigation items. */
@Composable
internal fun lumenIconVector(name: LumenIconResource): ImageVector = ImageVector.vectorResource(name.id)

@Immutable
data class LumenIconButtonMetrics(
    val iconSize: LumenIconSize,
    val touchTarget: Dp
) {
    companion object {
        /** Icon buttons are as wide as a button of the same size is tall; small keeps a 44 dp target. */
        fun resolve(size: LumenControlSize): LumenIconButtonMetrics = when (size) {
            LumenControlSize.Lg -> LumenIconButtonMetrics(LumenIconSize.Lg, LumenControlMetrics.LgHeight)
            LumenControlSize.Md -> LumenIconButtonMetrics(LumenIconSize.Md, LumenControlMetrics.MdHeight)
            LumenControlSize.Sm -> LumenIconButtonMetrics(LumenIconSize.Sm, 44.dp)
        }
    }
}

@Composable
fun LumenIconButton(
    imageVector: ImageVector,
    contentDescription: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    intent: LumenButtonIntent = LumenButtonIntent.Quiet,
    size: LumenControlSize = LumenControlSize.Md,
    enabled: Boolean = true,
    tone: LumenButtonTone? = null,
    loading: Boolean = false,
    loadingLabel: String = "Loading"
) {
    val colors = LocalLumenTheme.current.colors
    val interactionSource = remember { MutableInteractionSource() }
    val pressed by interactionSource.collectIsPressedAsState()
    val palette = lumenShownButtonPalette(
        buttonPalette(colors, intent, tone, pressed = pressed), colors, intent, enabled = enabled, loading = loading
    )
    val metrics = lumenIconButtonMetrics(size, lumenInToolbar())
    val named = LocalLumenNamedTheme.current
    val shape = lumenActionShape(named)
    val brush = lumenBrandBrush(lumenButtonBrandGradient(named, intent, tone, enabled = enabled, loading = loading))
    val border = lumenGradientBorder(palette.border, palette.background, gradient = brush != null)

    // Inside a toolbar the button keeps its compact layout and Compose extends its touch bounds.
    LumenToolbarTouchScope {
        IconButton(
            onClick = onClick,
            modifier = modifier
                .size(metrics.touchTarget)
                .semantics {
                    this.contentDescription = contentDescription
                    if (loading) stateDescription = loadingLabel
                }
                .lumenDepth(lumenButtonDepth(intent, enabled = enabled, loading = loading), shape)
                .clip(shape)
                .lumenFill(palette.background, brush, shape)
                .border(lumenStructuralBorderWidth(named, 1.dp), border, shape),
            enabled = enabled && !loading,
            interactionSource = interactionSource,
            colors = IconButtonDefaults.iconButtonColors(
                containerColor = Color.Transparent,
                contentColor = palette.foreground,
                disabledContainerColor = Color.Transparent,
                disabledContentColor = palette.foreground
            )
        ) {
            if (loading) {
                CircularProgressIndicator(
                    modifier = Modifier.size(metrics.iconSize.dimension).clearAndSetSemantics { },
                    color = palette.foreground,
                    strokeWidth = 2.dp
                )
            } else {
                LumenIcon(
                    imageVector = imageVector,
                    size = metrics.iconSize,
                    tint = palette.foreground
                )
            }
        }
    }
}

@Composable
fun LumenIconButton(
    name: LumenIconResource,
    contentDescription: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    intent: LumenButtonIntent = LumenButtonIntent.Quiet,
    size: LumenControlSize = LumenControlSize.Md,
    enabled: Boolean = true,
    tone: LumenButtonTone? = null,
    loading: Boolean = false,
    loadingLabel: String = "Loading"
) {
    val colors = LocalLumenTheme.current.colors
    val interactionSource = remember { MutableInteractionSource() }
    val pressed by interactionSource.collectIsPressedAsState()
    val palette = lumenShownButtonPalette(
        buttonPalette(colors, intent, tone, pressed = pressed), colors, intent, enabled = enabled, loading = loading
    )
    val metrics = lumenIconButtonMetrics(size, lumenInToolbar())
    val named = LocalLumenNamedTheme.current
    val shape = lumenActionShape(named)
    val brush = lumenBrandBrush(lumenButtonBrandGradient(named, intent, tone, enabled = enabled, loading = loading))
    val border = lumenGradientBorder(palette.border, palette.background, gradient = brush != null)

    // Inside a toolbar the button keeps its compact layout and Compose extends its touch bounds.
    LumenToolbarTouchScope {
        IconButton(
            onClick = onClick,
            modifier = modifier
                .size(metrics.touchTarget)
                .semantics {
                    this.contentDescription = contentDescription
                    if (loading) stateDescription = loadingLabel
                }
                .lumenDepth(lumenButtonDepth(intent, enabled = enabled, loading = loading), shape)
                .clip(shape)
                .lumenFill(palette.background, brush, shape)
                .border(lumenStructuralBorderWidth(named, 1.dp), border, shape),
            enabled = enabled && !loading,
            interactionSource = interactionSource,
            colors = IconButtonDefaults.iconButtonColors(
                containerColor = Color.Transparent,
                contentColor = palette.foreground,
                disabledContainerColor = Color.Transparent,
                disabledContentColor = palette.foreground
            )
        ) {
            if (loading) {
                CircularProgressIndicator(
                    modifier = Modifier.size(metrics.iconSize.dimension).clearAndSetSemantics { },
                    color = palette.foreground,
                    strokeWidth = 2.dp
                )
            } else {
                LumenIcon(
                    name = name,
                    size = metrics.iconSize,
                    tint = palette.foreground
                )
            }
        }
    }
}

@Immutable
data class LumenButtonMetrics(
    val horizontalPadding: Dp,
    val minHeight: Dp
) {
    companion object {
        /** Heights follow the canonical control metrics: 36, 44, and 48 dp. */
        fun resolve(size: LumenControlSize): LumenButtonMetrics = when (size) {
            LumenControlSize.Lg -> LumenButtonMetrics(LumenSpacing.Xl, LumenControlMetrics.LgHeight)
            LumenControlSize.Md -> LumenButtonMetrics(LumenSpacing.Lg, LumenControlMetrics.MdHeight)
            LumenControlSize.Sm -> LumenButtonMetrics(LumenSpacing.Md, LumenControlMetrics.SmHeight)
        }
    }
}

/** Compact named themes trim the visual height; Material keeps the 48 dp touch target. */
internal fun lumenButtonMetrics(size: LumenControlSize, density: LumenThemeDensity?): LumenButtonMetrics {
    val metrics = LumenButtonMetrics.resolve(size)
    return if (density == LumenThemeDensity.Compact) {
        metrics.copy(minHeight = metrics.minHeight - LumenSpacing.Xs)
    } else {
        metrics
    }
}

internal fun lumenButtonVerticalPadding(density: LumenThemeDensity?): Dp =
    if (density == LumenThemeDensity.Compact) LumenSpacing.Xs else LumenSpacing.Sm

internal data class LumenButtonPalette(
    val background: Color,
    val border: Color,
    val foreground: Color
)

/** Button labels use the web's semibold weight instead of Material's medium label weight. */
internal val LumenButtonLabelWeight = FontWeight(LumenTypography.SemiboldWeight)

@Composable
private fun buttonPalette(
    colors: LumenColorPalette,
    intent: LumenButtonIntent,
    tone: LumenButtonTone? = null,
    pressed: Boolean = false
): LumenButtonPalette {
    val named = LocalLumenNamedTheme.current
    val isDark = LocalLumenTheme.current.isDark
    val statusText = if (isDark) named?.darkStatusText else named?.lightStatusText
    val onSuccess = (if (isDark) named?.darkOnSuccess else named?.lightOnSuccess) ?: lumenReadableButtonForeground(colors.success, colors.onBrand)
    val palette = if (tone == null) {
        lumenIntentButtonPalette(
            colors, intent, named?.inkActions == true, onSuccess, defaultTheme = named == null, pressed = pressed
        )
    } else lumenToneButtonPalette(colors, intent, tone, statusText, onSuccess)
    // Offset-elevation themes outline every visible action in the line color.
    val graphicOutline = named?.elevation == LumenThemeElevation.Offset &&
        intent != LumenButtonIntent.Quiet
    return if (graphicOutline) palette.copy(border = colors.line) else palette
}

/**
 * The enabled palette per intent. Secondary keeps its tinted muted fill without a border; on the
 * default Lumen theme ([defaultTheme]) it takes the web's brand-soft fill and brand label, and a
 * press mixes 12% brand into the surface. Outline is a surface fill with a line border whose press
 * tints the border (48% brand) and label brand.
 */
internal fun lumenIntentButtonPalette(
    colors: LumenColorPalette,
    intent: LumenButtonIntent,
    inkActions: Boolean = false,
    onSuccess: Color = lumenReadableButtonForeground(colors.success, colors.onBrand),
    defaultTheme: Boolean = false,
    pressed: Boolean = false
): LumenButtonPalette = when (intent) {
    LumenButtonIntent.Danger -> LumenButtonPalette(colors.danger, colors.danger, colors.onDanger)
    LumenButtonIntent.Outline -> if (pressed) {
        LumenButtonPalette(colors.surface, lumenColorMix(colors.brand, colors.surface, LumenOutlinePressedBorderMix), colors.brand)
    } else {
        LumenButtonPalette(colors.surface, colors.line, colors.ink)
    }
    LumenButtonIntent.Primary -> if (inkActions) {
        LumenButtonPalette(colors.ink, colors.ink, colors.surface)
    } else {
        LumenButtonPalette(colors.brandSolid, colors.brandSolid, colors.onBrand)
    }
    LumenButtonIntent.Quiet -> LumenButtonPalette(Color.Transparent, Color.Transparent, colors.inkSoft)
    LumenButtonIntent.Secondary -> when {
        !defaultTheme -> LumenButtonPalette(colors.surfaceMuted, Color.Transparent, colors.ink)
        pressed -> LumenButtonPalette(
            lumenColorMix(colors.brand, colors.surface, LumenSecondaryPressedBrandMix), Color.Transparent, colors.brand
        )
        else -> LumenButtonPalette(colors.brandSoft, Color.Transparent, colors.brand)
    }
    LumenButtonIntent.Success -> LumenButtonPalette(colors.success, colors.success, onSuccess)
}

/** The brand share of a pressed default-theme secondary fill, as the web hover mixes it. */
internal const val LumenSecondaryPressedBrandMix = 0.12f

/** The brand share of a pressed outline border, as the web hover's 48% brand border. */
internal const val LumenOutlinePressedBorderMix = 0.48f

/** A loading action keeps its colors and dims to this opacity, as React Native does. */
internal const val LumenLoadingActionOpacity = 0.8f

internal fun lumenReadableButtonForeground(background: Color, preferred: Color): Color {
    val fill = background.luminance()
    val ink = preferred.luminance()
    if ((maxOf(fill, ink) + 0.05f) / (minOf(fill, ink) + 0.05f) >= 4.5f) return preferred
    return if ((fill + 0.05f) / 0.05f >= 1.05f / (fill + 0.05f)) Color.Black else Color.White
}

/**
 * Tone palettes follow the web: filled intents take the tone, while secondary and quiet text mixes
 * the tone into ink for contrast and a secondary fill mixes the tone into the surface.
 */
internal fun lumenToneButtonPalette(
    colors: LumenColorPalette,
    intent: LumenButtonIntent,
    tone: LumenButtonTone,
    statusText: Color? = null,
    onSuccess: Color = lumenReadableButtonForeground(colors.success, colors.onBrand)
): LumenButtonPalette {
    val accent = if (tone == LumenButtonTone.Danger) colors.danger else colors.success
    val toneText = statusText ?: lumenColorMix(accent, colors.ink, LumenToneTextMix)
    return when (intent) {
        LumenButtonIntent.Quiet -> LumenButtonPalette(Color.Transparent, Color.Transparent, toneText)
        LumenButtonIntent.Outline -> LumenButtonPalette(
            colors.surface,
            lumenColorMix(accent, colors.line, LumenToneTextMix),
            toneText
        )
        LumenButtonIntent.Secondary -> LumenButtonPalette(
            lumenColorMix(accent, colors.surface, LumenToneButtonSurfaceMix),
            Color.Transparent,
            toneText
        )
        else -> LumenButtonPalette(accent, accent, if (tone == LumenButtonTone.Danger) colors.onDanger else onSuccess)
    }
}

/** Disabled actions use flat neutral colors at full opacity instead of a faded fill. Quiet stays transparent. */
internal fun lumenDisabledButtonPalette(colors: LumenColorPalette, intent: LumenButtonIntent): LumenButtonPalette =
    if (intent == LumenButtonIntent.Quiet) {
        LumenButtonPalette(Color.Transparent, Color.Transparent, colors.inkMuted)
    } else {
        LumenButtonPalette(colors.surfaceMuted, colors.line, colors.inkMuted)
    }

/** The palette a button shows: a loading action keeps its own colors while it is busy. */
internal fun lumenShownButtonPalette(
    palette: LumenButtonPalette,
    colors: LumenColorPalette,
    intent: LumenButtonIntent,
    enabled: Boolean,
    loading: Boolean
): LumenButtonPalette = if (enabled || loading) palette else lumenDisabledButtonPalette(colors, intent)

/** A loading action dims to [LumenLoadingActionOpacity] while it keeps its label and colors. */
internal fun lumenButtonContentAlpha(loading: Boolean): Float = if (loading) LumenLoadingActionOpacity else 1f

/** Only a primary action takes the small depth; disabled actions are flat. */
internal fun lumenButtonShadowLevel(intent: LumenButtonIntent, enabled: Boolean, loading: Boolean): LumenShadowLevel? =
    if (intent == LumenButtonIntent.Primary && (enabled || loading)) LumenShadowLevel.Sm else null

@Composable
private fun lumenButtonDepth(intent: LumenButtonIntent, enabled: Boolean, loading: Boolean): LumenDepth =
    lumenButtonShadowLevel(intent, enabled, loading)?.let { lumenScopedDepth(it) } ?: LumenDepth.None

@Composable
fun LumenButton(
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    intent: LumenButtonIntent = LumenButtonIntent.Primary,
    size: LumenControlSize = LumenControlSize.Md,
    loading: Boolean = false,
    loadingLabel: String = "Loading",
    enabled: Boolean = true,
    tone: LumenButtonTone? = null,
    content: @Composable RowScope.() -> Unit
) {
    val colors = LocalLumenTheme.current.colors
    val interactionSource = remember { MutableInteractionSource() }
    val pressed by interactionSource.collectIsPressedAsState()
    val palette = lumenShownButtonPalette(
        buttonPalette(colors, intent, tone, pressed = pressed), colors, intent, enabled = enabled, loading = loading
    )
    val named = LocalLumenNamedTheme.current
    val shape = lumenActionShape(named)
    // Inside a toolbar every button takes the compact toolbar size.
    val toolbar = lumenInToolbar()
    val metrics = if (toolbar) {
        LumenButtonMetrics(LumenToolbarMetrics.ControlPadding, LumenToolbarMetrics.ControlSize)
    } else {
        lumenButtonMetrics(size, named?.density)
    }
    val semanticsModifier = if (loading) {
        Modifier.semantics { stateDescription = loadingLabel }
    } else {
        Modifier
    }
    val brush = lumenBrandBrush(lumenButtonBrandGradient(named, intent, tone, enabled = enabled, loading = loading))
    // Gradient and glow themes reserve the touch slot here, so the fill and depth hug the visible button.
    // A toolbar button keeps its compact layout and lets Compose extend its touch bounds instead.
    val touchTarget = LocalMinimumInteractiveComponentSize.current
    val ownsTouchSlot = lumenButtonOwnsTouchSlot(named) && !toolbar
    val materialTouchTarget = if (ownsTouchSlot || toolbar) 0.dp else touchTarget
    val labelStyle = if (toolbar) {
        lumenToolbarLabelStyle(if (intent == LumenButtonIntent.Quiet) LumenTypography.MediumWeight else LumenTypography.SemiboldWeight)
    } else {
        TextStyle(fontWeight = LumenButtonLabelWeight)
    }

    CompositionLocalProvider(LocalMinimumInteractiveComponentSize provides materialTouchTarget) {
        Button(
            onClick = onClick,
            modifier = modifier
                .then(semanticsModifier)
                .then(if (ownsTouchSlot) Modifier.lumenTouchSlot(touchTarget) else Modifier)
                .lumenDepth(lumenButtonDepth(intent, enabled = enabled, loading = loading), shape)
                .alpha(lumenButtonContentAlpha(loading))
                .then(if (brush == null) Modifier else Modifier.background(brush, shape))
                // A toolbar button's minimum width also replaces Material's wider default.
                .defaultMinSize(
                    minWidth = if (toolbar) LumenToolbarMetrics.ControlSize else Dp.Unspecified,
                    minHeight = metrics.minHeight
                ),
            enabled = enabled && !loading,
            interactionSource = interactionSource,
            shape = shape,
            border = BorderStroke(
                lumenStructuralBorderWidth(named, 1.dp),
                lumenGradientBorder(palette.border, palette.background, gradient = brush != null)
            ),
            // Material disables a loading button; the shown palette keeps a loading action's colors,
            // and its container stays clear so a loading gradient shows through.
            colors = ButtonDefaults.buttonColors(
                containerColor = if (brush == null) palette.background else Color.Transparent,
                contentColor = palette.foreground,
                disabledContainerColor = if (brush == null) palette.background else Color.Transparent,
                disabledContentColor = palette.foreground
            ),
            contentPadding = PaddingValues(
                horizontal = metrics.horizontalPadding,
                vertical = if (toolbar) 0.dp else lumenButtonVerticalPadding(named?.density)
            )
        ) {
            Row(
                horizontalArrangement = Arrangement.Center,
                verticalAlignment = Alignment.CenterVertically
            ) {
                if (loading) {
                    CircularProgressIndicator(
                        modifier = Modifier.size(16.dp),
                        color = palette.foreground,
                        strokeWidth = 2.dp
                    )
                    Spacer(modifier = Modifier.width(LumenSpacing.Sm))
                }
                CompositionLocalProvider(
                    LocalMinimumInteractiveComponentSize provides touchTarget,
                    LocalLumenControlInheritsContentColor provides true,
                    LocalLumenButtonLabel provides true
                ) {
                    ProvideTextStyle(labelStyle) {
                        content()
                    }
                }
            }
        }
    }
}

/**
 * Material centers a button shorter than its minimum touch size in a taller slot, and modifiers
 * passed to the button draw across that slot. A gradient fill or a glow hairline has to follow the
 * visible button, so themes with either reserve the slot with [lumenTouchSlot] instead.
 */
internal fun lumenButtonOwnsTouchSlot(theme: LumenNamedTheme?): Boolean =
    theme?.brandGradient != null || theme?.elevation == LumenThemeElevation.Glow

/**
 * Reserves at least [minimum] in each dimension and centers the control in it, as Material's
 * minimum interactive size does. Taps across the slot still reach the control, because Compose
 * extends the touch bounds of a small control to the minimum touch target.
 */
internal fun Modifier.lumenTouchSlot(minimum: Dp): Modifier = layout { measurable, constraints ->
    val placeable = measurable.measure(constraints)
    val slot = if (minimum.isSpecified && minimum > 0.dp) minimum.roundToPx() else 0
    val width = maxOf(placeable.width, slot)
    val height = maxOf(placeable.height, slot)
    layout(width, height) {
        placeable.place((width - placeable.width) / 2, (height - placeable.height) / 2)
    }
}

/**
 * A single-line text field. The label sits above a container drawn with the web field chrome, and
 * [errorMessage] (or else [description]) shows below it; label and message stay part of the
 * field's accessible node. [placeholder] shows in muted ink while the field is empty, and a
 * [readOnly] field keeps its value selectable on the muted surface.
 */
@Composable
fun LumenTextField(
    value: String,
    onValueChange: (String) -> Unit,
    label: String,
    modifier: Modifier = Modifier,
    size: LumenControlSize = LumenControlSize.Md,
    error: Boolean = false,
    errorMessage: String? = null,
    enabled: Boolean = true,
    visualTransformation: VisualTransformation = VisualTransformation.None,
    placeholder: String? = null,
    description: String? = null,
    readOnly: Boolean = false,
    keyboardOptions: KeyboardOptions = KeyboardOptions.Default,
    keyboardActions: KeyboardActions = KeyboardActions.Default,
    appearance: LumenTextFieldAppearance = LumenTextFieldAppearance.Outlined
) {
    val metrics = LumenButtonMetrics.resolve(size)
    val isInvalid = resolveLumenFieldError(error, errorMessage)
    val invalidLabel = errorMessage ?: stringResource(R.string.lumen_invalid_value)

    LumenTextFieldAppearanceScope(appearance) {
        LumenStackedTextField(
            value = value,
            onValueChange = onValueChange,
            modifier = modifier.semantics {
                if (isInvalid) error(invalidLabel)
            },
            label = label,
            enabled = enabled,
            readOnly = readOnly,
            invalid = isInvalid,
            message = lumenFieldSupportingText(description, errorMessage),
            messageIsError = errorMessage != null,
            placeholder = placeholder,
            minHeight = metrics.minHeight,
            keyboardOptions = keyboardOptions,
            keyboardActions = keyboardActions,
            visualTransformation = visualTransformation
        )
    }
}

/**
 * State-based input. The caller owns selection, composition and restoration via [state].
 * [inputTransformation] filters user edits and [outputTransformation] formats only the display.
 */
@Composable
fun LumenTextField(
    state: TextFieldState,
    label: String,
    modifier: Modifier = Modifier,
    size: LumenControlSize = LumenControlSize.Md,
    error: Boolean = false,
    errorMessage: String? = null,
    enabled: Boolean = true,
    placeholder: String? = null,
    description: String? = null,
    readOnly: Boolean = false,
    inputTransformation: InputTransformation? = null,
    outputTransformation: OutputTransformation? = null,
    lineLimits: TextFieldLineLimits = TextFieldLineLimits.SingleLine,
    keyboardOptions: KeyboardOptions = KeyboardOptions.Default,
    appearance: LumenTextFieldAppearance = LumenTextFieldAppearance.Outlined,
    onKeyboardAction: KeyboardActionHandler? = null
) {
    val invalid = resolveLumenFieldError(error, errorMessage)
    val invalidLabel = errorMessage ?: stringResource(R.string.lumen_invalid_value)
    LumenTextFieldAppearanceScope(appearance) {
        LumenStackedTextField(
            state = state,
            modifier = modifier.semantics { if (invalid) error(invalidLabel) },
            label = label,
            enabled = enabled,
            readOnly = readOnly,
            invalid = invalid,
            message = lumenFieldSupportingText(description, errorMessage),
            messageIsError = errorMessage != null,
            placeholder = placeholder,
            minHeight = LumenButtonMetrics.resolve(size).minHeight,
            inputTransformation = inputTransformation,
            outputTransformation = outputTransformation,
            lineLimits = lineLimits,
            keyboardOptions = keyboardOptions,
            onKeyboardAction = onKeyboardAction
        )
    }
}

/** The shared field variant a text field appearance selects; [LumenTextFieldAppearance.Outlined] keeps the inherited look. */
internal fun lumenTextFieldVariant(appearance: LumenTextFieldAppearance): LumenFieldVariant? = when (appearance) {
    LumenTextFieldAppearance.Outlined -> null
    LumenTextFieldAppearance.Filled -> LumenFieldVariant.Filled
    LumenTextFieldAppearance.Minimal -> LumenFieldVariant.Underline
}

/** Overrides the enclosing [LumenFormAppearance] variant only for the Filled and Minimal appearances. */
@Composable
private fun LumenTextFieldAppearanceScope(appearance: LumenTextFieldAppearance, content: @Composable () -> Unit) {
    val variant = lumenTextFieldVariant(appearance)
    if (variant == null) {
        content()
    } else {
        LumenFormAppearance(fieldVariant = variant, content = content)
    }
}

internal fun resolveLumenFieldError(error: Boolean, errorMessage: String?): Boolean =
    error || errorMessage != null

enum class LumenBadgeTone {
    Accent,
    Danger,
    Neutral,
    Success,
    Warning
}

/** How a badge is filled: a tinted soft fill (the default), a solid tone fill, or a transparent outline. */
enum class LumenBadgeVariant {
    Outline,
    Soft,
    Solid
}

@Immutable
internal data class LumenBadgePalette(
    val background: Color,
    val border: Color,
    val foreground: Color
)

/**
 * Tone badges mix into the surface and line colors so they stay opaque. Text follows the web:
 * danger keeps its hue, success mixes toward ink for contrast, and warning uses ink. A named
 * theme's [statusText] replaces the danger and success text.
 *
 * [LumenBadgeVariant.Solid] fills with the tone (brand-solid for neutral, as web `.ui-badge--default`)
 * and picks a readable label. [LumenBadgeVariant.Outline] is transparent with a line border, as web
 * `.ui-badge--outline`; tone outlines mix the tone into the line and keep the tone text.
 */
internal fun lumenBadgePalette(
    colors: LumenColorPalette,
    tone: LumenBadgeTone,
    statusText: Color? = null,
    variant: LumenBadgeVariant = LumenBadgeVariant.Soft
): LumenBadgePalette {
    val toneColor = when (tone) {
        LumenBadgeTone.Neutral -> null
        LumenBadgeTone.Accent -> colors.accent
        LumenBadgeTone.Danger -> colors.danger
        LumenBadgeTone.Success -> colors.success
        LumenBadgeTone.Warning -> colors.warning
    }
    if (variant == LumenBadgeVariant.Solid) {
        return when (tone) {
            LumenBadgeTone.Neutral -> LumenBadgePalette(colors.brandSolid, colors.brandSolid, colors.onBrand)
            LumenBadgeTone.Danger -> LumenBadgePalette(colors.danger, colors.danger, colors.onDanger)
            else -> {
                val fill = toneColor ?: colors.brandSolid
                LumenBadgePalette(fill, fill, lumenReadableButtonForeground(fill, colors.onBrand))
            }
        }
    }
    val metricTone = when (tone) {
        LumenBadgeTone.Neutral -> return if (variant == LumenBadgeVariant.Outline) {
            LumenBadgePalette(Color.Transparent, colors.line, colors.inkSoft)
        } else {
            LumenBadgePalette(colors.surfaceMuted, colors.line, colors.inkSoft)
        }
        LumenBadgeTone.Accent -> LumenMetricTone.Accent
        LumenBadgeTone.Danger -> LumenMetricTone.Danger
        LumenBadgeTone.Success -> LumenMetricTone.Success
        LumenBadgeTone.Warning -> LumenMetricTone.Warning
    }
    val surface = lumenToneSurface(colors, metricTone)
    val foreground = when (tone) {
        LumenBadgeTone.Accent -> colors.accent
        LumenBadgeTone.Danger -> statusText ?: colors.danger
        LumenBadgeTone.Success -> statusText ?: lumenColorMix(colors.success, colors.ink, LumenBadgeSuccessTextMix)
        LumenBadgeTone.Warning, LumenBadgeTone.Neutral -> colors.ink
    }

    return if (variant == LumenBadgeVariant.Outline && toneColor != null) {
        LumenBadgePalette(Color.Transparent, lumenColorMix(toneColor, colors.line, LumenToneTextMix), foreground)
    } else {
        LumenBadgePalette(surface.background, surface.border, foreground)
    }
}

/** The share of success in success badge text, as on the web. */
internal const val LumenBadgeSuccessTextMix = 0.65f

@Composable
fun LumenBadge(
    text: String,
    modifier: Modifier = Modifier,
    tone: LumenBadgeTone = LumenBadgeTone.Neutral,
    variant: LumenBadgeVariant = LumenBadgeVariant.Soft
) {
    val theme = LocalLumenTheme.current
    val named = LocalLumenNamedTheme.current
    val palette = lumenBadgePalette(
        theme.colors,
        tone,
        statusText = if (theme.isDark) named?.darkStatusText else named?.lightStatusText,
        variant = variant
    )
    val shape = RoundedCornerShape(LumenRadius.Full)
    val brush = lumenBrandBrush(lumenBadgeBrandGradient(named, tone, variant))

    Surface(
        modifier = if (brush == null) modifier else modifier.background(brush, shape),
        color = if (brush == null) palette.background else Color.Transparent,
        contentColor = palette.foreground,
        shape = shape,
        border = BorderStroke(1.dp, lumenGradientBorder(palette.border, palette.background, gradient = brush != null))
    ) {
        Text(
            text = text,
            modifier = Modifier.padding(horizontal = LumenSpacing.Sm, vertical = LumenSpacing.Xs),
            style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.SemiBold),
            maxLines = 1,
            softWrap = false,
            overflow = TextOverflow.Ellipsis
        )
    }
}

/** The web separator's shortest vertical rule, 1.5rem. */
internal val LumenDividerVerticalMinHeight: Dp = 24.dp

/** A divider's thickness: the named theme's structural border width, else a 1 dp hairline. */
internal fun lumenDividerThickness(theme: LumenNamedTheme?): Dp = lumenStructuralBorderWidth(theme, 1.dp)

/**
 * A line-colored rule, as the web separator, in the named theme's border width. A horizontal
 * divider spans the available width. A vertical divider spans the available height, at least 24 dp,
 * so give it a bounded row, for example one sized with `Modifier.height(IntrinsicSize.Min)`.
 * Inside a [LumenToolbar], a divider is a 20 dp group separator across the toolbar's direction.
 * Dividers are decorative and hidden from accessibility services.
 */
@Composable
fun LumenDivider(
    modifier: Modifier = Modifier,
    orientation: Orientation = Orientation.Horizontal
) {
    // Inside a toolbar a divider separates groups across the toolbar's direction.
    val toolbar = LocalLumenToolbar.current
    if (toolbar != null) {
        LumenToolbarSeparator(toolbar, modifier)
        return
    }
    val colors = LocalLumenTheme.current.colors
    val thickness = lumenDividerThickness(LocalLumenNamedTheme.current)
    val size = when (orientation) {
        Orientation.Horizontal -> Modifier.fillMaxWidth().height(thickness)
        Orientation.Vertical -> Modifier
            .heightIn(min = LumenDividerVerticalMinHeight)
            .fillMaxHeight()
            .width(thickness)
    }

    // A spacer has no semantics, so assistive technology skips the rule.
    Spacer(modifier = modifier.then(size).background(colors.line))
}

/**
 * A compact indeterminate loading ring: a brand arc on a line track, 20 dp unless [modifier] sizes
 * it. A [tint] colors the arc for nested use, such as inside a filled control, and drops the track.
 */
@Composable
fun LumenSpinner(
    modifier: Modifier = Modifier,
    label: String = "Loading",
    tint: Color? = null
) {
    val colors = LocalLumenTheme.current.colors

    CircularProgressIndicator(
        modifier = modifier
            .size(LumenSpinnerSize)
            .semantics { contentDescription = label },
        color = lumenSpinnerColor(colors, tint),
        strokeWidth = LumenSpinnerStrokeWidth,
        trackColor = lumenSpinnerTrackColor(colors, tint)
    )
}

/** The default spinner diameter; Material's 40 dp ring is too heavy beside 14 sp text. */
internal val LumenSpinnerSize: Dp = 20.dp

/** The spinner stroke, in proportion to the web's 2 px ring at 16 px. */
internal val LumenSpinnerStrokeWidth: Dp = 2.5.dp

internal fun lumenSpinnerColor(colors: LumenColorPalette, tint: Color?): Color = tint ?: colors.brand

/** The ring behind the arc: the line color by default, none when the arc takes a nested tint. */
internal fun lumenSpinnerTrackColor(colors: LumenColorPalette, tint: Color?): Color =
    if (tint == null) colors.line else Color.Transparent
