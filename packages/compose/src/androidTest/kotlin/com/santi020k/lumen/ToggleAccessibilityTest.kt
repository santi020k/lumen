package com.santi020k.lumen

import androidx.activity.ComponentActivity
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.assertContentDescriptionEquals
import androidx.compose.ui.test.assertIsOff
import androidx.compose.ui.test.assertIsOn
import androidx.compose.ui.test.assertTextEquals
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import org.junit.Rule
import org.junit.Test

class ToggleAccessibilityTest {
    @get:Rule val rule = createAndroidComposeRule<ComponentActivity>()

    @Test fun stateLabelsDescribeAndFollowTheCurrentState() {
        rule.setContent {
            var checked by remember { mutableStateOf(false) }
            LumenTheme {
                LumenToggle("Notifications", checked, { checked = it }, onLabel = "Notifications on", offLabel = "Notifications off")
            }
        }
        rule.onNodeWithText("Notifications")
            .assertIsOff()
            .assert(SemanticsMatcher.expectValue(SemanticsProperties.Role, Role.Switch))
            .assert(SemanticsMatcher.expectValue(SemanticsProperties.StateDescription, "Notifications off"))
            .performClick()
            .assertIsOn()
            .assert(SemanticsMatcher.expectValue(SemanticsProperties.StateDescription, "Notifications on"))
    }

    @Test fun aVisibleLabelNamesTheRowOnce() {
        rule.setContent {
            LumenTheme { LumenToggle("Notifications", true, {}, description = "Alerts for new messages") }
        }
        rule.onNodeWithText("Notifications")
            .assert(SemanticsMatcher.expectValue(SemanticsProperties.Role, Role.Switch))
            .assertTextEquals("Notifications", "Alerts for new messages")
            .assert(SemanticsMatcher.keyNotDefined(SemanticsProperties.ContentDescription))
    }

    @Test fun stateLabelsAlsoDescribeAHiddenLabelToggle() {
        rule.setContent {
            LumenTheme {
                LumenToggle("Notifications", true, {}, showLabel = false, onLabel = "On", offLabel = "Off")
            }
        }
        rule.onNodeWithContentDescription("Notifications")
            .assertContentDescriptionEquals("Notifications")
            .assert(SemanticsMatcher.expectValue(SemanticsProperties.Role, Role.Switch))
            .assert(SemanticsMatcher.expectValue(SemanticsProperties.StateDescription, "On"))
    }

    @Test fun withoutStateLabelsThePlatformKeepsItsOwnStateWording() {
        rule.setContent { LumenTheme { LumenToggle("Notifications", true, {}) } }
        rule.onNodeWithText("Notifications")
            .assertIsOn()
            .assert(SemanticsMatcher.keyNotDefined(SemanticsProperties.StateDescription))
    }
}
