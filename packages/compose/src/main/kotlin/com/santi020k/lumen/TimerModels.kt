package com.santi020k.lumen

import java.text.NumberFormat
import java.util.Locale
import kotlin.math.ceil
import kotlin.math.floor
import kotlin.math.max

enum class LumenTimerMode { Countdown, Elapsed }
enum class LumenTimerFormat { Clock, Units }
enum class LumenTimerAnnounce { Off, Complete, Minute }
enum class LumenTimerState { Invalid, Running, Complete }
enum class LumenTimerUnit(internal val seconds: Long, internal val singular: String, internal val abbreviation: String) {
    Days(86400, "day", "d"), Hours(3600, "hour", "h"), Minutes(60, "minute", "m"), Seconds(1, "second", "s")
}

data class LumenTimerSnapshot(val state: LumenTimerState, val seconds: Long, val minute: Long, val text: String, val spokenMinute: String)

/** Absolute epoch milliseconds, matching the web contract. Null/out-of-range instants render --:--. */
data class LumenTimerConfiguration(
    val mode: LumenTimerMode = LumenTimerMode.Countdown,
    val to: Long? = null,
    val from: Long? = null,
    val format: LumenTimerFormat = LumenTimerFormat.Clock,
    val units: List<LumenTimerUnit> = emptyList(),
    val announce: LumenTimerAnnounce = LumenTimerAnnounce.Off,
    val completeLabel: String = "Timer complete"
) {
    internal val instant: Long? get() = if (mode == LumenTimerMode.Countdown) to else from
    private val resolvedUnits: List<LumenTimerUnit> get() {
        val selected = LumenTimerUnit.entries.filter { it in units }
        return selected.ifEmpty { if (mode == LumenTimerMode.Countdown) LumenTimerUnit.entries else listOf(LumenTimerUnit.Hours, LumenTimerUnit.Minutes, LumenTimerUnit.Seconds) }
    }

    /** Hosts localize [formatUnit]; its Boolean is true for full spoken units, false for short visible units. */
    fun snapshot(
        now: Long,
        locale: Locale = Locale.getDefault(),
        formatUnit: (Long, LumenTimerUnit, Boolean) -> String = { value, unit, spoken -> lumenTimerUnitText(value, unit, spoken, locale) }
    ): LumenTimerSnapshot {
        val target = instant
        if (target == null || target !in -8640000000000000L..8640000000000000L || now !in -8640000000000000L..8640000000000000L) {
            return LumenTimerSnapshot(LumenTimerState.Invalid, 0, 0, "--:--", "--:--")
        }
        // Subtract as Double to avoid overflowing for opposite signed epoch values.
        val delta = (if (mode == LumenTimerMode.Countdown) target.toDouble() - now.toDouble() else now.toDouble() - target.toDouble()) / 1000.0
        val seconds = max(0.0, if (mode == LumenTimerMode.Countdown) ceil(delta) else floor(delta)).toLong()
        val minute = (if (mode == LumenTimerMode.Countdown) ceil(seconds / 60.0) else floor(seconds / 60.0)).toLong()
        val units = resolvedUnits
        val spoken = units.filter { it != LumenTimerUnit.Seconds }.ifEmpty { units }
        return LumenTimerSnapshot(
            if (mode == LumenTimerMode.Countdown && seconds == 0L) LumenTimerState.Complete else LumenTimerState.Running,
            seconds, minute,
            formatted(seconds, units, format == LumenTimerFormat.Clock, false, locale, formatUnit),
            formatted(if (spoken == listOf(LumenTimerUnit.Seconds)) seconds else minute * 60, spoken, false, true, locale, formatUnit)
        )
    }

    fun announcement(previous: LumenTimerSnapshot?, next: LumenTimerSnapshot): String? {
        if (announce == LumenTimerAnnounce.Off || previous == null) return null
        if (previous.state == LumenTimerState.Running && next.state == LumenTimerState.Complete) return completeLabel.trim().ifEmpty { "Timer complete" }
        if (announce == LumenTimerAnnounce.Minute && previous.state == LumenTimerState.Running && next.state == LumenTimerState.Running && previous.minute != next.minute) return next.spokenMinute
        return null
    }

    fun tickDelayMillis(now: Long): Long {
        val target = instant ?: return 1000
        // Separate remainders avoid overflowing subtraction on malformed host clock values.
        val remainder = (((now % 1000 - target % 1000) % 1000) + 1000) % 1000
        return 1000 - remainder
    }

    private fun formatted(seconds: Long, units: List<LumenTimerUnit>, clock: Boolean, spoken: Boolean,
                          locale: Locale, formatUnit: (Long, LumenTimerUnit, Boolean) -> String): String {
        var remaining = seconds
        val parts = units.map { unit ->
            val amount = remaining / unit.seconds
            remaining -= amount * unit.seconds
            unit to amount
        }
        if (clock) {
            val digits = NumberFormat.getIntegerInstance(locale).apply { minimumIntegerDigits = 2; isGroupingUsed = false }
            val shown = if (parts.size > 1 && parts.first().first == LumenTimerUnit.Days && parts.first().second == 0L) parts.drop(1) else parts
            return shown.joinToString(":") { digits.format(it.second) }
        }
        val first = parts.indexOfFirst { it.second > 0 }.let { if (it < 0) parts.lastIndex else it }
        return parts.drop(first).joinToString(if (spoken) ", " else " ") { (unit, value) -> formatUnit(value, unit, spoken) }
    }
}

internal fun lumenTimerUnitText(value: Long, unit: LumenTimerUnit, spoken: Boolean, locale: Locale): String {
    val digits = NumberFormat.getIntegerInstance(locale).apply { isGroupingUsed = false }.format(value)
    return if (spoken) "$digits ${unit.singular}${if (value == 1L) "" else "s"}" else "$digits${unit.abbreviation}"
}

internal class LumenTimerSession {
    private var instant: Long? = null
    private var mode: LumenTimerMode? = null
    private var previous: LumenTimerSnapshot? = null
    var completed: Boolean = false
        private set

    /** Mount uses the displayed clock; a changed identity cannot reuse a stopped timer's old clock. */
    fun seed(config: LumenTimerConfiguration, displayedAt: Long, now: Long, locale: Locale,
             formatUnit: (Long, LumenTimerUnit, Boolean) -> String): Long? {
        if (previous != null && instant == config.instant && mode == config.mode) return null
        val baseline = if (mode == null) displayedAt else now
        update(config, baseline, locale, formatUnit)
        return baseline
    }

    fun update(config: LumenTimerConfiguration, now: Long, locale: Locale,
               formatUnit: (Long, LumenTimerUnit, Boolean) -> String): Triple<LumenTimerSnapshot, String?, Boolean> {
        if (instant != config.instant || mode != config.mode) {
            instant = config.instant; mode = config.mode; previous = null; completed = false
        }
        val next = config.snapshot(now, locale, formatUnit)
        val didComplete = !completed && previous?.state == LumenTimerState.Running && next.state == LumenTimerState.Complete
        val message = if (completed) null else config.announcement(previous, next)
        completed = completed || didComplete
        previous = next
        return Triple(next, message, didComplete)
    }
}
