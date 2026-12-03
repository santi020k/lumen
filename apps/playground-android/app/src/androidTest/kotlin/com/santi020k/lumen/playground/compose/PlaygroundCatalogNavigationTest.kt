package com.santi020k.lumen.playground.compose

import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.hasSetTextAction
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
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
        composeRule.onNodeWithText("Components", substring = false).performClick()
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
        composeRule.onNodeWithText("Components", substring = false).performClick()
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

}
