package com.santi020k.lumen

import androidx.activity.ComponentActivity
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.width
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.assertHasClickAction
import androidx.compose.ui.test.assertHeightIsAtLeast
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.assertIsOff
import androidx.compose.ui.test.assertIsOn
import androidx.compose.ui.test.assertTextContains
import androidx.compose.ui.test.assertWidthIsAtLeast
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performSemanticsAction
import androidx.compose.ui.text.TextLayoutResult
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.dp
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

class WearControlsAccessibilityTest {
    @get:Rule
    val composeRule = createAndroidComposeRule<ComponentActivity>()

    @Test
    fun controlTextFollowsNamedThemeChanges() {
        val theme = mutableStateOf(LumenNamedThemes.Paper)
        var typography: Typography? = null
        composeRule.setContent {
            LumenWearTheme(theme = theme.value) {
                val currentTypography = MaterialTheme.typography
                SideEffect { typography = currentTypography }
                Column {
                    LumenWearActionRow("Resume", {}, detail = "Action detail")
                    LumenWearToggle("Reminders", true, {}, detail = "Toggle detail")
                    LumenWearValueStepper("Duration", 10, {}, formatValue = { "$it min" })
                }
            }
        }
        for (selectedTheme in listOf(LumenNamedThemes.Paper, LumenNamedThemes.Voltage)) {
            composeRule.runOnIdle { theme.value = selectedTheme }
            composeRule.waitForIdle()
            val expected = requireNotNull(typography)
            assertTextTypography("Resume", expected.bodyMedium)
            assertTextTypography("Action detail", expected.bodySmall)
            assertTextTypography("Reminders", expected.bodyMedium)
            assertTextTypography("Toggle detail", expected.bodySmall)
            assertTextTypography("Duration", expected.labelMedium)
            assertTextTypography("10 min", expected.titleMedium)
        }
    }

    @Test
    fun actionRowWrapsItsLabelAndActivatesOnce() {
        var clicks = 0
        val title = "Resume the current focus session"
        composeRule.setContent {
            LumenWearTheme {
                LumenWearActionRow(title, { clicks += 1 }, Modifier.width(160.dp), detail = "Ten minutes remaining")
            }
        }
        composeRule.onNodeWithText(title)
            .assertHasClickAction()
            .assert(SemanticsMatcher.expectValue(SemanticsProperties.Role, Role.Button))
            .assertHeightIsAtLeast(48.dp)
            .assertTextContains("Ten minutes remaining")
            .performClick()
        composeRule.runOnIdle { assertEquals(1, clicks) }
    }

    @Test
    fun disabledActionDoesNotInvokeItsCallback() {
        var clicks = 0
        composeRule.setContent {
            LumenWearTheme { LumenWearActionRow("Resume", { clicks += 1 }, enabled = false) }
        }
        composeRule.onNodeWithText("Resume").assertIsNotEnabled().performClick()
        composeRule.runOnIdle { assertEquals(0, clicks) }
    }

    @Test
    fun toggleExposesAndUpdatesTheHostControlledState() {
        composeRule.setContent {
            var checked by remember { mutableStateOf(false) }
            LumenWearTheme { LumenWearToggle("Reminders", checked, { checked = it }) }
        }
        composeRule.onNodeWithText("Reminders")
            .assertIsOff()
            .assert(SemanticsMatcher.expectValue(SemanticsProperties.Role, Role.Switch))
            .assertHeightIsAtLeast(48.dp)
            .performClick()
            .assertIsOn()
    }

    @Test
    fun toggleStateLabelsDescribeAndFollowTheCurrentState() {
        composeRule.setContent {
            var checked by remember { mutableStateOf(false) }
            LumenWearTheme {
                LumenWearToggle("Reminders", checked, { checked = it }, onLabel = "Reminders on", offLabel = "Reminders off")
            }
        }
        composeRule.onNodeWithText("Reminders")
            .assert(SemanticsMatcher.expectValue(SemanticsProperties.StateDescription, "Reminders off"))
            .performClick()
            .assertIsOn()
            .assert(SemanticsMatcher.expectValue(SemanticsProperties.StateDescription, "Reminders on"))
    }

    @Test
    fun toggleWithoutStateLabelsLeavesStateWordingToThePlatform() {
        composeRule.setContent { LumenWearTheme { LumenWearToggle("Reminders", true, {}) } }
        composeRule.onNodeWithText("Reminders")
            .assertIsOn()
            .assert(SemanticsMatcher.keyNotDefined(SemanticsProperties.StateDescription))
    }

    @Test
    fun disabledTogglePreservesStateAndDoesNotInvokeItsCallback() {
        var changes = 0
        composeRule.setContent {
            LumenWearTheme { LumenWearToggle("Reminders", true, { changes += 1 }, enabled = false) }
        }
        composeRule.onNodeWithText("Reminders").assertIsOn().assertIsNotEnabled().performClick()
        composeRule.runOnIdle { assertEquals(0, changes) }
    }

    @Test
    fun toggleDoesNotChangeUntilTheHostAcceptsItsRequest() {
        var requested: Boolean? = null
        composeRule.setContent {
            LumenWearTheme { LumenWearToggle("Reminders", false, { requested = it }) }
        }
        composeRule.onNodeWithText("Reminders").performClick().assertIsOff()
        composeRule.runOnIdle { assertEquals(true, requested) }
    }

    @Test
    fun stepperButtonsRespectBoundsAndMinimumTargets() {
        composeRule.setContent {
            var value by remember { mutableIntStateOf(1) }
            LumenWearTheme { LumenWearValueStepper("Minutes", value, { value = it }, valueRange = 1..2) }
        }
        composeRule.onNodeWithContentDescription("Decrease · Minutes").assertIsNotEnabled()
        composeRule.onNodeWithContentDescription("Increase · Minutes")
            .assertHeightIsAtLeast(48.dp).assertWidthIsAtLeast(48.dp).performClick()
            .assertIsNotEnabled()
        composeRule.onNodeWithContentDescription("Minutes")
            .assert(SemanticsMatcher.expectValue(SemanticsProperties.StateDescription, "2"))
        composeRule.onNodeWithContentDescription("Decrease · Minutes").performClick()
        composeRule.onNodeWithContentDescription("Minutes")
            .assert(SemanticsMatcher.expectValue(SemanticsProperties.StateDescription, "1"))
    }

    @Test
    fun stepperButtonsExposeTheFormattedValueTheyChange() {
        // TalkBack keeps focus on an activated button and announces a change to its state
        // description; without it, adjusting from a button gives no spoken result.
        composeRule.setContent {
            var value by remember { mutableIntStateOf(10) }
            LumenWearTheme {
                LumenWearValueStepper("Duration", value, { value = it }, valueRange = 5..15, step = 5,
                    formatValue = { "$it min" })
            }
        }
        composeRule.onNodeWithContentDescription("Increase · Duration")
            .assert(SemanticsMatcher.expectValue(SemanticsProperties.StateDescription, "10 min"))
            .performClick()
            .assert(SemanticsMatcher.expectValue(SemanticsProperties.StateDescription, "15 min"))
            .assertIsNotEnabled()
        composeRule.onNodeWithContentDescription("Decrease · Duration")
            .assert(SemanticsMatcher.expectValue(SemanticsProperties.StateDescription, "15 min"))
            .performClick()
            .performClick()
            .assert(SemanticsMatcher.expectValue(SemanticsProperties.StateDescription, "5 min"))
            .assertIsNotEnabled()
        composeRule.onNodeWithContentDescription("Duration")
            .assert(SemanticsMatcher.expectValue(SemanticsProperties.StateDescription, "5 min"))
    }

    @Test
    fun disabledStepperButtonsStillExposeTheCurrentValue() {
        composeRule.setContent {
            LumenWearTheme {
                LumenWearValueStepper("Minutes", 40, {}, valueRange = 0..30, enabled = false,
                    formatValue = { "$it min" })
            }
        }
        for (name in listOf("Decrease · Minutes", "Increase · Minutes")) {
            composeRule.onNodeWithContentDescription(name).assertIsNotEnabled()
                .assert(SemanticsMatcher.expectValue(SemanticsProperties.StateDescription, "30 min"))
        }
    }

    @Test
    fun stepperSupportsAccessibleAdjustmentAndHostFormatting() {
        composeRule.setContent {
            var value by remember { mutableIntStateOf(5) }
            LumenWearTheme {
                LumenWearValueStepper("Duration", value, { value = it }, valueRange = 0..10, step = 2,
                    formatValue = { "$it min" })
            }
        }
        composeRule.onNodeWithContentDescription("Duration")
            .performSemanticsAction(SemanticsActions.SetProgress) { setProgress -> assertTrue(setProgress(0.55f)) }
            .assert(SemanticsMatcher.expectValue(SemanticsProperties.StateDescription, "7 min"))
    }

    @Test
    fun disabledStepperHasNoAdjustableSemanticsOrCallbacks() {
        var changes = 0
        composeRule.setContent {
            LumenWearTheme { LumenWearValueStepper("Minutes", 4, { changes += 1 }, enabled = false) }
        }
        composeRule.onNodeWithContentDescription("Minutes").assertIsNotEnabled()
            .assert(SemanticsMatcher.keyNotDefined(SemanticsActions.SetProgress))
        composeRule.onNodeWithContentDescription("Increase · Minutes").assertIsNotEnabled().performClick()
        composeRule.onNodeWithContentDescription("Decrease · Minutes").assertIsNotEnabled().performClick()
        composeRule.runOnIdle { assertEquals(0, changes) }
    }

    @Test
    fun stepperNormalizationDoesNotWriteBackAndSingleValueIsDisabled() {
        var changes = 0
        composeRule.setContent {
            LumenWearTheme {
                LumenWearValueStepper("Minutes", Int.MAX_VALUE, { changes += 1 }, valueRange = 7..7)
            }
        }
        composeRule.onNodeWithContentDescription("Minutes").assertIsNotEnabled()
            .assert(SemanticsMatcher.expectValue(SemanticsProperties.StateDescription, "7"))
            .assert(SemanticsMatcher.keyNotDefined(SemanticsActions.SetProgress))
        composeRule.onNodeWithContentDescription("Increase · Minutes").assertIsNotEnabled()
        composeRule.onNodeWithContentDescription("Decrease · Minutes").assertIsNotEnabled()
        composeRule.runOnIdle { assertEquals(0, changes) }
    }

    @Test
    fun stepperCustomActionsKeepLargeIntegerAdjustmentsExact() {
        composeRule.setContent {
            var value by remember { mutableIntStateOf(Int.MAX_VALUE) }
            LumenWearTheme {
                LumenWearValueStepper("Count", value, { value = it }, valueRange = Int.MIN_VALUE..Int.MAX_VALUE)
            }
        }
        val action = composeRule.onNodeWithContentDescription("Count")
            .fetchSemanticsNode().config[SemanticsActions.CustomActions]
            .single { it.label == "Decrease · Count" }
        composeRule.runOnIdle { action.action() }
        composeRule.onNodeWithContentDescription("Count")
            .assert(SemanticsMatcher.expectValue(SemanticsProperties.StateDescription, "2147483646"))
    }

    private fun assertTextTypography(text: String, expected: TextStyle) {
        val layouts = mutableListOf<TextLayoutResult>()
        composeRule.onNodeWithText(text, useUnmergedTree = true)
            .performSemanticsAction(SemanticsActions.GetTextLayoutResult) { assertTrue(it(layouts)) }
        val actual = layouts.single().layoutInput.style
        assertEquals(expected.fontFamily, actual.fontFamily)
        assertEquals(expected.fontSize, actual.fontSize)
        assertEquals(expected.lineHeight, actual.lineHeight)
        assertEquals(expected.letterSpacing, actual.letterSpacing)
    }
}
