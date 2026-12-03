package com.santi020k.lumen.playground.compose

/** Pair sections only when each pane has a useful reading width after page gutters. */
internal fun playgroundUsesPairedPanes(contentWidth: Float, fontScale: Float): Boolean =
    contentWidth >= 360f * fontScale.coerceAtLeast(1f) * 2f + 32f

/** Keep theme miniatures readable inside nested settings gutters and at enlarged text sizes. */
internal fun playgroundThemeColumns(availableWidth: Float, fontScale: Float, maxColumns: Int): Int {
    val gap = 8f
    val minimumWidth = 96f * fontScale.coerceAtLeast(1f)
    return ((availableWidth + gap) / (minimumWidth + gap)).toInt().coerceIn(1, maxColumns.coerceAtLeast(1))
}
