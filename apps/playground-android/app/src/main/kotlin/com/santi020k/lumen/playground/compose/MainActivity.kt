package com.santi020k.lumen.playground.compose

import android.os.Bundle
import androidx.activity.enableEdgeToEdge
import androidx.activity.SystemBarStyle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.compose.BackHandler
import androidx.core.view.WindowCompat
import androidx.compose.foundation.background
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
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
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.graphics.painter.Painter
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalSoftwareKeyboardController
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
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
import com.santi020k.lumen.LumenBarChart
import com.santi020k.lumen.LumenCard
import com.santi020k.lumen.LumenCardVariant
import com.santi020k.lumen.LumenCheckbox
import com.santi020k.lumen.LumenChip
import com.santi020k.lumen.LumenChartDatum
import com.santi020k.lumen.LumenChartSeries
import com.santi020k.lumen.LumenChartX
import com.santi020k.lumen.LumenComboChart
import com.santi020k.lumen.LumenComboMark
import com.santi020k.lumen.LumenControlSize
import com.santi020k.lumen.LumenDateField
import com.santi020k.lumen.LumenDateRangeField
import com.santi020k.lumen.LumenDateRangeSelection
import com.santi020k.lumen.LumenDivider
import com.santi020k.lumen.LumenDisclosure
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
import com.santi020k.lumen.LumenHeatmap
import com.santi020k.lumen.LumenCalendarHeatmap
import com.santi020k.lumen.LumenCalendarHeatmapDatum
import com.santi020k.lumen.LumenFunnelChart
import com.santi020k.lumen.LumenFunnelDatum
import com.santi020k.lumen.LumenBoxPlot
import com.santi020k.lumen.LumenBoxPlotDatum
import com.santi020k.lumen.LumenChartLabels
import com.santi020k.lumen.LumenHeatmapColorScale
import com.santi020k.lumen.LumenComparisonDatum
import com.santi020k.lumen.LumenDumbbellChart
import com.santi020k.lumen.LumenLollipopChart
import com.santi020k.lumen.LumenBulletChart
import com.santi020k.lumen.LumenBulletRange
import com.santi020k.lumen.LumenHistogram
import com.santi020k.lumen.LumenHistogramBin
import com.santi020k.lumen.LumenWaterfallChart
import com.santi020k.lumen.LumenWaterfallDatum
import com.santi020k.lumen.LumenWaterfallKind
import com.santi020k.lumen.LumenHeatmapDatum
import com.santi020k.lumen.LumenIcon
import com.santi020k.lumen.LumenIconButton
import com.santi020k.lumen.LumenIconName
import com.santi020k.lumen.LumenIconSize
import com.santi020k.lumen.LumenImage
import com.santi020k.lumen.LumenIllustration
import com.santi020k.lumen.LumenIllustrationSize
import com.santi020k.lumen.LumenIllustrationVariant
import com.santi020k.lumen.LumenListRow
import com.santi020k.lumen.LumenLineChart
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
import com.santi020k.lumen.LumenPieChart
import com.santi020k.lumen.LumenRadioGroup
import com.santi020k.lumen.LumenRangeChart
import com.santi020k.lumen.LumenRangeDatum
import com.santi020k.lumen.LumenSearchField
import com.santi020k.lumen.LumenScatterChart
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
import com.santi020k.lumen.LumenSparkline
import com.santi020k.lumen.LumenSlider
import com.santi020k.lumen.LumenStat
import com.santi020k.lumen.LumenStatTrend
import com.santi020k.lumen.LumenStatTrendDirection
import com.santi020k.lumen.LumenSettingsGroup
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
                )
            )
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
    onResolvedScheme: (Boolean) -> Unit
) {
    var scheme by rememberSaveable(initialScheme) { mutableStateOf(initialScheme) }
    var themePreset by rememberSaveable(initialTheme) { mutableStateOf(initialTheme) }
    val darkTheme = when (scheme) {
        PlaygroundScheme.System -> isSystemInDarkTheme()
        PlaygroundScheme.Light -> false
        PlaygroundScheme.Dark -> true
    }
    SideEffect { onResolvedScheme(darkTheme) }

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
                catalog = playgroundSections.map { section ->
                    CatalogCategorySummary(section.title, section.names.size)
                },
                components = { category ->
                    PlaygroundContent(
                        darkTheme = darkTheme,
                        initialComponent = "",
                        enhancedDiscovery = true,
                        onToggleTheme = { scheme = if (darkTheme) PlaygroundScheme.Light else PlaygroundScheme.Dark },
                        initialCategory = category
                    )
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
    initialCategory: String? = null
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
    var focusedComponent by rememberSaveable(initialCategory) { mutableStateOf<String?>(null) }
    val focusManager = LocalFocusManager.current
    val keyboardController = LocalSoftwareKeyboardController.current
    val component = focusedComponent ?: initialComponent
    val displayQuery = focusedComponent ?: query
    val exactMatch = !enhancedDiscovery || focusedComponent != null
    val browseListState = rememberLazyListState()
    val detailListState = rememberLazyListState()
    BackHandler(enabled = focusedComponent != null) { focusedComponent = null }
    val visibleSections = playgroundSections.filter { section ->
        (selectedCategory == ALL_CATEGORIES || section.title == selectedCategory) &&
            section.names.any { matchesComponentQuery(it, displayQuery, exact = exactMatch) }
    }
    val visibleCount = visibleSections.sumOf { section ->
        section.names.count { matchesComponentQuery(it, displayQuery, exact = exactMatch) }
    }

    val filtered = query.isNotBlank() || selectedCategory != ALL_CATEGORIES
    val resetFilters = {
        query = ""
        selectedCategory = ALL_CATEGORIES
    }

    BoxWithConstraints(modifier = Modifier.fillMaxSize()) {
        val gutter = maxOf(20.dp, (maxWidth - 880.dp) / 2)
        val catalogColumns = if (playgroundUsesPairedPanes((maxWidth - gutter * 2).value, LocalDensity.current.fontScale)) 2 else 1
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
                verticalArrangement = Arrangement.spacedBy(16.dp)
            ) {
                item {
                    if (focusedComponent != null) {
                        Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
                            LumenButton(onClick = { focusedComponent = null }, intent = LumenButtonIntent.Quiet) {
                                LumenIcon(LumenIconName.ArrowLeft, contentDescription = null)
                                Text("Back to components")
                            }
                            PlaygroundPageHeader(
                                title = component,
                                description = "Try the controls and see how they respond.",
                                trailing = { SchemeToggle(darkTheme, onToggleTheme) }
                            )
                        }
                    } else if (enhancedDiscovery) {
                        CatalogHeader(darkTheme = darkTheme, onToggleTheme = onToggleTheme)
                    } else {
                        CaptureCatalogHeader(darkTheme = darkTheme, onToggleTheme = onToggleTheme)
                    }
                }

                if (focusedComponent == null) item {
                    LumenSearchField(
                        value = query,
                        onValueChange = { value ->
                            query = value
                            if (enhancedDiscovery && value.isNotBlank()) selectedCategory = ALL_CATEGORIES
                        },
                        prompt = "Search components",
                        modifier = Modifier.fillMaxWidth()
                    )
                }

                if (enhancedDiscovery && focusedComponent == null) {
                    item {
                        LazyRow(
                            modifier = Modifier.semantics { contentDescription = "Component categories" },
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            items(listOf(ALL_CATEGORIES) + playgroundSections.map { it.title }) { category ->
                                LumenChip(
                                    label = category,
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

                if (focusedComponent == null) item {
                    Row(
                        modifier = Modifier.fillMaxWidth().heightIn(min = 40.dp),
                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        LumenText(
                            "$visibleCount ${if (visibleCount == 1) "component" else "components"}",
                            modifier = Modifier.weight(1f),
                            variant = LumenTextVariant.Label
                        )
                        if (enhancedDiscovery && filtered) {
                            LumenButton(onClick = resetFilters, intent = LumenButtonIntent.Quiet, size = LumenControlSize.Sm) {
                                Text("Reset filters")
                            }
                        } else {
                            LumenText(
                                if (enhancedDiscovery) "All categories" else "Android · Compose",
                                variant = LumenTextVariant.Caption,
                                tone = LumenTextTone.Muted
                            )
                        }
                    }
                }

                if (enhancedDiscovery && focusedComponent == null) {
                    items(visibleSections, key = { it.title }) { section ->
                        val names = section.names.filter { matchesComponentQuery(it, query) }
                        PlaygroundOpenSection(
                            title = section.title,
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
                    ComponentSection(section, sectionCount) {
                        CatalogParityExamples(section.names.filter {
                            it in parityExampleNames && matchesComponentQuery(it, displayQuery, exact = exactMatch)
                        })
                        if (displayQuery in parityExampleNames) Unit else if (component in v4AdditionNames) V4AdditionsExample(component) else when (section.title) {
                            "Foundations" -> Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
                                if (focusedComponent == null || focusedComponent in setOf("Theme", "Text", "Surface", "Icon", "Icon button")) {
                                    FoundationsExample(focusedComponent)
                                }
                                if (focusedComponent == null || focusedComponent in setOf("Graphic", "Backdrop", "Illustration", "Image")) {
                                    VisualContentExample(focusedComponent)
                                }
                            }
                            "Actions" -> if (component == "Tooltip") { TooltipExample() } else Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
                                if (focusedComponent == null || focusedComponent in setOf("Button", "Button group", "Chip", "Floating action button")) {
                                    ActionsExample(focusedComponent)
                                }
                                if (focusedComponent == null || focusedComponent in setOf("Menu", "Share button")) {
                                    SystemActionsExample(focusedComponent)
                                }
                                if (focusedComponent == null) TooltipExample()
                            }
                            "Forms" -> if (component in setOf("Date field", "Date range field", "Picker", "Tabs", "Slider") || focusedComponent == "Search field") {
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
                                visibleName = focusedComponent
                                )
                                if (focusedComponent == null) {
                                    AdvancedFormsExample()
                                    SecureFormsExample()
                                }
                            }
                            "Feedback" -> if (component == "Divider") {
                                Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
                                    LumenText("Workspace settings")
                                    LumenDivider()
                                    LumenText("Account preferences")
                                }
                            } else if (component == "Empty state") {
                                FeedbackStatesExample(component)
                            } else if (component == "Pull to refresh") {
                                PullToRefreshExample()
                            } else Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
                                if (focusedComponent == null || focusedComponent in setOf("Badge", "Spinner", "Alert", "Toast", "Progress", "Banner")) {
                                    FeedbackExample(
                                        showBanner = showBanner,
                                        onBannerVisibilityChange = { showBanner = it },
                                        visibleName = focusedComponent
                                    )
                                }
                                if (focusedComponent == null || focusedComponent in setOf("Skeleton", "Error state")) {
                                    FeedbackStatesExample(focusedComponent)
                                }
                                if (focusedComponent == null) PullToRefreshExample()
                            }
                            "Data" -> if (component in setOf("Media viewport", "Media thumbnail", "Media filmstrip")) { MediaWorkspaceExample(component) } else if (component in setOf("Sparkline", "Line chart", "Bar chart", "Pie chart", "Scatter chart", "Waterfall chart", "Lollipop chart", "Dumbbell chart", "Bullet chart", "Histogram", "Calendar heatmap", "Funnel chart", "Box plot", "Heatmap", "Range chart", "Combo chart")) { ChartExample(setOf(component)) } else if (component == "Image comparison") { ImageComparisonExample() } else if (component == "Stat") {
                                LumenStat("Revenue", "$12,400", modifier = Modifier.fillMaxWidth(), detail = "Compared with last month",
                                    trend = LumenStatTrend("Increased 12%", LumenStatTrendDirection.Up, LumenMetricTone.Success))
                            } else if (component in setOf("Avatar", "List row", "Section header", "Gauge")) {
                                DataExample(saved = saved, onToggleSaved = { saved = !saved }, visibleName = component)
                            } else if (component == "Disclosure") {
                                DisclosureExample(expanded = disclosureExpanded, onExpandedChange = { disclosureExpanded = it })
                            } else if (component == "Status bar") {
                                LumenStatusBar(message = "Accessibility and API checks passed", tone = LumenMetricTone.Success)
                            } else if (component == "Card") {
                                LumenCard(modifier = Modifier.fillMaxWidth()) {
                                    Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
                                        LumenText("Project workspace", variant = LumenTextVariant.Label)
                                        LumenText("Shared components and native interactions.", tone = LumenTextTone.Soft)
                                    }
                                }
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
                                if (focusedComponent == null || focusedComponent in setOf("Alert dialog", "Sheet")) {
                                    NavigationOverlaysExample(component)
                                }
                                if (focusedComponent == null || focusedComponent !in setOf("Alert dialog", "Sheet")) {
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
                            graphic = { LumenIcon(LumenIconName.SearchX, contentDescription = null, size = LumenIconSize.Lg) },
                            actions = {
                                LumenButton(onClick = resetFilters, intent = LumenButtonIntent.Secondary) {
                                    Text("Reset filters")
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
private fun CatalogHeader(darkTheme: Boolean, onToggleTheme: () -> Unit) {
    val componentCount = playgroundSections.sumOf { it.names.size }
    PlaygroundPageHeader(
        title = "Components",
        description = "Search $componentCount components across ${playgroundSections.size} categories.",
        meta = "lumen-compose $playgroundLumenVersion",
        trailing = { SchemeToggle(darkTheme, onToggleTheme) }
    )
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

@Composable
private fun SchemeToggle(darkTheme: Boolean, onToggleTheme: () -> Unit) {
    LumenIconButton(
        name = if (darkTheme) LumenIconName.Sun else LumenIconName.Moon,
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
                icon = LumenIconName.BookOpen,
                onClick = { uriHandler.openUri("https://lumen.santi020k.com/docs/android") },
                external = true
            )
            LumenDivider()
            PlaygroundLinkRow(
                title = "Feedback & support",
                description = "Questions, ideas and bug reports",
                icon = LumenIconName.LifeBuoy,
                onClick = { uriHandler.openUri("https://lumen.santi020k.com/support") },
                external = true
            )
            LumenDivider()
            PlaygroundLinkRow(
                title = "Privacy",
                description = "No data leaves this device",
                icon = LumenIconName.ShieldCheck,
                onClick = { uriHandler.openUri("https://lumen.santi020k.com/privacy") },
                external = true
            )
        }
    }
}

/** A category heading on the canvas above one contained preview surface. */
@Composable
private fun ComponentSection(
    section: PlaygroundSection,
    visibleCount: Int,
    content: @Composable () -> Unit
) {
    PlaygroundOpenSection(
        title = section.title,
        modifier = Modifier.padding(top = 12.dp),
        subtitle = section.description,
        count = visibleCount.toString()
    ) {
        LumenCard(modifier = Modifier.fillMaxWidth(), padding = LumenSurfacePadding.Lg) {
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
                        LumenIcon(LumenIconName.Search, contentDescription = "Search")
                        LumenIcon(LumenIconName.BrandGithub, contentDescription = "GitHub")
                    }
                    if (visibleName == null || visibleName in setOf("Theme", "Text", "Surface")) {
                        LumenText("Shared native foundations", variant = LumenTextVariant.Label)
                    }
                }
                if (visibleName == null || visibleName == "Icon button") LumenIconButton(
                    name = LumenIconName.Check,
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

    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
        if (visibleName == null || visibleName == "Button" || visibleName == "Button group") {
            LumenButtonGroup {
                LumenButton(onClick = {}) { Text("Primary") }
                LumenButton(onClick = {}, intent = LumenButtonIntent.Secondary) { Text("Secondary") }
            }
        }
        FlowRow(horizontalArrangement = Arrangement.spacedBy(10.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            if (visibleName == null || visibleName == "Button") {
                LumenButton(onClick = {}, intent = LumenButtonIntent.Danger) { Text("Danger") }
                LumenButton(onClick = {}, loading = true) { Text("Loading") }
                LumenButton(onClick = {}, enabled = false) { Text("Disabled") }
            }
            if (visibleName == null || visibleName == "Chip") {
                LumenChip(
                    label = "Design",
                    selected = designSelected,
                    onClick = { designSelected = !designSelected }
                )
            }
        }
        if (visibleName == null || visibleName == "Floating action button") {
            FlowRow(horizontalArrangement = Arrangement.spacedBy(10.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                LumenFloatingActionButton(
                    name = LumenIconName.Plus,
                    contentDescription = "Create component",
                    onClick = {}
                )
                LumenFloatingActionButton(
                    name = LumenIconName.Plus,
                    contentDescription = "Create urgent component",
                    onClick = {},
                    intent = LumenFloatingActionButtonIntent.Danger,
                    size = LumenFloatingActionButtonSize.Small
                )
            }
        }
    }
}

@Composable
private fun SettingsGroupExample(notificationsEnabled: Boolean, onNotificationsChange: (Boolean) -> Unit) {
    LumenSettingsGroup(rows = listOf(
        {
            LumenSettingsRow(
                title = "Demo automatic updates",
                description = "Example state only. The playground does not download updates.",
                graphic = { LumenIcon(LumenIconName.RefreshCw, contentDescription = null) }
            ) {
                LumenToggle(
                    label = "Demo automatic updates",
                    checked = notificationsEnabled,
                    showLabel = false,
                    onCheckedChange = onNotificationsChange
                )
            }
        },
        {
            LumenSettingsRow(
                title = "Connection",
                description = "Local demo workspace",
                graphic = { LumenIcon(LumenIconName.WifiOff, contentDescription = null) }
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

    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        if (visibleName == null || visibleName == "Text field") {
            LumenTextField(
                value = email,
                onValueChange = onEmailChange,
                label = "Email address",
                modifier = Modifier.fillMaxWidth()
            )
        }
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
        if (visibleName == null || visibleName == "Text field") {
            LumenTextField(
                value = "lumen playground",
                onValueChange = {},
                label = "Project slug",
                error = true,
                errorMessage = "Use letters, numbers, and hyphens.",
                modifier = Modifier.fillMaxWidth()
            )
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
                onCheckedChange = onNotificationsChange
            )
        }
        if (visibleName == null || visibleName == "Settings row") {
            SettingsGroupExample(notificationsEnabled, onNotificationsChange)
        }
        if (visibleName == null || visibleName == "Checkbox") {
            LumenCheckbox(
                label = "Confirm accessibility review",
                description = "Required before publishing this native component set.",
                checked = accessibilityReviewed,
                onCheckedChange = onAccessibilityReviewedChange
            )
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
    LumenSlider(
        label = "Documentation coverage",
        value = sliderValue,
        onValueChange = { sliderValue = it },
        valueRange = 0f..100f,
        steps = 99,
        valueLabel = "${sliderValue.toInt()}%"
    )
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
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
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
            title = "No pending reviews",
            description = "Every Compose component has an owner and verification state.",
            graphic = {
                LumenIllustration(
                    variant = LumenIllustrationVariant.Success,
                    size = LumenIllustrationSize.Sm
                )
            },
            actions = {
                LumenButton(onClick = {}, intent = LumenButtonIntent.Secondary) {
                    Text("View release")
                }
            }
        )
        if (visibleName == null || visibleName == "Error state") LumenErrorState(
            title = "Could not load projects",
            description = "Check your connection and try again.",
            kind = LumenErrorStateKind.Offline,
            reference = "REQ-4F82",
            actions = {
                LumenButton(onClick = {}, intent = LumenButtonIntent.Secondary) {
                    Text("Try again")
                }
            }
        )
    }
}

@Composable
private fun DisclosureExample(expanded: Boolean, onExpandedChange: (Boolean) -> Unit) {
    LumenDisclosure(
        title = "Implementation notes",
        description = "Tap the header to verify native expanded state.",
        expanded = expanded,
        onExpandedChange = onExpandedChange
    ) {
        LumenText("Each adapter owns its native rendering and focus behavior.", tone = LumenTextTone.Soft)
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
            LumenIcon(LumenIconName.Sparkles, contentDescription = null)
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
                variant = LumenIllustrationVariant.Offline,
                size = LumenIllustrationSize.Sm,
                label = "Offline illustration"
            )
        }
        val colors = LocalLumenTheme.current.colors
        val imageIcon = lumenIconPainter(LumenIconName.Image)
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
                name = LumenIconName.EllipsisVertical,
                contentDescription = "Workspace actions",
                onClick = { showMenu = true }
            )
            LumenMenu(
                expanded = showMenu,
                onDismissRequest = { showMenu = false },
                items = listOf(
                    LumenMenuItem("Duplicate", leadingIconName = LumenIconName.Copy) {
                        lastAction = "Workspace duplicated"
                    },
                    LumenMenuItem("Archive", enabled = false, leadingIconName = LumenIconName.Archive) {},
                    LumenMenuItem("Delete", destructive = true, leadingIconName = LumenIconName.Trash) {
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
            LumenButton(onClick = { showDialog = true }, intent = LumenButtonIntent.Danger) {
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
        lumenNavigationItem(value = "home", label = "Home", iconName = LumenIconName.House),
        lumenNavigationItem(
            value = "search",
            label = "Search",
            iconName = LumenIconName.Search,
            badge = LumenNavigationBadge.count(7)
        ),
        lumenNavigationItem(
            value = "settings",
            label = "Settings",
            iconName = LumenIconName.Settings,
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
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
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
    var showToast by remember { mutableStateOf(true) }

    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        if (visibleName == null || visibleName in setOf("Badge", "Spinner")) {
            FlowRow(horizontalArrangement = Arrangement.spacedBy(10.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                if (visibleName == null || visibleName == "Badge") {
                    LumenBadge("Ready", tone = LumenBadgeTone.Success)
                    LumenBadge("Review", tone = LumenBadgeTone.Warning)
                    LumenBadge("Blocked", tone = LumenBadgeTone.Danger)
                }
                if (visibleName == null || visibleName == "Spinner") LumenSpinner(label = "Loading component data")
            }
        }
        if (visibleName == null || visibleName == "Alert") LumenAlert(modifier = Modifier.fillMaxWidth(), variant = LumenAlertVariant.Success) {
            Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                LumenText("Playground is ready", variant = LumenTextVariant.Label)
                LumenText("This screen uses the real lumen-compose module.", tone = LumenTextTone.Soft)
            }
        }
        if (visibleName == null || visibleName == "Progress") LumenProgress(value = 86f, label = "Documentation coverage")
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
                intent = LumenButtonIntent.Secondary
            ) {
                Text("Restore banner")
            }
        }
        if ((visibleName == null || visibleName == "Toast") && showToast) {
            LumenToast(
                title = "Changes saved",
                description = "All shared native catalogs were updated.",
                variant = LumenBannerVariant.Success,
                onDismiss = { showToast = false }
            )
        } else if (visibleName == "Toast") {
            LumenButton(onClick = { showToast = true }, intent = LumenButtonIntent.Secondary) {
                Text("Show toast")
            }
        }
        if (visibleName == null) LumenStatusBar(
            message = "All Android verification gates passed",
            tone = LumenMetricTone.Success
        )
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
                    intent = LumenButtonIntent.Quiet
                ) {
                    Text("Refresh")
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
            LumenGauge(
                label = "Coverage",
                value = 86f,
                valueLabel = "86%",
                tone = LumenMetricTone.Success
            )
        }
        if (visibleName == "Gauge") {
            LumenGauge(label = "Coverage", value = 86f, valueLabel = "86%", tone = LumenMetricTone.Success)
            LumenGauge(label = "Segmented readiness", value = 62.5f, valueLabel = "62.5%", tone = LumenMetricTone.Success, segments = 8)
        }
        if (visibleName == "Avatar") {
            LumenAvatar(fallback = "LU", size = LumenAvatarSize.Lg, label = "Lumen UI")
        }
        if (visibleName == null || visibleName == "List row") LumenCard(
            modifier = Modifier.fillMaxWidth(),
            variant = if (saved) LumenCardVariant.Success else LumenCardVariant.Muted,
            onClick = onToggleSaved
        ) {
            LumenListRow(
                leading = { LumenAvatar(fallback = "LU", size = LumenAvatarSize.Lg, label = "Lumen UI") },
                trailing = {
                    LumenBadge(
                        if (saved) "Saved" else "Draft",
                        tone = if (saved) LumenBadgeTone.Success else LumenBadgeTone.Neutral
                    )
                }
            ) {
                Column {
                    LumenText("Lumen UI", variant = LumenTextVariant.Label)
                    LumenText(
                        "Native design system",
                        variant = LumenTextVariant.Caption,
                        tone = LumenTextTone.Muted
                    )
                }
            }
        }
    }
}

@Composable
private fun ChartExample(visibleNames: Set<String>) {
    if ("Sparkline" in visibleNames) {
        LumenSparkline(values = listOf(12.0, 18.0, 16.0, 27.0, 35.0), label = "Weekly adoption trend")
    }
    if ("Line chart" in visibleNames) {
        LumenLineChart(
            label = "Weekly adoption chart",
            heading = "Weekly adoption",
            area = true,
            series = listOf(
                LumenChartSeries(
                    id = "adoption",
                    label = "Projects",
                    data = listOf(
                        LumenChartDatum("mon", LumenChartX.Category("Mon"), 18.0),
                        LumenChartDatum("tue", LumenChartX.Category("Tue"), 26.0),
                        LumenChartDatum("wed", LumenChartX.Category("Wed"), null),
                        LumenChartDatum("thu", LumenChartX.Category("Thu"), 41.0),
                        LumenChartDatum("fri", LumenChartX.Category("Fri"), 53.0)
                    )
                )
            )
        )
    }
    if ("Bar chart" in visibleNames) {
        LumenBarChart(
            label = "Components by platform",
            series = listOf(
                LumenChartSeries(
                    "components",
                    "Components",
                    listOf(
                        LumenChartDatum("web", LumenChartX.Category("Web"), 82.0),
                        LumenChartDatum("ios", LumenChartX.Category("iOS"), 61.0),
                        LumenChartDatum("android", LumenChartX.Category("Android"), 58.0)
                    )
                )
            )
        )
    }
    if ("Pie chart" in visibleNames) {
        LumenPieChart(
            label = "Issue status distribution",
            series = LumenChartSeries(
                "issues",
                "Issues",
                listOf(
                    LumenChartDatum("complete", LumenChartX.Category("Complete"), 68.0),
                    LumenChartDatum("active", LumenChartX.Category("Active"), 22.0),
                    LumenChartDatum("blocked", LumenChartX.Category("Blocked"), 10.0)
                )
            )
        )
    }
    if ("Scatter chart" in visibleNames) {
        LumenScatterChart(
            label = "Bundle size and render time",
            series = listOf(
                LumenChartSeries(
                    "releases",
                    "Releases",
                    listOf(
                        LumenChartDatum("one", LumenChartX.Number(12.0), 28.0, size = 12.0),
                        LumenChartDatum("two", LumenChartX.Number(20.0), 41.0, size = 20.0),
                        LumenChartDatum("three", LumenChartX.Number(31.0), 54.0, size = 28.0)
                    )
                )
            )
        )
    }

    if ("Waterfall chart" in visibleNames) {
        LumenWaterfallChart(label = "Revenue movement", heading = "Revenue movement", description = "Opening balance to closing · USD, thousands", valueLabel = "USD, thousands", data = listOf(
            LumenWaterfallDatum("opening", "Opening", 120.0, LumenWaterfallKind.Total),
            LumenWaterfallDatum("new", "New", 85.0),
            LumenWaterfallDatum("growth", "Growth", 35.0),
            LumenWaterfallDatum("costs", "Costs", -45.0),
            LumenWaterfallDatum("other", "Other", -10.0),
            LumenWaterfallDatum("closing", "Closing", 185.0, LumenWaterfallKind.Total)
        ))
    }
    if ("Lollipop chart" in visibleNames) {
        LumenLollipopChart(data = listOf(LumenComparisonDatum("design", "Design", 88.0, 62.0), LumenComparisonDatum("engineering", "Engineering", 91.0, 76.0), LumenComparisonDatum("support", "Support", 74.0, 81.0), LumenComparisonDatum("operations", "Operations", 83.0, 54.0)), label = "Team performance", domain = 0.0..100.0, heading = "Team performance", valueLabel = "Current")
    }
    if ("Dumbbell chart" in visibleNames) {
        LumenDumbbellChart(data = listOf(LumenComparisonDatum("design", "Design", 88.0, 62.0), LumenComparisonDatum("engineering", "Engineering", 91.0, 76.0), LumenComparisonDatum("support", "Support", 74.0, 81.0), LumenComparisonDatum("operations", "Operations", 83.0, 54.0)), label = "Progress by team", domain = 0.0..100.0, heading = "Progress by team", valueLabel = "Current")
    }
    if ("Bullet chart" in visibleNames) {
        LumenBulletChart(value = 86.0, target = 95.0, label = "Delivery performance", heading = "On-time delivery", description = "Actual performance against the service target", ranges = listOf(
            LumenBulletRange(70.0, "Developing"), LumenBulletRange(90.0, "Consistent"), LumenBulletRange(100.0, "Excellent")
        ), labels = LumenChartLabels(formatValue = { "${it.toInt()}%" }))
    }
    if ("Histogram" in visibleNames) {
        LumenHistogram(label = "Response times", heading = "Response time", description = "Distribution of requests · milliseconds", data = listOf(3, 8, 18, 34, 48, 57, 51, 37, 26, 15, 8, 3).mapIndexed { index, count ->
            LumenHistogramBin(index * 25.0, (index + 1) * 25.0, count.toDouble())
        })
    }
    if ("Calendar heatmap" in visibleNames) {
        LumenCalendarHeatmap(label = "Daily activity", heading = "Daily activity", startDate = "2026-01-01", endDate = "2026-01-31", data = (1..31).map { day -> LumenCalendarHeatmapDatum("2026-01-${day.toString().padStart(2, '0')}", if (day % 11 == 0) null else ((day * 7) % 30).toDouble()) })
    }
    if ("Funnel chart" in visibleNames) {
        LumenFunnelChart(label = "Signup stages", heading = "Signup stages", data = listOf(LumenFunnelDatum("visits", "Visits", 1200.0), LumenFunnelDatum("started", "Started", 720.0), LumenFunnelDatum("completed", "Completed", 360.0)))
    }
    if ("Box plot" in visibleNames) {
        LumenBoxPlot(label = "Response time distribution", heading = "Response time distribution", description = "Milliseconds · supplied five-number summaries", data = listOf(LumenBoxPlotDatum("api", "API", 12.0, 24.0, 35.0, 48.0, 70.0, listOf(95.0)), LumenBoxPlotDatum("worker", "Worker", 18.0, 30.0, 46.0, 64.0, 90.0, listOf(110.0))))
    }
    if ("Heatmap" in visibleNames) {
        LumenHeatmap(
            label = "Change in activity by day and hour",
            heading = "Weekly activity", description = "Change from typical activity · by day and hour",
            colorScale = LumenHeatmapColorScale.Diverging,
            labels = LumenChartLabels(formatValue = { it.toInt().toString() }),
            data = listOf("Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun").flatMapIndexed { row, day ->
                (0..<12).map { column ->
                    val value = if (row == 4 && column == 6) null else if (row == 0 && column == 0) 0.0 else
                        kotlin.math.round(kotlin.math.sin((column - 3) / 2.0) * 14 + kotlin.math.cos(row.toDouble()) * 6)
                    LumenHeatmapDatum("$row-$column", "${column + 8}:00", day, value)
                }
            }
        )
    }
    if ("Range chart" in visibleNames) {
        LumenRangeChart(
            label = "Daily forecast range",
            data = listOf(
                LumenRangeDatum("mon", LumenChartX.Category("Mon"), 16.0, 28.0),
                LumenRangeDatum("tue", LumenChartX.Category("Tue"), 21.0, 35.0),
                LumenRangeDatum("wed", LumenChartX.Category("Wed"), 27.0, 42.0)
            )
        )
    }
    if ("Combo chart" in visibleNames) {
        LumenComboChart(
            label = "Deployments and reliability",
            series = listOf(
                LumenChartSeries(
                    "deployments",
                    "Deployments",
                    listOf(
                        LumenChartDatum("dep-apr", LumenChartX.Category("Apr"), 24.0),
                        LumenChartDatum("dep-may", LumenChartX.Category("May"), 31.0),
                        LumenChartDatum("dep-jun", LumenChartX.Category("Jun"), 38.0)
                    ),
                    mark = LumenComboMark.Bar
                ),
                LumenChartSeries(
                    "reliability",
                    "Reliability",
                    listOf(
                        LumenChartDatum("rel-apr", LumenChartX.Category("Apr"), 94.0),
                        LumenChartDatum("rel-may", LumenChartX.Category("May"), 97.0),
                        LumenChartDatum("rel-jun", LumenChartX.Category("Jun"), 99.0)
                    )
                )
            )
        )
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
                            LumenIconButton(name = if (danger) LumenIconName.Trash else LumenIconName.Plus,
                                contentDescription = label, onClick = { activationCount += 1 }, intent = hierarchy,
                                tone = tone, enabled = state != "disabled" && state != "loading")
                        }
                    }
                }
            }
        }
    }
}
