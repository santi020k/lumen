package com.santi020k.lumen

import androidx.activity.ComponentActivity
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.Text
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.toPixelMap
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.assertHasClickAction
import androidx.compose.ui.test.assertHeightIsEqualTo
import androidx.compose.ui.test.assertIsEnabled
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.click
import androidx.compose.ui.test.junit4.accessibility.enableAccessibilityChecks
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.test.tryPerformAccessibilityChecks
import androidx.compose.ui.unit.dp
import kotlin.math.abs
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

class BrandGradientButtonTest {
    @get:Rule
    val composeRule = createAndroidComposeRule<ComponentActivity>()

    @Test
    fun auraPrimaryActionKeepsItsTouchSlotAndTakesTapsAcrossIt() {
        var clicks = 0
        composeRule.setContent {
            LumenThemeScope(LumenNamedThemes.Aura, darkTheme = false) {
                Column {
                    Box(Modifier.testTag("slot")) {
                        LumenButton(onClick = { clicks += 1 }) { Text("Generate") }
                    }
                    LumenButton(onClick = {}, enabled = false) { Text("Unavailable") }
                    LumenButton(onClick = {}, loading = true) { Text("Generating") }
                }
            }
        }

        // The 44 dp action sits in a 48 dp slot, as Material's minimum interactive size reserves it.
        composeRule.onNodeWithTag("slot").assertHeightIsEqualTo(48.dp)
        composeRule.onNodeWithText("Generate").assertHasClickAction().assertIsEnabled().performClick()
        // A tap in the slot above the visible button still reaches it.
        composeRule.onNodeWithTag("slot").performTouchInput { click(Offset(centerX, 1f)) }
        composeRule.runOnIdle { assertEquals(2, clicks) }
        composeRule.onNodeWithText("Unavailable").assertIsNotEnabled()
        composeRule.onNodeWithText("Generating").assertIsNotEnabled()
    }

    @OptIn(ExperimentalTestApi::class)
    @Test
    fun auraGradientSurfacesPassAutomatedAccessibilityChecksInBothSchemes() {
        val dark = mutableStateOf(false)
        composeRule.setContent {
            LumenThemeScope(LumenNamedThemes.Aura, darkTheme = dark.value) {
                Column {
                    LumenButton(onClick = {}) { Text("Generate") }
                    LumenIconButton(
                        name = LumenChromeIcons.Check,
                        contentDescription = "Confirm",
                        onClick = {},
                        intent = LumenButtonIntent.Primary
                    )
                    LumenBadge("New", variant = LumenBadgeVariant.Solid)
                    LumenProgress(value = 40f, label = "Upload")
                }
            }
        }

        composeRule.enableAccessibilityChecks()
        for (isDark in listOf(false, true)) {
            composeRule.runOnIdle { dark.value = isDark }
            composeRule.waitForIdle()
            composeRule.onNodeWithContentDescription("Confirm").assertHasClickAction()
            composeRule.onRoot().tryPerformAccessibilityChecks()
        }
    }

    @Test
    fun aLoadingAuraActionKeepsItsGradientUntilTheSystemAsksForMoreContrast() {
        val increasedContrast = mutableStateOf(false)
        composeRule.setContent {
            LumenThemeScope(LumenNamedThemes.Aura, darkTheme = false) {
                CompositionLocalProvider(LocalLumenIncreasedContrast provides increasedContrast.value) {
                    LumenButton(onClick = {}, loading = true, modifier = Modifier.testTag("loading")) {
                        Text("Generating")
                    }
                }
            }
        }

        assertTrue("A loading primary action keeps the Aura gradient", fillVaries("loading"))
        composeRule.runOnIdle { increasedContrast.value = true }
        composeRule.waitForIdle()
        assertFalse("Increased contrast draws the solid brand fill", fillVaries("loading"))
    }

    @Test
    fun gradientScopesFollowTheSystemContrastSettingsAndReleaseTheirListeners() {
        val theme = mutableStateOf(LumenNamedThemes.Aura)
        var increasedContrast: Boolean? = null
        composeRule.setContent {
            LumenThemeScope(theme.value, darkTheme = false) {
                increasedContrast = LocalLumenIncreasedContrast.current
                LumenButton(onClick = {}) { Text("Generate") }
            }
        }

        val expected = lumenReadIncreasedContrast(composeRule.activity)
        composeRule.runOnIdle { assertEquals(expected, increasedContrast) }
        // A theme without a gradient releases the listeners and keeps every fill.
        composeRule.runOnIdle { theme.value = LumenNamedThemes.Paper }
        composeRule.runOnIdle { assertEquals(false, increasedContrast) }
        composeRule.runOnIdle { theme.value = LumenNamedThemes.Aura }
        composeRule.runOnIdle { assertEquals(expected, increasedContrast) }
    }

    /** Whether the fill's color changes from the start to the end of the action's middle row. */
    private fun fillVaries(tag: String): Boolean {
        val pixels = composeRule.onNodeWithTag(tag).captureToImage().toPixelMap()
        // Sample between the 1 dp border and the label padding on both sides.
        val inset = with(composeRule.density) { 6.dp.roundToPx() }
        val row = pixels.height / 2
        val start = pixels[inset, row]
        val end = pixels[pixels.width - 1 - inset, row]
        return abs(start.red - end.red) + abs(start.green - end.green) + abs(start.blue - end.blue) > 0.1f
    }
}
