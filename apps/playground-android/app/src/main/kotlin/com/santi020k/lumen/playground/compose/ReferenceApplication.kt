// cspell:words Explorar Crear Biblioteca Volver Patrones producto estado real validación respuesta
// cspell:words Galería regresiones accesibilidad Previsualizar ancho estrecho texto cambios conexión pendientes sincronizar ediciones permanecen dispositivo hasta vuelva pierde cierras aplicación Reintentar sincronización Todos están sincronizados intento terminó ya guardadas dispositivos Simular Progreso revisión Pantallas revisadas lector pantalla Todavía faltan bienvenida revisar Controles cumplen área táctil mínima Traducciones hablantes nativos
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
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.saveable.rememberSaveableStateHolder
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.platform.UriHandler
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import com.santi020k.lumen.LocalLumenTheme
import com.santi020k.lumen.LumenAdaptiveNavigationScaffold
import com.santi020k.lumen.LumenAlert
import com.santi020k.lumen.LumenAlertDialog
import com.santi020k.lumen.LumenAlertVariant
import com.santi020k.lumen.LumenBadge
import com.santi020k.lumen.LumenBadgeTone
import com.santi020k.lumen.LumenBanner
import com.santi020k.lumen.LumenBannerVariant
import com.santi020k.lumen.LumenBarChart
import com.santi020k.lumen.LumenButton
import com.santi020k.lumen.LumenButtonGroup
import com.santi020k.lumen.LumenButtonIntent
import com.santi020k.lumen.LumenButtonTone
import com.santi020k.lumen.LumenCard
import com.santi020k.lumen.LumenChartDatum
import com.santi020k.lumen.LumenChartSeries
import com.santi020k.lumen.LumenChartTone
import com.santi020k.lumen.LumenChartX
import com.santi020k.lumen.LumenCheckbox
import com.santi020k.lumen.LumenColors
import com.santi020k.lumen.LumenDivider
import com.santi020k.lumen.LumenEmptyState
import com.santi020k.lumen.LumenIcon
import com.santi020k.lumen.LumenIconResource
import com.santi020k.lumen.LumenIcons
import com.santi020k.lumen.LumenIllustration
import com.santi020k.lumen.LumenIllustrationSize
import com.santi020k.lumen.LumenIllustrationVariant
import com.santi020k.lumen.LumenMetricTone
import com.santi020k.lumen.LumenNamedThemes
import com.santi020k.lumen.LumenNavigationLayout
import com.santi020k.lumen.LumenPicker
import com.santi020k.lumen.LumenPickerOption
import com.santi020k.lumen.LumenSegmentedControl
import com.santi020k.lumen.LumenSelectionOption
import com.santi020k.lumen.LumenSheet
import com.santi020k.lumen.LumenSkeleton
import com.santi020k.lumen.LumenSkeletonShape
import com.santi020k.lumen.LumenSpacing
import com.santi020k.lumen.LumenStat
import com.santi020k.lumen.LumenStatDensity
import com.santi020k.lumen.LumenStatGroup
import com.santi020k.lumen.LumenStatusBar
import com.santi020k.lumen.LumenSurface
import com.santi020k.lumen.LumenSurfacePadding
import com.santi020k.lumen.LumenSurfaceTone
import com.santi020k.lumen.LumenTabs
import com.santi020k.lumen.LumenText
import com.santi020k.lumen.LumenTextField
import com.santi020k.lumen.LumenTextTone
import com.santi020k.lumen.LumenTextVariant
import com.santi020k.lumen.LumenTextarea
import com.santi020k.lumen.LumenThemeScope
import com.santi020k.lumen.LumenToast
import com.santi020k.lumen.LumenToggle
import com.santi020k.lumen.lumenNavigationItem
import java.util.Locale

internal data class CatalogCategorySummary(val name: String, val componentCount: Int)

/**
 * App destinations. The names are launch and state identifiers, so Examples and Components keep
 * them while their visible labels read Explore and Library.
 */
internal enum class PlaygroundDestination {
    Home,
    Examples,
    Create,
    Components,
    Settings;

    companion object {
        fun fromLaunchValue(value: String): PlaygroundDestination {
            val trimmed = value.trim()
            return entries.firstOrNull { it.name.equals(trimmed, ignoreCase = true) } ?: when (trimmed.lowercase()) {
                "explore" -> Examples
                "library" -> Components
                else -> Home
            }
        }
    }
}

internal enum class ExamplePattern(val label: String) {
    Release("Release"),
    Health("Health"),
    Profile("Profile"),
    Workspace("Workspace"),
    ListDetail("List/detail"),
    Motion("Motion")
}

private enum class ExampleState { Loading, Empty, Error, Success }

@Composable
internal fun LumenReferenceApplication(
    initialDestination: PlaygroundDestination,
    darkTheme: Boolean,
    themePreset: PlaygroundThemePreset,
    onThemePresetChange: (PlaygroundThemePreset) -> Unit,
    scheme: PlaygroundScheme,
    onSchemeChange: (PlaygroundScheme) -> Unit,
    catalog: List<CatalogCategorySummary>,
    components: @Composable (category: String?, detail: String?) -> Unit
) {
    var destination by rememberSaveable(initialDestination) { mutableStateOf(initialDestination) }
    var componentDetail by rememberSaveable { mutableStateOf<String?>(null) }
    var componentsCategory by rememberSaveable { mutableStateOf<String?>(null) }
    var examplePattern by rememberSaveable { mutableStateOf(ExamplePattern.Release) }
    var studio by rememberSaveable { mutableStateOf<PlaygroundStudio?>(null) }
    // A studio cross-link sets the seed and Back returns to that studio; a normal entry uses the latest experiment.
    var createSeed by rememberSaveable { mutableStateOf<String?>(null) }
    var favorites by rememberSaveable { mutableStateOf("") }
    var recentShortcuts by rememberSaveable { mutableStateOf("") }
    var language by rememberSaveable { mutableStateOf(PlaygroundLanguage.fromLocale(Locale.getDefault())) }
    var reduceMotion by rememberSaveable { mutableStateOf(false) }
    val systemReducedMotion = rememberSystemReducedMotion()
    val destinationState = rememberSaveableStateHolder()
    val homeState = rememberSaveableStateHolder()
    val openComponents: (String?) -> Unit = { category ->
        if (category != null) recentShortcuts = PlaygroundShortcuts.pushRecent(recentShortcuts, PlaygroundShortcut.Category(category))
        destinationState.removeState(PlaygroundDestination.Components.name)
        componentDetail = null
        componentsCategory = category ?: ALL_CATEGORIES
        destination = PlaygroundDestination.Components
    }
    val openStudio: (PlaygroundStudio) -> Unit = { selected ->
        recentShortcuts = PlaygroundShortcuts.pushRecent(recentShortcuts, PlaygroundShortcut.Studio(selected))
        studio = selected
    }
    val openCreate: (String?) -> Unit = { seed ->
        destinationState.removeState(PlaygroundDestination.Create.name)
        createSeed = seed
        destination = PlaygroundDestination.Create
    }
    val selectDestination: (PlaygroundDestination) -> Unit = { selected ->
        if (selected == PlaygroundDestination.Create) createSeed = null
        destination = selected
    }
    val appearance = StudioAppearance(
        themePreset = themePreset,
        onThemePresetChange = onThemePresetChange,
        scheme = scheme,
        onSchemeChange = onSchemeChange,
        reduceMotion = reduceMotion,
        onReduceMotionChange = { reduceMotion = it },
        language = language,
        onLanguageChange = { language = it }
    )
    BackHandler(enabled = destination == PlaygroundDestination.Home && studio != null) { studio = null }
    BackHandler(enabled = destination == PlaygroundDestination.Create && createSeed != null && studio != null) {
        createSeed = null
        destination = PlaygroundDestination.Home
    }
    CompositionLocalProvider(
        LocalPlaygroundLanguage provides language,
        LocalPlaygroundReducedMotion provides (reduceMotion || systemReducedMotion)
    ) {
        // Catalog icons load from resources, so the items are built during composition.
        val navigationItems = listOf(
            lumenNavigationItem(PlaygroundDestination.Home, tr("Home", "Inicio"), LumenIcons.House),
            lumenNavigationItem(PlaygroundDestination.Examples, tr("Explore", "Explorar"), LumenIcons.Layers),
            lumenNavigationItem(PlaygroundDestination.Create, tr("Create", "Crear"), LumenIcons.Sparkles),
            lumenNavigationItem(PlaygroundDestination.Components, tr("Library", "Biblioteca"), LumenIcons.Blocks),
            lumenNavigationItem(PlaygroundDestination.Settings, tr("Settings", "Ajustes"), LumenIcons.Settings)
        )
        BoxWithConstraints(Modifier.fillMaxSize()) {
            LumenAdaptiveNavigationScaffold(
                items = navigationItems,
                selectedValue = destination,
                onValueChange = selectDestination,
                layout = if (maxWidth >= 600.dp) LumenNavigationLayout.Rail else LumenNavigationLayout.Bar,
                // Selecting Home again from a studio returns to the Home page.
                onReselect = { if (it == PlaygroundDestination.Home) studio = null }
            ) {
                destinationState.SaveableStateProvider(destination.name) {
                    when (destination) {
                        PlaygroundDestination.Home -> {
                            val shownStudio = studio
                            homeState.SaveableStateProvider(shownStudio?.let { "studio:${it.name}" } ?: "home") {
                                if (shownStudio == null) {
                                    HomeScreen(
                                        catalog = catalog,
                                        themePreset = themePreset,
                                        onThemePresetChange = onThemePresetChange,
                                        onOpenComponents = openComponents,
                                        onOpenComponent = { category, name ->
                                            openComponents(category)
                                            componentDetail = name
                                        },
                                        onOpenExample = { pattern ->
                                            examplePattern = pattern
                                            destination = PlaygroundDestination.Examples
                                        },
                                        onOpenStudio = openStudio,
                                        onOpenCreate = { openCreate(null) },
                                        favorites = PlaygroundShortcuts.decode(favorites),
                                        recentShortcuts = PlaygroundShortcuts.decode(recentShortcuts)
                                    )
                                } else {
                                    val shortcut = PlaygroundShortcut.Studio(shownStudio)
                                    StudioScreen(
                                        studio = shownStudio,
                                        favorite = PlaygroundShortcuts.contains(favorites, shortcut),
                                        onToggleFavorite = { favorites = PlaygroundShortcuts.toggle(favorites, shortcut) },
                                        onBack = { studio = null },
                                        onOpenCatalog = openComponents,
                                        appearance = appearance,
                                        onOpenCreate = openCreate
                                    )
                                }
                            }
                        }
                        PlaygroundDestination.Examples -> ExamplesScreen(catalog, examplePattern) { examplePattern = it }
                        PlaygroundDestination.Create -> CreateScreen(createSeed ?: latestStudioSeed())
                        PlaygroundDestination.Components -> components(componentsCategory, componentDetail)
                        PlaygroundDestination.Settings -> SettingsScreen(
                            darkTheme,
                            themePreset,
                            onThemePresetChange,
                            scheme,
                            onSchemeChange,
                            appearance
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun ExamplesScreen(
    catalog: List<CatalogCategorySummary>,
    pattern: ExamplePattern,
    onPatternChange: (ExamplePattern) -> Unit
) {
    var projectName by rememberSaveable { mutableStateOf("Lumen Android") }
    var accessibilityReview by rememberSaveable { mutableStateOf(true) }
    var releaseState by rememberSaveable { mutableStateOf(ExampleState.Success) }
    var releaseLoading by rememberSaveable { mutableStateOf(false) }
    var showResetDialog by remember { mutableStateOf(false) }
    var profileName by rememberSaveable { mutableStateOf("Santiago") }
    var profileEmail by rememberSaveable { mutableStateOf("hello@lumen.dev") }
    var role by rememberSaveable { mutableStateOf("designer") }
    var updatesEnabled by rememberSaveable { mutableStateOf(true) }
    var showSavedToast by remember { mutableStateOf(false) }
    val patternState = rememberSaveableStateHolder()

    if (pattern == ExamplePattern.ListDetail) {
        Column(Modifier.fillMaxSize().statusBarsPadding()) {
            LumenButton(
                onClick = { onPatternChange(ExamplePattern.Release) },
                modifier = Modifier.padding(horizontal = LumenSpacing.Md),
                intent = LumenButtonIntent.Quiet
            ) {
                LumenIcon(LumenIcons.ArrowLeft, contentDescription = null)
                Spacer(Modifier.width(LumenSpacing.Sm))
                Text(tr("Back to Explore", "Volver a Explorar"))
            }
            Box(Modifier.weight(1f)) {
                patternState.SaveableStateProvider(pattern.name) { AdaptiveListDetailExample() }
            }
        }
        return
    }

    if (pattern == ExamplePattern.Workspace) {
        patternState.SaveableStateProvider(pattern.name) {
            WorkspaceExample(onBack = { onPatternChange(ExamplePattern.Release) })
        }
        return
    }

    Box(modifier = Modifier.fillMaxSize()) {
        PlaygroundPage { layout ->
            item {
                PlaygroundPageHeader(
                    tr("Explore", "Explorar"),
                    tr(
                        "Product patterns with real state, validation and feedback.",
                        "Patrones de producto con estado real, validación y respuesta."
                    )
                )
            }
            item {
                LumenTabs(
                    label = "Example pattern",
                    options = ExamplePattern.entries.map { LumenSelectionOption(it.name, it.label) },
                    value = pattern.name,
                    onValueChange = { onPatternChange(ExamplePattern.valueOf(it)) }
                ) {
                    Box(modifier = Modifier.padding(top = LumenSpacing.Md)) {
                        when (pattern) {
                            ExamplePattern.Release -> ReleasePattern(
                                layout.wide,
                                projectName,
                                { projectName = it },
                                accessibilityReview,
                                { accessibilityReview = it },
                                releaseState,
                                { releaseState = it },
                                releaseLoading,
                                { releaseLoading = true },
                                {
                                    releaseLoading = false
                                    releaseState = ExampleState.Success
                                },
                                { showResetDialog = true }
                            )
                            ExamplePattern.Workspace, ExamplePattern.ListDetail -> Unit
                            ExamplePattern.Motion -> patternState.SaveableStateProvider(pattern.name) { MotionExample() }
                            ExamplePattern.Health -> HealthPattern(layout.wide, catalog, releaseState) { releaseState = it }
                            ExamplePattern.Profile -> ProfilePattern(
                                layout.wide,
                                profileName,
                                { profileName = it },
                                profileEmail,
                                { profileEmail = it },
                                role,
                                { role = it },
                                updatesEnabled,
                                { updatesEnabled = it },
                                { showSavedToast = true }
                            )
                        }
                    }
                }
            }
        }
        if (showSavedToast) {
            LumenToast(
                title = "Profile saved",
                modifier = Modifier.align(Alignment.BottomCenter).padding(LumenSpacing.Lg),
                description = "Local example preferences were updated.",
                variant = LumenBannerVariant.Success,
                onDismiss = { showSavedToast = false }
            )
        }
    }
    LumenAlertDialog(
        visible = showResetDialog,
        title = "Reset release example?",
        description = "The local workflow will return to its reviewed state.",
        confirmLabel = "Reset",
        destructive = true,
        onConfirm = {
            projectName = "Lumen Android"
            accessibilityReview = true
            releaseState = ExampleState.Success
            releaseLoading = false
            showResetDialog = false
        },
        onDismiss = { showResetDialog = false }
    )
}

/** Places two pattern regions side by side on wide windows and stacked on phones. */
@Composable
private fun PatternColumns(wide: Boolean, first: @Composable () -> Unit, second: @Composable () -> Unit) {
    if (wide) {
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(32.dp)) {
            Box(modifier = Modifier.weight(1f)) { first() }
            Box(modifier = Modifier.weight(1f)) { second() }
        }
    } else {
        Column(verticalArrangement = Arrangement.spacedBy(28.dp)) {
            first()
            second()
        }
    }
}

@Composable
private fun ReleasePattern(
    wide: Boolean,
    projectName: String,
    onProjectNameChange: (String) -> Unit,
    accessibilityReview: Boolean,
    onAccessibilityReviewChange: (Boolean) -> Unit,
    state: ExampleState,
    onStateChange: (ExampleState) -> Unit,
    loading: Boolean,
    onPrepare: () -> Unit,
    onComplete: () -> Unit,
    onReset: () -> Unit
) {
    PatternColumns(
        wide,
        first = {
            PlaygroundOpenSection(title = "Release checklist", subtitle = "Prepare a local Android review") {
                LumenCard(modifier = Modifier.fillMaxWidth(), padding = LumenSurfacePadding.Lg) {
                    Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Lg)) {
                        LumenTextField(
                            value = projectName,
                            onValueChange = onProjectNameChange,
                            label = "Release name",
                            error = projectName.isBlank(),
                            errorMessage = if (projectName.isBlank()) "Enter a release name." else null,
                            modifier = Modifier.fillMaxWidth()
                        )
                        LumenCheckbox(
                            label = "Accessibility review complete",
                            description = "Labels, focus, contrast, large text, and TalkBack were considered.",
                            checked = accessibilityReview,
                            onCheckedChange = onAccessibilityReviewChange
                        )
                        LumenButtonGroup {
                            LumenButton(
                                onClick = onPrepare,
                                loading = loading,
                                enabled = projectName.isNotBlank() && accessibilityReview
                            ) { Text("Prepare") }
                            if (loading) {
                                LumenButton(onClick = onComplete, intent = LumenButtonIntent.Secondary) {
                                    Text("Complete check")
                                }
                            } else {
                                LumenButton(onClick = {}, enabled = false, intent = LumenButtonIntent.Secondary) {
                                    Text("Publish unavailable")
                                }
                            }
                        }
                    }
                }
            }
        },
        second = {
            PlaygroundOpenSection(
                title = "State preview",
                subtitle = "Interactive release outcomes",
                actions = {
                    LumenButton(onClick = onReset, intent = LumenButtonIntent.Quiet, tone = LumenButtonTone.Danger) {
                        Text("Reset example")
                    }
                }
            ) {
                LumenSurface(
                    modifier = Modifier.fillMaxWidth(),
                    tone = LumenSurfaceTone.Muted,
                    padding = LumenSurfacePadding.Lg
                ) {
                    Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Lg)) {
                        ExampleStateControl("Release state", state, onStateChange)
                        ExampleStateContent(state, onStateChange)
                    }
                }
            }
        }
    )
}

@Composable
private fun ExampleStateControl(label: String, state: ExampleState, onStateChange: (ExampleState) -> Unit) {
    LumenSegmentedControl(
        label = label,
        options = ExampleState.entries.map { LumenSelectionOption(it.name, it.name) },
        value = state.name,
        onValueChange = { onStateChange(ExampleState.valueOf(it)) },
        showLabel = false
    )
}

@Composable
private fun ExampleStateContent(state: ExampleState, onStateChange: (ExampleState) -> Unit) {
    when (state) {
        ExampleState.Loading -> Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
            Row(
                horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Md),
                verticalAlignment = Alignment.CenterVertically
            ) {
                LumenSkeleton(width = 40.dp, height = 40.dp, shape = LumenSkeletonShape.Circle)
                Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
                    LumenSkeleton(width = 170.dp, height = 14.dp, label = "Loading release review")
                    LumenSkeleton(width = 110.dp, height = 10.dp)
                }
            }
            LumenButton(onClick = { onStateChange(ExampleState.Success) }, intent = LumenButtonIntent.Secondary) {
                Text("Finish loading")
            }
        }
        ExampleState.Empty -> LumenEmptyState(
            title = "No release notes",
            description = "Add the first reviewed change to continue.",
            graphic = {
                LumenIllustration(
                    variant = LumenIllustrationVariant.Empty,
                    size = LumenIllustrationSize.Sm,
                    label = "Empty release notes"
                )
            },
            actions = {
                LumenButton(onClick = { onStateChange(ExampleState.Success) }) { Text("Add example note") }
            }
        )
        ExampleState.Error -> Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
            LumenAlert(modifier = Modifier.fillMaxWidth(), variant = LumenAlertVariant.Destructive) {
                Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)) {
                    LumenText("Review blocked", variant = LumenTextVariant.Label, tone = LumenTextTone.Danger)
                    LumenText("Accessibility evidence is missing.", tone = LumenTextTone.Soft)
                }
            }
            LumenButton(onClick = { onStateChange(ExampleState.Success) }, intent = LumenButtonIntent.Secondary) {
                Text("Restore reviewed state")
            }
        }
        ExampleState.Success -> LumenAlert(modifier = Modifier.fillMaxWidth(), variant = LumenAlertVariant.Success) {
            Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)) {
                LumenText("Ready for review", variant = LumenTextVariant.Label, tone = LumenTextTone.Success)
                LumenText("The local checklist is complete.", tone = LumenTextTone.Soft)
            }
        }
    }
}

@Composable
private fun HealthPattern(
    wide: Boolean,
    catalog: List<CatalogCategorySummary>,
    state: ExampleState,
    onStateChange: (ExampleState) -> Unit
) {
    val largestCategories = catalog.sortedByDescending { it.componentCount }.take(6)
    val largest = largestCategories.firstOrNull()
    val series = remember(catalog) {
        LumenChartSeries(
            id = "catalog",
            label = "Components",
            tone = LumenChartTone.Accent,
            data = largestCategories.map {
                LumenChartDatum(it.name, LumenChartX.Category(it.name), it.componentCount.toDouble())
            }
        )
    }
    val componentCount = catalog.sumOf { it.componentCount }
    Column(verticalArrangement = Arrangement.spacedBy(28.dp)) {
        PlaygroundMetricStrip(
            listOfNotNull(
                PlaygroundMetric("Components", componentCount.toString()),
                PlaygroundMetric("Categories", catalog.size.toString()),
                largest?.let { category ->
                    PlaygroundMetric("Largest", category.componentCount.toString(), detail = category.name)
                }
            )
        )
        PatternColumns(
            wide,
            first = {
                PlaygroundOpenSection(
                    title = "Catalog distribution",
                    subtitle = "Largest six categories by checked-in component count"
                ) {
                    LumenCard(modifier = Modifier.fillMaxWidth(), padding = LumenSurfacePadding.Lg) {
                        LumenBarChart(
                            series = listOf(series),
                            label = "Component counts for the six largest Android catalog categories",
                            showData = false
                        )
                    }
                }
            },
            second = {
                PlaygroundOpenSection(title = "Health state", subtitle = "Change the operational outcome") {
                    LumenSurface(
                        modifier = Modifier.fillMaxWidth(),
                        tone = LumenSurfaceTone.Muted,
                        padding = LumenSurfacePadding.Lg
                    ) {
                        Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Lg)) {
                            ExampleStateControl("Catalog health state", state, onStateChange)
                            ExampleStateContent(state, onStateChange)
                        }
                    }
                }
            }
        )
    }
}

@Composable
private fun ProfilePattern(
    wide: Boolean,
    name: String,
    onNameChange: (String) -> Unit,
    email: String,
    onEmailChange: (String) -> Unit,
    role: String,
    onRoleChange: (String) -> Unit,
    updatesEnabled: Boolean,
    onUpdatesEnabledChange: (Boolean) -> Unit,
    onSave: () -> Unit
) {
    PatternColumns(
        wide,
        first = {
            PlaygroundOpenSection(title = "Reference profile", subtitle = "A compact onboarding composition") {
                LumenCard(modifier = Modifier.fillMaxWidth(), padding = LumenSurfacePadding.Lg) {
                    Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Lg)) {
                        LumenTextField(
                            value = name,
                            onValueChange = onNameChange,
                            label = "Display name",
                            error = name.isBlank(),
                            errorMessage = if (name.isBlank()) "Enter a display name." else null,
                            modifier = Modifier.fillMaxWidth()
                        )
                        LumenTextField(
                            value = email,
                            onValueChange = onEmailChange,
                            label = "Email",
                            error = !email.contains("@"),
                            errorMessage = if (!email.contains("@")) "Enter a valid email address." else null,
                            modifier = Modifier.fillMaxWidth()
                        )
                    }
                }
            }
        },
        second = {
            PlaygroundOpenSection(title = "Preferences", subtitle = "Role and local example updates") {
                LumenSurface(
                    modifier = Modifier.fillMaxWidth(),
                    tone = LumenSurfaceTone.Muted,
                    padding = LumenSurfacePadding.Lg
                ) {
                    Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Lg)) {
                        LumenSegmentedControl(
                            label = "Primary role",
                            options = listOf(
                                LumenSelectionOption("designer", "Design"),
                                LumenSelectionOption("developer", "Develop"),
                                LumenSelectionOption("reviewer", "Review")
                            ),
                            value = role,
                            onValueChange = onRoleChange
                        )
                        LumenToggle(
                            label = "Show release update examples",
                            description = "This changes local demonstration state only.",
                            checked = updatesEnabled,
                            onCheckedChange = onUpdatesEnabledChange
                        )
                        LumenButton(onClick = onSave, enabled = name.isNotBlank() && email.contains("@")) {
                            Text("Save profile")
                        }
                    }
                }
            }
        }
    )
}

@Composable
private fun SettingsScreen(
    darkTheme: Boolean,
    themePreset: PlaygroundThemePreset,
    onThemePresetChange: (PlaygroundThemePreset) -> Unit,
    scheme: PlaygroundScheme,
    onSchemeChange: (PlaygroundScheme) -> Unit,
    preferences: StudioAppearance
) {
    val reduceMotion = preferences.reduceMotion
    val locale = preferences.language
    var showHints by rememberSaveable { mutableStateOf(true) }
    var status by rememberSaveable { mutableStateOf("Preferences are local to this session") }
    var followPlayground by rememberSaveable { mutableStateOf(true) }
    var showHarborSheet by rememberSaveable { mutableStateOf(false) }
    var harborDraft by rememberSaveable { mutableStateOf("") }
    var releaseNote by rememberSaveable { mutableStateOf("") }
    var validated by rememberSaveable { mutableStateOf(false) }
    var showGallery by rememberSaveable { mutableStateOf(false) }
    var galleryStressPreview by rememberSaveable { mutableStateOf(false) }
    var gallerySynced by rememberSaveable { mutableStateOf(false) }
    var gallerySyncAttempts by rememberSaveable { mutableIntStateOf(0) }
    val uriHandler = LocalUriHandler.current
    val appearance: @Composable () -> Unit = {
        AppearanceSettings(
            darkTheme,
            themePreset,
            reduceMotion,
            onThemePresetChange,
            scheme,
            onSchemeChange,
            onMotionChange = {
                preferences.onReduceMotionChange(it)
                status =if (it) "Decorative motion reduced" else "Standard motion restored"
            },
            onStatus = { status = it },
            harborPreview = {
                HarborPreview(
                    scheme, onSchemeChange,
                    followPlayground, { followPlayground = it },
                    showHarborSheet, { showHarborSheet = it },
                    harborDraft, { harborDraft = it }
                )
            }
        )
    }
    val accessibility: @Composable () -> Unit = {
        AccessibilitySettings(showHints) {
            showHints = it
            status = if (it) "Accessibility guidance shown" else "Guidance hidden"
        }
    }
    val localization: @Composable () -> Unit = {
        RuntimeLocalizationSettings(
            locale, { preferences.onLanguageChange(it); validated = false },
            releaseNote, { releaseNote = it; validated = false },
            validated, { validated = true }
        ) {
            AccessibilityRegressionGallery(
                spanish = locale == PlaygroundLanguage.Spanish,
                visible = showGallery,
                onVisibleChange = { showGallery = it },
                stressPreview = galleryStressPreview,
                onStressPreviewChange = { galleryStressPreview = it },
                synced = gallerySynced,
                syncAttempts = gallerySyncAttempts,
                onRetrySync = {
                    gallerySyncAttempts += 1
                    gallerySynced = true
                },
                onSimulateOffline = { gallerySynced = false }
            )
        }
    }
    PlaygroundPage { layout ->
        item {
            PlaygroundPageHeader(
                "Settings",
                "Theme, accessibility and app details. Preferences stay on this device."
            )
        }
        if (layout.wide) {
            item {
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(32.dp)) {
                    Box(modifier = Modifier.weight(1f)) { appearance() }
                    Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(28.dp)) {
                        accessibility()
                        localization()
                    }
                }
            }
            item {
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(32.dp)) {
                    Box(modifier = Modifier.weight(1f)) { ApplicationSettings() }
                    Box(modifier = Modifier.weight(1f)) { ResourceSettings(uriHandler) }
                }
            }
        } else {
            item { appearance() }
            item { accessibility() }
            item { localization() }
            item { ApplicationSettings() }
            item { ResourceSettings(uriHandler) }
        }
        item {
            LumenStatusBar(
                message = status,
                modifier = Modifier.clip(MaterialTheme.shapes.medium),
                tone = LumenMetricTone.Accent
            )
        }
    }
}

private val harborTheme by lazy {
    val paper = LumenNamedThemes.Paper
    paper.copy(
        light = paper.light.copy(accent = LumenColors.Light.brand),
        dark = paper.dark.copy(accent = LumenColors.Dark.brand)
    )
}

@Composable
private fun HarborPreview(
    scheme: PlaygroundScheme,
    onSchemeChange: (PlaygroundScheme) -> Unit,
    followPlayground: Boolean,
    onFollowPlaygroundChange: (Boolean) -> Unit,
    showSheet: Boolean,
    onShowSheetChange: (Boolean) -> Unit,
    draft: String,
    onDraftChange: (String) -> Unit
) {
    Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)) {
        LumenText("Scoped theme", variant = LumenTextVariant.Label)
        LumenText(
            "The Harbor note keeps its own Paper palette inside any app theme.",
            variant = LumenTextVariant.Caption,
            tone = LumenTextTone.Muted
        )
    }
    LumenToggle(
        label = "Match note to app appearance", checked = followPlayground,
        onCheckedChange = onFollowPlaygroundChange
    )
    LumenThemeScope(harborTheme, darkTheme = if (followPlayground) null else false) {
        LumenButton(onClick = { onShowSheetChange(true) }) { Text("Open Harbor note") }
        LumenSheet(
            visible = showSheet,
            onDismiss = { onShowSheetChange(false) },
            title = "Harbor note",
            actions = { LumenButton(onClick = { onShowSheetChange(false) }) { Text("Done") } }
        ) {
            Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
                LumenBadge(if (LocalLumenTheme.current.isDark) "Harbor Dark" else "Harbor Light", tone = LumenBadgeTone.Accent)
                LumenTextField(draft, onDraftChange, label = "Draft")
                LumenPicker(
                    label = "App appearance", value = scheme,
                    options = PlaygroundScheme.entries.map { LumenPickerOption(it, it.name) },
                    onValueChange = onSchemeChange
                )
            }
        }
    }
}

@Composable
private fun AppearanceSettings(
    darkTheme: Boolean,
    themePreset: PlaygroundThemePreset,
    reduceMotion: Boolean,
    onThemePresetChange: (PlaygroundThemePreset) -> Unit,
    scheme: PlaygroundScheme,
    onSchemeChange: (PlaygroundScheme) -> Unit,
    onMotionChange: (Boolean) -> Unit,
    onStatus: (String) -> Unit,
    harborPreview: @Composable () -> Unit
) {
    SettingsGroup("Appearance", "Theme, color scheme and motion") {
        PlaygroundGroupBlock {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Md),
                verticalAlignment = Alignment.CenterVertically
            ) {
                LumenText("Theme", modifier = Modifier.weight(1f), variant = LumenTextVariant.Label)
                LumenText(
                    "${themePreset.label} · ${if (darkTheme) "Dark" else "Light"}",
                    variant = LumenTextVariant.Caption,
                    tone = LumenTextTone.Muted
                )
            }
            ThemeSwatchGrid(
                selected = themePreset,
                onSelect = { preset ->
                    onThemePresetChange(preset)
                    onStatus("${preset.label} theme applied")
                },
                maxColumns = 4
            )
            LumenText(themePreset.description, variant = LumenTextVariant.Caption, tone = LumenTextTone.Muted)
        }
        LumenDivider()
        PlaygroundGroupBlock {
            LumenSegmentedControl(
                label = "Color scheme",
                options = schemePickerOrder.map { LumenSelectionOption(it.name, it.name) },
                value = scheme.name,
                onValueChange = { value ->
                    val selected = PlaygroundScheme.valueOf(value)
                    onSchemeChange(selected)
                    onStatus("${selected.name} color scheme applied")
                }
            )
        }
        LumenDivider()
        PlaygroundGroupBlock { harborPreview() }
        LumenDivider()
        PlaygroundGroupRow("Reduce decorative motion", "Keep transitions quiet and functional", LumenIcons.ZapOff) {
            LumenToggle(
                label = "Reduce decorative motion",
                checked = reduceMotion,
                showLabel = false,
                onCheckedChange = onMotionChange
            )
        }
        LumenDivider()
        PlaygroundGroupRow("Text and display size", "Managed by Android settings", LumenIcons.ALargeSmall) {
            LumenBadge("System", tone = LumenBadgeTone.Neutral)
        }
    }
}

@Composable
private fun AccessibilitySettings(showHints: Boolean, onHintsChange: (Boolean) -> Unit) {
    SettingsGroup("Accessibility", "TalkBack, contrast, focus, and scaling") {
        PlaygroundGroupRow("Review guidance", "Show inclusive design reminders", LumenIcons.Ear) {
            LumenToggle(
                label = "Accessibility guidance",
                checked = showHints,
                showLabel = false,
                onCheckedChange = onHintsChange
            )
        }
        if (showHints) {
            LumenDivider()
            PlaygroundGroupBlock {
                LumenAlert(modifier = Modifier.fillMaxWidth()) {
                    LumenText(
                        "TalkBack and scaling follow Android system settings; controls retain labeled touch targets.",
                        tone = LumenTextTone.Soft
                    )
                }
            }
        }
    }
}

@Composable
private fun RuntimeLocalizationSettings(
    locale: PlaygroundLanguage,
    onLocaleChange: (PlaygroundLanguage) -> Unit,
    releaseNote: String,
    onReleaseNoteChange: (String) -> Unit,
    validated: Boolean,
    onValidate: () -> Unit,
    gallery: @Composable () -> Unit = {}
) {
    val spanish = locale == PlaygroundLanguage.Spanish
    val errorMessage = if (validated && releaseNote.isBlank()) {
        if (spanish) "La nota de la versión es obligatoria." else "A release note is required."
    } else {
        null
    }

    SettingsGroup("Runtime localization", "Switch application-owned English and Spanish copy") {
        PlaygroundGroupBlock {
            LumenSegmentedControl(
                label = "Language",
                options = PlaygroundLanguage.entries.map { LumenSelectionOption(it.name, it.label) },
                value = locale.name,
                onValueChange = { value ->
                    onLocaleChange(PlaygroundLanguage.valueOf(value))
                }
            )
            LumenTextarea(
                value = releaseNote,
                onValueChange = onReleaseNoteChange,
                label = if (spanish) "Nota de la versión" else "Release note",
                description = if (spanish) {
                    "Describe qué cambió para tus usuarios."
                } else {
                    "Describe what changed for your users."
                },
                errorMessage = errorMessage
            )
            LumenButton(onClick = onValidate, intent = LumenButtonIntent.Secondary) {
                Text(if (spanish) "Validar nota" else "Validate note")
            }
            if (validated && errorMessage == null) {
                LumenAlert(modifier = Modifier.fillMaxWidth(), variant = LumenAlertVariant.Success) {
                    LumenText(
                        if (spanish) "La nota de la versión está lista." else "The release note is ready.",
                        tone = LumenTextTone.Success
                    )
                }
            }
        }
        LumenDivider()
        PlaygroundGroupBlock { gallery() }
    }
}

/**
 * An opt-in regression gallery: a persistent banner and long stat labels in the current language,
 * with an optional narrow, accessibility-size text preview.
 */
@Composable
private fun AccessibilityRegressionGallery(
    spanish: Boolean,
    visible: Boolean,
    onVisibleChange: (Boolean) -> Unit,
    stressPreview: Boolean,
    onStressPreviewChange: (Boolean) -> Unit,
    synced: Boolean,
    syncAttempts: Int,
    onRetrySync: () -> Unit,
    onSimulateOffline: () -> Unit
) {
    LumenToggle(
        label = if (spanish) "Galería de regresiones de accesibilidad" else "Accessibility regression gallery",
        checked = visible,
        onCheckedChange = onVisibleChange
    )
    if (!visible) return
    LumenToggle(
        label = if (spanish) {
            "Previsualizar ancho estrecho con texto de accesibilidad"
        } else {
            "Preview narrow width with accessibility text"
        },
        checked = stressPreview,
        onCheckedChange = onStressPreviewChange
    )
    val density = LocalDensity.current
    val previewDensity = if (stressPreview) Density(density.density, fontScale = 2f) else density
    CompositionLocalProvider(LocalDensity provides previewDensity) {
        Column(
            modifier = if (stressPreview) Modifier.widthIn(max = 320.dp) else Modifier.fillMaxWidth(),
            verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)
        ) {
            // Persistent: no dismiss control, only an action that changes the visible state.
            if (synced) {
                LumenBanner(
                    title = if (spanish) "Todos los cambios están sincronizados" else "All changes synced",
                    description = if (spanish) {
                        "El intento de sincronización $syncAttempts terminó. " +
                            "Tus ediciones ya están guardadas en todos los dispositivos."
                    } else {
                        "Sync attempt $syncAttempts finished. Your edits are now saved on every device."
                    },
                    variant = LumenBannerVariant.Success,
                    actions = {
                        LumenButton(onClick = onSimulateOffline, intent = LumenButtonIntent.Secondary) {
                            Text(if (spanish) "Simular sin conexión" else "Simulate offline")
                        }
                    }
                )
            } else {
                LumenBanner(
                    title = if (spanish) {
                        "Hay cambios sin conexión pendientes de sincronizar"
                    } else {
                        "Offline changes are waiting to sync"
                    },
                    description = if (spanish) {
                        "Las ediciones permanecen en este dispositivo hasta que vuelva la conexión. " +
                            "No se pierde nada si cierras la aplicación."
                    } else {
                        "Edits stay on this device until the connection returns. Nothing is lost if you close the app."
                    },
                    variant = LumenBannerVariant.Warning,
                    actions = {
                        LumenButton(onClick = onRetrySync, intent = LumenButtonIntent.Secondary) {
                            Text(if (spanish) "Reintentar sincronización" else "Retry sync")
                        }
                    }
                )
            }
            LumenStatGroup(
                label = if (spanish) "Progreso de la revisión de accesibilidad" else "Accessibility review progress"
            ) {
                LumenStat(
                    label = if (spanish) {
                        "Pantallas revisadas con un lector de pantalla"
                    } else {
                        "Screens reviewed with a screen reader"
                    },
                    value = "18/20",
                    detail = if (spanish) {
                        "Todavía faltan dos pantallas de bienvenida por revisar."
                    } else {
                        "Two onboarding screens still need a pass."
                    },
                    density = LumenStatDensity.Compact
                )
                LumenStat(
                    label = if (spanish) {
                        "Controles que cumplen el área táctil mínima"
                    } else {
                        "Controls meeting the minimum touch target"
                    },
                    value = if (spanish) "96 %" else "96%",
                    density = LumenStatDensity.Compact,
                    tone = LumenMetricTone.Success
                )
                LumenStat(
                    label = if (spanish) {
                        "Traducciones pendientes de revisión por hablantes nativos"
                    } else {
                        "Translations awaiting review by native speakers"
                    },
                    value = "3",
                    density = LumenStatDensity.Compact,
                    tone = LumenMetricTone.Warning
                )
            }
        }
    }
}

@Composable
private fun ApplicationSettings() {
    SettingsGroup("App and platform", "Platform, build, and privacy") {
        PlaygroundGroupRow("Platform", "Android · Jetpack Compose", LumenIcons.Smartphone) {
            LumenBadge("Native", tone = LumenBadgeTone.Success)
        }
        LumenDivider()
        PlaygroundGroupRow("Version", BuildConfig.VERSION_NAME, LumenIcons.Hash) {
            LumenBadge("${BuildConfig.VERSION_CODE}", tone = LumenBadgeTone.Neutral)
        }
        LumenDivider()
        PlaygroundGroupRow("Data collection", "No account, analytics, or remote storage", LumenIcons.ShieldCheck) {
            LumenBadge("None", tone = LumenBadgeTone.Success)
        }
    }
}

@Composable
private fun ResourceSettings(uriHandler: UriHandler) {
    SettingsGroup("Privacy and resources", "Documentation, privacy, and support") {
        ResourceRow("Android documentation", "lumen.santi020k.com/docs/android", LumenIcons.BookOpen) {
            uriHandler.openUri("https://lumen.santi020k.com/docs/android")
        }
        LumenDivider()
        ResourceRow("Privacy", "No data leaves this device", LumenIcons.ShieldCheck) {
            uriHandler.openUri("https://lumen.santi020k.com/privacy")
        }
        LumenDivider()
        ResourceRow("Feedback & support", "Questions, ideas and bug reports", LumenIcons.LifeBuoy) {
            uriHandler.openUri("https://lumen.santi020k.com/support")
        }
        LumenDivider()
        ResourceRow("santi020k", "Made by Santiago Molina", LumenIcons.Globe) {
            uriHandler.openUri("https://santi020k.com")
        }
    }
}

@Composable
private fun SettingsGroup(title: String, description: String, content: @Composable () -> Unit) {
    PlaygroundOpenSection(title = title, subtitle = description) {
        PlaygroundGroup { content() }
    }
}

@Composable
private fun ResourceRow(title: String, description: String, icon: LumenIconResource, onClick: () -> Unit) {
    PlaygroundLinkRow(title = title, description = description, icon = icon, onClick = onClick, external = true)
}
