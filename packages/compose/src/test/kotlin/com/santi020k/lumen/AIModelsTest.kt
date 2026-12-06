// cspell:ignore FEFF
package com.santi020k.lumen

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class AIModelsTest {
    @Test
    fun promptLimitFallsBackBelowOne() {
        assertEquals(4000, normalizeLumenPromptLimit(0))
        assertEquals(4000, normalizeLumenPromptLimit(-12))
        assertEquals(4000, normalizeLumenPromptLimit(Int.MIN_VALUE))
        assertEquals(1, normalizeLumenPromptLimit(1))
        assertEquals(Int.MAX_VALUE, normalizeLumenPromptLimit(Int.MAX_VALUE))
    }

    @Test
    fun promptSubmitNeedsTrimmedTextWithinTheLimit() {
        assertTrue(canSubmitLumenPrompt("Hello"))
        assertFalse(canSubmitLumenPrompt(""))
        assertFalse(canSubmitLumenPrompt(" \n\t "))
        // JavaScript trim also removes the byte order mark and Unicode space separators.
        assertFalse(canSubmitLumenPrompt("\uFEFF\u00A0\u2003\u3000"))
        // ...but not the information separators that Kotlin's own trim would remove.
        assertTrue(canSubmitLumenPrompt("\u001C"))
        assertTrue(canSubmitLumenPrompt("abc", 3))
        assertFalse(canSubmitLumenPrompt("abcd", 3))
        // Surrounding whitespace still counts toward the limit, as the field's length does.
        assertFalse(canSubmitLumenPrompt(" abc", 3))
        // An invalid limit falls back to the default instead of blocking every prompt.
        assertTrue(canSubmitLumenPrompt("abc", 0))
        assertEquals("Ship it", trimLumenPrompt("\n  Ship it \uFEFF"))
    }

    @Test
    fun composerControlsFollowDisabledPendingAndText() {
        assertEquals(LumenPromptComposerControls(sendEnabled = true, stopVisible = false, stopEnabled = true),
            resolveLumenPromptComposerControls("Hi", 4000, disabled = false, pending = false))
        assertFalse(resolveLumenPromptComposerControls("   ", 4000, disabled = false, pending = false).sendEnabled)
        assertFalse(resolveLumenPromptComposerControls("Too long", 3, disabled = false, pending = false).sendEnabled)

        val pending = resolveLumenPromptComposerControls("Hi", 4000, disabled = false, pending = true)
        assertFalse(pending.sendEnabled)
        assertTrue(pending.stopVisible)
        assertTrue(pending.stopEnabled)

        val disabledPending = resolveLumenPromptComposerControls("Hi", 4000, disabled = true, pending = true)
        assertFalse(disabledPending.sendEnabled)
        assertTrue(disabledPending.stopVisible)
        assertFalse(disabledPending.stopEnabled)

        val disabledIdle = resolveLumenPromptComposerControls("Hi", 4000, disabled = true, pending = false)
        assertFalse(disabledIdle.sendEnabled)
        assertFalse(disabledIdle.stopVisible)
    }

    @Test
    fun promptEditsWithinTheLimitOrShorteningPass() {
        assertEquals(LumenPromptEdit.Accepted, limitLumenPromptText("ab", "abc", 3))
        // Deletions always pass, even when host text sits above the limit.
        assertEquals(LumenPromptEdit.Accepted, limitLumenPromptText("abcde", "abcd", 3))
        assertEquals(LumenPromptEdit.Accepted, limitLumenPromptText("abcde", "", 3))
        // A same-length replacement does not grow the text, so it passes too.
        assertEquals(LumenPromptEdit.Accepted, limitLumenPromptText("abcde", "abXde", 3))
    }

    @Test
    fun promptInsertionIsCutToTheRoomLeftWithoutTouchingTheTail() {
        // Pasting "XYZ" after "Hello" keeps the whole tail and only the first inserted character.
        assertEquals(LumenPromptEdit.Cut("HelloX world", 6), limitLumenPromptText("Hello world", "HelloXYZ world", 12))
        assertEquals(LumenPromptEdit.Cut("XYHello world", 2), limitLumenPromptText("Hello world", "XYZHello world", 13))
        assertEquals(LumenPromptEdit.Cut("Hello worldXY", 13), limitLumenPromptText("Hello world", "Hello worldXYZ", 13))
        assertEquals(LumenPromptEdit.Cut("abcde", 5), limitLumenPromptText("", "abcdefgh", 5))
        // "llo wo" selected and replaced by a longer paste: the removed text frees room for 7 characters.
        assertEquals(LumenPromptEdit.Cut("He1234567rld", 9), limitLumenPromptText("Hello world", "He123456789rld", 12))
        assertEquals(LumenPromptEdit.Cut("x".repeat(4000), 4000), limitLumenPromptText("", "x".repeat(1_000_000), 0))
    }

    @Test
    fun promptInsertionIsRejectedWithoutRoom() {
        assertEquals(LumenPromptEdit.Rejected, limitLumenPromptText("abc", "abcd", 3))
        assertEquals(LumenPromptEdit.Rejected, limitLumenPromptText("Hello world", "HelloX world", 11))
        // Host text above the limit cannot grow.
        assertEquals(LumenPromptEdit.Rejected, limitLumenPromptText("abcde", "abcdef", 3))
    }

    @Test
    fun promptCutsNeverSplitSurrogatePairs() {
        // One unit of room cannot hold an emoji, so the insertion is rejected rather than split.
        assertEquals(LumenPromptEdit.Rejected, limitLumenPromptText("ab", "a😀b", 3))
        assertEquals(LumenPromptEdit.Cut("a😀", 3), limitLumenPromptText("a", "a😀😀", 3))
        assertEquals(LumenPromptEdit.Cut("a😀b", 3), limitLumenPromptText("ab", "a😀😀b", 4))
        // 😃 and 😀 share a high surrogate; the shared unit is not mistaken for unchanged text.
        assertEquals(LumenPromptEdit.Rejected, limitLumenPromptText("😀", "😃😀", 3))
        assertEquals(LumenPromptEdit.Cut("😃😀", 2), limitLumenPromptText("😀", "😃😃😀", 4))
    }

    @Test
    fun announcementsOpenOnlyAfterTheFirstChange() {
        val gate = LumenAnnouncementGate("Writing…")
        assertFalse(gate.observe("Writing…"))
        assertFalse(gate.observe("Writing…"))
        assertTrue(gate.observe("Answered in 4 seconds"))
        // Once a status has changed, later changes (including a return to the first value) announce.
        assertTrue(gate.observe("Writing…"))
        assertTrue(gate.open)
    }

    @Test
    fun reasoningOpensWhileStreamingAndRespectsThePerson() {
        assertTrue(lumenReasoningInitiallyExpanded(LumenStreamStatus.Streaming))
        assertFalse(lumenReasoningInitiallyExpanded(LumenStreamStatus.Complete))

        assertTrue(resolveLumenReasoningExpanded(false, LumenStreamStatus.Idle, LumenStreamStatus.Streaming, userToggled = false))
        assertFalse(resolveLumenReasoningExpanded(true, LumenStreamStatus.Streaming, LumenStreamStatus.Complete, userToggled = false))
        assertFalse(resolveLumenReasoningExpanded(true, LumenStreamStatus.Streaming, LumenStreamStatus.Error, userToggled = false))
        // Without collapseOnComplete the disclosure stays open after streaming.
        assertTrue(resolveLumenReasoningExpanded(true, LumenStreamStatus.Streaming, LumenStreamStatus.Complete,
            userToggled = false, collapseOnComplete = false))
        // Changes that do not start or end streaming keep the current state.
        assertTrue(resolveLumenReasoningExpanded(true, LumenStreamStatus.Complete, LumenStreamStatus.Error, userToggled = false))
        assertFalse(resolveLumenReasoningExpanded(false, LumenStreamStatus.Idle, LumenStreamStatus.Complete, userToggled = false))
        // The same status never changes it.
        assertFalse(resolveLumenReasoningExpanded(false, LumenStreamStatus.Streaming, LumenStreamStatus.Streaming, userToggled = false))
        // Once the person toggles, their choice wins in both directions.
        assertFalse(resolveLumenReasoningExpanded(false, LumenStreamStatus.Complete, LumenStreamStatus.Streaming, userToggled = true))
        assertTrue(resolveLumenReasoningExpanded(true, LumenStreamStatus.Streaming, LumenStreamStatus.Complete, userToggled = true))
    }

    @Test
    fun feedbackTogglesAndClears() {
        assertEquals(LumenMessageFeedback.Positive, nextLumenMessageFeedback(null, LumenMessageFeedback.Positive))
        assertNull(nextLumenMessageFeedback(LumenMessageFeedback.Positive, LumenMessageFeedback.Positive))
        assertEquals(LumenMessageFeedback.Negative, nextLumenMessageFeedback(LumenMessageFeedback.Positive, LumenMessageFeedback.Negative))
        assertNull(nextLumenMessageFeedback(LumenMessageFeedback.Negative, LumenMessageFeedback.Negative))
    }

    @Test
    fun messageActionsNeedAnEnabledMessageId() {
        assertFalse(isLumenMessageActionsInactive(disabled = false, messageId = "answer-1"))
        assertTrue(isLumenMessageActionsInactive(disabled = true, messageId = "answer-1"))
        assertTrue(isLumenMessageActionsInactive(disabled = false, messageId = ""))
        // Whitespace is still an identifier, as on the web.
        assertFalse(isLumenMessageActionsInactive(disabled = false, messageId = " "))
    }

    @Test
    fun approvalAnswersOnlyPendingRequestsWithAnId() {
        assertTrue(isLumenApprovalActionable(disabled = false, status = LumenApprovalStatus.Pending, requestId = "req-1"))
        assertFalse(isLumenApprovalActionable(disabled = true, status = LumenApprovalStatus.Pending, requestId = "req-1"))
        assertFalse(isLumenApprovalActionable(disabled = false, status = LumenApprovalStatus.Approved, requestId = "req-1"))
        assertFalse(isLumenApprovalActionable(disabled = false, status = LumenApprovalStatus.Rejected, requestId = "req-1"))
        assertFalse(isLumenApprovalActionable(disabled = false, status = LumenApprovalStatus.Pending, requestId = ""))
    }

    @Test
    fun suggestionsTrimDropEmptyLabelsAndKeepDistinctDuplicates() {
        val resolved = normalizeLumenPromptSuggestions(
            listOf(
                LumenPromptSuggestion("  Summarize this  "),
                LumenPromptSuggestion("Draft a reply", "  Write a short, friendly reply  "),
                LumenPromptSuggestion("   "),
                LumenPromptSuggestion("", "Hidden value"),
                LumenPromptSuggestion("Explain", "   "),
                LumenPromptSuggestion("Summarize this"),
                LumenPromptSuggestion("Summarize this", "Summarize this")
            )
        )

        assertEquals(listOf("Summarize this", "Draft a reply", "Explain", "Summarize this", "Summarize this"), resolved.map { it.label })
        assertEquals(listOf("Summarize this", "Write a short, friendly reply", "Explain", "Summarize this", "Summarize this"),
            resolved.map { it.value })
        assertEquals(resolved.size, resolved.map { it.key }.toSet().size)
        // Keys are stable for the same input, so recomposition keeps each pill's state.
        assertEquals(resolved.map { it.key }, normalizeLumenPromptSuggestions(
            listOf(
                LumenPromptSuggestion("  Summarize this  "),
                LumenPromptSuggestion("Draft a reply", "  Write a short, friendly reply  "),
                LumenPromptSuggestion("   "),
                LumenPromptSuggestion("", "Hidden value"),
                LumenPromptSuggestion("Explain", "   "),
                LumenPromptSuggestion("Summarize this"),
                LumenPromptSuggestion("Summarize this", "Summarize this")
            )
        ).map { it.key })
        assertTrue(normalizeLumenPromptSuggestions(emptyList()).isEmpty())
        assertTrue(normalizeLumenPromptSuggestions(List(10_000) { LumenPromptSuggestion(" ") }).isEmpty())
    }

    @Test
    fun citationsOpenOnlySafeWebUrls() {
        listOf(
            "https://lumen.santi020k.com/docs",
            "http://example.com",
            "HTTPS://Example.com/path?q=1#top",
            "HtTp://example.com",
            "https://[::1]:8443/",
            "https://example.com:8080/a",
            "https://example.com:/a",
            "https://example.com?q=1",
            "https://example.com#top",
            // Characters browsers accept in paths and queries stay links.
            "https://example.com/search?filter[state]=open",
            "https://example.com/a|b/{c}^d?q=\"quoted\"",
            "https://example.com/%zz",
            "https://bücher.example/"
        ).forEach { assertEquals(it, resolveLumenCitationHref(it)) }

        listOf(
            null,
            "",
            "/docs/getting-started",
            "//evil.example",
            "docs/page",
            "javascript:alert(1)",
            "JaVaScRiPt:alert(1)",
            "data:text/html,hi",
            "file:///etc/hosts",
            "mailto:team@example.com",
            "ftp://example.com/file",
            "http:example.com",
            "https:/example.com",
            "https://",
            "https:///path",
            "https://:443/",
            "https://[]/",
            "https://[::1/",
            "https://example.com:abc/",
            "https://example.com:123456/",
            "https://example.com:99999/",
            "https://user:secret@example.com",
            "https://user@example.com",
            "https://@example.com",
            "HTTPS://USER@EXAMPLE.COM/",
            "https://example.com/a b",
            " https://example.com",
            "https://example.com/\n",
            "https://example.com\\@evil.example",
            "https://example.com/\u007F",
            "https://example.com/\u0000"
        ).forEach { assertNull("Expected $it to be rejected", resolveLumenCitationHref(it)) }

        // An "@" after the authority is path or query text, not credentials.
        assertEquals("https://example.com/@team?by=@ana", resolveLumenCitationHref("https://example.com/@team?by=@ana"))
        // Long adversarial values resolve in linear time.
        assertNull(resolveLumenCitationHref("https://" + "@".repeat(100_000)))
        assertNull(resolveLumenCitationHref("https://" + "[".repeat(100_000)))
        assertEquals("https://example.com/" + "a".repeat(100_000), resolveLumenCitationHref("https://example.com/" + "a".repeat(100_000)))
    }
}
