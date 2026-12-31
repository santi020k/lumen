// cspell:words placeables measurables
package com.santi020k.lumen

import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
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
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.text
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.offset
import androidx.compose.ui.unit.sp

/** Field containers keep Android's 48 dp minimum touch target. */
internal val LumenFieldMinHeight: Dp = LumenMinTouchTarget

/** A field without a width keeps the 280 dp minimum of the Material outlined fields it replaces. */
internal val LumenFieldMinWidth: Dp = 280.dp

/** The gap between a field's label, container, and message, as the web's related spacing. */
internal val LumenFieldGap: Dp = LumenSpacing.Sm

/** A field with its label inside is 56 dp tall: the label's line above a 24 sp value. */
internal val LumenInsideFieldMinHeight: Dp = 56.dp

/** A multiline field with its label inside keeps the web's 7.5 rem minimum. */
internal val LumenInsideTextareaMinHeight: Dp = 120.dp

/** An inside label sits 8 dp below the frame's top edge, and the value ends 8 dp above the bottom one. */
internal val LumenInsideLabelInset: Dp = LumenSpacing.Sm

/** An inside label stops short of a trailing icon or action. */
internal val LumenInsideLabelEnd: Dp = 40.dp

internal val LumenInsideLabelLineHeight: TextUnit = 16.sp

/**
 * The space above the value of a field with its label inside: the label's inset and its line, plus
 * a little more before multiline text. It grows with the font scale, so the two never overlap.
 */
internal fun Density.lumenInsideValueTop(singleLine: Boolean): Dp =
    LumenInsideLabelInset + LumenInsideLabelLineHeight.toDp() + if (singleLine) 0.dp else LumenSpacing.Xs

/** The share of danger in field error text; mixing toward ink keeps the message at AA contrast. */
internal const val LumenFieldErrorTextMix: Float = 0.65f

/** Field error text, as the web's `.ui-field__error`. */
internal fun lumenFieldErrorTextColor(colors: LumenColorPalette): Color =
    lumenColorMix(colors.danger, colors.ink, LumenFieldErrorTextMix)

/** The message below a field: an error replaces the description. */
internal fun lumenFieldSupportingText(description: String?, errorMessage: String?): String? = errorMessage ?: description

/** The text inset of a field container: 12 dp, and a little less vertically for multiline fields. */
internal fun lumenFieldContentPadding(singleLine: Boolean, horizontal: Dp = LumenSpacing.Md): PaddingValues =
    PaddingValues(horizontal = horizontal, vertical = if (singleLine) LumenSpacing.Md else 10.dp)

/** The shared field label style: 14 sp semibold, as the web's `.ui-label` (weight 550). */
@Composable
internal fun lumenFieldLabelStyle(): TextStyle = lumenTextStyle(14.sp, LumenTypography.SemiboldWeight, 19.6.sp)

/** The caption style of a label inside a field's frame. */
@Composable
internal fun lumenInsideLabelStyle(): TextStyle =
    lumenTextStyle(LumenTypography.CaptionTextSize, LumenTypography.MediumWeight, LumenInsideLabelLineHeight)

/** An inside label stays visible over the value, so it takes soft ink: muted ink falls short on tinted fills. */
internal fun lumenFieldLabelColor(colors: LumenColorPalette, inside: Boolean): Color =
    if (inside) colors.inkSoft else colors.ink

/**
 * A field label above its control: 14 sp semibold ink, as the web's `.ui-label`. [inside] the
 * field's frame it is one line of 12 sp caption text in soft ink, which stays while the field has a value.
 */
@Composable
internal fun LumenFieldLabel(text: String, modifier: Modifier = Modifier, inside: Boolean = false) {
    val colors = LocalLumenTheme.current.colors
    Text(
        text = text,
        modifier = modifier,
        color = lumenFieldLabelColor(colors, inside),
        overflow = if (inside) TextOverflow.Ellipsis else TextOverflow.Clip,
        maxLines = if (inside) 1 else Int.MAX_VALUE,
        style = if (inside) lumenInsideLabelStyle() else lumenFieldLabelStyle()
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
 *
 * [look] moves the label. Inside, it overlays the container's top edge from [labelStart], and the
 * container keeps room for it. At the start, it takes a leading column while the container is at least
 * [LumenStartLabelMinContainer] wide, and goes back on top below that. In a cell of a field set the
 * label and message keep off the shared edges.
 *
 * [labelInside] lets a wrapper decide late, once its control has asked for the label; it composes
 * that control first with [fieldFirst]. [insetsField] adds the cell inset to content that has none of
 * its own. [frame] draws the container behind an inside label, so the label keeps its place before
 * the value in the accessible text; without it the label is drawn over the field.
 */
@Composable
internal fun LumenFieldStack(
    label: @Composable () -> Unit,
    field: @Composable () -> Unit,
    message: @Composable () -> Unit,
    modifier: Modifier = Modifier,
    textFitsField: Boolean = true,
    look: LumenFieldLook = LumenFieldLook(),
    labelInside: () -> Boolean = { look.labelInside },
    labelStart: Dp = look.horizontalPadding,
    labelOverField: Boolean = true,
    insetsField: Boolean = false,
    fieldFirst: Boolean = false,
    frame: (@Composable () -> Unit)? = null
) {
    val slots = if (fieldFirst) listOf(field, label, message) else listOf(label, field, message)

    Layout(contents = if (frame == null) slots else slots + frame, modifier = modifier) { measurables, constraints ->
        val labels = measurables[if (fieldFirst) 1 else 0]
        val fields = measurables[if (fieldFirst) 0 else 1]
        val messages = measurables[2]
        val frames = measurables.getOrElse(3) { emptyList() }

        val gap = LumenFieldGap.roundToPx()
        val inside = labels.isNotEmpty() && labelInside()
        val beside = labels.isNotEmpty() && look.placement == LumenLabelPlacement.Start &&
            constraints.hasBoundedWidth && lumenLabelFitsBeside(constraints.maxWidth.toDp())
        val column = if (beside) (LumenStartLabelWidth + LumenStartLabelGap).roundToPx() else 0
        val cellInset = if (look.cell) LumenSpacing.Md.roundToPx() else 0
        val cellPadding = if (look.cell) LumenSpacing.Sm.roundToPx() else 0
        val fieldInset = if (insetsField && !inside) cellInset else 0

        val room = constraints.offset(horizontal = -column - fieldInset * 2)
        val fieldPlaceables = fields.map {
            it.measure(
                Constraints(
                    minWidth = if (column + fieldInset == 0) constraints.minWidth else constraints.minWidth.coerceAtMost(room.maxWidth),
                    maxWidth = room.maxWidth,
                    maxHeight = constraints.maxHeight
                )
            )
        }
        val fieldWidth = maxOf(constraints.minWidth - column, (fieldPlaceables.maxOfOrNull { it.width } ?: 0) + fieldInset * 2)
            .coerceAtMost(constraints.maxWidth - column)
        val textWidth = when {
            textFitsField -> (fieldWidth - cellInset * 2).coerceAtLeast(0)
            constraints.hasBoundedWidth -> (constraints.maxWidth - column - cellInset * 2).coerceAtLeast(0)
            else -> constraints.maxWidth
        }
        val labelWidth = when {
            inside -> (fieldWidth - (labelStart + LumenInsideLabelEnd).roundToPx()).coerceAtLeast(0)
            beside -> LumenStartLabelWidth.roundToPx()
            else -> textWidth
        }
        val labelPlaceables = labels.map { it.measure(Constraints(maxWidth = labelWidth)) }
        val messagePlaceables = messages.map { it.measure(Constraints(maxWidth = textWidth)) }
        val labelHeight = labelPlaceables.sumOf { it.height }
        val fieldHeight = fieldPlaceables.sumOf { it.height }
        val messageHeight = messagePlaceables.sumOf { it.height }
        val framePlaceables = frames.map { it.measure(Constraints.fixed(fieldWidth, fieldHeight)) }

        val above = !inside && !beside && labelHeight > 0
        val labelTop = when {
            inside -> LumenInsideLabelInset.roundToPx()
            beside -> ((minOf(fieldHeight, LumenFieldMinHeight.roundToPx()) - labelHeight) / 2).coerceAtLeast(0)
            else -> cellPadding
        }
        val labelLeft = when {
            inside -> labelStart.roundToPx()
            beside -> 0
            else -> cellInset
        }
        val fieldTop = if (above) labelTop + labelHeight + gap else 0
        val messageGap = if (messageHeight == 0 || (look.cell && inside)) 0 else gap
        val messageTop = fieldTop + fieldHeight + messageGap
        val bottom = messageTop + messageHeight + if (messageHeight > 0 || above) cellPadding else 0
        val content = if (textFitsField) {
            fieldWidth
        } else {
            (labelPlaceables + messagePlaceables).fold(fieldWidth) { widest, placeable ->
                maxOf(widest, placeable.width + cellInset * 2)
            }
        }
        val height = maxOf(bottom, if (beside) labelTop + labelHeight else 0)
            .coerceIn(constraints.minHeight, constraints.maxHeight)

        layout(column + content, height) {
            framePlaceables.forEach { it.placeRelative(column, fieldTop) }
            var y = labelTop
            labelPlaceables.forEach { placeable ->
                placeable.placeRelative(labelLeft, y, if (inside && labelOverField) 1f else 0f)
                y += placeable.height
            }
            y = fieldTop
            fieldPlaceables.forEach { placeable ->
                placeable.placeRelative(column + fieldInset, y)
                y += placeable.height
            }
            y = messageTop
            messagePlaceables.forEach { placeable ->
                placeable.placeRelative(column + cellInset, y)
                y += placeable.height
            }
        }
    }
}

/**
 * The layout of a field whose control names itself, such as a date or a select-style picker: the
 * label, the [trigger], and whatever sits [below] it. An inside label stays out of the
 * accessibility tree instead of covering a button whose own name already starts with it;
 * [hidesLabel] does the same in the other placements.
 */
@Composable
internal fun LumenTriggerFieldStack(
    label: String,
    look: LumenFieldLook,
    modifier: Modifier = Modifier,
    below: (@Composable () -> Unit)? = null,
    hidesLabel: Boolean = look.labelInside,
    trigger: @Composable () -> Unit
) {
    val labelModifier = if (hidesLabel) Modifier.clearAndSetSemantics {} else Modifier
    if (look.placement == LumenLabelPlacement.Top && !look.cell) {
        Column(modifier = modifier, verticalArrangement = Arrangement.spacedBy(LumenFieldGap)) {
            LumenFieldLabel(label, labelModifier)
            trigger()
            below?.invoke()
        }
    } else {
        LumenFieldStack(
            label = { LumenFieldLabel(label, labelModifier, inside = look.labelInside || look.cell) },
            field = { Column(verticalArrangement = Arrangement.spacedBy(LumenFieldGap)) { trigger() } },
            message = {
                if (below != null) Column(verticalArrangement = Arrangement.spacedBy(LumenFieldGap)) { below() }
            },
            modifier = modifier,
            look = look,
            insetsField = true
        )
    }
}

/**
 * The content of a field with its label inside: the value starts below the label, and icon slots
 * center on the whole field. Without a width it keeps the incoming minimum, as the Material
 * decoration does, and it never collapses below [minHeight].
 */
@Composable
private fun LumenInsideFieldContent(
    leading: @Composable () -> Unit,
    value: @Composable () -> Unit,
    trailing: @Composable () -> Unit,
    valueTop: Dp,
    horizontalPadding: Dp,
    minHeight: Dp,
    singleLine: Boolean
) {
    Layout(contents = listOf(leading, value, trailing)) { (leadings, values, trailingParts), constraints ->
        val icon = Constraints(maxWidth = constraints.maxWidth, maxHeight = constraints.maxHeight)
        val start = leadings.map { it.measure(icon) }
        val end = trailingParts.map { it.measure(icon) }
        val padding = horizontalPadding.roundToPx()
        val startInset = start.maxOfOrNull { it.width } ?: padding
        val endInset = end.maxOfOrNull { it.width } ?: padding
        val top = valueTop.roundToPx()
        val bottom = LumenInsideLabelInset.roundToPx()
        val text = values.map {
            it.measure(constraints.offset(-startInset - endInset, -top - bottom).copy(minHeight = 0))
        }
        val textWidth = text.maxOfOrNull { it.width } ?: 0
        val textHeight = text.maxOfOrNull { it.height } ?: 0
        val iconHeight = (start + end).maxOfOrNull { it.height } ?: 0
        val width = (startInset + textWidth + endInset).coerceIn(constraints.minWidth, constraints.maxWidth)
        val height = maxOf(minHeight.roundToPx(), top + textHeight + bottom, iconHeight)
            .coerceIn(constraints.minHeight, constraints.maxHeight)

        layout(width, height) {
            start.forEach { it.placeRelative(0, (height - it.height) / 2) }
            text.forEach {
                val spare = if (singleLine) (height - top - bottom - it.height) / 2 else 0
                it.placeRelative(startInset, top + spare.coerceAtLeast(0))
            }
            end.forEach { it.placeRelative(width - it.width, (height - it.height) / 2) }
        }
    }
}

/** An icon or action beside the value, in the 48 dp slot Material gives a field's icons. */
@Composable
private fun LumenInsideFieldIcon(tint: Color, content: @Composable () -> Unit) {
    LumenTintedSlot(tint) {
        Box(Modifier.defaultMinSize(LumenMinTouchTarget, LumenMinTouchTarget), contentAlignment = Alignment.Center) {
            content()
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
 *
 * The enclosing field look sets the frame and moves the label. A caller that wraps the field in
 * more content passes its own [cell], so a field set reads the state from the outer node.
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
    onKeyboardAction: KeyboardActionHandler? = null,
    cell: LumenFieldSlot? = null
) {
    val oneLine = if (state == null) singleLine else lineLimits == TextFieldLineLimits.SingleLine
    val colors = LocalLumenTheme.current.colors
    val source = interactionSource ?: remember { MutableInteractionSource() }
    val focused by source.collectIsFocusedAsState()
    val look = lumenFieldLook(labelled = label != null)
    val slot = cell ?: rememberLumenFieldCell(look)
    val frame = lumenFieldFrame(look)
    val chrome = lumenFieldChrome(colors, enabled, readOnly, invalid, focused, frame.restBorderWidth, look)
    val textStyle = lumenTextStyle(16.sp, lineHeight = 24.sp).copy(color = chrome.text)
    val decorationColors = lumenFieldDecorationColors(colors)
    val placeholderSlot: (@Composable () -> Unit)? = placeholder?.let { text ->
        { Text(text = text, style = textStyle.copy(color = colors.inkMuted), maxLines = if (oneLine) 1 else Int.MAX_VALUE) }
    }

    val valueTop = with(LocalDensity.current) { lumenInsideValueTop(oneLine) }
    LumenFieldStateReport(slot, focused = enabled && focused, invalid = invalid, muted = !enabled || readOnly)

    // An owner that passed its slot puts it on its own root, so this node keeps the owner's parent data.
    val fieldModifier = modifier
        .lumenFieldCell(if (cell == null) slot else null)
        .defaultMinSize(minWidth = LumenFieldMinWidth)
    val cursor = SolidColor(if (invalid) colors.danger else colors.brand)
    val decoration: @Composable (@Composable () -> Unit) -> Unit = { innerTextField ->
        val content = state?.text?.toString() ?: value
        LumenFieldStack(
            label = {
                when {
                    label != null -> LumenFieldLabel(label, inside = look.labelInside)
                    accessibleName != null && (placeholder == null || content.isNotEmpty()) ->
                        LumenSemanticFieldLabel(accessibleName)
                }
            },
            field = {
                if (look.labelInside) {
                    LumenInsideFieldContent(
                        leading = { if (leadingIcon != null) LumenInsideFieldIcon(colors.inkMuted, leadingIcon) },
                        value = {
                            if (content.isEmpty()) placeholderSlot?.invoke()
                            innerTextField()
                        },
                        trailing = {
                            if (trailingIcon != null) {
                                LumenInsideFieldIcon(if (enabled) colors.inkSoft else colors.inkMuted, trailingIcon)
                            }
                        },
                        valueTop = valueTop,
                        horizontalPadding = look.horizontalPadding,
                        minHeight = maxOf(minHeight, if (oneLine) LumenInsideFieldMinHeight else LumenInsideTextareaMinHeight),
                        singleLine = oneLine
                    )
                } else {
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
                            contentPadding = lumenFieldContentPadding(oneLine, look.horizontalPadding),
                            container = { Box(Modifier.lumenFieldChrome(chrome, frame)) }
                        )
                    }
                }
            },
            message = { if (message != null) LumenFieldMessage(message, messageIsError) },
            look = look,
            labelStart = if (leadingIcon != null) LumenMinTouchTarget else look.horizontalPadding,
            labelOverField = false,
            frame = if (look.labelInside) {
                { Box(Modifier.lumenFieldChrome(chrome, frame)) }
            } else {
                null
            }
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
