package com.santi020k.lumen

import androidx.activity.ComponentActivity
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.assertHasNoClickAction
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.getUnclippedBoundsInRoot
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performSemanticsAction
import androidx.compose.ui.text.TextLayoutResult
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

class BreadcrumbInteractionTest {
    @get:Rule val rule = createAndroidComposeRule<ComponentActivity>()
    @Test fun ancestorsEmitStableIdsWhileCurrentAndDisabledLocationsCannotNavigate() {
        var lastId = "none"
        val enabled = mutableStateOf(true)
        rule.setContent { LumenTheme {
            LumenBreadcrumb("Location", listOf(LumenBreadcrumbItem("home", "Home"),
                LumenBreadcrumbItem("locked", "Locked", enabled = false), LumenBreadcrumbItem("current", "Current location")),
                { lastId = it }, enabled = enabled.value, currentLabel = "Página actual")
        } }
        rule.onNodeWithText("Home").performClick()
        rule.runOnIdle { assertEquals("home", lastId) }
        rule.onNodeWithText("Locked").assertIsNotEnabled()
        rule.onNodeWithText("Current location").assertHasNoClickAction()
            .assert(SemanticsMatcher.expectValue(SemanticsProperties.StateDescription, "Página actual"))
        rule.runOnIdle { enabled.value = false }
        rule.onNodeWithText("Home").assertIsNotEnabled()
    }
    @Test fun longPathsCollapseMiddleCrumbsIntoANavigableOverflowMenu() {
        val invalid = mutableStateOf(false)
        var lastId = "none"
        val items = (0..12).map { LumenBreadcrumbItem("location-$it", "Long location $it") }
        rule.setContent { LumenTheme {
            Box(Modifier.unclampedTestWidth(360.dp)) {
                LumenBreadcrumb("Long trail", if (invalid.value) listOf(items[0], items[0]) else items, { lastId = it },
                    overflowLabel = "More locations")
            }
        } }
        rule.onNodeWithText("Long location 0").assertExists()
        rule.onNodeWithText("Long location 5").assertDoesNotExist()
        rule.onNodeWithText("Long location 12").assertHasNoClickAction()
        rule.onNodeWithContentDescription("More locations").performClick()
        rule.onNodeWithText("Long location 5").performClick()
        rule.runOnIdle { assertEquals("location-5", lastId) }
        rule.runOnIdle { invalid.value = true }
        rule.onNodeWithText("Long location 0").assertDoesNotExist()
        rule.onNodeWithContentDescription("More locations").assertDoesNotExist()
    }

    @Test fun theCurrentCrumbKeepsWholeWordsWhenTheTrailCollapses() {
        rule.setContent { LumenTheme {
            Box(Modifier.width(320.dp)) {
                LumenBreadcrumb("Location", listOf(LumenBreadcrumbItem("home", "Home"), LumenBreadcrumbItem("library", "Library"),
                    LumenBreadcrumbItem("platforms", "Platforms and shared components"), LumenBreadcrumbItem("current", "Current location")), {})
            }
        } }
        val layouts = mutableListOf<TextLayoutResult>()
        rule.onNodeWithText("Current location").performSemanticsAction(SemanticsActions.GetTextLayoutResult) { assertTrue(it(layouts)) }
        // A clipped single line is laid out at unbounded width, so hasVisualOverflow is always set.
        // The label must keep its ellipsis off and end inside the trail instead.
        assertFalse(layouts.single().isLineEllipsized(0))
        val trail = rule.onNodeWithContentDescription("Location").getUnclippedBoundsInRoot()
        val current = rule.onNodeWithText("Current location").getUnclippedBoundsInRoot()
        assertTrue(current.right <= trail.right)
        rule.onNodeWithContentDescription("Show hidden locations").assertExists()
    }
}
