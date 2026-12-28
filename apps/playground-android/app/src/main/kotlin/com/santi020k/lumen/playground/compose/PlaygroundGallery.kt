// cspell:words Ajustes vista previa Texto grande Espaciado compacto Comparar estados Siguiente estilo
package com.santi020k.lumen.playground.compose

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.remember
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.Density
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
import com.santi020k.lumen.LumenCheckboxAppearance
import com.santi020k.lumen.LumenRadioAppearance
import com.santi020k.lumen.LumenRadioGroup
import com.santi020k.lumen.LumenRating
import com.santi020k.lumen.LumenRatingAppearance
import com.santi020k.lumen.LumenSectionHeader
import com.santi020k.lumen.LumenSegmentedControlAppearance
import com.santi020k.lumen.LumenSliderAppearance
import com.santi020k.lumen.LumenTabs
import com.santi020k.lumen.LumenTabsAppearance
import com.santi020k.lumen.LumenTextField
import com.santi020k.lumen.LumenTextFieldAppearance
import com.santi020k.lumen.LumenToggleAppearance
import com.santi020k.lumen.LumenToggleGroup
import com.santi020k.lumen.LumenToggleGroupAppearance
import com.santi020k.lumen.LumenToggleOption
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
        PlaygroundGalleryEntry("Toggle group", "Multiple choices"),
        PlaygroundGalleryEntry("Button group", "Related actions in one row")
    ),
    "Forms" to listOf(
        PlaygroundGalleryEntry("Toggle", "A named on or off setting"),
        PlaygroundGalleryEntry("Checkbox", "Independent confirmations"),
        PlaygroundGalleryEntry("Segmented control", "One choice from a few"),
        PlaygroundGalleryEntry("Radio group", "Choose one option"),
        PlaygroundGalleryEntry("Tabs", "Switch content"),
        PlaygroundGalleryEntry("Rating", "Score a sample"),
        PlaygroundGalleryEntry("Text field", "Enter a name"),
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
    showHeading: Boolean,
    compact: Boolean,
    largeText: Boolean,
    onOpenComponent: (String) -> Unit,
    onBrowseCategory: () -> Unit,
    modifier: Modifier = Modifier
) {
    val entries = playgroundGalleryEntries(section.title)
    val remaining = playgroundGalleryRemaining(section.title)
    Column(modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
        if (showHeading) LumenSectionHeader(title = section.title, count = section.names.size.toString())
        Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
            entries.chunked(columns).forEach { row ->
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
                    row.forEach { entry ->
                        Box(Modifier.weight(1f)) {
                            PlaygroundGalleryCard(entry, compact, largeText, onOpen = { onOpenComponent(entry.name) })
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
internal fun GallerySettings(large: Boolean, compact: Boolean, onLarge: (Boolean) -> Unit, onCompact: (Boolean) -> Unit) {
    var expanded by rememberSaveable { mutableStateOf(false) }
    var compare by rememberSaveable { mutableStateOf(false) }
    LumenDisclosure(
        title = tr("Preview settings", "Ajustes de vista previa"), expanded = expanded,
        onExpandedChange = { expanded = it }, variant = LumenDisclosureVariant.Unframed
    ) {
        Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
            LumenToggle(label = tr("Larger text", "Texto grande"), checked = large, onCheckedChange = onLarge)
            LumenToggle(label = tr("Compact spacing", "Espaciado compacto"), checked = compact, onCheckedChange = onCompact)
            LumenToggle(label = tr("Compare states", "Comparar estados"), checked = compare, onCheckedChange = { compare = it })
            if (compare) {
                LumenCheckbox(label = "Default", checked = false, onCheckedChange = {})
                LumenCheckbox(label = "Selected", checked = true, onCheckedChange = {})
                LumenCheckbox(label = "Mixed", checked = false, indeterminate = true, onCheckedChange = {})
                LumenCheckbox(label = "Disabled", checked = false, enabled = false, onCheckedChange = {})
                LumenTextField("demo", {}, label = "Email", errorMessage = "Enter a complete email address.")
                LumenButton(onClick = {}, loading = true, loadingLabel = "Saving changes") { LumenText("Save") }
            }
        }
    }
}

internal fun galleryLooks(name: String): List<String> = when (name) {
    "Checkbox" -> LumenCheckboxAppearance.entries.map { it.name }
    "Toggle" -> LumenToggleAppearance.entries.map { it.name }
    "Radio group" -> LumenRadioAppearance.entries.map { it.name }
    "Toggle group" -> LumenToggleGroupAppearance.entries.map { it.name }
    "Slider" -> LumenSliderAppearance.entries.map { it.name }
    "Tabs" -> LumenTabsAppearance.entries.map { it.name }
    "Segmented control" -> LumenSegmentedControlAppearance.entries.map { it.name }
    "Rating" -> LumenRatingAppearance.entries.map { it.name }
    "Text field" -> LumenTextFieldAppearance.entries.map { it.name }
    else -> emptyList()
}

@Composable
private fun PlaygroundGalleryCard(entry: PlaygroundGalleryEntry, compact: Boolean, largeText: Boolean, onOpen: () -> Unit) {
    val looks = remember(entry.name) { galleryLooks(entry.name) }
    var index by rememberSaveable(entry.name) { mutableIntStateOf(0) }
    val look = looks.getOrNull(index) ?: looks.firstOrNull().orEmpty()
    val density = LocalDensity.current
    LumenCard(modifier = Modifier.fillMaxWidth(), padding = if (compact) LumenSurfacePadding.Sm else LumenSurfacePadding.Md) {
        Column(verticalArrangement = Arrangement.spacedBy(if (compact) LumenSpacing.Xs else LumenSpacing.Sm)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm),
                verticalAlignment = Alignment.Top
            ) {
                Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                    LumenText(entry.name, modifier = Modifier.semantics { heading() }, variant = LumenTextVariant.Label)
                    if (looks.isEmpty()) LumenText(entry.summary, variant = LumenTextVariant.Caption, tone = LumenTextTone.Muted)
                }
                if (looks.isNotEmpty()) {
                    LumenButton(onClick = { index = (index + 1) % looks.size }, intent = LumenButtonIntent.Quiet,
                        size = LumenControlSize.Sm) { LumenText("$look ↻") }
                }
                LumenIconButton(
                    name = LumenIcons.ArrowRight,
                    contentDescription = "Open ${entry.name} demo",
                    onClick = onOpen,
                    intent = LumenButtonIntent.Quiet
                )
            }
            Column(Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
                CompositionLocalProvider(LocalDensity provides if (largeText) Density(density.density, maxOf(1.4f, density.fontScale)) else density) {
                    PlaygroundGalleryExample(entry.name, look)
                }
            }
        }
    }
}

/** A small, live example. State is saved per card so it survives scrolling and recreation. */
@Composable
private fun PlaygroundGalleryExample(name: String, look: String) {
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
            LumenToggle(appearance = LumenToggleAppearance.valueOf(look), label = "Offline sync", checked = enabled, onCheckedChange = { enabled = it }, onLabel = "On", offLabel = "Off")
        }
        "Checkbox" -> {
            var reviewed by rememberSaveable { mutableStateOf(false) }
            LumenCheckbox(appearance = LumenCheckboxAppearance.valueOf(look), label = "Contrast reviewed", checked = reviewed, onCheckedChange = { reviewed = it })
        }
        "Radio group" -> {
            var frequency by rememberSaveable { mutableStateOf("day") }
            LumenRadioGroup(label = "Frequency", options = listOf(LumenSelectionOption("day", "Daily"), LumenSelectionOption("week", "Weekly")),
                value = frequency, onValueChange = { frequency = it }, appearance = LumenRadioAppearance.valueOf(look))
        }
        "Tabs" -> {
            var range by rememberSaveable { mutableStateOf("day") }
            LumenTabs(label = "Range", options = listOf(LumenSelectionOption("day", "Day"), LumenSelectionOption("week", "Week")),
                value = range, onValueChange = { range = it }, appearance = LumenTabsAppearance.valueOf(look)) {
                LumenText(if (it == "day") "3 updates today" else "12 updates this week")
            }
        }
        "Rating" -> {
            var score by rememberSaveable { mutableIntStateOf(4) }
            LumenRating("Sample rating", score, { score = it }, appearance = LumenRatingAppearance.valueOf(look))
        }
        "Text field" -> {
            var text by rememberSaveable { mutableStateOf("") }
            LumenTextField(text, { text = it }, label = "Project name", appearance = LumenTextFieldAppearance.valueOf(look))
        }
        "Toggle group" -> {
            var formats by rememberSaveable { mutableStateOf(listOf("bold")) }
            LumenToggleGroup("Formatting", listOf(LumenToggleOption("bold", "Bold"), LumenToggleOption("italic", "Italic")),
                formats.toSet(), { formats = it.toList() }, appearance = LumenToggleGroupAppearance.valueOf(look))
        }
        "Segmented control" -> {
            var view by rememberSaveable { mutableStateOf("week") }
            LumenSegmentedControl(
                appearance = LumenSegmentedControlAppearance.valueOf(look),
                icons = mapOf("day" to LumenIcons.Sun, "week" to LumenIcons.Calendar, "month" to LumenIcons.Clock),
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
                appearance = LumenSliderAppearance.valueOf(look),
                steps = if (look == "Continuous") 0 else 9,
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
