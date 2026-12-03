package com.santi020k.lumen.playground.compose

import androidx.activity.ComponentActivity
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.test.DeviceConfigurationOverride
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.ForcedSize
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.assertIsOff
import androidx.compose.ui.test.assertIsOn
import androidx.compose.ui.test.assertIsSelected
import androidx.compose.ui.test.hasAnyAncestor
import androidx.compose.ui.test.hasContentDescription
import androidx.compose.ui.test.hasScrollToIndexAction
import androidx.compose.ui.test.hasSetTextAction
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.isSelectable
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
import androidx.compose.ui.semantics.SemanticsProperties
import org.junit.Rule
import org.junit.Test

@OptIn(ExperimentalTestApi::class)
class PlaygroundWearablesTest {
    @get:Rule
    val rule = createAndroidComposeRule<ComponentActivity>()

    private fun section(label: String) = rule.onNode(hasText(label) and isSelectable())

    @Test
    fun homeCategoryAndBrowseAllShortcutsOpenAppUiAfterAWearablesLaunch() {
        rule.setContent {
            LumenAndroidPlayground(
                "", PlaygroundScheme.Light, PlaygroundThemePreset.Lumen, PlaygroundDestination.Components, {},
                initialSection = PlaygroundComponentSection.Wearables
            )
        }
        section("Wearables").assertIsSelected()
        rule.onNode(hasText("Home") and hasAnyAncestor(hasContentDescription("Primary navigation"))).performClick()
        rule.onNodeWithText("Browse components").performScrollTo().performClick()
        section("App UI").assertIsSelected()
        rule.onNodeWithText("All categories", substring = false).assertIsDisplayed()
        section("Wearables").performClick()
        rule.onNode(hasText("Home") and hasAnyAncestor(hasContentDescription("Primary navigation"))).performClick()
        rule.onAllNodes(hasScrollToIndexAction()).onFirst().performScrollToNode(hasText("Foundations", substring = false))
        rule.onNodeWithText("Foundations", substring = false).performScrollTo().performClick()
        section("App UI").assertIsSelected()
        rule.onNodeWithText("Reset filters").assertIsDisplayed()
    }

    @Test
    fun sectionChangesPreserveTheAppCatalogAndWearableInteractions() {
        rule.setContent {
            LumenAndroidPlayground("", PlaygroundScheme.Light, PlaygroundThemePreset.Lumen, PlaygroundDestination.Components, {})
        }
        section("App UI").assertIsSelected()
        rule.onNode(hasSetTextAction()).performTextReplacement("DateRangeField")
        rule.onNodeWithText("Date range field", substring = false).performScrollTo().performClick()

        section("Wearables").performClick().assertIsSelected()
        rule.onNode(hasSetTextAction()).performTextReplacement("Action")
        rule.onNodeWithText("Action", substring = false).performScrollTo().performClick()
        rule.onNodeWithText("Start focus").performScrollTo().performClick()
        rule.onNodeWithText("Session active").performScrollTo().assertIsDisplayed()

        section("App UI").performClick()
        rule.onNodeWithText("Back to components").performScrollTo().performClick()
        rule.onNodeWithText("DateRangeField", substring = false).assertIsDisplayed()
        rule.onNodeWithText("1 component", substring = false).assertIsDisplayed()

        section("Wearables").performClick()
        rule.onNodeWithText("Pause focus").performScrollTo().assertIsDisplayed()
        rule.onNodeWithText("Haptics").assertDoesNotExist()
        rule.onNodeWithText("Back to wearables").performScrollTo().performClick()
        rule.onNodeWithText("Progress", substring = false).assertDoesNotExist()
        rule.onNode(hasSetTextAction()).performScrollTo().performTextReplacement("missing preview")
        rule.onNodeWithText("No wearable previews found").performScrollTo().assertIsDisplayed()
        rule.onNodeWithText("Reset search").performScrollTo().performClick()
        rule.onNodeWithText("Action", substring = false).performScrollTo().performClick()
        rule.onNodeWithText("Pause focus").performScrollTo().assertIsDisplayed()
    }

    @Test
    fun toggleAndBoundedValuesSurviveResizeDestinationChangesAndRestoration() {
        val size = mutableStateOf(DpSize(390.dp, 1000.dp))
        val restoration = StateRestorationTester(rule)
        restoration.setContent {
            DeviceConfigurationOverride(DeviceConfigurationOverride.ForcedSize(size.value)) {
                LumenAndroidPlayground(
                    "", PlaygroundScheme.Light, PlaygroundThemePreset.Lumen, PlaygroundDestination.Components, {},
                    initialSection = PlaygroundComponentSection.Wearables
                )
            }
        }
        section("Wearables").assertIsSelected()
        rule.onNode(hasSetTextAction()).performTextReplacement("Toggle")
        rule.onNodeWithText("Toggle", substring = false).performScrollTo().performClick()
        rule.onNodeWithContentDescription("Haptics").performScrollTo().assertIsOn().performClick().assertIsOff()
        rule.onNodeWithText("Back to wearables").performScrollTo().performClick()
        rule.onNode(hasSetTextAction()).performScrollTo().performTextReplacement("ValueStepper")
        rule.onNodeWithText("Value stepper", substring = false).performScrollTo().performClick()
        repeat(4) { rule.onNodeWithContentDescription("Decrease minutes").performScrollTo().performClick() }
        rule.onNodeWithText("5 minutes").performScrollTo().assertIsDisplayed()
        rule.onNodeWithContentDescription("Decrease minutes").assertIsNotEnabled()
        repeat(11) { rule.onNodeWithContentDescription("Increase minutes").performScrollTo().performClick() }
        rule.onNodeWithText("60 minutes").performScrollTo().assertIsDisplayed()
        rule.onNodeWithContentDescription("Increase minutes").assertIsNotEnabled()

        rule.runOnIdle { size.value = DpSize(1280.dp, 1000.dp) }
        rule.onNodeWithText("60 minutes").performScrollTo().assertIsDisplayed()
        rule.onNode(hasText("Settings") and hasAnyAncestor(hasContentDescription("Primary navigation"))).performClick()
        rule.onNode(hasText("Components") and hasAnyAncestor(hasContentDescription("Primary navigation"))).performClick()
        section("Wearables").assertIsSelected()
        rule.onNodeWithText("60 minutes").performScrollTo().assertIsDisplayed()
        restoration.emulateSavedInstanceStateRestore()
        section("Wearables").assertIsSelected()
        rule.onNodeWithText("60 minutes").performScrollTo().assertIsDisplayed()
        rule.onNodeWithContentDescription("Increase minutes").assertIsNotEnabled()
        rule.onNodeWithText("Back to wearables").performScrollTo().performClick()
        rule.onNode(hasSetTextAction()).performScrollTo().performTextReplacement("Toggle")
        rule.onNodeWithText("Toggle", substring = false).performScrollTo().performClick()
        rule.onNodeWithContentDescription("Haptics").performScrollTo().assertIsOff()
    }

    @Test
    fun progressAndActionRowsExposeUpdatedState() {
        rule.setContent {
            LumenAndroidPlayground(
                "", PlaygroundScheme.Dark, PlaygroundThemePreset.Paper, PlaygroundDestination.Components, {},
                initialSection = PlaygroundComponentSection.Wearables
            )
        }
        rule.onNode(hasSetTextAction()).performTextReplacement("Progress")
        rule.onNodeWithText("Progress", substring = false).performScrollTo().performClick()
        repeat(3) { rule.onNodeWithText("Advance progress").performScrollTo().performClick() }
        rule.onNodeWithText("Reset progress").performScrollTo().performClick()
        rule.onNodeWithContentDescription("Focus progress").performScrollTo()
            .assert(SemanticsMatcher.expectValue(SemanticsProperties.StateDescription, "0%"))
        rule.onNodeWithText("Back to wearables").performScrollTo().performClick()
        rule.onNode(hasSetTextAction()).performScrollTo().performTextReplacement("Action row")
        rule.onNodeWithText("Action row", substring = false).performScrollTo().performClick()
        rule.onNodeWithText("Resume session").performScrollTo().performClick()
        rule.onNodeWithText("Session resumed").performScrollTo().assertIsDisplayed()
        rule.onNodeWithText("Pause session").performScrollTo().performClick()
        rule.onNodeWithText("Ready to resume").performScrollTo().assertIsDisplayed()
    }
}
