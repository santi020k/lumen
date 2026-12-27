package com.santi020k.lumen

import androidx.activity.ComponentActivity
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.text.BasicText
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.MaterialTheme
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toPixelMap
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.unit.dp
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.assertCountEquals
import androidx.compose.ui.test.assertHasClickAction
import androidx.compose.ui.test.assertHeightIsEqualTo
import androidx.compose.ui.test.assertIsEnabled
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.assertTextEquals
import androidx.compose.ui.test.assertWidthIsEqualTo
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.junit4.accessibility.enableAccessibilityChecks
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onAllNodesWithContentDescription
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.tryPerformAccessibilityChecks
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import kotlin.math.abs
import org.junit.Rule
import org.junit.Test

class WearAccessibilityTest {
    @get:Rule
    val composeRule = createAndroidComposeRule<ComponentActivity>()

    @Test
    fun wearThemeProvidesTheRequestedSemanticPalette() {
        var observedValues: LumenThemeValues? = null

        composeRule.setContent {
            LumenWearTheme(darkTheme = false) {
                observedValues = LocalLumenTheme.current
            }
        }

        composeRule.runOnIdle {
            assertEquals(LumenColors.Light, observedValues?.colors)
            assertEquals(false, observedValues?.isDark)
        }
    }

    @Test
    fun actionButtonExposesItsLabelRoleActionAndEnabledState() {
        composeRule.setContent {
            LumenWearTheme {
                LumenWearActionButton(
                    accessibilityLabel = "Start timer",
                    onClick = {}
                ) {
                    BasicText("Start")
                }
            }
        }

        composeRule.onNodeWithContentDescription("Start timer")
            .assertHasClickAction()
            .assertIsEnabled()
            .assert(SemanticsMatcher.expectValue(SemanticsProperties.Role, Role.Button))
    }

    @Test
    fun disabledActionButtonRemainsDiscoverableButUnavailable() {
        var callbackCount = 0

        composeRule.setContent {
            LumenWearTheme {
                LumenWearActionButton(
                    accessibilityLabel = "Start timer",
                    enabled = false,
                    onClick = { callbackCount += 1 }
                ) {
                    BasicText("Start")
                }
            }
        }

        composeRule.onNodeWithContentDescription("Start timer")
            .assertHasClickAction()
            .assertIsNotEnabled()
            .performClick()

        composeRule.runOnIdle {
            assertEquals(0, callbackCount)
        }
    }

    @Test
    fun progressRingKeepsAVisibleDiameterWithoutCenterContent() {
        composeRule.setContent { LumenWearTheme { LumenWearProgressRing(value = 0.5f) {} } }
        composeRule.onNode(SemanticsMatcher.keyIsDefined(SemanticsProperties.ProgressBarRangeInfo))
            .assertWidthIsEqualTo(48.dp)
            .assertHeightIsEqualTo(48.dp)
    }

    @Test
    fun progressRingExposesItsClampedValueAndRange() {
        composeRule.setContent {
            LumenWearTheme {
                LumenWearProgressRing(value = 12f, maximum = 10f) {
                    BasicText("Timer progress")
                }
            }
        }

        composeRule.onNode(
            SemanticsMatcher.expectValue(
                SemanticsProperties.ProgressBarRangeInfo,
                ProgressBarRangeInfo(current = 10f, range = 0f..10f, steps = 0)
            )
        ).assertExists()
    }

    @Test
    fun loadingActionHasOneBusyOwnerAndCannotRepeatTheAction() {
        var callbackCount = 0
        composeRule.setContent {
            LumenWearTheme {
                LumenWearActionButton(
                    accessibilityLabel = "Save session",
                    loading = true,
                    loadingLabel = "Saving session",
                    onClick = { callbackCount += 1 }
                ) {
                    BasicText("Save")
                }
            }
        }

        composeRule.onNodeWithContentDescription("Save session")
            .assertIsNotEnabled()
            .assert(SemanticsMatcher.expectValue(SemanticsProperties.StateDescription, "Saving session"))
            .performClick()
        composeRule.onAllNodesWithContentDescription("Loading").assertCountEquals(0)
        composeRule.runOnIdle { assertEquals(0, callbackCount) }
    }

    @Test
    fun wearThemeProvidesSharedTypographyAndReadableActionContent() {
        var family: FontFamily? = null
        var foreground: Color? = null
        composeRule.setContent {
            LumenWearTheme(darkTheme = false) {
                family = MaterialTheme.typography.bodyMedium.fontFamily
                LumenWearActionButton(
                    accessibilityLabel = "Start session",
                    tone = LumenWearTone.Warning,
                    onClick = {}
                ) {
                    foreground = LocalContentColor.current
                }
            }
        }

        composeRule.runOnIdle {
            assertNotNull(family)
            assertEquals(lumenWearActionForeground(LumenColors.Light, LumenWearTone.Warning), foreground)
        }
    }

    @Test
    fun lumenTextAndDefaultIconsRenderWithTheActionForeground() {
        val expected = lumenWearActionForeground(LumenColors.Light, LumenWearTone.Warning)
        composeRule.setContent {
            LumenWearTheme(darkTheme = false) {
                LumenWearActionButton(
                    accessibilityLabel = "Run session",
                    tone = LumenWearTone.Warning,
                    onClick = {}
                ) {
                    Column {
                        LumenText("Go", variant = LumenTextVariant.Label)
                        LumenIcon(LumenWearIcons.Plus, contentDescription = null)
                    }
                }
            }
        }

        val pixels = composeRule.onNodeWithContentDescription("Run session").captureToImage().toPixelMap()
        fun containsForeground(startRow: Int, endRow: Int): Boolean =
            (startRow until endRow).any { y ->
                (pixels.width / 4 until pixels.width * 3 / 4).any { x ->
                    val pixel = pixels[x, y]
                    abs(pixel.red - expected.red) < 0.05f &&
                        abs(pixel.green - expected.green) < 0.05f &&
                        abs(pixel.blue - expected.blue) < 0.05f
                }
            }
        // Text sits above the center and the play glyph below it. Both must inherit the on-color.
        assertTrue("LumenText did not inherit the action foreground", containsForeground(pixels.height / 4, pixels.height / 2))
        assertTrue("LumenIcon did not inherit the action foreground", containsForeground(pixels.height / 2, pixels.height * 3 / 4))
    }

    @Test
    fun tinyProgressBoundsKeepValidSemanticsWithoutInvalidCanvasGeometry() {
        composeRule.setContent {
            LumenWearTheme {
                LumenWearProgressRing(
                    value = Float.NaN,
                    maximum = Float.NEGATIVE_INFINITY,
                    lineWidth = 12.dp,
                    modifier = Modifier.size(1.dp)
                ) {
                    Box(Modifier.size(1.dp))
                }
            }
        }

        composeRule.onNode(
            SemanticsMatcher.expectValue(
                SemanticsProperties.ProgressBarRangeInfo,
                ProgressBarRangeInfo(current = 0f, range = 0f..1f, steps = 0)
            )
        ).assertExists()
    }

    @Test
    fun statusAndMetricFocusBoundsCoverTheirWholeSurface() {
        // TalkBack draws its focus outline and resolves explore-by-touch from these bounds.
        composeRule.setContent {
            LumenWearTheme {
                Column {
                    LumenWearStatus("Ready", Modifier.width(120.dp), tone = LumenWearTone.Success)
                    LumenWearMetric("Focus time", "42 min", Modifier.width(160.dp), detail = "18 min to your goal")
                }
            }
        }

        composeRule.onNodeWithText("Ready").assertWidthIsEqualTo(120.dp)
        composeRule.onNodeWithText("Focus time")
            .assertWidthIsEqualTo(160.dp)
            .assertTextEquals("Focus time", "42 min", "18 min to your goal")
    }

    @OptIn(ExperimentalTestApi::class)
    @Test
    fun representativeSupportedWearSurfacePassesAutomatedAccessibilityChecks() {
        composeRule.setContent {
            LumenWearTheme {
                Column {
                    LumenWearActionButton(
                        accessibilityLabel = "Start timer",
                        onClick = {}
                    ) {
                        BasicText("Start")
                    }
                    LumenWearProgressRing(value = 0.5f) {
                        BasicText("Timer progress")
                    }
                    LumenWearStatus("Ready", tone = LumenWearTone.Success)
                }
            }
        }

        composeRule.enableAccessibilityChecks()
        composeRule.onRoot().tryPerformAccessibilityChecks()
    }
}
