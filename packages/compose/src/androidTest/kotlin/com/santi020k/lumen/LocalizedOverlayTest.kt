// cspell:words Observaciones adicionales Cancelar
package com.santi020k.lumen

import android.content.res.Configuration
import androidx.activity.ComponentActivity
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Text
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusManager
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.LocalResources
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performTextInput
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import java.util.Locale
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

class LocalizedOverlayTest {
    @get:Rule
    val rule = createAndroidComposeRule<ComponentActivity>()

    @Test
    fun narrowSheetKeepsTheDraftAndUpdatesBothSlotsWhenLanguageChanges() {
        val language = mutableStateOf("es")
        val draft = TextFieldState()
        lateinit var focus: FocusManager
        rule.setContent {
            val host = LocalContext.current
            val configuration = Configuration(LocalConfiguration.current).apply {
                setLocale(Locale.forLanguageTag(language.value))
                fontScale = 2f
            }
            val context = remember(host, configuration) { host.createConfigurationContext(configuration) }
            CompositionLocalProvider(
                LocalContext provides context,
                LocalResources provides context.resources,
                LocalConfiguration provides configuration,
                LocalDensity provides Density(LocalDensity.current.density, configuration.fontScale)
            ) {
                LumenTheme(darkTheme = language.value == "es") {
                    LumenSheet(true, {}, Modifier.width(320.dp).heightIn(max = 440.dp), actions = {
                        Text(stringResource(android.R.string.cancel))
                    }) {
                        focus = LocalFocusManager.current
                        assertEquals(2f, LocalDensity.current.fontScale, 0f)
                        val locale = LocalConfiguration.current.locales[0]
                        val label = if (locale.language == "es") "Observaciones adicionales" else "Additional notes"
                        Text(stringResource(android.R.string.cancel) + " " + locale.language)
                        LumenTextarea(draft, label, Modifier.testTag("draft"))
                    }
                }
            }
        }
        rule.onNodeWithText("Cancelar es").assertExists()
        rule.onNodeWithTag("draft").performTextInput("abc")
        // Finish editing before scrolling so the IME does not pull the draft back into view.
        rule.runOnIdle { focus.clearFocus() }
        rule.onNodeWithText("Cancelar").performScrollTo().assertIsDisplayed()
        rule.runOnIdle { language.value = "en" }
        rule.onNodeWithText("Cancel en").assertExists()
        rule.onNodeWithText("Cancel").performScrollTo().assertIsDisplayed()
        rule.runOnIdle { language.value = "es" }
        rule.onNodeWithText("Cancelar es").assertExists()
        rule.onNodeWithText("Cancelar").performScrollTo().assertIsDisplayed()
        rule.runOnIdle { assertEquals("abc", draft.text.toString()) }
    }

    @Test
    fun dialogSlotRestoresCallerResourcesEvenWhenTheWindowOverridesThem() {
        rule.setContent {
            val host = LocalContext.current
            val configuration = LocalConfiguration.current
            fun resources(language: String) = host.createConfigurationContext(
                Configuration(configuration).apply { setLocale(Locale.forLanguageTag(language)) }
            ).resources
            CompositionLocalProvider(LocalResources provides resources("es")) {
                val action = lumenLocalizedOverlayContent { Text(stringResource(android.R.string.cancel)) }
                AlertDialog(onDismissRequest = {}, confirmButton = {
                    CompositionLocalProvider(LocalResources provides resources("en"), content = action)
                })
            }
        }
        rule.onNodeWithText("Cancelar").assertIsDisplayed()
    }
}
