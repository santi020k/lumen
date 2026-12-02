package com.santi020k.lumen

import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.TextFieldColors
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape

/** The container, border, and text colors of a field in one state. */
@Immutable
internal data class LumenFieldPalette(
    val container: Color,
    val border: Color,
    val text: Color
)

/**
 * Field colors that follow the web: a line border at rest and a brand border when focused, an
 * invalid border mixed from danger toward the line at rest and full danger when focused, a muted
 * read-only fill, and a neutral disabled field drawn at full opacity instead of faded.
 */
internal fun lumenFieldPalette(
    colors: LumenColorPalette,
    enabled: Boolean,
    readOnly: Boolean,
    invalid: Boolean,
    focused: Boolean
): LumenFieldPalette {
    if (!enabled) return LumenFieldPalette(colors.surfaceMuted, colors.line, colors.inkMuted)

    val border = when {
        invalid && focused -> colors.danger
        invalid -> lumenColorMix(colors.danger, colors.line, LumenColorMix.InvalidBorder)
        focused -> colors.brand
        else -> colors.line
    }

    return LumenFieldPalette(
        container = if (readOnly) colors.surfaceMuted else colors.surface,
        border = border,
        text = colors.ink
    )
}

/**
 * The interaction source, shape, and colors every Lumen outlined field shares. Material draws the
 * focused border at 2 dp, which matches [LumenControlMetrics.FocusRingWidth]. Pass
 * [interactionSource] to the field so the invalid border can follow focus.
 */
internal class LumenFieldStyle(
    val interactionSource: MutableInteractionSource,
    val shape: Shape,
    val colors: TextFieldColors
)

@Composable
internal fun lumenFieldStyle(
    readOnly: Boolean = false,
    errorLabelColor: Color = lumenStatusTextColor(Color.Unspecified),
    errorSupportingTextColor: Color = lumenStatusTextColor(Color.Unspecified)
): LumenFieldStyle {
    val colors = LocalLumenTheme.current.colors
    val interactionSource = remember { MutableInteractionSource() }
    val focused by interactionSource.collectIsFocusedAsState()
    val rest = lumenFieldPalette(colors, enabled = true, readOnly = readOnly, invalid = false, focused = false)
    val active = lumenFieldPalette(colors, enabled = true, readOnly = readOnly, invalid = false, focused = true)
    val invalid = lumenFieldPalette(colors, enabled = true, readOnly = readOnly, invalid = true, focused = focused)
    val disabled = lumenFieldPalette(colors, enabled = false, readOnly = readOnly, invalid = false, focused = false)

    return LumenFieldStyle(
        interactionSource = interactionSource,
        shape = RoundedCornerShape(LumenSurfaceRadius.Sm.scoped()),
        colors = OutlinedTextFieldDefaults.colors(
            focusedTextColor = active.text,
            unfocusedTextColor = rest.text,
            disabledTextColor = disabled.text,
            errorTextColor = invalid.text,
            focusedContainerColor = active.container,
            unfocusedContainerColor = rest.container,
            disabledContainerColor = disabled.container,
            errorContainerColor = invalid.container,
            cursorColor = colors.brand,
            focusedBorderColor = active.border,
            unfocusedBorderColor = rest.border,
            disabledBorderColor = disabled.border,
            errorBorderColor = invalid.border,
            disabledLeadingIconColor = colors.inkMuted,
            disabledTrailingIconColor = colors.inkMuted,
            disabledLabelColor = colors.inkMuted,
            errorLabelColor = errorLabelColor,
            disabledPlaceholderColor = colors.inkMuted,
            disabledSupportingTextColor = colors.inkMuted,
            errorSupportingTextColor = errorSupportingTextColor
        )
    )
}
