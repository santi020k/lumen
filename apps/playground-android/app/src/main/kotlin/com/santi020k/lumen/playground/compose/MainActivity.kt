// cspell:words Buscar Volver Restablecer filtros Todas Categorías componente componentes
// cspell:words Biblioteca Busca componentes categorías Vista catálogo Lista Galería
package com.santi020k.lumen.playground.compose

import android.os.Bundle
import androidx.activity.enableEdgeToEdge
import androidx.activity.SystemBarStyle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.gestures.Orientation
import androidx.compose.foundation.gestures.scrollBy
import androidx.core.view.WindowCompat
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.graphics.painter.Painter
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.unit.Constraints
import kotlinx.coroutines.launch
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalSoftwareKeyboardController
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.santi020k.lumen.LumenBadgeVariant
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.Spacer
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import com.santi020k.lumen.LumenAlert
import com.santi020k.lumen.LumenAlertDialog
import com.santi020k.lumen.LumenAdaptiveNavigationScaffold
import com.santi020k.lumen.LumenAlertVariant
import com.santi020k.lumen.LumenAvatar
import com.santi020k.lumen.LumenAvatarSize
import com.santi020k.lumen.LumenBadge
import com.santi020k.lumen.LumenBadgeTone
import com.santi020k.lumen.LumenBanner
import com.santi020k.lumen.LumenBannerVariant
import com.santi020k.lumen.LumenBackdrop
import com.santi020k.lumen.LumenBackdropIntensity
import com.santi020k.lumen.LumenBackdropTone
import com.santi020k.lumen.LumenBackdropVariant
import com.santi020k.lumen.LumenButton
import com.santi020k.lumen.LumenButtonGroup
import com.santi020k.lumen.LumenButtonIntent
import com.santi020k.lumen.LumenButtonTone
import com.santi020k.lumen.LumenCard
import com.santi020k.lumen.LumenCheckbox
import com.santi020k.lumen.LumenChip
import com.santi020k.lumen.LumenControlSize
import com.santi020k.lumen.LumenDateField
import com.santi020k.lumen.LumenDateRangeField
import com.santi020k.lumen.LumenDateRangeSelection
import com.santi020k.lumen.LumenDivider
import com.santi020k.lumen.LumenDisclosure
import com.santi020k.lumen.LumenDisclosureVariant
import com.santi020k.lumen.LumenEmptyState
import com.santi020k.lumen.LumenErrorState
import com.santi020k.lumen.LumenErrorStateKind
import com.santi020k.lumen.LumenFieldGroup
import com.santi020k.lumen.LumenFloatingActionButton
import com.santi020k.lumen.LumenFloatingActionButtonIntent
import com.santi020k.lumen.LumenFloatingActionButtonSize
import com.santi020k.lumen.LumenGauge
import com.santi020k.lumen.LumenGraphic
import com.santi020k.lumen.LumenGraphicSize
import com.santi020k.lumen.LumenGraphicTone
import com.santi020k.lumen.LumenGraphicVariant
import com.santi020k.lumen.LumenIcon
import com.santi020k.lumen.LumenIconButton
import com.santi020k.lumen.LumenIcons
import com.santi020k.lumen.LumenIconSize
import com.santi020k.lumen.LumenImage
import com.santi020k.lumen.LumenIllustration
import com.santi020k.lumen.LumenIllustrationSize
import com.santi020k.lumen.LumenIllustrationVariant
import com.santi020k.lumen.LumenListRow
import com.santi020k.lumen.LumenMetricTone
import com.santi020k.lumen.LumenMenu
import com.santi020k.lumen.LumenMenuItem
import com.santi020k.lumen.LumenNavigationBadge
import com.santi020k.lumen.LumenNavigationBar
import com.santi020k.lumen.LumenNavigationBarAccessory
import com.santi020k.lumen.LumenProgress
import com.santi020k.lumen.LumenPicker
import com.santi020k.lumen.LumenPickerOption
import com.santi020k.lumen.LumenPhoneCountries
import com.santi020k.lumen.LumenPhoneInput
import com.santi020k.lumen.LumenPhoneNumber
import com.santi020k.lumen.LumenRadioGroup
import com.santi020k.lumen.LumenSearchField
import com.santi020k.lumen.LumenSectionHeader
import com.santi020k.lumen.LumenSettingsRow
import com.santi020k.lumen.LumenShareButton
import com.santi020k.lumen.LumenSharePayload
import com.santi020k.lumen.LumenSheet
import com.santi020k.lumen.LumenSegmentedControl
import com.santi020k.lumen.LumenSelectionOption
import com.santi020k.lumen.LumenSkeleton
import com.santi020k.lumen.LumenSkeletonShape
import com.santi020k.lumen.LumenSpinner
import com.santi020k.lumen.LumenSlider
import com.santi020k.lumen.LumenStat
import com.santi020k.lumen.LumenStatTrend
import com.santi020k.lumen.LumenStatTrendDirection
import com.santi020k.lumen.LumenSettingsSection
import com.santi020k.lumen.LumenSpacing
import com.santi020k.lumen.LumenStatusBar
import com.santi020k.lumen.LumenSurface
import com.santi020k.lumen.LumenSurfacePadding
import com.santi020k.lumen.LumenSurfaceRadius
import com.santi020k.lumen.LumenSurfaceTone
import com.santi020k.lumen.LumenTabs
import com.santi020k.lumen.LumenText
import com.santi020k.lumen.LumenTextField
import com.santi020k.lumen.LumenTextarea
import com.santi020k.lumen.LumenTextTone
import com.santi020k.lumen.LumenTextVariant
import com.santi020k.lumen.LocalLumenTheme
import com.santi020k.lumen.LumenNamedTheme
import com.santi020k.lumen.LumenNamedThemes
import com.santi020k.lumen.LumenThemePreset
import com.santi020k.lumen.LumenThemeScope
import com.santi020k.lumen.LumenToggle
import com.santi020k.lumen.LumenToast
import com.santi020k.lumen.lumenIconPainter
import com.santi020k.lumen.lumenNavigationBarScrollBehavior
import com.santi020k.lumen.lumenNavigationItem
import com.santi020k.lumen.rememberLumenNavigationBarScrollState

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val initialScheme = when {
            !intent.hasExtra(DARK_THEME_EXTRA) -> PlaygroundScheme.System
            intent.getBooleanExtra(DARK_THEME_EXTRA, false) -> PlaygroundScheme.Dark
            else -> PlaygroundScheme.Light
        }
        setContent {
            val systemDensity = androidx.compose.ui.platform.LocalDensity.current
            val scale = when (intent.getStringExtra("captureText")) {
                "standard" -> 1f
                "large" -> 1.6f
                else -> systemDensity.fontScale
            }
            val density = remember(systemDensity, scale) {
                androidx.compose.ui.unit.Density(systemDensity.density, scale)
            }
            CompositionLocalProvider(androidx.compose.ui.platform.LocalDensity provides density) {
                LumenAndroidPlayground(
                    initialScheme = initialScheme,
                    initialTheme = PlaygroundThemePreset.fromId(intent.getStringExtra("theme")),
                    onResolvedScheme = { isDark ->
                        enableEdgeToEdge(
                            statusBarStyle = if (isDark) SystemBarStyle.dark(android.graphics.Color.TRANSPARENT) else SystemBarStyle.light(android.graphics.Color.TRANSPARENT, android.graphics.Color.TRANSPARENT),
                            navigationBarStyle = if (isDark) SystemBarStyle.dark(android.graphics.Color.TRANSPARENT) else SystemBarStyle.light(android.graphics.Color.TRANSPARENT, android.graphics.Color.TRANSPARENT)
                        )
                        WindowCompat.getInsetsController(window, window.decorView).apply {
                            isAppearanceLightStatusBars = !isDark
                            isAppearanceLightNavigationBars = !isDark
                        }
                    },
                    initialComponent = intent.getStringExtra(COMPONENT_EXTRA).orEmpty(),
                    initialDestination = PlaygroundDestination.fromLaunchValue(
                        intent.getStringExtra(DESTINATION_EXTRA).orEmpty()
                    ),
                    initialSection = PlaygroundComponentSection.fromLaunchValue(intent.getStringExtra("section").orEmpty())
                )
            }
        }
    }

    private companion object {
        const val COMPONENT_EXTRA = "component"
        const val DARK_THEME_EXTRA = "darkTheme"
        const val DESTINATION_EXTRA = "destination"
    }
}

@Composable
internal fun LumenAndroidPlayground(
    initialComponent: String,
    initialScheme: PlaygroundScheme,
    initialTheme: PlaygroundThemePreset,
    initialDestination: PlaygroundDestination,
    onResolvedScheme: (Boolean) -> Unit,
    initialSection: PlaygroundComponentSection = PlaygroundComponentSection.AppUI
) {
    var scheme by rememberSaveable(initialScheme) { mutableStateOf(initialScheme) }
    var themePreset by rememberSaveable(initialTheme) { mutableStateOf(initialTheme) }
    val darkTheme = scheme.isDark()
    // System bar styling follows the resolved scheme, so it only reruns when the scheme changes.
    val resolveScheme by rememberUpdatedState(onResolvedScheme)
    LaunchedEffect(darkTheme) { resolveScheme(darkTheme) }

    LumenThemeScope(themePreset.named, darkTheme = darkTheme, preset = themePreset.shared) {
        if (initialComponent.startsWith("button-tone-audit-")) {
            Box(Modifier.fillMaxSize().background(LocalLumenTheme.current.colors.canvas)) {
                ButtonToneAudit(initialComponent.removePrefix("button-tone-audit-"))
            }
        } else if (initialComponent.isNotBlank()) {
            PlaygroundContent(
                darkTheme = darkTheme,
                initialComponent = initialComponent,
                enhancedDiscovery = false,
                onToggleTheme = { scheme = if (darkTheme) PlaygroundScheme.Light else PlaygroundScheme.Dark }
            )
        } else {
            LumenReferenceApplication(
                initialDestination = initialDestination,
                darkTheme = darkTheme,
                themePreset = themePreset,
                onThemePresetChange = { themePreset = it },
                scheme = scheme,
                onSchemeChange = { scheme = it },
                catalog = remember {
                    playgroundSections.map { section -> CatalogCategorySummary(section.title, section.names.size) }
                },
                components = { category, detail ->
                    PlaygroundComponentSections(
                        darkTheme = darkTheme,
                        onToggleTheme = { scheme = if (darkTheme) PlaygroundScheme.Light else PlaygroundScheme.Dark },
                        initialSection = if (category == null) initialSection else PlaygroundComponentSection.AppUI
                    ) {
                        PlaygroundContent(
                            darkTheme = darkTheme,
                            initialComponent = "",
                            enhancedDiscovery = true,
                            onToggleTheme = { scheme = if (darkTheme) PlaygroundScheme.Light else PlaygroundScheme.Dark },
                            initialCategory = category,
                            initialDetail = detail
                        )
                    }
                }
            )
        }
    }
}

@Composable
private fun PlaygroundContent(
    darkTheme: Boolean,
    initialComponent: String,
    enhancedDiscovery: Boolean,
    onToggleTheme: () -> Unit,
    initialCategory: String? = null,
    initialDetail: String? = null
) {
    // Demos such as the theme toggle drive the playground's own appearance.
    CompositionLocalProvider(LocalPlaygroundScheme provides PlaygroundSchemeControl(darkTheme, onToggleTheme)) {
        PlaygroundContentBody(darkTheme, initialComponent, enhancedDiscovery, onToggleTheme, initialCategory, initialDetail)
    }
}

@Composable
private fun PlaygroundContentBody(
    darkTheme: Boolean,
    initialComponent: String,
    enhancedDiscovery: Boolean,
    onToggleTheme: () -> Unit,
    initialCategory: String?,
    initialDetail: String?
) {
    var email by rememberSaveable { mutableStateOf("hello@lumen.dev") }
    var notificationsEnabled by rememberSaveable { mutableStateOf(true) }
    var accessibilityReviewed by rememberSaveable { mutableStateOf(false) }
    var profile by rememberSaveable { mutableStateOf("balanced") }
    var density by rememberSaveable { mutableStateOf("comfortable") }
    var disclosureExpanded by rememberSaveable { mutableStateOf(true) }
    var query by rememberSaveable(initialComponent) { mutableStateOf(initialComponent) }
    var saved by remember { mutableStateOf(false) }
    var showBanner by remember { mutableStateOf(true) }
    var selectedCategory by rememberSaveable(enhancedDiscovery, initialCategory) {
        mutableStateOf(resolveCatalogCategory(initialCategory))
    }
    var focusedComponent by rememberSaveable(initialCategory, initialDetail) { mutableStateOf(initialDetail) }
    var largeGallery by rememberSaveable { mutableStateOf(false) }
    var compactGallery by rememberSaveable { mutableStateOf(false) }
    var catalogView by rememberSaveable { mutableStateOf(PlaygroundCatalogView.List.name) }
    val focusManager = LocalFocusManager.current
    val keyboardController = LocalSoftwareKeyboardController.current
    val component = focusedComponent ?: initialComponent
    // A detail page or a capture launch shows only the named component's demo.
    val shownComponent = focusedComponent ?: initialComponent.takeIf { name ->
        playgroundSections.any { section -> name in section.names }
    }
    val displayQuery = focusedComponent ?: query
    val exactMatch = !enhancedDiscovery || focusedComponent != null
    val browseListState = rememberLazyListState()
    val detailListState = rememberLazyListState()
    val galleryScope = rememberCoroutineScope()
    BackHandler(enabled = focusedComponent != null) { focusedComponent = null }
    val visibleSections = playgroundSections.filter { section ->
        (selectedCategory == ALL_CATEGORIES || section.title == selectedCategory) &&
            section.names.any { matchesComponentQuery(it, displayQuery, exact = exactMatch) }
    }
    val visibleCount = visibleSections.sumOf { section ->
        section.names.count { matchesComponentQuery(it, displayQuery, exact = exactMatch) }
    }

    val filtered = query.isNotBlank() || selectedCategory != ALL_CATEGORIES
    // A search always lists matching components; the gallery shows curated live examples while browsing.
    val showGallery = enhancedDiscovery && focusedComponent == null && query.isBlank() &&
        PlaygroundCatalogView.fromSaved(catalogView) == PlaygroundCatalogView.Gallery
    val openComponent: (String) -> Unit = { name ->
        focusManager.clearFocus()
        keyboardController?.hide()
        detailListState.requestScrollToItem(0)
        focusedComponent = name
    }
    val resetFilters = {
        query = ""
        selectedCategory = ALL_CATEGORIES
    }

    BoxWithConstraints(modifier = Modifier.fillMaxSize()) {
        val gutter = maxOf(20.dp, (maxWidth - 880.dp) / 2)
        val catalogColumns = if (playgroundUsesPairedPanes((maxWidth - gutter * 2).value, LocalDensity.current.fontScale)) 2 else 1
        // Leave the five radar values above the navigation bar on short screens.
        val compactRadar = exactMatch && displayQuery == "Radar chart" && maxHeight < 900.dp
        val searchField: @Composable (Modifier) -> Unit = { fieldModifier ->
            LumenSearchField(
                value = query,
                onValueChange = { value ->
                    query = value
                    if (enhancedDiscovery && value.isNotBlank()) selectedCategory = ALL_CATEGORIES
                },
                prompt = tr("Search components", "Buscar componentes"),
                modifier = fieldModifier
            )
        }
        LumenSurface(
            modifier = Modifier
                .fillMaxSize()
                .background(LocalLumenTheme.current.colors.canvas)
                .statusBarsPadding()
                .navigationBarsPadding(),
            tone = LumenSurfaceTone.Canvas,
            padding = LumenSurfacePadding.None,
            radius = LumenSurfaceRadius.None
        ) {
            LazyColumn(
                state = if (focusedComponent == null) browseListState else detailListState,
                modifier = Modifier.fillMaxSize(),
                contentPadding = androidx.compose.foundation.layout.PaddingValues(
                    start = gutter,
                    end = gutter,
                    top = 16.dp,
                    bottom = 40.dp
                ),
                verticalArrangement = Arrangement.spacedBy(if (showGallery) 8.dp else 16.dp)
            ) {
                item {
                    if (compactRadar) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Md),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            if (focusedComponent == null) {
                                searchField(Modifier.weight(1f))
                            } else {
                                LumenIconButton(
                                    name = LumenIcons.ArrowLeft,
                                    contentDescription = "Back to components",
                                    onClick = { focusedComponent = null },
                                    intent = LumenButtonIntent.Quiet
                                )
                                Box(Modifier.weight(1f)) { PlaygroundDisplayTitle(component) }
                            }
                            SchemeToggle(darkTheme, onToggleTheme)
                        }
                    } else if (focusedComponent != null) {
                        Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
                            LumenButton(onClick = { focusedComponent = null }, intent = LumenButtonIntent.Quiet) {
                                LumenIcon(LumenIcons.ArrowLeft, contentDescription = null)
                                Text(tr("Back to components", "Volver a los componentes"))
                            }
                            PlaygroundPageHeader(
                                title = component,
                                description = "Try the controls and see how they respond.",
                                trailing = { SchemeToggle(darkTheme, onToggleTheme) }
                            )
                        }
                    } else if (enhancedDiscovery) {
                        val viewOptions = PlaygroundCatalogView.entries.map { LumenSelectionOption(it.name, tr(it.label, it.spanishLabel)) }
                        LibraryHeader(
                            controlMinWidth = librarySegmentMinWidth(viewOptions.map { it.label }, LocalDensity.current.fontScale).dp,
                            title = { LumenText(tr("Library", "Biblioteca"), variant = LumenTextVariant.Title) },
                            control = {
                                LumenSegmentedControl(
                                    label = tr("Catalog view", "Vista del catálogo"),
                                    options = viewOptions,
                                    value = if (showGallery) "Gallery" else "List",
                                    onValueChange = {
                                        catalogView = it
                                        if (it == PlaygroundCatalogView.Gallery.name) query = ""
                                    },
                                    showLabel = false
                                )
                            },
                            trailing = { SchemeToggle(darkTheme, onToggleTheme) }
                        )
                    } else {
                        CaptureCatalogHeader(darkTheme = darkTheme, onToggleTheme = onToggleTheme)
                    }
                }

                if (focusedComponent == null && !compactRadar) item {
                    searchField(Modifier.fillMaxWidth())
                }

                if (enhancedDiscovery && focusedComponent == null) {
                    item {
                        val categoryLabel = tr("Component categories", "Categorías de componentes")
                        LazyRow(
                            modifier = Modifier.semantics { contentDescription = categoryLabel },
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            items(listOf(ALL_CATEGORIES) + playgroundSections.map { it.title }) { category ->
                                LumenChip(
                                    label = catalogCategoryLabel(category),
                                    selected = category == selectedCategory,
                                    onClick = {
                                        selectedCategory = category
                                        query = ""
                                    }
                                )
                            }
                        }
                    }
                }

                if (focusedComponent == null && !compactRadar) item {
                    Row(
                        modifier = Modifier.fillMaxWidth().heightIn(min = 40.dp),
                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        LumenText(
                            tr(
                                "$visibleCount ${if (visibleCount == 1) "component" else "components"}",
                                "$visibleCount ${if (visibleCount == 1) "componente" else "componentes"}"
                            ),
                            modifier = Modifier.weight(1f),
                            variant = LumenTextVariant.Label
                        )
                        if (enhancedDiscovery && filtered) {
                            LumenButton(onClick = resetFilters, intent = LumenButtonIntent.Quiet, size = LumenControlSize.Sm) {
                                Text(tr("Reset filters", "Restablecer filtros"))
                            }
                        } else {
                            LumenText(
                                if (enhancedDiscovery) tr("All categories", "Todas las categorías") else "Android · Compose",
                                variant = LumenTextVariant.Caption,
                                tone = LumenTextTone.Muted
                            )
                        }
                    }
                }

                if (compactRadar) {
                    item {
                        LumenCard(modifier = Modifier.fillMaxWidth(), padding = LumenSurfacePadding.Lg) {
                            ChartExample(setOf(displayQuery))
                        }
                    }
                } else if (showGallery) {
                    item {
                        GallerySettings(largeGallery, compactGallery, { largeGallery = it }, { compactGallery = it })
                    }
                    items(visibleSections, key = { "gallery:${it.title}" }) { section ->
                        PlaygroundGallerySection(
                            section = section,
                            columns = if (largeGallery) 1 else catalogColumns,
                            showHeading = visibleSections.size > 1,
                            compact = compactGallery,
                            largeText = largeGallery,
                            onOpenComponent = openComponent,
                            onBrowseCategory = {
                                selectedCategory = section.title
                                catalogView = PlaygroundCatalogView.List.name
                            },
                            modifier = Modifier.padding(top = LumenSpacing.Sm),
                            // Hold the toggled card's header in place when another card collapses.
                            onAnchorShift = { shift -> galleryScope.launch { browseListState.scrollBy(shift) } }
                        )
                    }
                } else if (enhancedDiscovery && focusedComponent == null) {
                    items(visibleSections, key = { it.title }) { section ->
                        val names = section.names.filter { matchesComponentQuery(it, query) }
                        PlaygroundOpenSection(
                            title = catalogCategoryLabel(section.title),
                            subtitle = section.description,
                            count = names.size.toString(),
                            modifier = Modifier.padding(top = LumenSpacing.Sm)
                        ) {
                            PlaygroundGroup {
                                names.chunked(catalogColumns).forEachIndexed { index, row ->
                                    if (index > 0) LumenDivider()
                                    Row(Modifier.fillMaxWidth()) {
                                        row.forEach { name ->
                                            Box(Modifier.weight(1f)) {
                                                PlaygroundLinkRow(
                                                    title = name,
                                                    description = null,
                                                    icon = catalogCategoryIcon(section.title),
                                                    onClick = {
                                                        focusManager.clearFocus()
                                                        keyboardController?.hide()
                                                        detailListState.requestScrollToItem(0)
                                                        focusedComponent = name
                                                    }
                                                )
                                            }
                                        }
                                        if (row.size < catalogColumns) Spacer(Modifier.weight(1f))
                                    }
                                }
                            }
                        }
                    }
                } else items(visibleSections, key = { it.title }) { section ->
                    val sectionCount = section.names.count { matchesComponentQuery(it, displayQuery, exact = exactMatch) }
                    // Card-like components render on the canvas so the demo never nests a card in a card.
                    ComponentSection(section, sectionCount, framed = shownComponent !in unframedComponentNames) {
                        CatalogParityExamples(section.names.filter {
                            it in parityExampleNames && matchesComponentQuery(it, displayQuery, exact = exactMatch)
                        })
                        if (displayQuery in parityExampleNames) Unit else if (component in v4AdditionNames) V4AdditionsExample(component) else when (section.title) {
                            "Foundations" -> Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
                                if (shownComponent == null || shownComponent in setOf("Theme", "Text", "Surface", "Icon", "Icon button")) {
                                    FoundationsExample(shownComponent)
                                }
                                if (shownComponent == null || shownComponent in setOf("Graphic", "Backdrop", "Illustration", "Image")) {
                                    VisualContentExample(shownComponent)
                                }
                            }
                            "Actions" -> if (component == "Tooltip") { TooltipExample() } else Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
                                if (shownComponent == null || shownComponent in setOf("Button", "Button group", "Chip", "Floating action button")) {
                                    ActionsExample(shownComponent)
                                }
                                if (shownComponent == null || shownComponent in setOf("Menu", "Share button")) {
                                    SystemActionsExample(shownComponent)
                                }
                                if (shownComponent == null) TooltipExample()
                            }
                            "Forms" -> if (component in setOf("Date field", "Date range field", "Picker", "Tabs", "Slider") || shownComponent == "Search field") {
                                FocusedFormsExample(component)
                            } else if (component == "Settings row") {
                                SettingsGroupExample(notificationsEnabled) { notificationsEnabled = it }
                            } else if (component in secureFormNames) {
                                SecureFormsExample(component)
                            } else if (component in advancedFormNames) {
                                AdvancedFormsExample(component)
                            } else Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
                                FormsExample(
                                email = email,
                                onEmailChange = { email = it },
                                notificationsEnabled = notificationsEnabled,
                                onNotificationsChange = { notificationsEnabled = it },
                                accessibilityReviewed = accessibilityReviewed,
                                onAccessibilityReviewedChange = { accessibilityReviewed = it },
                                profile = profile,
                                onProfileChange = { profile = it },
                                density = density,
                                onDensityChange = { density = it },
                                visibleName = shownComponent
                                )
                                if (shownComponent == null) {
                                    AdvancedFormsExample()
                                    SecureFormsExample()
                                }
                            }
                            "Feedback" -> if (component == "Divider") {
                                Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
                                    LumenText("Workspace settings")
                                    LumenDivider()
                                    LumenText("Account preferences")
                                    VerticalDividerExample()
                                }
                            } else if (component == "Empty state") {
                                FeedbackStatesExample(component)
                            } else if (component == "Pull to refresh") {
                                PullToRefreshExample()
                            } else Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
                                if (shownComponent == null || shownComponent in setOf("Badge", "Spinner", "Alert", "Toast", "Progress", "Banner")) {
                                    FeedbackExample(
                                        showBanner = showBanner,
                                        onBannerVisibilityChange = { showBanner = it },
                                        visibleName = shownComponent
                                    )
                                }
                                if (shownComponent == null || shownComponent in setOf("Skeleton", "Error state")) {
                                    FeedbackStatesExample(shownComponent)
                                }
                                if (shownComponent == null) PullToRefreshExample()
                            }
                            "Data" -> if (component in setOf("Media viewport", "Media thumbnail", "Media filmstrip")) { MediaWorkspaceExample(component) } else if (component in chartExampleNames) { ChartExample(setOf(component)) } else if (component == "Image comparison") { ImageComparisonExample() } else if (component == "Stat") {
                                StatExample()
                            } else if (component in setOf("Avatar", "List row", "Section header", "Gauge")) {
                                DataExample(saved = saved, onToggleSaved = { saved = !saved }, visibleName = component)
                            } else if (component == "Disclosure") {
                                DisclosureExample(expanded = disclosureExpanded, onExpandedChange = { disclosureExpanded = it })
                            } else if (component == "Status bar") {
                                LumenStatusBar(message = "Accessibility and API checks passed", tone = LumenMetricTone.Success)
                            } else if (component == "Card") {
                                CardExample()
                            } else Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
                                ImageComparisonExample()
                                DataExample(saved = saved, onToggleSaved = { saved = !saved })
                                DisclosureExample(
                                    expanded = disclosureExpanded,
                                    onExpandedChange = { disclosureExpanded = it }
                                )
                                ChartExample(
                                    section.names.filterTo(mutableSetOf()) { name ->
                                        displayQuery.isBlank() || matchesComponentQuery(name, displayQuery, exact = exactMatch)
                                    }
                                )
                            }
                            "Navigation" -> Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
                                if (shownComponent == null || shownComponent in setOf("Alert dialog", "Sheet")) {
                                    NavigationOverlaysExample(component)
                                }
                                if (shownComponent == null || shownComponent !in setOf("Alert dialog", "Sheet")) {
                                    NavigationExample(component)
                                }
                            }
                            // Every AI component is a parity example, rendered above by CatalogParityExamples.
                            "AI" -> Unit
                        }
                    }
                }

                if (visibleSections.isEmpty()) {
                    item {
                        LumenEmptyState(
                            title = "No matching component",
                            description = "Try another component name or reset the catalog.",
                            modifier = Modifier.padding(top = 12.dp),
                            graphic = { LumenIcon(LumenIcons.SearchX, contentDescription = null, size = LumenIconSize.Lg) },
                            actions = {
                                LumenButton(onClick = resetFilters, intent = LumenButtonIntent.Secondary) {
                                    Text(tr("Reset filters", "Restablecer filtros"))
                                }
                            }
                        )
                    }
                }

                if (query.isBlank() && focusedComponent == null) {
                    item {
                        AboutPlayground()
                    }
                }

                item {
                    Column(
                        modifier = Modifier.padding(top = 12.dp),
                        verticalArrangement = Arrangement.spacedBy(16.dp)
                    ) {
                        LumenDivider()
                        PlaygroundFooter()
                    }
                }
            }
        }
    }
}

@Composable
private fun CaptureCatalogHeader(darkTheme: Boolean, onToggleTheme: () -> Unit) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Md),
        verticalAlignment = Alignment.Top
    ) {
        Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            LumenBadge("Jetpack Compose", tone = LumenBadgeTone.Neutral)
            PlaygroundDisplayTitle("Lumen Playground")
            LumenText(
                "Explore every public Compose primitive with real Android state.",
                tone = LumenTextTone.Soft
            )
        }
        SchemeToggle(darkTheme, onToggleTheme)
    }
}

/**
 * The Library title, its view [control] and a [trailing] action on one line when they fit. When the
 * title and a control of [controlMinWidth] don't fit, as with Spanish copy on a phone, the control
 * moves to a full-width second line and the title keeps its line with the action.
 */
@Composable
private fun LibraryHeader(
    controlMinWidth: Dp,
    title: @Composable () -> Unit,
    control: @Composable () -> Unit,
    trailing: @Composable () -> Unit
) {
    Layout(contents = listOf(title, control, trailing), modifier = Modifier.fillMaxWidth()) { (titles, controls, trailingItems), constraints ->
        val width = constraints.maxWidth
        val gap = LumenSpacing.Sm.roundToPx()
        val trailingPlaceable = trailingItems.firstOrNull()?.measure(Constraints(maxWidth = width))
        val trailingWidth = trailingPlaceable?.width ?: 0
        val trailingHeight = trailingPlaceable?.height ?: 0
        val titleNatural = titles.firstOrNull()?.maxIntrinsicWidth(Constraints.Infinity) ?: 0
        val controlMin = controlMinWidth.roundToPx()
        val stacked = libraryHeaderStacks(
            available = width.toFloat(), title = titleNatural.toFloat(), controlMin = controlMin.toFloat(),
            trailing = trailingWidth.toFloat(), gap = gap.toFloat()
        )
        if (stacked) {
            val titlePlaceable = titles.firstOrNull()?.measure(Constraints(maxWidth = (width - trailingWidth - gap).coerceAtLeast(0)))
            val titleHeight = titlePlaceable?.height ?: 0
            val firstLine = maxOf(titleHeight, trailingHeight)
            val controlPlaceable = controls.firstOrNull()?.measure(Constraints.fixedWidth(width))
            val height = firstLine + gap + (controlPlaceable?.height ?: 0)
            layout(width, height) {
                titlePlaceable?.placeRelative(0, (firstLine - titleHeight) / 2)
                trailingPlaceable?.placeRelative(width - trailingWidth, (firstLine - trailingHeight) / 2)
                controlPlaceable?.placeRelative(0, firstLine + gap)
            }
        } else {
            // Same proportions as before: the control takes 1.6 parts to the title's one, never
            // narrower than its minimum and never squeezing the title below its natural width.
            val remaining = (width - trailingWidth - gap * 2).coerceAtLeast(0)
            val lower = minOf(controlMin, remaining)
            val upper = maxOf(lower, remaining - titleNatural)
            val controlWidth = (remaining * 1.6f / 2.6f).toInt().coerceIn(lower, upper)
            val titleArea = (remaining - controlWidth).coerceAtLeast(0)
            val titlePlaceable = titles.firstOrNull()?.measure(Constraints(maxWidth = titleArea))
            val controlPlaceable = controls.firstOrNull()?.measure(Constraints.fixedWidth(controlWidth))
            val height = maxOf(titlePlaceable?.height ?: 0, controlPlaceable?.height ?: 0, trailingHeight)
            layout(width, height) {
                titlePlaceable?.let { it.placeRelative(0, (height - it.height) / 2) }
                controlPlaceable?.let { it.placeRelative(titleArea + gap, (height - it.height) / 2) }
                trailingPlaceable?.placeRelative(width - trailingWidth, (height - trailingHeight) / 2)
            }
        }
    }
}

@Composable
internal fun SchemeToggle(darkTheme: Boolean, onToggleTheme: () -> Unit) {
    LumenIconButton(
        name = if (darkTheme) LumenIcons.Sun else LumenIcons.Moon,
        contentDescription = if (darkTheme) "Use light appearance" else "Use dark appearance",
        onClick = onToggleTheme,
        intent = LumenButtonIntent.Secondary
    )
}

@Composable
private fun AboutPlayground() {
    val uriHandler = LocalUriHandler.current

    PlaygroundOpenSection(
        title = "About Lumen Playground",
        modifier = Modifier.padding(top = 12.dp),
        subtitle = "An offline catalog for evaluating Lumen's native Compose components. " +
            "No account or data collection."
    ) {
        PlaygroundGroup {
            PlaygroundLinkRow(
                title = "Documentation",
                description = "Version ${BuildConfig.VERSION_NAME} · Android guides",
                icon = LumenIcons.BookOpen,
                onClick = { uriHandler.openUri("https://lumen.santi020k.com/docs/android") },
                external = true
            )
            LumenDivider()
            PlaygroundLinkRow(
                title = "Feedback & support",
                description = "Questions, ideas and bug reports",
                icon = LumenIcons.LifeBuoy,
                onClick = { uriHandler.openUri("https://lumen.santi020k.com/support") },
                external = true
            )
            LumenDivider()
            PlaygroundLinkRow(
                title = "Privacy",
                description = "No data leaves this device",
                icon = LumenIcons.ShieldCheck,
                onClick = { uriHandler.openUri("https://lumen.santi020k.com/privacy") },
                external = true
            )
        }
    }
}

/** A category heading on the canvas above one contained preview surface. */
/** Components that are cards themselves and so render without the preview card around them. */
private val unframedComponentNames = setOf("Card", "Stat")

@Composable
private fun ComponentSection(
    section: PlaygroundSection,
    visibleCount: Int,
    framed: Boolean = true,
    content: @Composable () -> Unit
) {
    PlaygroundOpenSection(
        title = section.title,
        modifier = Modifier.padding(top = 12.dp),
        subtitle = section.description,
        count = visibleCount.toString()
    ) {
        if (framed) {
            LumenCard(modifier = Modifier.fillMaxWidth(), padding = LumenSurfacePadding.Lg) {
                Column(verticalArrangement = Arrangement.spacedBy(20.dp)) {
                    content()
                }
            }
        } else {
            Column(verticalArrangement = Arrangement.spacedBy(20.dp)) {
                content()
            }
        }
    }
}

@Composable
private fun FoundationsExample(visibleName: String? = null) {
    LumenSurface(
        modifier = Modifier.fillMaxWidth(),
        tone = LumenSurfaceTone.Muted,
        padding = LumenSurfacePadding.Lg
    ) {
        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp), verticalAlignment = Alignment.CenterVertically) {
                    if (visibleName == null || visibleName == "Icon") {
                        LumenIcon(LumenIcons.Search, contentDescription = "Search")
                        LumenIcon(LumenIcons.BrandGithub, contentDescription = "GitHub")
                    }
                    if (visibleName == null || visibleName in setOf("Theme", "Text", "Surface")) {
                        LumenText("Shared native foundations", variant = LumenTextVariant.Label)
                    }
                }
                if (visibleName == null || visibleName == "Icon button") LumenIconButton(
                    name = LumenIcons.Check,
                    contentDescription = "Mark complete",
                    onClick = {}
                )
            }
            if (visibleName == null || visibleName in setOf("Theme", "Text", "Surface")) {
                LumenText("Colors, spacing, radii, and typography remain Compose-native.", tone = LumenTextTone.Soft)
            }
        }
    }
}

@Composable
private fun ActionsExample(visibleName: String? = null) {
    var designSelected by remember { mutableStateOf(true) }
    var reviewSelected by remember { mutableStateOf(false) }

    Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Lg)) {
        if (visibleName == null || visibleName == "Button") ButtonMatrixExample()
        if (visibleName == null || visibleName == "Button group") {
            LumenButtonGroup {
                LumenButton(onClick = {}) { LumenText("Publish") }
                LumenButton(onClick = {}, intent = LumenButtonIntent.Secondary) { LumenText("Save draft") }
                LumenButton(onClick = {}, intent = LumenButtonIntent.Quiet) { LumenText("Cancel") }
            }
        }
        if (visibleName == null || visibleName == "Chip") {
            FlowRow(horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm), verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
                LumenChip(label = "Design", selected = designSelected, onClick = { designSelected = !designSelected })
                LumenChip(label = "Review", selected = reviewSelected, onClick = { reviewSelected = !reviewSelected })
                LumenChip(label = "Accessibility", onRemove = {})
                LumenChip(label = "Archived", enabled = false)
            }
        }
        if (visibleName == null || visibleName == "Floating action button") {
            FlowRow(horizontalArrangement = Arrangement.spacedBy(10.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                LumenFloatingActionButton(
                    name = LumenIcons.Plus,
                    contentDescription = "Create component",
                    onClick = {}
                )
                LumenFloatingActionButton(
                    name = LumenIcons.Plus,
                    contentDescription = "Create urgent component",
                    onClick = {},
                    intent = LumenFloatingActionButtonIntent.Danger,
                    size = LumenFloatingActionButtonSize.Small
                )
            }
        }
    }
}

/** Every button intent, tone, size and state, labeled by row as the web button gallery. */
@Composable
private fun ButtonMatrixExample() {
    Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
        ButtonMatrixRow("Intents") {
            LumenButton(onClick = {}) { LumenText("Primary") }
            LumenButton(onClick = {}, intent = LumenButtonIntent.Secondary) { LumenText("Secondary") }
            LumenButton(onClick = {}, intent = LumenButtonIntent.Outline) { LumenText("Outline") }
            LumenButton(onClick = {}, intent = LumenButtonIntent.Quiet) { LumenText("Quiet") }
        }
        ButtonMatrixRow("Tones") {
            LumenButton(onClick = {}, tone = LumenButtonTone.Danger) { LumenText("Delete project") }
            LumenButton(onClick = {}, intent = LumenButtonIntent.Quiet, tone = LumenButtonTone.Danger) { LumenText("Remove draft") }
            LumenButton(onClick = {}, tone = LumenButtonTone.Success) { LumenText("Publish update") }
        }
        ButtonMatrixRow("Sizes") {
            LumenButton(onClick = {}, size = LumenControlSize.Sm) { LumenText("Small") }
            LumenButton(onClick = {}) { LumenText("Medium") }
            LumenButton(onClick = {}, size = LumenControlSize.Lg) { LumenText("Large") }
            LumenIconButton(
                name = LumenIcons.Settings,
                contentDescription = "Settings",
                onClick = {},
                intent = LumenButtonIntent.Outline
            )
        }
        ButtonMatrixRow("States") {
            LumenButton(onClick = {}, loading = true, loadingLabel = "Saving") { LumenText("Saving") }
            LumenButton(onClick = {}, enabled = false) { LumenText("Disabled") }
        }
    }
}

@Composable
private fun ButtonMatrixRow(label: String, content: @Composable () -> Unit) {
    Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
        LumenText(label, variant = LumenTextVariant.Caption, tone = LumenTextTone.Muted)
        FlowRow(
            horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm),
            verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm),
            itemVerticalAlignment = Alignment.CenterVertically
        ) { content() }
    }
}

@Composable
private fun SettingsGroupExample(notificationsEnabled: Boolean, onNotificationsChange: (Boolean) -> Unit) {
    LumenSettingsSection(title = "Preferences", footer = "Changes apply only to this demo.", rows = listOf(
        {
            LumenSettingsRow(
                title = "Demo automatic updates",
                description = "Example state only. The playground does not download updates.",
                graphic = { LumenIcon(LumenIcons.RefreshCw, contentDescription = null) }
            ) {
                LumenToggle(
                    label = "Demo automatic updates",
                    checked = notificationsEnabled,
                    showLabel = false,
                    onCheckedChange = onNotificationsChange,
                    onLabel = "On",
                    offLabel = "Off"
                )
            }
        },
        {
            LumenSettingsRow(
                title = "Connection",
                description = "Local demo workspace",
                graphic = { LumenIcon(LumenIcons.WifiOff, contentDescription = null) }
            ) { LumenText("Offline") }
        }
    ))
}

@Composable
private fun FormsExample(
    email: String,
    onEmailChange: (String) -> Unit,
    notificationsEnabled: Boolean,
    onNotificationsChange: (Boolean) -> Unit,
    accessibilityReviewed: Boolean,
    onAccessibilityReviewedChange: (Boolean) -> Unit,
    profile: String,
    onProfileChange: (String) -> Unit,
    density: String,
    onDensityChange: (String) -> Unit,
    visibleName: String? = null
) {
    var notes by remember { mutableStateOf("Native components now share one documented contract.") }
    val defaultPhoneCountry = remember {
        requireNotNull(LumenPhoneCountries.forRegion("CO"))
    }
    var careTeamPhone by remember {
        mutableStateOf(LumenPhoneNumber.empty(defaultPhoneCountry))
    }

    // Controls sit one token step further apart than the fields inside each group, so groups read as units.
    Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xl)) {
        if (visibleName == null || visibleName == "Text field") TextFieldStatesExample(email, onEmailChange)
        if (visibleName == null || visibleName == "Phone input") {
            LumenPhoneInput(
                value = careTeamPhone,
                onValueChange = { careTeamPhone = it },
                label = "Care team phone number",
                description = careTeamPhone.e164 ?: "Choose a country and enter the complete number."
            )
        }
        if (visibleName == null || visibleName == "Textarea") {
            LumenTextarea(
                value = notes,
                onValueChange = { notes = it },
                label = "Release notes",
                description = "Summarize the native release."
            )
        }
        if (visibleName == null || visibleName == "Field group") {
            LumenFieldGroup(
                label = "Publication checks",
                description = "Contained controls retain independent focus and labels.",
                required = true
            ) {
                LumenCheckbox(
                    label = "Confirm accessibility review",
                    checked = accessibilityReviewed,
                    onCheckedChange = onAccessibilityReviewedChange
                )
            }
        }
        if (visibleName == null || visibleName == "Date field") {
            FocusedFormsExample("Date field")
        }
        if (visibleName == null || visibleName == "Date range field") {
            FocusedFormsExample("Date range field")
        }
        if (visibleName == null || visibleName == "Toggle") {
            LumenToggle(
                label = "Demo notification preference",
                description = "Example state only. The playground does not register for notifications.",
                checked = notificationsEnabled,
                onCheckedChange = onNotificationsChange,
                onLabel = "On",
                offLabel = "Off"
            )
        }
        if (visibleName == null || visibleName == "Settings row") {
            SettingsGroupExample(notificationsEnabled, onNotificationsChange)
        }
        if (visibleName == null || visibleName == "Checkbox") {
            CheckboxStatesExample(accessibilityReviewed, onAccessibilityReviewedChange)
        }
        if (visibleName == null || visibleName == "Radio group") {
            LumenRadioGroup(
                label = "Performance profile",
                options = listOf(
                    LumenSelectionOption("quiet", "Quiet", "Reduce background activity."),
                    LumenSelectionOption("balanced", "Balanced", "Recommended for most projects."),
                    LumenSelectionOption("performance", "Performance", "Prioritize responsiveness.")
                ),
                value = profile,
                onValueChange = onProfileChange
            )
        }
        if (visibleName == null || visibleName == "Segmented control") {
            LumenSegmentedControl(
                label = "Control density",
                options = listOf(
                    LumenSelectionOption("compact", "Compact"),
                    LumenSelectionOption("comfortable", "Comfortable"),
                    LumenSelectionOption("spacious", "Spacious", enabled = false)
                ),
                value = density,
                onValueChange = onDensityChange
            )
        }
        if (visibleName == null || visibleName == "Tabs") {
            TabsExample()
        }
        if (visibleName == null || visibleName == "Picker") {
            FocusedFormsExample("Picker")
        }
        if (visibleName == null || visibleName == "Slider") {
            SliderExample()
        }
    }
}

/** Text field states: a labeled value, a placeholder, an error, disabled and read-only. */
@Composable
private fun TextFieldStatesExample(email: String, onEmailChange: (String) -> Unit) {
    var name by remember { mutableStateOf("") }
    var slug by remember { mutableStateOf("lumen playground") }
    Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Lg)) {
        LumenTextField(
            value = email,
            onValueChange = onEmailChange,
            label = "Email address",
            description = "We only use it for release notes.",
            modifier = Modifier.fillMaxWidth()
        )
        LumenTextField(
            value = name,
            onValueChange = { name = it },
            label = "Project name",
            placeholder = "Acme dashboard",
            modifier = Modifier.fillMaxWidth()
        )
        LumenTextField(
            value = slug,
            onValueChange = { slug = it },
            label = "Project slug",
            errorMessage = "Use letters, numbers, and hyphens.",
            modifier = Modifier.fillMaxWidth()
        )
        LumenTextField(
            value = "Workspace owner",
            onValueChange = {},
            label = "Role",
            enabled = false,
            modifier = Modifier.fillMaxWidth()
        )
        LumenTextField(
            value = "lumen-ws-4f82",
            onValueChange = {},
            label = "Workspace ID",
            readOnly = true,
            modifier = Modifier.fillMaxWidth()
        )
    }
}

/** Checkbox states: unchecked, checked, a mixed parent and a disabled option. */
@Composable
private fun CheckboxStatesExample(reviewed: Boolean, onReviewedChange: (Boolean) -> Unit) {
    var tests by remember { mutableStateOf(true) }
    var screenshots by remember { mutableStateOf(false) }
    val allChecks = tests && screenshots
    Column {
        LumenCheckbox(
            label = "Confirm accessibility review",
            description = "Required before publishing this native component set.",
            checked = reviewed,
            onCheckedChange = onReviewedChange
        )
        LumenCheckbox(
            label = "Release checks",
            checked = allChecks,
            indeterminate = tests != screenshots,
            onCheckedChange = { checked -> tests = checked; screenshots = checked }
        )
        Column(Modifier.padding(start = LumenSpacing.Xl)) {
            LumenCheckbox(label = "Unit tests", checked = tests, onCheckedChange = { tests = it })
            LumenCheckbox(label = "Screenshots", checked = screenshots, onCheckedChange = { screenshots = it })
        }
        LumenCheckbox(
            label = "Publish to the store",
            description = "Available after the release checks pass.",
            checked = false,
            enabled = false,
            onCheckedChange = {}
        )
    }
}

@Composable
private fun TabsExample() {
    var activeTab by remember { mutableStateOf("overview") }
    LumenTabs(
        label = "Workspace views",
        options = listOf(
            LumenSelectionOption("overview", "Overview"),
            LumenSelectionOption("activity", "Activity"),
            LumenSelectionOption("archive", "Archive", enabled = false)
        ),
        value = activeTab,
        onValueChange = { activeTab = it }
    ) { selected ->
        LumenSurface(tone = LumenSurfaceTone.Muted, padding = LumenSurfacePadding.Md) {
            LumenText(
                if (selected == "overview") {
                    "Workspace health is ready."
                } else {
                    "Three components updated today."
                },
                variant = LumenTextVariant.Label
            )
        }
    }
}

@Composable
private fun SliderExample() {
    var sliderValue by remember { mutableFloatStateOf(72f) }
    var stepValue by remember { mutableFloatStateOf(40f) }
    Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Lg)) {
        LumenSlider(
            label = "Documentation coverage",
            value = sliderValue,
            onValueChange = { sliderValue = it },
            valueRange = 0f..100f,
            steps = 99,
            valueLabel = "${sliderValue.toInt()}%",
            tone = if (sliderValue == 100f) LumenMetricTone.Success else LumenMetricTone.Brand
        )
        // Ten intervals or fewer draw step ticks on the track.
        LumenSlider(
            label = "Review rounds",
            value = stepValue,
            onValueChange = { stepValue = it },
            valueRange = 0f..100f,
            steps = 4,
            valueLabel = "${(stepValue / 20f).toInt()} of 5"
        )
        LumenSlider(
            label = "Locked threshold",
            value = 30f,
            onValueChange = {},
            valueRange = 0f..100f,
            valueLabel = "30%",
            enabled = false
        )
    }
}

@Composable
private fun FocusedFormsExample(name: String) {
    var search by remember { mutableStateOf("") }
    var releaseDateMillis by remember { mutableStateOf<Long?>(null) }
    var releaseRange by remember {
        mutableStateOf(LumenDateRangeSelection(startDateMillis = null, endDateMillis = null))
    }
    var pickerProfile by remember { mutableStateOf("balanced") }
    when (name) {
        "Search field" -> LumenSearchField(
            value = search,
            onValueChange = { search = it },
            prompt = "Search projects",
            modifier = Modifier.fillMaxWidth()
        )
        "Tabs" -> TabsExample()
        "Slider" -> SliderExample()
        "Date field" -> LumenDateField(
            label = "Release date",
            value = releaseDateMillis,
            onValueChange = { releaseDateMillis = it },
            description = "Choose when this component becomes available."
        )
        "Date range field" -> LumenDateRangeField(
            label = "Release window",
            value = releaseRange,
            onValueChange = { releaseRange = it },
            description = "Choose the inclusive availability window."
        )
        "Picker" -> LumenPicker(
            label = "Profile",
            value = pickerProfile,
            options = listOf(
                LumenPickerOption("quiet", "Quiet"),
                LumenPickerOption("balanced", "Balanced"),
                LumenPickerOption("performance", "Performance")
            ),
            onValueChange = { pickerProfile = it }
        )
    }
}

@Composable
private fun FeedbackStatesExample(visibleName: String? = null) {
    Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xl)) {
        if (visibleName == null || visibleName == "Skeleton") Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(12.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            LumenSkeleton(width = 44.dp, height = 44.dp, shape = LumenSkeletonShape.Circle)
            Column(
                modifier = Modifier.weight(1f),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                LumenSkeleton(width = 180.dp, height = 16.dp, label = "Loading profile")
                LumenSkeleton(width = 120.dp, height = 12.dp)
            }
        }
        if (visibleName == null || visibleName == "Empty state") LumenEmptyState(
            title = "No projects yet",
            description = "Create your first workspace to get started.",
            graphic = {
                LumenIllustration(
                    variant = LumenIllustrationVariant.Empty,
                    size = LumenIllustrationSize.Sm
                )
            },
            actions = {
                LumenButton(onClick = {}, size = LumenControlSize.Sm) {
                    LumenIcon(LumenIcons.Plus, contentDescription = null, size = LumenIconSize.Sm)
                    Spacer(Modifier.width(LumenSpacing.Xs))
                    LumenText("New project")
                }
            }
        )
        if (visibleName == null || visibleName == "Error state") LumenErrorState(
            title = "Could not load projects",
            description = "Check your connection and try again. Your existing projects are unchanged.",
            kind = LumenErrorStateKind.Error,
            reference = "REQ-4F82",
            actions = {
                LumenButtonGroup {
                    LumenButton(onClick = {}, size = LumenControlSize.Sm) { LumenText("Try again") }
                    LumenButton(onClick = {}, intent = LumenButtonIntent.Secondary, size = LumenControlSize.Sm) {
                        LumenText("Open help")
                    }
                }
            }
        )
    }
}

/** Inline links separated by vertical rules, which fill the row's intrinsic height. */
@Composable
private fun VerticalDividerExample() {
    Row(
        modifier = Modifier.height(IntrinsicSize.Min),
        horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Md),
        verticalAlignment = Alignment.CenterVertically
    ) {
        LumenText("Docs", tone = LumenTextTone.Soft)
        LumenDivider(orientation = Orientation.Vertical)
        LumenText("Support", tone = LumenTextTone.Soft)
        LumenDivider(orientation = Orientation.Vertical)
        LumenText("Privacy", tone = LumenTextTone.Soft)
    }
}

@Composable
private fun DisclosureExample(expanded: Boolean, onExpandedChange: (Boolean) -> Unit) {
    var unframedExpanded by rememberSaveable { mutableStateOf(false) }
    Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
        LumenDisclosure(
            title = "Implementation notes",
            description = "Tap the header to verify native expanded state.",
            expanded = expanded,
            onExpandedChange = onExpandedChange
        ) {
            LumenText("Each adapter owns its native rendering and focus behavior.", tone = LumenTextTone.Soft)
        }
        LumenDisclosure(
            title = "Release notes",
            description = "Unframed, for a disclosure inside a card.",
            expanded = unframedExpanded,
            onExpandedChange = { unframedExpanded = it },
            variant = LumenDisclosureVariant.Unframed
        ) {
            LumenText("The card keeps the only frame, so nothing nests.", tone = LumenTextTone.Soft)
        }
    }
}

@Composable
private fun VisualContentExample(visibleName: String? = null) {
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        if (visibleName == null || visibleName == "Graphic") LumenGraphic(
            size = LumenGraphicSize.Sm,
            tone = LumenGraphicTone.Accent,
            variant = LumenGraphicVariant.Orbit,
            label = "Orbit graphic surrounding the Lumen mark",
            modifier = Modifier.align(Alignment.CenterHorizontally)
        ) {
            LumenIcon(LumenIcons.Sparkles, contentDescription = null)
        }
        if (visibleName == null || visibleName == "Backdrop") LumenBackdrop(
            modifier = Modifier
                .fillMaxWidth()
                .height(176.dp),
            variant = LumenBackdropVariant.Aurora,
            tone = LumenBackdropTone.Brand,
            intensity = LumenBackdropIntensity.Medium
        ) {
            Column(
                modifier = Modifier
                    .align(Alignment.Center)
                    .padding(20.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                LumenBadge("Semantic backdrop", tone = LumenBadgeTone.Accent)
                LumenText("Application content stays interactive", variant = LumenTextVariant.Label)
            }
        }
        if (visibleName == null || visibleName == "Illustration") FlowRow(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Md),
            verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)
        ) {
            LumenIllustration(
                variant = LumenIllustrationVariant.Empty,
                size = LumenIllustrationSize.Sm,
                label = "Empty state illustration"
            )
            LumenIllustration(
                variant = LumenIllustrationVariant.Success,
                size = LumenIllustrationSize.Sm,
                label = "Success illustration"
            )
            LumenIllustration(
                variant = LumenIllustrationVariant.Error,
                size = LumenIllustrationSize.Sm,
                label = "Error illustration"
            )
            LumenIllustration(
                variant = LumenIllustrationVariant.Offline,
                size = LumenIllustrationSize.Sm,
                label = "Offline illustration"
            )
        }
        val colors = LocalLumenTheme.current.colors
        val imageIcon = lumenIconPainter(LumenIcons.Image)
        if (visibleName == null || visibleName == "Image") LumenImage(
            painter = remember(imageIcon, colors.surfaceMuted, colors.inkMuted) {
                ImagePlaceholderPainter(imageIcon, colors.surfaceMuted, colors.inkMuted, iconSize = 40.dp)
            },
            label = "Lumen image placeholder",
            aspectRatio = 16f / 9f,
            modifier = Modifier.fillMaxWidth()
        )
    }
}

@Composable
private fun SystemActionsExample(visibleName: String? = null) {
    var showMenu by remember { mutableStateOf(false) }
    var lastAction by remember { mutableStateOf("No system action selected") }

    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        if (visibleName == null || visibleName == "Menu") Box {
            LumenIconButton(
                name = LumenIcons.EllipsisVertical,
                contentDescription = "Workspace actions",
                onClick = { showMenu = true }
            )
            LumenMenu(
                expanded = showMenu,
                onDismissRequest = { showMenu = false },
                items = listOf(
                    LumenMenuItem("Duplicate", leadingIconName = LumenIcons.Copy) {
                        lastAction = "Workspace duplicated"
                    },
                    LumenMenuItem("Archive", enabled = false, leadingIconName = LumenIcons.Archive) {},
                    LumenMenuItem("Delete", destructive = true, leadingIconName = LumenIcons.Trash) {
                        lastAction = "Workspace deleted"
                    }
                )
            )
        }
        if (visibleName == null || visibleName == "Share button") LumenShareButton(
            payload = LumenSharePayload(
                text = "Explore Lumen UI for Jetpack Compose",
                subject = "Lumen Compose"
            ),
            chooserTitle = "Share Lumen Compose",
            label = "Share component gallery"
        )
        if (visibleName == null || visibleName == "Menu") {
            LumenText(lastAction, variant = LumenTextVariant.Caption, tone = LumenTextTone.Muted)
        }
    }
}

@Composable
private fun NavigationOverlaysExample(initialComponent: String) {
    var showDialog by remember(initialComponent) {
        mutableStateOf(initialComponent.equals("Alert dialog", ignoreCase = true))
    }
    var showSheet by remember(initialComponent) {
        mutableStateOf(initialComponent.equals("Sheet", ignoreCase = true))
    }
    var lastAction by remember { mutableStateOf("No overlay action selected") }

    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        LumenButtonGroup {
            LumenButton(onClick = { showDialog = true }, tone = LumenButtonTone.Danger) {
                Text("Delete dialog")
            }
            LumenButton(onClick = { showSheet = true }, intent = LumenButtonIntent.Secondary) {
                Text("Open sheet")
            }
        }
        LumenText(lastAction, variant = LumenTextVariant.Caption, tone = LumenTextTone.Muted)
    }

    LumenAlertDialog(
        closeLabel = "Close confirmation",
        visible = showDialog,
        title = "Delete workspace?",
        description = "This controlled example requires explicit confirmation.",
        confirmLabel = "Delete",
        destructive = true,
        onConfirm = {
            lastAction = "Workspace deleted"
            showDialog = false
        },
        onDismiss = { showDialog = false }
    )
    LumenSheet(
        visible = showSheet,
        title = "Publish component",
        closeLabel = "Close publishing sheet",
        description = "Review the native release before publishing.",
        onDismiss = { showSheet = false },
        actions = {
            LumenButton(onClick = { showSheet = false }) { Text("Done") }
        }
    ) {
        LumenStatusBar(
            message = "Accessibility and API checks passed",
            tone = LumenMetricTone.Success
        )
    }
}

@Composable
private fun NavigationExample(initialComponent: String) {
    var destination by remember { mutableStateOf("home") }
    var reselectionCount by remember { mutableIntStateOf(0) }
    val scrollState = rememberLumenNavigationBarScrollState()
    // Catalog icons load from resources, so the items are built during composition.
    val items = listOf(
        lumenNavigationItem(value = "home", label = "Home", iconName = LumenIcons.House),
        lumenNavigationItem(
            value = "search",
            label = "Search",
            iconName = LumenIcons.Search,
            badge = LumenNavigationBadge.count(7)
        ),
        lumenNavigationItem(
            value = "settings",
            label = "Settings",
            iconName = LumenIcons.Settings,
            badge = LumenNavigationBadge.dot("Settings require attention")
        )
    )

    Column(
        modifier = Modifier.lumenNavigationBarScrollBehavior(scrollState),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        LumenNavigationBarAccessory {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                LumenText("Uploading component screenshots", variant = LumenTextVariant.Label)
                LumenBadge("3", tone = LumenBadgeTone.Accent)
            }
        }
        LumenNavigationBar(
            items = items,
            selectedValue = destination,
            onValueChange = { destination = it },
            onReselect = { reselectionCount += 1 },
            scrollState = scrollState
        )
        if (initialComponent.equals("Navigation bar scroll behavior", ignoreCase = true)) {
            LumenButtonGroup {
                LumenButton(
                    onClick = scrollState::hide,
                    intent = LumenButtonIntent.Secondary
                ) {
                    Text("Hide on scroll")
                }
                LumenButton(
                    onClick = scrollState::show,
                    intent = LumenButtonIntent.Secondary
                ) {
                    Text("Show on scroll")
                }
            }
        }
        LumenText(
            "Selected: $destination · reselected $reselectionCount times",
            variant = LumenTextVariant.Caption,
            tone = LumenTextTone.Muted
        )
        LumenAdaptiveNavigationScaffold(
            items = items,
            selectedValue = destination,
            onValueChange = { destination = it },
            onReselect = { reselectionCount += 1 },
            modifier = Modifier
                .fillMaxWidth()
                .height(280.dp)
        ) {
            Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                LumenEmptyState(
                    title = "Adaptive $destination destination",
                    description = "Resize the window to switch between Material bar and rail."
                )
            }
        }
    }
}

@Composable
private fun FeedbackExample(
    showBanner: Boolean,
    onBannerVisibilityChange: (Boolean) -> Unit,
    visibleName: String? = null
) {
    var shownToasts by remember { mutableStateOf(setOf("saved", "storage", "upload")) }

    // Feedback groups sit a full token step apart so stacked alerts and toasts stay distinct.
    Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xl)) {
        if (visibleName == null || visibleName == "Badge") {
            Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
                FlowRow(horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm), verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
                    LumenBadge("Draft")
                    LumenBadge("Ready", tone = LumenBadgeTone.Success)
                    LumenBadge("Review", tone = LumenBadgeTone.Warning)
                    LumenBadge("Blocked", tone = LumenBadgeTone.Danger)
                    LumenBadge("Beta", tone = LumenBadgeTone.Accent)
                }
                FlowRow(horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm), verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
                    LumenBadge("New", variant = LumenBadgeVariant.Solid)
                    LumenBadge("Live", tone = LumenBadgeTone.Success, variant = LumenBadgeVariant.Solid)
                    LumenBadge("Overdue", tone = LumenBadgeTone.Danger, variant = LumenBadgeVariant.Solid)
                    LumenBadge("Internal", variant = LumenBadgeVariant.Outline)
                    LumenBadge("Deprecated", tone = LumenBadgeTone.Warning, variant = LumenBadgeVariant.Outline)
                }
            }
        }
        if (visibleName == null || visibleName == "Spinner") {
            Row(horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm), verticalAlignment = Alignment.CenterVertically) {
                LumenSpinner(label = "Loading component data")
                LumenText("Loading component data", variant = LumenTextVariant.Caption, tone = LumenTextTone.Muted)
            }
        }
        if (visibleName == null || visibleName == "Alert") {
            Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
                AlertExample(LumenAlertVariant.Default, "Heads up", "Native components share one documented contract.")
                AlertExample(LumenAlertVariant.Success, "Playground is ready", "This screen uses the real lumen-compose module.")
                AlertExample(LumenAlertVariant.Warning, "Review pending", "Two components still need an accessibility pass.")
                AlertExample(LumenAlertVariant.Destructive, "Publishing failed", "The store rejected the build. Check the signing key.")
            }
        }
        if (visibleName == null || visibleName == "Progress") LumenProgress(value = 86f, label = "Documentation coverage", segments = 8)
        if ((visibleName == null || visibleName == "Banner") && showBanner) {
            LumenBanner(
                title = "Native structured feedback",
                description = "Dismiss this notice to exercise local state.",
                variant = LumenBannerVariant.Accent,
                onDismiss = { onBannerVisibilityChange(false) }
            )
        } else if (visibleName == null || visibleName == "Banner") {
            LumenButton(
                onClick = { onBannerVisibilityChange(true) },
                intent = LumenButtonIntent.Outline
            ) {
                LumenText("Restore banner")
            }
        }
        if (visibleName == null || visibleName == "Toast") {
            Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
                if ("saved" in shownToasts) LumenToast(
                    title = "Changes saved",
                    description = "All shared native catalogs were updated.",
                    variant = LumenBannerVariant.Success,
                    onDismiss = { shownToasts = shownToasts - "saved" }
                )
                if ("storage" in shownToasts) LumenToast(
                    title = "Storage almost full",
                    description = "Archive old screenshots to free space.",
                    variant = LumenBannerVariant.Warning,
                    onDismiss = { shownToasts = shownToasts - "storage" }
                )
                if ("upload" in shownToasts) LumenToast(
                    title = "Upload failed",
                    description = "The capture could not be sent.",
                    variant = LumenBannerVariant.Destructive,
                    onDismiss = { shownToasts = shownToasts - "upload" },
                    action = {
                        LumenButton(onClick = {}, intent = LumenButtonIntent.Outline, size = LumenControlSize.Sm) {
                            LumenText("Retry")
                        }
                    }
                )
                if (shownToasts.size < 3) {
                    LumenButton(
                        onClick = { shownToasts = setOf("saved", "storage", "upload") },
                        intent = LumenButtonIntent.Quiet
                    ) { LumenText("Show all toasts") }
                }
            }
        }
        if (visibleName == null) LumenStatusBar(
            message = "All Android verification gates passed",
            tone = LumenMetricTone.Success
        )
    }
}

@Composable
private fun AlertExample(variant: LumenAlertVariant, title: String, description: String) {
    LumenAlert(modifier = Modifier.fillMaxWidth(), variant = variant) {
        Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)) {
            LumenText(title, variant = LumenTextVariant.Label)
            LumenText(description, variant = LumenTextVariant.Caption, tone = LumenTextTone.Soft)
        }
    }
}

@Composable
private fun DataExample(saved: Boolean, onToggleSaved: () -> Unit, visibleName: String? = null) {
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        if (visibleName == null || visibleName == "Section header") LumenSectionHeader(
            title = "Workspace",
            subtitle = "Shared native contracts",
            count = "28",
            actions = {
                LumenButton(
                    onClick = onToggleSaved,
                    intent = LumenButtonIntent.Secondary,
                    size = LumenControlSize.Sm
                ) {
                    LumenText("Refresh")
                }
            }
        )
        if (visibleName == null) Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            LumenStat(
                label = "Shared components",
                value = "28",
                modifier = Modifier.weight(1f),
                detail = "Across three adapters",
                trend = LumenStatTrend("Increased 12%", LumenStatTrendDirection.Up, LumenMetricTone.Success),
                tone = LumenMetricTone.Accent
            )
            LumenStat(
                label = "Verification",
                value = "Passing",
                modifier = Modifier.weight(1f),
                detail = "All repository gates",
                tone = LumenMetricTone.Success
            )
        }
        if (visibleName == null || visibleName == "Gauge") {
            // The ring centers in the available width, as the iOS and React Native gauges do.
            LumenGauge(
                label = "Coverage",
                value = 86f,
                valueLabel = "86%",
                tone = LumenMetricTone.Success,
                modifier = Modifier.fillMaxWidth()
            )
        }
        if (visibleName == "Gauge") {
            LumenGauge(
                label = "Segmented readiness",
                value = 62.5f,
                valueLabel = "62.5%",
                tone = LumenMetricTone.Success,
                modifier = Modifier.fillMaxWidth(),
                segments = 8
            )
        }
        if (visibleName == "Avatar") {
            val colors = LocalLumenTheme.current.colors
            val portrait = remember(colors) { AvatarArtPainter(colors.brandSoft, colors.brand, colors.surface) }
            Row(horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Md), verticalAlignment = Alignment.CenterVertically) {
                LumenAvatar(painter = portrait, size = LumenAvatarSize.Lg, label = "Ana Ruiz")
                LumenAvatar(fallback = "LU", size = LumenAvatarSize.Lg, label = "Lumen UI", rounded = true)
                LumenAvatar(painter = portrait, size = LumenAvatarSize.Md, label = "Ana Ruiz", rounded = true)
                LumenAvatar(fallback = "SM", size = LumenAvatarSize.Md, label = "Santiago Molina")
                LumenAvatar(fallback = "JD", size = LumenAvatarSize.Sm, label = "Jordan Diaz")
            }
        }
        if (visibleName == null || visibleName == "List row") Column {
            // Tapping a row selects it, as a list beside its open detail.
            var selectedRow by rememberSaveable { mutableStateOf("docs") }
            LumenListRow(
                leading = { LumenIcon(LumenIcons.FileText, contentDescription = null, tint = LocalLumenTheme.current.colors.inkSoft) },
                trailing = { LumenBadge("Live", tone = LumenBadgeTone.Success) },
                selected = selectedRow == "docs",
                onClick = { selectedRow = "docs" }
            ) {
                Column {
                    LumenText("Production docs", variant = LumenTextVariant.Label)
                    LumenText("Ready for review · updated 2 hours ago", variant = LumenTextVariant.Caption, tone = LumenTextTone.Muted)
                }
            }
            LumenDivider()
            LumenListRow(
                leading = { LumenAvatar(fallback = "LU", size = LumenAvatarSize.Md, label = "Lumen UI") },
                trailing = {
                    LumenBadge(
                        if (saved) "Saved" else "Draft",
                        tone = if (saved) LumenBadgeTone.Success else LumenBadgeTone.Neutral
                    )
                },
                selected = selectedRow == "lumen",
                onClick = { selectedRow = "lumen" }
            ) {
                Column {
                    LumenText("Lumen UI", variant = LumenTextVariant.Label)
                    LumenText("Native design system", variant = LumenTextVariant.Caption, tone = LumenTextTone.Muted)
                }
            }
        }
    }
}

/** A stat on the canvas, beside a second stat, so the stat card is never nested in a preview card. */
@Composable
private fun StatExample() {
    Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
        LumenStat(
            "Revenue", "$12,400", modifier = Modifier.fillMaxWidth(), detail = "Compared with last month",
            trend = LumenStatTrend("Increased 12%", LumenStatTrendDirection.Up, LumenMetricTone.Success)
        )
        LumenStat(
            "Open incidents", "3", modifier = Modifier.fillMaxWidth(), detail = "Two need an owner",
            trend = LumenStatTrend("Up 1 since Monday", LumenStatTrendDirection.Up, LumenMetricTone.Danger),
            tone = LumenMetricTone.Danger
        )
    }
}

/** A card with a header, a description and a footer action, shown on the canvas. */
@Composable
private fun CardExample() {
    LumenCard(modifier = Modifier.fillMaxWidth()) {
        Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Lg)) {
            Row(horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Md), verticalAlignment = Alignment.Top) {
                Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)) {
                    LumenText("Project workspace", variant = LumenTextVariant.Label)
                    LumenText("Updated 2 hours ago", variant = LumenTextVariant.Caption, tone = LumenTextTone.Muted)
                }
                LumenBadge("Active", tone = LumenBadgeTone.Success)
            }
            LumenText(
                "Shared components, native interactions and release checks for every platform.",
                tone = LumenTextTone.Soft
            )
            LumenDivider()
            Row(horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm, Alignment.End), modifier = Modifier.fillMaxWidth()) {
                LumenButton(onClick = {}, intent = LumenButtonIntent.Quiet, size = LumenControlSize.Sm) { LumenText("Archive") }
                LumenButton(onClick = {}, size = LumenControlSize.Sm) { LumenText("Open project") }
            }
        }
    }
}

/** Token-based portrait art for the image avatar: a tinted backdrop with a simple silhouette. */
private class AvatarArtPainter(
    private val background: Color,
    private val figure: Color,
    private val highlight: Color
) : Painter() {
    override val intrinsicSize = Size(96f, 96f)

    override fun DrawScope.onDraw() {
        drawRect(
            brush = Brush.linearGradient(listOf(background, figure.copy(alpha = 0.35f)), Offset.Zero, Offset(size.width, size.height))
        )
        val unit = size.minDimension
        drawCircle(figure, radius = unit * 0.19f, center = Offset(size.width / 2f, unit * 0.4f))
        drawCircle(figure, radius = unit * 0.36f, center = Offset(size.width / 2f, unit * 1.02f))
        drawCircle(highlight.copy(alpha = 0.35f), radius = unit * 0.06f, center = Offset(size.width * 0.44f, unit * 0.34f))
    }
}

/** A muted frame with the catalog image icon centered, standing in for artwork that has not loaded. */
private class ImagePlaceholderPainter(
    private val icon: Painter,
    private val background: Color,
    private val tint: Color,
    private val iconSize: Dp
) : Painter() {
    override val intrinsicSize = Size(640f, 360f)

    override fun DrawScope.onDraw() {
        drawRect(background)
        val side = iconSize.toPx()
        translate(left = (size.width - side) / 2f, top = (size.height - side) / 2f) {
            with(icon) { draw(Size(side, side), colorFilter = ColorFilter.tint(tint)) }
        }
    }
}

/** Deterministic fixture selected by the existing component launch extra. */
@Composable
private fun ButtonToneAudit(state: String) {
    var activationCount by remember { mutableStateOf(0) }
    val hierarchies = listOf(LumenButtonIntent.Primary, LumenButtonIntent.Secondary, LumenButtonIntent.Quiet)
    LumenSurface(modifier = Modifier.fillMaxSize().statusBarsPadding().navigationBarsPadding(),
        tone = LumenSurfaceTone.Canvas, padding = LumenSurfacePadding.None, radius = LumenSurfaceRadius.None) {
        LazyColumn(contentPadding = androidx.compose.foundation.layout.PaddingValues(20.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp)) {
            item {
                LumenText("Native actions", variant = LumenTextVariant.Title)
                LumenText("Compose · $state · Activations: $activationCount", tone = LumenTextTone.Soft)
            }
            items(hierarchies) { hierarchy ->
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    LumenText(hierarchy.name, variant = LumenTextVariant.Label)
                    for (tone in LumenButtonTone.entries) {
                        val danger = tone == LumenButtonTone.Danger
                        val label = if (danger) "Remove device" else "Connect device"
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            LumenButton(onClick = { activationCount += 1 }, intent = hierarchy, tone = tone,
                                loading = state == "loading", enabled = state != "disabled") { LumenText(label) }
                            LumenIconButton(name = if (danger) LumenIcons.Trash else LumenIcons.Plus,
                                contentDescription = label, onClick = { activationCount += 1 }, intent = hierarchy,
                                tone = tone, enabled = state != "disabled" && state != "loading")
                        }
                    }
                }
            }
        }
    }
}
