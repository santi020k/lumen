package com.santi020k.lumen

import android.content.ClipDescription
import android.os.Build
import android.text.Spanned
import android.text.style.LocaleSpan
import android.view.accessibility.AccessibilityNodeInfo
import androidx.activity.ComponentActivity
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toPixelMap
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.SemanticsNodeInteraction
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.assertHeightIsAtLeast
import androidx.compose.ui.test.assertHeightIsEqualTo
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.assertIsOff
import androidx.compose.ui.test.assertIsOn
import androidx.compose.ui.test.assertIsSelected
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.getUnclippedBoundsInRoot
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performSemanticsAction
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.unit.dp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.testing.TestLifecycleOwner
import androidx.test.platform.app.InstrumentationRegistry
import java.util.Locale
import kotlin.math.abs
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.NonCancellable
import kotlinx.coroutines.TimeoutCancellationException
import kotlinx.coroutines.awaitCancellation
import kotlinx.coroutines.withContext
import kotlinx.coroutines.withTimeout
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

class UtilityComponentsInteractionTest {
    @get:Rule val rule = createAndroidComposeRule<ComponentActivity>()

    private val politeLiveRegion = SemanticsMatcher.expectValue(SemanticsProperties.LiveRegion, LiveRegionMode.Polite)
    private val assertiveLiveRegion = SemanticsMatcher.expectValue(SemanticsProperties.LiveRegion, LiveRegionMode.Assertive)
    private val noLiveRegion = SemanticsMatcher.keyNotDefined(SemanticsProperties.LiveRegion)

    private fun click(description: String) {
        rule.onNodeWithContentDescription(description).performSemanticsAction(SemanticsActions.OnClick)
    }

    private fun SemanticsNodeInteraction.text(): String =
        fetchSemanticsNode().config.getOrNull(SemanticsProperties.Text)?.joinToString("") { it.text }.orEmpty()

    @Test fun motionIntensityFollowsNestedPresetsAndRespectsExplicitStandard() {
        rule.setContent {
            LumenThemeScope(LumenNamedThemes.Aura) {
                assertEquals(LumenMotionIntensity.Expressive, LocalLumenMotionIntensity.current)
                LumenThemeScope(LumenNamedThemes.Studio) {
                    assertEquals(LumenMotionIntensity.Calm, LocalLumenMotionIntensity.current)
                }
                CompositionLocalProvider(LocalLumenMotionIntensity provides LumenMotionIntensity.Standard) {
                    LumenThemeScope(LumenNamedThemes.Signal) {
                        assertEquals(LumenMotionIntensity.Standard, LocalLumenMotionIntensity.current)
                    }
                }
            }
        }
    }

    // Secret value -------------------------------------------------------------------------------

    @Test fun secretValueDropsALoadThatFinishesAfterItWasHiddenOrRequestedAgain() {
        val loads = mutableListOf<CompletableDeferred<String>>()
        val states = mutableListOf<LumenSecretValueState>()
        rule.setContent { LumenTheme {
            LumenSecretValue(
                label = "API key",
                loadValue = {
                    val pending = CompletableDeferred<String>()
                    loads += pending
                    // Ignores cancellation, so only the operation check can drop the result.
                    withContext(NonCancellable) { pending.await() }
                },
                onStateChange = { states += it }
            )
        } }
        click("Show API key")
        rule.onNodeWithContentDescription("Loading value").assertExists()
        click("Hide API key")
        click("Show API key")
        rule.runOnIdle {
            assertEquals(2, loads.size)
            loads[0].complete("stale-value")
        }
        rule.onNodeWithText("stale-value").assertDoesNotExist()
        rule.onNodeWithContentDescription("Loading value").assertExists()
        rule.runOnIdle { loads[1].complete("fresh-value") }
        rule.onNodeWithText("fresh-value").assertExists()
        rule.runOnIdle {
            assertEquals(
                listOf(LumenSecretValueState.Loading, LumenSecretValueState.Hidden, LumenSecretValueState.Loading, LumenSecretValueState.Revealed),
                states
            )
        }
        click("Hide API key")
        rule.onNodeWithText("fresh-value").assertDoesNotExist()
        rule.onNodeWithContentDescription("Value hidden").assertExists()
    }

    @Test fun secretValueLoadsAgainAfterHideUnlessItCaches() {
        var cachedLoads = 0
        var freshLoads = 0
        rule.setContent { LumenTheme {
            Column {
                LumenSecretValue(label = "Cached", loadValue = { cachedLoads += 1; "cached-value" }, cacheOnHide = true)
                LumenSecretValue(label = "Fresh", loadValue = { freshLoads += 1; "fresh-value" })
            }
        } }
        repeat(2) {
            click("Show Cached")
            rule.onNodeWithText("cached-value").assertExists()
            click("Hide Cached")
            click("Show Fresh")
            rule.onNodeWithText("fresh-value").assertExists()
            click("Hide Fresh")
        }
        rule.runOnIdle {
            assertEquals(1, cachedLoads)
            assertEquals(2, freshLoads)
        }
    }

    @Test fun secretValueAutoHideRestartsOnEveryRevealAndAnnouncesTheHide() {
        rule.mainClock.autoAdvance = false
        rule.setContent { LumenTheme { LumenSecretValue(label = "API key", value = "s3cr3t-value", autoHideAfterMillis = 1_000L) } }
        rule.mainClock.advanceTimeByFrame()
        click("Show API key")
        rule.mainClock.advanceTimeBy(600)
        rule.onNodeWithText("s3cr3t-value").assertExists()
        click("Hide API key")
        rule.mainClock.advanceTimeByFrame()
        click("Show API key")
        rule.mainClock.advanceTimeBy(600)
        rule.onNodeWithText("s3cr3t-value").assertExists()
        rule.mainClock.advanceTimeBy(500)
        rule.waitForIdle()
        rule.onNodeWithText("s3cr3t-value").assertDoesNotExist()
        assertEquals("Value hidden", rule.onNode(politeLiveRegion, useUnmergedTree = true).text())
        rule.mainClock.autoAdvance = true
    }

    @Test fun secretValuePauseHidesARevealedValueButLetsALoadFinishAndRevealOnResume() {
        val owner = TestLifecycleOwner(Lifecycle.State.RESUMED)
        val pending = CompletableDeferred<String>()
        val states = mutableListOf<LumenSecretValueState>()
        rule.setContent { LumenTheme {
            CompositionLocalProvider(LocalLifecycleOwner provides owner) {
                Column {
                    LumenSecretValue(label = "Plain", value = "plain-value")
                    LumenSecretValue(label = "Loaded", loadValue = { pending.await() }, onStateChange = { states += it })
                }
            }
        } }
        click("Show Plain")
        rule.onNodeWithText("plain-value").assertExists()
        click("Show Loaded")
        rule.runOnIdle { owner.currentState = Lifecycle.State.STARTED }
        rule.onNodeWithText("plain-value").assertDoesNotExist()
        rule.onNodeWithContentDescription("Loading value").assertExists()

        // The prompt finished while the activity is paused: nothing shows until it resumes.
        rule.runOnIdle { pending.complete("loaded-value") }
        rule.onNodeWithText("loaded-value").assertDoesNotExist()
        rule.onNodeWithContentDescription("Loading value").assertExists()
        rule.runOnIdle { owner.currentState = Lifecycle.State.RESUMED }
        rule.onNodeWithText("loaded-value").assertExists()

        rule.runOnIdle { owner.currentState = Lifecycle.State.STARTED }
        rule.onNodeWithText("loaded-value").assertDoesNotExist()
        rule.runOnIdle {
            assertEquals(listOf(LumenSecretValueState.Loading, LumenSecretValueState.Revealed, LumenSecretValueState.Hidden), states)
        }
    }

    @Test fun secretValuePauseClearsTheErrorRow() {
        val owner = TestLifecycleOwner(Lifecycle.State.RESUMED)
        rule.setContent { LumenTheme {
            CompositionLocalProvider(LocalLifecycleOwner provides owner) {
                LumenSecretValue(label = "API key", loadValue = { error("unavailable") })
            }
        } }
        click("Show API key")
        rule.onNodeWithText("Could not load the value.").assertExists()
        rule.runOnIdle { owner.currentState = Lifecycle.State.STARTED }
        rule.onNodeWithText("Could not load the value.").assertDoesNotExist()
        rule.onNodeWithContentDescription("Show API key").assertExists()
    }

    @Test fun secretValueTreatsAHostTimeoutAndAnErrorAsFailedLoads() {
        val failures = mutableStateListOf<Throwable>()
        rule.setContent { LumenTheme {
            Column {
                LumenSecretValue(label = "Timed", loadValue = { withTimeout(50L) { awaitCancellation() } }, onLoadError = { failures += it })
                LumenSecretValue(label = "Missing", loadValue = { TODO("no backend") }, onLoadError = { failures += it })
            }
        } }
        click("Show Timed")
        click("Show Missing")
        rule.waitUntil(timeoutMillis = 5_000) { failures.size == 2 }
        rule.onAllNodesWithText("Could not load the value.").fetchSemanticsNodes().let { assertEquals(2, it.size) }
        rule.runOnIdle {
            assertTrue(failures.any { it is TimeoutCancellationException })
            assertTrue(failures.any { it is NotImplementedError })
        }
        rule.onAllNodesWithText("Try again").fetchSemanticsNodes().let { assertEquals(2, it.size) }
    }

    @Test fun secretValueResetsWhenTheLabelChanges() {
        val label = mutableStateOf("API key")
        var loads = 0
        val states = mutableListOf<LumenSecretValueState>()
        rule.setContent { LumenTheme {
            LumenSecretValue(label = label.value, loadValue = { loads += 1; "value-$loads" }, cacheOnHide = true, onStateChange = { states += it })
        } }
        click("Show API key")
        rule.onNodeWithText("value-1").assertExists()
        rule.runOnIdle { label.value = "Webhook secret" }
        rule.onNodeWithText("value-1").assertDoesNotExist()
        rule.onNodeWithContentDescription("Value hidden").assertExists()
        click("Show Webhook secret")
        rule.onNodeWithText("value-2").assertExists()
        rule.runOnIdle {
            assertEquals(2, loads)
            assertEquals(
                listOf(LumenSecretValueState.Loading, LumenSecretValueState.Revealed, LumenSecretValueState.Hidden, LumenSecretValueState.Loading, LumenSecretValueState.Revealed),
                states
            )
        }
    }

    @Test fun secretValueCopyFeedbackResetsTwoSecondsAfterTheLatestCopy() {
        var success = Color.Unspecified
        rule.mainClock.autoAdvance = false
        rule.setContent { LumenTheme {
            success = LocalLumenTheme.current.colors.success
            LumenSecretValue(label = "API key", value = "s3cr3t-value")
        } }
        rule.mainClock.advanceTimeByFrame()
        click("Show API key")
        rule.mainClock.advanceTimeByFrame()
        rule.onNodeWithText("s3cr3t-value").assertExists()
        assertFalse(copyButtonShowsSuccess(success))
        click("Copy API key")
        rule.mainClock.advanceTimeBy(100)
        rule.waitForIdle()
        assertTrue(copyButtonShowsSuccess(success))
        val announcer = rule.onNode(politeLiveRegion, useUnmergedTree = true)
        val firstAnnouncement = announcer.text()
        assertEquals("Copied", firstAnnouncement)
        rule.mainClock.advanceTimeBy(1_400)
        rule.waitForIdle()
        assertTrue(copyButtonShowsSuccess(success))

        // A second copy with the same result restarts the two seconds and announces again.
        click("Copy API key")
        rule.mainClock.advanceTimeBy(100)
        rule.waitForIdle()
        assertNotEquals(firstAnnouncement, announcer.text())
        assertEquals("Copied", announcer.text().trim())
        rule.mainClock.advanceTimeBy(1_600)
        rule.waitForIdle()
        assertTrue("the first copy's reset must not clear the second copy's feedback", copyButtonShowsSuccess(success))
        rule.mainClock.advanceTimeBy(500)
        rule.waitForIdle()
        assertFalse(copyButtonShowsSuccess(success))
        rule.mainClock.autoAdvance = true
    }

    private fun copyButtonShowsSuccess(success: Color): Boolean {
        val pixels = rule.onNodeWithContentDescription("Copy API key").captureToImage().toPixelMap()
        var matches = 0
        for (x in 0 until pixels.width) {
            for (y in 0 until pixels.height) {
                val pixel = pixels[x, y]
                val distance = abs(pixel.red - success.red) + abs(pixel.green - success.green) + abs(pixel.blue - success.blue)
                if (distance < 0.12f) matches += 1
            }
        }
        return matches >= 4
    }

    @Test fun secretValueIsNotSelectableAndHasNoCopyButtonWhenCopyIsOff() {
        rule.setContent { LumenTheme { LumenSecretValue(label = "API key", value = "s3cr3t-value", copy = false) } }
        click("Show API key")
        rule.onNodeWithText("s3cr3t-value").assert(SemanticsMatcher.keyNotDefined(SemanticsActions.CopyText))
        rule.onNodeWithContentDescription("Copy API key").assertDoesNotExist()
    }

    @Test fun sensitiveClipCarriesThePlatformSensitiveFlag() {
        val clip = lumenSensitiveClipData("API key", "s3cr3t-value")
        assertEquals("s3cr3t-value", clip.getItemAt(0).text.toString())
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            assertEquals(ClipDescription.EXTRA_IS_SENSITIVE, LumenClipSensitiveExtra)
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            assertTrue(clip.description.extras.getBoolean(LumenClipSensitiveExtra))
        }
    }

    // Toast viewport -----------------------------------------------------------------------------

    private fun toast(title: String) = rule.onNode(hasText(title) and noLiveRegion)

    private fun setToasts(state: LumenToastViewportState, maxCount: Int = LumenToastDefaultMaxCount) {
        rule.setContent { LumenTheme { Box(Modifier.fillMaxSize()) { LumenToastViewport(state, maxCount = maxCount) } } }
    }

    @Test fun toastViewportClosesTheOldestBeyondMaxCount() {
        val state = LumenToastViewportState()
        rule.mainClock.autoAdvance = false
        setToasts(state, maxCount = 3)
        rule.runOnIdle { listOf("One", "Two", "Three", "Four").forEach { state.show(it, durationMillis = 0L) } }
        rule.mainClock.advanceTimeBy(600)
        rule.waitForIdle()
        toast("One").assertDoesNotExist()
        listOf("Two", "Three", "Four").forEach { toast(it).assertExists() }
        rule.runOnIdle { assertEquals(listOf("lumen-toast-2", "lumen-toast-3", "lumen-toast-4"), state.openIds) }
        rule.mainClock.autoAdvance = true
    }

    @Test fun toastTimerPausesWhileTouchedAndResumesWithTheRemainingTime() {
        val state = LumenToastViewportState()
        rule.mainClock.autoAdvance = false
        setToasts(state)
        rule.runOnIdle { state.show("Hold", durationMillis = 1_000L) }
        rule.mainClock.advanceTimeBy(600)
        toast("Hold").assertExists().performTouchInput { down(center) }
        rule.mainClock.advanceTimeBy(5_000)
        toast("Hold").assertExists()
        toast("Hold").performTouchInput { up() }
        rule.mainClock.advanceTimeBy(300)
        toast("Hold").assertExists()
        // About 500 ms were left; a restarted 1,000 ms timer would still be showing.
        rule.mainClock.advanceTimeBy(500)
        rule.waitForIdle()
        toast("Hold").assertDoesNotExist()
        rule.mainClock.autoAdvance = true
    }

    @Test fun toastActionRunsAndThenDismisses() {
        val state = LumenToastViewportState()
        var undone = 0
        setToasts(state)
        rule.runOnIdle { state.show("File deleted", durationMillis = 0L, action = LumenToastAction("Undo") { undone += 1 }) }
        rule.onNodeWithText("Undo").performClick()
        rule.runOnIdle { assertEquals(1, undone) }
        rule.waitUntil(timeoutMillis = 5_000) { rule.onAllNodesWithText("File deleted").fetchSemanticsNodes().none { node -> !node.config.contains(SemanticsProperties.LiveRegion) } }
        rule.runOnIdle { assertEquals(emptyList<String>(), state.openIds) }
    }

    @Test fun reshowingAToastByIdAnnouncesItAgainEvenWithTheSameText() {
        val state = LumenToastViewportState()
        rule.mainClock.autoAdvance = false
        setToasts(state)
        rule.mainClock.advanceTimeByFrame()
        val polite = rule.onNode(politeLiveRegion, useUnmergedTree = true)
        val assertive = rule.onNode(assertiveLiveRegion, useUnmergedTree = true)
        rule.runOnIdle { state.show("Saved", id = "save", durationMillis = 0L) }
        rule.mainClock.advanceTimeBy(100)
        val first = polite.text()
        assertEquals("Saved", first)
        toast("Saved").assertExists()

        rule.mainClock.advanceTimeBy(500)
        rule.runOnIdle { state.show("Saved", id = "save", durationMillis = 0L) }
        rule.mainClock.advanceTimeBy(100)
        val second = polite.text()
        assertNotEquals(first, second)
        assertEquals("Saved", second.trim())

        rule.runOnIdle { state.dismiss("save") }
        rule.mainClock.advanceTimeBy(500)
        toast("Saved").assertDoesNotExist()
        rule.runOnIdle { state.show("Saved", id = "save", durationMillis = 0L) }
        rule.mainClock.advanceTimeBy(500)
        toast("Saved").assertExists()
        assertNotEquals(second, polite.text())
        rule.runOnIdle { assertEquals(1, state.entries.size) }

        // An update to destructive without an explicit announcement interrupts.
        rule.runOnIdle { state.update("save", title = "Save failed", variant = LumenBannerVariant.Destructive) }
        rule.mainClock.advanceTimeBy(100)
        assertEquals("Save failed", assertive.text())
        rule.mainClock.autoAdvance = true
    }

    // List box -----------------------------------------------------------------------------------

    private fun collectionOf(rows: Int) = SemanticsMatcher("a collection of $rows rows") {
        it.config.getOrNull(SemanticsProperties.CollectionInfo)?.rowCount == rows
    }

    private fun rowIndex(index: Int) = SemanticsMatcher("row $index") {
        it.config.getOrNull(SemanticsProperties.CollectionItemInfo)?.rowIndex == index
    }

    @Test fun singleListBoxSelectsThePressedOptionAndNeverClearsIt() {
        val value = mutableStateOf(emptyList<String>())
        var changes = 0
        rule.setContent { LumenTheme {
            LumenListBox(
                "Plan",
                listOf(LumenListBoxOption("Starter"), LumenListBoxOption("Team"), LumenListBoxOption("Legacy", disabled = true)),
                value.value,
                { changes += 1; value.value = it }
            )
        } }
        rule.onNode(collectionOf(3), useUnmergedTree = true).assertExists()
        rule.onNodeWithText("Team").assert(rowIndex(1)).assert(SemanticsMatcher.expectValue(SemanticsProperties.Role, Role.RadioButton))
        rule.onNodeWithText("Starter").performClick().assertIsSelected()
        rule.onNodeWithText("Starter").performClick().assertIsSelected()
        rule.runOnIdle {
            assertEquals(listOf("Starter"), value.value)
            assertEquals(1, changes)
        }
        rule.onNodeWithText("Team").performClick().assertIsSelected()
        rule.onNodeWithText("Legacy").assertIsNotEnabled().performClick()
        rule.runOnIdle { assertEquals(listOf("Team"), value.value) }
    }

    @Test fun multipleListBoxTogglesEachOptionAndCountsWithinSections() {
        val value = mutableStateOf(emptyList<String>())
        rule.setContent { LumenTheme {
            LumenListBox(
                "Labels",
                listOf(LumenListBoxOption("Bug", section = "Type"), LumenListBoxOption("Feature", section = "Type"), LumenListBoxOption("Urgent", section = "Priority")),
                value.value,
                { value.value = it },
                multiple = true
            )
        } }
        rule.onNode(collectionOf(2), useUnmergedTree = true).assertExists()
        rule.onNode(collectionOf(1), useUnmergedTree = true).assertExists()
        rule.onNodeWithText("Urgent").assert(rowIndex(0))
        rule.onNodeWithText("Bug").performClick().assertIsOn()
        rule.onNodeWithText("Feature").performClick().assertIsOn()
        rule.onNodeWithText("Bug").performClick().assertIsOff()
        rule.runOnIdle { assertEquals(listOf("Feature"), value.value) }
    }

    @Test fun disabledListBoxTurnsEveryOptionOff() {
        val value = mutableStateOf(listOf("Starter"))
        rule.setContent { LumenTheme {
            LumenListBox("Plan", listOf(LumenListBoxOption("Starter"), LumenListBoxOption("Team")), value.value, { value.value = it }, enabled = false)
        } }
        rule.onNodeWithText("Starter").assertIsNotEnabled()
        rule.onNodeWithText("Team").assertIsNotEnabled().performClick()
        rule.runOnIdle { assertEquals(listOf("Starter"), value.value) }
    }

    // Animated number, language toggle, toolbar --------------------------------------------------

    @Test fun animatedNumberExposesOnlyTheFinalTextWhileItAnimates() {
        val expected = formatLumenAnimatedNumber(1234.5, lumenAnimatedNumberFormat(2, true, Locale.getDefault()), "$", " USD")
        rule.mainClock.autoAdvance = false
        rule.setContent { LumenTheme {
            Column {
                LumenAnimatedNumber(1234.5, decimals = 2, prefix = "$", suffix = " USD")
                LumenAnimatedNumber(1234.5, decimals = 2, prefix = "$", suffix = " USD", variant = LumenAnimatedNumberVariant.Odometer)
            }
        } }
        rule.mainClock.advanceTimeBy(48)
        assertEquals(2, rule.onAllNodesWithText(expected).fetchSemanticsNodes().size)
        rule.onAllNodesWithText(expected, useUnmergedTree = true).fetchSemanticsNodes().let { assertEquals(2, it.size) }
        rule.mainClock.autoAdvance = true
    }

    @Test fun languageToggleNamesItselfWithLocaleTaggedTextAndSelectsTheNextLocale() {
        val value = mutableStateOf("en")
        rule.setContent { LumenTheme { LumenLanguageToggle(value.value, { value.value = it }) } }
        val node = rule.onNodeWithText("Change language from English to Español")
            .assert(SemanticsMatcher.expectValue(SemanticsProperties.Role, Role.Button))
        val name = node.fetchSemanticsNode().config[SemanticsProperties.Text].single()
        assertEquals(listOf("en", "es"), name.spanStyles.map { it.item.localeList?.first()?.toLanguageTag() })
        rule.onNodeWithText("Español").assertDoesNotExist()

        // TalkBack receives the locale spans in the node text.
        var spoken: CharSequence? = null
        rule.waitUntil(timeoutMillis = 5_000) {
            val root = InstrumentationRegistry.getInstrumentation().uiAutomation.rootInActiveWindow
            spoken = root?.let { findNode(it) { node -> node.text?.startsWith("Change language from") == true } }?.text
            spoken is Spanned
        }
        val spans = (spoken as? Spanned)?.let { text -> text.getSpans(0, text.length, LocaleSpan::class.java).mapNotNull { it.locale?.language } }
        assertEquals(listOf("en", "es"), spans)
        node.performClick()
        rule.runOnIdle { assertEquals("es", value.value) }
        rule.onNodeWithText("Change language from Español to English").assertExists()
    }

    private fun findNode(node: AccessibilityNodeInfo, predicate: (AccessibilityNodeInfo) -> Boolean): AccessibilityNodeInfo? {
        if (predicate(node)) return node
        for (index in 0 until node.childCount) {
            val child = node.getChild(index) ?: continue
            findNode(child, predicate)?.let { return it }
        }
        return null
    }

    @Test fun overlaysOpenedFromAToolbarLeaveItsCompactScope() {
        rule.setContent { LumenTheme {
            LumenToolbar(label = "Formatting") {
                LumenButton(onClick = {}) { LumenText("Bold") }
                LumenPopover(expanded = true, onDismissRequest = {}, anchor = { anchorModifier ->
                    LumenButton(onClick = {}, modifier = anchorModifier) { LumenText("More") }
                }) {
                    LumenButton(onClick = {}) { LumenText("Inside popover") }
                }
                LumenAlertDialog(visible = true, title = "Discard draft", confirmLabel = "Discard", onConfirm = {}, onDismiss = {})
            }
        } }
        rule.onNodeWithText("Bold").assertHeightIsEqualTo(LumenToolbarMetrics.ControlSize)
        rule.onNodeWithText("More").assertHeightIsEqualTo(LumenToolbarMetrics.ControlSize)
        val toolbarHeight = rule.onNodeWithText("Bold").getUnclippedBoundsInRoot().let { it.bottom - it.top }
        rule.onNodeWithText("Inside popover").assertHeightIsAtLeast(40.dp)
        rule.onNodeWithText("Discard").assertHeightIsAtLeast(40.dp)
        assertTrue(toolbarHeight < 40.dp)
    }
}
