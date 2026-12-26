package com.santi020k.lumen

import androidx.activity.ComponentActivity
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.text.input.InputTransformation
import androidx.compose.foundation.text.input.TextFieldLineLimits
import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.foundation.text.input.maxLengthReject
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.test.assertIsFocused
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.assertIsSelected
import androidx.compose.ui.test.assertTextContains
import androidx.compose.ui.test.hasSetTextAction
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performTextInput
import androidx.compose.ui.test.performTextReplacement
import androidx.compose.ui.text.TextRange
import androidx.compose.ui.unit.Density
import kotlinx.coroutines.awaitCancellation
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

class EditingComponentsTest {
    @get:Rule val rule = createAndroidComposeRule<ComponentActivity>()

    @Test fun controlledPromptRollsBackRejectedEditsAndDoesNotEchoHostUpdates() {
        val host = mutableStateOf("Saved")
        val proposals = mutableListOf<String>()
        rule.setContent {
            LumenTheme {
                LumenPromptComposer(host.value, { proposals.add(it) }, {}, label = "Message")
            }
        }
        val field = rule.onNodeWithContentDescription("Message")
        field.performTextReplacement("Rejected")
        field.assertTextContains("Saved")
        rule.runOnIdle { host.value = "Replaced" }
        field.assertTextContains("Replaced")
        rule.runOnIdle { assertEquals(listOf("Rejected"), proposals) }
    }

    @Test fun richEditorKeepsFormattingOnTheControlledSelection() {
        val document = mutableStateOf(LumenRichTextDocument("Read this"))
        val selection = mutableStateOf(TextRange(0, 4))
        rule.setContent {
            LumenTheme {
                LumenRichTextEditor(
                    "Article", document.value, selection.value,
                    { document.value = it }, { selection.value = it }
                )
            }
        }
        rule.onNodeWithContentDescription("Bold").performClick()
        rule.runOnIdle {
            assertEquals(listOf(LumenRichTextSpan(0, 4, LumenRichTextFormat.Bold)), document.value.spans)
            assertEquals(TextRange(0, 4), selection.value)
        }
        rule.onNodeWithContentDescription("Bold").performClick()
        rule.runOnIdle { assertTrue(document.value.spans.isEmpty()) }
    }

    @Test fun stateEditorsApplyUserTransformationsAndExposeTheClearAction() {
        val state = TextFieldState()
        val search = TextFieldState("guide")
        rule.setContent {
            LumenTheme {
                Column {
                    LumenTextarea(
                        state, "Note", Modifier.testTag("note"), placeholder = "Message",
                        lineLimits = TextFieldLineLimits.MultiLine(2, 4),
                        inputTransformation = InputTransformation.maxLengthReject(3)
                    )
                    LumenSearchField(search, clearLabel = "Clear query")
                }
            }
        }
        rule.onNodeWithText("Message").assertExists()
        val note = rule.onNodeWithTag("note")
        note.performTextInput("abc")
        note.performTextInput("d")
        rule.onNodeWithContentDescription("Clear query").performClick()
        rule.runOnIdle {
            assertEquals("abc", state.text.toString())
            assertEquals("", search.text.toString())
        }
    }

    @Test fun largeTextKeepsTheChoiceAndAllowsWrapping() {
        val selected = mutableStateOf("a")
        rule.setContent {
            val density = LocalDensity.current
            LumenTheme {
                CompositionLocalProvider(LocalDensity provides Density(density.density, fontScale = 2f)) {
                    LumenSegmentedControl(
                        "Range",
                        listOf(
                            LumenSelectionOption("a", "Today", description = "Includes the current day"),
                            LumenSelectionOption("b", "This month"),
                            LumenSelectionOption("c", "Next year", enabled = false)
                        ),
                        selected.value, { selected.value = it }, showLabel = false
                    )
                }
            }
        }
        rule.onNodeWithText("Range").assertDoesNotExist()
        rule.onNodeWithText("Includes the current day").assertExists()
        rule.onNodeWithText("Today").assertIsSelected()
        rule.onNodeWithText("Next year").assertIsNotEnabled()
        rule.onNodeWithText("This month").performClick()
        rule.runOnIdle { assertEquals("b", selected.value) }
    }

    @Test fun inlineEditRejectsInvalidInputCancelsAndSaves() {
        val name = mutableStateOf("Sam")
        rule.setContent {
            LumenTheme {
                LumenInlineEdit(
                    "Name", name.value, { name.value = it },
                    validate = { if (it.isBlank()) "Enter a name" else null },
                    editLabel = "Edit", saveLabel = "Save", cancelLabel = "Cancel"
                )
            }
        }
        rule.onNodeWithText("Edit").performClick()
        rule.onNode(hasSetTextAction()).assertIsFocused().performTextReplacement("")
        rule.onNodeWithText("Save").performClick()
        rule.onNodeWithText("Enter a name").assertExists()
        rule.onNodeWithText("Cancel").performClick()
        rule.onNodeWithText("Sam").assertExists()
        rule.onNodeWithText("Edit").performClick()
        rule.onNode(hasSetTextAction()).performTextReplacement("Morgan")
        rule.onNodeWithText("Save").performClick()
        rule.runOnIdle { assertEquals("Morgan", name.value) }
    }

    @Test fun dialogFormDisablesItsActionsAndFieldsWhilePending() {
        val pending = mutableStateOf(false)
        rule.setContent {
            LumenTheme {
                LumenDialogForm(
                    true, "Rename", "Save", { pending.value = true }, {},
                    pending = pending.value, cancelLabel = "Cancel"
                ) { enabled ->
                    LumenTextField("Sam", {}, "Name", modifier = Modifier.testTag("name"), enabled = enabled)
                }
            }
        }
        rule.onNodeWithText("Save").performClick()
        rule.onNodeWithText("Cancel").assertIsNotEnabled()
        rule.onNodeWithTag("name").assertIsNotEnabled()
    }

    @Test fun searchCancelsSupersededWorkAndRetriesOnlyTheCurrentQuery() {
        val query = mutableStateOf("first")
        var canceled = false
        var attempt = 0
        var selected = ""
        var closed = false
        rule.setContent {
            LumenTheme {
                LumenSearchDialog(true, "Guides", query.value, { query.value = it }, search = { term ->
                    if (term == "first") {
                        try { awaitCancellation() } finally { canceled = true }
                    }
                    if (attempt++ == 0) error("Offline")
                    listOf(LumenCommandItem("page", term))
                }, onSelect = { selected = it.id }, onDismiss = { closed = true },
                    loadingLabel = "Searching", retryLabel = "Retry")
            }
        }
        rule.onNodeWithText("Searching").assertExists()
        rule.runOnIdle { query.value = "  second  " }
        rule.onNodeWithText("Retry").performClick()
        rule.onNodeWithContentDescription("second").performClick()
        rule.runOnIdle {
            assertTrue(canceled)
            assertEquals(2, attempt)
            assertEquals("page", selected)
            assertTrue(closed)
        }
    }
}
