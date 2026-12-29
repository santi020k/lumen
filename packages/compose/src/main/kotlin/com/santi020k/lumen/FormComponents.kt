package com.santi020k.lumen

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.input.InputTransformation
import androidx.compose.foundation.text.input.KeyboardActionHandler
import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.foundation.text.input.clearText
import androidx.compose.material3.DatePicker
import androidx.compose.material3.DatePickerDialog
import androidx.compose.material3.DateRangePicker
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.SelectableDates
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.rememberDatePickerState
import androidx.compose.material3.rememberDateRangePickerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.layout
import androidx.compose.ui.platform.LocalLocale
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.error
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.offset
import androidx.compose.ui.unit.sp
import java.text.DateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone
import kotlin.math.roundToInt

data class LumenSearchFieldState(val showClearAction: Boolean) {
    companion object {
        fun resolve(value: String, enabled: Boolean): LumenSearchFieldState = LumenSearchFieldState(
            showClearAction = enabled && value.isNotEmpty()
        )
    }
}

/** The colors of an unchecked switch. */
internal data class LumenSwitchUncheckedPalette(val thumb: Color, val track: Color, val border: Color)

/**
 * The unchecked switch rests on surface-strong with its thumb and edge in muted ink, so both stand
 * out at 3:1 or more in every theme (WCAG 1.4.11).
 */
internal fun lumenSwitchUncheckedPalette(colors: LumenColorPalette): LumenSwitchUncheckedPalette =
    LumenSwitchUncheckedPalette(thumb = colors.inkMuted, track = colors.surfaceStrong, border = colors.inkMuted)

/**
 * A labeled switch row with one toggle target.
 *
 * TalkBack reads the visible [label] and [description] once. With [showLabel] off, [label] stays
 * the row's accessible name.
 *
 * Pass localized [onLabel] and [offLabel] to expose the current state as text. TalkBack then
 * announces each change while the row keeps focus; without them, it reads the platform's own
 * on/off wording on focus but stays silent when the switch changes.
 *
 * [appearance] changes only how the switch is drawn: [LumenToggleAppearance.Compact] draws a smaller
 * switch beside a regular-weight label, and [LumenToggleAppearance.Icon] marks the thumb with a check
 * or an x, so the state doesn't rely on color alone. The row stays at least 48 dp tall.
 */
@Composable
fun LumenToggle(
    label: String,
    checked: Boolean,
    onCheckedChange: (Boolean) -> Unit,
    modifier: Modifier = Modifier,
    description: String? = null,
    showLabel: Boolean = true,
    enabled: Boolean = true,
    onLabel: String? = null,
    offLabel: String? = null,
    appearance: LumenToggleAppearance = LumenToggleAppearance.Standard
) {
    val colors = LocalLumenTheme.current.colors
    val widthModifier = if (showLabel) Modifier.fillMaxWidth() else Modifier
    val stateLabel = if (checked) onLabel else offLabel
    val unchecked = lumenSwitchUncheckedPalette(colors)
    val compact = appearance == LumenToggleAppearance.Compact

    Row(
        modifier = modifier
            .then(widthModifier)
            .heightIn(min = if (compact) LumenMinTouchTarget else LumenButtonMetrics.resolve(LumenControlSize.Md).minHeight)
            .toggleable(
                value = checked,
                enabled = enabled,
                role = Role.Switch,
                onValueChange = onCheckedChange
            )
            .semantics(mergeDescendants = true) {
                // A visible label already names the row through its merged Text; repeating it as a
                // content description makes TalkBack read the label twice.
                if (!showLabel) contentDescription = label
                if (stateLabel != null) stateDescription = stateLabel
            },
        horizontalArrangement = Arrangement.spacedBy(if (compact) LumenSpacing.Md else LumenSpacing.Lg),
        verticalAlignment = Alignment.CenterVertically
    ) {
        if (showLabel) {
            Column(
                modifier = Modifier.weight(1f),
                verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)
            ) {
                Text(
                    text = label,
                    color = colors.ink,
                    style = if (compact) {
                        MaterialTheme.typography.bodyMedium
                    } else {
                        MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.SemiBold)
                    }
                )
                if (description != null) {
                    Text(text = description, color = colors.inkMuted, style = MaterialTheme.typography.bodySmall)
                }
            }
        }
        Switch(
            checked = checked,
            onCheckedChange = null,
            modifier = Modifier
                .clearAndSetSemantics {}
                .then(if (compact) Modifier.lumenScaledLayout(LumenCompactSwitchScale) else Modifier),
            thumbContent = if (appearance == LumenToggleAppearance.Icon) {
                {
                    LumenGlyph(
                        if (checked) LumenChromeIcons.Check else LumenChromeIcons.X,
                        SwitchDefaults.IconSize,
                        if (checked) colors.brandSolid else unchecked.track
                    )
                }
            } else {
                null
            },
            enabled = enabled,
            colors = SwitchDefaults.colors(
                checkedThumbColor = colors.onBrand,
                checkedTrackColor = colors.brandSolid,
                uncheckedThumbColor = unchecked.thumb,
                uncheckedTrackColor = unchecked.track,
                uncheckedBorderColor = unchecked.border
            )
        )
    }
}

/** The compact switch draws at three quarters of Material's 52 × 32 dp. */
internal const val LumenCompactSwitchScale: Float = 0.75f

/** Draws and measures the content at [scale], so the scaled control takes only its drawn size. */
private fun Modifier.lumenScaledLayout(scale: Float): Modifier = layout { measurable, constraints ->
    val placeable = measurable.measure(constraints)
    val width = (placeable.width * scale).roundToInt()
    val height = (placeable.height * scale).roundToInt()
    layout(width, height) {
        placeable.placeWithLayer((width - placeable.width) / 2, (height - placeable.height) / 2) {
            scaleX = scale
            scaleY = scale
        }
    }
}

/**
 * One settings row: an optional leading [graphic], a 15 sp semibold ink [title] over a 13 sp
 * muted [description], and an optional trailing [control]. Lumen icons and text in [graphic] take
 * soft ink unless they set their own color. Stack rows inside a framed group with hairlines between
 * them, as the web settings list does.
 *
 * An [onClick] makes the whole row one navigation button, named by its content, with a trailing
 * chevron that mirrors in right-to-left layouts, a muted pressed fill and a brand focus ring. The
 * fill reaches 12 dp past the content on each side, so the text never touches its edge. A navigation
 * row's [control] should show a value, such as the current choice, rather than another control.
 */
@Composable
fun LumenSettingsRow(
    title: String,
    modifier: Modifier = Modifier,
    description: String? = null,
    graphic: (@Composable () -> Unit)? = null,
    onClick: (() -> Unit)? = null,
    control: (@Composable () -> Unit)? = null
) {
    val colors = LocalLumenTheme.current.colors
    val shape = lumenScopedShape(LumenSurfaceRadius.Md)
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val focused by interaction.collectIsFocusedAsState()
    val action = if (onClick == null) {
        Modifier
    } else {
        Modifier
            .lumenHorizontalOutset(LumenSettingsRowActionOutset)
            .clickable(interactionSource = interaction, indication = null, role = Role.Button, onClick = onClick)
            .background(lumenQuietFill(colors, selected = false, pressed = pressed), shape)
            .lumenFocusRing(focused, colors.brand, shape)
            .padding(horizontal = LumenSettingsRowActionOutset)
    }

    Row(
        modifier = modifier
            .fillMaxWidth()
            .heightIn(min = LumenSettingsRowMinHeight)
            .then(action)
            .padding(vertical = LumenSpacing.Md),
        horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Lg),
        verticalAlignment = Alignment.CenterVertically
    ) {
        // The web settings row draws its leading graphic in soft ink.
        if (graphic != null) LumenTintedSlot(colors.inkSoft, graphic)
        Column(
            modifier = Modifier.weight(1f),
            verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)
        ) {
            Text(
                text = title,
                color = colors.ink,
                style = lumenTextStyle(15.sp, LumenTypography.SemiboldWeight, 21.sp)
            )
            if (description != null) {
                Text(text = description, color = colors.inkMuted, style = lumenTextStyle(13.sp, lineHeight = 19.sp))
            }
        }
        control?.invoke()
        if (onClick != null) {
            LumenGlyph(LumenChromeIcons.ChevronRight, LumenSettingsRowChevronSize, colors.inkMuted, mirrored = lumenIsRtl())
        }
    }
}

/** A settings row is at least 56 dp tall, as the web's 3.5 rem. */
internal val LumenSettingsRowMinHeight: Dp = 56.dp

/** A navigation row's trailing chevron. */
internal val LumenSettingsRowChevronSize: Dp = 16.dp

/** How far a navigation row's pressed fill and focus ring reach past its content on each side. */
internal val LumenSettingsRowActionOutset: Dp = LumenSpacing.Md

/**
 * Widens the following modifiers by [outset] on each side without changing this node's size, as a
 * negative inline margin does on the web; pair it with an equal inner horizontal padding.
 */
internal fun Modifier.lumenHorizontalOutset(outset: Dp): Modifier = layout { measurable, constraints ->
    val extra = outset.roundToPx()
    val placeable = measurable.measure(constraints.offset(horizontal = extra * 2))
    val width = (placeable.width - extra * 2).coerceIn(constraints.minWidth, constraints.maxWidth)
    layout(width, placeable.height) { placeable.placeRelative(-extra, 0) }
}

/**
 * A search field: [prompt] shows as the placeholder and stays the field's accessible name once it
 * has text. A leading search icon (or [graphic]) and a trailing x clear action sit inside the
 * field chrome; [clearLabel] names the clear action.
 */
@Composable
fun LumenSearchField(
    value: String,
    onValueChange: (String) -> Unit,
    modifier: Modifier = Modifier,
    prompt: String = stringResource(R.string.lumen_search),
    clearLabel: String = stringResource(R.string.lumen_clear_search),
    enabled: Boolean = true,
    graphic: (@Composable () -> Unit)? = null
) {
    val colors = LocalLumenTheme.current.colors
    val searchState = LumenSearchFieldState.resolve(value, enabled)
    val trailingIcon: (@Composable () -> Unit)? = if (searchState.showClearAction) {
        { LumenGhostIconButton(name = LumenChromeIcons.X, contentDescription = clearLabel, onClick = { onValueChange("") }) }
    } else {
        null
    }

    LumenStackedTextField(
        value = value,
        onValueChange = onValueChange,
        modifier = modifier.fillMaxWidth(),
        label = null,
        enabled = enabled,
        placeholder = prompt,
        accessibleName = prompt,
        minHeight = LumenButtonMetrics.resolve(LumenControlSize.Md).minHeight,
        leadingIcon = graphic ?: { LumenGlyph(LumenChromeIcons.Search, LumenSearchIconSize, colors.inkMuted) },
        trailingIcon = trailingIcon
    )
}

/** A single-line search editor. Observe [TextFieldState.text] with snapshotFlow for remote search. */
@Composable
fun LumenSearchField(
    state: TextFieldState,
    modifier: Modifier = Modifier,
    prompt: String = stringResource(R.string.lumen_search),
    clearLabel: String = stringResource(R.string.lumen_clear_search),
    enabled: Boolean = true,
    inputTransformation: InputTransformation? = null,
    keyboardOptions: KeyboardOptions = KeyboardOptions.Default,
    onKeyboardAction: KeyboardActionHandler? = null,
    graphic: (@Composable () -> Unit)? = null
) {
    val colors = LocalLumenTheme.current.colors
    LumenStackedTextField(
        state = state,
        modifier = modifier.fillMaxWidth(),
        label = null,
        enabled = enabled,
        placeholder = prompt,
        accessibleName = prompt,
        inputTransformation = inputTransformation,
        keyboardOptions = keyboardOptions,
        onKeyboardAction = onKeyboardAction,
        leadingIcon = graphic ?: { LumenGlyph(LumenChromeIcons.Search, LumenSearchIconSize, colors.inkMuted) },
        trailingIcon = if (enabled && state.text.isNotEmpty()) {
            { LumenGhostIconButton(name = LumenChromeIcons.X, contentDescription = clearLabel, onClick = { state.clearText() }) }
        } else null
    )
}

/** The leading search icon of search and autocomplete fields. */
internal val LumenSearchIconSize = 16.dp

data class LumenDateRangeSelection(
    val startDateMillis: Long?,
    val endDateMillis: Long?
)

internal fun clampLumenDateMillis(value: Long, minDateMillis: Long?, maxDateMillis: Long?): Long =
    value.coerceIn(
        minimumValue = minDateMillis ?: Long.MIN_VALUE,
        maximumValue = maxDateMillis ?: Long.MAX_VALUE
    )

internal fun validateLumenDateBounds(minDateMillis: Long?, maxDateMillis: Long?) {
    require(minDateMillis == null || maxDateMillis == null || minDateMillis <= maxDateMillis) {
        "minDateMillis must not be greater than maxDateMillis."
    }
}

internal fun formatLumenDateMillis(value: Long?, locale: Locale): String? {
    if (value == null) return null

    return DateFormat.getDateInstance(DateFormat.MEDIUM, locale).run {
        timeZone = TimeZone.getTimeZone("UTC")
        format(Date(value))
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun rememberLumenSelectableDates(
    minDateMillis: Long?,
    maxDateMillis: Long?
): SelectableDates = remember(minDateMillis, maxDateMillis) {
    object : SelectableDates {
        override fun isSelectableDate(utcTimeMillis: Long): Boolean =
            (minDateMillis == null || utcTimeMillis >= minDateMillis) &&
                (maxDateMillis == null || utcTimeMillis <= maxDateMillis)
    }
}

/** A date trigger uses the select field chrome with a trailing calendar, as the web date picker. */
@Composable
private fun LumenDateFieldLayout(
    label: String,
    value: String,
    placeholder: Boolean,
    expanded: Boolean,
    onClick: () -> Unit,
    modifier: Modifier,
    description: String?,
    errorMessage: String?,
    enabled: Boolean
) {
    val colors = LocalLumenTheme.current.colors
    val look = lumenFieldLook()
    val cell = rememberLumenFieldCell(look)
    val supportingText = errorMessage ?: description

    LumenTriggerFieldStack(
        label = label,
        look = look,
        modifier = modifier.lumenFieldCell(cell).semantics {
            if (errorMessage != null) error(errorMessage)
        },
        below = if (supportingText == null) {
            null
        } else {
            {
                Text(
                    text = supportingText,
                    color = if (errorMessage == null) colors.inkMuted else lumenStatusTextColor(colors.danger),
                    style = MaterialTheme.typography.bodySmall
                )
            }
        }
    ) {
        LumenFieldTrigger(
            text = value,
            trailingIcon = LumenChromeIcons.Calendar,
            placeholder = placeholder,
            expanded = expanded,
            enabled = enabled,
            invalid = errorMessage != null,
            labelInside = look.labelInside,
            cell = cell,
            onClick = onClick,
            modifier = Modifier.semantics {
                contentDescription = "$label: $value"
                if (errorMessage != null) error(errorMessage)
            }
        )
    }
}

/** Material-native date selection with controlled UTC milliseconds and Lumen field context. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun LumenDateField(
    label: String,
    value: Long?,
    onValueChange: (Long) -> Unit,
    modifier: Modifier = Modifier,
    minDateMillis: Long? = null,
    maxDateMillis: Long? = null,
    description: String? = null,
    errorMessage: String? = null,
    placeholder: String = "Choose a date",
    confirmLabel: String = "Confirm",
    dismissLabel: String = "Cancel",
    enabled: Boolean = true
) {
    validateLumenDateBounds(minDateMillis, maxDateMillis)

    var dialogVisible by remember { mutableStateOf(false) }
    val selectableDates = rememberLumenSelectableDates(minDateMillis, maxDateMillis)

    LaunchedEffect(enabled) {
        if (!enabled) dialogVisible = false
    }

    val displayValue = formatLumenDateMillis(value, LocalLocale.current.platformLocale)

    LumenDateFieldLayout(
        label = label,
        value = displayValue ?: placeholder,
        placeholder = displayValue == null,
        expanded = dialogVisible && enabled,
        onClick = { dialogVisible = true },
        modifier = modifier,
        description = description,
        errorMessage = errorMessage,
        enabled = enabled
    )

    if (dialogVisible && enabled) {
        val state = rememberDatePickerState(
            initialSelectedDateMillis = value?.let {
                clampLumenDateMillis(it, minDateMillis, maxDateMillis)
            },
            selectableDates = selectableDates
        )

        LumenOverlayScope {
            DatePickerDialog(
                onDismissRequest = { dialogVisible = false },
                confirmButton = {
                    TextButton(
                        onClick = {
                            state.selectedDateMillis?.let(onValueChange)
                            dialogVisible = false
                        },
                        enabled = state.selectedDateMillis != null
                    ) {
                        Text(confirmLabel)
                    }
                },
                dismissButton = {
                    TextButton(onClick = { dialogVisible = false }) {
                        Text(dismissLabel)
                    }
                }
            ) {
                LumenDialogScrim()
                DatePicker(state = state, title = { Text(label) })
            }
        }
    }
}

/** Material-native inclusive date-range selection with controlled UTC milliseconds. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun LumenDateRangeField(
    label: String,
    value: LumenDateRangeSelection,
    onValueChange: (LumenDateRangeSelection) -> Unit,
    modifier: Modifier = Modifier,
    minDateMillis: Long? = null,
    maxDateMillis: Long? = null,
    description: String? = null,
    errorMessage: String? = null,
    placeholder: String = "Choose a date range",
    confirmLabel: String = "Confirm",
    dismissLabel: String = "Cancel",
    enabled: Boolean = true
) {
    validateLumenDateBounds(minDateMillis, maxDateMillis)

    var dialogVisible by remember { mutableStateOf(false) }
    val selectableDates = rememberLumenSelectableDates(minDateMillis, maxDateMillis)
    val locale = LocalLocale.current.platformLocale
    val start = formatLumenDateMillis(value.startDateMillis, locale)
    val end = formatLumenDateMillis(value.endDateMillis, locale)
    val displayValue = if (start != null && end != null) "$start – $end" else placeholder

    LaunchedEffect(enabled) {
        if (!enabled) dialogVisible = false
    }

    LumenDateFieldLayout(
        label = label,
        value = displayValue,
        placeholder = start == null || end == null,
        expanded = dialogVisible && enabled,
        onClick = { dialogVisible = true },
        modifier = modifier,
        description = description,
        errorMessage = errorMessage,
        enabled = enabled
    )

    if (dialogVisible && enabled) {
        val initialStart = value.startDateMillis?.let {
            clampLumenDateMillis(it, minDateMillis, maxDateMillis)
        }
        val initialEnd = value.endDateMillis?.let {
            clampLumenDateMillis(it, minDateMillis, maxDateMillis)
        }?.takeIf { initialStart != null && it >= initialStart }
        val state = rememberDateRangePickerState(
            initialSelectedStartDateMillis = initialStart,
            initialSelectedEndDateMillis = initialEnd,
            selectableDates = selectableDates
        )

        LumenOverlayScope {
            DatePickerDialog(
                onDismissRequest = { dialogVisible = false },
                confirmButton = {
                    TextButton(
                        onClick = {
                            onValueChange(
                                LumenDateRangeSelection(
                                    startDateMillis = state.selectedStartDateMillis,
                                    endDateMillis = state.selectedEndDateMillis
                                )
                            )
                            dialogVisible = false
                        },
                        enabled = state.selectedStartDateMillis != null && state.selectedEndDateMillis != null
                    ) {
                        Text(confirmLabel)
                    }
                },
                dismissButton = {
                    TextButton(onClick = { dialogVisible = false }) {
                        Text(dismissLabel)
                    }
                }
            ) {
                LumenDialogScrim()
                DateRangePicker(state = state, title = { Text(label) })
            }
        }
    }
}
