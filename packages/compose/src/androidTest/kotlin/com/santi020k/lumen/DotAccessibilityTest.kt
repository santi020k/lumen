package com.santi020k.lumen

import androidx.activity.ComponentActivity
import androidx.compose.foundation.ScrollState
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusDirection
import androidx.compose.ui.focus.FocusManager
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.painter.ColorPainter
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.assertCountEquals
import androidx.compose.ui.test.assertHeightIsEqualTo
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertIsFocused
import androidx.compose.ui.test.assertWidthIsEqualTo
import androidx.compose.ui.test.click
import androidx.compose.ui.test.hasClickAction
import androidx.compose.ui.test.isFocused
import androidx.compose.ui.test.junit4.accessibility.enableAccessibilityChecks
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.test.swipeUp
import androidx.compose.ui.test.tryPerformAccessibilityChecks
import androidx.compose.ui.unit.dp
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

class DotAccessibilityTest {
    @get:Rule val rule = createAndroidComposeRule<ComponentActivity>()

    private val polite = SemanticsMatcher.expectValue(SemanticsProperties.LiveRegion, LiveRegionMode.Polite)

    @Test fun surfaceKeepsItsSizeAndHidesContentUntilItIsReady() {
        val status = mutableStateOf(LumenDotSurfaceStatus.Pending)
        var clicks = 0
        lateinit var focus: FocusManager
        rule.enableAccessibilityChecks()
        rule.setContent { LumenTheme {
            focus = LocalFocusManager.current
            LumenDotSurface(
                Modifier.testTag("surface"),
                status = status.value,
                label = if (status.value == LumenDotSurfaceStatus.Ready) "Card added" else "Adding your card"
            ) {
                Box(Modifier.size(240.dp, 120.dp)) {
                    LumenButton(onClick = { clicks += 1 }, modifier = Modifier.fillMaxWidth().height(120.dp)) { LumenText("Open card") }
                }
            }
        } }

        fun assertHidden(expectedClicks: Int) {
            // Android accessibility skips everything under clearAndSetSemantics, as the merged tree does:
            // nothing in the content can be read or activated there.
            rule.onAllNodesWithText("Open card").assertCountEquals(0)
            rule.onAllNodes(hasClickAction()).assertCountEquals(0)
            // The unmerged tree still lists those nodes for tests. They must also be off the screen, which
            // Android accessibility checks separately. Leaving `Ready` reads the colors of the content
            // first, on the graphics thread, which idling doesn't wait for.
            rule.waitUntil(5_000) {
                rule.onAllNodesWithText("Open card", useUnmergedTree = true).fetchSemanticsNodes()
                    .none { it.layoutInfo.isPlaced }
            }
            // Keyboard and switch focus: clickable nodes take no focus in touch mode.
            InstrumentationRegistry.getInstrumentation().setInTouchMode(false)
            rule.runOnIdle { focus.moveFocus(FocusDirection.Next) }
            rule.onAllNodes(isFocused(), useUnmergedTree = true).assertCountEquals(0)
            rule.onNodeWithTag("surface").assertWidthIsEqualTo(240.dp).assertHeightIsEqualTo(120.dp)
                .performTouchInput { click(center) }
            rule.runOnIdle { assertEquals(expectedClicks, clicks) }
        }

        rule.onNodeWithContentDescription("Adding your card").assert(polite)
        assertHidden(expectedClicks = 0)
        rule.runOnIdle { status.value = LumenDotSurfaceStatus.Error }
        rule.waitForIdle()
        assertHidden(expectedClicks = 0)

        rule.runOnIdle { status.value = LumenDotSurfaceStatus.Ready }
        // The colors of the content come back from the graphics thread, which idling doesn't wait for.
        rule.waitUntil(5_000) { rule.onAllNodesWithText("Open card").fetchSemanticsNodes().isNotEmpty() }
        rule.onNodeWithContentDescription("Card added").assert(polite)
        rule.onNodeWithText("Open card").assertIsDisplayed().performClick()
        rule.runOnIdle { assertEquals(1, clicks) }
        rule.onRoot().tryPerformAccessibilityChecks()
        // Ready content takes keyboard focus, which shows the focus check above can fail.
        InstrumentationRegistry.getInstrumentation().setInTouchMode(false)
        rule.runOnIdle { assertTrue(focus.moveFocus(FocusDirection.Next)) }
        rule.onNodeWithText("Open card").assertIsFocused()

        // Going back to pending takes the focus away from the content as well.
        rule.runOnIdle { status.value = LumenDotSurfaceStatus.Pending }
        rule.waitForIdle()
        rule.onAllNodes(isFocused(), useUnmergedTree = true).assertCountEquals(0)
        assertHidden(expectedClicks = 1)
    }

    @Test fun fieldLeavesTapsAndScrollingToItsContentAndParent() {
        val scroll = ScrollState(0)
        var clicks = 0
        rule.setContent { LumenTheme {
            Column(Modifier.fillMaxWidth().verticalScroll(scroll)) {
                LumenDotField(Modifier.fillMaxWidth().height(400.dp).testTag("field")) {
                    LumenButton(onClick = { clicks += 1 }) { LumenText("Plan a trip") }
                }
                Spacer(Modifier.height(2_000.dp))
            }
        } }

        rule.onNodeWithText("Plan a trip").performClick()
        rule.runOnIdle { assertEquals(1, clicks) }
        rule.onNodeWithTag("field").performTouchInput { swipeUp() }
        rule.runOnIdle { assertTrue(scroll.value > 0) }
    }

    @Test fun fieldBackgroundPassesTapsToContentBesideIt() {
        var clicks = 0
        rule.setContent { LumenTheme {
            Box(Modifier.size(300.dp).testTag("area")) {
                LumenButton(onClick = { clicks += 1 }, modifier = Modifier.size(300.dp)) { LumenText("Behind") }
                LumenDotField(Modifier.matchParentSize())
            }
        } }
        rule.onNodeWithTag("area").performTouchInput { click(Offset(20f, 20f)) }
        rule.runOnIdle { assertEquals(1, clicks) }
    }

    @Test fun statusIsDecorationUnlessItHasALabel() {
        val status = mutableStateOf(LumenDotStatusState.Pending)
        rule.setContent { LumenTheme {
            Column {
                LumenDotStatus(status = status.value, label = "Upload ${status.value.name}")
                LumenDotStatus(Modifier.testTag("decoration"), status = status.value, size = LumenDotStatusSize.Sm)
            }
        } }
        rule.onNodeWithContentDescription("Upload Pending").assert(polite)
            .assertWidthIsEqualTo(48.dp).assertHeightIsEqualTo(48.dp)
        rule.onNodeWithTag("decoration").assert(SemanticsMatcher.keyNotDefined(SemanticsProperties.ContentDescription))
        rule.runOnIdle { status.value = LumenDotStatusState.Success }
        rule.onNodeWithContentDescription("Upload Success").assert(polite)
    }

    @Test fun shapeReadsAsTextAndItsDrawingNeedsALabel() {
        val text = mutableStateOf("320")
        rule.setContent { LumenTheme {
            Column {
                LumenDotShape(text.value)
                LumenDotShape(ColorPainter(Color.Black), label = "Solid square", height = 80.dp)
                LumenDotShape(ColorPainter(Color.Black), label = null, modifier = Modifier.testTag("decoration"))
            }
        } }
        rule.onNodeWithText("320").assertIsDisplayed()
        rule.onNodeWithContentDescription("Solid square")
            .assert(SemanticsMatcher.expectValue(SemanticsProperties.Role, Role.Image))
            .assertHeightIsEqualTo(80.dp)
        rule.onNodeWithTag("decoration").assert(SemanticsMatcher.keyNotDefined(SemanticsProperties.ContentDescription))
        rule.runOnIdle { text.value = "1,204" }
        rule.onNodeWithText("1,204").assertIsDisplayed()
        rule.onAllNodesWithText("320").assertCountEquals(0)
    }
}
