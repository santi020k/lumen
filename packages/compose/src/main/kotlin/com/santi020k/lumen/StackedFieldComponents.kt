// cspell:words placeables
package com.santi020k.lumen

import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.text.BasicSecureTextField
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.input.InputTransformation
import androidx.compose.foundation.text.input.KeyboardActionHandler
import androidx.compose.foundation.text.input.OutputTransformation
import androidx.compose.foundation.text.input.TextFieldLineLimits
import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.foundation.text.input.TextObfuscationMode
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextFieldColors
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.text
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/** Field containers keep Android's 48 dp minimum touch target. */
internal val LumenFieldMinHeight: Dp = LumenMinTouchTarget

/** A field without a width keeps the 280 dp minimum of the Material outlined fields it replaces. */
internal val LumenFieldMinWidth: Dp = 280.dp

/** The gap between a field's label, container, and message, as the web's related spacing. */
internal val LumenFieldGap: Dp = LumenSpacing.Sm

/** The share of danger in field error text; mixing toward ink keeps the message at AA contrast. */
internal const val LumenFieldErrorTextMix: Float = 0.65f

/** Field error text, as the web's `.ui-field__error`. */
internal fun lumenFieldErrorTextColor(colors: LumenColorPalette): Color =
    lumenColorMix(colors.danger, colors.ink, LumenFieldErrorTextMix)

/** The message below a field: an error replaces the description. */
internal fun lumenFieldSupportingText(description: String?, errorMessage: String?): String? = errorMessage ?: description

/** The text inset of a field container: 12 dp, and a little less vertically for multiline fields. */
internal fun lumenFieldContentPadding(singleLine: Boolean): PaddingValues =
    PaddingValues(horizontal = LumenSpacing.Md, vertical = if (singleLine) LumenSpacing.Md else 10.dp)

/** The shared field label style: 14 sp semibold, as the web's `.ui-label` (weight 550). */
@Composable
internal fun lumenFieldLabelStyle(): TextStyle = lumenTextStyle(14.sp, LumenTypography.SemiboldWeight, 19.6.sp)

/** A field label above its control: 14 sp semibold ink, as the web's `.ui-label`. */
@Composable
internal fun LumenFieldLabel(text: String, modifier: Modifier = Modifier) {
    Text(
        text = text,
        modifier = modifier,
        color = LocalLumenTheme.current.colors.ink,
        style = lumenFieldLabelStyle()
    )
}

/** A field description in muted ink, or an error mixed from danger toward ink. */
@Composable
internal fun LumenFieldMessage(text: String, isError: Boolean, modifier: Modifier = Modifier) {
    val colors = LocalLumenTheme.current.colors
    Text(
        text = text,
        modifier = modifier,
        color = if (isError) lumenStatusTextColor(lumenFieldErrorTextColor(colors)) else colors.inkMuted,
        style = lumenTextStyle(13.sp, lineHeight = 19.5.sp)
    )
}

/** An invisible label that names a field for assistive technology when it shows no visible label. */
@Composable
private fun LumenSemanticFieldLabel(text: String) {
    Box(Modifier.semantics { this.text = AnnotatedString(text) })
}

/**
 * Stacks a label above a field container and a message below it. The container takes the incoming
 * constraints, so a field without a width keeps its minimum width instead of growing to fit a long
 * label; the label and message wrap within the container's width. With [textFitsField] false, as
 * for a compact one-time code, the label and message may use the full available width instead.
 */
@Composable
internal fun LumenFieldStack(
    label: @Composable () -> Unit,
    field: @Composable () -> Unit,
    message: @Composable () -> Unit,
    modifier: Modifier = Modifier,
    textFitsField: Boolean = true
) {
    Layout(contents = listOf(label, field, message), modifier = modifier) { (labels, fields, messages), constraints ->
        val gap = LumenFieldGap.roundToPx()
        val fieldPlaceables = fields.map { it.measure(constraints.copy(minHeight = 0)) }
        val fieldWidth = maxOf(constraints.minWidth, fieldPlaceables.maxOfOrNull { it.width } ?: 0)
            .coerceAtMost(constraints.maxWidth)
        val textConstraints = Constraints(maxWidth = if (textFitsField) fieldWidth else constraints.maxWidth)
        val labelPlaceables = labels.map { it.measure(textConstraints) }
        val messagePlaceables = messages.map { it.measure(textConstraints) }
        val width = if (textFitsField) {
            fieldWidth
        } else {
            (labelPlaceables + messagePlaceables).fold(fieldWidth) { widest, placeable -> maxOf(widest, placeable.width) }
        }
        val labelHeight = labelPlaceables.sumOf { it.height }
        val fieldHeight = fieldPlaceables.sumOf { it.height }
        val messageHeight = messagePlaceables.sumOf { it.height }
        val fieldTop = if (labelHeight > 0) labelHeight + gap else 0
        val messageTop = fieldTop + fieldHeight + if (messageHeight > 0) gap else 0
        val height = (messageTop + messageHeight).coerceIn(constraints.minHeight, constraints.maxHeight)

        layout(width, height) {
            var y = 0
            labelPlaceables.forEach { placeable ->
                placeable.placeRelative(0, y)
                y += placeable.height
            }
            y = fieldTop
            fieldPlaceables.forEach { placeable ->
                placeable.placeRelative(0, y)
                y += placeable.height
            }
            y = messageTop
            messagePlaceables.forEach { placeable ->
                placeable.placeRelative(0, y)
                y += placeable.height
            }
        }
    }
}

/** Decoration colors for the parts Material still draws: the placeholder and the icon slots. */
@Composable
private fun lumenFieldDecorationColors(colors: LumenColorPalette): TextFieldColors = OutlinedTextFieldDefaults.colors(
    focusedPlaceholderColor = colors.inkMuted,
    unfocusedPlaceholderColor = colors.inkMuted,
    disabledPlaceholderColor = colors.inkMuted,
    errorPlaceholderColor = colors.inkMuted,
    focusedLeadingIconColor = colors.inkMuted,
    unfocusedLeadingIconColor = colors.inkMuted,
    disabledLeadingIconColor = colors.inkMuted,
    errorLeadingIconColor = colors.inkMuted,
    focusedTrailingIconColor = colors.inkSoft,
    unfocusedTrailingIconColor = colors.inkSoft,
    disabledTrailingIconColor = colors.inkMuted,
    errorTrailingIconColor = colors.inkSoft
)

/**
 * The shared Lumen text field: a label-less [BasicTextField] whose decoration stacks the visible
 * label above a container drawn with the web field chrome and the message below it. Everything
 * sits inside the text field, so [modifier], focus, and semantics cover the whole field, and the
 * label and message merge into the field's accessible node as Material's floating label did.
 *
 * Without a visible [label], [accessibleName] names the field; it is announced through the
 * [placeholder] while the field is empty and through an invisible label once it has text.
 */
@Composable
internal fun LumenStackedTextField(
    value: String = "",
    onValueChange: (String) -> Unit = {},
    modifier: Modifier,
    label: String?,
    enabled: Boolean = true,
    readOnly: Boolean = false,
    invalid: Boolean = false,
    message: String? = null,
    messageIsError: Boolean = false,
    placeholder: String? = null,
    accessibleName: String? = null,
    singleLine: Boolean = true,
    minLines: Int = 1,
    maxLines: Int = Int.MAX_VALUE,
    minHeight: Dp = LumenFieldMinHeight,
    visualTransformation: VisualTransformation = VisualTransformation.None,
    keyboardOptions: KeyboardOptions = KeyboardOptions.Default,
    keyboardActions: KeyboardActions = KeyboardActions.Default,
    leadingIcon: (@Composable () -> Unit)? = null,
    trailingIcon: (@Composable () -> Unit)? = null,
    interactionSource: MutableInteractionSource? = null,
    state: TextFieldState? = null,
    obfuscation: TextObfuscationMode? = null,
    inputTransformation: InputTransformation? = null,
    outputTransformation: OutputTransformation? = null,
    lineLimits: TextFieldLineLimits = TextFieldLineLimits.SingleLine,
    onKeyboardAction: KeyboardActionHandler? = null
) {
    val oneLine = if (state == null) singleLine else lineLimits == TextFieldLineLimits.SingleLine
    val colors = LocalLumenTheme.current.colors
    val source = interactionSource ?: remember { MutableInteractionSource() }
    val focused by source.collectIsFocusedAsState()
    val frame = lumenFieldFrame()
    val chrome = lumenFieldChrome(colors, enabled, readOnly, invalid, focused, frame.restBorderWidth)
    val textStyle = lumenTextStyle(16.sp, lineHeight = 24.sp).copy(color = chrome.text)
    val decorationColors = lumenFieldDecorationColors(colors)
    val placeholderSlot: (@Composable () -> Unit)? = placeholder?.let { text ->
        { Text(text = text, style = textStyle.copy(color = colors.inkMuted), maxLines = if (oneLine) 1 else Int.MAX_VALUE) }
    }

    val fieldModifier = modifier.defaultMinSize(minWidth = LumenFieldMinWidth)
    val cursor = SolidColor(if (invalid) colors.danger else colors.brand)
    val decoration: @Composable (@Composable () -> Unit) -> Unit = { innerTextField ->
        val content = state?.text?.toString() ?: value
        LumenFieldStack(
            label = {
                when {
                    label != null -> LumenFieldLabel(label)
                    accessibleName != null && (placeholder == null || content.isNotEmpty()) ->
                        LumenSemanticFieldLabel(accessibleName)
                }
            },
            field = {
                Box(Modifier.heightIn(min = maxOf(minHeight, LumenFieldMinHeight)), propagateMinConstraints = true) {
                    OutlinedTextFieldDefaults.DecorationBox(
                        value = content,
                        innerTextField = innerTextField,
                        enabled = enabled,
                        singleLine = oneLine,
                        visualTransformation = visualTransformation,
                        interactionSource = source,
                        isError = invalid,
                        placeholder = placeholderSlot,
                        leadingIcon = leadingIcon,
                        trailingIcon = trailingIcon,
                        colors = decorationColors,
                        contentPadding = lumenFieldContentPadding(oneLine),
                        container = { Box(Modifier.lumenFieldChrome(chrome, frame)) }
                    )
                }
            },
            message = { if (message != null) LumenFieldMessage(message, messageIsError) }
        )
    }

    if (state != null && obfuscation != null) {
        BasicSecureTextField(
            state = state,
            modifier = fieldModifier,
            enabled = enabled,
            readOnly = readOnly,
            textStyle = textStyle,
            keyboardOptions = keyboardOptions,
            onKeyboardAction = onKeyboardAction,
            textObfuscationMode = obfuscation,
            interactionSource = source,
            cursorBrush = cursor,
            decorator = { innerTextField -> decoration(innerTextField) }
        )
    } else if (state != null) {
        BasicTextField(
            state = state,
            modifier = fieldModifier,
            enabled = enabled,
            readOnly = readOnly,
            textStyle = textStyle,
            keyboardOptions = keyboardOptions,
            onKeyboardAction = onKeyboardAction,
            inputTransformation = inputTransformation,
            outputTransformation = outputTransformation,
            lineLimits = lineLimits,
            interactionSource = source,
            cursorBrush = cursor,
            decorator = { innerTextField -> decoration(innerTextField) }
        )
    } else {
        BasicTextField(
            value = value,
            onValueChange = onValueChange,
            modifier = fieldModifier,
            enabled = enabled,
            readOnly = readOnly,
            textStyle = textStyle,
            keyboardOptions = keyboardOptions,
            keyboardActions = keyboardActions,
            singleLine = singleLine,
            maxLines = if (singleLine) 1 else maxLines.coerceAtLeast(minLines.coerceAtLeast(1)),
            minLines = if (singleLine) 1 else minLines.coerceAtLeast(1),
            visualTransformation = visualTransformation,
            interactionSource = source,
            cursorBrush = cursor,
            decorationBox = decoration
        )
    }
}
