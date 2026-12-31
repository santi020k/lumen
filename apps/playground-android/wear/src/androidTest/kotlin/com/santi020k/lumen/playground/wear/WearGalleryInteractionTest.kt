package com.santi020k.lumen.playground.wear

import android.graphics.Bitmap
import android.os.SystemClock
import android.view.InputDevice
import android.view.MotionEvent
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertIsEnabled
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.assertIsOff
import androidx.compose.ui.test.assertIsOn
import androidx.compose.ui.test.assertIsSelected
import androidx.compose.ui.test.click
import androidx.compose.ui.test.hasClickAction
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.onFirst
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performSemanticsAction
import androidx.compose.ui.test.performTouchInput
import androidx.test.platform.app.InstrumentationRegistry
import java.io.File
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/** Drives the installed app, including its navigation and host-owned state. */
class WearGalleryInteractionTest {
    @get:Rule
    val rule = createAndroidComposeRule<WearMainActivity>()

    private fun row(label: String) = rule.onNode(hasText(label) and hasClickAction())

    private fun open(label: String) {
        row(label).performScrollTo().performClick()
    }

    private fun action(label: String) = rule.onNodeWithContentDescription(label)

    private fun sessionProgress(minutes: Float) {
        action("Session progress").assert(
            SemanticsMatcher.expectValue(
                SemanticsProperties.ProgressBarRangeInfo,
                ProgressBarRangeInfo(minutes, 0f..60f, 0)
            )
        )
    }

    private fun duration(value: Int) {
        action("Focus duration").assert(
            SemanticsMatcher.expectValue(SemanticsProperties.StateDescription, "$value min")
        )
    }

    private fun capture(name: String) {
        if (InstrumentationRegistry.getArguments().getString("captureScreenshots") != "true") return
        rule.waitForIdle()
        val instrumentation = InstrumentationRegistry.getInstrumentation()
        val directory = File(requireNotNull(instrumentation.targetContext.getExternalFilesDir(null)), "wear-v6-interactions")
        check(directory.isDirectory || directory.mkdirs())
        val bitmap = requireNotNull(instrumentation.uiAutomation.takeScreenshot())
        try {
            File(directory, "$name.png").outputStream().use { output ->
                check(bitmap.compress(Bitmap.CompressFormat.PNG, 100, output))
            }
        } finally {
            bitmap.recycle()
        }
    }

    @Test
    fun sessionSupportsPauseAtZeroResumeAndReset() {
        sessionProgress(15f)
        row("Add 5 minutes").assertIsNotEnabled().performClick()
        sessionProgress(15f)
        open("Reset session")
        sessionProgress(0f)
        action("Start session").performScrollTo().performTouchInput { click() }
        action("Pause session").performScrollTo().performClick()
        rule.activityRule.scenario.recreate()
        rule.onNodeWithText("Paused").assertExists()
        row("Add 5 minutes").assertIsNotEnabled().performClick()
        sessionProgress(0f)
        action("Resume session").performScrollTo().performClick()
        open("Add 5 minutes")
        sessionProgress(5f)
        action("Pause session").performScrollTo().performClick()
        capture("session-paused")
        open("Reset session")
        sessionProgress(0f)
        rule.onNodeWithText("Ready").assertExists()
        action("Start session").assertIsEnabled()
    }

    @Test
    fun glanceMetricsFollowTheHomeSession() {
        rule.onNodeWithText("25%").performScrollTo().assertIsDisplayed()
        rule.onNodeWithText("45 min").assertExists()
        action("Start session").performScrollTo().performClick()
        open("Add 5 minutes")
        rule.onNodeWithText("33%").performScrollTo().assertIsDisplayed()
        rule.onNodeWithText("40 min").assertExists()
        open("Reset session")
        rule.onNodeWithText("0%").performScrollTo().assertIsDisplayed()
        rule.onNodeWithText("60 min").assertExists()
    }

    @Test
    fun completedSessionCannotAdvanceOrRestartUntilReset() {
        action("Start session").performScrollTo().performClick()
        repeat(9) { open("Add 5 minutes") }
        sessionProgress(60f)
        rule.onNodeWithText("Goal complete").assertExists()
        action("Session complete").performScrollTo().assertIsNotEnabled().performClick()
        capture("session-complete")
        row("Add 5 minutes").assertIsNotEnabled().performClick()
        sessionProgress(60f)
        open("Reset session")
        sessionProgress(0f)
        action("Start session").assertIsEnabled()
    }

    @Test
    fun loadingAndDisabledActionsBlockActivationAndReadyRestoresIt() {
        open("Action button")
        action("Start session").performScrollTo().performTouchInput { click() }
        rule.onNodeWithText("Session running").assertExists()
        open("Ready")
        action("Pause session").assertIsNotEnabled().assert(
            SemanticsMatcher.expectValue(SemanticsProperties.StateDescription, "Saving session")
        ).performScrollTo().performClick()
        rule.onNodeWithText("Session running").assertExists()
        capture("action-loading")
        open("Loading")
        action("Pause session").assertIsNotEnabled().performClick()
        rule.onNodeWithText("Session running").assertExists()
        open("Disabled")
        action("Pause session").assertIsEnabled().performScrollTo().performClick()
        rule.onNodeWithText("Ready to start").assertExists()
    }

    @Test
    fun everyCatalogRouteAndBothBackPathsKeepTheHomeSession() {
        action("Start session").performScrollTo().performClick()
        open("Add 5 minutes")
        val routes = linkedMapOf(
            "Action button" to "Actions", "Progress ring" to "Progress", "Status" to "Status",
            "Metric" to "Metric", "List row" to "Lists", "Action row" to "Action row",
            "Toggle" to "Toggle", "Value stepper" to "Value stepper", "Theme" to "Appearance"
        )
        for ((index, route) in routes.entries.withIndex()) {
            open(route.key)
            rule.onAllNodes(
                hasText(route.value) and SemanticsMatcher.keyIsDefined(SemanticsProperties.Heading)
            ).onFirst().assertExists()
            if (index % 2 == 0) {
                open("Back to overview")
            } else {
                rule.activityRule.scenario.onActivity { it.onBackPressedDispatcher.onBackPressed() }
            }
            sessionProgress(20f)
            action("Pause session").assertIsEnabled()
        }
        rule.activityRule.scenario.recreate()
        sessionProgress(20f)
        action("Pause session").assertIsEnabled()
    }

    @Test
    fun themeAndAppearanceChangesPreserveTheMountedToggleAcrossRecreation() {
        open("Toggle")
        row("Reminders").performScrollTo().assertIsOn().performTouchInput { click() }
        for (name in listOf("Lumen", "Classic", "Studio", "Paper", "Luminous", "Voltage", "Signal", "Aura", "Dots")) {
            row(name).performScrollTo().assertIsDisplayed().performClick()
            row("Reminders").assertIsOff()
        }
        open("Dark mode")
        row("Light mode").assertExists()
        open("Lumen")
        open("Classic")
        rule.activityRule.scenario.recreate()
        row("Studio").assertExists()
        row("Light mode").assertExists()
        row("Reminders").performScrollTo().assertIsOff().assertIsDisplayed()
        capture("toggle-studio-light")
        row("Sync reminders").assertIsOff().assertIsNotEnabled().performClick().assertIsOff()
        open("Light mode")
        row("Dark mode").assertExists()
    }

    @Test
    fun actionRowAndSelectableListUpdateTheirHostState() {
        open("Action row")
        row("Start focus session").performScrollTo().performTouchInput { click() }
        row("Pause focus session").assertExists()
        rule.onNodeWithText("Running").assertExists()
        capture("action-row-running")
        rule.activityRule.scenario.recreate()
        row("Pause focus session").assertExists()
        open("Pause focus session")
        rule.onNodeWithText("Ready").assertExists()
        open("Back to overview")
        open("List row")
        row("Morning focus").assertIsSelected()
        open("Afternoon reset")
        row("Afternoon reset").assertIsSelected().assert(
            SemanticsMatcher.expectValue(SemanticsProperties.Role, Role.RadioButton)
        )
        rule.activityRule.scenario.recreate()
        row("Afternoon reset").assertIsSelected()
    }

    @Test
    fun valueStepperHonorsBothBoundsAndAccessibilityAdjustment() {
        open("Value stepper")
        duration(10)
        action("Decrease · Focus duration").performScrollTo().performTouchInput { click() }
        duration(5)
        action("Decrease · Focus duration").assertIsNotEnabled().performClick()
        duration(5)
        for (expected in listOf(10, 15, 20, 25, 30)) {
            action("Increase · Focus duration").performScrollTo().performClick()
            duration(expected)
        }
        action("Increase · Focus duration").assertIsNotEnabled().performClick()
        duration(30)
        capture("stepper-maximum")
        action("Focus duration").performSemanticsAction(SemanticsActions.SetProgress) { setProgress ->
            assertTrue(setProgress(0f))
        }
        duration(25)
        rule.activityRule.scenario.recreate()
        duration(25)
        action("Decrease · Focus duration").assertIsEnabled()
        action("Increase · Focus duration").assertIsEnabled()
    }

    @Test
    fun progressExampleClampsItsFinalPartialStepAndResets() {
        open("Progress ring")
        for (expected in listOf(47f, 52f, 57f, 60f)) {
            open("Add 5 minutes")
            action("Example progress").assert(
                SemanticsMatcher.expectValue(
                    SemanticsProperties.ProgressBarRangeInfo,
                    ProgressBarRangeInfo(expected, 0f..60f, 0)
                )
            )
        }
        row("Add 5 minutes").assertIsNotEnabled().performClick()
        open("Reset progress")
        action("Example progress").assert(
            SemanticsMatcher.expectValue(
                SemanticsProperties.ProgressBarRangeInfo,
                ProgressBarRangeInfo(0f, 0f..60f, 0)
            )
        )
    }

    @Test
    fun rotaryInputScrollsTheFocusedGallery() {
        val scroller = rule.onNode(SemanticsMatcher.keyIsDefined(SemanticsProperties.VerticalScrollAxisRange))
        val initial = scroller.fetchSemanticsNode().config[SemanticsProperties.VerticalScrollAxisRange].value()
        rule.activityRule.scenario.onActivity { activity ->
            val pointer = MotionEvent.PointerProperties().apply { id = 0 }
            val coordinates = MotionEvent.PointerCoords().apply { setAxisValue(MotionEvent.AXIS_SCROLL, -4f) }
            val time = SystemClock.uptimeMillis()
            val event = MotionEvent.obtain(
                time, time, MotionEvent.ACTION_SCROLL, 1, arrayOf(pointer), arrayOf(coordinates),
                0, 0, 1f, 1f, 0, 0, InputDevice.SOURCE_ROTARY_ENCODER, 0
            )
            try {
                activity.dispatchGenericMotionEvent(event)
            } finally {
                event.recycle()
            }
        }
        rule.waitUntil(timeoutMillis = 5_000) {
            scroller.fetchSemanticsNode().config[SemanticsProperties.VerticalScrollAxisRange].value() > initial
        }
    }
}
