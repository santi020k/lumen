package com.santi020k.lumen.playground.compose

import androidx.activity.ComponentActivity
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performTextReplacement
import com.santi020k.lumen.LumenTheme
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

class PlaygroundHomeTest {
    @get:Rule
    val composeRule = createAndroidComposeRule<ComponentActivity>()

    @Test
    fun projectPreviewRespondsToBothInputsAndOpensTheExample() {
        var opens = 0
        composeRule.setContent {
            var name by remember { mutableStateOf("Weekend project") }
            var reviewed by remember { mutableStateOf(false) }
            LumenTheme {
                HomeComponentPreview(name, { name = it }, reviewed, { reviewed = it }, onOpenExample = { opens += 1 })
            }
        }
        composeRule.onNodeWithText("In progress").assertIsDisplayed()
        composeRule.onNodeWithContentDescription("Project readiness").assert(
            SemanticsMatcher.expectValue(SemanticsProperties.ProgressBarRangeInfo, ProgressBarRangeInfo(1f, 0f..2f))
        )
        composeRule.onNodeWithContentDescription("Ready for a first look").performClick()
        composeRule.onNodeWithText("Ready").assertIsDisplayed()
        composeRule.onNodeWithText("2 of 2 steps complete").assertIsDisplayed()
        composeRule.onNodeWithText("Weekend project").performTextReplacement("")
        composeRule.onNodeWithText("Give your project a name.").assertIsDisplayed()
        composeRule.onNodeWithText("In progress").assertIsDisplayed()
        composeRule.onNodeWithText("1 of 2 steps complete").assertIsDisplayed()
        composeRule.onNodeWithText("Open example").performClick()
        composeRule.runOnIdle { assertEquals(1, opens) }
    }
}
