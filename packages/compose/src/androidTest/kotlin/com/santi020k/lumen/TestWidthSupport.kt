package com.santi020k.lumen

import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.wrapContentWidth
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.Dp

/**
 * A fixed host width that a narrow test device can't shrink. On a 320 dp screen a plain `width(360.dp)`
 * becomes 320 dp; this host keeps its width and may extend past the screen's end.
 */
internal fun Modifier.unclampedTestWidth(width: Dp): Modifier =
    wrapContentWidth(Alignment.Start, unbounded = true).width(width)
