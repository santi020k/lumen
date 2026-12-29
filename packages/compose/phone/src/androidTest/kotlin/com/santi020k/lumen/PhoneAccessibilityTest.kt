// cspell:words Contacto Ingresa número teléfono completo Código país Seleccionar
package com.santi020k.lumen

import android.content.res.Configuration
import androidx.activity.ComponentActivity
import androidx.compose.foundation.layout.Column
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalResources
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import java.util.Locale
import org.junit.Rule
import org.junit.Test

class PhoneAccessibilityTest {
    @get:Rule
    val composeRule = createAndroidComposeRule<ComponentActivity>()

    @Test
    fun spanishResourcesSupplyTheDefaultErrorAndPickerLabels() {
        val country = LumenPhoneCountry("CO", "+57", "Colombia")
        val language = Locale.forLanguageTag("es")
        composeRule.setContent {
            val context = LocalContext.current
            val config = Configuration(LocalConfiguration.current).apply { setLocale(language) }
            CompositionLocalProvider(LocalResources provides context.createConfigurationContext(config).resources) {
                LumenTheme {
                    LumenPhoneInput(
                        value = LumenPhoneNumber(country, "3", null, false), onValueChange = {},
                        label = "Contacto", countries = listOf(country), locale = language
                    )
                }
            }
        }
        composeRule.onNode(
            SemanticsMatcher.expectValue(SemanticsProperties.Error, "Ingresa un número de teléfono completo.") and
                SemanticsMatcher.keyIsDefined(SemanticsProperties.EditableText)
        ).assertExists()
        composeRule.onNodeWithContentDescription("Código de país, Colombia, +57").performClick()
        composeRule.onNodeWithText("Seleccionar país").assertExists()
    }

    @Test
    fun unsupportedCountryFlagsHonorDecorativeAndCustomDescriptions() {
        composeRule.setContent {
            LumenTheme {
                Column {
                    LumenCountryFlag("ZZ", Modifier.testTag("decorative-flag"), contentDescription = null)
                    LumenCountryFlag("ZZ", Modifier.testTag("named-flag"), contentDescription = "Custom region")
                }
            }
        }
        composeRule.onNodeWithTag("decorative-flag").assert(
            SemanticsMatcher("Decorative flag has no accessible text or description") {
                !it.config.contains(SemanticsProperties.Text) && !it.config.contains(SemanticsProperties.ContentDescription)
            }
        )
        composeRule.onNodeWithTag("named-flag").assert(
            SemanticsMatcher.expectValue(SemanticsProperties.ContentDescription, listOf("Custom region"))
        ).assert(SemanticsMatcher("Fallback region text is not announced separately") {
            !it.config.contains(SemanticsProperties.Text)
        })
    }

    @Test
    fun phoneInputExposesValidationContextOnTheEditableNode() {
        val country = LumenPhoneCountry("US", "+1", "United States")

        composeRule.setContent {
            LumenTheme {
                LumenPhoneInput(
                    value = LumenPhoneNumber.empty(country),
                    onValueChange = {},
                    label = "Contact number",
                    countries = listOf(country),
                    errorMessage = "Contact number is invalid"
                )
            }
        }

        composeRule.onNode(
            SemanticsMatcher.expectValue(
                SemanticsProperties.Error,
                "Contact number is invalid"
            ) and SemanticsMatcher.keyIsDefined(SemanticsProperties.EditableText)
        ).assertExists()
    }

    @Test
    fun phoneInputKeepsItsNamesAndErrorUnderAFormLook() {
        val country = LumenPhoneCountry("US", "+1", "United States")

        composeRule.setContent {
            LumenTheme {
                LumenFormAppearance(LumenFieldVariant.Filled, LumenLabelPlacement.Inside) {
                    LumenPhoneInput(
                        value = LumenPhoneNumber.empty(country),
                        onValueChange = {},
                        label = "Contact number",
                        countries = listOf(country),
                        errorMessage = "Contact number is invalid"
                    )
                }
            }
        }

        composeRule.onNodeWithText("Contact number").assertExists()
        composeRule.onNodeWithContentDescription("Country code, United States, +1").assertExists()
        composeRule.onNode(
            SemanticsMatcher.expectValue(
                SemanticsProperties.Error,
                "Contact number is invalid"
            ) and SemanticsMatcher.keyIsDefined(SemanticsProperties.EditableText)
        ).assertExists()
    }

    @Test
    fun disablingAnOpenPhoneCountryPickerDismissesItsSheetWithoutReopening() {
        val country = LumenPhoneCountry("US", "+1", "United States")
        val enabled = mutableStateOf(true)

        composeRule.setContent {
            LumenTheme {
                LumenPhoneInput(
                    value = LumenPhoneNumber.empty(country),
                    onValueChange = {},
                    label = "Contact number",
                    countries = listOf(country),
                    enabled = enabled.value
                )
            }
        }

        composeRule.onNodeWithContentDescription("Country code, United States, +1").performClick()
        composeRule.onNodeWithText("Select country").assertExists()
        composeRule.runOnIdle { enabled.value = false }
        composeRule.onNodeWithText("Select country").assertDoesNotExist()
        composeRule.runOnIdle { enabled.value = true }
        composeRule.onNodeWithText("Select country").assertDoesNotExist()
    }
}
