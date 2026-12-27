// cspell:words tnum
package com.santi020k.lumen

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicSecureTextField
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.input.InputTransformation
import androidx.compose.foundation.text.input.TextFieldDecorator
import androidx.compose.foundation.text.input.TextFieldLineLimits
import androidx.compose.foundation.text.input.TextObfuscationMode
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.autofill.ContentType
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentType
import androidx.compose.ui.semantics.error
import androidx.compose.ui.semantics.maxTextLength
import androidx.compose.ui.semantics.password
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/** Password entry with platform autofill hints; visibility is transient and never saved. */
@Composable
fun LumenPasswordField(
    label: String,
    value: String,
    onValueChange: (String) -> Unit,
    modifier: Modifier = Modifier,
    description: String? = null,
    errorMessage: String? = null,
    showLabel: String = "Show password",
    hideLabel: String = "Hide password",
    newPassword: Boolean = false,
    onSubmit: (() -> Unit)? = null,
    enabled: Boolean = true,
    readOnly: Boolean = false
) {
    var revealed by remember { mutableStateOf(false) }
    val editable = enabled && !readOnly
    LaunchedEffect(editable) { if (!editable) revealed = false }
    val state = rememberLumenControlledField(value) { text, _ -> if (editable) onValueChange(text) }
    LumenStackedTextField(
        state = state,
        modifier = modifier.onFocusChanged { if (!it.isFocused) revealed = false }.semantics {
            contentType = if (newPassword) ContentType.NewPassword else ContentType.Password
            password()
            if (errorMessage != null) error(errorMessage)
        },
        label = label,
        enabled = enabled,
        readOnly = readOnly,
        invalid = errorMessage != null,
        message = lumenFieldSupportingText(description, errorMessage),
        messageIsError = errorMessage != null,
        obfuscation = if (revealed && editable) TextObfuscationMode.Visible else TextObfuscationMode.Hidden,
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password, imeAction = ImeAction.Done),
        onKeyboardAction = { if (editable) onSubmit?.invoke() },
        trailingIcon = {
            LumenIconButton(
                name = if (revealed && editable) LumenChromeIcons.EyeOff else LumenChromeIcons.Eye,
                size = LumenControlSize.Lg,
                contentDescription = if (revealed && editable) hideLabel else showLabel,
                enabled = editable,
                onClick = { if (editable) revealed = !revealed }
            )
        }
    )
}

// One native input preserves selection, paste, backspace, keyboard, and autofill behavior.
internal fun normalizeLumenOtp(proposal: String, length: Int): String? {
    require(length in 1..12) { "OTP length must be between 1 and 12." }
    if (proposal.length > 128) return null
    val digits = StringBuilder(length)
    for (character in proposal) {
        val digit = Character.digit(character, 10)
        when {
            digit >= 0 -> if (digits.length < length) digits.append(digit) else return null
            character.isWhitespace() || character == '-' -> Unit
            else -> return null
        }
    }
    return digits.toString()
}

/** The widest a one-time code cell grows. */
internal val LumenOtpCellMaxWidth: Dp = 40.dp

/** The minimum height of a one-time code cell. */
internal val LumenOtpCellMinHeight: Dp = 44.dp

/** The gap between one-time code cells. */
internal val LumenOtpCellGap: Dp = 6.dp

/** The dash between the two halves of a six- or eight-digit code. */
internal val LumenOtpDashWidth: Dp = 8.dp
internal val LumenOtpDashHeight: Dp = 2.dp
internal const val LumenOtpDashOpacity: Float = 0.6f

/** Six- and eight-digit codes read as two equal groups, as on the web; other lengths stay whole. */
internal fun lumenOtpGroups(length: Int): List<Int> = when (length) {
    6 -> listOf(3, 3)
    8 -> listOf(4, 4)
    else -> listOf(length)
}

/** The natural width of a code row: full-width cells, the gaps between every item, and the dash. */
internal fun lumenOtpRowMaxWidth(length: Int): Dp {
    val groups = lumenOtpGroups(length)
    val dashes = groups.size - 1
    val items = length + dashes
    return LumenOtpCellMaxWidth * length + LumenOtpDashWidth * dashes + LumenOtpCellGap * (items - 1).coerceAtLeast(0)
}

/**
 * The cell that takes the next digit: shown only while the enabled field has focus. A complete
 * code keeps its last cell active.
 */
internal fun lumenOtpActiveCell(filled: Int, length: Int, focused: Boolean, enabled: Boolean): Int? =
    if (!focused || !enabled || length <= 0) null else filled.coerceIn(0, length - 1)

/**
 * The edge of one code cell; [halo] is transparent unless the cell is active. An opt-in field look
 * replaces the surface [fill], an underlined cell draws a bottom [line] instead of its border, and an
 * inset cell draws a [well] inside its edge.
 */
@Immutable
internal data class LumenOtpCellChrome(
    val border: Color,
    val halo: Color,
    val raised: Boolean,
    val fill: Color? = null,
    val line: Color = Color.Transparent,
    val lineWidth: Dp = 0.dp,
    val well: Boolean = false
)

/**
 * Web code cells: a line edge on the small shadow, a danger-mixed edge when invalid, and a brand
 * edge with a brand halo on the active cell, which wins over the invalid edge as on the web.
 *
 * Every [variant] keeps an edge, a line or a tint on each cell, so the number of characters stays
 * visible. Soft cells rest on their tint and take their edge back for the active cell, an error or
 * [increasedContrast].
 */
internal fun lumenOtpCellChrome(
    colors: LumenColorPalette,
    active: Boolean,
    invalid: Boolean,
    variant: LumenFieldVariant = LumenFieldVariant.Outline,
    increasedContrast: Boolean = false
): LumenOtpCellChrome {
    val box = when {
        active -> LumenOtpCellChrome(colors.brand, colors.brand.copy(alpha = LumenControlMetrics.FocusHaloOpacity), raised = false)
        invalid -> LumenOtpCellChrome(lumenColorMix(colors.danger, colors.line, LumenColorMix.InvalidBorder), Color.Transparent, raised = true)
        else -> LumenOtpCellChrome(colors.line, Color.Transparent, raised = true)
    }
    if (variant == LumenFieldVariant.Outline) return box

    val edge = if (active || invalid) box.border else lumenFieldEdgeColor(colors)
    return when (variant) {
        LumenFieldVariant.Underline -> LumenOtpCellChrome(
            border = Color.Transparent,
            halo = Color.Transparent,
            raised = false,
            fill = Color.Transparent,
            line = edge,
            lineWidth = if (active) LumenFieldFocusLineWidth else LumenFieldLineWidth
        )
        LumenFieldVariant.Filled -> box.copy(border = edge, raised = false, fill = lumenFieldFillColor(colors))
        LumenFieldVariant.Soft -> box.copy(
            border = if (active || invalid || increasedContrast) edge else Color.Transparent,
            raised = false,
            fill = lumenFieldSoftColor(colors)
        )
        LumenFieldVariant.Inset -> box.copy(border = edge, raised = false, fill = lumenFieldInsetColor(colors), well = true)
        else -> box.copy(border = edge, raised = false, fill = colors.surfaceMuted)
    }
}

/** The character a filled cell shows: the digit, or a bullet while [masked]. */
internal fun lumenOtpCellText(value: String, index: Int, masked: Boolean): String =
    value.getOrNull(index)?.let { if (masked) "\u2022" else it.toString() } ?: ""

/**
 * Controlled numeric one-time code input. Verification and submission remain application-owned.
 * One native text input keeps typing, paste, deletion, and one-time-code autofill; it is drawn
 * transparent under decorative segment cells, so the field announces its label, value, and length.
 */
@Composable
fun LumenInputOTP(
    label: String,
    value: String,
    onValueChange: (String) -> Unit,
    modifier: Modifier = Modifier,
    length: Int = 6,
    description: String? = null,
    errorMessage: String? = null,
    masked: Boolean = false,
    onComplete: ((String) -> Unit)? = null,
    enabled: Boolean = true,
    readOnly: Boolean = false
) {
    require(length in 1..12) { "OTP length must be between 1 and 12." }
    require(value.length <= length && value.all { it in '0'..'9' }) { "OTP value must contain at most length ASCII digits." }
    val editable = enabled && !readOnly
    val colors = LocalLumenTheme.current.colors
    val interaction = remember { MutableInteractionSource() }
    val focused by interaction.collectIsFocusedAsState()
    // Each character has its own cell, so the label stays above them in every placement.
    val look = lumenFieldLook(framed = false)
    val cellSlot = rememberLumenFieldCell(look)
    val frame = lumenFieldFrame(look.copy(cell = false))
    val invalid = errorMessage != null
    val activeCell = lumenOtpActiveCell(value.length, length, focused, enabled)
    val message = lumenFieldSupportingText(description, errorMessage)

    val state = rememberLumenControlledField(value) { normalized, _ ->
        if (editable) {
            onValueChange(normalized)
            if (normalized.length == length) onComplete?.invoke(normalized)
        }
    }
    val digits = length
    val normalize = remember(digits) {
        InputTransformation {
            val proposed = asCharSequence().toString()
            val normalized = normalizeLumenOtp(proposed, digits)
            when {
                normalized == null -> revertAllChanges()
                normalized != proposed -> replace(0, this.length, normalized)
            }
        }
    }
    LumenFieldStateReport(cellSlot, focused = false, invalid = false, muted = !editable)
    val field = modifier.lumenFieldCell(cellSlot).semantics {
        contentType = ContentType.SmsOtpCode
        maxTextLength = length
        if (masked) password()
        if (errorMessage != null) error(errorMessage)
    }
    val style = lumenTextStyle(16.sp, lineHeight = 24.sp).copy(color = Color.Transparent)
    val keyboard = KeyboardOptions(keyboardType = KeyboardType.NumberPassword, imeAction = ImeAction.Done)
    val decoration = TextFieldDecorator { innerTextField ->
        LumenFieldStack(
            label = { LumenFieldLabel(label, inside = look.cell) },
            field = {
                Box {
                    // The native input stays composed for focus, IME, paste, and autofill, but draws nothing.
                    Box(Modifier.matchParentSize().alpha(0f)) { innerTextField() }
                    Row(
                        // A bounded row lets the weighted cells share the width even inside a horizontal scroll.
                        modifier = Modifier
                            .widthIn(max = lumenOtpRowMaxWidth(length))
                            .alpha(if (enabled) 1f else LumenControlMetrics.DisabledOpacity)
                            .clearAndSetSemantics {},
                        horizontalArrangement = Arrangement.spacedBy(LumenOtpCellGap),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        var index = 0
                        lumenOtpGroups(length).forEachIndexed { group, size ->
                            if (group > 0) {
                                Box(
                                    Modifier
                                        .size(LumenOtpDashWidth, LumenOtpDashHeight)
                                        .background(colors.inkMuted.copy(alpha = LumenOtpDashOpacity), RoundedCornerShape(1.dp))
                                )
                            }
                            repeat(size) {
                                val cell = index
                                LumenOtpCell(
                                    text = lumenOtpCellText(value, cell, masked),
                                    chrome = lumenOtpCellChrome(
                                        colors,
                                        active = cell == activeCell,
                                        invalid = invalid,
                                        variant = look.variant,
                                        increasedContrast = look.increasedContrast
                                    ),
                                    frame = frame,
                                    modifier = Modifier.weight(1f, fill = false)
                                )
                                index += 1
                            }
                        }
                    }
                }
            },
            message = { if (message != null) LumenFieldMessage(message, isError = invalid) },
            textFitsField = false,
            look = look,
            insetsField = true
        )
    }
    if (masked) {
        BasicSecureTextField(
            state = state, modifier = field, enabled = enabled, readOnly = readOnly,
            inputTransformation = normalize, textObfuscationMode = TextObfuscationMode.Hidden,
            textStyle = style, cursorBrush = SolidColor(Color.Transparent), keyboardOptions = keyboard,
            interactionSource = interaction, decorator = decoration
        )
    } else {
        BasicTextField(
            state = state, modifier = field, enabled = enabled, readOnly = readOnly,
            inputTransformation = normalize, lineLimits = TextFieldLineLimits.SingleLine,
            textStyle = style, cursorBrush = SolidColor(Color.Transparent), keyboardOptions = keyboard,
            interactionSource = interaction, decorator = decoration
        )
    }
}

/** One decorative code cell: surface fill, small radius, and an 18 sp medium tabular digit. */
@Composable
private fun LumenOtpCell(text: String, chrome: LumenOtpCellChrome, frame: LumenFieldFrame, modifier: Modifier = Modifier) {
    val colors = LocalLumenTheme.current.colors
    Box(
        modifier = modifier
            .widthIn(max = LumenOtpCellMaxWidth)
            .fillMaxWidth()
            .heightIn(min = LumenOtpCellMinHeight)
            .lumenFocusHalo(chrome.halo, frame.cornerRadius)
            .lumenDepth(if (chrome.raised) frame.depth else LumenDepth.None, frame.shape)
            .background(chrome.fill ?: colors.surface, frame.shape)
            .lumenFieldWell(chrome.well, frame.shape)
            .border(frame.restBorderWidth, chrome.border, frame.shape)
            .lumenFieldLine(chrome.line, chrome.lineWidth, frame.shape),
        contentAlignment = Alignment.Center
    ) {
        Text(
            text = text,
            color = colors.ink,
            style = lumenTextStyle(18.sp, LumenTypography.MediumWeight, 18.sp).copy(fontFeatureSettings = "tnum"),
            maxLines = 1
        )
    }
}
