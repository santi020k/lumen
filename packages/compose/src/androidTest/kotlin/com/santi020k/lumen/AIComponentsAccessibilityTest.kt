package com.santi020k.lumen

import androidx.activity.ComponentActivity
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.Text
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.platform.InterceptPlatformTextInput
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.platform.PlatformTextInputInterceptor
import androidx.compose.ui.platform.UriHandler
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.assertHasClickAction
import androidx.compose.ui.test.assertHasNoClickAction
import androidx.compose.ui.test.assertHeightIsAtLeast
import androidx.compose.ui.test.assertIsEnabled
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.assertIsOff
import androidx.compose.ui.test.assertIsOn
import androidx.compose.ui.test.assertTextContains
import androidx.compose.ui.test.getBoundsInRoot
import androidx.compose.ui.test.assertWidthIsAtLeast
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onAllNodesWithContentDescription
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performKeyInput
import androidx.compose.ui.test.performTextInput
import androidx.compose.ui.test.performTextInputSelection
import androidx.compose.ui.test.performTextReplacement
import androidx.compose.ui.test.pressKey
import androidx.compose.ui.test.withKeyDown
import androidx.compose.ui.text.TextRange
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.awaitCancellation
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

class AIComponentsAccessibilityTest {
    @get:Rule val rule = createAndroidComposeRule<ComponentActivity>()

    private val politeLiveRegion = SemanticsMatcher.expectValue(SemanticsProperties.LiveRegion, LiveRegionMode.Polite)

    private val noLiveRegion = SemanticsMatcher.keyNotDefined(SemanticsProperties.LiveRegion)

    private fun stateDescription(value: String) = SemanticsMatcher.expectValue(SemanticsProperties.StateDescription, value)

    @Test
    fun promptComposerSendsTrimmedTextLimitsInputAndShowsStopOnlyWhilePending() {
        val value = mutableStateOf("  Hello  ")
        val pending = mutableStateOf(false)
        val sent = mutableListOf<String>()
        var stops = 0
        rule.setContent {
            LumenTheme {
                LumenPromptComposer(
                    value = value.value, onValueChange = { value.value = it }, onSubmit = { sent += it },
                    maxLength = 5, pending = pending.value, onStop = { stops++ }
                )
            }
        }

        rule.onNodeWithContentDescription("Stop").assertDoesNotExist()
        rule.onNodeWithContentDescription("Send").assertHeightIsAtLeast(48.dp).assertWidthIsAtLeast(48.dp)
        // Nine characters exceed the five-character limit, so send stays off until the host shortens the text.
        rule.onNodeWithContentDescription("Send").assertIsNotEnabled()
        rule.runOnIdle { value.value = " Hi " }
        rule.onNodeWithContentDescription("Send").assertIsEnabled().performClick()
        rule.runOnIdle {
            assertEquals(listOf("Hi"), sent)
            // The composer never clears the host's text itself.
            assertEquals(" Hi ", value.value)
            value.value = ""
        }
        rule.onNodeWithContentDescription("Message").performTextReplacement("abcdefgh")
        rule.runOnIdle { assertEquals("abcde", value.value) }
        rule.runOnIdle { value.value = "   " }
        rule.onNodeWithContentDescription("Send").assertIsNotEnabled()
        rule.runOnIdle { value.value = "Hi"; pending.value = true }
        rule.onNodeWithContentDescription("Send").assertIsNotEnabled()
        // Send comes before stop, as on the web and the other native adapters.
        val send = rule.onNodeWithContentDescription("Send").getBoundsInRoot()
        val stop = rule.onNodeWithContentDescription("Stop").getBoundsInRoot()
        assertTrue(send.right <= stop.left)
        rule.onNodeWithContentDescription("Stop").assertIsEnabled().performClick()
        rule.runOnIdle { assertEquals(1, stops) }
    }

    @Test
    fun promptComposerCutsOnlyTheInsertedTextAndKeepsTheCaretAfterIt() {
        val value = mutableStateOf("Hello world")
        // Drive the field through semantics without asynchronous system-keyboard updates.
        val interceptor = PlatformTextInputInterceptor { _, _ -> awaitCancellation() }
        rule.setContent {
            InterceptPlatformTextInput(interceptor) {
                LumenTheme { LumenPromptComposer(value.value, { value.value = it }, {}, maxLength = 12) }
            }
        }

        val field = rule.onNodeWithContentDescription("Message")
        field.performClick()
        field.performTextInputSelection(TextRange(5))
        field.performTextInput("XYZ")
        rule.runOnIdle { assertEquals("HelloX world", value.value) }
        field.assert(SemanticsMatcher.expectValue(SemanticsProperties.TextSelectionRange, TextRange(6)))
        // At the limit nothing more is inserted, and deleting still works.
        field.performTextInput("Q")
        rule.runOnIdle { assertEquals("HelloX world", value.value) }
        field.performTextReplacement("Hi")
        rule.runOnIdle { assertEquals("Hi", value.value) }
    }

    @Test
    fun promptComposerSubmitsOnPlainHardwareEnterOnly() {
        val value = mutableStateOf("Draft")
        val sent = mutableListOf<String>()
        rule.setContent {
            LumenTheme {
                LumenPromptComposer(value.value, { value.value = it }, { sent += it }, submitOnEnter = true)
            }
        }

        val field = rule.onNodeWithContentDescription("Message")
        field.performClick()
        field.performKeyInput { withKeyDown(Key.ShiftLeft) { pressKey(Key.Enter) } }
        rule.runOnIdle { assertTrue(sent.isEmpty()) }
        field.performKeyInput { pressKey(Key.Enter) }
        rule.runOnIdle { assertTrue(sent.isNotEmpty()); assertEquals("Draft", sent.first()) }
    }

    @Test
    fun reasoningFollowsStreamingUntilThePersonTogglesIt() {
        val status = mutableStateOf(LumenStreamStatus.Streaming)
        rule.setContent {
            LumenTheme { LumenReasoning("Thinking", status = status.value) { Text("Plan the answer") } }
        }

        rule.onNodeWithText("Plan the answer").assertExists()
        rule.onNodeWithText("Thinking").assertHeightIsAtLeast(48.dp).assert(stateDescription("Expanded"))
        rule.runOnIdle { status.value = LumenStreamStatus.Complete }
        rule.onNodeWithText("Plan the answer").assertDoesNotExist()
        rule.onNodeWithText("Thinking").assert(stateDescription("Collapsed")).performClick()
        rule.onNodeWithText("Plan the answer").assertExists()
        rule.runOnIdle { status.value = LumenStreamStatus.Streaming }
        rule.waitForIdle()
        rule.runOnIdle { status.value = LumenStreamStatus.Complete }
        // The person opened it, so the end of streaming no longer closes it.
        rule.onNodeWithText("Plan the answer").assertExists()
    }

    @Test
    fun streamMessageAnnouncesStatusChangesButNotTheFirstRender() {
        val label = mutableStateOf("Writing…")
        rule.setContent {
            LumenTheme {
                LumenStreamMessage(statusLabel = label.value, status = LumenStreamStatus.Streaming) { Text("Partial answer") }
            }
        }

        rule.onNodeWithContentDescription("Assistant").assertExists()
        // First render stays quiet; the status becomes a polite live region once it changes.
        rule.onNodeWithText("Writing…").assert(noLiveRegion)
        rule.runOnIdle { label.value = "Answered in 4 seconds" }
        rule.onNodeWithText("Answered in 4 seconds").assert(politeLiveRegion)
        rule.onNodeWithText("Partial answer").assert(noLiveRegion)
    }

    @Test
    fun messageActionsToggleRatingsAndDisableWithoutAMessageId() {
        val feedback = mutableStateOf<LumenMessageFeedback?>(null)
        val messageId = mutableStateOf("m1")
        val events = mutableListOf<Pair<String, LumenMessageFeedback?>>()
        var retries = 0
        rule.setContent {
            LumenTheme {
                LumenMessageActions(
                    messageId = messageId.value, copyValue = "Answer", retry = true, onRetry = { retries++ },
                    feedback = feedback.value, onFeedback = { id, next -> events += id to next; feedback.value = next }
                )
            }
        }

        rule.onNodeWithContentDescription("Good response").assertHeightIsAtLeast(48.dp).assertIsOff().performClick()
        rule.onNodeWithContentDescription("Good response").assertIsOn()
        rule.onNodeWithContentDescription("Bad response").performClick()
        rule.onNodeWithContentDescription("Bad response").assertIsOn().performClick()
        rule.runOnIdle {
            assertEquals(
                listOf("m1" to LumenMessageFeedback.Positive, "m1" to LumenMessageFeedback.Negative, "m1" to null),
                events
            )
            assertNull(feedback.value)
        }
        rule.onNodeWithContentDescription("Retry").performClick()
        rule.runOnIdle { assertEquals(1, retries); messageId.value = "" }
        rule.onNodeWithContentDescription("Retry").assertIsNotEnabled()
        rule.onNodeWithContentDescription("Good response").assertIsNotEnabled()
        rule.onNodeWithContentDescription("Copy").assertIsEnabled().assert(noLiveRegion).performClick()
        // The copy result is announced once; the reset to "Copy" after two seconds is silent.
        rule.onNodeWithContentDescription("Copied").assert(politeLiveRegion)
        rule.waitUntil(timeoutMillis = 5_000) {
            rule.onAllNodesWithContentDescription("Copy").fetchSemanticsNodes().isNotEmpty()
        }
        rule.onNodeWithContentDescription("Copy").assert(noLiveRegion)
    }

    @Test
    fun messageActionsShowOnlyTheHostRating() {
        val events = mutableListOf<LumenMessageFeedback?>()
        rule.setContent {
            LumenTheme {
                // The host records presses but never stores them, so the rating stays empty.
                LumenMessageActions(messageId = "m1", feedback = null, onFeedback = { _, next -> events += next })
            }
        }

        rule.onNodeWithContentDescription("Good response").performClick()
        rule.onNodeWithContentDescription("Good response").assertIsOff()
        rule.onNodeWithContentDescription("Good response").performClick()
        rule.runOnIdle { assertEquals(listOf(LumenMessageFeedback.Positive, LumenMessageFeedback.Positive), events) }
    }

    @Test
    fun messageActionsDropTheCopyResultWhenTheMessageChanges() {
        val messageId = mutableStateOf("m1")
        rule.setContent {
            LumenTheme { LumenMessageActions(messageId = messageId.value, copyValue = "Answer") }
        }

        rule.onNodeWithContentDescription("Copy").performClick()
        rule.onNodeWithContentDescription("Copied").assert(politeLiveRegion)
        rule.runOnIdle { messageId.value = "m2" }
        rule.onNodeWithContentDescription("Copy").assert(noLiveRegion)
    }

    @Test
    fun promptSuggestionsSendValuesAndRenderNothingWhenEmpty() {
        val suggestions = mutableStateOf(listOf(LumenPromptSuggestion(" Summarize "), LumenPromptSuggestion("Draft", "Draft a reply")))
        val disabled = mutableStateOf(false)
        val selected = mutableListOf<String>()
        rule.setContent {
            LumenTheme {
                LumenPromptSuggestions(suggestions.value, { selected += it }, enabled = !disabled.value)
            }
        }

        rule.onNodeWithText("Summarize").assertHeightIsAtLeast(48.dp).performClick()
        rule.onNodeWithText("Draft").performClick()
        rule.runOnIdle { assertEquals(listOf("Summarize", "Draft a reply"), selected); disabled.value = true }
        rule.onNodeWithText("Draft").assertIsNotEnabled()
        rule.runOnIdle { suggestions.value = listOf(LumenPromptSuggestion("   ")) }
        rule.onNodeWithContentDescription("Suggested prompts").assertDoesNotExist()
    }

    @Test
    fun toolActivityAnnouncesStatusChangesWhetherOrNotItIsExpanded() {
        val status = mutableStateOf("Searching…")
        rule.setContent {
            LumenTheme {
                LumenToolActivity(label = "Search docs", statusLabel = status.value, status = LumenToolStatus.Running) {
                    Text("Query details")
                }
            }
        }

        // Collapsed, the summary speaks the status too, quietly at first.
        rule.onNodeWithText("Search docs").assert(stateDescription("Collapsed")).assertTextContains("Searching…")
            .assert(noLiveRegion)
        rule.runOnIdle { status.value = "Found 3 results" }
        rule.onNodeWithText("Search docs").assertTextContains("Found 3 results").assert(politeLiveRegion)
        rule.onNodeWithText("Search docs").performClick()
        rule.onNodeWithText("Search docs").assert(stateDescription("Expanded"))
        // Expanding shows the status in the body without re-announcing it.
        rule.onNodeWithText("Found 3 results").assert(noLiveRegion)
        rule.onNodeWithText("Query details").assertExists()
        rule.runOnIdle { status.value = "Done" }
        rule.onNodeWithText("Done").assert(politeLiveRegion)
    }

    @Test
    fun approvalCardAnswersOnlyAPendingRequest() {
        val status = mutableStateOf(LumenApprovalStatus.Pending)
        val requestId = mutableStateOf("r1")
        val statusLabel = mutableStateOf("Waiting for you")
        val responses = mutableListOf<Pair<String, LumenApprovalResponse>>()
        rule.setContent {
            LumenTheme {
                LumenApprovalCard(
                    label = "Delete files?", requestId = requestId.value, statusLabel = statusLabel.value,
                    onResponse = { id, response -> responses += id to response }, status = status.value
                ) { Text("Three files") }
            }
        }

        rule.onNodeWithContentDescription("Delete files?").assertExists()
        rule.onNodeWithText("Waiting for you").assert(noLiveRegion)
        rule.onNodeWithText("Reject").performClick()
        rule.runOnIdle {
            assertEquals(listOf("r1" to LumenApprovalResponse.Reject), responses)
            status.value = LumenApprovalStatus.Rejected
            statusLabel.value = "Rejected"
        }
        rule.onNodeWithText("Rejected").assert(politeLiveRegion)
        rule.onNodeWithText("Approve").assertIsNotEnabled()
        rule.onNodeWithText("Reject").assertIsNotEnabled()
        rule.runOnIdle { status.value = LumenApprovalStatus.Pending; requestId.value = "" }
        rule.onNodeWithText("Approve").assertIsNotEnabled()
    }

    @Test
    fun sourceCitationLinksOnlySafeWebUrls() {
        val opened = mutableListOf<String>()
        val handler = object : UriHandler {
            override fun openUri(uri: String) {
                opened += uri
            }
        }
        rule.setContent {
            LumenTheme {
                CompositionLocalProvider(LocalUriHandler provides handler) {
                    Column {
                        LumenSourceCitation("Docs", "https://example.com/docs")
                        LumenSourceCitation("Notes", "javascript:alert(1)")
                        LumenSourceCitation("Local", "/notes")
                        LumenSourceCitation("Filtered", "https://example.com/search?filter[state]=open")
                    }
                }
            }
        }

        rule.onNodeWithText("Docs").assertHasClickAction().assertHeightIsAtLeast(48.dp).performClick()
        rule.runOnIdle { assertEquals(listOf("https://example.com/docs"), opened) }
        rule.onNodeWithText("Notes").assertHasNoClickAction()
        rule.onNodeWithText("Local").assertHasNoClickAction()
        rule.onNodeWithText("Filtered").performClick()
        rule.runOnIdle { assertEquals("https://example.com/search?filter[state]=open", opened.last()) }
    }
}
