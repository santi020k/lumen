package com.santi020k.lumen.playground.compose

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.santi020k.lumen.*

internal val workflowExampleNames = setOf(
    "Input group", "Character count", "Error summary", "Filter bar", "Selection bar", "Attachment", "Attachment list",
    "Floating badge", "Stat group", "Steps", "Speed dial"
)

private val workflowFiles = listOf(
    "guidelines" to "Brand guidelines.pdf",
    "logo" to "Logo pack.zip",
    "notes" to "Interview notes.md",
    "roadmap" to "Roadmap.key"
)

@Composable
internal fun WorkflowParityExample(name: String) {
    Column(Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(LumenSpacing.Lg)) {
        when (name) {
            "Input group" -> InputGroupExample()
            "Character count" -> CharacterCountExample()
            "Error summary" -> ErrorSummaryExample()
            "Filter bar" -> FilterBarExample()
            "Selection bar" -> SelectionBarExample()
            "Attachment" -> AttachmentExample()
            "Attachment list" -> AttachmentListExample()
            "Floating badge" -> FloatingBadgeExample()
            "Stat group" -> StatGroupExample()
            "Steps" -> StepsExample()
            "Speed dial" -> SpeedDialExample()
        }
    }
}

@Composable
private fun InputGroupExample() {
    var site by remember { mutableStateOf("lumen") }
    var amount by remember { mutableStateOf("") }
    var username by remember { mutableStateOf("ana gomez") }
    LumenFieldGroup("Website") {
        LumenInputGroup(site, { site = it }, label = "Website", modifier = Modifier.fillMaxWidth(), leadingText = "https://", trailingText = ".com")
    }
    LumenFieldGroup("Amount") {
        LumenInputGroup(amount, { amount = it }, label = "Amount", modifier = Modifier.fillMaxWidth(), placeholder = "0.00",
            leading = { LumenIcon(LumenIconName.DollarSign, size = LumenIconSize.Sm) }, trailingText = "USD",
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal))
    }
    LumenFieldGroup("Invite link") {
        LumenInputGroup("lumen.santi020k.com/join/atlas", {}, label = "Invite link", modifier = Modifier.fillMaxWidth(), readOnly = true,
            leading = { LumenIcon(LumenIconName.Link, size = LumenIconSize.Sm) },
            trailing = { LumenIconButton(LumenIconName.Copy, "Copy invite link", onClick = {}, size = LumenControlSize.Sm) })
    }
    LumenFieldGroup("Username", errorMessage = if (' ' in username) "Use letters, numbers, and dashes only." else null) {
        LumenInputGroup(username, { username = it }, label = "Username", modifier = Modifier.fillMaxWidth(), leading = {
            LumenIcon(LumenIconName.AtSign, size = LumenIconSize.Sm)
        }, invalid = ' ' in username, invalidLabel = "Use letters, numbers, and dashes only.")
    }
}

@Composable
private fun CharacterCountExample() {
    var name by remember { mutableStateOf("Ana Lee") }
    var bio by remember { mutableStateOf("Designing calm, accessible interfaces for teams that ship every week.") }
    var title by remember { mutableStateOf("Quarterly planning notes for the design systems team") }
    Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)) {
        LumenTextField(name, { name = it }, label = "Display name", modifier = Modifier.fillMaxWidth())
        LumenCharacterCount(name, 32)
    }
    Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)) {
        LumenTextarea(bio, { bio = it }, label = "Bio", minLines = 3)
        LumenCharacterCount(bio, 80)
    }
    Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)) {
        LumenTextField(title, { title = it }, label = "Post title", modifier = Modifier.fillMaxWidth(), error = title.length > 40)
        LumenCharacterCount(title, 40)
    }
}

@Composable
private fun ErrorSummaryExample() {
    var email by remember { mutableStateOf("") }
    var checked by remember { mutableStateOf(true) }
    val emailFocus = remember { FocusRequester() }
    val errors = if (!checked) emptyList() else buildList {
        if (email.isBlank()) add(LumenFieldError("email", "Enter an email address"))
        add(LumenFieldError("plan", "Choose a plan before you continue", focusable = false))
    }
    LumenErrorSummary(errors, formErrors = if (checked) listOf("We couldn't save your workspace.") else emptyList(),
        onSelectError = { if (it.name == "email") emailFocus.requestFocus() })
    LumenTextField(email, { email = it }, label = "Email", modifier = Modifier.fillMaxWidth().focusRequester(emailFocus),
        errorMessage = if (checked && email.isBlank()) "Enter an email address" else null)
    LumenButton(onClick = { checked = !checked }, intent = LumenButtonIntent.Secondary) {
        LumenText(if (checked) "Clear errors" else "Check again")
    }
}

@Composable
private fun FilterBarExample() {
    var query by remember { mutableStateOf("") }
    var status by remember { mutableStateOf("open") }
    var pending by remember { mutableStateOf(false) }
    var filters by remember {
        mutableStateOf(listOf(LumenActiveFilter("status", "Status", "Open"), LumenActiveFilter("owner", "Owner", "Ana"), LumenActiveFilter("label", "Label", "Design")))
    }
    LumenFilterBar(
        filters = filters,
        onRemoveFilter = { id -> filters = filters.filter { it.id != id } },
        onReset = { filters = emptyList() },
        resultLabel = "${8 + filters.size * 4} results",
        pending = pending
    ) {
        LumenSearchField(query, { query = it }, prompt = "Search issues")
        LumenSegmentedControl("Status", listOf(LumenSelectionOption("open", "Open"), LumenSelectionOption("closed", "Closed")),
            status, { status = it }, showLabel = false)
    }
    LumenToggle("Saving filters", pending, { pending = it }, description = "Removal and reset wait while filters save.")
}

@Composable
private fun SelectionBarExample() {
    var selected by remember { mutableStateOf(setOf("guidelines", "logo", "notes")) }
    workflowFiles.forEach { (id, file) ->
        LumenCheckbox(file, id in selected, { checked -> selected = if (checked) selected + id else selected - id })
    }
    LumenSelectionBar(selected.size, onClear = { selected = emptySet() }) {
        LumenButton(onClick = {}, intent = LumenButtonIntent.Secondary, size = LumenControlSize.Sm) { LumenText("Archive") }
        LumenButton(onClick = { selected = emptySet() }, intent = LumenButtonIntent.Danger, size = LumenControlSize.Sm) { LumenText("Delete") }
    }
    LumenText("The host pins the bar above the bottom safe area; it hides when nothing is selected.", tone = LumenTextTone.Soft)
}

@Composable
private fun AttachmentExample() {
    var opened by remember { mutableStateOf("None") }
    LumenAttachment("Quarterly report.pdf", meta = "2.4 MB · PDF", icon = LumenIconName.FileText, onClick = { opened = "Quarterly report.pdf" },
        trailing = { LumenIconButton(LumenIconName.Download, "Download Quarterly report.pdf", onClick = {}, size = LumenControlSize.Sm) })
    LumenAttachment("Product screenshot.png", meta = "Uploading · 68%", icon = LumenIconName.FileImage, busy = true,
        trailing = { LumenIconButton(LumenIconName.X, "Cancel upload", onClick = {}, size = LumenControlSize.Sm) })
    LumenAttachment("Meeting notes.txt", meta = "4 KB · Text")
    LumenText("Opened: $opened", tone = LumenTextTone.Soft)
}

@Composable
private fun AttachmentListExample() {
    var files by remember { mutableStateOf(workflowFiles.take(3)) }
    LumenAttachmentList("Project files") {
        files.forEach { (id, file) ->
            key(id) {
                LumenAttachment(
                    file,
                    meta = when (id) { "guidelines" -> "8.1 MB · PDF"; "logo" -> "Uploading · 40%"; else -> "12 KB · Markdown" },
                    icon = when (id) { "guidelines" -> LumenIconName.FileText; "logo" -> LumenIconName.FileArchive; else -> LumenIconName.File },
                    busy = id == "logo",
                    trailing = { LumenIconButton(LumenIconName.X, "Remove $file", onClick = { files = files.filter { it.first != id } }, size = LumenControlSize.Sm) }
                )
            }
        }
    }
    if (files.size < 3) {
        LumenButton(onClick = { files = workflowFiles.take(3) }, intent = LumenButtonIntent.Secondary) { LumenText("Restore files") }
    }
}

@Composable
private fun FloatingBadgeExample() {
    var unread by remember { mutableIntStateOf(3) }
    Row(Modifier.padding(top = LumenSpacing.Sm, end = LumenSpacing.Sm), horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Xl),
        verticalAlignment = Alignment.CenterVertically) {
        LumenFloatingBadge(unread) {
            LumenIconButton(LumenIconName.Bell, "Notifications, $unread unread", onClick = { unread = 0 }, intent = LumenButtonIntent.Outline)
        }
        LumenFloatingBadge(128) {
            LumenIconButton(LumenIconName.Mail, "Inbox, more than 99 unread", onClick = {}, intent = LumenButtonIntent.Outline)
        }
        LumenFloatingBadge(0, showZero = true) { LumenAvatar(fallback = "AL", label = "Ana Lee, no new messages") }
    }
    LumenButton(onClick = { unread += 1 }, intent = LumenButtonIntent.Secondary) { LumenText("Add notification") }
}

@Composable
private fun StatGroupExample() {
    LumenStatGroup("Store performance") {
        LumenStat("Revenue", "$48.2K", trend = LumenStatTrend("12%", LumenStatTrendDirection.Up, LumenMetricTone.Success))
        LumenStat("Orders", "1,204")
        LumenStat("Refund rate", "1.4%", trend = LumenStatTrend("0.3%", LumenStatTrendDirection.Down, LumenMetricTone.Success))
        LumenStat("Visitors", "18.4K")
    }
    LumenStatGroup("Support", dividers = true) {
        LumenStat("Open tickets", "32", density = LumenStatDensity.Compact)
        LumenStat("Median reply", "1h 12m", density = LumenStatDensity.Compact)
        LumenStat("Satisfaction", "96%", density = LumenStatDensity.Compact)
        LumenStat("Escalations", "3", density = LumenStatDensity.Compact)
    }
}

@Composable
private fun StepsExample() {
    LumenSteps(
        listOf(
            LumenStepsItem("Install the package", "Add com.santi020k:lumen-compose to your app module."),
            LumenStepsItem("Wrap your app", "Call LumenTheme at the root of your content."),
            LumenStepsItem("Compose your screens", "Build every screen from Lumen components and tokens.")
        ),
        layout = LumenStepsLayout.Rail
    )
}

@Composable
private fun SpeedDialExample() {
    // Start open so the demo and its catalog capture show the actions deterministically.
    var open by remember { mutableStateOf(true) }
    var last by remember { mutableStateOf("None") }
    Box(Modifier.fillMaxWidth().height(260.dp), contentAlignment = Alignment.BottomEnd) {
        LumenSpeedDial(
            actions = listOf(
                LumenSpeedDialAction("New note", LumenIconName.Pencil, "note"),
                LumenSpeedDialAction("Upload file", LumenIconName.Upload, "upload"),
                LumenSpeedDialAction("Invite people", LumenIconName.UserPlus, "invite")
            ),
            onAction = { last = it },
            label = "Create",
            expanded = open,
            onExpandedChange = { open = it }
        )
    }
    LumenText("Last action: $last", tone = LumenTextTone.Soft)
}
