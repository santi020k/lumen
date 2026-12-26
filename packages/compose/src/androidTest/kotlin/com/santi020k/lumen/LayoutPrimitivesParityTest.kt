package com.santi020k.lumen

import androidx.activity.ComponentActivity
import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.Orientation
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.TextAutoSize
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toPixelMap
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.assertHasClickAction
import androidx.compose.ui.test.assertHasNoClickAction
import androidx.compose.ui.test.assertHeightIsEqualTo
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertIsSelected
import androidx.compose.ui.test.assertLeftPositionInRootIsEqualTo
import androidx.compose.ui.test.assertWidthIsEqualTo
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.click
import androidx.compose.ui.test.getUnclippedBoundsInRoot
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performSemanticsAction
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.text.LinkAnnotation
import androidx.compose.ui.text.TextLayoutResult
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.text.withLink
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlin.math.abs
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

class LayoutPrimitivesParityTest {
    @get:Rule val rule = createAndroidComposeRule<ComponentActivity>()

    @Test fun narrowWorkspaceKeepsHelpAndActionsSeparateFromTheBody() {
        var actions = 0
        val topic = LumenHelpTopic("About delivery", "Messages are encrypted in transit.",
            expandedLabel = "Details shown", collapsedLabel = "Details hidden")
        rule.setContent {
            LumenTheme {
                LumenWorkspacePanel("Support", modifier = Modifier.width(320.dp), rail = true,
                    actions = { LumenButton(onClick = { actions++ }) { LumenText("History") } }) {
                    LumenSectionHeader("Message", help = topic, inlineHelp = true)
                }
            }
        }
        rule.onNodeWithText(topic.message).assertDoesNotExist()
        rule.onNodeWithText(topic.label)
            .assert(SemanticsMatcher.expectValue(SemanticsProperties.StateDescription, topic.collapsedLabel))
            .performClick()
        rule.onNodeWithText(topic.label)
            .assert(SemanticsMatcher.expectValue(SemanticsProperties.StateDescription, topic.expandedLabel))
        rule.onNodeWithText(topic.message).assertIsDisplayed()
        assertEquals(0, actions)
        rule.onNodeWithText("History").performClick()
        assertEquals(1, actions)
        rule.onNodeWithText(topic.label).performClick()
        rule.onNodeWithText(topic.message).assertDoesNotExist()
        rule.onNodeWithText(topic.label)
            .assert(SemanticsMatcher.expectValue(SemanticsProperties.StateDescription, topic.collapsedLabel))
    }

    @Test fun sectionHelpPopoverAnnouncesTheTopicsStateLabels() {
        val topic = LumenHelpTopic("About delivery", "Messages are encrypted in transit.",
            expandedLabel = "Details shown", collapsedLabel = "Details hidden")
        rule.setContent { LumenTheme { LumenSectionHeader("Delivery", help = topic) } }
        rule.onNodeWithText(topic.label)
            .assert(SemanticsMatcher.expectValue(SemanticsProperties.StateDescription, topic.collapsedLabel))
            .performClick()
        rule.onNodeWithText(topic.message).assertIsDisplayed()
        rule.onNodeWithText(topic.label)
            .assert(SemanticsMatcher.expectValue(SemanticsProperties.StateDescription, topic.expandedLabel))
    }

    @Test fun dividersFollowOrientationAndTheNamedBorderWidthWithoutSemantics() {
        rule.setContent { LumenThemeScope(LumenNamedThemes.Signal, darkTheme = false) {
            Column(Modifier.width(200.dp)) {
                LumenDivider(Modifier.testTag("horizontal"))
                Row(Modifier.height(IntrinsicSize.Min)) {
                    Box(Modifier.size(40.dp))
                    LumenDivider(Modifier.testTag("vertical"), orientation = Orientation.Vertical)
                    Box(Modifier.size(width = 40.dp, height = 56.dp))
                }
                Column(Modifier.verticalScroll(rememberScrollState())) {
                    LumenDivider(Modifier.testTag("unbounded"), orientation = Orientation.Vertical)
                }
            }
        } }
        // Signal draws structural lines at 1.5 dp.
        rule.onNodeWithTag("horizontal").assertWidthIsEqualTo(200.dp).assertHeightIsEqualTo(1.5.dp)
        rule.onNodeWithTag("vertical").assertWidthIsEqualTo(1.5.dp).assertHeightIsEqualTo(56.dp)
        // Without a bounded height, a vertical rule keeps the web separator's 1.5rem minimum.
        rule.onNodeWithTag("unbounded").assertHeightIsEqualTo(LumenDividerVerticalMinHeight)
        // Modifier.background exposes shape and color for inspection. Neither is announced.
        val decorative = setOf(SemanticsProperties.TestTag, SemanticsProperties.Shape, SemanticsProperties.BackgroundColor)
        for (tag in listOf("horizontal", "vertical", "unbounded")) {
            val divider = rule.onNodeWithTag(tag)
            divider.assert(SemanticsMatcher("carries no accessibility semantics") { node ->
                node.config.all { it.key in decorative }
            })
            val fill = divider.fetchSemanticsNode().config[SemanticsProperties.BackgroundColor]
            assertEquals(LumenNamedThemes.Signal.light.line, fill())
        }
    }

    @Test fun annotatedTextKeepsTheVariantAndToneAndOpensItsLink() {
        var opened = 0
        val muted = mutableStateOf(Color.Unspecified)
        rule.setContent { LumenTheme(darkTheme = false) {
            muted.value = LocalLumenTheme.current.colors.inkMuted
            Column {
                LumenText(
                    buildAnnotatedString {
                        append("Built by ")
                        withLink(LinkAnnotation.Clickable("author") { opened++ }) { append("Lumen") }
                    },
                    modifier = Modifier.testTag("credits"),
                    variant = LumenTextVariant.Caption,
                    tone = LumenTextTone.Muted
                )
                LumenText("Plain caption", Modifier.testTag("plain"), LumenTextVariant.Caption, LumenTextTone.Muted)
            }
        } }
        val credits = textLayout("credits")
        val plain = textLayout("plain")
        assertEquals(muted.value, credits.layoutInput.style.color)
        assertEquals(plain.layoutInput.style.color, credits.layoutInput.style.color)
        assertEquals(plain.layoutInput.style.fontSize, credits.layoutInput.style.fontSize)
        assertEquals(plain.layoutInput.style.fontWeight, credits.layoutInput.style.fontWeight)
        val link = credits.getBoundingBox("Built by L".lastIndex)
        rule.onNodeWithTag("credits").performTouchInput { click(link.center) }
        rule.runOnIdle { assertEquals(1, opened) }
    }

    @Test fun listRowsAnnounceSelectionAndBecomeButtonsOnlyWithAnAction() {
        var opens = 0
        rule.setContent { LumenTheme(darkTheme = false) {
            Column {
                LumenListRow(Modifier.testTag("passive")) { LumenText("Passive record") }
                LumenListRow(Modifier.testTag("current"), selected = true, onClick = { opens++ }) {
                    LumenText("Current record")
                }
                LumenListRow(Modifier.testTag("other"), onClick = { opens++ }) { LumenText("Other record") }
            }
        } }
        rule.onNodeWithTag("passive")
            .assertHasNoClickAction()
            .assert(SemanticsMatcher.keyNotDefined(SemanticsProperties.Selected))
        rule.onNodeWithTag("current")
            .assertIsSelected()
            .assertHasClickAction()
            .assert(SemanticsMatcher.expectValue(SemanticsProperties.Role, Role.Button))
        // Unselected rows don't announce "not selected".
        rule.onNodeWithTag("other")
            .assertHasClickAction()
            .assert(SemanticsMatcher.keyNotDefined(SemanticsProperties.Selected))
        // The row merges its content, so the record name is the button's label.
        rule.onNodeWithText("Current record").performClick()
        rule.runOnIdle { assertEquals(1, opens) }
    }

    @Test fun unframedDisclosureTogglesInsideAHostWithoutDrawingAFrame() {
        val expanded = mutableStateOf(false)
        rule.setContent { LumenTheme(darkTheme = false) {
            Box(Modifier.background(Color.Red)) {
                LumenDisclosure(
                    "Test controls",
                    expanded.value,
                    { expanded.value = it },
                    Modifier.width(300.dp).testTag("disclosure"),
                    variant = LumenDisclosureVariant.Unframed
                ) { LumenText("Demo switch") }
            }
        } }
        rule.onNodeWithText("Demo switch").assertDoesNotExist()
        // The title sits at the flush item's 4 dp inset rather than the framed panel's 16 dp.
        rule.onNodeWithText("Test controls", useUnmergedTree = true).assertLeftPositionInRootIsEqualTo(LumenSpacing.Xs)
        val frame = rule.onNodeWithTag("disclosure").captureToImage().toPixelMap()
        // No surface, border or rounded corner: the host shows through at every edge.
        for (point in listOf(Offset(0f, 0f), Offset(0f, frame.height / 2f), Offset(frame.width - 1f, frame.height - 1f))) {
            // Software rendering can round a channel by 1/255.
            val pixel = frame[point.x.toInt(), point.y.toInt()]
            assertEquals(Color.Red.red, pixel.red, 0.01f)
            assertEquals(Color.Red.green, pixel.green, 0.01f)
            assertEquals(Color.Red.blue, pixel.blue, 0.01f)
        }
        rule.onNodeWithContentDescription("Test controls")
            .assert(SemanticsMatcher.expectValue(SemanticsProperties.StateDescription, "Collapsed"))
            .performClick()
        rule.onNodeWithText("Demo switch").assertIsDisplayed()
        rule.onNodeWithContentDescription("Test controls")
            .assert(SemanticsMatcher.expectValue(SemanticsProperties.StateDescription, "Expanded"))
        rule.runOnIdle { assertTrue(expanded.value) }
    }

    @Test fun segmentedControlHugsItsSegmentsUnlessGivenAFixedWidth() {
        val options = listOf(LumenSelectionOption("day", "Day"), LumenSelectionOption("fortnight", "Fortnight"))
        rule.setContent { LumenTheme(darkTheme = false) {
            Column(Modifier.unclampedTestWidth(360.dp)) {
                LumenSegmentedControl("Hugging range", options, "day", {}, Modifier.testTag("hug"), showLabel = false)
                LumenSegmentedControl(
                    "Filling range", options, "day", {}, Modifier.testTag("fill").fillMaxWidth(), showLabel = false
                )
            }
        } }
        val hug = rule.onNodeWithTag("hug").getUnclippedBoundsInRoot()
        assertTrue("A hugging track is narrower than its host", hug.right - hug.left < 300.dp)
        rule.onNodeWithTag("fill").assertWidthIsEqualTo(360.dp)
        val days = rule.onAllNodesWithText("Day")
        val fortnights = rule.onAllNodesWithText("Fortnight")
        // Hugging segments keep their natural widths; filled segments share the width equally.
        val hugDay = days[0].getUnclippedBoundsInRoot().let { it.right - it.left }
        val hugFortnight = fortnights[0].getUnclippedBoundsInRoot().let { it.right - it.left }
        assertTrue(hugFortnight > hugDay)
        val fillDay = days[1].getUnclippedBoundsInRoot().let { it.right - it.left }
        val fillFortnight = fortnights[1].getUnclippedBoundsInRoot().let { it.right - it.left }
        assertTrue(abs((fillDay - fillFortnight).value) <= 1f)
        assertTrue(fillDay > hugFortnight)
        days[0].assertIsSelected()
    }

    @Test fun bothTextOverloadsRespectAlignmentAndLineLimits() {
        rule.setContent { LumenTheme {
            Column {
                val long = "An intentionally long label that must fit on one line"
                LumenText(
                    long, Modifier.width(70.dp).testTag("bounded"),
                    maxLines = 1, overflow = TextOverflow.Ellipsis, textAlign = TextAlign.End
                )
                LumenText(
                    buildAnnotatedString { append(long) }, Modifier.width(70.dp).testTag("fitted"),
                    maxLines = 1, overflow = TextOverflow.Ellipsis, textAlign = TextAlign.End,
                    autoSize = TextAutoSize.StepBased(minFontSize = 10.sp, maxFontSize = 16.sp)
                )
            }
        } }
        for (tag in listOf("bounded", "fitted")) {
            val layout = textLayout(tag)
            assertEquals(1, layout.lineCount)
            assertEquals(TextAlign.End, layout.layoutInput.style.textAlign)
            assertTrue(layout.isLineEllipsized(0))
        }
    }

    private fun textLayout(tag: String): TextLayoutResult {
        val results = mutableListOf<TextLayoutResult>()
        rule.onNodeWithTag(tag).performSemanticsAction(SemanticsActions.GetTextLayoutResult) { assertTrue(it(results)) }
        return results.first()
    }
}
