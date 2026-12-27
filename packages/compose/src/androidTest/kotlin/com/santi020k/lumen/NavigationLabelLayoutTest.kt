// cspell:words Ellipsized
package com.santi020k.lumen

import androidx.activity.ComponentActivity
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.test.assertIsSelected
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performSemanticsAction
import androidx.compose.ui.text.TextLayoutResult
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

class NavigationLabelLayoutTest {
    @get:Rule
    val rule = createAndroidComposeRule<ComponentActivity>()

    @Test
    fun enlargedNavigationLabelsShowAnEllipsisAndKeepTheirFullAccessibleName() {
        val width = mutableStateOf(400.dp)
        val fontScale = mutableStateOf(1f)
        val selected = mutableStateOf("home")
        rule.setContent {
            LumenTheme {
                val density = LocalDensity.current
                CompositionLocalProvider(LocalDensity provides Density(density.density, fontScale.value)) {
                    Box(Modifier.width(width.value)) {
                        LumenNavigationBar(
                            items = listOf(
                                lumenNavigationItem("home", "Home", LumenChromeIcons.Globe),
                                lumenNavigationItem("examples", "Examples", LumenChromeIcons.File),
                                lumenNavigationItem("components", "Components", LumenChromeIcons.Copy),
                                lumenNavigationItem("settings", "Settings", LumenChromeIcons.Sun)
                            ),
                            selectedValue = selected.value,
                            onValueChange = { selected.value = it }
                        )
                    }
                }
            }
        }
        val normalLayouts = mutableListOf<TextLayoutResult>()
        rule.onNodeWithText("Components", useUnmergedTree = true)
            .performSemanticsAction(SemanticsActions.GetTextLayoutResult) { assertTrue(it(normalLayouts)) }
        assertFalse(normalLayouts.single().isLineEllipsized(0))

        rule.runOnIdle { width.value = 320.dp; fontScale.value = 1.6f }
        val enlargedLayouts = mutableListOf<TextLayoutResult>()
        rule.onNodeWithText("Components", useUnmergedTree = true)
            .performSemanticsAction(SemanticsActions.GetTextLayoutResult) { assertTrue(it(enlargedLayouts)) }
        assertTrue(enlargedLayouts.single().isLineEllipsized(0))
        assertEquals("Components", enlargedLayouts.single().layoutInput.text.text)
        rule.onNodeWithText("Components").performClick().assertIsSelected()
        rule.runOnIdle { assertEquals("components", selected.value) }
    }
}
