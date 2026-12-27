// cspell:words tnum
package com.santi020k.lumen

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.layout.layout
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.em
import androidx.compose.ui.unit.sp

enum class LumenBannerVariant {
    Accent,
    Default,
    Destructive,
    Success,
    Warning
}

enum class LumenMetricTone {
    Accent,
    Brand,
    Danger,
    Neutral,
    Success,
    Warning
}

enum class LumenErrorStateAnnouncement {
    Assertive,
    Off,
    Polite
}

enum class LumenErrorStateKind {
    Error,
    Offline
}

enum class LumenErrorStateLayout {
    Compact,
    Default,
    Page
}

enum class LumenEmptyStateLayout {
    Compact,
    Default,
    Page
}

enum class LumenStatDensity {
    Compact,
    Default
}

internal fun lumenErrorStateLiveRegion(
    announcement: LumenErrorStateAnnouncement
): LiveRegionMode? = when (announcement) {
    LumenErrorStateAnnouncement.Assertive -> LiveRegionMode.Assertive
    LumenErrorStateAnnouncement.Off -> null
    LumenErrorStateAnnouncement.Polite -> LiveRegionMode.Polite
}

@Immutable
data class LumenBannerPalette(
    val accent: Color,
    val background: Color,
    val border: Color
)

fun lumenMetricColor(colors: LumenColorPalette, tone: LumenMetricTone): Color = when (tone) {
    LumenMetricTone.Accent -> colors.accent
    LumenMetricTone.Brand -> colors.brand
    LumenMetricTone.Danger -> colors.danger
    LumenMetricTone.Neutral -> colors.inkMuted
    LumenMetricTone.Success -> colors.success
    LumenMetricTone.Warning -> colors.warning
}

internal fun lumenStatusBarIconName(tone: LumenMetricTone): LumenIconResource = when (tone) {
    LumenMetricTone.Accent, LumenMetricTone.Brand -> LumenChromeIcons.Info
    LumenMetricTone.Danger -> LumenChromeIcons.OctagonX
    LumenMetricTone.Neutral -> LumenChromeIcons.Circle
    LumenMetricTone.Success -> LumenChromeIcons.CircleCheck
    LumenMetricTone.Warning -> LumenChromeIcons.TriangleExclamationPoint
}

internal fun LumenBannerVariant.metricTone(): LumenMetricTone = when (this) {
    LumenBannerVariant.Accent -> LumenMetricTone.Accent
    LumenBannerVariant.Default -> LumenMetricTone.Brand
    LumenBannerVariant.Destructive -> LumenMetricTone.Danger
    LumenBannerVariant.Success -> LumenMetricTone.Success
    LumenBannerVariant.Warning -> LumenMetricTone.Warning
}

/**
 * The banner and toast palette. [LumenBannerPalette.accent] colors the leading icon; tones mix into
 * the surface and line colors so the fill stays opaque over page content.
 */
fun lumenBannerPalette(
    colors: LumenColorPalette,
    variant: LumenBannerVariant
): LumenBannerPalette {
    val tone = variant.metricTone()
    val accent = lumenMetricColor(colors, tone)
    if (variant == LumenBannerVariant.Default) return LumenBannerPalette(accent, colors.surface, colors.line)
    val surface = lumenToneSurface(colors, tone)

    return LumenBannerPalette(accent = accent, background = surface.background, border = surface.border)
}

/** A compact x control that dismisses a banner or toast; [label] is its accessible name. */
@Composable
internal fun LumenDismissButton(label: String, onDismiss: () -> Unit) {
    LumenIconButton(
        name = LumenChromeIcons.X,
        contentDescription = label,
        onClick = onDismiss,
        intent = LumenButtonIntent.Quiet,
        size = LumenControlSize.Sm
    )
}

/** The share of muted ink in the empty state's dashed border, as on the web. */
internal const val LumenEmptyStateBorderMix: Float = 0.35f

/** The share of the muted surface in the empty state's fill, as on the web. */
internal const val LumenEmptyStateFillMix: Float = 0.55f

/** The empty state's dashed border: muted ink mixed toward the line color. */
internal fun lumenEmptyStateBorder(colors: LumenColorPalette): Color =
    lumenColorMix(colors.inkMuted, colors.line, LumenEmptyStateBorderMix)

/** The empty state's quiet fill: the muted surface mixed toward the surface so it stays opaque. */
internal fun lumenEmptyStateFill(colors: LumenColorPalette): Color =
    lumenColorMix(colors.surfaceMuted, colors.surface, LumenEmptyStateFillMix)

/** An error state's graphic carries the tone: danger for errors and muted ink while offline. */
internal fun lumenErrorStateGraphicColor(colors: LumenColorPalette, kind: LumenErrorStateKind): Color =
    when (kind) {
        LumenErrorStateKind.Error -> colors.danger
        LumenErrorStateKind.Offline -> colors.inkMuted
    }

/** Gives a caller graphic [color] so default-tinted Lumen icons and text inside it take that color. */
@Composable
internal fun LumenTintedSlot(color: Color, content: @Composable () -> Unit) {
    CompositionLocalProvider(
        LocalContentColor provides color,
        LocalLumenControlInheritsContentColor provides true,
        content = content
    )
}

/** A dashed hairline inside a rounded rectangle of [radius], as the web draws the empty state edge. */
private fun Modifier.lumenDashedBorder(color: Color, radius: Dp, width: Dp): Modifier = drawBehind {
    val stroke = width.toPx()
    val inset = stroke / 2f
    drawRoundRect(
        color = color,
        topLeft = Offset(inset, inset),
        size = Size(size.width - stroke, size.height - stroke),
        cornerRadius = CornerRadius((radius.toPx() - inset).coerceAtLeast(0f)),
        style = Stroke(
            width = stroke,
            pathEffect = PathEffect.dashPathEffect(floatArrayOf(4.dp.toPx(), 3.dp.toPx()))
        )
    )
}

@Composable
fun LumenEmptyState(
    title: String,
    modifier: Modifier = Modifier,
    description: String? = null,
    layout: LumenEmptyStateLayout = LumenEmptyStateLayout.Default,
    graphic: (@Composable () -> Unit)? = null,
    actions: (@Composable () -> Unit)? = null
) {
    val theme = LocalLumenTheme.current
    val colors = theme.colors
    val compact = layout == LumenEmptyStateLayout.Compact
    val radius = (if (compact) LumenSurfaceRadius.Md else LumenSurfaceRadius.Lg).scoped(theme.appearance.radiusScale)

    Column(
        modifier = modifier
            .fillMaxWidth()
            .widthIn(max = if (layout == LumenEmptyStateLayout.Page) 520.dp else 440.dp)
            .background(lumenEmptyStateFill(colors), RoundedCornerShape(radius))
            .lumenDashedBorder(lumenEmptyStateBorder(colors), radius, 1.dp)
            .padding(if (compact) LumenSpacing.Md else LumenSpacing.Size2xl),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(if (compact) 6.dp else LumenSpacing.Md)
    ) {
        if (graphic != null) LumenTintedSlot(colors.inkMuted, graphic)

        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(if (compact) LumenSpacing.Xs else 6.dp)
        ) {
            Text(
                text = title,
                color = colors.ink,
                style = lumenTextStyle(15.sp, LumenTypography.SemiboldWeight, 21.sp),
                textAlign = TextAlign.Center
            )

            if (description != null) {
                Text(
                    text = description,
                    color = colors.inkMuted,
                    style = lumenTextStyle(14.sp, lineHeight = 21.sp),
                    textAlign = TextAlign.Center
                )
            }
        }

        actions?.invoke()
    }
}

@Composable
fun LumenErrorState(
    title: String,
    modifier: Modifier = Modifier,
    description: String? = null,
    kind: LumenErrorStateKind = LumenErrorStateKind.Error,
    layout: LumenErrorStateLayout = LumenErrorStateLayout.Default,
    announcement: LumenErrorStateAnnouncement = LumenErrorStateAnnouncement.Polite,
    reference: String? = null,
    referenceLabel: String = "Reference",
    graphic: (@Composable () -> Unit)? = null,
    actions: (@Composable () -> Unit)? = null
) {
    val theme = LocalLumenTheme.current
    val colors = theme.colors
    val named = LocalLumenNamedTheme.current
    val compact = layout == LumenErrorStateLayout.Compact
    val page = layout == LumenErrorStateLayout.Page
    val shape = RoundedCornerShape(
        (if (compact) LumenSurfaceRadius.Md else LumenSurfaceRadius.Lg).scoped(theme.appearance.radiusScale)
    )
    val liveRegionMode = lumenErrorStateLiveRegion(announcement)
    // A neutral panel keeps recovery calm; the page layout drops the frame like the web.
    val frame = if (page) {
        Modifier
    } else {
        Modifier
            .background(colors.surface, shape)
            .border(
                lumenStructuralBorderWidth(named, theme.appearance.borderWidth.dp),
                lumenCardPalette(colors, LumenCardVariant.Default, named?.elevation, named?.flatCards == true).border,
                shape
            )
    }
    val stateModifier = modifier
        .fillMaxWidth()
        .widthIn(max = 520.dp)
        .then(if (page) Modifier.fillMaxHeight() else Modifier)
        .then(
            if (liveRegionMode == null) Modifier else Modifier.semantics {
                liveRegion = liveRegionMode
            }
        )
        .then(frame)
        .padding(if (compact) 20.dp else LumenSpacing.Size2xl)

    Column(
        modifier = stateModifier,
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(
            if (compact) LumenSpacing.Md else 20.dp,
            Alignment.CenterVertically
        )
    ) {
        if (graphic != null) {
            LumenTintedSlot(lumenErrorStateGraphicColor(colors, kind), graphic)
        } else {
            LumenIllustration(
                variant = if (kind == LumenErrorStateKind.Error) {
                    LumenIllustrationVariant.Error
                } else {
                    LumenIllustrationVariant.Offline
                },
                size = if (compact) LumenIllustrationSize.Sm else LumenIllustrationSize.Md
            )
        }

        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)
        ) {
            Text(
                text = title,
                modifier = Modifier.semantics { heading() },
                color = colors.ink,
                style = lumenTextStyle(16.sp, LumenTypography.SemiboldWeight, 20.sp)
                    .copy(letterSpacing = (-0.01).em),
                textAlign = TextAlign.Center
            )

            if (description != null) {
                Text(
                    text = description,
                    color = colors.inkSoft,
                    style = lumenTextStyle(14.sp, lineHeight = 21.sp),
                    textAlign = TextAlign.Center
                )
            }

            if (reference != null) {
                Text(
                    text = "$referenceLabel: $reference",
                    color = colors.inkMuted,
                    style = lumenTextStyle(12.sp, lineHeight = 18.sp),
                    textAlign = TextAlign.Center
                )
            }
        }

        actions?.invoke()
    }
}

/** The list row's vertical inset, as the web item's 0.65rem. */
internal val LumenListRowVerticalPadding: Dp = 10.dp

/**
 * A compact transparent row, as the web item: content and slots center on one line. A [selected]
 * row fills brand soft and announces itself as selected, as the web's selected list and tree rows.
 * An [onClick] makes the whole row one button with a muted pressed fill and a brand focus ring;
 * without it the row stays passive and its children keep their own semantics.
 */
@Composable
fun LumenListRow(
    modifier: Modifier = Modifier,
    leading: (@Composable () -> Unit)? = null,
    trailing: (@Composable () -> Unit)? = null,
    selected: Boolean = false,
    onClick: (() -> Unit)? = null,
    content: @Composable () -> Unit
) {
    val colors = LocalLumenTheme.current.colors
    val shape = lumenScopedShape(LumenSurfaceRadius.Md)
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val focused by interaction.collectIsFocusedAsState()
    val action = if (onClick == null) {
        Modifier
    } else {
        Modifier.clickable(interactionSource = interaction, indication = null, role = Role.Button, onClick = onClick)
    }

    Row(
        modifier = modifier
            .fillMaxWidth()
            .heightIn(min = LumenMinTouchTarget)
            .then(action)
            // Only a selected row announces selection, so passive rows don't read "not selected".
            .semantics { if (selected) this.selected = true }
            .background(lumenQuietFill(colors, selected, pressed && onClick != null), shape)
            .lumenFocusRing(focused && onClick != null, colors.brand, shape)
            .padding(horizontal = LumenSpacing.Md, vertical = LumenListRowVerticalPadding),
        horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Md),
        verticalAlignment = Alignment.CenterVertically
    ) {
        leading?.invoke()

        Box(modifier = Modifier.weight(1f)) {
            content()
        }

        trailing?.invoke()
    }
}

@Composable
fun LumenBanner(
    title: String,
    modifier: Modifier = Modifier,
    description: String? = null,
    variant: LumenBannerVariant = LumenBannerVariant.Default,
    dismissLabel: String = "Dismiss",
    onDismiss: (() -> Unit)? = null,
    graphic: (@Composable () -> Unit)? = null,
    actions: (@Composable () -> Unit)? = null
) {
    val theme = LocalLumenTheme.current
    val colors = theme.colors
    val palette = lumenBannerPalette(colors, variant)
    val shape = RoundedCornerShape(LumenSurfaceRadius.Md.scoped(theme.appearance.radiusScale))
    val borderWidth = lumenStructuralBorderWidth(LocalLumenNamedTheme.current, theme.appearance.borderWidth.dp)
    // An even hairline edge and a leading tone icon replace the former accent bar.
    val toneIcon: @Composable () -> Unit = {
        LumenIcon(
            name = lumenStatusBarIconName(variant.metricTone()),
            tint = palette.accent,
            modifier = Modifier.padding(top = 2.dp)
        )
    }
    val leading: @Composable () -> Unit = graphic ?: toneIcon

    Surface(
        modifier = modifier,
        color = palette.background,
        contentColor = colors.ink,
        shape = shape,
        border = BorderStroke(borderWidth, palette.border)
    ) {
        BoxWithConstraints(
            modifier = Modifier
                .padding(horizontal = LumenSpacing.Lg, vertical = LumenSpacing.Md)
        ) {
            val message: @Composable () -> Unit = {
                Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)) {
                    Text(
                        text = title,
                        modifier = Modifier.semantics { heading() },
                        color = colors.ink,
                        style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.SemiBold)
                    )

                    if (description != null) {
                        Text(
                            text = description,
                            color = colors.inkSoft,
                            style = MaterialTheme.typography.bodySmall
                        )
                    }
                }
            }

            if (maxWidth < 520.dp * LocalDensity.current.fontScale.coerceAtLeast(1f) || lumenUsesLargeText()) {
                Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
                    Row(horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
                        leading()
                        Box(modifier = Modifier.weight(1f)) { message() }
                        if (onDismiss != null) LumenDismissButton(dismissLabel, onDismiss)
                    }
                    actions?.invoke()
                }
            } else {
                Row(
                    horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Md),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    leading()
                    Box(modifier = Modifier.weight(1f)) { message() }
                    actions?.invoke()
                    if (onDismiss != null) LumenDismissButton(dismissLabel, onDismiss)
                }
            }
        }
    }
}

/** The share of a tone in a stat's icon tile, mixed over the surface so the tile stays opaque. */
internal const val LumenStatIconFillMix: Float = 0.12f

/** The web stat icon tile and its negative block margin, which keeps it from heightening the label row. */
internal val LumenStatIconSize: Dp = 32.dp
private val LumenStatIconOverhang: Dp = 4.dp

/**
 * A stat value's color: ink when neutral, brand for the brand tone, and status hues mixed with ink
 * so the value keeps contrast on the surface.
 */
internal fun lumenStatValueColor(colors: LumenColorPalette, tone: LumenMetricTone): Color = when (tone) {
    LumenMetricTone.Brand -> colors.brand
    LumenMetricTone.Neutral -> colors.ink
    LumenMetricTone.Accent, LumenMetricTone.Danger, LumenMetricTone.Success, LumenMetricTone.Warning ->
        lumenColorMix(lumenMetricColor(colors, tone), colors.ink, LumenToneTextMix)
}

/** A stat icon's color: brand on neutral stats, whose value stays ink, else the value color. */
internal fun lumenStatIconColor(colors: LumenColorPalette, tone: LumenMetricTone): Color =
    if (tone == LumenMetricTone.Neutral) colors.brand else lumenStatValueColor(colors, tone)

/**
 * A stat icon tile's fill: brand soft for brand and neutral stats, like the web's default stat, else the
 * tone over the surface.
 */
internal fun lumenStatIconFill(colors: LumenColorPalette, tone: LumenMetricTone): Color = when (tone) {
    LumenMetricTone.Brand, LumenMetricTone.Neutral -> colors.brandSoft
    LumenMetricTone.Accent, LumenMetricTone.Danger, LumenMetricTone.Success, LumenMetricTone.Warning ->
        lumenColorMix(lumenMetricColor(colors, tone), colors.surface, LumenStatIconFillMix)
}

/**
 * A metric on a neutral framed surface: the label leads, the value follows in the tone color, and
 * an optional [graphic] sits in a tinted tile that closes the label row. A [trend] adds a localized
 * trend pill after the value.
 */
@Composable
fun LumenStat(
    label: String,
    value: String,
    modifier: Modifier = Modifier,
    detail: String? = null,
    density: LumenStatDensity = LumenStatDensity.Default,
    tone: LumenMetricTone = LumenMetricTone.Neutral,
    trend: LumenStatTrend? = null,
    graphic: (@Composable () -> Unit)? = null
) {
    val theme = LocalLumenTheme.current
    val colors = theme.colors
    val named = LocalLumenNamedTheme.current
    val compact = density == LumenStatDensity.Compact
    val shape = RoundedCornerShape(LumenSurfaceRadius.Lg.scoped(theme.appearance.radiusScale))
    val borderWidth = lumenStructuralBorderWidth(named, theme.appearance.borderWidth.dp)
    val border = lumenCardPalette(colors, LumenCardVariant.Default, named?.elevation, named?.flatCards == true).border
    val valueColor = lumenStatValueColor(colors, tone)
    val valueSize = if (compact) 22.sp else 28.sp
    val accessibleText = listOfNotNull(label, value, trend?.label, detail).joinToString(", ")
    val labelStyle = lumenTextStyle(13.sp, LumenTypography.MediumWeight, 20.sp)

    Column(
        modifier = modifier
            // One summary replaces the visible label, value, trend and detail, so TalkBack reads each once.
            .clearAndSetSemantics { contentDescription = accessibleText }
            // With a tile, rows share the widest part's width so the tile closes the label row.
            .then(if (graphic != null) Modifier.width(IntrinsicSize.Max) else Modifier)
            .background(colors.surface, shape)
            .border(borderWidth, border, shape)
            .padding(if (compact) LumenSpacing.Md else 20.dp),
        verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)
    ) {
        if (graphic == null) {
            Text(text = label, color = colors.inkMuted, style = labelStyle)
        } else {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(text = label, color = colors.inkMuted, style = labelStyle, modifier = Modifier.weight(1f))
                Box(
                    modifier = Modifier
                        .layout { measurable, constraints ->
                            val placeable = measurable.measure(constraints)
                            val overhang = LumenStatIconOverhang.roundToPx()
                            layout(placeable.width, (placeable.height - overhang * 2).coerceAtLeast(0)) {
                                placeable.place(0, -overhang)
                            }
                        }
                        .size(LumenStatIconSize)
                        .background(lumenStatIconFill(colors, tone), lumenScopedShape(LumenSurfaceRadius.Sm)),
                    contentAlignment = Alignment.Center
                ) {
                    LumenTintedSlot(lumenStatIconColor(colors, tone), graphic)
                }
            }
        }

        Text(
            text = value,
            modifier = if (detail != null) Modifier.padding(bottom = LumenSpacing.Xs) else Modifier,
            color = valueColor,
            style = lumenTextStyle(
                valueSize,
                named?.typography?.headingWeight ?: LumenTypography.SemiboldWeight,
                valueSize * 1.2f
            ).copy(
                fontFeatureSettings = "tnum",
                letterSpacing = (named?.typography?.headingTracking ?: -0.02f).em
            )
        )

        trend?.let { LumenStatTrendPill(it) }

        if (detail != null) {
            Text(text = detail, color = colors.inkMuted, style = lumenTextStyle(13.sp, lineHeight = 20.sp))
        }
    }
}

/** A count pill's fill, hairline, and text colors. */
@Immutable
internal data class LumenCountPillStyle(
    val fill: Color,
    val border: Color,
    val text: Color
)

/** Count pills are soft ink on surface muted inside a line hairline, as the web section count. */
internal fun lumenCountPillStyle(colors: LumenColorPalette): LumenCountPillStyle =
    LumenCountPillStyle(fill = colors.surfaceMuted, border = colors.line, text = colors.inkSoft)

/** The shortest a count pill gets, as the web's 1.375 rem. */
internal val LumenCountPillMinHeight: Dp = 22.dp

/** The weight of count pill text, as the web's 700. */
internal const val LumenCountPillWeight: Int = LumenTypography.BoldWeight

/** The padding inside a count pill: 8 dp at the sides, as the web's 0 0.5rem within the minimum height. */
internal val LumenCountPillPadding: PaddingValues = PaddingValues(horizontal = LumenSpacing.Sm)

/** A fully rounded count next to a heading: 12 sp bold tabular soft ink on surface muted, 22 dp tall. */
@Composable
internal fun LumenCountPill(text: String, modifier: Modifier = Modifier) {
    val style = lumenCountPillStyle(LocalLumenTheme.current.colors)
    Box(
        modifier
            .heightIn(min = LumenCountPillMinHeight)
            .background(style.fill, CircleShape)
            .border(1.dp, style.border, CircleShape)
            .padding(LumenCountPillPadding),
        contentAlignment = Alignment.Center
    ) {
        Text(
            text = text,
            color = style.text,
            maxLines = 1,
            // The web sets line-height 1; the 22 dp minimum height carries the vertical rhythm.
            style = lumenTextStyle(LumenTypography.XsSize, LumenCountPillWeight, LumenTypography.XsSize)
                .copy(fontFeatureSettings = "tnum")
        )
    }
}

/** The tracking of a section title, as the web heading scale. */
internal const val LumenSectionTitleTracking: Float = -0.01f

/**
 * A section heading: an 18 sp bold ink title with an optional count pill, a 14 sp muted-ink
 * subtitle, and trailing [actions], which should be quiet buttons.
 */
@Composable
fun LumenSectionHeader(
    title: String,
    modifier: Modifier = Modifier,
    subtitle: String? = null,
    count: String? = null,
    actions: (@Composable () -> Unit)? = null
) = SectionHeaderContent(title, modifier, subtitle, count, null, false, actions)

/** Adds a labelled help action with an inline explanation or a dismissible popover. */
@Composable
fun LumenSectionHeader(
    title: String,
    help: LumenHelpTopic,
    modifier: Modifier = Modifier,
    subtitle: String? = null,
    count: String? = null,
    inlineHelp: Boolean = false,
    actions: (@Composable () -> Unit)? = null
) = SectionHeaderContent(title, modifier, subtitle, count, help, inlineHelp, actions)

@Composable
private fun SectionHeaderContent(
    title: String, modifier: Modifier, subtitle: String?, count: String?,
    help: LumenHelpTopic?, inlineHelp: Boolean, actions: (@Composable () -> Unit)?
) {
    val colors = LocalLumenTheme.current.colors

    Row(
        modifier = modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Md),
        verticalAlignment = Alignment.Top
    ) {
        Column(
            modifier = Modifier.weight(1f),
            verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)
        ) {
            Row(
                horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = title,
                    modifier = Modifier.weight(1f, fill = false).semantics { heading() },
                    color = colors.ink,
                    style = lumenTextStyle(LumenTypography.LgSize, LumenTypography.BoldWeight, 22.5.sp)
                        .copy(fontFamily = MaterialTheme.typography.titleLarge.fontFamily,
                            letterSpacing = LumenSectionTitleTracking.em)
                )
                if (count != null) LumenCountPill(count)
            }

            if (subtitle != null) {
                Text(
                    text = subtitle,
                    color = colors.inkMuted,
                    style = lumenTextStyle(LumenTypography.SmSize, lineHeight = 21.sp)
                )
            }
            if (help != null) SectionHelp(help, inlineHelp)
        }

        actions?.invoke()
    }
}

@Composable
private fun SectionHelp(topic: LumenHelpTopic, inline: Boolean) {
    var expanded by remember(topic, inline) { mutableStateOf(false) }
    val trigger: @Composable (Modifier) -> Unit = { modifier ->
        LumenButton(onClick = { expanded = !expanded }, modifier = modifier,
            intent = LumenButtonIntent.Quiet, size = LumenControlSize.Sm) {
            LumenText(topic.label)
        }
    }
    if (inline) {
        Column {
            trigger(Modifier.semantics {
                stateDescription = if (expanded) topic.expandedLabel else topic.collapsedLabel
            })
            LumenExpandableBody(expanded, label = "section help") {
                LumenText(topic.message, Modifier.padding(top = LumenSpacing.Xs), tone = LumenTextTone.Soft)
            }
        }
    } else {
        LumenPopover(expanded, onDismissRequest = { expanded = false }, anchor = trigger, label = topic.label,
            expandedLabel = topic.expandedLabel, collapsedLabel = topic.collapsedLabel) {
            LumenText(topic.message, tone = LumenTextTone.Soft)
        }
    }
}

@Composable
fun LumenStatusBar(
    message: String,
    modifier: Modifier = Modifier,
    tone: LumenMetricTone = LumenMetricTone.Neutral,
    iconName: LumenIconResource? = null,
    trailing: (@Composable () -> Unit)? = null
) {
    val colors = LocalLumenTheme.current.colors

    Row(
        modifier = modifier
            .fillMaxWidth()
            .heightIn(min = 36.dp)
            .background(colors.surfaceMuted)
            .padding(horizontal = LumenSpacing.Lg),
        horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm),
        verticalAlignment = Alignment.CenterVertically
    ) {
        LumenIcon(
            name = iconName ?: lumenStatusBarIconName(tone),
            size = LumenIconSize.Sm,
            tint = lumenMetricColor(colors, tone)
        )
        Text(
            text = message,
            modifier = Modifier.weight(1f),
            color = colors.inkSoft,
            style = MaterialTheme.typography.bodySmall
        )
        trailing?.invoke()
    }
}
