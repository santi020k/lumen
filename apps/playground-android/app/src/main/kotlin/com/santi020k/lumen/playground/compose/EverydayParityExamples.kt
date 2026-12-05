package com.santi020k.lumen.playground.compose

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import com.santi020k.lumen.*

internal val everydayExampleNames = setOf("Accordion", "Popover", "Toggle button", "Toggle group", "Checkbox group", "Checkbox card", "Radio card", "Tag group", "Descriptions", "Status dot")

@Composable
internal fun EverydayParityExample(name: String) {
    Column(Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
        when (name) {
            "Accordion" -> {
                var expanded by remember { mutableStateOf(setOf("account")) }
                var variant by remember { mutableStateOf(LumenAccordionVariant.Default) }
                LumenAccordion(listOf(
                    LumenAccordionItem("account", "Account details", "Your workspace profile"),
                    LumenAccordionItem("billing", "Billing and invoices"),
                    LumenAccordionItem("locked", "Managed by your organization", disabled = true)
                ), expanded, { expanded = it }, variant = variant) { item ->
                    LumenText(if (item.value == "account") "Update your display name and contact preferences in Settings." else "Your next invoice is available at the start of each month.")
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
                LumenToggleButton("Pin project", pinned, { pinned = it }, icon = LumenIconName.Pin)
                LumenToggleButton("Starred", starred, { starred = it }, icon = LumenIconName.Star)
                LumenToggleButton("Archived", false, {}, icon = LumenIconName.Archive, disabled = true)
                LumenText("Pinned: ${if (pinned) "Yes" else "No"} · Starred: ${if (starred) "Yes" else "No"}")
            }
            "Toggle group" -> {
                var pressed by remember { mutableStateOf(setOf("bold")) }
                LumenToggleGroup("Text formatting", listOf(LumenToggleOption("bold", "Bold"),
                    LumenToggleOption("italic", "Italic", LumenIconName.Italic), LumenToggleOption("underline", "Underline", LumenIconName.Underline)),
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
                    icon = LumenIconName.Bell, modifier = Modifier.fillMaxWidth())
                LumenCheckboxCard("Managed notifications", false, {}, description = "Only your administrator can change this.", disabled = true)
            }
            "Radio card" -> {
                var value by remember { mutableStateOf<String?>("team") }
                LumenRadioCardGroup("Workspace plan", listOf(LumenSelectionCardOption("personal", "Personal", "For individual projects"),
                    LumenSelectionCardOption("team", "Team", "For a shared workspace"), LumenSelectionCardOption("enterprise", "Enterprise", "Contact your administrator", disabled = true)),
                    value, { value = it })
            }
            "Tag group" -> {
                var tags by remember { mutableStateOf(listOf(LumenTag("design", "Design"), LumenTag("mobile", "Mobile"), LumenTag("planned", "Planned"))) }
                LumenTagGroup("Project filters", tags, onRemove = { value -> tags = tags.filter { it.value != value } })
                LumenButton(onClick = { tags = listOf(LumenTag("design", "Design"), LumenTag("mobile", "Mobile"), LumenTag("planned", "Planned")) }, intent = LumenButtonIntent.Secondary) { LumenText("Restore filters") }
            }
            "Descriptions" -> LumenDescriptions(listOf(LumenDescriptionItem("Workspace", "Atlas"), LumenDescriptionItem("Plan", "Team"),
                LumenDescriptionItem("Region", "Colombia"), LumenDescriptionItem("Billing", "Monthly")), columns = 2, label = "Workspace details")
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
