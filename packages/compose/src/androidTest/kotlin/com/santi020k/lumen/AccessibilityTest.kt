package com.santi020k.lumen

import android.content.res.Configuration
import androidx.activity.ComponentActivity
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.width
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertHasClickAction
import androidx.compose.ui.test.assertIsEnabled
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.assertIsSelected
import androidx.compose.ui.test.junit4.accessibility.enableAccessibilityChecks
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performSemanticsAction
import androidx.compose.ui.test.tryPerformAccessibilityChecks
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

class AccessibilityTest {
    @get:Rule
    val composeRule = createAndroidComposeRule<ComponentActivity>()

    @Test
    fun systemChoiceTracksNightModeAndPinnedChoicesIgnoreIt() {
        val night = mutableStateOf(false)
        val choice = mutableStateOf(LumenColorScheme.System)
        var observed: LumenThemeValues? = null
        composeRule.setContent {
            val configuration = Configuration(LocalConfiguration.current).apply {
                val mode = if (night.value) Configuration.UI_MODE_NIGHT_YES else Configuration.UI_MODE_NIGHT_NO
                uiMode = (uiMode and Configuration.UI_MODE_NIGHT_MASK.inv()) or mode
            }
            CompositionLocalProvider(LocalConfiguration provides configuration) {
                LumenThemeScope(LumenNamedThemes.Studio, darkTheme = choice.value.isDark()) {
                    observed = LocalLumenTheme.current
                }
            }
        }

        fun expectAppearance(dark: Boolean) = composeRule.runOnIdle {
            assertEquals(dark, observed?.isDark)
            assertEquals(LumenNamedThemes.Studio.values(dark).colors, observed?.colors)
        }

        expectAppearance(false)
        composeRule.runOnIdle { night.value = true }
        expectAppearance(true)
        composeRule.runOnIdle { choice.value = LumenColorScheme.Light }
        expectAppearance(false)
        composeRule.runOnIdle { choice.value = LumenColorScheme.System }
        expectAppearance(true)
    }

    @Test
    fun sliderRetainsOneAdjustableNameAndFormattedValueWithoutAHeading() {
        val value = mutableStateOf(4f)
        val showLabel = mutableStateOf(false)
        composeRule.setContent {
            LumenTheme {
                val high = value.value >= 8f
                LumenSlider(
                    "Intensity", value.value, { value.value = it }, valueRange = 1f..10f, steps = 8,
                    valueLabel = if (high) "High" else "Low",
                    tone = if (high) LumenMetricTone.Warning else LumenMetricTone.Success,
                    showsLabel = showLabel.value
                )
            }
        }
        composeRule.onNodeWithText("Intensity", useUnmergedTree = true).assertDoesNotExist()
        val control = composeRule.onNodeWithContentDescription("Intensity")
        control.assert(SemanticsMatcher.expectValue(SemanticsProperties.StateDescription, "Low"))
        control.performSemanticsAction(SemanticsActions.SetProgress) { assertTrue(it(8f)) }
        composeRule.runOnIdle {
            assertEquals(8f, value.value, 0.001f)
            showLabel.value = true
        }
        composeRule.onNodeWithText("Intensity", useUnmergedTree = true).assertIsDisplayed()
        control.assert(SemanticsMatcher.expectValue(SemanticsProperties.StateDescription, "High"))
        control.assert(SemanticsMatcher.keyIsDefined(SemanticsActions.SetProgress))
    }

    @Test
    fun productMaterialThemePopulatesMaterialAndLumenScopesTogether() {
        val productScheme = lightColorScheme(
            primary = Color(0xFF102A43),
            secondary = Color(0xFF486581),
            background = Color(0xFFF0F4F8)
        )
        val productSuccess = Color(0xFF14804A)
        var observedLumenValues: LumenThemeValues? = null
        var observedMaterialPrimary: Color? = null

        composeRule.setContent {
            LumenTheme(
                darkTheme = false,
                materialColorScheme = productScheme,
                materialColorOverrides = LumenMaterialColorOverrides(success = productSuccess)
            ) {
                observedLumenValues = LocalLumenTheme.current
                observedMaterialPrimary = MaterialTheme.colorScheme.primary
            }
        }

        composeRule.runOnIdle {
            assertEquals(productScheme.primary, observedMaterialPrimary)
            assertEquals(productScheme.background, observedLumenValues?.colors?.canvas)
            assertEquals(productScheme.primary, observedLumenValues?.colors?.brand)
            assertEquals(productSuccess, observedLumenValues?.colors?.success)
            assertEquals(false, observedLumenValues?.isDark)
        }
    }

    @OptIn(ExperimentalTestApi::class)
    @Test
    fun representativeCatalogPassesAutomatedAccessibilityChecks() {
        composeRule.setContent {
            LumenTheme {
                Column {
                    LumenButton(onClick = {}) { Text("Continue") }
                    LumenToast(title = "Settings saved", onDismiss = {})
                    LumenGauge(label = "Completion", value = 72f, valueLabel = "72 percent")
                }
            }
        }

        composeRule.enableAccessibilityChecks()
        composeRule.onRoot().tryPerformAccessibilityChecks()
    }

    @Test
    fun bannerRendersAtCompactWidthWithoutIntrinsicMeasurement() {
        composeRule.setContent {
            LumenTheme {
                Box(modifier = Modifier.width(320.dp)) {
                    LumenBanner(
                        title = "Native structured feedback",
                        description = "Dismiss this notice to exercise local state.",
                        onDismiss = {}
                    )
                }
            }
        }

        composeRule.onNodeWithText("Native structured feedback").assertExists()
        composeRule.onNodeWithText("Dismiss this notice to exercise local state.").assertExists()
        composeRule.onNodeWithContentDescription("Dismiss").assertHasClickAction()
    }

    @Test
    fun buttonExposesItsActionAndEnabledState() {
        composeRule.setContent {
            LumenTheme {
                LumenButton(onClick = {}) { Text("Continue") }
            }
        }

        composeRule.onNodeWithText("Continue")
            .assertHasClickAction()
            .assertIsEnabled()
    }

    @Test
    fun disabledAndLoadingButtonsDoNotInvokeCallbacks() {
        var disabledCallbackCount = 0
        var loadingCallbackCount = 0

        composeRule.setContent {
            LumenTheme {
                Column {
                    LumenButton(
                        onClick = { disabledCallbackCount += 1 },
                        enabled = false
                    ) {
                        Text("Disabled action")
                    }
                    LumenButton(
                        onClick = { loadingCallbackCount += 1 },
                        loading = true
                    ) {
                        Text("Loading action")
                    }
                }
            }
        }

        composeRule.onNodeWithText("Disabled action")
            .assertHasClickAction()
            .assertIsNotEnabled()
            .performClick()
        composeRule.onNodeWithText("Loading action")
            .assertHasClickAction()
            .assertIsNotEnabled()
            .performClick()

        composeRule.runOnIdle {
            assertEquals(0, disabledCallbackCount)
            assertEquals(0, loadingCallbackCount)
        }
    }

    @Test
    fun textFieldErrorMessageExposesInvalidSemantics() {
        composeRule.setContent {
            LumenTheme {
                LumenTextField(
                    value = "Draft",
                    onValueChange = {},
                    label = "Project name",
                    modifier = Modifier.testTag("project-name"),
                    errorMessage = "Project name is required"
                )
            }
        }

        composeRule.onNodeWithTag("project-name")
            .assert(
                SemanticsMatcher.expectValue(
                    SemanticsProperties.Error,
                    "Project name is required"
                )
            )
    }

    @Test
    fun groupedAndMultilineFieldsExposeValidationContext() {
        composeRule.setContent {
            LumenTheme {
                Column {
                    LumenFieldGroup(
                        label = "Project details",
                        required = true,
                        errorMessage = "Project details are required"
                    ) {
                        Text("Grouped control")
                    }
                    LumenTextarea(
                        value = "Draft",
                        onValueChange = {},
                        label = "Project notes",
                        modifier = Modifier.testTag("project-notes"),
                        errorMessage = "Project notes are required"
                    )
                }
            }
        }

        composeRule.onNodeWithContentDescription("Project details, required").assertExists()
        composeRule.onNodeWithText("Project details are required")
            .assert(
                SemanticsMatcher.expectValue(
                    SemanticsProperties.Error,
                    "Project details are required"
                )
            )
        composeRule.onNodeWithTag("project-notes")
            .assert(
                SemanticsMatcher.expectValue(
                    SemanticsProperties.Error,
                    "Project notes are required"
                )
            )
    }

    @Test
    fun dateControlsExposeValidationContextOnTheActionableNode() {
        composeRule.setContent {
            LumenTheme {
                LumenDateField(
                    label = "Start date",
                    value = null,
                    onValueChange = {},
                    errorMessage = "Start date is required"
                )
            }
        }

        composeRule.onNodeWithContentDescription("Start date: Choose a date")
            .assert(
                SemanticsMatcher.expectValue(
                    SemanticsProperties.Error,
                    "Start date is required"
                )
            )
    }

    @Test
    fun disablingAnOpenDateFieldDismissesItsDialogWithoutReopening() {
        val enabled = mutableStateOf(true)

        composeRule.setContent {
            LumenTheme {
                LumenDateField(
                    label = "Start date",
                    value = null,
                    onValueChange = {},
                    enabled = enabled.value
                )
            }
        }

        composeRule.onNodeWithContentDescription("Start date: Choose a date").performClick()
        composeRule.onNodeWithText("Confirm").assertExists()
        composeRule.runOnIdle { enabled.value = false }
        composeRule.onNodeWithText("Confirm").assertDoesNotExist()
        composeRule.runOnIdle { enabled.value = true }
        composeRule.onNodeWithText("Confirm").assertDoesNotExist()
    }

    @Test
    fun disablingAnOpenPickerDismissesItsMenuWithoutReopening() {
        val enabled = mutableStateOf(true)

        composeRule.setContent {
            LumenTheme {
                LumenPicker(
                    label = "Profile",
                    value = "quiet",
                    options = listOf(
                        LumenPickerOption("quiet", "Quiet"),
                        LumenPickerOption("balanced", "Balanced")
                    ),
                    onValueChange = {},
                    enabled = enabled.value
                )
            }
        }

        composeRule.onNodeWithContentDescription("Profile").performClick()
        composeRule.onNodeWithText("Balanced").assertExists()
        composeRule.runOnIdle { enabled.value = false }
        composeRule.onNodeWithText("Balanced").assertDoesNotExist()
        composeRule.runOnIdle { enabled.value = true }
        composeRule.onNodeWithText("Balanced").assertDoesNotExist()
    }

    @Test
    fun alertDialogDisablesConfirmAndKeepsCancelReachableWhileLoading() {
        composeRule.setContent {
            LumenTheme {
                LumenAlertDialog(
                    visible = true,
                    title = "Delete project",
                    description = "This cannot be undone.",
                    confirmLabel = "Delete",
                    confirmLoading = true,
                    onConfirm = {},
                    onDismiss = {}
                )
            }
        }

        composeRule.onNodeWithText("Delete project").assertExists()
        composeRule.onNodeWithText("This cannot be undone.").assertExists()
        composeRule.onNodeWithText("Delete")
            .assertIsNotEnabled()
            .assert(
                SemanticsMatcher.expectValue(
                    SemanticsProperties.StateDescription,
                    "Loading"
                )
            )
        composeRule.onNodeWithText("Cancel")
            .assertIsEnabled()
            .assertHasClickAction()
    }

    @Test
    fun toastUsesAPoliteLiveRegion() {
        composeRule.setContent {
            LumenTheme {
                LumenToast(title = "Settings saved")
            }
        }

        composeRule.onNode(
            SemanticsMatcher.expectValue(SemanticsProperties.LiveRegion, LiveRegionMode.Polite)
        ).assertExists()
        composeRule.onNodeWithText("Settings saved").assertExists()
    }

    @Test
    fun gaugeExposesItsLabelValueAndRange() {
        composeRule.setContent {
            LumenTheme {
                LumenGauge(label = "Completion", value = 72f, valueLabel = "72 percent")
            }
        }

        composeRule.onNodeWithContentDescription("Completion")
            .assert(
                SemanticsMatcher.expectValue(
                    SemanticsProperties.ProgressBarRangeInfo,
                    ProgressBarRangeInfo(current = 72f, range = 0f..100f, steps = 0)
                )
            )
            .assert(
                SemanticsMatcher.expectValue(
                    SemanticsProperties.StateDescription,
                    "72 percent"
                )
            )
    }

    @Test
    fun segmentedControlExposesSelectedAndActionableOptions() {
        composeRule.setContent {
            LumenTheme {
                LumenSegmentedControl(
                    label = "Density",
                    options = listOf(
                        LumenSelectionOption("compact", "Compact"),
                        LumenSelectionOption("balanced", "Balanced")
                    ),
                    value = "balanced",
                    onValueChange = {}
                )
            }
        }

        composeRule.onNodeWithText("Balanced")
            .assertIsSelected()
            .assertHasClickAction()
    }

    @Test
    fun tabsExposeSelectionAndTheActivePanel() {
        composeRule.setContent {
            LumenTheme {
                LumenTabs(
                    label = "Workspace views",
                    options = listOf(
                        LumenSelectionOption("overview", "Overview"),
                        LumenSelectionOption("activity", "Activity")
                    ),
                    value = "overview",
                    onValueChange = {}
                ) {
                    LumenText("Workspace health is ready")
                }
            }
        }

        composeRule.onNodeWithText("Overview")
            .assertIsSelected()
            .assertHasClickAction()
        composeRule.onNodeWithContentDescription("Overview").assertExists()
        composeRule.onNodeWithText("Workspace health is ready").assertExists()
    }

    @Test
    fun requiredFieldsAndTabPanelsAcceptLocalizedDescriptions() {
        composeRule.setContent {
            LumenTheme {
                Column {
                    LumenFieldGroup(label = "Nombre", required = true, requiredLabel = "obligatorio") {
                        Text("Datos")
                    }
                    LumenTabs(
                        label = "Vistas",
                        options = listOf(LumenSelectionOption("overview", "Resumen")),
                        value = "overview",
                        onValueChange = {},
                        panelAccessibilityLabel = "Contenido del resumen"
                    ) { Text("Listo") }
                }
            }
        }

        composeRule.onNodeWithContentDescription("Nombre, obligatorio").assertExists()
        composeRule.onNodeWithContentDescription("Contenido del resumen").assertExists()
    }

    @Test
    fun relatedActionsRemainWithinCompactBoundsAtAccessibilityTextSizes() {
        composeRule.setContent {
            LumenTheme {
                val density = LocalDensity.current
                CompositionLocalProvider(LocalDensity provides Density(density.density, fontScale = 2f)) {
                    Box(Modifier.width(280.dp)) {
                        LumenButtonGroup(modifier = Modifier.testTag("actions")) {
                            LumenButton(onClick = {}) { Text("Cancel editing") }
                            LumenButton(onClick = {}) { Text("Save workspace") }
                        }
                    }
                }
            }
        }
        val group = composeRule.onNodeWithTag("actions").fetchSemanticsNode().boundsInRoot
        val cancel = composeRule.onNodeWithText("Cancel editing").assertIsDisplayed().fetchSemanticsNode().boundsInRoot
        val save = composeRule.onNodeWithText("Save workspace").assertIsDisplayed().fetchSemanticsNode().boundsInRoot
        assertEquals(true, cancel.bottom <= save.top)
        assertEquals(true, cancel.right <= group.right && save.right <= group.right)
    }

    @Test
    fun sheetKeepsLongFormContentScrollableAndSaveReachable() {
        var saved = false
        composeRule.setContent {
            LumenTheme {
                LumenSheet(
                    visible = true,
                    title = "Edit workspace",
                    onDismiss = {},
                    actions = { LumenButton(onClick = { saved = true }) { Text("Save changes") } }
                ) {
                    repeat(40) { Text("Editable field $it") }
                }
            }
        }

        composeRule.onNodeWithText("Save changes").assertIsDisplayed()
        composeRule.onNodeWithText("Editable field 39").performScrollTo().assertIsDisplayed()
        composeRule.onNodeWithText("Save changes").assertIsDisplayed().performClick()
        composeRule.runOnIdle { assertEquals(true, saved) }
    }
}
