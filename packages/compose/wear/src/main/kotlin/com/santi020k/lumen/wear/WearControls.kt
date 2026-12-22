// LumenWearTheme installs Lumen typography and shapes into androidx.compose.material3.MaterialTheme
// (see the wear README); Wear Material stays application-owned, so these reads are intentional.
@file:Suppress("WearMaterialTheme")

package com.santi020k.lumen

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.semantics.CustomAccessibilityAction
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.customActions
import androidx.compose.ui.semantics.disabled
import androidx.compose.ui.semantics.progressBarRangeInfo
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.setProgress
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp

/** Resolved integer state; arithmetic stays in Long even at the full Int range. */
internal data class LumenWearValueStepperState(
    val minimum: Int,
    val maximum: Int,
    val value: Int,
    val step: Int
) {
    val previousValue: Int
        get() = (value.toLong() - step).coerceAtLeast(minimum.toLong()).toInt()

    val nextValue: Int
        get() = (value.toLong() + step).coerceAtMost(maximum.toLong()).toInt()

    // Accessibility uses a normalized position, keeping both actions available even when Int
    // endpoints round to the same Float. The formatted state description carries the real value.
    val progress: Float
        get() = when (value) {
            minimum -> 0f
            maximum -> 1f
            else -> ((value.toDouble() - minimum) / (maximum.toDouble() - minimum)).toFloat()
                .coerceIn(Float.MIN_VALUE, Math.nextDown(1f))
        }

    fun progressValue(requested: Float): Int {
        if (!requested.isFinite() || requested == progress) return value
        // TalkBack chooses a range-based delta. A stepper always requests one configured step,
        // independent of that delta; it does not interpret a gesture as direct slider positioning.
        return if (requested > progress) nextValue else previousValue
    }

    companion object {
        fun resolve(value: Int, range: IntRange, step: Int): LumenWearValueStepperState {
            val minimum = minOf(range.first, range.last)
            val maximum = maxOf(range.first, range.last)
            return LumenWearValueStepperState(
                minimum = minimum,
                maximum = maximum,
                value = value.coerceIn(minimum, maximum),
                step = step.coerceAtLeast(1)
            )
        }
    }
}

/** A compact full-row action. Leading content is decorative; [label] names the action. */
@Composable
fun LumenWearActionRow(
    label: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    detail: String? = null,
    enabled: Boolean = true,
    leading: (@Composable () -> Unit)? = null
) {
    val colors = LocalLumenTheme.current.colors
    Row(
        modifier = modifier
            .fillMaxWidth()
            .heightIn(min = 48.dp)
            .clip(MaterialTheme.shapes.medium)
            .background(colors.surfaceMuted)
            .alpha(if (enabled) 1f else 0.48f)
            .clickable(enabled = enabled, role = Role.Button, onClick = onClick)
            .padding(LumenSpacing.Sm),
        horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm),
        verticalAlignment = Alignment.CenterVertically
    ) {
        if (leading != null) {
            Box(Modifier.clearAndSetSemantics {}) { leading() }
        }
        WearControlLabel(label, detail, Modifier.weight(1f))
    }
}

/**
 * A controlled switch with one full-row target and a decorative state indicator.
 *
 * Pass localized [onLabel] and [offLabel] to expose the current state as text. TalkBack then
 * announces each change while the row keeps focus; without them, it reads the platform's own
 * on/off wording on focus but stays silent when the switch changes.
 */
@Composable
fun LumenWearToggle(
    label: String,
    checked: Boolean,
    onCheckedChange: (Boolean) -> Unit,
    modifier: Modifier = Modifier,
    detail: String? = null,
    enabled: Boolean = true,
    onLabel: String? = null,
    offLabel: String? = null
) {
    val colors = LocalLumenTheme.current.colors
    val stateLabel = if (checked) onLabel else offLabel
    Row(
        modifier = modifier
            .fillMaxWidth()
            .heightIn(min = 48.dp)
            .clip(MaterialTheme.shapes.medium)
            .background(colors.surfaceMuted)
            .alpha(if (enabled) 1f else 0.48f)
            .toggleable(
                value = checked,
                enabled = enabled,
                role = Role.Switch,
                onValueChange = onCheckedChange
            )
            .semantics { if (stateLabel != null) stateDescription = stateLabel }
            .padding(LumenSpacing.Sm),
        horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm),
        verticalAlignment = Alignment.CenterVertically
    ) {
        WearControlLabel(label, detail, Modifier.weight(1f))
        Box(
            modifier = Modifier
                .size(width = 36.dp, height = 24.dp)
                .clip(CircleShape)
                .background(if (checked) colors.brandSolid else colors.surfaceStrong)
                .padding(3.dp)
                .clearAndSetSemantics {},
            contentAlignment = if (checked) Alignment.CenterEnd else Alignment.CenterStart
        ) {
            Box(
                Modifier.size(18.dp).clip(CircleShape)
                    .background(if (checked) colors.onBrand else colors.inkSoft)
            )
        }
    }
}

/**
 * Controlled integer adjustment, distinct from the workflow LumenStepper. Reversed bounds are
 * normalized, values are clamped for presentation, and nonpositive steps become one. Only user
 * actions request changes; resolution never writes back to the host.
 */
@Composable
fun LumenWearValueStepper(
    label: String,
    value: Int,
    onValueChange: (Int) -> Unit,
    modifier: Modifier = Modifier,
    valueRange: IntRange = 0..100,
    step: Int = 1,
    enabled: Boolean = true,
    decrementLabel: String = "Decrease",
    incrementLabel: String = "Increase",
    formatValue: (Int) -> String = { it.toString() }
) {
    val colors = LocalLumenTheme.current.colors
    val state = LumenWearValueStepperState.resolve(value, valueRange, step)
    val canDecrease = enabled && state.previousValue != state.value
    val canIncrease = enabled && state.nextValue != state.value
    val formattedValue = formatValue(state.value)
    val decreaseName = "$decrementLabel · $label"
    val increaseName = "$incrementLabel · $label"

    Column(
        modifier = modifier.fillMaxWidth()
            .clip(MaterialTheme.shapes.medium)
            .background(colors.surfaceMuted)
            .alpha(if (enabled) 1f else 0.48f)
            .padding(LumenSpacing.Sm),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)
    ) {
        Column(
            modifier = Modifier.fillMaxWidth().clearAndSetSemantics {
                contentDescription = label
                stateDescription = formattedValue
                progressBarRangeInfo = ProgressBarRangeInfo(
                    state.progress, 0f..1f
                )
                if (!enabled || state.minimum == state.maximum) disabled()
                if (enabled && state.minimum != state.maximum) {
                    setProgress { requested ->
                        val next = state.progressValue(requested)
                        if (next == state.value) false else {
                            onValueChange(next)
                            true
                        }
                    }
                    customActions = buildList {
                        if (canDecrease) add(CustomAccessibilityAction(decreaseName) {
                            onValueChange(state.previousValue)
                            true
                        })
                        if (canIncrease) add(CustomAccessibilityAction(increaseName) {
                            onValueChange(state.nextValue)
                            true
                        })
                    }
                }
            },
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            BasicText(label, style = MaterialTheme.typography.labelMedium.copy(
                color = colors.inkSoft, textAlign = TextAlign.Center
            ))
            BasicText(formattedValue, style = MaterialTheme.typography.titleMedium.copy(
                color = colors.ink, fontWeight = FontWeight.Bold,
                textAlign = TextAlign.Center
            ))
        }
        Row(
            Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)
        ) {
            WearValueAction(
                decreaseName, LumenWearIcons.Minus, canDecrease, formattedValue, Modifier.weight(1f)
            ) { onValueChange(state.previousValue) }
            WearValueAction(
                increaseName, LumenWearIcons.Plus, canIncrease, formattedValue, Modifier.weight(1f)
            ) { onValueChange(state.nextValue) }
        }
    }
}

@Composable
private fun WearControlLabel(label: String, detail: String?, modifier: Modifier = Modifier) {
    val colors = LocalLumenTheme.current.colors
    Column(modifier, verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)) {
        BasicText(label, style = MaterialTheme.typography.bodyMedium.copy(
            color = colors.ink, fontWeight = FontWeight.SemiBold
        ))
        if (detail != null) {
            BasicText(detail, style = MaterialTheme.typography.bodySmall.copy(color = colors.inkSoft))
        }
    }
}

/**
 * An adjustment button. The formatted value is its state, so a screen reader that keeps focus on
 * the button announces the new value after each activation instead of only an activation sound.
 */
@Composable
private fun WearValueAction(
    label: String,
    icon: LumenIconResource,
    enabled: Boolean,
    formattedValue: String,
    modifier: Modifier,
    onClick: () -> Unit
) {
    val colors = LocalLumenTheme.current.colors
    Box(
        modifier = modifier.widthIn(min = 48.dp).heightIn(min = 48.dp)
            .clip(MaterialTheme.shapes.small)
            .background(colors.surfaceStrong)
            .alpha(if (enabled) 1f else 0.48f)
            .clickable(enabled = enabled, role = Role.Button, onClick = onClick)
            .semantics {
                contentDescription = label
                stateDescription = formattedValue
            },
        contentAlignment = Alignment.Center
    ) {
        LumenIcon(icon, contentDescription = null, size = LumenIconSize.Sm, tint = colors.ink)
    }
}
