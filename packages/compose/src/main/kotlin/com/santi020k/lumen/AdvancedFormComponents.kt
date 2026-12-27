package com.santi020k.lumen

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ExposedDropdownMenu
import androidx.compose.material3.ExposedDropdownMenuAnchorType
import androidx.compose.material3.ExposedDropdownMenuBox
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TimeInput
import androidx.compose.material3.TimePicker
import androidx.compose.material3.rememberTimePickerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLocale
import androidx.compose.ui.platform.LocalWindowInfo
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.error
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import java.math.BigDecimal
import java.text.DecimalFormatSymbols
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Locale
import java.util.TimeZone

/** A local wall-clock time, independent of a date or time zone. */
@Immutable
data class LumenTimeSelection(val hour: Int, val minute: Int) {
    init {
        require(hour in 0..23) { "hour must be between 0 and 23." }
        require(minute in 0..59) { "minute must be between 0 and 59." }
    }

    internal val minutesSinceMidnight: Int get() = hour * 60 + minute
}

internal fun validateLumenTimeBounds(minTime: LumenTimeSelection?, maxTime: LumenTimeSelection?) {
    require(minTime == null || maxTime == null || minTime.minutesSinceMidnight <= maxTime.minutesSinceMidnight) {
        "minTime must not be later than maxTime; overnight ranges are application-owned."
    }
}

internal fun isLumenTimeInBounds(
    value: LumenTimeSelection,
    minTime: LumenTimeSelection?,
    maxTime: LumenTimeSelection?
): Boolean = (minTime == null || value.minutesSinceMidnight >= minTime.minutesSinceMidnight) &&
    (maxTime == null || value.minutesSinceMidnight <= maxTime.minutesSinceMidnight)

internal fun clampLumenTime(
    value: LumenTimeSelection,
    minTime: LumenTimeSelection?,
    maxTime: LumenTimeSelection?
): LumenTimeSelection {
    val minutes = value.minutesSinceMidnight.coerceIn(
        minTime?.minutesSinceMidnight ?: 0,
        maxTime?.minutesSinceMidnight ?: 1439
    )
    return LumenTimeSelection(minutes / 60, minutes % 60)
}

internal fun formatLumenTime(value: LumenTimeSelection, is24Hour: Boolean, locale: Locale): String {
    val zone = TimeZone.getTimeZone("UTC")
    val calendar = Calendar.getInstance(zone, locale).apply {
        clear()
        set(2000, Calendar.JANUARY, 1, value.hour, value.minute)
    }
    return SimpleDateFormat(if (is24Hour) "HH:mm" else "h:mm a", locale).run {
        timeZone = zone
        format(calendar.time)
    }
}

/** Controlled time selection. Cancel leaves the host value untouched. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun LumenTimeField(
    label: String,
    value: LumenTimeSelection?,
    onValueChange: (LumenTimeSelection) -> Unit,
    modifier: Modifier = Modifier,
    minTime: LumenTimeSelection? = null,
    maxTime: LumenTimeSelection? = null,
    is24Hour: Boolean? = null,
    description: String? = null,
    errorMessage: String? = null,
    placeholder: String = "Choose a time",
    confirmLabel: String = "Confirm",
    dismissLabel: String = "Cancel",
    inputLabel: String = "Use keyboard",
    dialLabel: String = "Use clock",
    rangeErrorLabel: String = "Choose a time within the allowed range",
    enabled: Boolean = true,
    readOnly: Boolean = false
) {
    validateLumenTimeBounds(minTime, maxTime)
    val compactHeight = LocalWindowInfo.current.containerSize.height / LocalDensity.current.density < 600f
    val use24Hour = is24Hour ?: android.text.format.DateFormat.is24HourFormat(LocalContext.current)
    var visible by remember { mutableStateOf(false) }
    val editable = enabled && !readOnly
    LaunchedEffect(editable) { if (!editable) visible = false }

    val locale = LocalLocale.current.platformLocale
    val displayValue = value?.let { formatLumenTime(it, use24Hour, locale) }

    val look = lumenFieldLook()
    val cell = rememberLumenFieldCell(look)
    // The select field chrome with a trailing clock, as a web time input shows its picker.
    val trigger: @Composable () -> Unit = {
        LumenFieldTrigger(
            text = displayValue ?: placeholder,
            trailingIcon = LumenChromeIcons.Clock,
            placeholder = displayValue == null,
            expanded = visible && editable,
            enabled = enabled,
            readOnly = readOnly,
            invalid = errorMessage != null,
            clickEnabled = editable,
            labelInside = look.labelInside,
            cell = cell,
            onClick = { visible = true },
            modifier = Modifier.semantics {
                contentDescription = "$label: ${displayValue ?: placeholder}"
                if (errorMessage != null) error(errorMessage)
            }
        )
    }
    val errorText: (@Composable () -> Unit)? = errorMessage?.let { message ->
        { LumenText(message, modifier = Modifier.semantics { error(message); liveRegion = LiveRegionMode.Polite }) }
    }
    if (look.placement == LumenLabelPlacement.Top) {
        LumenFieldGroup(label = label, description = description.takeIf { errorMessage == null }, modifier = modifier) {
            trigger()
            errorText?.invoke()
        }
    } else {
        LumenTriggerFieldStack(
            label = label,
            look = look,
            modifier = modifier.lumenFieldCell(cell),
            below = errorText ?: description?.let { text -> { LumenFieldMessage(text, isError = false) } },
            trigger = trigger
        )
    }
    if (visible && editable) key(value, minTime, maxTime, use24Hour) {
        val initial = clampLumenTime(value ?: LumenTimeSelection(0, 0), minTime, maxTime)
        val state = rememberTimePickerState(initial.hour, initial.minute, use24Hour)
        var inputMode by remember { mutableStateOf(compactHeight) }
        val draft = LumenTimeSelection(state.hour, state.minute)
        val valid = isLumenTimeInBounds(draft, minTime, maxTime)
        LumenOverlayScope {
            AlertDialog(
                onDismissRequest = { visible = false },
                title = {
                    LumenDialogScrim()
                    Text(label)
                },
                text = {
                    Column(
                        modifier = Modifier.verticalScroll(rememberScrollState()),
                        verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)
                    ) {
                        if (inputMode) TimeInput(state = state) else TimePicker(state = state)
                        TextButton(onClick = { inputMode = !inputMode }) {
                            Text(if (inputMode) dialLabel else inputLabel)
                        }
                        if (!valid) Text(
                            rangeErrorLabel,
                            color = LocalLumenTheme.current.colors.ink,
                            modifier = Modifier.semantics { error(rangeErrorLabel); liveRegion = LiveRegionMode.Polite }
                        )
                    }
                },
                confirmButton = {
                    LumenButton(onClick = { onValueChange(draft); visible = false }, enabled = valid) { Text(confirmLabel) }
                },
                dismissButton = { TextButton(onClick = { visible = false }) { Text(dismissLabel) } },
                containerColor = LocalLumenTheme.current.colors.surface,
                tonalElevation = 0.dp
            )
        }
    }
}

/** One host-provided autocomplete result. Values must be unique within the result list. */
data class LumenAutocompleteOption<T : Any>(
    val value: T,
    val label: String,
    val description: String? = null,
    val enabled: Boolean = true
)

/**
 * Searchable selection; the application owns filtering, network requests, and selection policy.
 * The field shows its label above and a leading search icon; results open in an anchored option
 * list as wide as the field, with a check on the selected result.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun <T : Any> LumenAutocomplete(
    label: String,
    query: String,
    onQueryChange: (String) -> Unit,
    options: List<LumenAutocompleteOption<T>>,
    onValueChange: (T) -> Unit,
    modifier: Modifier = Modifier,
    value: T? = null,
    description: String? = null,
    errorMessage: String? = null,
    loading: Boolean = false,
    resultsErrorMessage: String? = null,
    onRetry: (() -> Unit)? = null,
    loadingLabel: String = "Loading results",
    emptyLabel: String = "No results",
    retryLabel: String = "Retry",
    enabled: Boolean = true,
    readOnly: Boolean = false
) {
    require(options.map { it.value }.toSet().size == options.size) { "Autocomplete option values must be unique." }
    val colors = LocalLumenTheme.current.colors
    val list = lumenListSurfaceStyle()
    val cell = rememberLumenFieldCell(lumenFieldLook())
    var expanded by remember { mutableStateOf(false) }
    val editable = enabled && !readOnly
    LaunchedEffect(editable) { if (!editable) expanded = false }

    ExposedDropdownMenuBox(
        expanded = expanded && editable,
        onExpandedChange = { if (editable) expanded = it },
        modifier = modifier.lumenFieldCell(cell)
    ) {
        LumenStackedTextField(
            value = query,
            onValueChange = { if (editable) { onQueryChange(it); expanded = true } },
            modifier = Modifier.fillMaxWidth()
                .menuAnchor(ExposedDropdownMenuAnchorType.PrimaryEditable, editable)
                .semantics { if (errorMessage != null) error(errorMessage) },
            label = label,
            enabled = enabled,
            readOnly = readOnly,
            invalid = errorMessage != null,
            message = lumenFieldSupportingText(description, errorMessage),
            messageIsError = errorMessage != null,
            leadingIcon = { LumenGlyph(LumenChromeIcons.Search, LumenSearchIconSize, colors.inkMuted) },
            cell = cell
        )
        LumenOverlayScope {
            ExposedDropdownMenu(
                expanded = expanded && editable,
                onDismissRequest = { expanded = false },
                modifier = Modifier.heightIn(max = LumenListMaxHeight),
                shape = list.shape,
                containerColor = list.fill,
                tonalElevation = 0.dp,
                shadowElevation = LumenElevation.Raised,
                border = BorderStroke(list.lineWidth, list.line)
            ) {
                // The rows inset inside the anchor-wide frame, as the web list box padding.
                Column(Modifier.fillMaxWidth().padding(horizontal = LumenListSurfacePadding)) {
                    when {
                        loading -> Row(
                            modifier = Modifier.fillMaxWidth().padding(LumenListOptionPadding),
                            horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            LumenSpinner(modifier = Modifier.size(LumenListCheckSize), label = loadingLabel)
                            Text(
                                loadingLabel,
                                modifier = Modifier.clearAndSetSemantics {},
                                color = colors.inkMuted,
                                style = lumenTextStyle(14.sp, lineHeight = 20.sp)
                            )
                        }
                        resultsErrorMessage != null -> {
                            LumenListStatus(resultsErrorMessage)
                            if (onRetry != null) LumenListOption(label = retryLabel, onClick = onRetry)
                        }
                        options.isEmpty() -> LumenListStatus(emptyLabel)
                        else -> options.forEach { option ->
                            LumenListOption(
                                label = option.label,
                                description = option.description,
                                selected = value == option.value,
                                enabled = option.enabled,
                                onClick = {
                                    if (editable && option.enabled && !loading) {
                                        onQueryChange(option.label)
                                        onValueChange(option.value)
                                        expanded = false
                                    }
                                }
                            )
                        }
                    }
                }
            }
        }
    }
}

internal sealed interface LumenNumberDraft {
    data object Empty : LumenNumberDraft
    data object Incomplete : LumenNumberDraft
    data object Invalid : LumenNumberDraft
    data class Valid(val number: BigDecimal) : LumenNumberDraft
}

// Bound input before decimal construction; never interpret grouping or scientific notation.
internal fun parseLumenNumberDraft(value: String, locale: Locale): LumenNumberDraft {
    if (value.isEmpty()) return LumenNumberDraft.Empty
    if (value.length > 128) return LumenNumberDraft.Invalid
    val symbols = DecimalFormatSymbols.getInstance(locale)
    val normalized = StringBuilder(value.length)
    var decimalSeen = false
    var digits = 0
    value.forEachIndexed { index, character ->
        val digit = Character.digit(character, 10)
        when {
            digit >= 0 -> { normalized.append(digit); digits += 1 }
            index == 0 && (character == '-' || character == symbols.minusSign) -> normalized.append('-')
            character == symbols.decimalSeparator && !decimalSeen -> { normalized.append('.'); decimalSeen = true }
            else -> return LumenNumberDraft.Invalid
        }
    }
    if (digits == 0 || normalized.last() == '.') return LumenNumberDraft.Incomplete
    return try {
        LumenNumberDraft.Valid(BigDecimal(normalized.toString()))
    } catch (_: NumberFormatException) {
        LumenNumberDraft.Invalid
    }
}

internal fun validateLumenNumberBounds(min: BigDecimal?, max: BigDecimal?, step: BigDecimal) {
    require(step.signum() > 0) { "step must be positive." }
    require(min == null || max == null || min <= max) { "min must not be greater than max." }
    listOfNotNull(min, max, step).forEach {
        require(it.precision() <= 128 && it.scale() in -128..128 && it.toPlainString().length <= 128) { "Number configuration exceeds 128-digit precision or scale." }
    }
}

internal fun isLumenNumberInBounds(value: BigDecimal, min: BigDecimal?, max: BigDecimal?): Boolean =
    (min == null || value >= min) && (max == null || value <= max)

internal fun stepLumenNumber(
    draft: LumenNumberDraft,
    direction: Int,
    min: BigDecimal?,
    max: BigDecimal?,
    step: BigDecimal
): BigDecimal? {
    val start = when (draft) {
        is LumenNumberDraft.Valid -> draft.number
        LumenNumberDraft.Empty -> min ?: max?.takeIf { it.signum() < 0 } ?: BigDecimal.ZERO
        else -> return null
    }
    val result = start.add(step.multiply(BigDecimal.valueOf(direction.toLong())))
    val bounded = result.max(min ?: result).min(max ?: result)
    return bounded.takeIf { it.toPlainString().length <= 128 }
}

internal fun formatLumenNumber(value: BigDecimal, locale: Locale): String {
    val symbols = DecimalFormatSymbols.getInstance(locale)
    return buildString {
        value.stripTrailingZeros().toPlainString().forEach { character ->
            append(when (character) {
                '.' -> symbols.decimalSeparator
                '-' -> symbols.minusSign
                else -> (symbols.zeroDigit.code + (character - '0')).toChar()
            })
        }
    }
}

/** Exact decimal entry with a host-owned raw draft and localized, ungrouped display. */
@Composable
fun LumenNumberField(
    label: String,
    value: String,
    onValueChange: (String) -> Unit,
    modifier: Modifier = Modifier,
    min: BigDecimal? = null,
    max: BigDecimal? = null,
    step: BigDecimal = BigDecimal.ONE,
    locale: Locale = LocalLocale.current.platformLocale,
    description: String? = null,
    errorMessage: String? = null,
    invalidNumberLabel: String = "Enter a valid number",
    outOfRangeLabel: String = "Enter a number within the allowed range",
    incrementLabel: String = "Increase value",
    decrementLabel: String = "Decrease value",
    showStepper: Boolean = true,
    enabled: Boolean = true,
    readOnly: Boolean = false
) {
    validateLumenNumberBounds(min, max, step)
    val draft = remember(value, locale) { parseLumenNumberDraft(value, locale) }
    val validationError = when (draft) {
        LumenNumberDraft.Invalid, LumenNumberDraft.Incomplete -> invalidNumberLabel
        is LumenNumberDraft.Valid -> if (isLumenNumberInBounds(draft.number, min, max)) null else outOfRangeLabel
        LumenNumberDraft.Empty -> null
    }
    val editable = enabled && !readOnly
    val message = errorMessage ?: validationError
    val decrease = stepLumenNumber(draft, -1, min, max, step)
    val increase = stepLumenNumber(draft, 1, min, max, step)
    val current = (draft as? LumenNumberDraft.Valid)?.number
    val look = lumenFieldLook()
    val cell = rememberLumenFieldCell(look)
    val field: @Composable (Modifier, Boolean) -> Unit = { fieldModifier, labelInside ->
        LumenStackedTextField(
            value = value,
            onValueChange = { if (editable) onValueChange(it) },
            modifier = fieldModifier.semantics { if (message != null) error(message) },
            label = if (labelInside) label else null,
            accessibleName = if (labelInside) null else label,
            enabled = enabled,
            readOnly = readOnly,
            invalid = message != null,
            message = lumenFieldSupportingText(description, message),
            messageIsError = message != null,
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
            cell = cell
        )
    }
    if (!showStepper) {
        field(modifier.fillMaxWidth().lumenFieldCell(cell), true)
        return
    }
    // The stepper sits in the field row as two bordered icon buttons beside the container; the
    // visible label is drawn above the row and the field keeps the label as its accessible name.
    // An inside label belongs to the field alone, and the taller field centers its buttons.
    val stepperModifier = if (look.labelInside) Modifier.padding(top = LumenSpacing.Xs) else Modifier
    val row: @Composable (Modifier) -> Unit = { rowModifier ->
        Row(rowModifier, horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm), verticalAlignment = Alignment.Top) {
            field(Modifier.weight(1f), look.labelInside)
            LumenIconButton(
                name = LumenChromeIcons.Minus,
                modifier = stepperModifier,
                size = LumenControlSize.Lg,
                intent = if (look.cell) LumenButtonIntent.Quiet else LumenButtonIntent.Outline,
                contentDescription = decrementLabel,
                enabled = editable && decrease != null && (current == null || decrease.compareTo(current) != 0),
                onClick = { if (editable && decrease != null) onValueChange(formatLumenNumber(decrease, locale)) }
            )
            LumenIconButton(
                name = LumenChromeIcons.Plus,
                modifier = stepperModifier,
                size = LumenControlSize.Lg,
                intent = if (look.cell) LumenButtonIntent.Quiet else LumenButtonIntent.Outline,
                contentDescription = incrementLabel,
                enabled = editable && increase != null && (current == null || increase.compareTo(current) != 0),
                onClick = { if (editable && increase != null) onValueChange(formatLumenNumber(increase, locale)) }
            )
        }
    }
    if (look.labelInside) {
        row(modifier.lumenFieldCell(cell))
    } else {
        LumenTriggerFieldStack(label = label, look = look, modifier = modifier, hidesLabel = true) { row(Modifier) }
    }
}
