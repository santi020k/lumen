package com.santi020k.lumen

import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.wrapContentWidth
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.Dp

/**
 * A fixed host width that a narrow test device can't shrink. CI's emulator is 320 dp wide, so a plain
 * `width(360.dp)` becomes 320 dp there; this host keeps its width and may extend past the screen's end.
 */
internal fun Modifier.unclampedTestWidth(width: Dp): Modifier =
    wrapContentWidth(Alignment.Start, unbounded = true).width(width)
