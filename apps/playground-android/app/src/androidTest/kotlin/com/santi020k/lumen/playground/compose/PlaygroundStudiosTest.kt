package com.santi020k.lumen.playground.compose

import androidx.activity.ComponentActivity
import androidx.compose.ui.test.SemanticsNodeInteraction
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.hasAnyAncestor
import androidx.compose.ui.test.hasContentDescription
import androidx.compose.ui.test.hasScrollToIndexAction
import androidx.compose.ui.test.hasSetTextAction
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onFirst
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performScrollToNode
import androidx.compose.ui.test.performTextInput
import org.junit.Rule
import org.junit.Test

class PlaygroundStudiosTest {
    @get:Rule
    val rule = createAndroidComposeRule<ComponentActivity>()

    private fun navigation(label: String): SemanticsNodeInteraction = rule.onNode(
        hasText(label) and hasAnyAncestor(hasContentDescription("Primary navigation"))
    )

    private fun reveal(text: String) {
        rule.onAllNodes(hasScrollToIndexAction()).onFirst().performScrollToNode(hasText(text))
    }

    private fun launchHome() {
        rule.setContent {
            LumenAndroidPlayground("", PlaygroundScheme.Light, PlaygroundThemePreset.Lumen, PlaygroundDestination.Home, {})
        }
    }

    @Test
    fun heroShowsTheWordmarkAndReleaseMark() {
        launchHome()
        rule.onNodeWithText("Lumen", substring = false).assertIsDisplayed()
        rule.onNodeWithText(PlaygroundReleaseMark, substring = false).assertIsDisplayed()
        rule.onNodeWithText("Explore studios").assertIsDisplayed()
    }

    @Test
    fun studioOpensWithBackNavigationAndBecomesAFavoriteAndRecentShortcut() {
        launchHome()
        reveal("Photos")
        rule.onNodeWithText("Photos", substring = false).performScrollTo().performClick()
        rule.onNodeWithText("Back to Home").assertIsDisplayed()
        rule.onNodeWithContentDescription("Add Photos to favorites").performClick()
        rule.onNodeWithContentDescription("Remove Photos from favorites").assertIsDisplayed()
        rule.onNodeWithText("Back to Home").performClick()
        rule.onNodeWithText("Shortcuts").performScrollTo().assertIsDisplayed()
        rule.onNodeWithText("Favorites").assertIsDisplayed()
        rule.onNodeWithText("Recent").assertIsDisplayed()
    }

    @Test
    fun selectingHomeAgainLeavesTheStudio() {
        launchHome()
        // "Data", "Dots" and "Motion" also name a category, a theme and an example on Home.
        reveal("Photos")
        rule.onNodeWithText("Photos", substring = false).performScrollTo().performClick()
        rule.onNodeWithText("Back to Home").assertIsDisplayed()
        navigation("Home").performClick()
        rule.onNodeWithText("Lumen Playground").assertIsDisplayed()
    }

    @Test
    fun searchFindsStudiosAndComponents() {
        launchHome()
        // The search field comes before the project card's name field.
        rule.onAllNodes(hasSetTextAction()).onFirst().performTextInput("gauge")
        rule.onNodeWithText("Live gauges and charts").performScrollTo().assertIsDisplayed()
        rule.onNodeWithText("Gauge", substring = false).performScrollTo().performClick()
        rule.onNodeWithText("Back to components").assertIsDisplayed().performClick()
        rule.onAllNodes(hasSetTextAction()).onFirst().assertIsDisplayed()
    }

    @Test
    fun appearanceStudioSwitchesTheAppToSpanish() {
        launchHome()
        reveal("Appearance")
        rule.onNodeWithText("Appearance", substring = false).performScrollTo().performClick()
        reveal("Español")
        rule.onNodeWithText("Español").performScrollTo().performClick()
        navigation("Inicio").assertIsDisplayed()
        navigation("Ajustes").assertIsDisplayed()
    }
}
