package com.santi020k.lumen

import androidx.activity.ComponentActivity
import androidx.compose.foundation.layout.Column
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.assertIsOff
import androidx.compose.ui.test.assertIsOn
import androidx.compose.ui.test.assertIsSelected
import androidx.compose.ui.test.assertTextEquals
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import org.junit.Rule
import org.junit.Test

/** Each row exposes its words once: through its visible text, or through one name that replaces it. */
class RowLabelAccessibilityTest {
    @get:Rule val rule = createAndroidComposeRule<ComponentActivity>()

    private val noContentDescription = SemanticsMatcher.keyNotDefined(SemanticsProperties.ContentDescription)
    private val noText = SemanticsMatcher.keyNotDefined(SemanticsProperties.Text)

    @Test fun checkboxesAndSelectionCardsAreNamedByTheirVisibleText() {
        rule.setContent { LumenTheme { Column {
            LumenCheckbox("Ready", false, {}, description = "Shown to reviewers")
            LumenCheckboxCard("Notifications", true, {}, description = "Send activity summaries")
            LumenRadioCardGroup("Plan", listOf(LumenSelectionCardOption("a", "Personal", description = "One seat")), "a", {})
        } } }
        rule.onNodeWithText("Ready").assertIsOff().assert(noContentDescription)
            .assertTextEquals("Ready", "Shown to reviewers")
        rule.onNodeWithText("Notifications").assertIsOn().assert(noContentDescription)
            .assertTextEquals("Notifications", "Send activity summaries")
        rule.onNodeWithText("Personal").assertIsSelected().assert(noContentDescription)
            .assertTextEquals("Personal", "One seat")
    }

    @Test fun agendaRowsReadTheirVisibleTextOnlyThroughTheirName() {
        val day = LumenCalendarDay(2026, 3, 8)
        val events = listOf(
            LumenAgendaEvent(LumenCalendarEvent("a", "Planning", day, detail = "Room 4"), 540, 660)
        )
        rule.setContent { LumenTheme { LumenAgenda("Agenda", day, {}, events, dayCount = 1) } }
        rule.onNodeWithContentDescription("2026-03-08, 09:00 – 11:00, Planning, Room 4").assert(noText)
        rule.onNodeWithText("Planning").assertDoesNotExist()
    }

    @Test fun pressableAgendaRowsReadTheirVisibleTextOnlyThroughTheirName() {
        val day = LumenCalendarDay(2026, 3, 8)
        val events = listOf(LumenAgendaEvent(LumenCalendarEvent("a", "Planning", day), 540, 660))
        rule.setContent { LumenTheme { LumenAgenda("Agenda", day, {}, events, dayCount = 1, onEventPress = { _, _ -> }) } }
        rule.onNodeWithContentDescription("2026-03-08, 09:00 – 11:00, Planning").assert(noText)
        rule.onNodeWithText("Planning").assertDoesNotExist()
    }

    @Test fun statsReadOneSummary() {
        rule.setContent { LumenTheme {
            LumenStat("Costs", "$900", detail = "This month",
                trend = LumenStatTrend("Reduced 12%", LumenStatTrendDirection.Down, LumenMetricTone.Success))
        } }
        rule.onNodeWithContentDescription("Costs, $900, Reduced 12%, This month").assert(noText)
        rule.onNodeWithText("Costs").assertDoesNotExist()
        rule.onNodeWithText("Reduced 12%").assertDoesNotExist()
    }

    @Test fun treeRowsReadTheirLabelOnlyThroughTheirName() {
        val nodes = listOf(LumenTreeNode("docs", "Docs"), LumenTreeNode("guide", "Guide", "docs"))
        rule.setContent { LumenTheme { LumenTree("Files", nodes, setOf("docs"), {}) } }
        rule.onNodeWithContentDescription("Docs, Level 1").assert(noText)
        rule.onNodeWithContentDescription("Guide, Level 2").assert(noText)
        rule.onNodeWithText("Docs").assertDoesNotExist()
    }

    @Test fun selectableTreeRowsReadTheirLabelOnlyThroughTheirName() {
        val nodes = listOf(LumenTreeNode("docs", "Docs"), LumenTreeNode("guide", "Guide", "docs"))
        rule.setContent { LumenTheme {
            LumenTree("Files", nodes, setOf("docs"), {}, selectedIds = setOf("guide"), onSelectionChange = {})
        } }
        rule.onNodeWithContentDescription("Guide, Level 2").assertIsOn().assert(noText)
        rule.onNodeWithText("Guide").assertDoesNotExist()
    }
}
