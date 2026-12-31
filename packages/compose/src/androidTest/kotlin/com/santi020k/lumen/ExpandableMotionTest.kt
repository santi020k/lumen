package com.santi020k.lumen

import androidx.activity.ComponentActivity
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.height
import androidx.compose.material3.Text
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.test.getUnclippedBoundsInRoot
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.unit.dp
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Assume.assumeFalse
import org.junit.Rule
import org.junit.Test

class ExpandableMotionTest {
    @get:Rule
    val composeRule = createAndroidComposeRule<ComponentActivity>()

    private fun assumeMotion() {
        val resolver = InstrumentationRegistry.getInstrumentation().targetContext.contentResolver
        assumeFalse("Animations are off on this device", lumenReadReducedMotion(resolver))
    }

    @Test
    fun disclosureHeightMovesOnTheWayInAndOut() {
        assumeMotion()
        val expanded = mutableStateOf(false)
        composeRule.mainClock.autoAdvance = false
        composeRule.setContent {
            LumenTheme {
                LumenDisclosure("Details", expanded.value, { expanded.value = it }, Modifier.testTag("panel")) {
                    Spacer(Modifier.height(120.dp))
                }
            }
        }
        fun height(): Float {
            val bounds = composeRule.onNodeWithTag("panel").getUnclippedBoundsInRoot()
            return (bounds.bottom - bounds.top).value
        }
        val closed = height()
        composeRule.runOnIdle { expanded.value = true }
        composeRule.mainClock.advanceTimeBy(64)
        val opening = height()
        composeRule.mainClock.advanceTimeBy(1_000)
        val open = height()
        assertTrue(closed < opening && opening < open)
        composeRule.runOnIdle { expanded.value = false }
        composeRule.mainClock.advanceTimeBy(64)
        val closing = height()
        assertTrue(closed < closing && closing < open)
        composeRule.mainClock.advanceTimeBy(1_000)
        assertEquals(closed, height(), 0.5f)
    }

    @Test
    fun closingDisclosureBodyStaysComposedButLeavesTheAccessibilityTree() {
        assumeMotion()
        val expanded = mutableStateOf(true)
        var composed = false
        composeRule.mainClock.autoAdvance = false
        composeRule.setContent {
            LumenTheme {
                LumenDisclosure("Details", expanded.value, { expanded.value = it }) {
                    DisposableEffect(Unit) {
                        composed = true
                        onDispose { composed = false }
                    }
                    Text("Disclosure body", Modifier.testTag("body"))
                }
            }
        }
        composeRule.mainClock.advanceTimeBy(1_000)
        composeRule.waitForIdle()
        composeRule.onNodeWithTag("body").assertExists()

        composeRule.runOnIdle { expanded.value = false }
        composeRule.mainClock.advanceTimeByFrame()
        composeRule.mainClock.advanceTimeByFrame()
        // Mid-exit: still drawn while it shrinks, but no longer reachable by a screen reader.
        composeRule.runOnIdle { assertTrue(composed) }
        composeRule.onNodeWithTag("body").assertDoesNotExist()

        composeRule.mainClock.advanceTimeBy(1_000)
        composeRule.waitForIdle()
        composeRule.runOnIdle {
            assertFalse(composed)
            // The animation never writes back to the controlled state.
            assertFalse(expanded.value)
        }
    }

    @Test
    fun reopeningDuringTheExitRestoresTheBody() {
        assumeMotion()
        val expanded = mutableStateOf(true)
        composeRule.mainClock.autoAdvance = false
        composeRule.setContent {
            LumenTheme {
                LumenAccordion(listOf(LumenAccordionItem("a", "Account")), if (expanded.value) setOf("a") else emptySet(), {
                    expanded.value = "a" in it
                }) { Text("Accordion body") }
            }
        }
        composeRule.mainClock.advanceTimeBy(1_000)
        composeRule.waitForIdle()
        composeRule.runOnIdle { expanded.value = false }
        composeRule.mainClock.advanceTimeBy(32)
        composeRule.runOnIdle { expanded.value = true }
        composeRule.mainClock.advanceTimeBy(1_000)
        composeRule.waitForIdle()
        composeRule.onNodeWithText("Accordion body").assertExists()
    }

    @Test
    fun flushAccordionKeepsItsTitleStillWhenTheItemOpens() {
        val expanded = mutableStateOf(emptySet<String>())
        composeRule.setContent {
            LumenTheme {
                LumenAccordion(
                    listOf(LumenAccordionItem("a", "Account")),
                    expanded.value,
                    { expanded.value = it },
                    variant = LumenAccordionVariant.Flush,
                    icon = LumenAccordionIcon.Plus
                ) { Text("Account body") }
            }
        }
        val before = composeRule.onNodeWithText("Account", useUnmergedTree = true).getUnclippedBoundsInRoot()
        composeRule.runOnIdle { expanded.value = setOf("a") }
        composeRule.waitForIdle()
        val after = composeRule.onNodeWithText("Account", useUnmergedTree = true).getUnclippedBoundsInRoot()
        assertEquals(before.left.value, after.left.value, 0.5f)
        assertEquals(before.top.value, after.top.value, 0.5f)
    }

    @Test
    fun collapsedFilterBarControlsLeaveNoGap() {
        val expanded = mutableStateOf(true)
        composeRule.setContent {
            LumenTheme {
                LumenFilterBar(
                    filters = emptyList(),
                    modifier = Modifier.testTag("bar"),
                    expanded = expanded.value,
                    onExpandedChange = { expanded.value = it }
                ) {}
            }
        }
        val open = composeRule.onNodeWithTag("bar").getUnclippedBoundsInRoot()
        composeRule.runOnIdle { expanded.value = false }
        composeRule.waitForIdle()
        val closed = composeRule.onNodeWithTag("bar").getUnclippedBoundsInRoot()
        // With no controls the open body is already empty, so closing it changes nothing.
        assertEquals((open.bottom - open.top).value, (closed.bottom - closed.top).value, 0.5f)
    }
}
