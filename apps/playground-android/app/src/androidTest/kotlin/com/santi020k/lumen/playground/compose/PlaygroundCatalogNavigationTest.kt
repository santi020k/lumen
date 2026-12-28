package com.santi020k.lumen.playground.compose

import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertIsOff
import androidx.compose.ui.test.assertIsOn
import androidx.compose.ui.test.assertIsSelected
import androidx.compose.ui.test.hasClickAction
import androidx.compose.ui.test.hasSetTextAction
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.isSelectable
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performTextInput
import androidx.compose.ui.test.performTextReplacement
import org.junit.Rule
import org.junit.Test

class PlaygroundCatalogNavigationTest {
    @get:Rule
    val composeRule = createAndroidComposeRule<MainActivity>()

    @Test
    fun focusedDemoReturnsToTheFilteredCatalog() {
        composeRule.onNodeWithText("Library", substring = false).performClick()
        composeRule.onNode(hasSetTextAction()).performTextInput("Date range")
        composeRule.onNodeWithText("1 component", substring = false).assertIsDisplayed()
        composeRule.onNodeWithText("Date range field", substring = false).performScrollTo().performClick()
        composeRule.onNodeWithText("Back to components").assertIsDisplayed().performClick()
        composeRule.onNodeWithText("Date range", substring = false).assertIsDisplayed()
        composeRule.onNodeWithText("1 component", substring = false).assertIsDisplayed()
        composeRule.onNodeWithText("Reset filters").performClick()
        composeRule.onNodeWithText("All categories", substring = false).assertIsDisplayed()
    }

    @Test
    fun basicDemosShowTheSelectedControlWithoutTheWholeForm() {
        composeRule.onNodeWithText("Library", substring = false).performClick()
        composeRule.onNode(hasSetTextAction()).performTextInput("TextField")
        composeRule.onNodeWithText("Text field", substring = false).performScrollTo().performClick()
        composeRule.onNodeWithText("Email address", substring = false).assertIsDisplayed()
        composeRule.onNodeWithText("Care team phone number", substring = false).assertDoesNotExist()
        composeRule.onNodeWithText("Back to components").performClick()
        composeRule.onNode(hasSetTextAction()).performTextReplacement("tab")
        composeRule.onNodeWithText("Tabs", substring = false).performScrollTo().performClick()
        composeRule.onNodeWithText("Overview", substring = false).assertIsDisplayed()
        composeRule.onNodeWithText("Email address", substring = false).assertDoesNotExist()
    }

    @Test
    fun galleryRunsLiveExamplesAndReachesTheFullList() {
        composeRule.onNodeWithText("Library", substring = false).performClick()
        composeRule.onNode(hasText("Gallery") and isSelectable()).performScrollTo().performClick().assertIsSelected()
        composeRule.onNode(hasText("Forms", substring = false) and hasClickAction()).performScrollTo().performClick()
        composeRule.onNodeWithContentDescription("Offline sync").performScrollTo().assertIsOn().performClick().assertIsOff()
        composeRule.onNodeWithContentDescription("Open Toggle demo").performScrollTo().performClick()
        composeRule.onNodeWithText("Back to components").assertIsDisplayed().performClick()
        composeRule.onNodeWithContentDescription("Offline sync").performScrollTo().assertIsOff()
        composeRule.onNode(hasText("List") and isSelectable()).performClick().assertIsSelected()
        composeRule.onNodeWithText("Phone input", substring = false).performScrollTo().assertIsDisplayed()
    }
}
