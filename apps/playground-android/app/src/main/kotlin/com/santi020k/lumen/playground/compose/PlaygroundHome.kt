package com.santi020k.lumen.playground.compose

import androidx.compose.foundation.layout.Arrangement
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
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.santi020k.lumen.LumenBadge
import com.santi020k.lumen.LumenBadgeTone
import com.santi020k.lumen.LumenButton
import com.santi020k.lumen.LumenButtonIntent
import com.santi020k.lumen.LumenCard
import com.santi020k.lumen.LumenCardVariant
import com.santi020k.lumen.LumenDivider
import com.santi020k.lumen.LumenIcon
import com.santi020k.lumen.LumenIconName
import com.santi020k.lumen.LumenIconSize
import com.santi020k.lumen.LumenSpacing
import com.santi020k.lumen.LumenSurfacePadding
import com.santi020k.lumen.LumenSurfaceRadius
import com.santi020k.lumen.LumenText
import com.santi020k.lumen.LumenTextTone
import com.santi020k.lumen.LumenTextVariant

private data class HomeExampleLink(
    val pattern: ExamplePattern,
    val description: String,
    val icon: LumenIconName
)

private val homeExampleLinks = listOf(
    HomeExampleLink(ExamplePattern.Release, "Checklist, validation and review states", LumenIconName.BadgeCheck),
    HomeExampleLink(ExamplePattern.Health, "Catalog distribution and outcome states", LumenIconName.ChartLine),
    HomeExampleLink(ExamplePattern.Profile, "Fields, preferences and saved feedback", LumenIconName.CircleUser),
    HomeExampleLink(ExamplePattern.Workspace, "200 records with list, detail and editing", LumenIconName.LayoutDashboard),
    HomeExampleLink(ExamplePattern.Motion, "Expansion, save feedback and sheets", LumenIconName.Sparkles)
)

internal fun catalogCategoryIcon(category: String): LumenIconName = when (category) {
    "Foundations" -> LumenIconName.Palette
    "Actions" -> LumenIconName.MousePointerClick
    "Forms" -> LumenIconName.TextCursorInput
    "Feedback" -> LumenIconName.Bell
    "Data" -> LumenIconName.ChartColumn
    "AI" -> LumenIconName.Sparkles
    "Navigation" -> LumenIconName.Compass
    else -> LumenIconName.Blocks
}

@Composable
internal fun HomeScreen(
    catalog: List<CatalogCategorySummary>,
    themePreset: PlaygroundThemePreset,
    onThemePresetChange: (PlaygroundThemePreset) -> Unit,
    onOpenComponents: (category: String?) -> Unit,
    onOpenExample: (ExamplePattern) -> Unit
) {
    val componentCount = catalog.sumOf { it.componentCount }
    PlaygroundPage { layout ->
        item { HomeHeader() }
        item {
            HomeHero(
                onBrowse = { onOpenComponents(null) },
                onOpenExamples = { onOpenExample(ExamplePattern.Release) }
            )
        }
        item { HomeMetrics(componentCount) }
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
        LumenBadge("Lumen 6", tone = LumenBadgeTone.Neutral)
    }
}

@Composable
private fun HomeHero(onBrowse: () -> Unit, onOpenExamples: () -> Unit) {
    Column(modifier = Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
        PlaygroundDisplayTitle("Lumen 6 on Android", hero = true)
        LumenText(
            "Every public Jetpack Compose component, in twelve themes, light and dark.",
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

@Composable
private fun HomeMetrics(componentCount: Int) {
    val themeCount = PlaygroundThemePreset.entries.size
    PlaygroundMetricStrip(
        listOf(
            PlaygroundMetric("Components", "$componentCount components") {
                LumenText(componentCount.toString(), variant = LumenTextVariant.Title)
            },
            PlaygroundMetric("Themes", "$themeCount themes") {
                LumenText(themeCount.toString(), variant = LumenTextVariant.Title)
            },
            PlaygroundMetric("Light · Dark", "Light and dark schemes") {
                Row(horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
                    LumenIcon(LumenIconName.Sun, contentDescription = null, size = LumenIconSize.Lg)
                    LumenIcon(LumenIconName.Moon, contentDescription = null, size = LumenIconSize.Lg)
                }
            }
        )
    )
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
        subtitle = "${catalog.size} discovery groups, filtered in Components"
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
        subtitle = "Complete compositions with real state"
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
