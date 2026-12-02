package com.santi020k.lumen

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp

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

internal fun lumenStatusBarIconName(tone: LumenMetricTone): LumenIconName = when (tone) {
    LumenMetricTone.Accent, LumenMetricTone.Brand -> LumenIconName.Info
    LumenMetricTone.Danger -> LumenIconName.OctagonX
    LumenMetricTone.Neutral -> LumenIconName.Circle
    LumenMetricTone.Success -> LumenIconName.CircleCheck
    LumenMetricTone.Warning -> LumenIconName.TriangleExclamationPoint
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
        name = LumenIconName.X,
        contentDescription = label,
        onClick = onDismiss,
        intent = LumenButtonIntent.Quiet,
        size = LumenControlSize.Sm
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
    val colors = LocalLumenTheme.current.colors

    Column(
        modifier = modifier
            .fillMaxWidth()
            .widthIn(max = if (layout == LumenEmptyStateLayout.Page) 520.dp else 440.dp)
            .padding(if (layout == LumenEmptyStateLayout.Compact) LumenSpacing.Lg else LumenSpacing.Xl),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(
            if (layout == LumenEmptyStateLayout.Compact) LumenSpacing.Md else LumenSpacing.Lg
        )
    ) {
        if (graphic != null) {
            Box(
                modifier = Modifier
                    .size(56.dp)
                    .clip(CircleShape)
                    .background(colors.surfaceMuted),
                contentAlignment = Alignment.Center
            ) {
                graphic()
            }
        }

        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)
        ) {
            Text(
                text = title,
                color = colors.ink,
                style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.SemiBold),
                textAlign = TextAlign.Center
            )

            if (description != null) {
                Text(
                    text = description,
                    color = colors.inkMuted,
                    style = MaterialTheme.typography.bodyMedium,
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
    val colors = LocalLumenTheme.current.colors
    val compact = layout == LumenErrorStateLayout.Compact
    val liveRegionMode = lumenErrorStateLiveRegion(announcement)
    val stateModifier = modifier
        .fillMaxWidth()
        .widthIn(max = 520.dp)
        .then(if (layout == LumenErrorStateLayout.Page) Modifier.fillMaxHeight() else Modifier)
        .then(
            if (liveRegionMode == null) Modifier else Modifier.semantics {
                liveRegion = liveRegionMode
            }
        )
        .padding(if (compact) LumenSpacing.Lg else LumenSpacing.Xl)

    Column(
        modifier = stateModifier,
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(
            if (compact) LumenSpacing.Md else LumenSpacing.Lg,
            Alignment.CenterVertically
        )
    ) {
        if (graphic != null) {
            graphic()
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
                style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.SemiBold),
                textAlign = TextAlign.Center
            )

            if (description != null) {
                Text(
                    text = description,
                    color = colors.inkMuted,
                    style = MaterialTheme.typography.bodyMedium,
                    textAlign = TextAlign.Center
                )
            }

            if (reference != null) {
                Text(
                    text = "$referenceLabel: $reference",
                    color = colors.inkSoft,
                    style = MaterialTheme.typography.labelSmall,
                    textAlign = TextAlign.Center
                )
            }
        }

        actions?.invoke()
    }
}

@Composable
fun LumenListRow(
    modifier: Modifier = Modifier,
    leading: (@Composable () -> Unit)? = null,
    trailing: (@Composable () -> Unit)? = null,
    content: @Composable () -> Unit
) {
    Row(
        modifier = modifier
            .fillMaxWidth()
            .heightIn(min = 56.dp)
            .padding(horizontal = LumenSpacing.Lg, vertical = LumenSpacing.Md),
        horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Md),
        verticalAlignment = Alignment.Top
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

            if (maxWidth < 520.dp) {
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

@Composable
fun LumenStat(
    label: String,
    value: String,
    modifier: Modifier = Modifier,
    detail: String? = null,
    density: LumenStatDensity = LumenStatDensity.Default,
    tone: LumenMetricTone = LumenMetricTone.Brand,
    graphic: (@Composable () -> Unit)? = null
) {
    val theme = LocalLumenTheme.current
    val colors = theme.colors
    val surface = lumenToneSurface(colors, tone)
    val shape = RoundedCornerShape(LumenSurfaceRadius.Lg.scoped(theme.appearance.radiusScale))
    val borderWidth = lumenStructuralBorderWidth(LocalLumenNamedTheme.current, theme.appearance.borderWidth.dp)
    val accessibleText = listOfNotNull(label, value, detail).joinToString(", ")

    Column(
        modifier = modifier
            .semantics(mergeDescendants = true) { contentDescription = accessibleText }
            .background(surface.background, shape)
            .border(borderWidth, surface.border, shape)
            .padding(if (density == LumenStatDensity.Compact) LumenSpacing.Md else LumenSpacing.Lg),
        verticalArrangement = Arrangement.spacedBy(
            if (density == LumenStatDensity.Compact) LumenSpacing.Xs else LumenSpacing.Sm
        )
    ) {
        graphic?.invoke()

        Text(
            text = value,
            color = colors.ink,
            style = (if (density == LumenStatDensity.Compact) {
                MaterialTheme.typography.titleMedium
            } else {
                MaterialTheme.typography.headlineSmall
            }).copy(fontWeight = FontWeight.Bold)
        )
        Text(
            text = label,
            color = colors.inkSoft,
            style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.SemiBold)
        )

        if (detail != null) {
            Text(text = detail, color = colors.inkMuted, style = MaterialTheme.typography.bodySmall)
        }
    }
}

@Composable
fun LumenSectionHeader(
    title: String,
    modifier: Modifier = Modifier,
    subtitle: String? = null,
    count: String? = null,
    actions: (@Composable () -> Unit)? = null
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
                    modifier = Modifier.semantics { heading() },
                    color = colors.ink,
                    style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.SemiBold)
                )
                if (count != null) LumenBadge(count)
            }

            if (subtitle != null) {
                Text(text = subtitle, color = colors.inkMuted, style = MaterialTheme.typography.bodySmall)
            }
        }

        actions?.invoke()
    }
}

@Composable
fun LumenStatusBar(
    message: String,
    modifier: Modifier = Modifier,
    tone: LumenMetricTone = LumenMetricTone.Neutral,
    iconName: LumenIconName? = null,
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
