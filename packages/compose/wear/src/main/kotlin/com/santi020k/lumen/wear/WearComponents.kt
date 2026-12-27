// cspell:words tnum
// OpenType tag for tabular numerals in changing metric values.
// LumenWearTheme installs Lumen typography and shapes into androidx.compose.material3.MaterialTheme
// (see the wear README); Wear Material stays application-owned, so these reads are intentional.
@file:Suppress("WearMaterialTheme")

package com.santi020k.lumen

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ProvideTextStyle
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.luminance
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.disabled
import androidx.compose.ui.semantics.progressBarRangeInfo
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

enum class LumenWearTone {
    Accent,
    Brand,
    Danger,
    Neutral,
    Success,
    Warning
}

internal data class LumenWearProgressValue(
    val maximum: Float,
    val value: Float
) {
    val fraction: Float
        get() = value / maximum

    companion object {
        fun resolve(value: Float, maximum: Float): LumenWearProgressValue {
            val safeMaximum = if (maximum.isFinite() && maximum > 0f) maximum else 1f
            val safeValue = if (value.isFinite()) value.coerceIn(0f, safeMaximum) else 0f
            return LumenWearProgressValue(maximum = safeMaximum, value = safeValue)
        }
    }
}

internal data class LumenWearActionMetrics(
    val dimension: Dp,
    val ringWidth: Dp
) {
    companion object {
        fun resolve(dimension: Dp, ringWidth: Dp): LumenWearActionMetrics {
            val safeDimension = if (dimension.value.isFinite()) {
                dimension.value.coerceIn(48f, 180f).dp
            } else {
                120.dp
            }
            val safeRingWidth = if (ringWidth.value.isFinite()) {
                ringWidth.value.coerceIn(2f, 12f).dp
            } else {
                4.dp
            }
            return LumenWearActionMetrics(safeDimension, safeRingWidth)
        }
    }
}

internal fun lumenWearColor(palette: LumenColorPalette, tone: LumenWearTone): Color = when (tone) {
    LumenWearTone.Accent -> palette.accent
    LumenWearTone.Brand -> palette.brandSolid
    LumenWearTone.Danger -> palette.danger
    LumenWearTone.Neutral -> palette.inkMuted
    LumenWearTone.Success -> palette.success
    LumenWearTone.Warning -> palette.warning
}

/** Retain a tone's intended foreground when readable; custom palettes get a safe fallback. */
internal fun lumenWearReadableForeground(background: Color, preferred: Color): Color {
    val fill = background.luminance()
    val ink = preferred.luminance()
    val contrast = (maxOf(fill, ink) + 0.05f) / (minOf(fill, ink) + 0.05f)
    if (contrast >= 4.5f) return preferred
    return if ((fill + 0.05f) / 0.05f >= 1.05f / (fill + 0.05f)) Color.Black else Color.White
}

internal fun lumenWearActionForeground(palette: LumenColorPalette, tone: LumenWearTone): Color =
    lumenWearReadableForeground(
        lumenWearColor(palette, tone),
        if (tone == LumenWearTone.Danger) palette.onDanger else palette.onBrand
    )

@Composable
fun LumenWearTheme(
    darkTheme: Boolean = true,
    values: LumenThemeValues? = null,
    theme: LumenNamedTheme? = null,
    content: @Composable () -> Unit
) {
    LumenThemeScope(theme = theme, darkTheme = darkTheme, values = values, content = content)
}

/**
 * A round action with one accessible name. Loading preserves its tone and prevents repeat actions.
 * Lumen text, icons, and Material text inherit the readable action foreground.
 */
@Composable
fun LumenWearActionButton(
    accessibilityLabel: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    tone: LumenWearTone = LumenWearTone.Brand,
    dimension: Dp = 120.dp,
    enabled: Boolean = true,
    loading: Boolean = false,
    loadingLabel: String = "Loading",
    content: @Composable BoxScope.() -> Unit
) {
    val colors = LocalLumenTheme.current.colors
    val metrics = LumenWearActionMetrics.resolve(dimension, 4.dp)
    val available = enabled && !loading
    val shownEnabled = enabled
    val background = if (shownEnabled) lumenWearColor(colors, tone) else colors.surfaceMuted
    val foreground = if (shownEnabled) lumenWearActionForeground(colors, tone) else colors.inkMuted

    Box(
        modifier = modifier
            .size(metrics.dimension)
            .clip(CircleShape)
            .background(background)
            .border(1.dp, if (shownEnabled) background else colors.line, CircleShape)
            .clickable(enabled = available, role = Role.Button, onClick = onClick)
            .semantics(mergeDescendants = true) {
                contentDescription = accessibilityLabel
                if (loading) stateDescription = loadingLabel
                if (!available) disabled()
            },
        contentAlignment = Alignment.Center
    ) {
        // The parent action owns its name and busy state; decorative contents must not repeat them.
        Box(
            modifier = Modifier.clearAndSetSemantics {},
            contentAlignment = Alignment.Center
        ) {
            LumenControlContent(color = foreground) {
                ProvideTextStyle(MaterialTheme.typography.labelLarge.copy(color = foreground)) {
                    if (loading) {
                        LumenSpinner(tint = foreground)
                    } else {
                        content()
                    }
                }
            }
        }
    }
}

@Composable
fun LumenWearProgressRing(
    value: Float,
    modifier: Modifier = Modifier,
    maximum: Float = 1f,
    tone: LumenWearTone = LumenWearTone.Brand,
    lineWidth: Dp = 4.dp,
    content: @Composable BoxScope.() -> Unit
) {
    val colors = LocalLumenTheme.current.colors
    val progress = LumenWearProgressValue.resolve(value, maximum)
    val metrics = LumenWearActionMetrics.resolve(120.dp, lineWidth)

    Box(
        modifier = modifier.defaultMinSize(48.dp, 48.dp).semantics(mergeDescendants = true) {
            progressBarRangeInfo = ProgressBarRangeInfo(progress.value, 0f..progress.maximum)
        },
        contentAlignment = Alignment.Center
    ) {
        Canvas(modifier = Modifier.matchParentSize()) {
            val strokeWidth = metrics.ringWidth.toPx()
            val radius = ((size.minDimension - strokeWidth) / 2).coerceAtLeast(0f)
            if (radius == 0f) return@Canvas
            drawCircle(
                color = colors.line,
                radius = radius,
                style = Stroke(width = strokeWidth)
            )
            drawArc(
                color = lumenWearColor(colors, tone),
                startAngle = -90f,
                sweepAngle = 360f * progress.fraction,
                useCenter = false,
                topLeft = Offset(center.x - radius, center.y - radius),
                size = androidx.compose.ui.geometry.Size(radius * 2, radius * 2),
                style = Stroke(width = strokeWidth, cap = StrokeCap.Round)
            )
        }
        content()
    }
}

@Composable
fun LumenWearStatus(
    text: String,
    modifier: Modifier = Modifier,
    tone: LumenWearTone = LumenWearTone.Neutral,
    leading: (@Composable RowScope.() -> Unit)? = null
) {
    val colors = LocalLumenTheme.current.colors
    val foreground = lumenWearReadableForeground(
        colors.surfaceMuted,
        if (tone == LumenWearTone.Neutral) colors.inkSoft else lumenWearColor(colors, tone)
    )
    // A tall, wrapped label needs room at the corners of the first and last lines.
    val shape = if (LocalDensity.current.fontScale > 1f) RoundedCornerShape(LumenSpacing.Md) else CircleShape
    Row(
        modifier = modifier
            .clip(shape)
            .background(colors.surfaceMuted)
            .border(1.dp, colors.line, shape)
            // Merge before padding so the focus outline and explore-by-touch target cover the pill.
            .semantics(mergeDescendants = true) {}
            .padding(horizontal = LumenSpacing.Sm, vertical = LumenSpacing.Xs),
        horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Xs),
        verticalAlignment = Alignment.CenterVertically
    ) {
        LumenControlContent(color = foreground) {
            leading?.invoke(this)
            BasicText(
                text = text,
                style = MaterialTheme.typography.labelMedium.copy(
                    color = foreground,
                    fontWeight = FontWeight.SemiBold
                )
            )
        }
    }
}

@Composable
fun LumenWearMetric(
    label: String,
    value: String,
    modifier: Modifier = Modifier,
    detail: String? = null,
    tone: LumenWearTone = LumenWearTone.Neutral
) {
    val colors = LocalLumenTheme.current.colors
    val foreground = lumenWearReadableForeground(
        colors.surfaceMuted,
        if (tone == LumenWearTone.Neutral) colors.ink else lumenWearColor(colors, tone)
    )
    Column(
        modifier = modifier
            .clip(MaterialTheme.shapes.medium)
            .background(colors.surfaceMuted)
            // Merge before padding so the focus outline and explore-by-touch target cover the card.
            .semantics(mergeDescendants = true) {}
            .padding(LumenSpacing.Md),
        verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)
    ) {
        BasicText(label, style = MaterialTheme.typography.labelMedium.copy(color = colors.inkSoft))
        BasicText(
            value,
            style = MaterialTheme.typography.titleLarge.copy(
                color = foreground,
                fontWeight = FontWeight.Bold,
                fontFeatureSettings = "tnum"
            )
        )
        if (!detail.isNullOrBlank()) {
            BasicText(detail, style = MaterialTheme.typography.bodySmall.copy(color = colors.inkSoft))
        }
    }
}

@Composable
fun LumenWearListRow(
    modifier: Modifier = Modifier,
    leading: (@Composable RowScope.() -> Unit)? = null,
    trailing: (@Composable RowScope.() -> Unit)? = null,
    content: @Composable RowScope.() -> Unit
) {
    val colors = LocalLumenTheme.current.colors
    Row(
        modifier = modifier
            .fillMaxWidth()
            .heightIn(min = 48.dp)
            .clip(MaterialTheme.shapes.medium)
            .background(colors.surfaceMuted)
            .padding(LumenSpacing.Sm),
        horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm),
        verticalAlignment = Alignment.CenterVertically
    ) {
        LumenControlContent(color = colors.ink) {
            ProvideTextStyle(MaterialTheme.typography.bodyMedium.copy(color = colors.ink)) {
                leading?.invoke(this)
                content()
                trailing?.invoke(this)
            }
        }
    }
}
