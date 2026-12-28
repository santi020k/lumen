// cspell:words tnum
package com.santi020k.lumen

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.Orientation
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.input.InputTransformation
import androidx.compose.foundation.text.input.KeyboardActionHandler
import androidx.compose.foundation.text.input.OutputTransformation
import androidx.compose.foundation.text.input.TextFieldLineLimits
import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderState
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.semantics.CustomAccessibilityAction
import androidx.compose.ui.semantics.customActions
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.error
import androidx.compose.ui.semantics.isTraversalGroup
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.progressBarRangeInfo
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.semantics.traversalIndex
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

@Composable
fun LumenButtonGroup(
    modifier: Modifier = Modifier,
    orientation: Orientation = Orientation.Horizontal,
    content: @Composable () -> Unit
) {
    // Inside a toolbar a group is a tight run of compact controls, 2 dp apart.
    val gap = if (lumenInToolbar()) LumenToolbarMetrics.Gap else LumenSpacing.Sm
    if (orientation == Orientation.Horizontal && !lumenUsesLargeText()) {
        FlowRow(
            modifier = modifier,
            horizontalArrangement = Arrangement.spacedBy(gap),
            verticalArrangement = Arrangement.spacedBy(gap),
            itemVerticalAlignment = Alignment.CenterVertically
        ) { content() }
    } else {
        Column(modifier = modifier, verticalArrangement = Arrangement.spacedBy(gap)) {
            content()
        }
    }
}

/**
 * Labels one control, with an optional description and error. The label follows
 * [LumenFormAppearance]: at the start it takes the leading column, and inside it moves into the frame
 * of a [LumenPicker], [LumenInputGroup] or phone input. Other content keeps the label on top.
 */
@Composable
fun LumenFieldGroup(
    label: String,
    modifier: Modifier = Modifier,
    description: String? = null,
    errorMessage: String? = null,
    required: Boolean = false,
    requiredLabel: String = "required",
    content: @Composable () -> Unit
) {
    val look = lumenFieldLook()
    if (look.placement != LumenLabelPlacement.Top) {
        LumenPlacedFieldGroup(label, look, modifier, description, errorMessage, required, requiredLabel, content)
        return
    }

    Column(modifier = modifier, verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
        LumenFieldGroupLabel(label, required, requiredLabel)
        if (description != null) LumenFieldGroupDescription(description)
        content()
        if (errorMessage != null) LumenFieldGroupError(errorMessage)
    }
}

/**
 * The group with its label inside the control or beside it. The control composes first, so it can
 * ask for the label before the group draws it; without such a control the label stays on top.
 */
@Composable
private fun LumenPlacedFieldGroup(
    label: String,
    look: LumenFieldLook,
    modifier: Modifier,
    description: String?,
    errorMessage: String?,
    required: Boolean,
    requiredLabel: String,
    content: @Composable () -> Unit
) {
    val slot = remember { LumenFieldSlot(labelled = true) }
    SideEffect { slot.groupInvalid = errorMessage != null }

    LumenFieldStack(
        label = {
            LumenFieldGroupLabel(label, required, requiredLabel, inside = look.cell || (look.labelInside && slot.claimed))
        },
        field = {
            CompositionLocalProvider(LocalLumenFieldSlot provides slot) {
                Column(verticalArrangement = Arrangement.spacedBy(LumenFieldGap)) { content() }
            }
        },
        message = {
            Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)) {
                if (description != null) LumenFieldGroupDescription(description)
                if (errorMessage != null) LumenFieldGroupError(errorMessage)
            }
        },
        // The label overlaps its control, so it asks to be read first within the group.
        modifier = modifier
            .lumenFieldCell(if (look.cell) slot else null)
            .semantics { isTraversalGroup = true },
        look = look,
        labelInside = { look.labelInside && slot.claimed },
        insetsField = true,
        fieldFirst = true
    )
}

@Composable
private fun LumenFieldGroupLabel(label: String, required: Boolean, requiredLabel: String, inside: Boolean = false) {
    LumenFieldLabel(
        text = if (required) "$label *" else label,
        modifier = when {
            required -> Modifier.clearAndSetSemantics {
                contentDescription = "$label, $requiredLabel"
                if (inside) traversalIndex = -1f
            }
            inside -> Modifier.semantics { traversalIndex = -1f }
            else -> Modifier
        },
        inside = inside
    )
}

@Composable
private fun LumenFieldGroupDescription(text: String) {
    Text(text, color = LocalLumenTheme.current.colors.inkMuted, style = MaterialTheme.typography.bodySmall)
}

@Composable
private fun LumenFieldGroupError(text: String) {
    Text(
        text,
        modifier = Modifier.semantics {
            error(text)
            liveRegion = LiveRegionMode.Polite
        },
        color = lumenStatusTextColor(LocalLumenTheme.current.colors.danger),
        style = MaterialTheme.typography.bodySmall
    )
}

/** A multiline text field with its label above the container and its description or error below. */
@Composable
fun LumenTextarea(
    value: String,
    onValueChange: (String) -> Unit,
    label: String,
    modifier: Modifier = Modifier,
    description: String? = null,
    errorMessage: String? = null,
    enabled: Boolean = true,
    minLines: Int = 4,
    maxLines: Int = Int.MAX_VALUE,
    placeholder: String? = null,
    keyboardOptions: KeyboardOptions = KeyboardOptions.Default,
    keyboardActions: KeyboardActions = KeyboardActions.Default
) {
    LumenStackedTextField(
        value = value,
        onValueChange = onValueChange,
        modifier = modifier
            .fillMaxWidth()
            .semantics {
                if (errorMessage != null) error(errorMessage)
            },
        label = label,
        enabled = enabled,
        invalid = errorMessage != null,
        message = lumenFieldSupportingText(description, errorMessage),
        messageIsError = errorMessage != null,
        singleLine = false,
        minLines = minLines.coerceAtLeast(2),
        maxLines = maxLines,
        placeholder = placeholder,
        keyboardOptions = keyboardOptions,
        keyboardActions = keyboardActions
    )
}

/** State-based multiline input. Like the string overload, it fills its parent and starts at four lines. */
@Composable
fun LumenTextarea(
    state: TextFieldState,
    label: String,
    modifier: Modifier = Modifier,
    description: String? = null,
    errorMessage: String? = null,
    enabled: Boolean = true,
    readOnly: Boolean = false,
    placeholder: String? = null,
    inputTransformation: InputTransformation? = null,
    outputTransformation: OutputTransformation? = null,
    lineLimits: TextFieldLineLimits.MultiLine = TextFieldLineLimits.MultiLine(minHeightInLines = 4),
    keyboardOptions: KeyboardOptions = KeyboardOptions.Default,
    onKeyboardAction: KeyboardActionHandler? = null
) {
    LumenTextField(
        state = state,
        label = label,
        modifier = modifier.fillMaxWidth(),
        description = description,
        errorMessage = errorMessage,
        enabled = enabled,
        readOnly = readOnly,
        placeholder = placeholder,
        inputTransformation = inputTransformation,
        outputTransformation = outputTransformation,
        lineLimits = lineLimits,
        keyboardOptions = keyboardOptions,
        onKeyboardAction = onKeyboardAction
    )
}

@Composable
fun LumenChip(
    label: String,
    modifier: Modifier = Modifier,
    selected: Boolean = false,
    enabled: Boolean = true,
    removeLabel: String = "Remove $label",
    onClick: (() -> Unit)? = null,
    onRemove: (() -> Unit)? = null
) {
    val colors = LocalLumenTheme.current.colors
    val interactionModifier = if (onClick != null) {
        Modifier.clickable(enabled = enabled, role = Role.Button, onClick = onClick)
    } else {
        Modifier
    }

    Surface(
        modifier = modifier
            .then(interactionModifier)
            .semantics { this.selected = selected },
        color = if (selected) colors.brandSoft else colors.surfaceMuted,
        contentColor = if (selected) colors.brand else colors.inkSoft,
        shape = RoundedCornerShape(LumenRadius.Full),
        border = BorderStroke(1.dp, if (selected) colors.brand else colors.line)
    ) {
        Row(
            modifier = Modifier
                .heightIn(min = 32.dp)
                .padding(start = LumenSpacing.Md, end = if (onRemove != null) 0.dp else LumenSpacing.Md),
            horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Xs),
            verticalAlignment = Alignment.CenterVertically
        ) {
            // A chip label stays on one line at its intrinsic width, as the web tag's nowrap label.
            Text(
                label,
                style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.SemiBold),
                maxLines = 1,
                softWrap = false,
                overflow = TextOverflow.Ellipsis
            )
            if (onRemove != null) LumenChipRemoveButton(removeLabel, enabled, onRemove)
        }
    }
}

/** The size of the round remove visual inside a chip, as the web tag's remove control. */
internal val LumenChipRemoveVisualSize = 18.dp

/** The opacity of ink in the chip remove control's round fill. */
internal const val LumenChipRemoveFillOpacity = 0.1f

/**
 * A chip's remove control: a small round x inside a [LumenMinTouchTarget] hit slot, named by
 * [label]. Disabled controls fade like ghost buttons.
 */
@Composable
private fun LumenChipRemoveButton(label: String, enabled: Boolean, onRemove: () -> Unit) {
    val colors = LocalLumenTheme.current.colors

    Box(
        modifier = Modifier
            .size(LumenMinTouchTarget)
            .clickable(enabled = enabled, role = Role.Button, onClick = onRemove)
            .semantics { contentDescription = label },
        contentAlignment = Alignment.Center
    ) {
        Box(
            modifier = Modifier
                .size(LumenChipRemoveVisualSize)
                .alpha(if (enabled) 1f else LumenGhostDisabledOpacity)
                .background(colors.ink.copy(alpha = LumenChipRemoveFillOpacity), CircleShape),
            contentAlignment = Alignment.Center
        ) {
            LumenGlyph(LumenChromeIcons.X, 12.dp, colors.inkSoft)
        }
    }
}

@Composable
fun LumenToast(
    title: String,
    modifier: Modifier = Modifier,
    description: String? = null,
    variant: LumenBannerVariant = LumenBannerVariant.Default,
    dismissLabel: String = "Dismiss",
    onDismiss: (() -> Unit)? = null,
    action: (@Composable RowScope.() -> Unit)? = null
) {
    LumenToastSurface(title, modifier, description, variant, dismissLabel, onDismiss, LiveRegionMode.Polite, action)
}

/**
 * The toast surface, announced as [liveRegion] when it appears or changes, or silently when null.
 * [LumenToast] is polite; [LumenToastViewport] picks per toast.
 */
@Composable
internal fun LumenToastSurface(
    title: String,
    modifier: Modifier,
    description: String?,
    variant: LumenBannerVariant,
    dismissLabel: String,
    onDismiss: (() -> Unit)?,
    liveRegion: LiveRegionMode?,
    action: (@Composable RowScope.() -> Unit)?
) {
    val theme = LocalLumenTheme.current
    val colors = theme.colors
    val palette = lumenBannerPalette(colors, variant)
    val shape = RoundedCornerShape(LumenSurfaceRadius.Md.scoped(theme.appearance.radiusScale))
    val borderWidth = lumenStructuralBorderWidth(LocalLumenNamedTheme.current, theme.appearance.borderWidth.dp)

    Surface(
        modifier = modifier
            .lumenDepth(lumenScopedDepth(LumenToastShadowLevel), shape)
            .then(if (liveRegion != null) Modifier.semantics { this.liveRegion = liveRegion } else Modifier),
        color = palette.background,
        contentColor = colors.ink,
        shape = shape,
        border = BorderStroke(borderWidth, palette.border)
    ) {
        Row(
            modifier = Modifier.padding(horizontal = LumenSpacing.Lg, vertical = LumenSpacing.Md),
            horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Md),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column(
                modifier = Modifier.weight(1f),
                verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)
            ) {
                Text(
                    title,
                    color = colors.ink,
                    style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.SemiBold)
                )
                if (description != null) {
                    Text(description, color = colors.inkSoft, style = MaterialTheme.typography.bodySmall)
                }
            }
            action?.invoke(this)
            if (onDismiss != null) LumenDismissButton(dismissLabel, onDismiss)
        }
    }
}

/** Toasts float over page content, so they take the large depth in every tone. */
internal val LumenToastShadowLevel = LumenShadowLevel.Lg

data class LumenPickerOption<T>(
    val value: T,
    val label: String,
    val enabled: Boolean = true
)

/**
 * A select-style picker: a field trigger with the selected label and a chevron opens an anchored
 * option list as wide as the trigger. The selected option shows a check.
 */
@Composable
fun <T> LumenPicker(
    label: String,
    value: T,
    options: List<LumenPickerOption<T>>,
    onValueChange: (T) -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true
) {
    var expanded by remember { mutableStateOf(false) }
    var anchorWidth by remember { mutableIntStateOf(0) }
    val density = LocalDensity.current
    val selectedLabel = options.firstOrNull { it.value == value }?.label ?: value.toString()
    val controlEnabled = enabled && options.isNotEmpty()
    val open = expanded && controlEnabled
    val cell = rememberLumenFieldCell(lumenFieldLook())

    LaunchedEffect(controlEnabled) {
        if (!controlEnabled) expanded = false
    }

    Box(modifier = modifier.lumenFieldCell(cell).onSizeChanged { anchorWidth = it.width }) {
        LumenFieldTrigger(
            text = selectedLabel,
            trailingIcon = LumenChromeIcons.ChevronDown,
            expanded = open,
            enabled = controlEnabled,
            cell = cell,
            onClick = { expanded = !expanded },
            modifier = Modifier.semantics {
                contentDescription = label
                stateDescription = selectedLabel
            }
        )
        LumenListMenu(
            expanded = open,
            onDismissRequest = { expanded = false },
            width = with(density) { anchorWidth.toDp() }
        ) {
            options.forEach { option ->
                LumenListOption(
                    label = option.label,
                    selected = option.value == value,
                    enabled = controlEnabled && option.enabled,
                    onClick = {
                        onValueChange(option.value)
                        expanded = false
                    }
                )
            }
        }
    }
}

/**
 * [tone] colors the active track and thumb. Include its meaning in [valueLabel].
 * Use [showsLabel] to hide the heading when the host draws it. The adjustable control keeps
 * its accessible label and value. Step ticks show for ten or fewer intervals.
 *
 * [appearance] changes only how the slider is drawn. [LumenSliderAppearance.Stepped] marks each of
 * [steps] with a larger dot, for up to twenty intervals; [LumenSliderAppearance.Labeled] shows
 * [valueLabel] in a bubble above the thumb instead of beside the heading.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun LumenSlider(
    label: String,
    value: Float,
    onValueChange: (Float) -> Unit,
    modifier: Modifier = Modifier,
    valueRange: ClosedFloatingPointRange<Float> = 0f..1f,
    steps: Int = 0,
    valueLabel: String = value.toString(),
    enabled: Boolean = true,
    tone: LumenMetricTone = LumenMetricTone.Brand,
    showsLabel: Boolean = true,
    appearance: LumenSliderAppearance = LumenSliderAppearance.Continuous
) {
    LumenSlider(label, value, onValueChange, modifier, valueRange, steps, valueLabel, enabled, tone, showsLabel, null, appearance)
}

/** [activeColor] overrides [tone] on the enabled track and thumb. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun LumenSlider(
    label: String,
    value: Float,
    onValueChange: (Float) -> Unit,
    modifier: Modifier = Modifier,
    valueRange: ClosedFloatingPointRange<Float> = 0f..1f,
    steps: Int = 0,
    valueLabel: String = value.toString(),
    enabled: Boolean = true,
    tone: LumenMetricTone = LumenMetricTone.Brand,
    showsLabel: Boolean = true,
    activeColor: Color?,
    appearance: LumenSliderAppearance = LumenSliderAppearance.Continuous
) {
    LumenSliderControl(label, value, onValueChange, modifier, valueRange, steps, valueLabel, enabled, tone, showsLabel,
        activeColor, precision = null, onEditingCompleted = null, appearance = appearance)
}

/**
 * Opt-in precision behavior for [LumenSlider], for photo and audio adjustments.
 *
 * [neutralValue] marks the track and fills the active segment from it. [resettable] adds a double tap
 * and an accessibility action named [resetLabel] that return the value to [resetValue], else
 * [neutralValue], else the range start. [hapticDetents] plays a segment tick when a drag reaches or
 * crosses a detent, and continuous sliders settle on a detent within one percent of the range; an
 * empty list uses [neutralValue]; null turns detents off.
 */
@Immutable
data class LumenSliderPrecision(
    val neutralValue: Float? = null,
    val resettable: Boolean = false,
    val resetValue: Float? = null,
    val resetLabel: String? = null,
    val hapticDetents: List<Float>? = null
)

/**
 * A precision slider: [precision] adds a neutral marker, reset and haptic detents.
 * [onEditingCompleted] runs once per drag, tap, key press, reset or assistive adjustment that changed
 * the value, with the value before it began and the final value; register one undo entry there.
 * Resettable tracks reserve taps for double-tap reset. Drags finish immediately.
 */
@Composable
fun LumenSlider(
    label: String,
    value: Float,
    onValueChange: (Float) -> Unit,
    precision: LumenSliderPrecision,
    modifier: Modifier = Modifier,
    valueRange: ClosedFloatingPointRange<Float> = 0f..1f,
    steps: Int = 0,
    valueLabel: String = value.toString(),
    enabled: Boolean = true,
    tone: LumenMetricTone = LumenMetricTone.Brand,
    showsLabel: Boolean = true,
    activeColor: Color? = null,
    onEditingCompleted: ((before: Float, after: Float) -> Unit)? = null,
    appearance: LumenSliderAppearance = LumenSliderAppearance.Continuous
) {
    LumenSliderControl(label, value, onValueChange, modifier, valueRange, steps, valueLabel, enabled, tone, showsLabel,
        activeColor, precision, onEditingCompleted, appearance)
}

/** Groups slider changes into single edits, applies detents and resets. Updated on every composition. */
internal class LumenSliderEditing {
    val session = LumenSliderEditSession()
    var value: Float = 0f
    var range: ClosedFloatingPointRange<Float> = 0f..1f
    var steps: Int = 0
    var enabled: Boolean = true
    var precision: LumenSliderPrecision? = null
    var onValueChange: (Float) -> Unit = {}
    var onEditingCompleted: ((Float, Float) -> Unit)? = null
    var onDetent: () -> Unit = {}

    val detents: List<Float>
        get() {
            val values = precision?.hapticDetents ?: return emptyList()
            return lumenSliderDetents(values.ifEmpty { listOfNotNull(precision?.neutralValue) }, range)
        }

    fun change(raw: Float) {
        val previous = session.latest ?: value
        var next = raw
        val detents = detents
        if (detents.isNotEmpty()) {
            next = lumenSliderSnapped(next, detents, range, steps)
            if (lumenSliderCrossedDetent(previous, next, detents) != null) onDetent()
        }
        session.change(value, next)
        onValueChange(next)
    }

    fun finish() {
        session.finish()?.let { (start, end) -> onEditingCompleted?.invoke(start, end) }
    }

    fun reset() {
        val options = precision ?: return
        if (!enabled || !options.resettable) return
        val target = lumenSliderResetValue(options.resetValue, options.neutralValue, range)
        if (target != (session.latest ?: value)) {
            session.change(value, target)
            onValueChange(target)
        }
        finish()
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun LumenSliderControl(
    label: String,
    value: Float,
    onValueChange: (Float) -> Unit,
    modifier: Modifier,
    valueRange: ClosedFloatingPointRange<Float>,
    steps: Int,
    valueLabel: String,
    enabled: Boolean,
    tone: LumenMetricTone,
    showsLabel: Boolean,
    activeColor: Color?,
    precision: LumenSliderPrecision?,
    onEditingCompleted: ((Float, Float) -> Unit)?,
    appearance: LumenSliderAppearance = LumenSliderAppearance.Continuous
) {
    val labeled = appearance == LumenSliderAppearance.Labeled
    val bubbleColors = LocalLumenTheme.current.colors
    val bubbleMeasurer = rememberTextMeasurer()
    val bubbleStyle = lumenTextStyle(12.sp, LumenTypography.SemiboldWeight, 16.sp)
        .copy(color = bubbleColors.canvas, fontFeatureSettings = "tnum")
    val rtl = LocalLayoutDirection.current == LayoutDirection.Rtl
    val interaction = remember { MutableInteractionSource() }
    val stepCount = steps.coerceAtLeast(0)
    val tracking = precision != null || onEditingCompleted != null
    val haptics = LocalHapticFeedback.current
    val editing = remember(stepCount, valueRange) { LumenSliderEditing() }
    editing.value = value
    editing.range = valueRange
    editing.steps = stepCount
    editing.enabled = enabled
    editing.precision = precision
    editing.onValueChange = onValueChange
    editing.onEditingCompleted = onEditingCompleted
    editing.onDetent = { haptics.performHapticFeedback(HapticFeedbackType.SegmentTick) }
    DisposableEffect(editing) { onDispose { editing.finish() } }
    val resettable = precision?.resettable == true && enabled
    val resetLabel = precision?.resetLabel ?: androidx.compose.ui.res.stringResource(R.string.lumen_reset)
    val neutral = lumenSliderNeutralFraction(precision?.neutralValue, valueRange)
    Column(modifier = modifier, verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)) {
        if (showsLabel) {
            Row(
                modifier = Modifier.fillMaxWidth().clearAndSetSemantics { },
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                LumenFieldLabel(label, modifier = Modifier.weight(1f, fill = false))
                if (!labeled) {
                    Text(
                        valueLabel,
                        color = LocalLumenTheme.current.colors.inkMuted,
                        style = lumenTextStyle(14.sp, lineHeight = 19.6.sp).copy(fontFeatureSettings = "tnum")
                    )
                }
            }
        }
        val slider = remember(stepCount, valueRange) { SliderState(value, stepCount, valueRange) }
        slider.value = value.coerceIn(valueRange.start, valueRange.endInclusive)
        // A stepped slider reports the stop the thumb shows, so the caller's value label never lags it.
        val report: (Float) -> Unit = if (tracking) editing::change else onValueChange
        val reportStop: (Float) -> Unit = { raw -> report(lumenSliderStepValue(raw, valueRange, stepCount)) }
        Slider(
            state = slider,
            onValueChange = if (stepCount > 0) reportStop else report,
            onValueChangeFinished = if (tracking) editing::finish else null,
            enabled = enabled,
            interactionSource = interaction,
            modifier = Modifier
                .then(
                    if (labeled) {
                        Modifier
                            .lumenSliderValueBubble(
                                valueLabel,
                                lumenSliderFraction(slider.value, valueRange),
                                rtl,
                                bubbleMeasurer,
                                bubbleStyle,
                                bubbleColors.ink
                            )
                            .padding(top = LumenSliderBubbleReserve)
                    } else {
                        Modifier
                    }
                )
                .lumenDoubleTapObserver(resettable, editing)
                .semantics {
                    contentDescription = label
                    stateDescription = valueLabel
                    if (resettable) {
                        customActions = listOf(CustomAccessibilityAction(resetLabel) { editing.reset(); true })
                    }
                },
            thumb = { LumenSliderThumb(enabled, tone = tone, activeColor = activeColor) },
            track = { state ->
                val active = lumenSliderActiveSpan(lumenSliderFraction(state.value, state.trackRange), neutral)
                LumenSliderTrack(active.start, active.endInclusive, stepCount, enabled, tone, activeColor, neutral,
                    stepped = appearance == LumenSliderAppearance.Stepped)
            }
        )
    }
}

/** The gauge ring geometry, shared with the React Native and SwiftUI gauges. */
internal object LumenGaugeMetrics {
    /** The square the ring draws in. */
    val Size: Dp = 108.dp

    /** The ring's centerline radius. */
    val Radius: Dp = 44.dp

    val StrokeWidth: Dp = 10.dp

    /** The arc starts at twelve o'clock and runs clockwise. */
    const val StartAngle: Float = -90f
}

/** The inset from the gauge square to the ring's centerline oval. */
internal fun lumenGaugeArcInset(size: Dp = LumenGaugeMetrics.Size, radius: Dp = LumenGaugeMetrics.Radius): Dp =
    size / 2 - radius

/** The sweep, in degrees, of an arc filled to [fraction] of the range; out-of-range values clamp. */
internal fun lumenGaugeSweep(fraction: Float): Float =
    if (fraction.isFinite()) fraction.coerceIn(0f, 1f) * 360f else 0f

/**
 * A ring gauge: a 108 dp [tone] arc on a surface strong track with the value centered in 18 sp
 * semibold ink and the [label] below in 13 sp muted ink. Assistive technology reads one node with
 * the label, the range, and [valueLabel].
 */
@Composable
fun LumenGauge(
    label: String,
    value: Float,
    modifier: Modifier = Modifier,
    max: Float = 100f,
    valueLabel: String = value.toString(),
    tone: LumenMetricTone = LumenMetricTone.Brand,
    segments: Int? = null,
    center: (@Composable () -> Unit)? = null
) {
    LumenGauge(label, value, LumenGaugeSize.Standard, modifier = modifier, max = max,
        valueLabel = valueLabel, tone = tone, segments = segments, center = center)
}

@Composable
fun LumenGauge(
    label: String,
    value: Float,
    size: LumenGaugeSize,
    loadingLabel: String? = null,
    animated: Boolean = false,
    modifier: Modifier = Modifier,
    max: Float = 100f,
    valueLabel: String = value.toString(),
    tone: LumenMetricTone = LumenMetricTone.Brand,
    segments: Int? = null,
    center: (@Composable () -> Unit)? = null
) {
    val progress = LumenProgressValue.resolve(value, max)
    val colors = LocalLumenTheme.current.colors
    val arcColor = lumenMetricColor(colors, tone)
    val fraction = if (animated && !lumenReducedMotion()) {
        androidx.compose.animation.core.animateFloatAsState(
            progress.fraction, lumenTween(LumenMotion.StandardDurationMillis), label = "Gauge"
        ).value
    } else progress.fraction
    val arcs = lumenGaugeArcs(if (loadingLabel == null) fraction else 0f, segments)
    val diameter = size.diameter.dp
    val scale = diameter / LumenGaugeMetrics.Size

    Column(
        modifier = modifier.semantics {
            contentDescription = label
            progressBarRangeInfo = if (loadingLabel != null) ProgressBarRangeInfo.Indeterminate else ProgressBarRangeInfo(
                current = progress.value,
                range = 0f..progress.max,
                steps = 0
            )
            stateDescription = loadingLabel ?: valueLabel
        },
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)
    ) {
        Box(Modifier.size(diameter), contentAlignment = Alignment.Center) {
            Canvas(Modifier.matchParentSize()) {
                val stroke = LumenGaugeMetrics.StrokeWidth.toPx() * scale
                val inset = lumenGaugeArcInset().toPx() * scale
                val oval = Size(this.size.width - inset * 2, this.size.height - inset * 2)
                for (arc in arcs) {
                    drawArc(
                        color = colors.surfaceStrong,
                        startAngle = LumenGaugeMetrics.StartAngle + arc.start * 360f,
                        sweepAngle = (arc.end - arc.start) * 360f,
                        useCenter = false, topLeft = Offset(inset, inset), size = oval,
                        style = Stroke(width = stroke)
                    )
                    if (arc.filledEnd > arc.start) {
                        drawArc(
                            color = arcColor,
                            startAngle = LumenGaugeMetrics.StartAngle + arc.start * 360f,
                            sweepAngle = (arc.filledEnd - arc.start) * 360f,
                            useCenter = false, topLeft = Offset(inset, inset), size = oval,
                            style = Stroke(width = stroke, cap = if (arcs.size == 1) StrokeCap.Round else StrokeCap.Butt)
                        )
                    }
                }
            }
            if (loadingLabel != null) {
                LumenSpinner(modifier = Modifier.clearAndSetSemantics {}, label = loadingLabel, tint = arcColor)
            } else if (center != null) {
                center()
            } else {
                Text(
                    valueLabel,
                    modifier = Modifier.clearAndSetSemantics {},
                    color = colors.ink,
                    maxLines = 1,
                    style = lumenTextStyle(LumenTypography.LgSize, LumenTypography.SemiboldWeight, 24.sp)
                        .copy(fontFeatureSettings = "tnum")
                )
            }
        }
        Text(
            label,
            modifier = Modifier.clearAndSetSemantics {},
            color = colors.inkMuted,
            style = lumenTextStyle(13.sp, lineHeight = 18.sp)
        )
    }
}
