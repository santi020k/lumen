package com.santi020k.lumen

import android.os.Build
import androidx.activity.ComponentActivity
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.width
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.assertCountEquals
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onAllNodesWithContentDescription
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.unit.dp
import java.util.Locale
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

class TimerAccessibilityTest {
    @get:Rule val rule = createAndroidComposeRule<ComponentActivity>()

    @Test fun initiallyExpiredTimerKeepsOneNamedValueAndNoCompletionCallback() {
        var completed = 0
        rule.setContent { LumenTheme {
            LumenTimer("Remaining", to = 0, locale = Locale.US, onComplete = { completed++ })
        } }
        rule.onNodeWithContentDescription("Remaining").assert(
            SemanticsMatcher.expectValue(SemanticsProperties.StateDescription, "00:00:00")
        ).assert(SemanticsMatcher.keyNotDefined(SemanticsProperties.LiveRegion))
        rule.onAllNodesWithContentDescription("Remaining", useUnmergedTree = true).assertCountEquals(1)
        rule.runOnIdle { assertEquals(0, completed) }
    }

    @Test fun spokenUnitsUsePlatformLocaleOrDocumentedLegacyFallback() {
        val text = lumenTimerLocalizedUnitText(2, LumenTimerUnit.Hours, true, Locale.forLanguageTag("es"))
        assertEquals(if (Build.VERSION.SDK_INT >= 24) "2 horas" else "2 hours", text)
    }

    @Test fun longUnitLabelsStayOnOneLineAndKeepTheirFullAccessibleValue() {
        val future = System.currentTimeMillis() + 86_400_000L
        val longValue = "Long localized duration ".repeat(12).trim()
        rule.setContent { LumenTheme {
            Column(Modifier.width(72.dp)) {
                LumenTimer("Short", mode = LumenTimerMode.Elapsed, from = future,
                    format = LumenTimerFormat.Units, units = listOf(LumenTimerUnit.Seconds),
                    formatUnit = { _, _, _ -> "0s" })
                LumenTimer("Long", mode = LumenTimerMode.Elapsed, from = future,
                    format = LumenTimerFormat.Units, units = listOf(LumenTimerUnit.Seconds),
                    formatUnit = { _, _, _ -> longValue })
            }
        } }
        val shortHeight = rule.onNodeWithContentDescription("Short").fetchSemanticsNode().boundsInRoot.height
        val long = rule.onNodeWithContentDescription("Long")
        assertEquals(shortHeight, long.fetchSemanticsNode().boundsInRoot.height, 0.5f)
        long.assert(SemanticsMatcher.expectValue(SemanticsProperties.StateDescription, longValue))
    }

}
