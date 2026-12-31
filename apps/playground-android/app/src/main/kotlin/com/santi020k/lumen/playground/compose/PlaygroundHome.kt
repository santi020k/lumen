// cspell:words Pruébalo Páginas ahora componente curso destacado doble interactivas nativos nuevos probar superpuestas
// cspell:words Explorar estudios Ver componentes Toca puntos hazlos tuyos Buscar estudios componentes Novedades Accesos rápidos Favoritos Recientes Comparación interactiva Arrastra divisor deshaz cada edición Controles precisión Marcador neutro restablecer topes hápticos Indicadores animados Tamaños carga movimiento reducido Abre catálogo Ningún resultado Prueba otro nombre Prueba tema Explorar categoría Encuentra pieza próxima pantalla Ejemplos producto Mira trabajando juntos Lista validación estados revisión Distribución catálogo resultados Campos preferencias guardado registros lista detalle edición Expansión guardar hojas Algo genial Listo progreso Nombre proyecto Ponle nombre proyecto Listo primer vistazo Preparación proyecto pasos completos Abrir ejemplo Estudios Prueba vista previa interactiva
// cspell:words Experimento destacado Empieza crear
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
import androidx.compose.foundation.background
import androidx.compose.foundation.shape.RoundedCornerShape
import com.santi020k.lumen.LocalLumenTheme
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.unit.dp
import com.santi020k.lumen.LumenBadge
import com.santi020k.lumen.LumenBadgeTone
import com.santi020k.lumen.LumenButton
import com.santi020k.lumen.LumenButtonIntent
import com.santi020k.lumen.LumenCard
import com.santi020k.lumen.LumenCardVariant
import com.santi020k.lumen.LumenCheckbox
import com.santi020k.lumen.LumenChip
import com.santi020k.lumen.LumenDivider
import com.santi020k.lumen.LumenEmptyState
import com.santi020k.lumen.LumenIcon
import com.santi020k.lumen.LumenIconResource
import com.santi020k.lumen.LumenIcons
import com.santi020k.lumen.LumenIconSize
import com.santi020k.lumen.LumenProgress
import com.santi020k.lumen.LumenSearchField
import com.santi020k.lumen.LumenSpacing
import com.santi020k.lumen.LumenSurfacePadding
import com.santi020k.lumen.LumenSurfaceRadius
import com.santi020k.lumen.LumenText
import com.santi020k.lumen.LumenTextField
import com.santi020k.lumen.LumenTextTone
import com.santi020k.lumen.LumenTextVariant
import kotlinx.coroutines.launch

private data class HomeExampleLink(
    val pattern: ExamplePattern,
    val description: Pair<String, String>,
    val icon: LumenIconResource
)

private val homeExampleLinks = listOf(
    HomeExampleLink(ExamplePattern.Release, "Checklist, validation and review states" to "Lista, validación y estados de revisión", LumenIcons.BadgeCheck),
    HomeExampleLink(ExamplePattern.Health, "Catalog distribution and outcome states" to "Distribución del catálogo y estados de resultado", LumenIcons.ChartLine),
    HomeExampleLink(ExamplePattern.Profile, "Fields, preferences and saved feedback" to "Campos, preferencias y aviso de guardado", LumenIcons.CircleUser),
    HomeExampleLink(ExamplePattern.Workspace, "200 records with list, detail and editing" to "200 registros con lista, detalle y edición", LumenIcons.LayoutDashboard),
    HomeExampleLink(ExamplePattern.Motion, "Expansion, save feedback and sheets" to "Expansión, aviso de guardado y hojas", LumenIcons.Sparkles)
)

/** One curated entry of the release section; each opens the studio that demonstrates it. */
private data class ReleaseHighlight(
    val title: Pair<String, String>,
    val description: Pair<String, String>,
    val icon: LumenIconResource,
    val studio: PlaygroundStudio
)

private val releaseHighlights = listOf(
    ReleaseHighlight(
        "Interactive comparison" to "Comparación interactiva",
        "Drag the divider, overlay labels and undo each edit" to "Arrastra el divisor, etiquetas superpuestas y deshaz cada edición",
        LumenIcons.Images,
        PlaygroundStudio.Photos
    ),
    ReleaseHighlight(
        "Precision sliders" to "Controles de precisión",
        "Neutral marker, double-tap reset and haptic detents" to "Marcador neutro, restablecer con doble toque y topes hápticos",
        LumenIcons.SlidersHorizontal,
        PlaygroundStudio.Photos
    ),
    ReleaseHighlight(
        "Animated gauges" to "Indicadores animados",
        "Three sizes, a loading state and reduced motion" to "Tres tamaños, estado de carga y movimiento reducido",
        LumenIcons.Gauge,
        PlaygroundStudio.Data
    )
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
private fun pick(copy: Pair<String, String>): String = tr(copy.first, copy.second)

@Composable
internal fun HomeScreen(
    catalog: List<CatalogCategorySummary>,
    themePreset: PlaygroundThemePreset,
    onThemePresetChange: (PlaygroundThemePreset) -> Unit,
    onOpenComponents: (category: String?) -> Unit,
    onOpenExample: (ExamplePattern) -> Unit,
    onOpenComponent: (category: String, name: String) -> Unit,
    onOpenStudio: (PlaygroundStudio) -> Unit = {},
    onOpenCreate: () -> Unit = {},
    favorites: List<PlaygroundShortcut> = emptyList(),
    recentShortcuts: List<PlaygroundShortcut> = emptyList()
) {
    var projectName by rememberSaveable { mutableStateOf("Weekend project") }
    var reviewed by rememberSaveable { mutableStateOf(false) }
    var query by rememberSaveable { mutableStateOf("") }
    val listState = rememberLazyListState()
    val scope = rememberCoroutineScope()
    val reduced = LocalPlaygroundReducedMotion.current
    val searching = query.isNotBlank()
    val hasShortcuts = favorites.isNotEmpty() || recentShortcuts.isNotEmpty()
    // Header, hero and search come first; shortcuts sit between search and the studios.
    val studiosIndex = 3 + if (hasShortcuts) 1 else 0
    val openShortcut: (PlaygroundShortcut) -> Unit = { shortcut ->
        when (shortcut) {
            is PlaygroundShortcut.Studio -> onOpenStudio(shortcut.studio)
            is PlaygroundShortcut.Category -> onOpenComponents(shortcut.name)
        }
    }
    val preview: @Composable () -> Unit = {
        HomeComponentPreview(
            projectName, { projectName = it }, reviewed, { reviewed = it },
            onOpenExample = { onOpenExample(ExamplePattern.Release) }
        )
    }

    PlaygroundPage(listState = listState) { layout ->
        item { HomeHeader() }
        item {
            HomeHero(
                onCreate = onOpenCreate,
                onExplore = {
                    scope.launch {
                        if (reduced) listState.scrollToItem(studiosIndex) else listState.animateScrollToItem(studiosIndex)
                    }
                },
                onBrowse = { onOpenComponents(null) }
            )
        }
        item {
            LumenSearchField(
                value = query,
                onValueChange = { query = it },
                prompt = tr("Search studios and components", "Buscar estudios y componentes"),
                modifier = Modifier.fillMaxWidth()
            )
        }
        if (searching) {
            item { HomeSearchResults(query.trim(), onOpenStudio, onOpenComponent) }
        } else {
            if (hasShortcuts) item { ShortcutSection(favorites, recentShortcuts, openShortcut) }
            item { StudioSection(layout.wide, onOpenStudio) }
            if (layout.wide) {
                item {
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(32.dp)) {
                        Box(Modifier.weight(1f)) { ReleaseSection(onOpenStudio) }
                        Box(Modifier.weight(1f)) { TryItSection(preview) }
                    }
                }
            } else {
                item { ReleaseSection(onOpenStudio) }
                item { TryItSection(preview) }
            }
            item {
                PlaygroundOpenSection(
                    title = tr("Try a theme", "Prueba un tema"),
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
        }
        item {
            Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Lg)) {
                LumenDivider()
                PlaygroundFooter()
            }
        }
    }
}

/** The one place the brand appears: the mark, the product name and the release it shows. */
@Composable
private fun HomeHeader() {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Md),
        verticalAlignment = Alignment.CenterVertically
    ) {
        PlaygroundMark(size = 32.dp)
        LumenText("Lumen Studio", modifier = Modifier.weight(1f), variant = LumenTextVariant.Label)
        LumenBadge(PlaygroundReleaseMark, tone = LumenBadgeTone.Accent)
    }
}

/** Below this width the hero actions stack at full width instead of wrapping unevenly. */
internal val HomeHeroStackedActionsWidth = 480.dp

/**
 * A live preview of the latest experiment, labeled with its effect. Tapping the card or Start
 * creating opens Create with a confirming haptic; the preview owns its own reduced-motion handling.
 */
@Composable
private fun HomeHero(onCreate: () -> Unit, onExplore: () -> Unit, onBrowse: () -> Unit) {
    val haptics = LocalHapticFeedback.current
    val latest = latestStudioSeed()
    val openCreate = {
        haptics.performHapticFeedback(HapticFeedbackType.Confirm)
        onCreate()
    }
    Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
        LumenCard(
            modifier = Modifier.fillMaxWidth(),
            padding = LumenSurfacePadding.None,
            radius = LumenSurfaceRadius.Lg,
            onClick = openCreate
        ) {
            Box(Modifier.fillMaxWidth().height(244.dp), contentAlignment = Alignment.BottomStart) {
                StudioPreview(seed = latest, modifier = Modifier.matchParentSize())
                Row(
                    modifier = Modifier.padding(LumenSpacing.Md)
                        .background(LocalLumenTheme.current.colors.surface, RoundedCornerShape(16.dp))
                        .padding(horizontal = LumenSpacing.Md, vertical = LumenSpacing.Sm),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)
                ) {
                    LumenIcon(LumenIcons.Sparkles, contentDescription = null, size = LumenIconSize.Sm)
                    LumenText(effectName(StudioRecipe.parse(latest).effect), variant = LumenTextVariant.Label)
                }
            }
        }
        BoxWithConstraints(Modifier.fillMaxWidth().padding(top = LumenSpacing.Sm)) {
            val create: @Composable (Modifier) -> Unit = { modifier ->
                LumenButton(onClick = openCreate, modifier = modifier) { Text(tr("Start creating", "Empieza a crear")) }
            }
            val explore: @Composable (Modifier) -> Unit = { modifier ->
                LumenButton(onClick = onExplore, modifier = modifier, intent = LumenButtonIntent.Secondary) {
                    Text(tr("Explore studios", "Explorar estudios"))
                }
            }
            val browse: @Composable (Modifier) -> Unit = { modifier ->
                LumenButton(onClick = onBrowse, modifier = modifier, intent = LumenButtonIntent.Quiet) {
                    Text(tr("Browse components", "Ver componentes"))
                }
            }
            if (maxWidth < HomeHeroStackedActionsWidth) {
                // Keep the primary action prominent. Let the other actions wrap at larger text sizes.
                Column(Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
                    create(Modifier.fillMaxWidth())
                    if (this@BoxWithConstraints.maxWidth >= 336.dp * LocalDensity.current.fontScale) {
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
                            explore(Modifier.weight(1f))
                            browse(Modifier.weight(1f))
                        }
                    } else {
                        explore(Modifier.fillMaxWidth())
                        browse(Modifier.fillMaxWidth())
                    }
                }
            } else {
                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm),
                    verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)
                ) {
                    create(Modifier)
                    explore(Modifier)
                    browse(Modifier)
                }
            }
        }
    }
}

@Composable
private fun HomeSearchResults(
    query: String,
    onOpenStudio: (PlaygroundStudio) -> Unit,
    onOpenComponent: (category: String, name: String) -> Unit
) {
    val studios = PlaygroundStudio.entries.map { Triple(it, it.title(), it.summary()) }.filter { (studio, title, summary) ->
        title.contains(query, ignoreCase = true) || studio.name.contains(query, ignoreCase = true) ||
            summary.contains(query, ignoreCase = true)
    }
    val components = playgroundSections.flatMap { section ->
        section.names.filter { matchesComponentQuery(it, query) }.map { it to section.title }
    }.take(MaxComponentResults)

    if (studios.isEmpty() && components.isEmpty()) {
        LumenEmptyState(
            title = tr("No results", "Ningún resultado"),
            description = tr("Try another studio or component name.", "Prueba otro nombre de estudio o componente."),
            graphic = { LumenIcon(LumenIcons.SearchX, contentDescription = null, size = LumenIconSize.Lg) }
        )
        return
    }
    PlaygroundGroup {
        studios.forEachIndexed { index, (studio, title, summary) ->
            if (index > 0) LumenDivider()
            PlaygroundLinkRow(title = title, description = summary, icon = studio.icon, onClick = { onOpenStudio(studio) })
        }
        components.forEachIndexed { index, (name, category) ->
            if (index > 0 || studios.isNotEmpty()) LumenDivider()
            PlaygroundLinkRow(
                title = name,
                description = category,
                icon = catalogCategoryIcon(category),
                onClick = { onOpenComponent(category, name) }
            )
        }
    }
}

private const val MaxComponentResults = 8

@Composable
private fun ShortcutSection(
    favorites: List<PlaygroundShortcut>,
    recentShortcuts: List<PlaygroundShortcut>,
    onOpen: (PlaygroundShortcut) -> Unit
) {
    PlaygroundOpenSection(title = tr("Shortcuts", "Accesos rápidos")) {
        Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
            if (favorites.isNotEmpty()) ShortcutRow(tr("Favorites", "Favoritos"), LumenIcons.Star, favorites, onOpen)
            if (recentShortcuts.isNotEmpty()) ShortcutRow(tr("Recent", "Recientes"), LumenIcons.Clock, recentShortcuts, onOpen)
        }
    }
}

@Composable
private fun ShortcutRow(
    label: String,
    icon: LumenIconResource,
    shortcuts: List<PlaygroundShortcut>,
    onOpen: (PlaygroundShortcut) -> Unit
) {
    Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
        Row(horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Xs), verticalAlignment = Alignment.CenterVertically) {
            LumenIcon(icon, contentDescription = null, size = LumenIconSize.Sm)
            LumenText(label, variant = LumenTextVariant.Caption, tone = LumenTextTone.Muted)
        }
        FlowRow(
            horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm),
            verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)
        ) {
            shortcuts.forEach { shortcut ->
                LumenChip(
                    label = when (shortcut) {
                        is PlaygroundShortcut.Studio -> shortcut.studio.title()
                        is PlaygroundShortcut.Category -> shortcut.name
                    },
                    onClick = { onOpen(shortcut) }
                )
            }
        }
    }
}

@Composable
private fun StudioSection(wide: Boolean, onOpenStudio: (PlaygroundStudio) -> Unit) {
    PlaygroundOpenSection(
        title = tr("Studios", "Estudios"),
        subtitle = tr("Interactive pages for the newest components.", "Páginas interactivas para los componentes más nuevos.")
    ) {
        BoxWithConstraints(Modifier.fillMaxWidth()) {
            val columns = when {
                !wide && maxWidth < 360.dp -> 1
                maxWidth >= 720.dp -> 3
                else -> 2
            }
            Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
                PlaygroundStudio.entries.chunked(columns).forEach { row ->
                    Row(
                        modifier = Modifier.fillMaxWidth().height(IntrinsicSize.Min),
                        horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)
                    ) {
                        row.forEach { studio ->
                            StudioCard(studio, { onOpenStudio(studio) }, Modifier.weight(1f).fillMaxHeight())
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun StudioCard(studio: PlaygroundStudio, onClick: () -> Unit, modifier: Modifier = Modifier) {
    LumenCard(modifier = modifier, padding = LumenSurfacePadding.Md, radius = LumenSurfaceRadius.Md, onClick = onClick) {
        Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
            StudioPreview(studio)
            Row(horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Xs), verticalAlignment = Alignment.CenterVertically) {
                LumenIcon(studio.icon, contentDescription = null, size = LumenIconSize.Sm)
                LumenText(studio.title(), variant = LumenTextVariant.Label)
            }
            LumenText(studio.summary(), variant = LumenTextVariant.Caption, tone = LumenTextTone.Muted)
        }
    }
}

@Composable
private fun ReleaseSection(onOpenStudio: (PlaygroundStudio) -> Unit) {
    PlaygroundOpenSection(
        title = tr("New in $PlaygroundReleaseMark", "Novedades de $PlaygroundReleaseMark"),
        subtitle = tr("Curated highlights you can try right away.", "Lo más destacado para probar ahora mismo.")
    ) {
        PlaygroundGroup {
            releaseHighlights.forEachIndexed { index, highlight ->
                if (index > 0) LumenDivider()
                PlaygroundLinkRow(
                    title = pick(highlight.title),
                    description = pick(highlight.description),
                    icon = highlight.icon,
                    onClick = { onOpenStudio(highlight.studio) }
                )
            }
        }
    }
}

@Composable
private fun TryItSection(preview: @Composable () -> Unit) {
    PlaygroundOpenSection(
        title = tr("Try it", "Pruébalo"),
        subtitle = tr("A working form with live validation.", "Un formulario real con validación en vivo.")
    ) { preview() }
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
                LumenText(tr("Make something great", "Crea algo genial"), variant = LumenTextVariant.Title)
                LumenBadge(
                    if (ready) tr("Ready", "Listo") else tr("In progress", "En curso"),
                    tone = if (ready) LumenBadgeTone.Success else LumenBadgeTone.Neutral
                )
            }
            LumenTextField(
                value = projectName,
                onValueChange = onProjectNameChange,
                label = tr("Project name", "Nombre del proyecto"),
                modifier = Modifier.fillMaxWidth(),
                error = projectName.isBlank(),
                errorMessage = if (projectName.isBlank()) tr("Give your project a name.", "Ponle un nombre a tu proyecto.") else null
            )
            LumenCheckbox(
                label = tr("Ready for a first look", "Listo para un primer vistazo"),
                checked = reviewed,
                onCheckedChange = onReviewedChange
            )
            LumenProgress(value = completeSteps.toFloat(), max = 2f, segments = 2, label = tr("Project readiness", "Preparación del proyecto"))
            FlowRow(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Md),
                verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)
            ) {
                LumenText(
                    tr("$completeSteps of 2 steps complete", "$completeSteps de 2 pasos completos"),
                    variant = LumenTextVariant.Caption,
                    tone = LumenTextTone.Muted
                )
                LumenButton(onClick = onOpenExample, intent = LumenButtonIntent.Quiet) {
                    Text(tr("Open example", "Abrir ejemplo"))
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
        title = tr("Browse by category", "Explorar por categoría"),
        modifier = modifier,
        subtitle = tr("Find a building block for your next screen.", "Encuentra una pieza para tu próxima pantalla.")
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
                    if (category.componentCount == 1) {
                        tr("1 component", "1 componente")
                    } else {
                        tr("${category.componentCount} components", "${category.componentCount} componentes")
                    },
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
        title = tr("Product examples", "Ejemplos de producto"),
        modifier = modifier,
        subtitle = tr("See the components working together.", "Mira los componentes trabajando juntos.")
    ) {
        PlaygroundGroup {
            homeExampleLinks.forEachIndexed { index, link ->
                if (index > 0) LumenDivider()
                PlaygroundLinkRow(
                    title = link.pattern.label,
                    description = pick(link.description),
                    icon = link.icon,
                    onClick = { onOpenExample(link.pattern) }
                )
            }
        }
    }
}
