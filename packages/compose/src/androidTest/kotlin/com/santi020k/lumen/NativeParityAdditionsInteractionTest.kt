package com.santi020k.lumen

import androidx.activity.ComponentActivity
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

class NativeParityAdditionsInteractionTest {
    @get:Rule val rule = createAndroidComposeRule<ComponentActivity>()

    @Test fun dialogCloseUsesTheLocalizedLabelAndDismissCallback() {
        var dismissals = 0
        rule.setContent { LumenTheme {
            LumenAlertDialog(true, "Confirm", "Save", {}, { dismissals++ }, closeLabel = "Close details")
        } }
        rule.onNodeWithContentDescription("Close details").performClick()
        rule.runOnIdle { assertEquals(1, dismissals) }
    }

    @Test fun sheetOmitsCloseWhenDismissalIsDisabled() {
        val dismissible = mutableStateOf(false)
        var dismissals = 0
        rule.setContent { LumenTheme {
            LumenSheet(true, { dismissals++ }, dismissible = dismissible.value, closeLabel = "Dismiss release details") {
                LumenText("Content")
            }
        } }
        rule.onNodeWithContentDescription("Dismiss release details").assertDoesNotExist()
        rule.runOnIdle { dismissible.value = true }
        rule.onNodeWithContentDescription("Dismiss release details").performClick()
        rule.runOnIdle { assertEquals(1, dismissals) }
    }

    @Test fun trendTextParticipatesInTheStatAccessibleDescription() {
        rule.setContent { LumenTheme {
            LumenStat("Costs", "$900", detail = "This month",
                trend = LumenStatTrend("Reduced 12%", LumenStatTrendDirection.Down, LumenMetricTone.Success))
        } }
        rule.onNodeWithContentDescription("Costs, $900, Reduced 12%, This month").assertExists()
    }

    @Test fun defaultKanbanCardShowsOptionalMetadataAndRetainsMoveControls() {
        rule.setContent { LumenTheme {
            LumenKanbanColumn(LumenKanbanColumnData("todo", "To do", listOf(
                LumenKanbanCard("design", "Design", meta = "Design team · Due today"),
                LumenKanbanCard("review", "Review")
            )), {})
        } }
        rule.onNodeWithText("Design team · Due today").assertExists()
        rule.onNodeWithContentDescription("Move Design to position 2").assertExists()
    }

    @Test fun settingsGroupPreservesEachRowsControlSemantics() {
        var changed = false
        rule.setContent { LumenTheme {
            LumenSettingsGroup(listOf(
                { LumenSettingsRow("Notifications") { LumenToggle("Enable notifications", false, { changed = it }) } },
                { LumenSettingsRow("Language") { LumenText("English") } }
            ))
        } }
        rule.onNodeWithText("Enable notifications").performClick()
        rule.runOnIdle { assertEquals(true, changed) }
        rule.onNodeWithText("English").assertExists()
    }

    @Test fun scheduleExposesTheSuppliedTimeLabelOnlyOnItsDay() {
        val day = LumenCalendarDay(2026, 3, 8)
        val marker = mutableStateOf(LumenScheduleNow(day, 540, "Current time, 09:00"))
        rule.setContent { LumenTheme {
            LumenSchedule("Week", day, {}, emptyList(), dayCount = 1, now = marker.value)
        } }
        rule.onNodeWithContentDescription("Current time, 09:00").assertExists()
        rule.runOnIdle { marker.value = marker.value.copy(day = LumenCalendarDay(2026, 3, 9)) }
        rule.onNodeWithContentDescription("Current time, 09:00").assertDoesNotExist()
    }
}
