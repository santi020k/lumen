package com.santi020k.lumen

import androidx.compose.runtime.Immutable
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntRect
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.LayoutDirection
import java.text.BreakIterator
import java.text.NumberFormat
import java.util.Locale

/**
 * One field error for [LumenErrorSummary]: the field [name] the host uses to find its control and
 * the [message] to show. A [focusable] error renders as a link that calls `onSelectError`.
 */
@Immutable
data class LumenFieldError(val name: String, val message: String, val focusable: Boolean = true)

/**
 * One applied filter in a [LumenFilterBar], shown as a removable `label: value` pill. [id] keys the
 * pill and is passed to `onRemoveFilter`; the bar keeps the first filter of a repeated id.
 */
@Immutable
data class LumenActiveFilter(val id: String, val label: String, val value: String)

/** One step in [LumenSteps]: a [title] heading and optional [body] text. [id] keys the step. */
@Immutable
data class LumenStepsItem(val title: String, val body: String? = null, val id: String? = null)

/** A [LumenSteps] list draws only markers; a rail joins each marker to the next with a line. */
enum class LumenStepsLayout { List, Rail }

/**
 * One [LumenSpeedDial] action. [value] is reported to `onAction` and defaults to the label; the dial
 * keeps the first action of a repeated value.
 */
@Immutable
data class LumenSpeedDialAction(val label: String, val icon: LumenIconResource? = null, val value: String = label)

/**
 * The side a [LumenSpeedDial] opens toward. [Left] and [Right] follow the layout direction: in a
 * right-to-left layout they mirror, so a dial that opens toward the screen center keeps doing so.
 */
enum class LumenSpeedDialDirection { Up, Down, Left, Right }

// Character count -------------------------------------------------------------------------------

/** The largest limit a character count accepts, as the core contract. */
internal const val LumenCharacterCountMaxLimit = 1_000_000_000

/** At most this many announcement thresholds are kept. */
internal const val LumenCharacterCountMaxThresholds = 12

internal val LumenCharacterCountDefaultThresholds: List<Int> = listOf(20, 10, 0)

internal enum class LumenCharacterCountState { Within, Near, Over }

@Immutable
internal data class LumenCharacterCountSnapshot(
    val count: Int,
    val max: Int?,
    val remaining: Int,
    val state: LumenCharacterCountState,
    val text: String
)

/** Counts user-perceived characters (grapheme clusters), so an emoji sequence counts once. */
internal fun countLumenCharacters(value: String): Int {
    if (value.isEmpty()) return 0
    val iterator = BreakIterator.getCharacterInstance()
    iterator.setText(value)
    var count = 0
    while (iterator.next() != BreakIterator.DONE) count += 1
    return count
}

/** A positive limit up to one billion, or null for anything else. */
internal fun resolveLumenCharacterCountMax(max: Int): Int? = max.takeIf { it in 1..LumenCharacterCountMaxLimit }

/** Keeps the first twelve distinct thresholds from zero to one billion, sorted from high to low. */
internal fun resolveLumenCharacterCountThresholds(values: List<Int>): List<Int> {
    val thresholds = LinkedHashSet<Int>()
    for (value in values) {
        if (value in 0..LumenCharacterCountMaxLimit) thresholds += value
        if (thresholds.size >= LumenCharacterCountMaxThresholds) break
    }
    return thresholds.sortedDescending()
}

/** A whole count formatted for [locale], with its grouping separators and digits. */
internal fun formatLumenCount(count: Int, locale: Locale): String = NumberFormat.getIntegerInstance(locale).format(count)

internal fun lumenCharacterCountRemainingText(count: Int, locale: Locale): String =
    "${formatLumenCount(count, locale)} ${if (count == 1) "character" else "characters"} left"

internal fun lumenCharacterCountOverText(count: Int, locale: Locale): String =
    "${formatLumenCount(count, locale)} ${if (count == 1) "character" else "characters"} over the limit"

/**
 * The counter for [text] against [max]. The highest threshold below the limit starts the near
 * state; past the limit the text reports how many characters are over. A missing limit shows nothing.
 */
internal fun lumenCharacterCountSnapshot(
    text: String,
    max: Int?,
    thresholds: List<Int>,
    remainingLabel: (Int) -> String,
    overLabel: (Int) -> String
): LumenCharacterCountSnapshot {
    val count = countLumenCharacters(text)
    if (max == null) return LumenCharacterCountSnapshot(count, null, 0, LumenCharacterCountState.Within, "")
    val remaining = max - count
    if (remaining < 0) return LumenCharacterCountSnapshot(count, max, remaining, LumenCharacterCountState.Over, overLabel(-remaining))
    val near = thresholds.firstOrNull { it < max }
    val state = if (near != null && remaining <= near) LumenCharacterCountState.Near else LumenCharacterCountState.Within
    return LumenCharacterCountSnapshot(count, max, remaining, state, remainingLabel(remaining))
}

/**
 * The text to announce politely, or null. Typing past a threshold, going over the limit, or coming
 * back within it speaks once; the first render, deletions, and a changed limit stay silent.
 */
internal fun lumenCharacterCountAnnouncement(
    thresholds: List<Int>,
    previous: LumenCharacterCountSnapshot?,
    next: LumenCharacterCountSnapshot
): String? {
    val limit = next.max ?: return null
    if (previous == null || previous.max != limit) return null
    val wasOver = previous.state == LumenCharacterCountState.Over
    val isOver = next.state == LumenCharacterCountState.Over
    if (wasOver != isOver) return next.text
    if (isOver) return null
    val crossed = thresholds.any { it < limit && previous.remaining > it && next.remaining <= it }
    return if (crossed) next.text else null
}

/**
 * Live-region text that still changes when the same message repeats, by alternating a trailing
 * no-break space, as the core announcer does.
 */
internal fun lumenLiveRegionText(current: String, message: String): String =
    if (current == message) "$message " else message

// Error summary ---------------------------------------------------------------------------------

/** One summary row: a form-level message has no [error]; a field message keeps the host's error. */
@Immutable
internal data class LumenErrorSummaryEntry(val message: String, val error: LumenFieldError?)

/**
 * Mirrors the core `normalizeLumenFormErrors`: messages and names are trimmed, blank ones dropped,
 * and form-level messages come before field errors.
 */
internal fun normalizeLumenErrorSummary(errors: List<LumenFieldError>, formErrors: List<String>): List<LumenErrorSummaryEntry> {
    val form = formErrors.map { it.trim() }.filter { it.isNotEmpty() }.map { LumenErrorSummaryEntry(it, null) }
    val fields = errors.mapNotNull { error ->
        val message = error.message.trim()
        if (message.isEmpty() || error.name.isBlank()) null else LumenErrorSummaryEntry(message, error)
    }
    return form + fields
}

// Selection bar ---------------------------------------------------------------------------------

/** Milliseconds between selection announcements; the latest count is always spoken last. */
internal const val LumenSelectionBarAnnounceDelayMillis = 750L

/** A count below zero is zero. */
internal fun normalizeLumenSelectionCount(count: Int): Int = count.coerceAtLeast(0)

internal fun lumenSelectionCountText(count: Int, locale: Locale): String = "${formatLumenCount(count, locale)} selected"

/** The announcement for a count change: the new count, the cleared label at zero, or nothing. */
internal fun resolveLumenSelectionAnnouncement(previous: Int, next: Int, countText: String, clearedLabel: String): String? = when {
    previous == next -> null
    next == 0 -> clearedLabel
    else -> countText
}

/**
 * Queues polite announcements so at most one is spoken per wait and the latest message wins. The
 * first message starts a wait; later ones replace it until [flush] ends the wait.
 */
internal class LumenAnnouncementThrottle {
    var pending: String? = null
        private set

    /** Queues [message] and reports whether a new wait must start. */
    fun offer(message: String): Boolean {
        val idle = pending == null
        pending = message
        return idle
    }

    /** Ends the wait and returns the message to speak. */
    fun flush(): String? = pending.also { pending = null }
}

// Steps -----------------------------------------------------------------------------------------

/** Largest absolute start accepted; anything beyond it falls back to 1, as the core contract. */
internal const val LumenStepsMaxStart = 1_000_000

internal fun resolveLumenStepsStart(start: Int): Int = if (start in -LumenStepsMaxStart..LumenStepsMaxStart) start else 1

/** A step's accessible title, which announces the [number] its hidden marker displays. */
internal fun lumenStepsAccessibleTitle(number: String, title: String): String = "$number. $title"

// Floating badge --------------------------------------------------------------------------------

/** The default badge cap, which also replaces a [lumenFloatingBadgeText] `max` below 1. */
internal const val LumenFloatingBadgeDefaultMax = 99

/**
 * The badge text: hidden at zero unless [showZero], and capped as `max+` above [max]. A [max] below
 * 1 falls back to [LumenFloatingBadgeDefaultMax], as every adapter does.
 */
internal fun lumenFloatingBadgeText(count: Int, max: Int, showZero: Boolean, locale: Locale): String? {
    val value = count.coerceAtLeast(0)
    if (value == 0 && !showZero) return null
    val cap = if (max >= 1) max else LumenFloatingBadgeDefaultMax
    return if (value > cap) "${formatLumenCount(cap, locale)}+" else formatLumenCount(value, locale)
}

// Stat group ------------------------------------------------------------------------------------

/**
 * Columns of an adaptive stat grid: as many [minimumWidth] tracks as fit, never more than the
 * items, so a short group stretches to fill the row, as CSS `auto-fit` does. An unbounded width
 * puts every item in one row.
 */
internal fun lumenStatGroupColumns(availableWidth: Int?, itemCount: Int, minimumWidth: Int, gap: Int): Int {
    if (itemCount <= 1) return 1
    if (availableWidth == null) return itemCount
    val track = minimumWidth.coerceAtLeast(1).toLong() + gap.coerceAtLeast(0)
    val fit = ((availableWidth.toLong() + gap.coerceAtLeast(0)) / track).coerceIn(1L, itemCount.toLong())
    return fit.toInt()
}

// Filter bar ------------------------------------------------------------------------------------

/** Active filters with one entry per id: a later duplicate is dropped rather than rejected. */
internal fun lumenUniqueFilters(filters: List<LumenActiveFilter>): List<LumenActiveFilter> = filters.distinctBy { it.id }

/**
 * Lines of wrapping filter control widths, as `flex: 1 1 basis` with the first control growing
 * twice: as many controls as fit at [basis] share each line, and the free space grows them. A line
 * too narrow for one control shrinks it to the line.
 */
internal fun lumenFilterControlLines(itemCount: Int, availableWidth: Int, basis: Int, gap: Int): List<List<Int>> {
    if (itemCount <= 0) return emptyList()
    val perLine = ((availableWidth.toLong() + gap) / (basis.toLong() + gap)).coerceIn(1L, itemCount.toLong()).toInt()
    val lines = ArrayList<List<Int>>()
    var start = 0
    while (start < itemCount) {
        val end = minOf(itemCount, start + perLine)
        val count = end - start
        val free = availableWidth - basis * count - gap * (count - 1)
        lines += if (free <= 0) {
            List(count) { ((availableWidth - gap * (count - 1)) / count).coerceAtLeast(0) }
        } else {
            val grows = (start until end).map { if (it == 0) 2 else 1 }
            val total = grows.sum()
            var used = 0
            grows.mapIndexed { index, grow ->
                val share = if (index == grows.lastIndex) free - used else free * grow / total
                used += share
                basis + share
            }
        }
        start = end
    }
    return lines
}

// Speed dial ------------------------------------------------------------------------------------

/** Actions with one entry per value: a later duplicate is dropped rather than rejected. */
internal fun lumenUniqueSpeedDialActions(actions: List<LumenSpeedDialAction>): List<LumenSpeedDialAction> =
    actions.distinctBy { it.value }

/** The physical side a speed dial's actions open toward. */
internal enum class LumenSpeedDialSide { Top, Bottom, Left, Right }

internal fun lumenSpeedDialSide(direction: LumenSpeedDialDirection, layoutDirection: LayoutDirection): LumenSpeedDialSide {
    val rtl = layoutDirection == LayoutDirection.Rtl
    return when (direction) {
        LumenSpeedDialDirection.Up -> LumenSpeedDialSide.Top
        LumenSpeedDialDirection.Down -> LumenSpeedDialSide.Bottom
        LumenSpeedDialDirection.Left -> if (rtl) LumenSpeedDialSide.Right else LumenSpeedDialSide.Left
        LumenSpeedDialDirection.Right -> if (rtl) LumenSpeedDialSide.Left else LumenSpeedDialSide.Right
    }
}

/**
 * Places the actions popup next to the trigger [anchor]. The popup content carries an [inset] of
 * transparent padding around the actions for their shadows; the actions themselves sit [gap] from
 * the trigger and stay at least [windowPadding] inside the window. Across the opening side they
 * center on the trigger, or line up with its edge where centering would leave the window.
 */
internal fun lumenSpeedDialPopupPosition(
    anchor: IntRect,
    popup: IntSize,
    window: IntSize,
    side: LumenSpeedDialSide,
    gap: Int,
    inset: Int,
    windowPadding: Int
): IntOffset {
    val stack = IntSize((popup.width - inset * 2).coerceAtLeast(0), (popup.height - inset * 2).coerceAtLeast(0))
    val x: Int
    val y: Int
    when (side) {
        LumenSpeedDialSide.Top, LumenSpeedDialSide.Bottom -> {
            x = lumenSpeedDialCrossStart(anchor.left, anchor.right, stack.width, window.width, windowPadding)
            val top = if (side == LumenSpeedDialSide.Top) anchor.top - gap - stack.height else anchor.bottom + gap
            y = lumenSpeedDialMainStart(top, stack.height, window.height, windowPadding)
        }
        LumenSpeedDialSide.Left, LumenSpeedDialSide.Right -> {
            val left = if (side == LumenSpeedDialSide.Left) anchor.left - gap - stack.width else anchor.right + gap
            x = lumenSpeedDialMainStart(left, stack.width, window.width, windowPadding)
            y = lumenSpeedDialCrossStart(anchor.top, anchor.bottom, stack.height, window.height, windowPadding)
        }
    }
    return IntOffset(x - inset, y - inset)
}

/**
 * The start of the action stack across its opening side: centered on the trigger span [start] to
 * [end] when that fits inside [limit] with [padding] on both sides; otherwise lined up with the
 * trigger's edge on the side it would overflow, then kept [padding] inside the window.
 */
internal fun lumenSpeedDialCrossStart(start: Int, end: Int, size: Int, limit: Int, padding: Int): Int {
    val max = maxOf(padding, limit - padding - size)
    val centered = start + (end - start) / 2 - size / 2
    val aligned = when {
        centered > max -> end - size
        centered < padding -> start
        else -> centered
    }
    return aligned.coerceIn(padding, max)
}

/** The start of the action stack along its opening side, kept [padding] inside [limit]. */
private fun lumenSpeedDialMainStart(start: Int, size: Int, limit: Int, padding: Int): Int =
    start.coerceIn(padding, maxOf(padding, limit - padding - size))
