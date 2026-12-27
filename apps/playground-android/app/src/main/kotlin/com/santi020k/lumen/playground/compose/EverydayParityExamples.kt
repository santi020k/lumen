package com.santi020k.lumen.playground.compose

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import com.santi020k.lumen.*

internal val everydayExampleNames = setOf("Accordion", "Popover", "Toggle button", "Toggle group", "Checkbox group", "Checkbox card", "Radio card", "Field set", "Form section", "Form actions", "Choice list", "Tag group", "Descriptions", "Status dot")

@Composable
internal fun EverydayParityExample(name: String) {
    Column(Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
        when (name) {
            "Accordion" -> {
                var expanded by remember { mutableStateOf(setOf("account")) }
                var variant by remember { mutableStateOf(LumenAccordionVariant.Default) }
                LumenAccordion(listOf(
                    LumenAccordionItem("account", "Account details", "Your workspace profile"),
                    LumenAccordionItem("security", "Security and sign-in"),
                    LumenAccordionItem("locked", "Managed by your organization", disabled = true)
                ), expanded, { expanded = it }, variant = variant) { item ->
                    LumenText(if (item.value == "account") "Update your display name and contact preferences in Settings." else "Review your sign-in methods and active sessions in Settings.")
                }
                LumenButton(onClick = { variant = LumenAccordionVariant.entries[(variant.ordinal + 1) % LumenAccordionVariant.entries.size] }, intent = LumenButtonIntent.Secondary) {
                    LumenText("Variant: ${variant.name} · Next")
                }
            }
            "Popover" -> {
                // Start open so the demo and its catalog capture show the anchored panel deterministically.
                var open by remember { mutableStateOf(true) }
                LumenPopover(open, { open = false }, anchor = { anchorModifier ->
                    LumenButton(onClick = { open = !open }, modifier = anchorModifier) { LumenText("Workspace details") }
                }, label = "Workspace details") {
                    Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
                        LumenText("Atlas workspace", variant = LumenTextVariant.Label)
                        LumenText("Three members can view this project. Changes are saved on this device.")
                        LumenButton(onClick = { open = false }, intent = LumenButtonIntent.Secondary) { LumenText("Done") }
                    }
                }
                LumenText("Opens next to its button. Tap outside, use Back, or choose Done to dismiss.")
            }
            "Toggle button" -> {
                var pinned by remember { mutableStateOf(false) }
                var starred by remember { mutableStateOf(true) }
                LumenToggleButton("Pin project", pinned, { pinned = it }, icon = LumenIcons.Pin)
                LumenToggleButton("Starred", starred, { starred = it }, icon = LumenIcons.Star)
                LumenToggleButton("Archived", false, {}, icon = LumenIcons.Archive, enabled = false)
                LumenText("Pinned: ${if (pinned) "Yes" else "No"} · Starred: ${if (starred) "Yes" else "No"}")
            }
            "Toggle group" -> {
                var pressed by remember { mutableStateOf(setOf("bold")) }
                LumenToggleGroup("Text formatting", listOf(LumenToggleOption("bold", "Bold"),
                    LumenToggleOption("italic", "Italic", LumenIcons.Italic), LumenToggleOption("underline", "Underline", LumenIcons.Underline)),
                    pressed, { pressed = it })
                LumenText("Selected: ${pressed.joinToString().ifEmpty { "None" }}")
            }
            "Checkbox group" -> {
                var selected by remember { mutableStateOf(setOf("email")) }
                LumenCheckboxGroup("Delivery methods", listOf(LumenSelectionOption("email", "Email", "A daily summary"),
                    LumenSelectionOption("push", "Push notifications"), LumenSelectionOption("sms", "SMS", enabled = false)),
                    selected, { selected = it }, description = "Choose every channel you want to use.", required = true,
                    errorMessage = if (selected.isEmpty()) "Choose at least one delivery method." else null)
            }
            "Checkbox card" -> {
                var checked by remember { mutableStateOf(true) }
                LumenCheckboxCard("Activity summaries", checked, { checked = it }, description = "Receive a digest of your team's updates.",
                    icon = LumenIcons.Bell, modifier = Modifier.fillMaxWidth())
                LumenCheckboxCard("Managed notifications", false, {}, description = "Only your administrator can change this.", enabled = false)
            }
            "Radio card" -> {
                var value by remember { mutableStateOf<String?>("team") }
                LumenRadioCardGroup("Workspace plan", listOf(LumenSelectionCardOption("personal", "Personal", "For individual projects"),
                    LumenSelectionCardOption("team", "Team", "For a shared workspace"), LumenSelectionCardOption("enterprise", "Enterprise", "Contact your administrator", disabled = true)),
                    value, { value = it })
            }
            "Field set" -> {
                var street by remember { mutableStateOf("221B Baker Street") }
                var city by remember { mutableStateOf("London") }
                var postcode by remember { mutableStateOf("") }
                LumenFieldSet(legend = "Delivery address") {
                    LumenTextField(street, { street = it }, "Street")
                    LumenTextField(city, { city = it }, "City", Modifier.lumenFieldSpan(LumenFieldSpan.Half))
                    LumenTextField(postcode, { postcode = it }, "Postcode", Modifier.lumenFieldSpan(LumenFieldSpan.Half))
                }
            }
            "Form section" -> FormSectionExample()
            "Form actions" -> {
                var status by remember { mutableStateOf("Unsaved changes") }
                LumenFormActions(status = status) {
                    LumenButton(onClick = { status = "" }, intent = LumenButtonIntent.Quiet) { LumenText("Reset") }
                    LumenButton(onClick = { status = "Saved" }) { LumenText("Save") }
                }
            }
            "Choice list" -> {
                var speed by remember { mutableStateOf<String?>("standard") }
                var gift by remember { mutableStateOf(false) }
                var receipt by remember { mutableStateOf(true) }
                LumenChoiceList(legend = "Delivery speed") {
                    LumenRadioCardGroup("Delivery speed", listOf(
                        LumenSelectionCardOption("standard", "Standard", "Three to five days"),
                        LumenSelectionCardOption("express", "Express", "The next working day"),
                        LumenSelectionCardOption("pickup", "Pickup", "Not available here", disabled = true)
                    ), speed, { speed = it })
                }
                LumenChoiceList(legend = "Extras") {
                    LumenCheckboxCard("Gift wrap", gift, { gift = it }, description = "Wrapped in recycled paper.")
                    LumenCheckboxCard("Email receipt", receipt, { receipt = it })
                }
            }
            "Tag group" -> {
                var tags by remember { mutableStateOf(listOf(LumenTag("design", "Design"), LumenTag("mobile", "Mobile"), LumenTag("planned", "Planned"))) }
                LumenTagGroup("Project filters", tags, onRemove = { value -> tags = tags.filter { it.value != value } })
                LumenButton(onClick = { tags = listOf(LumenTag("design", "Design"), LumenTag("mobile", "Mobile"), LumenTag("planned", "Planned")) }, intent = LumenButtonIntent.Secondary) { LumenText("Restore filters") }
            }
            "Descriptions" -> LumenDescriptions(listOf(LumenDescriptionItem("Workspace", "Atlas"), LumenDescriptionItem("Plan", "Team"),
                LumenDescriptionItem("Region", "Colombia"), LumenDescriptionItem("Members", "12")), columns = 2, label = "Workspace details")
            "Status dot" -> {
                Row(horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Md), verticalAlignment = Alignment.CenterVertically) {
                    LumenStatusDot(tone = LumenStatusDotTone.Success, pulse = true, label = "Available")
                    LumenText("Available for collaboration")
                }
                Row(horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Md), verticalAlignment = Alignment.CenterVertically) {
                    LumenStatusDot(tone = LumenStatusDotTone.Warning, label = "Sync paused")
                    LumenText("Sync paused")
                }
            }
        }
    }
}

@Composable
private fun FormSectionExample() {
    var look by remember { mutableStateOf(LumenFieldVariant.Filled) }
    var placement by remember { mutableStateOf(LumenLabelPlacement.Inside) }
    var email by remember { mutableStateOf("") }
    var street by remember { mutableStateOf("221B Baker Street") }
    LumenFieldGroup("Field look") {
        LumenPicker(
            label = "Field look",
            options = LumenFieldVariant.entries.map { LumenPickerOption(it, it.name) },
            value = look,
            onValueChange = { look = it },
            modifier = Modifier.fillMaxWidth()
        )
    }
    LumenSegmentedControl(
        label = "Label position",
        options = LumenLabelPlacement.entries.map { LumenSelectionOption(it.name, it.name) },
        value = placement.name,
        onValueChange = { placement = LumenLabelPlacement.valueOf(it) }
    )
    LumenFormAppearance(fieldVariant = look, labelPlacement = placement) {
        LumenFormSection("Contact", description = "We only use this for order updates.") {
            LumenTextField(email, { email = it }, "Email", Modifier.fillMaxWidth(), placeholder = "name@example.com")
        }
        LumenFormSection("Address", showDivider = false) {
            LumenTextField(street, { street = it }, "Street", Modifier.fillMaxWidth())
        }
    }
}
