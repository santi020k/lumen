package com.santi020k.lumen.playground.compose

import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertIsSelected
import androidx.compose.ui.test.hasAnyAncestor
import androidx.compose.ui.test.hasSetTextAction
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.isPopup
import androidx.compose.ui.test.isSelectable
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performTextInput
import com.santi020k.lumen.LumenNamedThemes
import com.santi020k.lumen.LumenThemePreset
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

class PlaygroundAppearanceTest {
    @get:Rule
    val composeRule = createAndroidComposeRule<MainActivity>()

    @Test
    fun sharedPresetsRetainBothSchemesAndAppearance() {
        assertEquals(LumenThemePreset.Default, PlaygroundThemePreset.Lumen.shared)
        assertEquals(LumenThemePreset.Glass, PlaygroundThemePreset.Glass.shared)
        assertEquals(PlaygroundThemePreset.Santi020k, PlaygroundThemePreset.fromId("santi020k"))
        assertEquals(PlaygroundThemePreset.Classic, PlaygroundThemePreset.fromId("classic"))
        assertEquals(PlaygroundThemePreset.Lumen, PlaygroundThemePreset.fromId("retired"))
        assertEquals(PlaygroundThemePreset.Studio, PlaygroundThemePreset.fromId("studio"))
        assertEquals(PlaygroundThemePreset.Aura, PlaygroundThemePreset.fromId("aura"))
        assertEquals(PlaygroundThemePreset.Lumen, PlaygroundThemePreset.fromId("field"))
        assertEquals(LumenNamedThemes.Paper, PlaygroundThemePreset.Paper.named)
        assertEquals(LumenNamedThemes.Santi020k, PlaygroundThemePreset.Santi020k.named)
    }

    @Test
    fun settingsSwitchEveryThemeWithoutLeavingTheDestination() {
        composeRule.onNodeWithText("Settings", substring = false).performClick()
        composeRule.onNode(hasText("Dark", substring = false) and isSelectable()).performScrollTo().performClick()
        for (preset in PlaygroundThemePreset.entries) {
            composeRule.onNodeWithContentDescription(preset.accessibilityLabel).performScrollTo().performClick()
            composeRule.onNodeWithContentDescription(preset.accessibilityLabel).assertIsSelected()
            composeRule.onNodeWithText("${preset.label} · Dark", substring = false).performScrollTo().assertIsDisplayed()
        }
    }

    @Test
    fun homeSwatchesApplyTheThemeAcrossDestinations() {
        val classic = PlaygroundThemePreset.Classic
        composeRule.onNodeWithContentDescription(classic.accessibilityLabel).performScrollTo().performClick()
        composeRule.onNodeWithText("${classic.label} · ${classic.description}").assertIsDisplayed()
        composeRule.onNodeWithText("Settings", substring = false).performClick()
        composeRule.onNodeWithContentDescription(classic.accessibilityLabel).performScrollTo().assertIsSelected()
    }

    @Test
    fun previewPreservesItsDraftAcrossThemeSelection() {
        composeRule.onNodeWithText("Settings", substring = false).performClick()
        composeRule.onNodeWithText("Open Harbor note").performScrollTo().performClick()
        composeRule.onNode(hasSetTextAction() and hasText("Draft")).performTextInput("Keep this note")
        composeRule.onNodeWithContentDescription("App appearance").performClick()
        composeRule.onNode(hasText("Dark", substring = false) and hasAnyAncestor(isPopup())).performClick()
        composeRule.onNodeWithText("Harbor Dark").assertIsDisplayed()
        composeRule.onNodeWithText("Keep this note").assertIsDisplayed()
        composeRule.onNodeWithText("Done").performClick()
        composeRule.onNodeWithContentDescription(PlaygroundThemePreset.Paper.accessibilityLabel)
            .performScrollTo()
            .performClick()
        composeRule.onNodeWithText("Open Harbor note").performScrollTo().performClick()
        composeRule.onNodeWithText("Keep this note").assertIsDisplayed()
    }
}
