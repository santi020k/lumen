// cspell:words Buena Cerrar Contraído Expandido Finalizar Mala recorrido respuesta
package com.santi020k.lumen

import androidx.activity.ComponentActivity
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.DeviceConfigurationOverride
import androidx.compose.ui.test.Locales
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.text.intl.LocaleList
import androidx.compose.ui.unit.dp
import org.junit.Rule
import org.junit.Test

class LocalizedDefaultLabelsTest {
    @get:Rule val rule = createAndroidComposeRule<ComponentActivity>()

    private fun stateDescription(value: String) = SemanticsMatcher.expectValue(SemanticsProperties.StateDescription, value)

    private fun setSpanishContent(content: @Composable () -> Unit) {
        rule.setContent {
            DeviceConfigurationOverride(DeviceConfigurationOverride.Locales(LocaleList("es"))) {
                LumenTheme { content() }
            }
        }
    }

    @Test
    fun navigationLandmarksUseTheSpanishLabel() {
        val adaptive = mutableStateOf(false)
        setSpanishContent {
            val items = listOf(lumenNavigationItem("home", "Home", LumenChromeIcons.Globe))
            if (adaptive.value) {
                LumenAdaptiveNavigationScaffold(items, "home", {}) { Text("Content") }
            } else {
                LumenNavigationBar(items, "home", {})
            }
        }

        rule.onNodeWithContentDescription("Navegación principal").assertExists()
        rule.runOnIdle { adaptive.value = true }
        rule.onNodeWithText("Content").assertExists()
        rule.onNodeWithContentDescription("Navegación principal").assertExists()
    }

    @Test
    fun conversationControlsUseTheSpanishLabels() {
        setSpanishContent {
            Column {
                LumenReasoning("Thinking") { Text("Plan the answer") }
                LumenMessageActions(messageId = "m1")
            }
        }

        rule.onNodeWithText("Thinking").assert(stateDescription("Contraído")).performClick()
        rule.onNodeWithText("Thinking").assert(stateDescription("Expandido"))
        rule.onNodeWithContentDescription("Buena respuesta").assertExists()
        rule.onNodeWithContentDescription("Mala respuesta").assertExists()
    }

    @Test
    fun tourActionsUseTheSpanishLabels() {
        val steps = listOf(LumenTourStep("only", "missing", "Only step", "Guidance"))
        setSpanishContent {
            LumenTour("Tour", steps, emptyMap(), true, {}, 0, {}, {}, modifier = Modifier.size(350.dp, 600.dp)) {
                Text("Host content")
            }
        }

        rule.onNodeWithContentDescription("Cerrar recorrido").assertExists()
        rule.onNodeWithText("Anterior").assertExists()
        rule.onNodeWithText("Finalizar").assertExists()
    }
}
