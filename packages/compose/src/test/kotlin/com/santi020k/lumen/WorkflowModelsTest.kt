package com.santi020k.lumen

import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntRect
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.LayoutDirection
import java.util.Locale
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class WorkflowModelsTest {
    private val english = Locale.US
    private val remaining: (Int) -> String = { lumenCharacterCountRemainingText(it, english) }
    private val over: (Int) -> String = { lumenCharacterCountOverText(it, english) }
    private val defaults = resolveLumenCharacterCountThresholds(listOf(20, 10, 0))

    private fun snapshot(text: String, max: Int?, thresholds: List<Int> = defaults) =
        lumenCharacterCountSnapshot(text, max, thresholds, remaining, over)

    @Test fun charactersAreCountedAsGraphemeClusters() {
        assertEquals(0, countLumenCharacters(""))
        assertEquals(5, countLumenCharacters("hello"))
        // A family emoji joined with zero-width joiners, a flag, and a letter with a combining accent.
        assertEquals(1, countLumenCharacters("👨‍👩‍👧"))
        assertEquals(1, countLumenCharacters("🇨🇴"))
        assertEquals(2, countLumenCharacters("éa"))
        // A long input is counted linearly.
        assertEquals(100_000, countLumenCharacters("a".repeat(100_000)))
    }

    @Test fun limitsAndThresholdsMirrorTheCoreContract() {
        assertEquals(280, resolveLumenCharacterCountMax(280))
        assertNull(resolveLumenCharacterCountMax(0))
        assertNull(resolveLumenCharacterCountMax(-4))
        assertNull(resolveLumenCharacterCountMax(1_000_000_001))
        assertEquals(1_000_000_000, resolveLumenCharacterCountMax(1_000_000_000))
        assertEquals(listOf(20, 10, 0), resolveLumenCharacterCountThresholds(listOf(0, 20, 10, 20, -1)))
        val many = resolveLumenCharacterCountThresholds((0..30).toList())
        assertEquals(12, many.size)
        assertEquals((0..11).toList().reversed(), many)
        assertEquals(emptyList<Int>(), resolveLumenCharacterCountThresholds(emptyList()))
    }

    @Test fun snapshotsReportWithinNearAndOverWithPluralText() {
        val within = snapshot("a".repeat(10), 100)
        assertEquals(LumenCharacterCountState.Within, within.state)
        assertEquals("90 characters left", within.text)
        val near = snapshot("a".repeat(80), 100)
        assertEquals(LumenCharacterCountState.Near, near.state)
        assertEquals("1 character left", snapshot("a".repeat(99), 100).text)
        val overLimit = snapshot("a".repeat(101), 100)
        assertEquals(LumenCharacterCountState.Over, overLimit.state)
        assertEquals("1 character over the limit", overLimit.text)
        assertEquals("2 characters over the limit", snapshot("a".repeat(102), 100).text)
        assertEquals("1,200 characters left", snapshot("", 1_200).text)
        // The highest threshold below the limit starts the near state; one at or above it never does.
        assertEquals(LumenCharacterCountState.Near, snapshot("aaaaa", 15).state)
        assertEquals(LumenCharacterCountState.Within, snapshot("aaaaa", 10).state)
        assertEquals(LumenCharacterCountState.Within, snapshot("a", 10, resolveLumenCharacterCountThresholds(listOf(20))).state)
        // Without a valid limit the counter shows nothing and stays within.
        val missing = snapshot("text", null)
        assertEquals("", missing.text)
        assertEquals(LumenCharacterCountState.Within, missing.state)
    }

    @Test fun announcementsSpeakOnlyWhenTypingCrossesAThresholdOrTheLimit() {
        val first = snapshot("a".repeat(79), 100)
        // First render is silent.
        assertNull(lumenCharacterCountAnnouncement(defaults, null, first))
        // Crossing 20 remaining downward speaks once; the next keystroke stays quiet.
        val crossed = snapshot("a".repeat(80), 100)
        assertEquals("20 characters left", lumenCharacterCountAnnouncement(defaults, first, crossed))
        assertNull(lumenCharacterCountAnnouncement(defaults, crossed, snapshot("a".repeat(81), 100)))
        // A paste that skips past several thresholds still speaks once.
        assertEquals("5 characters left", lumenCharacterCountAnnouncement(defaults, first, snapshot("a".repeat(95), 100)))
        // Deleting back above a threshold is silent.
        assertNull(lumenCharacterCountAnnouncement(defaults, crossed, first))
        // Going over and coming back within both speak; staying over does not.
        val atLimit = snapshot("a".repeat(100), 100)
        val overLimit = snapshot("a".repeat(101), 100)
        assertEquals("1 character over the limit", lumenCharacterCountAnnouncement(defaults, atLimit, overLimit))
        assertNull(lumenCharacterCountAnnouncement(defaults, overLimit, snapshot("a".repeat(102), 100)))
        assertEquals("0 characters left", lumenCharacterCountAnnouncement(defaults, overLimit, atLimit))
        // A changed limit is a new baseline.
        assertNull(lumenCharacterCountAnnouncement(defaults, snapshot("a".repeat(79), 100), snapshot("a".repeat(79), 90)))
        // Without a limit nothing is announced.
        assertNull(lumenCharacterCountAnnouncement(defaults, snapshot("a", null), snapshot("aa", null)))
    }

    @Test fun repeatedLiveRegionMessagesStillChangeTheText() {
        assertEquals("Saved", lumenLiveRegionText("", "Saved"))
        assertEquals("Saved ", lumenLiveRegionText("Saved", "Saved"))
        assertEquals("Saved", lumenLiveRegionText("Saved ", "Saved"))
    }

    @Test fun errorSummaryTrimsDropsBlanksAndPutsFormMessagesFirst() {
        val email = LumenFieldError("email", "  Enter an email address ")
        val entries = normalizeLumenErrorSummary(
            listOf(email, LumenFieldError("name", "   "), LumenFieldError("  ", "Orphan"), LumenFieldError("terms", "Accept the terms", focusable = false)),
            listOf(" ", " Check the highlighted fields ")
        )
        assertEquals(listOf("Check the highlighted fields", "Enter an email address", "Accept the terms"), entries.map { it.message })
        assertNull(entries[0].error)
        // The host keeps its own error value for focus handling.
        assertEquals(email, entries[1].error)
        assertFalse(entries[2].error?.focusable ?: true)
        assertTrue(normalizeLumenErrorSummary(emptyList(), listOf("", "  ")).isEmpty())
    }

    @Test fun selectionCountsNormalizeAndFormatForTheLocale() {
        assertEquals(0, normalizeLumenSelectionCount(-3))
        assertEquals(4, normalizeLumenSelectionCount(4))
        assertEquals("1 selected", lumenSelectionCountText(1, english))
        assertEquals("1,234 selected", lumenSelectionCountText(1_234, english))
        assertEquals("1.234 selected", lumenSelectionCountText(1_234, Locale.GERMANY))
    }

    @Test fun selectionAnnouncementsSkipUnchangedCountsAndSayClearedAtZero() {
        assertNull(resolveLumenSelectionAnnouncement(3, 3, "3 selected", "Selection cleared"))
        assertEquals("4 selected", resolveLumenSelectionAnnouncement(3, 4, "4 selected", "Selection cleared"))
        assertEquals("Selection cleared", resolveLumenSelectionAnnouncement(3, 0, "0 selected", "Selection cleared"))
        assertEquals("1 selected", resolveLumenSelectionAnnouncement(0, 1, "1 selected", "Selection cleared"))
    }

    @Test fun throttleSpeaksTheLatestMessageOncePerWait() {
        val throttle = LumenAnnouncementThrottle()
        assertTrue(throttle.offer("1 selected"))
        // Messages during the wait replace the pending one without starting another wait.
        assertFalse(throttle.offer("2 selected"))
        assertFalse(throttle.offer("3 selected"))
        assertEquals("3 selected", throttle.flush())
        assertNull(throttle.flush())
        assertTrue(throttle.offer("Selection cleared"))
        assertEquals("Selection cleared", throttle.flush())
    }

    @Test fun stepsStartKeepsReadableNumbers() {
        assertEquals(1, resolveLumenStepsStart(1))
        assertEquals(4, resolveLumenStepsStart(4))
        assertEquals(0, resolveLumenStepsStart(0))
        assertEquals(-3, resolveLumenStepsStart(-3))
        assertEquals(1_000_000, resolveLumenStepsStart(1_000_000))
        assertEquals(-1_000_000, resolveLumenStepsStart(-1_000_000))
        assertEquals(1, resolveLumenStepsStart(1_000_001))
        assertEquals(1, resolveLumenStepsStart(-1_000_001))
        assertEquals(1, resolveLumenStepsStart(Int.MIN_VALUE))
        assertEquals(1, resolveLumenStepsStart(Int.MAX_VALUE))
    }

    @Test fun stepTitlesAnnounceTheNumberTheirMarkerShows() {
        assertEquals("3. Install", lumenStepsAccessibleTitle("3", "Install"))
        assertEquals("1,000. Ship it", lumenStepsAccessibleTitle(formatLumenCount(1_000, english), "Ship it"))
    }

    @Test fun floatingBadgeCapsAndHidesZero() {
        assertNull(lumenFloatingBadgeText(0, 99, showZero = false, locale = english))
        assertNull(lumenFloatingBadgeText(-2, 99, showZero = false, locale = english))
        assertEquals("0", lumenFloatingBadgeText(0, 99, showZero = true, locale = english))
        assertEquals("7", lumenFloatingBadgeText(7, 99, showZero = false, locale = english))
        assertEquals("99", lumenFloatingBadgeText(99, 99, showZero = false, locale = english))
        assertEquals("99+", lumenFloatingBadgeText(100, 99, showZero = false, locale = english))
        assertEquals("9+", lumenFloatingBadgeText(12, 9, showZero = false, locale = english))
        assertEquals("1", lumenFloatingBadgeText(1, 1, showZero = false, locale = english))
        // A cap below one falls back to the default 99, as every adapter does.
        assertEquals("5", lumenFloatingBadgeText(5, 0, showZero = false, locale = english))
        assertEquals("99+", lumenFloatingBadgeText(120, -3, showZero = false, locale = english))
        assertEquals("99+", lumenFloatingBadgeText(Int.MAX_VALUE, Int.MIN_VALUE, showZero = false, locale = english))
    }

    @Test fun statGroupColumnsFitTheWidthWithoutEmptyTracks() {
        // 160 dp minimum and a 16 dp gap at density 1.
        assertEquals(2, lumenStatGroupColumns(360, 4, 160, 16))
        assertEquals(3, lumenStatGroupColumns(520, 4, 160, 16))
        assertEquals(4, lumenStatGroupColumns(700, 4, 160, 16))
        // Auto-fit drops empty tracks so a short group fills the row.
        assertEquals(2, lumenStatGroupColumns(1_200, 2, 160, 16))
        // A narrow width still shows one column.
        assertEquals(1, lumenStatGroupColumns(120, 4, 160, 16))
        assertEquals(1, lumenStatGroupColumns(360, 0, 160, 16))
        // Dividers remove the gap.
        assertEquals(3, lumenStatGroupColumns(480, 3, 160, 0))
        assertEquals(5, lumenStatGroupColumns(null, 5, 160, 16))
        assertEquals(4, lumenStatGroupColumns(Int.MAX_VALUE, 4, 160, 16))
    }

    @Test fun filterControlsWrapAtTheBasisAndTheFirstGrowsTwice() {
        // Two 192 controls fit in 400 with an 8 gap; 8 free pixels go 2:1 to the first.
        assertEquals(listOf(listOf(197, 195)), lumenFilterControlLines(2, 400, 192, 8))
        // Three controls wrap to two lines; the second line's control fills it.
        assertEquals(listOf(listOf(197, 195), listOf(400)), lumenFilterControlLines(3, 400, 192, 8))
        // A line narrower than the basis shrinks its control.
        assertEquals(listOf(listOf(150), listOf(150)), lumenFilterControlLines(2, 150, 192, 8))
        assertEquals(emptyList<List<Int>>(), lumenFilterControlLines(0, 400, 192, 8))
    }

    @Test fun repeatedFilterIdsKeepTheFirstFilter() {
        val status = LumenActiveFilter("status", "Status", "Open")
        val owner = LumenActiveFilter("owner", "Owner", "Ana")
        val repeated = LumenActiveFilter("status", "Status", "Closed")
        assertEquals(listOf(status, owner), lumenUniqueFilters(listOf(status, owner, repeated)))
        assertEquals(listOf(status, owner), lumenUniqueFilters(listOf(status, owner)))
        assertEquals(emptyList<LumenActiveFilter>(), lumenUniqueFilters(emptyList()))
    }

    @Test fun repeatedSpeedDialValuesKeepTheFirstAction() {
        val note = LumenSpeedDialAction("New note", value = "create")
        val upload = LumenSpeedDialAction("Upload file")
        val repeated = LumenSpeedDialAction("New document", value = "create")
        // The value defaults to the label, so a repeated label without a value also repeats.
        val sameLabel = LumenSpeedDialAction("Upload file", LumenChromeIcons.ArrowUp)
        assertEquals(listOf(note, upload), lumenUniqueSpeedDialActions(listOf(note, upload, repeated, sameLabel)))
    }

    @Test fun speedDialSidesMirrorHorizontallyInRightToLeftLayouts() {
        assertEquals(LumenSpeedDialSide.Top, lumenSpeedDialSide(LumenSpeedDialDirection.Up, LayoutDirection.Rtl))
        assertEquals(LumenSpeedDialSide.Bottom, lumenSpeedDialSide(LumenSpeedDialDirection.Down, LayoutDirection.Rtl))
        assertEquals(LumenSpeedDialSide.Left, lumenSpeedDialSide(LumenSpeedDialDirection.Left, LayoutDirection.Ltr))
        assertEquals(LumenSpeedDialSide.Right, lumenSpeedDialSide(LumenSpeedDialDirection.Right, LayoutDirection.Ltr))
        assertEquals(LumenSpeedDialSide.Right, lumenSpeedDialSide(LumenSpeedDialDirection.Left, LayoutDirection.Rtl))
        assertEquals(LumenSpeedDialSide.Left, lumenSpeedDialSide(LumenSpeedDialDirection.Right, LayoutDirection.Rtl))
    }

    @Test fun speedDialActionsSitBesideTheTriggerAndStayInTheWindow() {
        val trigger = IntRect(300, 700, 356, 756)
        val window = IntSize(400, 800)
        // Actions 120 x 140 inside a 24 inset: 168 x 188 popup.
        val popup = IntSize(168, 188)
        // With room on both sides the actions center on the trigger: 200 - 60 = 140.
        val centered = lumenSpeedDialPopupPosition(IntRect(172, 700, 228, 756), popup, window, LumenSpeedDialSide.Top, 10, 24, 8)
        assertEquals(140, centered.x + 24)
        // The actions' bottom edge sits 10 above the trigger: 700 - 10 = 690 = y + 24 + 140.
        assertEquals(690, centered.y + 24 + 140)
        // Centering near the right edge would overflow, so the actions line up with the trigger's
        // right edge instead of being pushed against the window: 386 - 120 = 266.
        val above = lumenSpeedDialPopupPosition(IntRect(330, 700, 386, 756), popup, window, LumenSpeedDialSide.Top, 10, 24, 8)
        assertEquals(266, above.x + 24)
        // Near the left edge they line up with the trigger's left edge, below it.
        val below = lumenSpeedDialPopupPosition(IntRect(20, 20, 76, 76), popup, window, LumenSpeedDialSide.Bottom, 10, 24, 8)
        assertEquals(IntOffset(20, 86), IntOffset(below.x + 24, below.y + 24))
        // A trigger closer to the edge than the padding still leaves the actions 8 inside the window.
        val tight = lumenSpeedDialPopupPosition(IntRect(352, 700, 398, 746), popup, window, LumenSpeedDialSide.Top, 10, 24, 8)
        assertEquals(400 - 8 - 120, tight.x + 24)
        val tightStart = lumenSpeedDialPopupPosition(IntRect(2, 700, 58, 756), popup, window, LumenSpeedDialSide.Top, 10, 24, 8)
        assertEquals(8, tightStart.x + 24)
        // Sideways stacks center vertically on the trigger.
        val left = lumenSpeedDialPopupPosition(trigger, IntSize(300, 88), window, LumenSpeedDialSide.Left, 10, 24, 8)
        assertEquals(IntOffset(300 - 10 - 252 - 24, 728 - 44), left)
        val right = lumenSpeedDialPopupPosition(IntRect(20, 300, 76, 356), IntSize(300, 88), window, LumenSpeedDialSide.Right, 10, 24, 8)
        assertEquals(86, right.x + 24)
        // A tall sideways stack near the bottom lines up with the trigger's bottom edge: 786 - 100.
        val low = lumenSpeedDialPopupPosition(IntRect(20, 730, 76, 786), IntSize(300, 148), window, LumenSpeedDialSide.Right, 10, 24, 8)
        assertEquals(686, low.y + 24)
        // A stack wider than the window keeps its start 8 inside.
        val wide = lumenSpeedDialPopupPosition(IntRect(172, 700, 228, 756), IntSize(500, 188), window, LumenSpeedDialSide.Top, 10, 24, 8)
        assertEquals(8, wide.x + 24)
    }
}
