package com.santi020k.lumen

import androidx.activity.ComponentActivity
import androidx.compose.foundation.gestures.Orientation
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.assertHeightIsEqualTo
import androidx.compose.ui.test.assertIsOff
import androidx.compose.ui.test.assertIsOn
import androidx.compose.ui.test.assertIsSelected
import androidx.compose.ui.test.assertTextContains
import androidx.compose.ui.test.getUnclippedBoundsInRoot
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/** The opt-in form looks move and draw labels without changing what assistive technology reads. */
class FormLookInteractionTest {
    @get:Rule val rule = createAndroidComposeRule<ComponentActivity>()

    @Composable
    private fun Host(width: Dp, fontScale: Float = 1f, content: @Composable () -> Unit) {
        val density = LocalDensity.current
        CompositionLocalProvider(LocalDensity provides Density(density.density, fontScale)) {
            LumenTheme { Box(Modifier.unclampedTestWidth(width)) { content() } }
        }
    }

    @Test fun defaultAppearanceLeavesFieldsUnchanged() {
        rule.setContent { Host(360.dp) { Column {
            LumenTextField("", {}, "Email", Modifier.fillMaxWidth().testTag("plain"), description = "Work address")
            LumenFormAppearance { LumenTextField("", {}, "Email", Modifier.fillMaxWidth().testTag("scoped"), description = "Work address") }
        } } }
        val plain = rule.onNodeWithTag("plain").getUnclippedBoundsInRoot()
        val scoped = rule.onNodeWithTag("scoped").getUnclippedBoundsInRoot()
        assertEquals((plain.right - plain.left).value, (scoped.right - scoped.left).value, 0.5f)
        assertEquals((plain.bottom - plain.top).value, (scoped.bottom - scoped.top).value, 0.5f)
    }

    @Test fun insideLabelsStayInTheFieldAndKeepItsName() {
        rule.setContent { Host(360.dp) { LumenFormAppearance(LumenFieldVariant.Filled, LumenLabelPlacement.Inside) { Column {
            LumenTextField("", {}, "Email", Modifier.fillMaxWidth().testTag("email"), placeholder = "you@example.com")
            LumenFieldGroup("Country", Modifier.testTag("group")) {
                LumenPicker("Country", "co", listOf(LumenPickerOption("co", "Colombia")), {})
            }
        } } } }
        rule.onNodeWithTag("email").assertTextContains("Email").assertTextContains("you@example.com").assertHeightIsEqualTo(56.dp)
        // The group draws its label inside the picker, so the pair is one 56 dp frame.
        rule.onNodeWithTag("group").assertHeightIsEqualTo(56.dp)
        rule.onNodeWithText("Country").assertExists()
        rule.onNodeWithContentDescription("Country").assertExists()
    }

    @Test fun labelsAtTheStartNeedRoomAndNormalText() {
        val width = mutableStateOf(480.dp)
        val fontScale = mutableStateOf(1f)
        rule.setContent { Host(width.value, fontScale.value) { LumenFormAppearance(labelPlacement = LumenLabelPlacement.Start) {
            LumenTextField("Ada", {}, "Name", Modifier.fillMaxWidth().testTag("name"))
        } } }
        rule.onNodeWithTag("name").assertHeightIsEqualTo(48.dp).assertTextContains("Name")
        rule.runOnIdle { width.value = 360.dp }
        val stacked = rule.onNodeWithTag("name").getUnclippedBoundsInRoot()
        assertTrue(stacked.bottom - stacked.top > 60.dp)
        rule.runOnIdle { width.value = 480.dp; fontScale.value = 2f }
        val large = rule.onNodeWithTag("name").getUnclippedBoundsInRoot()
        assertTrue(large.bottom - large.top > 80.dp)
    }

    @Test fun fieldSetsNameTheGroupAndShareRows() {
        val email = mutableStateOf("")
        rule.setContent { Host(362.dp) { LumenFieldSet(legend = "Card details") {
            LumenTextField(email.value, { email.value = it }, "Number", Modifier.testTag("number"))
            LumenTextField("", {}, "Expiry", Modifier.lumenFieldSpan(LumenFieldSpan.Half).testTag("expiry"))
            LumenTextField("", {}, "CVC", Modifier.lumenFieldSpan(LumenFieldSpan.Half).testTag("cvc"))
        } } }
        rule.onNodeWithContentDescription("Card details").assertExists()
        val number = rule.onNodeWithTag("number").getUnclippedBoundsInRoot()
        val expiry = rule.onNodeWithTag("expiry").getUnclippedBoundsInRoot()
        val cvc = rule.onNodeWithTag("cvc").getUnclippedBoundsInRoot()
        // A 1 dp frame edge on each side, and a hairline between the cells.
        assertEquals(360f, (number.right - number.left).value, 1f)
        assertEquals(expiry.top.value, cvc.top.value, 0.5f)
        assertEquals(1f, (expiry.top - number.bottom).value, 0.5f)
        assertEquals(1f, (cvc.left - expiry.right).value, 0.5f)
        rule.onNodeWithTag("number").assertHeightIsEqualTo(56.dp).assertTextContains("Number")
    }

    @Test fun choiceListsKeepEachControlInItsRow() {
        val updates = mutableStateOf(false)
        rule.setContent { Host(360.dp) { LumenChoiceList(legend = "Notifications") {
            LumenCheckboxCard("Product updates", updates.value, { updates.value = it }, Modifier.testTag("updates"), description = "Monthly")
            LumenRadioCardGroup("Frequency", listOf(LumenSelectionCardOption("day", "Daily"), LumenSelectionCardOption("week", "Weekly")), "week", {})
        } } }
        rule.onNodeWithContentDescription("Notifications").assertExists()
        rule.onNodeWithContentDescription("Frequency").assertExists()
        rule.onNodeWithText("Frequency").assertDoesNotExist()
        rule.onNodeWithText("Weekly").assertIsSelected()
        rule.onNodeWithTag("updates").assertIsOff().performClick().assertIsOn()
        val row = rule.onNodeWithTag("updates").getUnclippedBoundsInRoot()
        assertEquals(358f, (row.right - row.left).value, 1f)
    }

    @Test fun chipsExposeTheirStateWithoutAMark() {
        val vegan = mutableStateOf(false)
        rule.setContent { Host(360.dp) { Column {
            LumenCheckboxCard("Vegan", vegan.value, { vegan.value = it }, Modifier.testTag("vegan"),
                description = "Hidden in a chip", variant = LumenSelectionCardVariant.Chip)
            LumenRadioCardGroup("Size", listOf(LumenSelectionCardOption("s", "Small"), LumenSelectionCardOption("l", "Large")), "l", {},
                variant = LumenSelectionCardVariant.Chip, orientation = Orientation.Horizontal)
        } } }
        rule.onNodeWithTag("vegan").assert(SemanticsMatcher.expectValue(SemanticsProperties.Role, Role.Checkbox))
            .assertIsOff().performClick().assertIsOn()
        rule.onNodeWithText("Hidden in a chip").assertDoesNotExist()
        rule.onNodeWithText("Large").assert(SemanticsMatcher.expectValue(SemanticsProperties.Role, Role.RadioButton)).assertIsSelected()
    }

    @Test fun horizontalTilesShareEqualColumns() {
        val options = listOf(
            LumenSelectionCardOption("card", "Card", "Visa or Mastercard", LumenChromeIcons.Check),
            LumenSelectionCardOption("bank", "Bank", icon = LumenChromeIcons.Check)
        )
        rule.setContent { Host(360.dp) {
            LumenRadioCardGroup("Payment", options, "card", {}, variant = LumenSelectionCardVariant.Tile, orientation = Orientation.Horizontal)
        } }
        val card = rule.onNodeWithText("Card").assertIsSelected().getUnclippedBoundsInRoot()
        val bank = rule.onNodeWithText("Bank").getUnclippedBoundsInRoot()
        assertEquals((card.right - card.left).value, (bank.right - bank.left).value, 1f)
        assertEquals((card.bottom - card.top).value, (bank.bottom - bank.top).value, 1f)
        assertEquals(12f, (bank.left - card.right).value, 1f)
    }

    @Test fun sectionsHeadTheirFieldsAndActionsAnnounceStatusChanges() {
        val status = mutableStateOf<String?>("Not saved")
        rule.setContent { Host(700.dp) { Column {
            LumenFormSection("Profile", description = "Shown to your team") { Text("Fields", Modifier.testTag("fields")) }
            LumenFormActions(status = status.value) { LumenButton(onClick = {}) { Text("Save") } }
        } } }
        rule.onNodeWithText("Profile").assert(SemanticsMatcher.keyIsDefined(SemanticsProperties.Heading))
        val title = rule.onNodeWithText("Profile").getUnclippedBoundsInRoot()
        val fields = rule.onNodeWithTag("fields").getUnclippedBoundsInRoot()
        assertEquals(title.top.value, fields.top.value, 0.5f)
        assertTrue(fields.left > title.right)

        rule.onNodeWithText("Not saved").assert(SemanticsMatcher.keyNotDefined(SemanticsProperties.LiveRegion))
        rule.runOnIdle { status.value = "Saved" }
        rule.onNodeWithText("Saved").assert(SemanticsMatcher.expectValue(SemanticsProperties.LiveRegion, LiveRegionMode.Polite))
        assertTrue(rule.onNodeWithText("Save").getUnclippedBoundsInRoot().left > rule.onNodeWithText("Saved").getUnclippedBoundsInRoot().left)
    }
}
