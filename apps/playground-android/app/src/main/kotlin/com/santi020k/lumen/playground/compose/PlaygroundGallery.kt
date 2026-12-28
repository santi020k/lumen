package com.santi020k.lumen.playground.compose

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import com.santi020k.lumen.LumenAlert
import com.santi020k.lumen.LumenAlertVariant
import com.santi020k.lumen.LumenBadge
import com.santi020k.lumen.LumenBadgeTone
import com.santi020k.lumen.LumenButton
import com.santi020k.lumen.LumenButtonGroup
import com.santi020k.lumen.LumenButtonIntent
import com.santi020k.lumen.LumenCard
import com.santi020k.lumen.LumenCheckbox
import com.santi020k.lumen.LumenChip
import com.santi020k.lumen.LumenControlSize
import com.santi020k.lumen.LumenDisclosure
import com.santi020k.lumen.LumenDisclosureVariant
import com.santi020k.lumen.LumenGauge
import com.santi020k.lumen.LumenIcon
import com.santi020k.lumen.LumenIconButton
import com.santi020k.lumen.LumenIcons
import com.santi020k.lumen.LumenIconSize
import com.santi020k.lumen.LumenMetricTone
import com.santi020k.lumen.LumenProgress
import com.santi020k.lumen.LumenSegmentedControl
import com.santi020k.lumen.LumenSelectionOption
import com.santi020k.lumen.LumenSlider
import com.santi020k.lumen.LumenSparkline
import com.santi020k.lumen.LumenSpacing
import com.santi020k.lumen.LumenSpinner
import com.santi020k.lumen.LumenStat
import com.santi020k.lumen.LumenStatDensity
import com.santi020k.lumen.LumenSurfacePadding
import com.santi020k.lumen.LumenText
import com.santi020k.lumen.LumenTextTone
import com.santi020k.lumen.LumenTextVariant
import com.santi020k.lumen.LumenToggle

/** How the Library browses the catalog: live examples first, or every component as a list. */
internal enum class PlaygroundCatalogView(val label: String) {
    List("List"),
    Gallery("Gallery");

    companion object {
        fun fromSaved(value: String): PlaygroundCatalogView = entries.firstOrNull { it.name == value } ?: List
    }
}

/** One live, interactive gallery card for a catalog component. */
internal data class PlaygroundGalleryEntry(val name: String, val summary: String)

/**
 * Curated live examples by category. Each name must exist in the generated catalog; the
 * gallery skips any that do not, so a catalog change never shows a stale card.
 * Gallery examples avoid editable text so the Library keeps exactly one search field.
 */
private val galleryCuration: Map<String, List<PlaygroundGalleryEntry>> = mapOf(
    "Foundations" to listOf(
        PlaygroundGalleryEntry("Icon button", "Labeled icon actions with a touch target"),
        PlaygroundGalleryEntry("Text", "Theme typography in every tone")
    ),
    "Actions" to listOf(
        PlaygroundGalleryEntry("Button", "Intents, sizes and loading"),
        PlaygroundGalleryEntry("Chip", "Selectable filters"),
        PlaygroundGalleryEntry("Button group", "Related actions in one row")
    ),
    "Forms" to listOf(
        PlaygroundGalleryEntry("Toggle", "A named on or off setting"),
        PlaygroundGalleryEntry("Checkbox", "Independent confirmations"),
        PlaygroundGalleryEntry("Segmented control", "One choice from a few"),
        PlaygroundGalleryEntry("Slider", "A value within a range")
    ),
    "Feedback" to listOf(
        PlaygroundGalleryEntry("Progress", "Determinate progress"),
        PlaygroundGalleryEntry("Badge", "Short status labels"),
        PlaygroundGalleryEntry("Alert", "Inline outcomes"),
        PlaygroundGalleryEntry("Spinner", "Indeterminate loading")
    ),
    "Data" to listOf(
        PlaygroundGalleryEntry("Stat", "A metric with context"),
        PlaygroundGalleryEntry("Gauge", "A value toward a goal"),
        PlaygroundGalleryEntry("Sparkline", "A compact trend"),
        PlaygroundGalleryEntry("Disclosure", "Expandable detail")
    )
)

/** Gallery cards for one catalog [category], limited to components the live catalog contains. */
internal fun playgroundGalleryEntries(category: String): List<PlaygroundGalleryEntry> {
    val names = playgroundSections.firstOrNull { it.title == category }?.names ?: return emptyList()
    return galleryCuration[category].orEmpty().filter { it.name in names }
}

/** Catalog components in [category] that have no gallery card yet; the full list holds them. */
internal fun playgroundGalleryRemaining(category: String): Int {
    val total = playgroundSections.firstOrNull { it.title == category }?.names?.size ?: return 0
    return total - playgroundGalleryEntries(category).size
}

/** A category's gallery: live cards in [columns], then a link to the category's full list. */
@Composable
internal fun PlaygroundGallerySection(
    section: PlaygroundSection,
    columns: Int,
    onOpenComponent: (String) -> Unit,
    onBrowseCategory: () -> Unit,
    modifier: Modifier = Modifier
) {
    val entries = playgroundGalleryEntries(section.title)
    val remaining = playgroundGalleryRemaining(section.title)
    PlaygroundOpenSection(
        title = section.title,
        subtitle = section.description,
        count = section.names.size.toString(),
        modifier = modifier
    ) {
        Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
            entries.chunked(columns).forEach { row ->
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
                    row.forEach { entry ->
                        Box(Modifier.weight(1f)) {
                            PlaygroundGalleryCard(entry, onOpen = { onOpenComponent(entry.name) })
                        }
                    }
                    repeat(columns - row.size) { Spacer(Modifier.weight(1f)) }
                }
            }
            if (remaining > 0) {
                PlaygroundGroup {
                    PlaygroundLinkRow(
                        title = if (entries.isEmpty()) {
                            "Browse ${section.names.size} ${section.title} components"
                        } else {
                            "$remaining more in ${section.title}"
                        },
                        description = "Open the full list with a demo for each",
                        icon = catalogCategoryIcon(section.title),
                        onClick = onBrowseCategory
                    )
                }
            }
        }
    }
}

@Composable
private fun PlaygroundGalleryCard(entry: PlaygroundGalleryEntry, onOpen: () -> Unit) {
    LumenCard(modifier = Modifier.fillMaxWidth(), padding = LumenSurfacePadding.Lg) {
        Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm),
                verticalAlignment = Alignment.Top
            ) {
                Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                    LumenText(entry.name, modifier = Modifier.semantics { heading() }, variant = LumenTextVariant.Label)
                    LumenText(entry.summary, variant = LumenTextVariant.Caption, tone = LumenTextTone.Muted)
                }
                LumenIconButton(
                    name = LumenIcons.ArrowRight,
                    contentDescription = "Open ${entry.name} demo",
                    onClick = onOpen,
                    intent = LumenButtonIntent.Quiet
                )
            }
            Column(Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
                PlaygroundGalleryExample(entry.name)
            }
        }
    }
}

/** A small, live example. State is saved per card so it survives scrolling and recreation. */
@Composable
private fun PlaygroundGalleryExample(name: String) {
    when (name) {
        "Icon button" -> {
            var liked by rememberSaveable { mutableStateOf(false) }
            Row(horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm), verticalAlignment = Alignment.CenterVertically) {
                LumenIconButton(
                    name = if (liked) LumenIcons.CircleCheck else LumenIcons.Check,
                    contentDescription = if (liked) "Marked complete" else "Mark complete",
                    onClick = { liked = !liked },
                    intent = if (liked) LumenButtonIntent.Primary else LumenButtonIntent.Secondary
                )
                LumenText(if (liked) "Complete" else "Not complete", tone = LumenTextTone.Soft)
            }
        }
        "Text" -> Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)) {
            LumenText("Heading", variant = LumenTextVariant.Title)
            LumenText("Body copy reads in the soft tone.", tone = LumenTextTone.Soft)
            LumenText("Caption · muted", variant = LumenTextVariant.Caption, tone = LumenTextTone.Muted)
        }
        "Button" -> {
            var loading by rememberSaveable { mutableStateOf(false) }
            FlowRow(horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm), verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
                LumenButton(onClick = { loading = !loading }, loading = loading, loadingLabel = "Publishing", size = LumenControlSize.Sm) {
                    LumenText("Publish")
                }
                if (loading) {
                    LumenButton(onClick = { loading = false }, intent = LumenButtonIntent.Secondary, size = LumenControlSize.Sm) {
                        LumenText("Stop")
                    }
                }
            }
        }
        "Chip" -> {
            var selected by rememberSaveable { mutableStateOf("Design") }
            FlowRow(horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm), verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
                for (label in listOf("Design", "Review", "Ship")) {
                    LumenChip(label = label, selected = label == selected, onClick = { selected = label })
                }
            }
        }
        "Button group" -> {
            var choice by rememberSaveable { mutableStateOf("") }
            LumenButtonGroup {
                LumenButton(onClick = { choice = "Approved" }, size = LumenControlSize.Sm) { LumenText("Approve") }
                LumenButton(onClick = { choice = "Changes requested" }, intent = LumenButtonIntent.Secondary, size = LumenControlSize.Sm) {
                    LumenText("Request changes")
                }
            }
            if (choice.isNotEmpty()) LumenText(choice, variant = LumenTextVariant.Caption, tone = LumenTextTone.Muted)
        }
        "Toggle" -> {
            var enabled by rememberSaveable { mutableStateOf(true) }
            LumenToggle(label = "Offline sync", checked = enabled, onCheckedChange = { enabled = it }, onLabel = "On", offLabel = "Off")
        }
        "Checkbox" -> {
            var reviewed by rememberSaveable { mutableStateOf(false) }
            LumenCheckbox(label = "Contrast reviewed", checked = reviewed, onCheckedChange = { reviewed = it })
        }
        "Segmented control" -> {
            var view by rememberSaveable { mutableStateOf("week") }
            LumenSegmentedControl(
                label = "Range",
                options = listOf(LumenSelectionOption("day", "Day"), LumenSelectionOption("week", "Week"), LumenSelectionOption("month", "Month")),
                value = view,
                onValueChange = { view = it },
                showLabel = false
            )
        }
        "Slider" -> {
            var volume by rememberSaveable { mutableFloatStateOf(60f) }
            LumenSlider(
                label = "Volume",
                value = volume,
                onValueChange = { volume = it },
                valueRange = 0f..100f,
                steps = 9,
                valueLabel = "${volume.toInt()}%"
            )
        }
        "Progress" -> {
            var value by rememberSaveable { mutableIntStateOf(40) }
            LumenProgress(value = value.toFloat(), label = "Upload progress")
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                LumenText("$value%", modifier = Modifier.weight(1f), variant = LumenTextVariant.Caption, tone = LumenTextTone.Muted)
                LumenButton(
                    onClick = { value = if (value >= 100) 0 else value + 20 },
                    intent = LumenButtonIntent.Quiet,
                    size = LumenControlSize.Sm
                ) { LumenText(if (value >= 100) "Restart" else "Advance") }
            }
        }
        "Badge" -> FlowRow(horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm), verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
            LumenBadge("Live", tone = LumenBadgeTone.Success)
            LumenBadge("Beta", tone = LumenBadgeTone.Accent)
            LumenBadge("Draft", tone = LumenBadgeTone.Neutral)
        }
        "Alert" -> {
            var resolved by rememberSaveable { mutableStateOf(false) }
            LumenAlert(
                modifier = Modifier.fillMaxWidth(),
                variant = if (resolved) LumenAlertVariant.Success else LumenAlertVariant.Destructive
            ) {
                LumenText(if (resolved) "Sync restored" else "Sync failed", tone = LumenTextTone.Soft)
            }
            LumenButton(onClick = { resolved = !resolved }, intent = LumenButtonIntent.Quiet, size = LumenControlSize.Sm) {
                LumenText(if (resolved) "Show failure" else "Resolve")
            }
        }
        "Spinner" -> Row(horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm), verticalAlignment = Alignment.CenterVertically) {
            LumenSpinner(label = "Loading example")
            LumenText("Fetching local data", tone = LumenTextTone.Soft)
        }
        "Stat" -> LumenStat(
            label = "Weekly sessions",
            value = "18",
            modifier = Modifier.fillMaxWidth(),
            detail = "4 more than last week",
            density = LumenStatDensity.Compact,
            tone = LumenMetricTone.Success
        )
        "Gauge" -> {
            var goal by rememberSaveable { mutableIntStateOf(70) }
            Row(horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Md), verticalAlignment = Alignment.CenterVertically) {
                LumenGauge(label = "Daily goal", value = goal.toFloat(), valueLabel = "$goal%")
                LumenButton(
                    onClick = { goal = if (goal >= 100) 10 else goal + 10 },
                    intent = LumenButtonIntent.Secondary,
                    size = LumenControlSize.Sm
                ) { LumenText(if (goal >= 100) "Reset goal" else "Add 10%") }
            }
        }
        "Sparkline" -> LumenSparkline(
            values = listOf(4.0, 6.0, 5.0, 8.0, 7.0, 10.0, 9.0),
            label = "Sessions over the last seven days",
            modifier = Modifier.fillMaxWidth().height(48.dp),
            area = true
        )
        "Disclosure" -> {
            var expanded by rememberSaveable { mutableStateOf(false) }
            LumenDisclosure(
                title = "Release notes",
                expanded = expanded,
                onExpandedChange = { expanded = it },
                variant = LumenDisclosureVariant.Unframed
            ) {
                LumenText("Gallery cards keep their own state while you browse.", tone = LumenTextTone.Soft)
            }
        }
        else -> LumenIcon(catalogCategoryIcon(name), contentDescription = null, size = LumenIconSize.Lg)
    }
}
