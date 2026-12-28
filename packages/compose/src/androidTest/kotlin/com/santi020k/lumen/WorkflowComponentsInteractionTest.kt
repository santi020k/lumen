package com.santi020k.lumen

import androidx.activity.ComponentActivity
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.assertContentDescriptionEquals
import androidx.compose.ui.test.assertCountEquals
import androidx.compose.ui.test.assertHasClickAction
import androidx.compose.ui.test.assertHeightIsAtLeast
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertIsFocused
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.assertTextContains
import androidx.compose.ui.test.assertTextEquals
import androidx.compose.ui.test.assertTouchHeightIsEqualTo
import androidx.compose.ui.test.assertWidthIsEqualTo
import androidx.compose.ui.test.getUnclippedBoundsInRoot
import androidx.compose.ui.test.hasClickAction
import androidx.compose.ui.test.hasSetTextAction
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performSemanticsAction
import androidx.compose.ui.test.performTextInput
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test

class WorkflowComponentsInteractionTest {
    @get:Rule val rule = createAndroidComposeRule<ComponentActivity>()

    private val politeLiveRegion = SemanticsMatcher.expectValue(SemanticsProperties.LiveRegion, LiveRegionMode.Polite)
    private val noLiveRegion = SemanticsMatcher.keyNotDefined(SemanticsProperties.LiveRegion)
    private val heading = SemanticsMatcher.keyIsDefined(SemanticsProperties.Heading)
    private fun state(value: String) = SemanticsMatcher.expectValue(SemanticsProperties.StateDescription, value)

    // Focus moves serve keyboard and switch users, and clickable nodes take no focus in touch mode.
    // Start each test out of touch mode and restore it after injected taps, even after a failure.
    @Before @After fun useKeyboardMode() {
        InstrumentationRegistry.getInstrumentation().setInTouchMode(false)
    }

    @Test fun inputGroupNamesTheFieldWithItsAddonTextAndKeepsAddonButtonsSeparate() {
        val value = mutableStateOf("")
        rule.setContent { LumenTheme {
            LumenInputGroup(value.value, { value.value = it }, label = "Website", leadingText = "https://", trailingText = ".com",
                invalid = true, invalidLabel = "Enter a domain",
                trailing = { LumenIconButton(LumenChromeIcons.Copy, "Copy address", onClick = {}, size = LumenControlSize.Sm) })
        } }
        val field = rule.onNode(hasSetTextAction())
        field.assertTextContains("Website").assertTextContains("https://").assertTextContains(".com")
            .assert(SemanticsMatcher.expectValue(SemanticsProperties.Error, "Enter a domain"))
            .assertHeightIsAtLeast(LumenMinTouchTarget)
        field.performTextInput("lumen")
        rule.runOnIdle { assertEquals("lumen", value.value) }
        rule.onNodeWithContentDescription("Copy address").assertHasClickAction().assert(hasSetTextAction().not())
    }

    @Test fun characterCountAnnouncesThresholdCrossingsButNotFirstRenderOrDeletions() {
        val text = mutableStateOf("a".repeat(79))
        rule.setContent { LumenTheme { LumenCharacterCount(text.value, 100) } }
        rule.onNodeWithText("21 characters left").assert(noLiveRegion)
        val announcer = rule.onNode(politeLiveRegion, useUnmergedTree = true)
        announcer.assertTextEquals("")
        rule.runOnIdle { text.value = "a".repeat(80) }
        announcer.assertTextEquals("20 characters left")
        rule.onAllNodesWithText("20 characters left").assertCountEquals(2)
        // Deleting back above the threshold is silent; crossing it again speaks again.
        rule.runOnIdle { text.value = "a".repeat(79) }
        announcer.assertTextEquals("20 characters left")
        rule.runOnIdle { text.value = "a".repeat(80) }
        announcer.assertTextEquals("20 characters left ")
        rule.runOnIdle { text.value = "a".repeat(101) }
        announcer.assertTextEquals("1 character over the limit")
    }

    @Test fun errorSummaryAppearsWithFocusOnItsHeadingAndLinksSelectTheirField() {
        val errors = mutableStateOf(emptyList<LumenFieldError>())
        val selected = mutableStateOf<LumenFieldError?>(null)
        rule.setContent { LumenTheme { Column {
            LumenErrorSummary(errors.value, onSelectError = { selected.value = it })
            LumenButton(onClick = {}) { LumenText("Submit") }
        } } }
        rule.onNodeWithText("There is a problem").assertDoesNotExist()
        rule.runOnIdle {
            errors.value = listOf(LumenFieldError("email", " Enter an email address "), LumenFieldError("terms", "Accept the terms", focusable = false))
        }
        rule.onNodeWithText("There is a problem").assert(heading).assertIsFocused()
        rule.onNodeWithText("Accept the terms").assert(hasClickAction().not())
        rule.onNodeWithText("Enter an email address").assertHasClickAction()
            .assert(SemanticsMatcher.expectValue(SemanticsProperties.Role, Role.Button))
            .performClick()
        rule.runOnIdle { assertEquals("email", selected.value?.name) }
        rule.runOnIdle { errors.value = emptyList() }
        rule.onNodeWithText("There is a problem").assertDoesNotExist()
    }

    @Test fun filterBarTogglesItsControlsAndRemovesNamedFilters() {
        // A repeated id keeps its first filter instead of failing the screen.
        val filters = mutableStateOf(listOf(
            LumenActiveFilter("status", "Status", "Open"), LumenActiveFilter("owner", "Owner", "Ana"), LumenActiveFilter("status", "Status", "Closed")
        ))
        val pending = mutableStateOf(false)
        val result = mutableStateOf("24 results")
        rule.setContent { LumenTheme {
            LumenFilterBar(filters.value, onRemoveFilter = { id -> filters.value = filters.value.filter { it.id != id } },
                onReset = { filters.value = emptyList() }, resultLabel = result.value, pending = pending.value) {
                LumenText("Status control")
            }
        } }
        val summary = rule.onNodeWithText("Filters")
        summary.assert(state("Expanded")).assertHasClickAction().assertTouchHeightIsEqualTo(LumenMinTouchTarget)
        val region = rule.onNodeWithContentDescription("Filters")
        region.assert(SemanticsMatcher.keyNotDefined(SemanticsProperties.StateDescription))
        rule.onNodeWithContentDescription("Remove Status: Closed").assertDoesNotExist()
        rule.onNodeWithText("Status control").assertExists()
        rule.onNodeWithText("24 results").assert(noLiveRegion)
        rule.runOnIdle { result.value = "12 results" }
        rule.onNodeWithText("12 results").assert(politeLiveRegion)
        summary.performSemanticsAction(SemanticsActions.Collapse)
        rule.onNodeWithText("Status control").assertDoesNotExist()
        rule.onNodeWithText("Filters").assert(state("Collapsed"))
        rule.onNodeWithContentDescription("Remove Status: Open").assertTouchHeightIsEqualTo(LumenMinTouchTarget).performClick()
        rule.runOnIdle { assertEquals(listOf("owner"), filters.value.map { it.id }) }
        rule.onNodeWithText("Reset filters").assertTouchHeightIsEqualTo(LumenMinTouchTarget)
        rule.runOnIdle { pending.value = true }
        region.assert(state("Busy"))
        rule.onNodeWithContentDescription("Remove Owner: Ana").assertIsNotEnabled()
        rule.onNodeWithText("Reset filters").assertIsNotEnabled()
    }

    @Test fun filterBarSpacesSectionsByEightAndEmptyControlsAddNoGap() {
        rule.setContent { LumenTheme {
            LumenFilterBar(listOf(LumenActiveFilter("status", "Status", "Open")), onRemoveFilter = {}) { }
        } }
        val summary = rule.onNodeWithText("Filters").getUnclippedBoundsInRoot()
        val pill = rule.onNodeWithContentDescription("Remove Status: Open").getUnclippedBoundsInRoot()
        assertEquals((summary.bottom + LumenSpacing.Sm).value, pill.top.value, 0.5f)
    }

    @Test fun selectionBarHidesAtZeroAndSpeaksOnlyTheLatestCountPerDelay() {
        val count = mutableIntStateOf(0)
        rule.mainClock.autoAdvance = false
        rule.setContent { LumenTheme {
            LumenSelectionBar(count.intValue, onClear = { count.intValue = 0 }) { LumenButton(onClick = {}) { LumenText("Archive") } }
        } }
        rule.mainClock.advanceTimeBy(100)
        rule.onNodeWithContentDescription("Selection actions").assertDoesNotExist()
        val announcer = rule.onNode(politeLiveRegion, useUnmergedTree = true)
        for (next in 1..3) {
            rule.runOnIdle { count.intValue = next }
            rule.mainClock.advanceTimeBy(100)
        }
        rule.onNodeWithContentDescription("Selection actions").assertExists()
        rule.onNodeWithText("3 selected").assertExists()
        announcer.assertTextEquals("")
        rule.mainClock.advanceTimeBy(1_000)
        rule.waitForIdle()
        announcer.assertTextEquals("3 selected")
        rule.onNodeWithText("Clear selection").performSemanticsAction(SemanticsActions.OnClick)
        rule.mainClock.advanceTimeBy(1_000)
        rule.waitForIdle()
        rule.onNodeWithContentDescription("Selection actions").assertDoesNotExist()
        announcer.assertTextEquals("Selection cleared")
        rule.mainClock.autoAdvance = true
    }

    @Test fun attachmentReadsNameAndMetaTogetherAndExposesItsBusyState() {
        val opened = mutableIntStateOf(0)
        val busy = mutableStateOf(true)
        rule.setContent { LumenTheme {
            LumenAttachmentList("Uploads") {
                LumenAttachment("Quarterly report.pdf", meta = "2.4 MB · PDF", busy = busy.value, onClick = { opened.intValue += 1 },
                    trailing = { LumenIconButton(LumenChromeIcons.X, "Remove Quarterly report.pdf", onClick = {}, size = LumenControlSize.Sm) })
                LumenAttachment("Notes.txt", meta = "4 KB")
            }
        } }
        rule.onNodeWithContentDescription("Uploads").assertExists()
        val row = rule.onNode(hasText("Quarterly report.pdf") and hasText("2.4 MB · PDF"))
        row.assert(state("Uploading")).assert(SemanticsMatcher.expectValue(SemanticsProperties.Role, Role.Button)).performClick()
        rule.runOnIdle { assertEquals(1, opened.intValue); busy.value = false }
        row.assert(SemanticsMatcher.keyNotDefined(SemanticsProperties.StateDescription))
        rule.onNodeWithContentDescription("Remove Quarterly report.pdf").assertHasClickAction().assert(hasText("Quarterly report.pdf").not())
        rule.onNode(hasText("Notes.txt") and hasText("4 KB")).assert(hasClickAction().not())
    }

    @Test fun floatingBadgeIsDecorativeUnlessLabelledAndSitsOnTheTrailingCorner() {
        val rtl = mutableStateOf(false)
        rule.setContent { LumenTheme {
            CompositionLocalProvider(LocalLayoutDirection provides if (rtl.value) LayoutDirection.Rtl else LayoutDirection.Ltr) {
                Column(Modifier.padding(24.dp)) {
                    LumenFloatingBadge(5) { LumenIconButton(LumenChromeIcons.Circle, "Notifications, 5 unread", onClick = {}) }
                    LumenFloatingBadge(120, Modifier.padding(top = 24.dp), label = "120 messages") { Box(Modifier.size(40.dp).testTag("anchor")) }
                }
            }
        } }
        // Cleared semantics keep the count out of the merged tree accessibility services read.
        rule.onNodeWithText("5").assertDoesNotExist()
        rule.onNodeWithContentDescription("Notifications, 5 unread").assertExists()
        // The 99+ pill is wider than its 40 dp anchor; it must still sit on the anchor's own corner.
        for (isRtl in listOf(false, true)) {
            rule.runOnIdle { rtl.value = isRtl }
            val anchor = rule.onNodeWithTag("anchor").getUnclippedBoundsInRoot()
            val badge = rule.onNodeWithContentDescription("120 messages").assertIsDisplayed().getUnclippedBoundsInRoot()
            assertEquals((anchor.top - LumenFloatingBadgeOffset).value, badge.top.value, 0.5f)
            if (isRtl) assertEquals((anchor.left - LumenFloatingBadgeOffset).value, badge.left.value, 0.5f)
            else assertEquals((anchor.right + LumenFloatingBadgeOffset).value, badge.right.value, 0.5f)
        }
    }

    @Test fun largeTextStacksStatsAndKeepsThePersistentBannerActionBelowTheCopy() {
        var retries = 0
        rule.setContent {
            CompositionLocalProvider(LocalDensity provides Density(LocalDensity.current.density, fontScale = 2f)) {
                LumenTheme {
                    Column(Modifier.unclampedTestWidth(680.dp)) {
                        LumenBanner("Offline", description = "Changes are saved on this device.", actions = {
                            LumenButton(onClick = { retries++ }) { LumenText("Retry") }
                        })
                        Box(Modifier.unclampedTestWidth(360.dp)) {
                            LumenStatGroup("Activity") {
                                LumenStat("Duration", "2:15")
                                LumenStat("Sessions", "12")
                            }
                        }
                    }
                }
            }
        }
        rule.onNodeWithText("Offline").assert(heading)
        val message = rule.onNodeWithText("Changes are saved on this device.").getUnclippedBoundsInRoot()
        val retry = rule.onNodeWithText("Retry")
        assertTrue(retry.getUnclippedBoundsInRoot().top >= message.bottom)
        retry.performClick()
        rule.runOnIdle { assertEquals(1, retries) }
        rule.onNodeWithText("Offline").assertExists()
        rule.onNodeWithContentDescription("Dismiss").assertDoesNotExist()
        val first = rule.onNodeWithContentDescription("Duration, 2:15").getUnclippedBoundsInRoot()
        val second = rule.onNodeWithContentDescription("Sessions, 12").getUnclippedBoundsInRoot()
        assertTrue(second.top > first.bottom)
    }

    @Test fun statGroupNamesItselfAndFitsColumnsToTheWidth() {
        rule.setContent { LumenTheme { Box(Modifier.unclampedTestWidth(360.dp)) {
            LumenStatGroup("Revenue summary") {
                LumenStat("Revenue", "48K")
                LumenStat("Orders", "1,204", detail = "Since Monday")
                LumenStat("Refunds", "12")
            }
        } } }
        rule.onNodeWithContentDescription("Revenue summary").assertExists()
        val revenue = rule.onNodeWithContentDescription("Revenue, 48K").getUnclippedBoundsInRoot()
        val orders = rule.onNodeWithContentDescription("Orders, 1,204, Since Monday").getUnclippedBoundsInRoot()
        val refunds = rule.onNodeWithContentDescription("Refunds, 12").getUnclippedBoundsInRoot()
        // Two columns of (360 - 16) / 2, stretched to the taller stat in the row; the third wraps.
        assertEquals(172f, (revenue.right - revenue.left).value, 1f)
        assertEquals(revenue.top.value, orders.top.value, 0.5f)
        assertEquals(orders.bottom.value, revenue.bottom.value, 0.5f)
        assertTrue(refunds.top > revenue.bottom)
        assertEquals(360f, (refunds.right - refunds.left).value * 2 + 16f, 1f)
    }

    @Test fun stepsExposeAListWithHeadingsAndHiddenMarkers() {
        rule.setContent { LumenTheme {
            LumenSteps(listOf(LumenStepsItem("Install", "Add the package."), LumenStepsItem("Configure", "Wrap the app in LumenTheme.")),
                start = 3, layout = LumenStepsLayout.Rail)
        } }
        val list = rule.onNode(SemanticsMatcher.keyIsDefined(SemanticsProperties.CollectionInfo)).fetchSemanticsNode()
        assertEquals(2, list.config[SemanticsProperties.CollectionInfo].rowCount)
        // Markers are hidden, so each heading announces the number it shows.
        rule.onNodeWithText("Install").assert(heading).assertContentDescriptionEquals("3. Install")
        rule.onNodeWithText("Configure").assert(heading).assertContentDescriptionEquals("4. Configure")
        rule.onNodeWithText("Add the package.").assert(SemanticsMatcher.keyNotDefined(SemanticsProperties.Heading))
        rule.onNodeWithText("3").assertDoesNotExist()
        rule.onNodeWithText("4").assertDoesNotExist()
    }

    @Test fun speedDialOpensClosesOnBackAndActionAndMovesKeyboardFocus() {
        // A repeated value keeps its first action instead of failing the screen.
        val actions = listOf(
            LumenSpeedDialAction("New note", LumenChromeIcons.Copy), LumenSpeedDialAction("Upload file", LumenChromeIcons.ArrowUp, "upload"),
            LumenSpeedDialAction("Upload again", LumenChromeIcons.ArrowUp, "upload")
        )
        val chosen = mutableStateOf(emptyList<String>())
        rule.setContent { LumenTheme {
            Box(Modifier.fillMaxSize().padding(24.dp), contentAlignment = Alignment.BottomEnd) {
                LumenSpeedDial(actions, onAction = { chosen.value = chosen.value + it }, label = "Create")
            }
        } }
        val trigger = rule.onNodeWithContentDescription("Create")
        trigger.assert(state("Collapsed")).assertWidthIsEqualTo(LumenSpeedDialTriggerSize)
        rule.onNodeWithContentDescription("New note").assertDoesNotExist()
        // Open without a tap: focus moves serve keyboard and switch users, and a tap enters touch mode.
        trigger.performSemanticsAction(SemanticsActions.OnClick)
        rule.onNodeWithContentDescription("Create").assert(state("Expanded"))
        rule.onNodeWithContentDescription("New note").assertIsDisplayed().assertIsFocused()
            .assertTouchHeightIsEqualTo(LumenMinTouchTarget)
        rule.onNodeWithContentDescription("Upload again").assertDoesNotExist()
        // The first action sits nearest the trigger, so the second is above it.
        val first = rule.onNodeWithContentDescription("New note").getUnclippedBoundsInRoot()
        val second = rule.onNodeWithContentDescription("Upload file").getUnclippedBoundsInRoot()
        assertTrue(second.bottom < first.top)
        pressBackOnFocusedPopup(rule)
        rule.onNodeWithContentDescription("New note").assertDoesNotExist()
        rule.onNodeWithContentDescription("Create").assert(state("Collapsed")).assertIsFocused()
        rule.onNodeWithContentDescription("Create").performSemanticsAction(SemanticsActions.Expand)
        rule.onNodeWithContentDescription("Upload file").performClick()
        rule.runOnIdle { assertEquals(listOf("upload"), chosen.value) }
        rule.onNodeWithContentDescription("Upload file").assertDoesNotExist()
        rule.onNodeWithContentDescription("Create").assert(state("Collapsed"))
    }
}
