// cspell:words minuto segundos
package com.santi020k.lumen

import java.util.Locale
import org.junit.Assert.*
import org.junit.Test

class TimerTest {
    private val unitText: (Long, LumenTimerUnit, Boolean) -> String = { value, unit, spoken -> lumenTimerUnitText(value, unit, spoken, Locale.US) }

    @Test fun roundingClampingAndInvalidInstantsMatchWeb() {
        val countdown = LumenTimerConfiguration(to = 1250)
        assertEquals(2L, countdown.snapshot(0).seconds)
        assertEquals(1L, countdown.snapshot(250).seconds)
        assertEquals(LumenTimerState.Complete, countdown.snapshot(1250).state)
        assertEquals(250L, countdown.tickDelayMillis(0))
        val elapsed = LumenTimerConfiguration(mode = LumenTimerMode.Elapsed, from = 1000)
        assertEquals(0L, elapsed.snapshot(0).seconds)
        assertEquals(1L, elapsed.snapshot(2999).seconds)
        assertEquals(LumenTimerState.Invalid, LumenTimerConfiguration().snapshot(0).state)
        assertEquals("--:--", LumenTimerConfiguration(to = Long.MAX_VALUE).snapshot(0).text)
    }

    @Test fun unitOrderingOverflowHoursAndAnnouncements() {
        val config = LumenTimerConfiguration(mode = LumenTimerMode.Elapsed, from = 0,
            units = listOf(LumenTimerUnit.Seconds, LumenTimerUnit.Hours, LumenTimerUnit.Minutes, LumenTimerUnit.Hours),
            announce = LumenTimerAnnounce.Minute)
        assertEquals("25:01:01", config.snapshot(90061000, Locale.US).text)
        val previous = config.snapshot(59000, Locale.US)
        val next = config.snapshot(60000, Locale.US)
        assertNull(config.announcement(null, next))
        assertEquals(next.spokenMinute, config.announcement(previous, next))
        assertNull(config.announcement(next, config.snapshot(61000)))
        assertEquals("1 minuto 0 segundos", config.copy(format = LumenTimerFormat.Units).snapshot(60000, Locale.US) { value, unit, _ ->
            "$value ${if (unit == LumenTimerUnit.Minutes) "minuto" else "segundos"}"
        }.text)
    }

    @Test fun sessionCompletesOnceAcrossForegroundAndClockCorrections() {
        val session = LumenTimerSession()
        val config = LumenTimerConfiguration(to = 2000, announce = LumenTimerAnnounce.Complete, completeLabel = "Done")
        assertFalse(session.update(config, 0, Locale.US, unitText).third)
        val foreground = session.update(config, 10000, Locale.US, unitText)
        assertEquals("Done", foreground.second)
        assertTrue(foreground.third)
        assertFalse(session.update(config, 11000, Locale.US, unitText).third)
        session.update(config, 0, Locale.US, unitText)
        assertFalse(session.update(config, 3000, Locale.US, unitText).third)
        val retarget = config.copy(to = 20000)
        assertFalse(session.update(retarget, 15000, Locale.US, unitText).third)
        assertTrue(session.update(retarget, 20000, Locale.US, unitText).third)
        assertFalse(LumenTimerSession().update(config, 10000, Locale.US, unitText).third)
    }
    @Test fun delayedEffectStartupUsesRenderedBaseline() {
        val config = LumenTimerConfiguration(to = 1000)
        val session = LumenTimerSession()
        session.seed(config, 0, 2000, Locale.US, unitText)
        assertTrue(session.update(config, 2000, Locale.US, unitText).third)
        val rollback = session.update(config, 0, Locale.US, unitText)
        assertEquals(LumenTimerState.Running, rollback.first.state)
        assertFalse(session.update(config, 2000, Locale.US, unitText).third)
    }

    @Test fun expiredRetargetUsesFreshClockInsteadOfCompletedDisplay() {
        val session = LumenTimerSession()
        val original = LumenTimerConfiguration(to = 1000, announce = LumenTimerAnnounce.Complete)
        session.seed(original, 0, 0, Locale.US, unitText)
        assertTrue(session.update(original, 1000, Locale.US, unitText).third)
        val expired = original.copy(to = 5000)
        assertEquals(10000L, session.seed(expired, 1000, 10000, Locale.US, unitText))
        val result = session.update(expired, 10000, Locale.US, unitText)
        assertEquals(LumenTimerState.Complete, result.first.state)
        assertNull(result.second)
        assertFalse(result.third)
        val future = original.copy(to = 12000)
        session.seed(future, 10000, 10000, Locale.US, unitText)
        assertTrue(session.update(future, 12000, Locale.US, unitText).third)
    }

}
