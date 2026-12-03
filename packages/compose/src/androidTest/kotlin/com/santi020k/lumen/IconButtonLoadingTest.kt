// cspell:words Guardando
package com.santi020k.lumen

import androidx.activity.ComponentActivity
import androidx.compose.foundation.layout.Column
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.assertCountEquals
import androidx.compose.ui.test.assertHasClickAction
import androidx.compose.ui.test.assertIsEnabled
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onAllNodes
import androidx.compose.ui.test.onAllNodesWithContentDescription
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.performClick
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

class IconButtonLoadingTest {
    @get:Rule
    val composeRule = createAndroidComposeRule<ComponentActivity>()

    @Test
    fun bothIconSourcesKeepTheirNamesAndRejectActivationWhileLoading() {
        val loading = mutableStateOf(true)
        val enabled = mutableStateOf(true)
        var catalogClicks = 0
        var vectorClicks = 0

        composeRule.setContent {
            LumenTheme {
                Column {
                    LumenIconButton(
                        name = LumenIconName.Check,
                        contentDescription = "Save catalog",
                        onClick = { catalogClicks += 1 },
                        loading = loading.value,
                        loadingLabel = "Guardando",
                        enabled = enabled.value,
                        intent = LumenButtonIntent.Secondary,
                        tone = LumenButtonTone.Success
                    )
                    LumenIconButton(
                        imageVector = lumenIconVector(LumenIconName.Check),
                        contentDescription = "Save vector",
                        onClick = { vectorClicks += 1 },
                        loading = loading.value,
                        loadingLabel = "Guardando",
                        enabled = enabled.value,
                        size = LumenControlSize.Sm
                    )
                }
            }
        }

        for (label in listOf("Save catalog", "Save vector")) {
            composeRule.onAllNodesWithContentDescription(label, useUnmergedTree = true).assertCountEquals(1)
            composeRule.onNodeWithContentDescription(label)
                .assertHasClickAction()
                .assertIsNotEnabled()
                .assert(SemanticsMatcher.expectValue(SemanticsProperties.StateDescription, "Guardando"))
                .performClick()
        }
        composeRule.onAllNodes(
            SemanticsMatcher.keyIsDefined(SemanticsProperties.ProgressBarRangeInfo),
            useUnmergedTree = true
        ).assertCountEquals(0)
        composeRule.runOnIdle {
            assertEquals(0, catalogClicks)
            assertEquals(0, vectorClicks)
            loading.value = false
        }

        for (label in listOf("Save catalog", "Save vector")) {
            composeRule.onNodeWithContentDescription(label)
                .assertIsEnabled()
                .assert(SemanticsMatcher.keyNotDefined(SemanticsProperties.StateDescription))
                .performClick()
        }
        composeRule.runOnIdle {
            assertEquals(1, catalogClicks)
            assertEquals(1, vectorClicks)
            enabled.value = false
        }
        for (label in listOf("Save catalog", "Save vector")) {
            composeRule.onNodeWithContentDescription(label).assertIsNotEnabled().performClick()
        }
        composeRule.runOnIdle {
            assertEquals(1, catalogClicks)
            assertEquals(1, vectorClicks)
        }
    }
}
