package com.santi020k.lumen

import androidx.activity.ComponentActivity
import androidx.compose.foundation.layout.Column
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.toPixelMap
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.unit.dp
import kotlin.math.abs
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

class DotsSkeletonContrastTest {
    @get:Rule
    val composeRule = createAndroidComposeRule<ComponentActivity>()

    @Test
    fun increasedContrastDrawsDefaultDotsSkeletonsSolidAndKeepsExplicitPatternsInBothSchemes() {
        val dark = mutableStateOf(false)
        val increasedContrast = mutableStateOf(false)
        composeRule.setContent {
            LumenThemeScope(LumenNamedThemes.Dots, darkTheme = dark.value) {
                CompositionLocalProvider(LocalLumenIncreasedContrast provides increasedContrast.value) {
                    Column {
                        LumenSkeleton(Modifier.testTag("default"), width = 120.dp, height = 32.dp, shape = LumenSkeletonShape.Rectangle)
                        LumenSkeleton(
                            LumenSkeletonPattern.Dots,
                            Modifier.testTag("dots"),
                            width = 120.dp,
                            height = 32.dp,
                            shape = LumenSkeletonShape.Rectangle
                        )
                        LumenSkeleton(
                            LumenSkeletonPattern.Solid,
                            Modifier.testTag("solid"),
                            width = 120.dp,
                            height = 32.dp,
                            shape = LumenSkeletonShape.Rectangle
                        )
                    }
                }
            }
        }

        for (isDark in listOf(false, true)) {
            for (contrast in listOf(false, true)) {
                composeRule.runOnIdle {
                    dark.value = isDark
                    increasedContrast.value = contrast
                }
                composeRule.waitForIdle()
                val context = "dark=$isDark contrast=$contrast"
                assertEquals("Default skeleton dotted only without more contrast ($context)", !contrast, isDotted("default"))
                assertEquals("Explicit dots always win ($context)", true, isDotted("dots"))
                assertEquals("Explicit solid always wins ($context)", false, isDotted("solid"))
            }
        }
    }

    /** A dotted fill has both dots and gaps inside the placeholder. */
    private fun isDotted(tag: String): Boolean {
        val pixels = composeRule.onNodeWithTag(tag).captureToImage().toPixelMap()
        // Stay clear of the rounded corners.
        val inset = with(composeRule.density) { 8.dp.roundToPx() }
        val first = pixels[inset, pixels.height / 2]
        for (row in inset until pixels.height - inset) {
            for (column in inset until pixels.width - inset) {
                val pixel = pixels[column, row]
                val difference = abs(pixel.red - first.red) + abs(pixel.green - first.green) +
                    abs(pixel.blue - first.blue) + abs(pixel.alpha - first.alpha)
                if (difference > 0.1f) return true
            }
        }
        return false
    }
}
