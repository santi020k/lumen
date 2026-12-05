package com.santi020k.lumen.playground.compose

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.saveable.rememberSaveableStateHolder
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.LocalSoftwareKeyboardController
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import com.santi020k.lumen.LumenBadge
import com.santi020k.lumen.LumenBadgeTone
import com.santi020k.lumen.LumenButton
import com.santi020k.lumen.LumenButtonIntent
import com.santi020k.lumen.LumenEmptyState
import com.santi020k.lumen.LumenGauge
import com.santi020k.lumen.LumenIcon
import com.santi020k.lumen.LumenIconName
import com.santi020k.lumen.LumenListRow
import com.santi020k.lumen.LumenSearchField
import com.santi020k.lumen.LumenSegmentedControl
import com.santi020k.lumen.LumenSelectionOption
import com.santi020k.lumen.LumenSpacing
import com.santi020k.lumen.LumenStat
import com.santi020k.lumen.LumenStatDensity
import com.santi020k.lumen.LumenSurface
import com.santi020k.lumen.LumenSurfacePadding
import com.santi020k.lumen.LumenSurfaceRadius
import com.santi020k.lumen.LumenSurfaceTone
import com.santi020k.lumen.LumenText
import com.santi020k.lumen.LumenTextTone
import com.santi020k.lumen.LumenTextVariant
import com.santi020k.lumen.LumenToggle

internal enum class PlaygroundComponentSection(val label: String) {
    AppUI("App UI"),
    Wearables("Wearables");

    companion object {
        fun fromLaunchValue(value: String): PlaygroundComponentSection =
            entries.firstOrNull { normalizeComponentQuery(it.name) == normalizeComponentQuery(value) } ?: AppUI
    }
}

private enum class WearablePreview(val label: String, val description: String) {
    Action("Action", "One focused action with clear feedback."),
    Progress("Progress", "A clear view of progress toward a goal."),
    Status("Status", "Short feedback that keeps its meaning in text."),
    Metric("Metric", "A readable value with just enough context."),
    ListRow("List row", "A compact summary of a recent activity."),
    ActionRow("Action row", "An action with the whole row as its target."),
    Toggle("Toggle", "A named setting with an explicit on or off state."),
    ValueStepper("Value stepper", "Small adjustments within a clear range.")
}

/** Separate saved compositions preserve each section's filters, focus, scroll and demo values. */
@Composable
internal fun PlaygroundComponentSections(
    darkTheme: Boolean,
    onToggleTheme: () -> Unit,
    initialSection: PlaygroundComponentSection = PlaygroundComponentSection.AppUI,
    appUi: @Composable () -> Unit
) {
    var section by rememberSaveable(initialSection) { mutableStateOf(initialSection) }
    val sectionState = rememberSaveableStateHolder()
    val focusManager = LocalFocusManager.current
    val keyboardController = LocalSoftwareKeyboardController.current

    LumenSurface(
        modifier = Modifier.fillMaxSize(),
        tone = LumenSurfaceTone.Canvas,
        padding = LumenSurfacePadding.None,
        radius = LumenSurfaceRadius.None
    ) {
        Column(Modifier.fillMaxSize().statusBarsPadding()) {
            BoxWithConstraints(Modifier.fillMaxWidth()) {
                val gutter = maxOf(20.dp, (maxWidth - 880.dp) / 2)
                LumenSegmentedControl(
                    label = "Playground section",
                    options = PlaygroundComponentSection.entries.map { LumenSelectionOption(it.name, it.label) },
                    value = section.name,
                    onValueChange = { value ->
                        focusManager.clearFocus()
                        keyboardController?.hide()
                        section = PlaygroundComponentSection.valueOf(value)
                    },
                    // The top-level section switch spans the content column; segments share it equally.
                    modifier = Modifier.padding(horizontal = gutter, vertical = LumenSpacing.Sm).fillMaxWidth(),
                    showLabel = false
                )
            }
            Box(Modifier.weight(1f)) {
                sectionState.SaveableStateProvider(section.name) {
                    when (section) {
                        PlaygroundComponentSection.AppUI -> appUi()
                        PlaygroundComponentSection.Wearables -> PlaygroundWearablePreviews(darkTheme, onToggleTheme)
                    }
                }
            }
        }
    }
}

@Composable
private fun PlaygroundWearablePreviews(darkTheme: Boolean, onToggleTheme: () -> Unit) {
    var query by rememberSaveable { mutableStateOf("") }
    var sessionRunning by rememberSaveable { mutableStateOf(false) }
    var progress by rememberSaveable { mutableIntStateOf(40) }
    var ready by rememberSaveable { mutableStateOf(true) }
    var sessionResumed by rememberSaveable { mutableStateOf(false) }
    var hapticsEnabled by rememberSaveable { mutableStateOf(true) }
    var minutes by rememberSaveable { mutableIntStateOf(25) }
    var focusedPreview by rememberSaveable { mutableStateOf<WearablePreview?>(null) }
    val browseListState = rememberLazyListState()
    val detailListState = rememberLazyListState()
    val focusManager = LocalFocusManager.current
    val keyboardController = LocalSoftwareKeyboardController.current
    val focused = focusedPreview
    val previews = if (focused != null) listOf(focused) else WearablePreview.entries.filter { matchesComponentQuery(it.label, query) }
    BackHandler(enabled = focused != null) { focusedPreview = null }

    PlaygroundPage(listState = if (focused == null) browseListState else detailListState) { layout ->
        item {
            Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
                if (focused != null) {
                    LumenButton(onClick = { focusedPreview = null }, intent = LumenButtonIntent.Quiet) {
                        LumenIcon(LumenIconName.ArrowLeft, contentDescription = null)
                        LumenText("Back to wearables")
                    }
                }
                PlaygroundPageHeader(
                    title = focused?.label ?: "Wearables",
                    description = focused?.description ?: "Explore watch-sized layouts with interactive Lumen app components.",
                    meta = if (focused == null) "8 previews · Wear OS patterns" else "App preview · Wear OS pattern",
                    trailing = { SchemeToggle(darkTheme, onToggleTheme) }
                )
            }
        }
        if (focused == null) item {
            LumenText(
                "These previews run on your phone or tablet. Try rotary input and watch accessibility in the local Wear OS app.",
                tone = LumenTextTone.Soft
            )
        }
        if (focused == null) item {
            LumenSearchField(
                value = query,
                onValueChange = { query = it },
                prompt = "Search wearable previews",
                modifier = Modifier.fillMaxWidth()
            )
        }
        if (previews.isEmpty()) {
            item {
                LumenEmptyState(
                    title = "No wearable previews found",
                    description = "Try Action, Progress, Toggle, or another component name.",
                    actions = {
                        LumenButton(onClick = { query = "" }, intent = LumenButtonIntent.Outline) {
                            LumenText("Reset search")
                        }
                    }
                )
            }
        }
        val columns = if (focused == null && layout.wide) 2 else 1
        items(previews.chunked(columns), key = { it.first().name }) { row ->
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Xl)) {
                row.forEach { preview ->
                    Box(Modifier.weight(1f)) {
                        if (focused == null) {
                            PlaygroundGroup {
                                PlaygroundLinkRow(
                                    title = preview.label,
                                    description = preview.description,
                                    icon = LumenIconName.Watch,
                                    onClick = {
                                        focusManager.clearFocus()
                                        keyboardController?.hide()
                                        detailListState.requestScrollToItem(0)
                                        focusedPreview = preview
                                    }
                                )
                            }
                        } else {
                            WearablePreviewSurface {
                                when (preview) {
                                    WearablePreview.Action -> {
                                        LumenButton(
                                            onClick = { sessionRunning = !sessionRunning },
                                            modifier = Modifier.fillMaxWidth()
                                        ) {
                                            LumenText(if (sessionRunning) "Pause focus" else "Start focus")
                                        }
                                        LumenText(
                                            if (sessionRunning) "Session active" else "Session paused",
                                            variant = LumenTextVariant.Caption,
                                            tone = LumenTextTone.Soft
                                        )
                                    }
                                    WearablePreview.Progress -> {
                                        LumenGauge(label = "Focus progress", value = progress.toFloat(), valueLabel = "$progress%")
                                        LumenButton(
                                            onClick = { progress = if (progress == 100) 0 else progress + 20 },
                                            intent = LumenButtonIntent.Outline,
                                            modifier = Modifier.fillMaxWidth()
                                        ) {
                                            LumenText(if (progress == 100) "Reset progress" else "Advance progress")
                                        }
                                    }
                                    WearablePreview.Status -> {
                                        LumenBadge(
                                            if (ready) "Ready" else "Resting",
                                            tone = if (ready) LumenBadgeTone.Success else LumenBadgeTone.Neutral
                                        )
                                        LumenButton(onClick = { ready = !ready }, intent = LumenButtonIntent.Quiet) {
                                            LumenText("Change status")
                                        }
                                    }
                                    WearablePreview.Metric -> LumenStat(
                                        label = "Move minutes",
                                        value = "24",
                                        detail = "Daily goal · 30 min",
                                        density = LumenStatDensity.Compact,
                                        modifier = Modifier.fillMaxWidth()
                                    )
                                    WearablePreview.ListRow -> LumenListRow(
                                        leading = { LumenIcon(LumenIconName.Footprints, contentDescription = null) }
                                    ) {
                                        Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)) {
                                            LumenText("Morning walk", variant = LumenTextVariant.Label)
                                            LumenText("18 min · Outdoors", variant = LumenTextVariant.Caption, tone = LumenTextTone.Soft)
                                        }
                                    }
                                    WearablePreview.ActionRow -> {
                                        LumenButton(
                                            onClick = { sessionResumed = !sessionResumed },
                                            intent = LumenButtonIntent.Secondary,
                                            modifier = Modifier.fillMaxWidth()
                                        ) {
                                            LumenIcon(LumenIconName.Play, contentDescription = null)
                                            LumenText(if (sessionResumed) "Pause session" else "Resume session")
                                        }
                                        LumenText(
                                            if (sessionResumed) "Session resumed" else "Ready to resume",
                                            variant = LumenTextVariant.Caption,
                                            tone = LumenTextTone.Soft
                                        )
                                    }
                                    WearablePreview.Toggle -> {
                                        LumenToggle(
                                            label = "Haptics",
                                            checked = hapticsEnabled,
                                            onCheckedChange = { hapticsEnabled = it }
                                        )
                                        LumenText("Preview setting only", variant = LumenTextVariant.Caption, tone = LumenTextTone.Soft)
                                    }
                                    WearablePreview.ValueStepper -> {
                                        LumenText("$minutes minutes", variant = LumenTextVariant.Title)
                                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
                                            LumenButton(
                                                onClick = { minutes -= 5 },
                                                enabled = minutes > 5,
                                                intent = LumenButtonIntent.Outline,
                                                modifier = Modifier.weight(1f).semantics { contentDescription = "Decrease minutes" }
                                            ) { LumenText("Less") }
                                            LumenButton(
                                                onClick = { minutes += 5 },
                                                enabled = minutes < 60,
                                                intent = LumenButtonIntent.Outline,
                                                modifier = Modifier.weight(1f).semantics { contentDescription = "Increase minutes" }
                                            ) { LumenText("More") }
                                        }
                                        LumenText("5–60 min · 5 min steps", variant = LumenTextVariant.Caption, tone = LumenTextTone.Soft)
                                    }
                                }
                            }
                        }
                    }
                }
                if (columns == 2 && row.size == 1) Spacer(Modifier.weight(1f))
            }
        }
    }
}

/** A bounded preview expands with larger text instead of clipping content to a device mask. */
@Composable
private fun WearablePreviewSurface(content: @Composable () -> Unit) {
    val previewWidth = (260f * LocalDensity.current.fontScale.coerceAtLeast(1f)).dp
    Box(Modifier.fillMaxWidth(), contentAlignment = Alignment.TopCenter) {
        LumenSurface(
            modifier = Modifier.widthIn(max = previewWidth).fillMaxWidth(),
            tone = LumenSurfaceTone.Muted,
            padding = LumenSurfacePadding.Lg,
            radius = LumenSurfaceRadius.Size3xl
        ) {
            Column(
                modifier = Modifier.fillMaxWidth(),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)
            ) { content() }
        }
    }
}
