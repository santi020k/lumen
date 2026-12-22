package com.santi020k.lumen

import androidx.activity.ComponentActivity
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.height
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertIsSelected
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performTextReplacement
import androidx.compose.ui.unit.dp
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

class AdaptiveNavigationLayoutTest {
    @get:Rule
    val rule = createAndroidComposeRule<ComponentActivity>()

    @Test
    fun shortRailsScrollToEveryDestinationAndChangingLayoutKeepsContentState() {
        val layout = mutableStateOf(LumenNavigationLayout.Rail)
        rule.setContent {
            LumenTheme {
                var selected by rememberSaveable { mutableStateOf(0) }
                Box(Modifier.height(240.dp)) {
                    LumenAdaptiveNavigationScaffold(
                        items = (0..7).map { lumenNavigationItem(it, "Destination $it", LumenChromeIcons.Globe) },
                        selectedValue = selected,
                        onValueChange = { selected = it },
                        layout = layout.value
                    ) {
                        var draft by rememberSaveable { mutableStateOf("Draft") }
                        LumenTextField(draft, { draft = it }, label = "Name")
                    }
                }
            }
        }
        val rail = rule.onNodeWithContentDescription("Primary navigation").fetchSemanticsNode().boundsInRoot
        assertTrue(rail.width < rail.height)
        rule.onNodeWithText("Destination 7").performScrollTo().assertIsDisplayed().performClick().assertIsSelected()
        rule.onNodeWithText("Draft").performTextReplacement("Retained draft")
        rule.runOnIdle { layout.value = LumenNavigationLayout.Bar }
        rule.onNodeWithText("Retained draft").assertIsDisplayed()
        rule.onNodeWithText("Destination 7").assertIsSelected()
        val bar = rule.onNodeWithContentDescription("Primary navigation").fetchSemanticsNode().boundsInRoot
        assertTrue(bar.width > bar.height)
        rule.runOnIdle { layout.value = LumenNavigationLayout.Rail }
        rule.onNodeWithText("Destination 7").performScrollTo().assertIsSelected()
        rule.onNodeWithText("Retained draft").assertIsDisplayed()
    }
}
