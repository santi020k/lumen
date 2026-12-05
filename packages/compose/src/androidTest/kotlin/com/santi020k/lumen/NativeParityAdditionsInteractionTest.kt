package com.santi020k.lumen

import androidx.activity.ComponentActivity
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.assertHasClickAction
import androidx.compose.ui.test.assertHasNoClickAction
import androidx.compose.ui.test.assertTextEquals
import androidx.compose.ui.test.getUnclippedBoundsInRoot
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.unit.dp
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

    @Test fun navigationSettingsRowsAreOneButtonAndKeepTheirContentInLine() {
        var opens = 0
        rule.setContent { LumenTheme(darkTheme = false) {
            Column(Modifier.width(320.dp)) {
                LumenSettingsGroup(listOf(
                    { LumenSettingsRow("Language", Modifier.testTag("language"), onClick = { opens++ }) { LumenText("English") } },
                    { LumenSettingsRow("Storage", Modifier.testTag("storage"), "Local demo data", onClick = { opens++ }) },
                    { LumenSettingsRow("Version", Modifier.testTag("version")) }
                ))
            }
        } }
        // The row is one button named by its title and value; the chevron adds nothing to announce.
        rule.onNodeWithTag("language")
            .assertHasClickAction()
            .assert(SemanticsMatcher.expectValue(SemanticsProperties.Role, Role.Button))
            .assertTextEquals("Language", "English")
        rule.onNodeWithTag("storage").assertHasClickAction().assertTextEquals("Storage", "Local demo data")
        // A row without an action or a control stays passive.
        rule.onNodeWithTag("version").assertHasNoClickAction()
        // The pressed fill reaches past the content without shifting it out of line with passive rows.
        val navigationTitle = rule.onNodeWithText("Storage", useUnmergedTree = true).getUnclippedBoundsInRoot()
        val passiveTitle = rule.onNodeWithText("Version", useUnmergedTree = true).getUnclippedBoundsInRoot()
        assertEquals(passiveTitle.left, navigationTitle.left)
        rule.onNodeWithTag("language").performClick()
        rule.onNodeWithTag("storage").performClick()
        rule.runOnIdle { assertEquals(2, opens) }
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
