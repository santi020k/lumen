package com.santi020k.lumen

import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.error
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextRange
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

enum class LumenMentionsStatus { Ready, Loading, Error }
data class LumenMentionsLabels(
    val suggestions: String = "Mention suggestions", val empty: String = "No matching mentions",
    val loading: String = "Loading suggestions", val error: String = "Unable to load suggestions",
    val invalid: String = "Invalid text selection", val readOnly: String = "Read-only"
)

/** Atomic UTF-16 text/selection updates. Native composing text is never replaced by a host update. */
@Composable
fun LumenMentions(
    label: String, value: LumenMentionsValue, onValueChange: (LumenMentionsValue) -> Unit,
    options: List<LumenMentionOption>, modifier: Modifier = Modifier, trigger: String = "@",
    enabled: Boolean = true, readOnly: Boolean = false, status: LumenMentionsStatus = LumenMentionsStatus.Ready,
    labels: LumenMentionsLabels = LumenMentionsLabels()
) {
    val disabled = !enabled
    val valid = isLumenMentionsSelectionValid(value)
    var focused by remember { mutableStateOf(false) }
    var dismissed by remember { mutableStateOf<LumenMentionsValue?>(null) }
    var activeId by remember { mutableStateOf<String?>(null) }
    val editable = !disabled && !readOnly
    val nativeValue = rememberLumenControlledField(
        value.text,
        selection = if (valid) TextRange(value.selection.start, value.selection.end) else null,
        deferDuringComposition = true
    ) { text, range ->
        if (editable) {
            dismissed = null
            onValueChange(LumenMentionsValue(text, LumenMentionsSelection(range.min, range.max)))
        }
    }
    val query = if (valid && editable && focused && nativeValue.composition == null && status == LumenMentionsStatus.Ready &&
        dismissed != value && nativeValue.text.toString() == value.text && nativeValue.selection ==
        TextRange(value.selection.start, value.selection.end)) resolveLumenMentionQuery(value, trigger) else null
    val matches = filterLumenMentionOptions(options, query)
    val enabled = matches.filterNot { it.disabled }
    val active = enabled.firstOrNull { it.id == activeId } ?: enabled.firstOrNull()
    fun insert(id: String) {
        if (!valid || !editable || nativeValue.composition != null || status != LumenMentionsStatus.Ready) return
        if (nativeValue.text.toString() != value.text || nativeValue.selection != TextRange(value.selection.start, value.selection.end)) return
        val current = filterLumenMentionOptions(options, resolveLumenMentionQuery(value, trigger)).firstOrNull { it.id == id }
            ?: return
        insertLumenMention(value, current, trigger)?.let(onValueChange)
    }
    val colors = LocalLumenTheme.current.colors
    val look = lumenFieldLook()
    val cell = rememberLumenFieldCell(look)
    val frame = lumenFieldFrame(look)
    val chrome = lumenFieldChrome(colors, enabled = !disabled, readOnly = readOnly, invalid = !valid, focused = focused,
        restBorderWidth = frame.restBorderWidth, look = look)
    val valueTop = with(LocalDensity.current) { lumenInsideValueTop(singleLine = false) }
    LumenFieldStateReport(cell, focused = !disabled && focused, invalid = !valid, muted = !editable)
    LumenTriggerFieldStack(
        label = label,
        look = look,
        modifier = modifier.fillMaxWidth().lumenFieldCell(cell),
        below = {
            if (!valid) LumenFieldMessage(labels.invalid, isError = true)
            when (status) {
                LumenMentionsStatus.Loading -> LumenFieldMessage(labels.loading, isError = false)
                LumenMentionsStatus.Error -> LumenFieldMessage(labels.error, isError = true)
                LumenMentionsStatus.Ready -> Unit
            }
            if (query != null) {
                LumenListSurface {
                    if (matches.isEmpty()) {
                        LumenListStatus(labels.empty, announce = false)
                    } else {
                        LumenListSectionHeader(labels.suggestions)
                        matches.forEach { option ->
                            LumenListOption(
                                label = option.label,
                                onClick = { insert(option.id) },
                                enabled = !option.disabled,
                                highlighted = option.id == active?.id
                            )
                        }
                    }
                }
            }
        }
    ) {
        BasicTextField(
            state = nativeValue, enabled = !disabled, readOnly = readOnly,
            textStyle = lumenTextStyle(16.sp, lineHeight = 24.sp).copy(color = chrome.text),
            cursorBrush = SolidColor(if (valid) colors.brand else colors.danger),
            modifier = Modifier.fillMaxWidth().heightIn(min = 120.dp)
                .lumenFieldChrome(chrome, frame)
                .padding(
                    start = look.horizontalPadding,
                    top = if (look.labelInside) valueTop else LumenSpacing.Md,
                    end = look.horizontalPadding,
                    bottom = if (look.labelInside) LumenInsideLabelInset else LumenSpacing.Md
                )
                .semantics { contentDescription = if (readOnly) "$label, ${labels.readOnly}" else label
                    if (!valid) error(labels.invalid) }
                .onFocusChanged {
                    if (it.isFocused && !focused) dismissed = null
                    focused = it.isFocused
                }
                .onPreviewKeyEvent { event ->
                    if (event.type != KeyEventType.KeyDown || query == null) false
                    else when (event.key) {
                        Key.Escape -> { dismissed = value; true }
                        Key.Enter -> { active?.let { insert(it.id) }; active != null }
                        Key.DirectionDown, Key.DirectionUp -> {
                            if (enabled.isEmpty()) false else {
                                val index = enabled.indexOfFirst { it.id == active?.id }
                                val delta = if (event.key == Key.DirectionDown) 1 else -1
                                activeId = enabled[(index + delta + enabled.size) % enabled.size].id
                                true
                            }
                        }
                        Key.MoveHome -> { activeId = enabled.firstOrNull()?.id; enabled.isNotEmpty() }
                        Key.MoveEnd -> { activeId = enabled.lastOrNull()?.id; enabled.isNotEmpty() }
                        else -> false
                    }
                }
        )
    }
}
