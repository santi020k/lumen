package com.santi020k.lumen

import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.RangeSlider
import androidx.compose.material3.RangeSliderState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.unit.sp

internal fun normalizeLumenRange(
    value: ClosedFloatingPointRange<Float>,
    bounds: ClosedFloatingPointRange<Float>
): ClosedFloatingPointRange<Float> {
    require(bounds.start.isFinite() && bounds.endInclusive.isFinite() && bounds.start < bounds.endInclusive &&
        (bounds.endInclusive - bounds.start).isFinite()) { "Range bounds must be finite, increasing, and have a finite span." }
    val start = if (value.start.isFinite()) value.start.coerceIn(bounds) else bounds.start
    val end = if (value.endInclusive.isFinite()) value.endInclusive.coerceIn(bounds) else bounds.endInclusive
    return minOf(start, end)..maxOf(start, end)
}

/** Two separately labeled native thumbs; the application owns units, formatting, and persistence. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun LumenRangeSlider(
    label: String,
    value: ClosedFloatingPointRange<Float>,
    onValueChange: (ClosedFloatingPointRange<Float>) -> Unit,
    modifier: Modifier = Modifier,
    valueRange: ClosedFloatingPointRange<Float> = 0f..1f,
    steps: Int = 0,
    enabled: Boolean = true,
    readOnly: Boolean = false,
    startLabel: String = "Minimum",
    endLabel: String = "Maximum",
    formatValue: (Float) -> String = { it.toString() },
    onValueChangeFinished: (() -> Unit)? = null
) {
    require(steps in 0..10000) { "steps must be between 0 and 10000." }
    val normalized = normalizeLumenRange(value, valueRange)
    val start = remember { MutableInteractionSource() }
    val end = remember { MutableInteractionSource() }
    val editable = enabled && !readOnly
    // Read-only keeps the brand look; only a disabled range mutes its track and thumbs.
    Column(modifier, verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            LumenFieldLabel(label, modifier = Modifier.weight(1f, fill = false))
            Text(
                "${formatValue(normalized.start)} – ${formatValue(normalized.endInclusive)}",
                color = LocalLumenTheme.current.colors.inkMuted,
                style = lumenTextStyle(14.sp, lineHeight = 19.6.sp).copy(fontFeatureSettings = "tnum")
            )
        }
        val slider = remember(steps, valueRange) {
            RangeSliderState(normalized.start, normalized.endInclusive, steps, valueRange)
        }
        // Each setter clamps to the opposite thumb. Expand first for disjoint controlled updates.
        if (normalized.start > slider.endValue) slider.endValue = normalized.endInclusive
        slider.startValue = normalized.start
        slider.endValue = normalized.endInclusive
        RangeSlider(state = slider, onValueChange = { if (editable) onValueChange(it) },
            enabled = editable,
            onValueChangeFinished = onValueChangeFinished?.let { finished -> { if (editable) finished() } },
            startThumbInteractionSource = start, endThumbInteractionSource = end,
            startThumb = {
                LumenSliderThumb(enabled, Modifier.semantics {
                    contentDescription = "$label · $startLabel"
                    stateDescription = formatValue(normalized.start)
                })
            },
            endThumb = {
                LumenSliderThumb(enabled, Modifier.semantics {
                    contentDescription = "$label · $endLabel"
                    stateDescription = formatValue(normalized.endInclusive)
                })
            },
            track = { state ->
                LumenSliderTrack(
                    lumenSliderFraction(state.startValue, state.trackRange),
                    lumenSliderFraction(state.endValue, state.trackRange),
                    steps,
                    enabled
                )
            })
    }
}
