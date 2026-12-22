package com.santi020k.lumen.playground.compose

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.santi020k.lumen.LumenBadge
import com.santi020k.lumen.LumenBadgeTone
import com.santi020k.lumen.LumenButton
import com.santi020k.lumen.LumenButtonIntent
import com.santi020k.lumen.LumenCard
import com.santi020k.lumen.LumenCardVariant
import com.santi020k.lumen.LumenCheckbox
import com.santi020k.lumen.LumenDivider
import com.santi020k.lumen.LumenIcon
import com.santi020k.lumen.LumenIconResource
import com.santi020k.lumen.LumenIcons
import com.santi020k.lumen.LumenIconSize
import com.santi020k.lumen.LumenProgress
import com.santi020k.lumen.LumenSpacing
import com.santi020k.lumen.LumenSurfacePadding
import com.santi020k.lumen.LumenSurfaceRadius
import com.santi020k.lumen.LumenText
import com.santi020k.lumen.LumenTextField
import com.santi020k.lumen.LumenTextTone
import com.santi020k.lumen.LumenTextVariant

private data class HomeExampleLink(
    val pattern: ExamplePattern,
    val description: String,
    val icon: LumenIconResource
)

private val homeExampleLinks = listOf(
    HomeExampleLink(ExamplePattern.Release, "Checklist, validation and review states", LumenIcons.BadgeCheck),
    HomeExampleLink(ExamplePattern.Health, "Catalog distribution and outcome states", LumenIcons.ChartLine),
    HomeExampleLink(ExamplePattern.Profile, "Fields, preferences and saved feedback", LumenIcons.CircleUser),
    HomeExampleLink(ExamplePattern.Workspace, "200 records with list, detail and editing", LumenIcons.LayoutDashboard),
    HomeExampleLink(ExamplePattern.Motion, "Expansion, save feedback and sheets", LumenIcons.Sparkles)
)

internal fun catalogCategoryIcon(category: String): LumenIconResource = when (category) {
    "Foundations" -> LumenIcons.Palette
    "Actions" -> LumenIcons.MousePointerClick
    "Forms" -> LumenIcons.TextCursorInput
    "Feedback" -> LumenIcons.Bell
    "Data" -> LumenIcons.ChartColumn
    "AI" -> LumenIcons.Sparkles
    "Navigation" -> LumenIcons.Compass
    else -> LumenIcons.Blocks
}

@Composable
internal fun HomeScreen(
    catalog: List<CatalogCategorySummary>,
    themePreset: PlaygroundThemePreset,
    onThemePresetChange: (PlaygroundThemePreset) -> Unit,
    onOpenComponents: (category: String?) -> Unit,
    onOpenExample: (ExamplePattern) -> Unit
) {
    var projectName by rememberSaveable { mutableStateOf("Weekend project") }
    var reviewed by rememberSaveable { mutableStateOf(false) }
    val preview: @Composable () -> Unit = {
        HomeComponentPreview(
            projectName, { projectName = it }, reviewed, { reviewed = it },
            onOpenExample = { onOpenExample(ExamplePattern.Release) }
        )
    }
    PlaygroundPage { layout ->
        item { HomeHeader() }
        if (layout.wide) {
            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(32.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Box(modifier = Modifier.weight(1f)) {
                        HomeHero(
                            onBrowse = { onOpenComponents(null) },
                            onOpenExamples = { onOpenExample(ExamplePattern.Release) }
                        )
                    }
                    Box(modifier = Modifier.weight(1f)) {
                        preview()
                    }
                }
            }
        } else {
            item {
                HomeHero(
                    onBrowse = { onOpenComponents(null) },
                    onOpenExamples = { onOpenExample(ExamplePattern.Release) }
                )
            }
            item { preview() }
        }
        item {
            PlaygroundOpenSection(
                title = "Try a theme",
                subtitle = "${themePreset.label} · ${themePreset.description}"
            ) {
                if (layout.wide) {
                    ThemeSwatchGrid(themePreset, onThemePresetChange)
                } else {
                    ThemeSwatchRow(themePreset, onThemePresetChange, gutter = layout.gutter)
                }
            }
        }
        if (layout.wide) {
            item {
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(32.dp)) {
                    CategorySection(catalog, onOpenComponents, Modifier.weight(1f))
                    ExampleSection(onOpenExample, Modifier.weight(1f))
                }
            }
        } else {
            item { CategorySection(catalog, onOpenComponents) }
            item { ExampleSection(onOpenExample) }
        }
        item {
            Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Lg)) {
                LumenDivider()
                PlaygroundFooter()
            }
        }
    }
}

@Composable
private fun HomeHeader() {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Md),
        verticalAlignment = Alignment.CenterVertically
    ) {
        PlaygroundMark(size = 32.dp)
        LumenText("Lumen Playground", modifier = Modifier.weight(1f), variant = LumenTextVariant.Label)
        LumenBadge("Lumen ${playgroundLumenVersion.substringBefore('.')}", tone = LumenBadgeTone.Neutral)
    }
}

@Composable
private fun HomeHero(onBrowse: () -> Unit, onOpenExamples: () -> Unit) {
    Column(modifier = Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
        PlaygroundDisplayTitle("Explore Lumen", hero = true)
        LumenText(
            "Native components for Android. Try them, make them yours.",
            tone = LumenTextTone.Soft
        )
        FlowRow(
            modifier = Modifier.padding(top = LumenSpacing.Sm),
            horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm),
            verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)
        ) {
            LumenButton(onClick = onBrowse) { Text("Browse components") }
            LumenButton(onClick = onOpenExamples, intent = LumenButtonIntent.Secondary) { Text("Open examples") }
        }
    }
}

/** A small working composition that introduces the controls before catalog navigation. */
@Composable
internal fun HomeComponentPreview(
    projectName: String,
    onProjectNameChange: (String) -> Unit,
    reviewed: Boolean,
    onReviewedChange: (Boolean) -> Unit,
    onOpenExample: () -> Unit
) {
    val completeSteps = (if (projectName.isNotBlank()) 1 else 0) + (if (reviewed) 1 else 0)
    val ready = completeSteps == 2
    LumenCard(modifier = Modifier.fillMaxWidth(), padding = LumenSurfacePadding.Lg) {
        Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
            FlowRow(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Md),
                verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)
            ) {
                LumenText("Make something great", variant = LumenTextVariant.Title)
                LumenBadge(if (ready) "Ready" else "In progress", tone = if (ready) LumenBadgeTone.Success else LumenBadgeTone.Neutral)
            }
            LumenTextField(
                value = projectName,
                onValueChange = onProjectNameChange,
                label = "Project name",
                modifier = Modifier.fillMaxWidth(),
                error = projectName.isBlank(),
                errorMessage = if (projectName.isBlank()) "Give your project a name." else null
            )
            LumenCheckbox(
                label = "Ready for a first look",
                checked = reviewed,
                onCheckedChange = onReviewedChange
            )
            LumenProgress(value = completeSteps.toFloat(), max = 2f, label = "Project readiness")
            FlowRow(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Md),
                verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)
            ) {
                LumenText("$completeSteps of 2 steps complete", variant = LumenTextVariant.Caption, tone = LumenTextTone.Muted)
                LumenButton(onClick = onOpenExample, intent = LumenButtonIntent.Quiet) {
                    Text("Open example")
                    LumenIcon(LumenIcons.ArrowUpRight, contentDescription = null)
                }
            }
        }
    }
}

@Composable
private fun CategorySection(
    catalog: List<CatalogCategorySummary>,
    onOpenComponents: (category: String?) -> Unit,
    modifier: Modifier = Modifier
) {
    PlaygroundOpenSection(
        title = "Browse by category",
        modifier = modifier,
        subtitle = "Find a building block for your next screen."
    ) {
        BoxWithConstraints(modifier = Modifier.fillMaxWidth()) {
            val columns = if (maxWidth >= 520.dp) 3 else 2
            Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
                catalog.chunked(columns).forEach { row ->
                    Row(
                        modifier = Modifier.fillMaxWidth().height(IntrinsicSize.Min),
                        horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)
                    ) {
                        row.forEach { category ->
                            CategoryTile(
                                category = category,
                                onClick = { onOpenComponents(category.name) },
                                modifier = Modifier.weight(1f).fillMaxHeight()
                            )
                        }
                        repeat(columns - row.size) { Spacer(modifier = Modifier.weight(1f)) }
                    }
                }
            }
        }
    }
}

@Composable
private fun CategoryTile(category: CatalogCategorySummary, onClick: () -> Unit, modifier: Modifier = Modifier) {
    LumenCard(
        modifier = modifier,
        variant = LumenCardVariant.Muted,
        padding = LumenSurfacePadding.Lg,
        radius = LumenSurfaceRadius.Md,
        onClick = onClick
    ) {
        Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
            LumenIcon(catalogCategoryIcon(category.name), contentDescription = null, size = LumenIconSize.Lg)
            Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                LumenText(category.name, variant = LumenTextVariant.Label)
                LumenText(
                    "${category.componentCount} ${if (category.componentCount == 1) "component" else "components"}",
                    variant = LumenTextVariant.Caption,
                    tone = LumenTextTone.Muted
                )
            }
        }
    }
}

@Composable
private fun ExampleSection(onOpenExample: (ExamplePattern) -> Unit, modifier: Modifier = Modifier) {
    PlaygroundOpenSection(
        title = "Product examples",
        modifier = modifier,
        subtitle = "See the components working together."
    ) {
        PlaygroundGroup {
            homeExampleLinks.forEachIndexed { index, link ->
                if (index > 0) LumenDivider()
                PlaygroundLinkRow(
                    title = link.pattern.label,
                    description = link.description,
                    icon = link.icon,
                    onClick = { onOpenExample(link.pattern) }
                )
            }
        }
    }
}
