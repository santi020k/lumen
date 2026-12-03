// cspell:words tnum
package com.santi020k.lumen

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/** Direction is independent from tone: a decrease can be a positive outcome. */
enum class LumenStatTrendDirection { Up, Down }

/** Localized trend text should convey direction too, for example “Increased 12%”. */
@Immutable
data class LumenStatTrend(
    val label: String,
    val direction: LumenStatTrendDirection,
    val tone: LumenMetricTone = LumenMetricTone.Neutral
)

@Immutable
internal data class LumenStatTrendPalette(val foreground: Color, val background: Color)

internal fun lumenStatTrendPalette(colors: LumenColorPalette, tone: LumenMetricTone): LumenStatTrendPalette {
    val color = if (tone == LumenMetricTone.Neutral) colors.inkMuted else lumenMetricColor(colors, tone)
    return LumenStatTrendPalette(
        foreground = if (tone == LumenMetricTone.Neutral) color else lumenColorMix(color, colors.ink, LumenToneTextMix),
        background = color.copy(alpha = if (tone == LumenMetricTone.Neutral) 0.08f else 0.12f)
    )
}

@Composable
internal fun LumenStatTrendPill(trend: LumenStatTrend) {
    val palette = lumenStatTrendPalette(LocalLumenTheme.current.colors, trend.tone)
    Row(
        modifier = Modifier.background(palette.background, CircleShape).padding(horizontal = 8.dp, vertical = 2.dp),
        horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Xs),
        verticalAlignment = Alignment.CenterVertically
    ) {
        LumenIcon(
            name = if (trend.direction == LumenStatTrendDirection.Up) LumenIconName.ArrowUp else LumenIconName.ArrowDown,
            contentDescription = null,
            modifier = Modifier.size(12.dp),
            tint = palette.foreground,
            size = LumenIconSize.Sm
        )
        androidx.compose.material3.Text(trend.label, color = palette.foreground,
            style = lumenTextStyle(12.sp, LumenTypography.SemiboldWeight, 16.sp).copy(fontFeatureSettings = "tnum"))
    }
}

/** A framed group of row slots, with one hairline between adjacent rows and no outer dividers. */
@Composable
fun LumenSettingsGroup(rows: List<@Composable () -> Unit>, modifier: Modifier = Modifier) {
    val theme = LocalLumenTheme.current
    val named = LocalLumenNamedTheme.current
    val shape = lumenScopedShape(LumenSurfaceRadius.Lg)
    val line = lumenSurfaceLine()
    val width = lumenStructuralBorderWidth(named, theme.appearance.borderWidth.dp)
    Column(modifier.fillMaxWidth().clip(shape).background(theme.colors.surface).border(width, line, shape)
        .padding(horizontal = LumenSpacing.Lg * theme.appearance.spacingScale)) {
        rows.forEachIndexed { index, row ->
            if (index > 0) Box(Modifier.fillMaxWidth().height(width).background(line))
            row()
        }
    }
}
