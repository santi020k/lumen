package com.santi020k.lumen.playground.compose

import androidx.activity.ComponentActivity
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.test.DeviceConfigurationOverride
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.ForcedSize
import androidx.compose.ui.test.SemanticsNodeInteraction
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertIsSelected
import androidx.compose.ui.test.hasAnyAncestor
import androidx.compose.ui.test.hasContentDescription
import androidx.compose.ui.test.hasScrollToIndexAction
import androidx.compose.ui.test.hasSetTextAction
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.junit4.StateRestorationTester
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.onFirst
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performScrollToNode
import androidx.compose.ui.test.performTextReplacement
import androidx.compose.ui.unit.DpSize
import androidx.compose.ui.unit.dp
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

@OptIn(ExperimentalTestApi::class)
class PlaygroundAdaptiveStateTest {
    @get:Rule
    val rule = createAndroidComposeRule<ComponentActivity>()

    private fun navigation(label: String): SemanticsNodeInteraction = rule.onNode(
        hasText(label) and hasAnyAncestor(hasContentDescription("Primary navigation"))
    )

    private fun revealText(text: String) {
        rule.onAllNodes(hasScrollToIndexAction()).onFirst().performScrollToNode(hasText(text))
    }

    @Test
    fun resizingAndDestinationChangesKeepHomeDraftAndFocusedCatalog() {
        val size = mutableStateOf(DpSize(600.dp, 1000.dp))
        val restoration = StateRestorationTester(rule)
        restoration.setContent {
            DeviceConfigurationOverride(DeviceConfigurationOverride.ForcedSize(size.value)) {
                LumenAndroidPlayground("", PlaygroundScheme.Light, PlaygroundThemePreset.Lumen, PlaygroundDestination.Home, {})
            }
        }
        rule.onNodeWithText("Lumen ${BuildConfig.VERSION_NAME.substringBefore('.')}").assertIsDisplayed()
        rule.onNodeWithText("Weekend project").performScrollTo().performTextReplacement("Tablet draft")
        rule.onNodeWithText("Ready for a first look").performScrollTo().performClick()
        for (width in listOf(800, 1280, 600)) {
            rule.runOnIdle { size.value = DpSize(width.dp, 1000.dp) }
            revealText("Tablet draft")
            rule.onNodeWithText("Tablet draft").performScrollTo().assertIsDisplayed()
            rule.onNodeWithText("2 of 2 steps complete").performScrollTo().assertIsDisplayed()
        }
        navigation("Components").performClick()
        rule.onNode(hasSetTextAction()).performTextReplacement("DateRangeField")
        rule.onNodeWithText("Date range field", substring = false).performScrollTo().performClick()
        navigation("Settings").performClick()
        navigation("Components").performClick().assertIsSelected()
        rule.onNodeWithText("Back to components").assertIsDisplayed()
        rule.runOnIdle { size.value = DpSize(1280.dp, 320.dp) }
        val rail = rule.onNodeWithContentDescription("Primary navigation").fetchSemanticsNode().boundsInRoot
        assertTrue(rail.width < rail.height)
        navigation("Components").assertIsSelected()
        rule.runOnIdle { size.value = DpSize(800.dp, 1000.dp) }
        restoration.emulateSavedInstanceStateRestore()
        rule.onNodeWithText("Back to components").performClick()
        rule.onNodeWithText("DateRangeField", substring = false).assertIsDisplayed()
        rule.onNodeWithText("1 component", substring = false).assertIsDisplayed()
        navigation("Home").performClick()
        revealText("Tablet draft")
        rule.onNodeWithText("Tablet draft").performScrollTo().assertIsDisplayed()
        rule.onNodeWithText("2 of 2 steps complete").performScrollTo().assertIsDisplayed()
        rule.runOnIdle { size.value = DpSize(390.dp, 1000.dp) }
        val bar = rule.onNodeWithContentDescription("Primary navigation").fetchSemanticsNode().boundsInRoot
        assertTrue(bar.width > bar.height)
        navigation("Home").assertIsSelected()
    }

    @Test
    fun settingsAndExampleDraftsSurvivePairedLayoutsAndDestinationChanges() {
        val size = mutableStateOf(DpSize(1280.dp, 1200.dp))
        rule.setContent {
            DeviceConfigurationOverride(DeviceConfigurationOverride.ForcedSize(size.value)) {
                LumenAndroidPlayground("", PlaygroundScheme.Light, PlaygroundThemePreset.Lumen, PlaygroundDestination.Settings, {})
            }
        }
        revealText("Release note")
        rule.onNode(hasSetTextAction() and hasText("Release note"))
            .performScrollTo().performTextReplacement("Settings draft")
        rule.runOnIdle { size.value = DpSize(800.dp, 1200.dp) }
        revealText("Settings draft")
        rule.onNodeWithText("Settings draft").performScrollTo().assertIsDisplayed()
        navigation("Examples").performClick()
        rule.onNodeWithText("Lumen Android").performScrollTo().performTextReplacement("Release draft")
        navigation("Settings").performClick()
        revealText("Settings draft")
        rule.onNodeWithText("Settings draft").performScrollTo().assertIsDisplayed()
        navigation("Examples").performClick()
        rule.onNodeWithText("Release draft").performScrollTo().assertIsDisplayed()
        rule.runOnIdle { size.value = DpSize(1280.dp, 1200.dp) }
        rule.onNodeWithText("Release draft").performScrollTo().assertIsDisplayed()
    }
}
