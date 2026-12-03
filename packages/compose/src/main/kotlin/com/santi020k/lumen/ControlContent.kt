package com.santi020k.lumen

import androidx.compose.material3.LocalContentColor
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.graphics.Color

/**
 * Gives a custom control's default Lumen text and icons its resolved foreground color.
 * Explicit semantic text tones and icon tints remain authoritative. This does not add interaction,
 * naming, or disabled semantics; the enclosing control owns those contracts.
 */
@Composable
fun LumenControlContent(color: Color, content: @Composable () -> Unit) {
    CompositionLocalProvider(
        LocalContentColor provides color,
        LocalLumenControlInheritsContentColor provides true,
        content = content
    )
}
