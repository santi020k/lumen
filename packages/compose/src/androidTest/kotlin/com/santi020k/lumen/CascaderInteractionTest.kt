// cspell:words abierto cerrado
package com.santi020k.lumen

import androidx.activity.ComponentActivity
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.assertIsSelected
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

class CascaderInteractionTest {
    @get:Rule val rule = createAndroidComposeRule<ComponentActivity>()
    private val nodes = listOf(LumenTreeNode("eu", "Europe"), LumenTreeNode("es", "Spain", "eu"),
        LumenTreeNode("fr", "France", "eu"), LumenTreeNode("as", "Asia", disabled = true), LumenTreeNode("jp", "Japan", "as"))
    private fun state(value: String) = SemanticsMatcher.expectValue(SemanticsProperties.StateDescription, value)

    @Test fun closedByDefaultOpensBrowsesAndClosesAfterChoosingALeaf() {
        val path = mutableStateOf<List<String>>(emptyList())
        var changes = 0
        rule.setContent { LumenTheme {
            LumenCascader("Region", nodes, path.value, { changes++; path.value = it },
                expandedLabel = "Abierto", collapsedLabel = "Cerrado")
        } }
        rule.onNodeWithContentDescription("Open Europe").assertDoesNotExist()
        rule.onNodeWithContentDescription("Region: Select…").assert(state("Cerrado")).performClick()
        rule.onNodeWithContentDescription("Region: Select…").assert(state("Abierto"))
        rule.onNodeWithContentDescription("Open Asia").assertIsNotEnabled()
        rule.onNodeWithContentDescription("Open Europe").performClick()
        rule.onNodeWithText("Europe").assertExists()
        rule.onNodeWithContentDescription("Spain").performClick()
        rule.runOnIdle { assertEquals(listOf("eu", "es"), path.value); assertEquals(1, changes) }
        rule.onNodeWithContentDescription("Spain").assertDoesNotExist()
        rule.onNodeWithContentDescription("Region: Europe / Spain").assert(state("Cerrado")).performClick()
        // Browsing restarts at the top level each time the panel opens.
        rule.onNodeWithContentDescription("Open Europe").performClick()
        rule.onNodeWithContentDescription("Spain").assertIsSelected()
        rule.onNodeWithText("Back").performClick()
        rule.onNodeWithContentDescription("Open Europe").assertExists()
        rule.onNodeWithContentDescription("Region: Europe / Spain").performClick()
        rule.onNodeWithContentDescription("Open Europe").assertDoesNotExist()
    }

    @Test fun disabledCannotOpenAndReadOnlyBrowsesWithoutChoosing() {
        val enabled = mutableStateOf(false)
        val readOnly = mutableStateOf(false)
        var changes = 0
        rule.setContent { LumenTheme {
            LumenCascader("Region", nodes, listOf("eu", "fr"), { changes++ }, enabled = enabled.value, readOnly = readOnly.value)
        } }
        rule.onNodeWithContentDescription("Region: Europe / France").assertIsNotEnabled()
        rule.onNodeWithContentDescription("Open Europe").assertDoesNotExist()
        rule.runOnIdle { enabled.value = true; readOnly.value = true }
        rule.onNodeWithContentDescription("Region: Europe / France").performClick()
        rule.onNodeWithContentDescription("Open Europe").performClick()
        rule.onNodeWithContentDescription("Spain").assertIsNotEnabled()
        rule.onNodeWithContentDescription("France").assertIsSelected().assertIsNotEnabled()
        // Disabling while open hides the panel.
        rule.runOnIdle { enabled.value = false }
        rule.onNodeWithContentDescription("France").assertDoesNotExist()
        rule.runOnIdle { assertEquals(0, changes) }
    }

    @Test fun loadingErrorAndInvalidStatesReplaceTheTrigger() {
        val phase = mutableStateOf(0)
        rule.setContent { LumenTheme {
            LumenCascader("Region", if (phase.value == 3) listOf(LumenTreeNode("a", "", "a")) else nodes, emptyList(), {},
                loading = phase.value == 1, error = if (phase.value == 2) "Regions unavailable" else null, loadingLabel = "Waiting")
        } }
        rule.onNodeWithContentDescription("Region: Select…").performClick()
        rule.onNodeWithContentDescription("Open Europe").assertExists()
        for ((value, message) in listOf(1 to "Waiting", 2 to "Regions unavailable", 3 to "Invalid options")) {
            rule.runOnIdle { phase.value = value }
            rule.onNodeWithText(message).assertExists()
            rule.onNodeWithContentDescription("Region: Select…").assertDoesNotExist()
            rule.onNodeWithContentDescription("Open Europe").assertDoesNotExist()
        }
    }
}
