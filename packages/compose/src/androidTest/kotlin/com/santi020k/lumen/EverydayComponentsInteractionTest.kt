package com.santi020k.lumen

import android.graphics.Rect as AndroidRect
import android.view.accessibility.AccessibilityNodeInfo
import androidx.activity.ComponentActivity
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toPixelMap
import androidx.compose.ui.input.InputMode
import androidx.compose.ui.input.InputModeManager
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.layout.positionOnScreen
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalInputModeManager
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.text.TextLayoutResult
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.test.platform.app.InstrumentationRegistry
import kotlin.math.abs
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

class EverydayComponentsInteractionTest {
    @get:Rule val rule = createAndroidComposeRule<ComponentActivity>()

    @Test fun accordionHidesCollapsedContentAndDoesNotActivateDisabledItems() {
        val expanded = mutableStateOf(setOf("first"))
        rule.setContent { LumenTheme {
            LumenAccordion(listOf(LumenAccordionItem("first", "First"), LumenAccordionItem("second", "Second"), LumenAccordionItem("locked", "Locked", disabled = true)),
                expanded.value, { expanded.value = it }, type = LumenAccordionType.Single, icon = LumenAccordionIcon.Plus) { Text("Body ${it.value}") }
        } }
        rule.onNodeWithText("Body first").assertExists()
        rule.onNodeWithContentDescription("Second").assertHeightIsAtLeast(48.dp).performClick()
        rule.onNodeWithText("Body first").assertDoesNotExist()
        rule.onNodeWithText("Body second").assertExists()
        rule.onNodeWithContentDescription("Locked").assertIsNotEnabled()
        rule.onNodeWithContentDescription("Second").performClick()
        rule.onNodeWithText("Body second").assertDoesNotExist()
    }

    @Test fun toggleGroupKeepsIndependentPressedStates() {
        val pressed = mutableStateOf(setOf("bold"))
        rule.setContent { LumenTheme {
            LumenToggleGroup("Formatting", listOf(LumenToggleOption("bold", "Bold"), LumenToggleOption("italic", "Italic"), LumenToggleOption("locked", "Locked", disabled = true)),
                pressed.value, { pressed.value = it })
        } }
        rule.onNodeWithContentDescription("Bold").assertIsOn().assertHeightIsAtLeast(48.dp)
        rule.onNodeWithContentDescription("Italic").assertIsOff().performClick()
        rule.runOnIdle { assertEquals(setOf("bold", "italic"), pressed.value) }
        rule.onNodeWithContentDescription("Locked").assertIsNotEnabled()
    }

    @Test fun checkboxAndRadioCardsExposeOneSelectionControl() {
        val checked = mutableStateOf(false)
        val selected = mutableStateOf<String?>(null)
        rule.setContent { LumenTheme { Column {
            LumenCheckboxCard("Notifications", checked.value, { checked.value = it }, description = "Send activity summaries")
            LumenRadioCardGroup("Plan", listOf(LumenSelectionCardOption("a", "Personal"), LumenSelectionCardOption("b", "Team", disabled = true)),
                selected.value, { selected.value = it })
        } } }
        rule.onNodeWithText("Notifications").assertIsOff().assertHeightIsAtLeast(48.dp).performClick().assertIsOn()
        rule.onNodeWithText("Personal").assertIsNotSelected().performClick().assertIsSelected()
        rule.onNodeWithText("Team").assertIsNotEnabled()
        rule.runOnIdle { assertEquals("a", selected.value) }
    }

    @Test fun checkboxGroupKeepsOptionOrderAndDisabledState() {
        val selected = mutableStateOf(emptySet<String>())
        rule.setContent { LumenTheme {
            LumenCheckboxGroup("Delivery", listOf(LumenSelectionOption("mail", "Email"), LumenSelectionOption("sms", "SMS", enabled = false)),
                selected.value, { selected.value = it }, errorMessage = "Choose a delivery method", required = true)
        } }
        rule.onNodeWithText("Email").performClick().assertIsOn()
        rule.onNodeWithText("SMS").assertIsNotEnabled()
        rule.onNodeWithText("Choose a delivery method").assertExists()
        rule.runOnIdle { assertEquals(setOf("mail"), selected.value) }
    }

    @Test fun tagsReturnFocusAfterControlledRemovalAndEmptyGroup() {
        val tags = mutableStateOf(listOf(LumenTag("a", "Alpha"), LumenTag("b", "Beta")))
        setKeyboardContent {
            LumenTagGroup("Filters", tags.value, onRemove = { value -> tags.value = tags.value.filter { it.value != value } })
        }
        rule.onNodeWithContentDescription("Remove Alpha").assertTouchWidthIsEqualTo(LumenMinTouchTarget)
            .assertTouchHeightIsEqualTo(LumenMinTouchTarget).performSemanticsAction(SemanticsActions.OnClick)
        rule.onNodeWithContentDescription("Remove Alpha").assertDoesNotExist()
        rule.onNodeWithContentDescription("Remove Beta").assertIsFocused().performSemanticsAction(SemanticsActions.OnClick)
        rule.onNodeWithContentDescription("Filters").assertIsFocused()
    }

    @Test fun tagRemoveButtonKeepsTheWebFootprintWithAMinimumTouchTarget() {
        val tags = mutableStateOf(listOf(LumenTag("a", "Alpha"), LumenTag("b", "Beta")))
        var labelWidth = 0.dp
        rule.setContent { LumenTheme {
            val density = LocalDensity.current
            Box(Modifier.padding(24.dp)) {
                LumenTagGroup("Filters", tags.value, onRemove = { value -> tags.value = tags.value.filter { it.value != value } })
            }
            // The same label measured alone gives the expected pill width.
            Text("Alpha", Modifier.onGloballyPositioned { labelWidth = with(density) { it.size.width.toDp() } },
                style = lumenTextStyle(13.sp, LumenTypography.SemiboldWeight))
        } }
        val remove = rule.onNodeWithContentDescription("Remove Alpha")
        remove.assertWidthIsEqualTo(LumenTagRemoveSize).assertHeightIsEqualTo(LumenTagRemoveSize)
            .assertTouchWidthIsEqualTo(LumenMinTouchTarget).assertTouchHeightIsEqualTo(LumenMinTouchTarget)
        val tag = rule.onNode(hasAnyChild(hasContentDescription("Remove Alpha")), useUnmergedTree = true)
            .getUnclippedBoundsInRoot()
        val expected = LumenTagInlinePadding * 2 + labelWidth + LumenTagGap + LumenTagRemoveSize
        assertEquals(expected.value, (tag.right - tag.left).value, 1f)
        assertEquals(LumenTagMinHeight.value, (tag.bottom - tag.top).value, 1f)
        // A touch outside the 18dp circle but inside the minimum touch target still removes the tag.
        // Injected touches put the device in touch mode; leave it as the focus tests expect.
        try {
            remove.performTouchInput { click(Offset(width + 12.dp.toPx(), height / 2f)) }
            rule.runOnIdle { assertEquals(listOf("b"), tags.value.map { it.value }) }
        } finally {
            InstrumentationRegistry.getInstrumentation().setInTouchMode(false)
        }
    }

    @Test fun accordionAndPopoverBodiesGiveDefaultTextAndIconsTheSoftSlotStyle() {
        val dark = mutableStateOf(false)
        rule.setContent { LumenTheme(darkTheme = dark.value) { Column {
            LumenAccordion(listOf(LumenAccordionItem("a", "Account")), setOf("a"), {}) {
                Column {
                    LumenText("ACCORDION BODY", Modifier.testTag("accordion-text"))
                    LumenIcon(LumenChromeIcons.Check, contentDescription = "Accordion icon", modifier = Modifier.testTag("accordion-icon"))
                    LumenText("ACCORDION DANGER", Modifier.testTag("accordion-danger"), tone = LumenTextTone.Danger)
                }
            }
            LumenPopover(true, {}, anchor = { anchorModifier ->
                LumenButton(onClick = {}, modifier = anchorModifier) { LumenText("Details") }
            }) {
                LumenText("POPOVER BODY", Modifier.testTag("popover-text"))
                LumenIcon(LumenChromeIcons.Check, contentDescription = "Popover icon", modifier = Modifier.testTag("popover-icon"))
                LumenButton(onClick = {}) { LumenText("Done", Modifier.testTag("popover-action")) }
            }
        } } }
        for (isDark in listOf(false, true)) {
            rule.runOnIdle { dark.value = isDark }
            rule.waitForIdle()
            val colors = LumenThemeValues.preset(LumenThemePreset.Default, isDark).colors
            for (tag in listOf("accordion-text", "popover-text")) {
                val style = renderedTextStyle(tag)
                assertEquals(colors.inkSoft, style.color)
                assertEquals(14.sp, style.fontSize)
            }
            assertEquals(colors.onBrand, renderedTextStyle("popover-action").color)
            assertEquals(colors.danger, renderedTextStyle("accordion-danger").color)
            assertRenderedColor("accordion-icon", colors.inkSoft)
            assertRenderedColor("popover-icon", colors.inkSoft)
        }
    }

    @Test fun descriptionsFrameAndDividersUseTheSoftenedSurfaceLine() {
        val dark = mutableStateOf(false)
        rule.setContent { LumenTheme(darkTheme = dark.value) {
            Box(Modifier.background(LocalLumenTheme.current.colors.surface).padding(8.dp)) {
                // Blank items keep text antialiasing out of the sampled pixels.
                LumenDescriptions(List(4) { LumenDescriptionItem("", "") }, Modifier.width(240.dp).testTag("descriptions"), columns = 2)
            }
        } }
        for (isDark in listOf(false, true)) {
            rule.runOnIdle { dark.value = isDark }
            rule.waitForIdle()
            val colors = LumenThemeValues.preset(LumenThemePreset.Default, isDark).colors
            val softened = lumenColorMix(colors.line, colors.surface, LumenColorMix.CardBorder)
            assertTrue("The softened line must be distinguishable from the control line", colorDistance(softened, colors.line) > 0.05f)
            val pixels = rule.onNodeWithTag("descriptions").captureToImage().toPixelMap()
            var softenedPixels = 0
            var controlLinePixels = 0
            for (y in 0 until pixels.height) for (x in 0 until pixels.width) {
                if (colorDistance(pixels[x, y], softened) < 0.02f) softenedPixels += 1
                if (colorDistance(pixels[x, y], colors.line) < 0.02f) controlLinePixels += 1
            }
            assertTrue("Expected softened frame and divider pixels", softenedPixels > pixels.height)
            assertEquals(0, controlLinePixels)
        }
    }

    @Test fun removingTheFinalTagKeepsAVisibleAccessibleKeyboardFocusTarget() {
        val tags = mutableStateOf(listOf(LumenTag("a", "Alpha")))
        setKeyboardContent { Column {
            LumenTagGroup("Filters", tags.value, onRemove = { value ->
                tags.value = tags.value.filter { it.value != value }
            })
            LumenButton(onClick = {}) { LumenText("Next action") }
        } }
        rule.onNodeWithContentDescription("Remove Alpha")
            .performSemanticsAction(SemanticsActions.RequestFocus)
        rule.onNodeWithContentDescription("Remove Alpha").assertIsFocused()
            .performKeyInput { pressKey(Key.Enter) }
        rule.onNodeWithContentDescription("Remove Alpha").assertDoesNotExist()
        rule.onNodeWithContentDescription("Filters").assertIsDisplayed().assertIsFocused()
            .assertWidthIsAtLeast(48.dp).assertHeightIsAtLeast(48.dp)
        // Compose bounds alone can hide an empty FlowRow's zero-sized native accessibility node.
        rule.waitUntil(timeoutMillis = 5_000) {
            val root = InstrumentationRegistry.getInstrumentation().uiAutomation.rootInActiveWindow
            val node = root?.findFocus(AccessibilityNodeInfo.FOCUS_INPUT)
            if (node == null) false else {
                val bounds = AndroidRect()
                node.getBoundsInScreen(bounds)
                node.contentDescription?.toString() == "Filters" && node.isFocused &&
                    node.isVisibleToUser && bounds.width() > 0 && bounds.height() > 0
            }
        }
        rule.waitForIdle()
        rule.onNodeWithContentDescription("Filters").assertIsFocused()
            .performKeyInput { pressKey(Key.Tab) }
        rule.onNodeWithText("Next action").assertIsFocused()
        rule.onNodeWithContentDescription("Filters").assertIsNotFocused()
    }

    @Test fun batchedTagRemovalsFocusTheNextSurvivingNeighbor() {
        val tags = mutableStateOf(listOf(LumenTag("a", "Alpha"), LumenTag("b", "Beta"), LumenTag("c", "Gamma"), LumenTag("d", "Delta")))
        setKeyboardContent {
            LumenTagGroup("Filters", tags.value, onRemove = { value ->
                tags.value = tags.value.filter { it.value != value && it.value != "a" }
            })
        }
        rule.onNodeWithContentDescription("Remove Beta").performSemanticsAction(SemanticsActions.OnClick)
        rule.onNodeWithContentDescription("Remove Alpha").assertDoesNotExist()
        rule.onNodeWithContentDescription("Remove Gamma").assertIsFocused()
        rule.onNodeWithContentDescription("Remove Delta").assertIsNotFocused()
    }

    @Test fun batchedTagRemovalsFallBackToThePreviousSurvivingNeighbor() {
        val tags = mutableStateOf(listOf(LumenTag("a", "Alpha"), LumenTag("b", "Beta"), LumenTag("c", "Gamma"), LumenTag("d", "Delta")))
        setKeyboardContent {
            LumenTagGroup("Filters", tags.value, onRemove = { value ->
                tags.value = tags.value.filter { it.value != value && it.value != "d" }
            })
        }
        rule.onNodeWithContentDescription("Remove Gamma").performSemanticsAction(SemanticsActions.OnClick)
        rule.onNodeWithContentDescription("Remove Delta").assertDoesNotExist()
        rule.onNodeWithContentDescription("Remove Beta").assertIsFocused()
    }

    @Test fun tagFocusWaitsForRemovalAfterTheHostDisablesThePendingTag() {
        val tags = mutableStateOf(listOf(LumenTag("a", "Alpha"), LumenTag("b", "Beta"), LumenTag("c", "Gamma")))
        setKeyboardContent {
            LumenTagGroup("Filters", tags.value, onRemove = { value ->
                tags.value = tags.value.map { if (it.value == value) it.copy(disabled = true) else it }
            })
        }
        rule.onNodeWithContentDescription("Remove Beta")
            .performSemanticsAction(SemanticsActions.OnClick).assertIsNotEnabled()
        rule.onNodeWithContentDescription("Remove Gamma").assertIsNotFocused()
        rule.runOnIdle { tags.value = tags.value.filter { it.value != "b" } }
        rule.onNodeWithContentDescription("Remove Beta").assertDoesNotExist()
        rule.onNodeWithContentDescription("Remove Gamma").assertIsFocused()
    }

    @Test fun replacingAllTagsKeepsGroupFallbackFocusUntilKeyboardNavigation() {
        val tags = mutableStateOf(listOf(LumenTag("a", "Alpha"), LumenTag("b", "Beta")))
        setKeyboardContent {
            LumenTagGroup("Filters", tags.value, onRemove = {
                tags.value = listOf(LumenTag("x", "New first"), LumenTag("y", "New second"))
            })
        }
        rule.onNodeWithContentDescription("Remove Beta").performSemanticsAction(SemanticsActions.OnClick)
        rule.onNodeWithContentDescription("Remove Alpha").assertDoesNotExist()
        rule.onNodeWithContentDescription("Remove Beta").assertDoesNotExist()
        rule.onNodeWithContentDescription("Remove New first").assertIsNotFocused()
        rule.onNodeWithContentDescription("Filters").assertIsFocused()
        rule.waitForIdle()
        rule.onNodeWithContentDescription("Filters").assertIsFocused().performKeyInput { pressKey(Key.Tab) }
        rule.onNodeWithContentDescription("Remove New first").assertIsFocused()
    }

    @Test fun descriptionsMergeTermsAndStatusDotIsOnlyNamedWhenRequested() {
        rule.setContent { LumenTheme { Column {
            LumenDescriptions(listOf(LumenDescriptionItem("Plan", "Team")), columns = 0, label = "Account")
            LumenStatusDot(label = "Available", tone = LumenStatusDotTone.Success)
            LumenStatusDot(Modifier.testTag("decorative"), label = " ")
        } } }
        rule.onNode(hasText("Plan") and hasText("Team")).assertExists()
        rule.onNodeWithContentDescription("Available").assert(SemanticsMatcher.expectValue(SemanticsProperties.Role, Role.Image))
        rule.onNodeWithTag("decorative").assert(SemanticsMatcher.keyNotDefined(SemanticsProperties.ContentDescription))
    }

    @Test fun popoverOpensInteractiveContentAndReturnsFocusOnDismiss() {
        val open = mutableStateOf(false)
        setKeyboardContent {
            LumenPopover(open.value, { open.value = false }, anchor = { anchorModifier ->
                LumenButton(onClick = { open.value = true }, modifier = anchorModifier) { LumenText("Open details") }
            }) { LumenButton(onClick = { open.value = false }) { LumenText("Done") } }
        }
        rule.onNodeWithText("Open details").assert(SemanticsMatcher.expectValue(SemanticsProperties.StateDescription, "Collapsed"))
        rule.onNodeWithText("Open details").performSemanticsAction(SemanticsActions.OnClick)
        rule.onNodeWithText("Done").assertIsDisplayed().performSemanticsAction(SemanticsActions.OnClick)
        rule.onNodeWithText("Done").assertDoesNotExist()
        rule.onNodeWithText("Open details").assertIsFocused()
        rule.onNodeWithText("Open details").performSemanticsAction(SemanticsActions.OnClick)
        pressBackOnFocusedPopup(rule)
        rule.onNodeWithText("Done").assertDoesNotExist()
        rule.onNodeWithText("Open details").assertIsFocused().performSemanticsAction(SemanticsActions.OnClick)
        rule.onNode(SemanticsMatcher.expectValue(SemanticsProperties.PaneTitle, "Popover")).performKeyInput { pressKey(Key.Escape) }
        rule.onNodeWithText("Done").assertDoesNotExist()
    }

    @Test fun popoverAlignsToItsTriggerInsideAFullWidthPaddedContainer() {
        val open = mutableStateOf(false)
        var trigger: Rect? = null
        var panelContent: Rect? = null
        var contentPadding = 0f
        var gap = 0f
        rule.setContent { LumenTheme {
            val density = LocalDensity.current
            contentPadding = with(density) { LumenSpacing.Lg.toPx() }
            gap = with(density) { 6.dp.toPx() }
            LumenPopover(open.value, { open.value = false },
                modifier = Modifier.fillMaxWidth().padding(start = 8.dp, end = 8.dp, top = 24.dp, bottom = 48.dp),
                placement = LumenPopoverPlacement.BottomEnd,
                anchor = { anchorModifier ->
                    Box(Modifier.fillMaxWidth().padding(end = 16.dp), contentAlignment = Alignment.CenterEnd) {
                        LumenButton(onClick = { open.value = true }, modifier = anchorModifier.width(160.dp).onGloballyPositioned {
                            trigger = Rect(it.positionOnScreen(), Size(it.size.width.toFloat(), it.size.height.toFloat()))
                        }) { LumenText("Open aligned panel") }
                    }
                }) {
                Box(Modifier.width(256.dp).height(48.dp).onGloballyPositioned {
                    panelContent = Rect(it.positionOnScreen(), Size(it.size.width.toFloat(), it.size.height.toFloat()))
                }) { Text("Aligned panel content") }
            }
        } }
        rule.onNodeWithText("Open aligned panel").performClick()
        rule.onNodeWithText("Aligned panel content").assertIsDisplayed()
        rule.runOnIdle {
            val triggerBounds = requireNotNull(trigger)
            val contentBounds = requireNotNull(panelContent)
            assertEquals(triggerBounds.right, contentBounds.right + contentPadding, 2f)
            assertEquals(triggerBounds.bottom + gap, contentBounds.top - contentPadding, 2f)
        }
    }

    // Android performClick injects a tap, which makes clickable controls ineligible for focus.
    // Start focus tests in keyboard mode and activate buttons through their semantics.
    private fun setKeyboardContent(content: @Composable () -> Unit) {
        var inputMode: InputModeManager? = null
        rule.setContent {
            inputMode = LocalInputModeManager.current
            LumenTheme(content = content)
        }
        rule.runOnIdle { assertTrue(requireNotNull(inputMode).requestInputMode(InputMode.Keyboard)) }
    }

    private fun renderedTextStyle(tag: String): TextStyle {
        val layouts = mutableListOf<TextLayoutResult>()
        rule.onNodeWithTag(tag, useUnmergedTree = true).performSemanticsAction(SemanticsActions.GetTextLayoutResult) { assertTrue(it(layouts)) }
        return layouts.single().layoutInput.style
    }

    private fun assertRenderedColor(tag: String, expected: Color) {
        val pixels = rule.onNodeWithTag(tag, useUnmergedTree = true).captureToImage().toPixelMap()
        var found = false
        for (y in 0 until pixels.height) for (x in 0 until pixels.width) {
            if (colorDistance(pixels[x, y], expected) < 0.025f) found = true
        }
        assertTrue("Expected $expected in rendered $tag", found)
    }

    private fun colorDistance(first: Color, second: Color): Float =
        maxOf(abs(first.red - second.red), abs(first.green - second.green), abs(first.blue - second.blue))
}
