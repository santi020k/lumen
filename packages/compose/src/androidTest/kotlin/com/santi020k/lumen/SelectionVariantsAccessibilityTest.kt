package com.santi020k.lumen

import androidx.activity.ComponentActivity
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.state.ToggleableState
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.assertHeightIsAtLeast
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.assertIsNotSelected
import androidx.compose.ui.test.assertIsSelected
import androidx.compose.ui.test.assertWidthIsAtLeast
import androidx.compose.ui.test.hasClickAction
import androidx.compose.ui.test.hasContentDescription
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.unit.dp
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/** The checkbox, radio and tab variants keep one named, touch-sized target per choice. */
class SelectionVariantsAccessibilityTest {
    @get:Rule val rule = createAndroidComposeRule<ComponentActivity>()

    private fun toggleState(state: ToggleableState) = SemanticsMatcher.expectValue(SemanticsProperties.ToggleableState, state)

    @Test fun scrollingTabsMeasureTheirTextBeforeAllocatingSpace() {
        rule.setContent {
            LumenTheme {
                Column {
                    for (appearance in LumenTabsAppearance.entries) {
                        LumenTabs(
                            label = "Sections",
                            options = listOf(LumenSelectionOption("summary", "Summary ${appearance.name}")),
                            value = "summary",
                            onValueChange = {},
                            style = LumenTabsStyle(appearance = appearance)
                        ) {}
                    }
                }
            }
        }
        for (appearance in LumenTabsAppearance.entries) {
            // Measure the actual label, not the minimum-width touch target.
            rule.onNodeWithText("Summary ${appearance.name}", useUnmergedTree = true)
                .assertWidthIsAtLeast(24.dp)
        }
    }

    @Test fun everyCheckboxAppearanceTogglesOneMergedRow() {
        val checked = mutableStateMapOf<LumenCheckboxAppearance, Boolean>()
        rule.setContent {
            LumenTheme {
                Column(Modifier.width(320.dp).verticalScroll(rememberScrollState())) {
                    for (appearance in LumenCheckboxAppearance.entries) {
                        LumenCheckbox(
                            label = "Review ${appearance.name}",
                            description = "Checked on every theme",
                            checked = checked[appearance] == true,
                            onCheckedChange = { checked[appearance] = it },
                            appearance = appearance
                        )
                    }
                }
            }
        }
        for (appearance in LumenCheckboxAppearance.entries) {
            rule.onNodeWithText("Review ${appearance.name}")
                .performScrollTo()
                .assert(toggleState(ToggleableState.Off))
                .assertHeightIsAtLeast(44.dp)
                .performClick()
            rule.runOnIdle { assertEquals("$appearance toggles", true, checked[appearance]) }
            rule.onNodeWithText("Review ${appearance.name}").assert(toggleState(ToggleableState.On))
        }
    }

    @Test fun radioTilesIconsAndHorizontalRowsSelectByLabel() {
        val appearances = listOf(LumenRadioAppearance.Tile, LumenRadioAppearance.Icon, LumenRadioAppearance.Horizontal)
        val values = mutableStateMapOf<LumenRadioAppearance, String>()
        rule.setContent {
            LumenTheme {
                Column(Modifier.width(320.dp).verticalScroll(rememberScrollState())) {
                    for (appearance in appearances) {
                        val suffix = appearance.name
                        LumenRadioGroup(
                            label = "Frequency $suffix",
                            options = listOf(
                                LumenSelectionOption("day", "Daily $suffix", "Every morning"),
                                LumenSelectionOption("week", "Weekly $suffix"),
                                LumenSelectionOption("year", "Yearly $suffix", enabled = false)
                            ),
                            value = values[appearance] ?: "day",
                            onValueChange = { values[appearance] = it },
                            icons = mapOf("day" to LumenChromeIcons.Calendar),
                            appearance = appearance
                        )
                    }
                }
            }
        }
        for (appearance in appearances) {
            val suffix = appearance.name
            rule.onNodeWithText("Daily $suffix").performScrollTo().assertIsSelected()
            rule.onNodeWithText("Weekly $suffix").performScrollTo().assertIsNotSelected().assertHeightIsAtLeast(44.dp).performClick()
            rule.runOnIdle { assertEquals("$appearance selects", "week", values[appearance]) }
            rule.onNodeWithText("Yearly $suffix").performScrollTo().assertIsNotEnabled()
        }
    }

    @Test fun iconOnlyAndBadgedTabsKeepSpokenNames() {
        val value = mutableStateOf("inbox")
        val style = mutableStateOf(
            LumenTabsStyle(icons = mapOf("inbox" to LumenChromeIcons.Calendar), iconOnly = true, badges = mapOf("later" to "3"))
        )
        rule.setContent {
            LumenTheme {
                LumenTabs(
                    label = "Mail",
                    options = listOf(LumenSelectionOption("inbox", "Inbox"), LumenSelectionOption("later", "Later")),
                    value = value.value,
                    onValueChange = { value.value = it },
                    style = style.value
                ) { LumenText("Showing $it") }
            }
        }
        // The panel is also named after the selected tab, so match the tab by its click action.
        rule.onNode(hasContentDescription("Inbox") and hasClickAction())
            .assertIsSelected()
            .assertWidthIsAtLeast(48.dp)
            .assertHeightIsAtLeast(48.dp)
        rule.onNode(hasContentDescription("Later, 3") and hasClickAction()).assertIsNotSelected().performClick()
        rule.runOnIdle { assertEquals("later", value.value) }
        rule.runOnIdle { style.value = LumenTabsStyle(fullWidth = false) }
        rule.onNodeWithText("Later", useUnmergedTree = true).assertWidthIsAtLeast(16.dp)
        rule.runOnIdle { style.value = LumenTabsStyle(fullWidth = true) }
        rule.onNodeWithText("Inbox").assertHeightIsAtLeast(48.dp).performClick()
        rule.runOnIdle { assertEquals("inbox", value.value) }
    }
}
