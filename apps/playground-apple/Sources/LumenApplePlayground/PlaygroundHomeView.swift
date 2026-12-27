// cspell:words Apariencia Favorito
// cspell:words Abrir Puntos Explorar componentes Toca arrastra sobre puntos Cambiar densidad Retoma donde dejaste Búsqueda favoritos páginas recientes Buscar componente Borrar búsqueda coincidencias Buscar catálogo Favoritos Toca estrella cualquier estudio para fijarlo aquí Recientes páginas abres aparecen Quitar Añadir Novedades Nuevo Estudios Vistas previas interactivas cada área Prueba tema mismos componentes otra Explora categoría grupos Ejemplos producto piezas trabajan juntas Fundamentos Acciones Formularios Estados Datos Navegación Todos Versión Salud Perfil Espacio trabajo Movimiento Prepara versión guarda borrador solicita revisión Explora gráficos prueba estados carga vacío error Edita perfil guarda preferencias Encuentra registro cambio revisa actividad Expande tarjeta guarda cambio abre hoja Crear proyecto pequeño espacio próxima idea Vista previa vivo Nombre proyecto Notificaciones Proyecto listo activadas desactivadas Solo vista previa Propietario espacio Creado ejemplo Abre catálogo filtrado categoría Abre este
// cspell:words Empezar crear biblioteca Último experimento Crear
// cspell:words Componentes nativos Pruébalos cambia hazlos tuyos Novedades destacado novedad probarla Mira cómo luz Ver todo Lumen
import LumenIcons
import LumenUI
import SwiftUI

/// The Lumen Studio start page: a live dot hero featuring the latest Create experiment, quick
/// access to search, favorites and recent pages,
/// the release highlights, the studios, then theme choices and component discovery. A studio
/// replaces this content in place and returns to it with Back.
struct PlaygroundHomeView: View {
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    @Environment(\.horizontalSizeClass) private var horizontalSizeClass
    @Environment(\.lumenTheme) private var theme
    @Environment(\.playgroundLocale) private var locale
    @Binding var themePreset: PlaygroundThemePreset
    @Binding var themePreference: LumenColorScheme
    @Binding var studio: PlaygroundStudio?
    @Binding var library: PlaygroundLibrary
    @State private var notifications = true
    @State private var projectName = "My next great idea"
    @State private var savedProject: String?
    @State private var quickQuery = ""
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var heroDensity = LumenDotDensity.high
    /// The latest Create experiment, featured live in the hero.
    @AppStorage(PlaygroundStudioSeed.storageKey) private var latest = PlaygroundStudioSeed.fallback

    let openDestination: (PlaygroundDestination) -> Void
    let openCategory: (PlaygroundComponentCategory) -> Void
    let openExample: (PlaygroundExamplePattern) -> Void
    let openComponent: (String) -> Void
    let searchCatalog: (String) -> Void
    /// Opens Create with a studio's seed; plain Create entry goes through `openDestination`.
    let openCreate: (String) -> Void

    var body: some View {
        // Home stays mounted under a studio so its drafts and scroll position survive the round trip.
        ZStack {
            homePage
                .opacity(studio == nil ? 1 : 0)
                .disabled(studio != nil)
                .allowsHitTesting(studio == nil)
                .accessibilityHidden(studio != nil)
            if let studio {
                PlaygroundStudioPage(
                    studio: studio,
                    library: $library,
                    themePreset: $themePreset,
                    themePreference: $themePreference,
                    onBack: { self.studio = nil },
                    openStudio: open,
                    openComponent: openComponent,
                    openDestination: openDestination,
                    openCreate: openCreate
                )
                .id(studio)
            }
        }
    }

    private func open(_ next: PlaygroundStudio) {
        library.visit(.studio(next))
        studio = next
    }

    private func open(_ shortcut: PlaygroundShortcut) {
        switch shortcut {
        case .studio(let next): open(next)
        case .component(let name): openComponent(name)
        }
    }

    private var homePage: some View {
        GeometryReader { proxy in
            let contentWidth = playgroundContentWidth(
                availableWidth: proxy.size.width,
                sizeClass: horizontalSizeClass
            )
            PlaygroundScrollPage {
                VStack(alignment: .leading, spacing: LumenSpacing.size2xl) {
                    VStack(alignment: .leading, spacing: LumenSpacing.xl) {
                        #if !os(macOS)
                        header
                        #endif
                        hero(wide: contentWidth >= 720 && !dynamicTypeSize.isAccessibilitySize)
                    }
                    studiosSection
                    AdaptiveColumns {
                        quickAccess
                    } secondary: {
                        PlaygroundLivePreview(notifications: $notifications, projectName: $projectName, savedProject: $savedProject)
                    }
                    releaseSection
                    themeShowcase
                    AdaptiveColumns {
                        categorySection
                    } secondary: {
                        examplesSection
                    }
                    VStack(alignment: .leading, spacing: LumenSpacing.md) {
                        LumenDivider()
                        PlaygroundFooter()
                    }
                }
            }
        }
        .environment(\.locale, locale.formattingLocale)
    }

    // MARK: Header and hero

    private var header: some View {
        headerLayout {
            HStack(spacing: LumenSpacing.sm) {
                PlaygroundAppMark(size: 28)
                LumenText(.verbatim(PlaygroundLinks.studioName), variant: .label)
                    .fixedSize(horizontal: false, vertical: true)
            }
            if !dynamicTypeSize.isAccessibilitySize {
                Spacer(minLength: LumenSpacing.sm)
            }
            LumenBadge(.verbatim(PlaygroundLinks.lumenRelease), tone: .neutral)
        }
        .accessibilityElement(children: .combine)
    }

    private var headerLayout: AnyLayout {
        dynamicTypeSize.isAccessibilitySize
            ? AnyLayout(VStackLayout(alignment: .leading, spacing: LumenSpacing.sm))
            : AnyLayout(HStackLayout(spacing: LumenSpacing.sm))
    }

    /// The wordmark and the latest Create experiment over a live accent field. Presses ripple
    /// through the dots without taking a tap from the buttons; Reduce Motion keeps the field still.
    private func hero(wide: Bool) -> some View {
        VStack(alignment: .leading, spacing: LumenSpacing.md) {
            PlaygroundStudioStage {
                LumenDotField(density: heroDensity, tone: .accent, calm: false) {
                    heroLayout(wide: wide).callAsFunction {
                        VStack(spacing: LumenSpacing.sm) {
                            PlaygroundReleaseMark()
                            PlaygroundWordmark()
                            if !reduceMotion {
                                LumenText(.verbatim(locale.text(heroHint, "Toca o arrastra sobre los puntos.")),
                                          variant: .caption, tone: .muted)
                                    .multilineTextAlignment(.center)
                                    .accessibilityHidden(true)
                            }
                        }
                        .frame(maxWidth: .infinity)
                        featuredExperiment(wide: wide)
                    }
                    .padding(LumenSpacing.lg)
                }
                .playgroundMinimumHeight(wide ? 300 : 244)
            }
            .overlay(alignment: .topTrailing) {
                LumenIconButton(
                    name: .grip,
                    label: .verbatim(locale.text("Change dot density", "Cambiar la densidad de los puntos")),
                    intent: .secondary,
                    size: .sm
                ) {
                    heroDensity = switch heroDensity {
                    case .low: .medium
                    case .medium: .high
                    case .high: .low
                    }
                }
                .padding(LumenSpacing.md)
            }
            FlowLayout {
                LumenButton(.verbatim(locale.text("Start creating", "Empezar a crear"))) { openDestination(.create) }
                    .accessibilityIdentifier("home-open-create")
                LumenButton(.verbatim(locale.text("Open Dots studio", "Abrir estudio de Puntos")), intent: .secondary) {
                    open(.dots)
                }
                .accessibilityIdentifier("home-open-dots")
                LumenButton(.verbatim(locale.text("Browse the library", "Explorar la biblioteca")), intent: .quiet) {
                    openCategory(.all)
                }
            }
        }
        .accessibilityElement(children: .contain)
        .accessibilityIdentifier("home-hero")
    }

    private func heroLayout(wide: Bool) -> AnyLayout {
        wide
            ? AnyLayout(HStackLayout(alignment: .center, spacing: LumenSpacing.xl))
            : AnyLayout(VStackLayout(alignment: .center, spacing: LumenSpacing.lg))
    }

    /// The latest experiment, live. It opens Create normally, which resumes from that experiment.
    private func featuredExperiment(wide: Bool) -> some View {
        let title = PlaygroundStudioSeed(latest).title(locale)
        return LumenCard(padding: .none, radius: .lg, action: { openDestination(.create) }) {
            VStack(alignment: .leading, spacing: 0) {
                // StudioPreview is passive and fills the frame it is given.
                StudioPreview(seed: latest)
                    .frame(maxWidth: .infinity)
                    .frame(height: wide ? 168 : 148)
                    .clipped()
                    .id(latest)
                    .transition(reduceMotion ? AnyTransition.identity : AnyTransition.opacity)
                    .allowsHitTesting(false)
                    .accessibilityHidden(true)
                HStack(spacing: LumenSpacing.sm) {
                    VStack(alignment: .leading, spacing: 2) {
                        LumenText(.verbatim(locale.text("Latest experiment", "Último experimento")),
                                  variant: .caption, tone: .muted)
                        LumenText(.verbatim(title), variant: .label)
                    }
                    .fixedSize(horizontal: false, vertical: true)
                    Spacer(minLength: LumenSpacing.sm)
                    LumenIcon(name: .wandSparkles, size: .sm, color: theme.colors.brand)
                }
                .padding(LumenSpacing.md)
            }
            .animation(reduceMotion ? nil : .easeInOut(duration: LumenMotion.standardDuration), value: latest)
        }
        .frame(maxWidth: wide ? 300 : 420)
        .accessibilityLabel(Text(verbatim: locale.text("Latest experiment: \(title)", "Último experimento: \(title)")))
        .accessibilityHint(Text(verbatim: locale.text("Opens Create", "Abre Crear")))
        .accessibilityIdentifier("home-featured-experiment")
    }

    private var heroHint: String {
        #if os(macOS)
        "Click or move the pointer across the dots."
        #else
        "Tap or drag across the dots."
        #endif
    }

    // MARK: Quick access

    private var quickAccess: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.md) {
            LumenSectionHeader(
                .verbatim(locale.text("Jump back in", "Retoma donde lo dejaste")),
                subtitle: .verbatim(locale.text("Search, favorites, and recent pages.", "Búsqueda, favoritos y páginas recientes."))
            )
            LumenSearchField(
                locale.text("Find a component", "Buscar un componente"),
                text: $quickQuery,
                clearLabel: locale.text("Clear search", "Borrar búsqueda")
            )
            .onSubmit { submitSearch() }
            .accessibilityIdentifier("home-search")
            if !quickQuery.trimmingCharacters(in: .whitespaces).isEmpty {
                suggestions
            }
            shortcutGroup(
                title: locale.text("Favorites", "Favoritos"),
                empty: locale.text("Tap the star on any studio to pin it here.",
                                   "Toca la estrella de cualquier estudio para fijarlo aquí."),
                items: library.favorites,
                identifier: "home-favorites"
            )
            shortcutGroup(
                title: locale.text("Recent", "Recientes"),
                empty: locale.text("Studios and components you open appear here.",
                                   "Los estudios y componentes que abres aparecen aquí."),
                items: Array(library.recentItems.prefix(4)),
                identifier: "home-recent-items"
            )
        }
    }

    private var suggestions: some View {
        let matches = PlaygroundComponentSearch.suggestions(for: quickQuery, in: PlaygroundCatalog.componentNames)
        return LumenCard(padding: .none, radius: .lg) {
            VStack(alignment: .leading, spacing: 0) {
                ForEach(matches, id: \.self) { name in
                    LumenListRow(action: { openComponent(name) }) {
                        LumenIcon(name: .blocks, size: .sm, color: theme.colors.inkSoft)
                    } content: {
                        LumenText(.verbatim(name), variant: .label)
                    } trailing: {
                        LumenIcon(name: .chevronRight, size: .sm, color: theme.colors.inkMuted)
                    }
                    .accessibilityIdentifier("home-suggestion-" + PlaygroundComponentSearch.normalized(name))
                    LumenDivider().padding(.leading, LumenSpacing.lg)
                }
                LumenListRow(action: submitSearch) {
                    LumenIcon(name: .search, size: .sm, color: theme.colors.brand)
                } content: {
                    LumenText(.verbatim(matches.isEmpty
                        ? locale.text("No matches. Search the catalog", "Sin coincidencias. Buscar en el catálogo")
                        : locale.text("Search the catalog", "Buscar en el catálogo")), variant: .label)
                } trailing: {
                    EmptyView()
                }
            }
        }
    }

    private func submitSearch() {
        let query = quickQuery.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !query.isEmpty else { return }
        searchCatalog(query)
    }

    private func shortcutGroup(title: String, empty: String, items: [PlaygroundShortcut], identifier: String) -> some View {
        VStack(alignment: .leading, spacing: LumenSpacing.sm) {
            LumenText(.verbatim(title), variant: .caption, tone: .soft)
                .accessibilityAddTraits(.isHeader)
            if items.isEmpty {
                LumenText(.verbatim(empty), variant: .caption, tone: .muted)
                    .fixedSize(horizontal: false, vertical: true)
            } else {
                LumenCard(padding: .none, radius: .lg) {
                    VStack(spacing: 0) {
                        ForEach(items) { item in
                            if item != items.first {
                                LumenDivider().padding(.leading, 56)
                            }
                            shortcutRow(item)
                        }
                    }
                }
            }
        }
        .accessibilityElement(children: .contain)
        .accessibilityIdentifier(identifier)
    }

    private func shortcutRow(_ item: PlaygroundShortcut) -> some View {
        let favorite = library.isFavorite(item)
        return LumenListRow(action: { open(item) }) {
            LumenIcon(name: item.icon, size: .sm, color: theme.colors.brand)
                .frame(width: 20, height: 20)
        } content: {
            VStack(alignment: .leading, spacing: 2) {
                LumenText(.verbatim(item.title(locale)), variant: .label)
                LumenText(.verbatim(item.kind(locale)), variant: .caption, tone: .muted)
            }
        } trailing: {
            LumenIconButton(
                name: .star,
                label: .verbatim(favorite
                    ? locale.text("Remove \(item.title(locale)) from favorites", "Quitar \(item.title(locale)) de favoritos")
                    : locale.text("Add \(item.title(locale)) to favorites", "Añadir \(item.title(locale)) a favoritos")),
                intent: favorite ? .secondary : .quiet,
                size: .sm
            ) {
                library.toggleFavorite(item)
            }
            .accessibilityAddTraits(favorite ? .isSelected : [])
        }
    }

    // MARK: Release and studios

    private var releaseSection: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.md) {
            LumenSectionHeader(
                .verbatim(locale.text("New in \(PlaygroundLinks.studioRelease)",
                                      "Novedades de \(PlaygroundLinks.studioRelease)")),
                subtitle: .verbatim(locale.text("Curated highlights, each with a studio to try it.",
                                                "Lo más destacado, cada novedad con un estudio para probarla.")),
                count: "\(PlaygroundReleaseHighlight.allCases.count)"
            )
            LazyVGrid(columns: adaptiveColumns(minimum: 240), alignment: .leading, spacing: LumenSpacing.md) {
                ForEach(PlaygroundReleaseHighlight.allCases) { highlight in
                    releaseCard(highlight)
                }
            }
        }
    }

    private func releaseCard(_ highlight: PlaygroundReleaseHighlight) -> some View {
        LumenCard(variant: .muted, padding: .lg, radius: .lg, action: { open(highlight.studio) }) {
            VStack(alignment: .leading, spacing: LumenSpacing.md) {
                HStack(spacing: LumenSpacing.sm) {
                    LumenIcon(name: highlight.icon, size: .md, color: theme.colors.brand)
                    Spacer(minLength: LumenSpacing.sm)
                    LumenBadge(.verbatim(locale.text("New", "Nuevo")), tone: .accent)
                }
                VStack(alignment: .leading, spacing: LumenSpacing.xs) {
                    LumenText(.verbatim(highlight.title(locale)), variant: .label)
                    LumenText(.verbatim(highlight.summary(locale)), variant: .caption, tone: .soft)
                        .fixedSize(horizontal: false, vertical: true)
                }
                HStack(spacing: LumenSpacing.xs) {
                    LumenText(.verbatim(locale.text("Open \(highlight.studio.title(locale))",
                                                    "Abrir \(highlight.studio.title(locale))")),
                              variant: .caption)
                    LumenIcon(name: .chevronRight, size: .sm, color: theme.colors.brand)
                }
            }
        }
        .accessibilityLabel(Text(verbatim: "\(highlight.title(locale)). \(highlight.summary(locale))"))
        .accessibilityHint(Text(verbatim: locale.text("Opens the \(highlight.studio.title(locale)) studio",
                                                     "Abre el estudio \(highlight.studio.title(locale))")))
        .accessibilityIdentifier("home-highlight-" + highlight.rawValue)
    }

    private var studiosSection: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.md) {
            LumenSectionHeader(
                .verbatim(locale.text("Studios", "Estudios")),
                subtitle: .verbatim(locale.text("Interactive previews, one focused page each.",
                                                "Vistas previas interactivas, una página para cada área."))
            )
            LazyVGrid(columns: adaptiveColumns(minimum: dynamicTypeSize > .large ? 220 : 176), alignment: .leading, spacing: LumenSpacing.md) {
                ForEach(PlaygroundStudio.allCases) { item in
                    studioCard(item)
                }
            }
        }
    }

    private func studioCard(_ item: PlaygroundStudio) -> some View {
        let favorite = library.isFavorite(.studio(item))
        return LumenCard(padding: .lg, radius: .lg, action: { open(item) }) {
            VStack(alignment: .leading, spacing: LumenSpacing.md) {
                PlaygroundStudioPreview(studio: item, themePreset: themePreset)
                    .frame(maxWidth: .infinity)
                    .background(theme.colors.surfaceMuted, in: RoundedRectangle(cornerRadius: LumenRadius.lg, style: .continuous))
                HStack(spacing: LumenSpacing.sm) {
                    LumenIcon(name: item.icon, size: .sm, color: theme.colors.brand)
                    LumenText(.verbatim(item.title(locale)), variant: .label)
                    Spacer(minLength: LumenSpacing.xs)
                    if favorite {
                        LumenIcon(name: .star, size: .sm, color: theme.colors.accent)
                    }
                }
                LumenText(.verbatim(item.summary(locale)), variant: .caption, tone: .muted)
                    .fixedSize(horizontal: false, vertical: true)
            }
        }
        .accessibilityLabel(Text(verbatim: "\(item.title(locale)). \(item.summary(locale))"))
        .accessibilityValue(Text(verbatim: favorite ? locale.text("Favorite", "Favorito") : ""))
        .accessibilityHint(Text(verbatim: locale.text("Opens this studio", "Abre este estudio")))
        .accessibilityIdentifier("home-studio-" + item.rawValue)
    }

    private func adaptiveColumns(minimum: CGFloat) -> [GridItem] {
        if dynamicTypeSize.isAccessibilitySize {
            return [GridItem(.flexible(), spacing: LumenSpacing.md, alignment: .topLeading)]
        }
        return [GridItem(.adaptive(minimum: minimum), spacing: LumenSpacing.md, alignment: .topLeading)]
    }

    // MARK: Themes, categories, examples

    private var themeShowcase: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.md) {
            LumenSectionHeader(
                .verbatim(locale.text("Try a theme", "Prueba un tema")),
                subtitle: .verbatim(locale.text("See the same components in a different light.",
                                                "Mira los mismos componentes con otra luz."))
            ) {
                LumenButton(.verbatim(locale.text("Appearance", "Apariencia")), intent: .quiet, size: .sm) {
                    open(.appearance)
                }
            }
            PlaygroundThemeSwatchStrip(selection: $themePreset, scheme: theme.scheme)
            LumenText(.verbatim(themePreset.summary), variant: .caption, tone: .soft)
                .fixedSize(horizontal: false, vertical: true)
                .accessibilityLabel(Text(verbatim: "\(themePreset.title): \(themePreset.summary)"))
        }
    }

    private var categorySection: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.md) {
            LumenSectionHeader(
                .verbatim(locale.text("Browse by category", "Explora por categoría")),
                subtitle: .verbatim(locale.text(
                    "\(PlaygroundCatalog.componentNames.count) components in \(PlaygroundComponentCategory.allCases.count - 1) groups.",
                    "\(PlaygroundCatalog.componentNames.count) componentes en \(PlaygroundComponentCategory.allCases.count - 1) grupos."
                ))
            ) {
                LumenButton(.verbatim(locale.text("View all", "Ver todo")), intent: .quiet, size: .sm) { openCategory(.all) }
            }
            LazyVGrid(columns: categoryColumns, alignment: .leading, spacing: LumenSpacing.md) {
                ForEach(PlaygroundComponentCategory.allCases.filter { $0 != .all }) { category in
                    categoryTile(category)
                }
            }
        }
    }

    private var categoryColumns: [GridItem] {
        let column = GridItem(.flexible(), spacing: LumenSpacing.md, alignment: .topLeading)
        return dynamicTypeSize.isAccessibilitySize ? [column] : [column, column]
    }

    private func categoryTile(_ category: PlaygroundComponentCategory) -> some View {
        let count = PlaygroundCatalog.count(in: category)
        let title = category.localizedTitle(locale)
        let countLabel = locale.text("\(count) components", "\(count) componentes")
        return LumenCard(variant: .muted, padding: .md, radius: .lg, action: { openCategory(category) }) {
            VStack(alignment: .leading, spacing: LumenSpacing.md) {
                LumenIcon(name: category.showcaseIcon, size: .md, color: theme.colors.brand)
                VStack(alignment: .leading, spacing: 2) {
                    LumenText(.verbatim(title), variant: .label)
                    LumenText(.verbatim(countLabel), variant: .caption, tone: .muted)
                }
            }
        }
        .accessibilityLabel(Text(verbatim: "\(title), \(countLabel)"))
        .accessibilityHint(Text(verbatim: locale.text("Opens the component catalog filtered to this category",
                                                     "Abre el catálogo filtrado por esta categoría")))
    }

    private var examplesSection: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.md) {
            LumenSectionHeader(
                .verbatim(locale.text("Product examples", "Ejemplos de producto")),
                subtitle: .verbatim(locale.text("See how the pieces work together.", "Mira cómo trabajan juntas las piezas."))
            )
            LumenCard(padding: .none, radius: .lg) {
                VStack(spacing: 0) {
                    ForEach(PlaygroundExamplePattern.allCases) { pattern in
                        if pattern != PlaygroundExamplePattern.allCases.first {
                            LumenDivider()
                                .padding(.leading, 64)
                        }
                        exampleRow(pattern)
                    }
                }
            }
        }
    }

    private func exampleRow(_ pattern: PlaygroundExamplePattern) -> some View {
        LumenListRow(action: { openExample(pattern) }) {
            LumenSurface(tone: .muted, padding: .sm, radius: .sm) {
                LumenIcon(name: pattern.icon, size: .sm, color: theme.colors.ink)
                    .frame(width: 20, height: 20)
            }
        } content: {
            VStack(alignment: .leading, spacing: 2) {
                LumenText(.verbatim(pattern.localizedTitle(locale)), variant: .label)
                LumenText(pattern.localizedSummary(locale), variant: .caption, tone: .muted)
                    .fixedSize(horizontal: false, vertical: true)
            }
        } trailing: {
            LumenIcon(name: .chevronRight, size: .sm, color: theme.colors.inkMuted)
        }
        .accessibilityHint(Text(verbatim: locale.text("Opens this example", "Abre este ejemplo")))
    }
}

/// The release number as a mark: the coordinated "7.2" pill above the wordmark.
private struct PlaygroundReleaseMark: View {
    var body: some View {
        LumenBadge(.verbatim(PlaygroundLinks.studioRelease), tone: .accent, variant: .solid)
            .accessibilityLabel(Text(verbatim: "Lumen \(PlaygroundLinks.studioRelease)"))
            .accessibilityIdentifier("home-release-mark")
    }
}

/// The hero wordmark. LumenText has no display size, so the brand word is drawn as artwork at a
/// scaled size that still follows Dynamic Type, and is exposed as the page heading.
private struct PlaygroundWordmark: View {
    @Environment(\.lumenTheme) private var theme
    @ScaledMetric(relativeTo: .largeTitle) private var size: CGFloat = {
        #if os(macOS)
        76
        #else
        64
        #endif
    }()

    var body: some View {
        Text(verbatim: PlaygroundLinks.studioName)
            .font(.system(size: size, weight: .bold))
            .tracking(-size * 0.03)
            .foregroundStyle(theme.colors.ink)
            .lineLimit(1)
            .minimumScaleFactor(0.5)
            .accessibilityAddTraits(.isHeader)
            .accessibilityIdentifier("home-hero-title")
    }
}

/// A small, local composition of real controls. Create confirms the name in memory only.
private struct PlaygroundLivePreview: View {
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    @Environment(\.playgroundLocale) private var locale
    @Binding var notifications: Bool
    @Binding var projectName: String
    @Binding var savedProject: String?

    var body: some View {
        LumenCard(padding: .lg, radius: .lg) {
            VStack(alignment: .leading, spacing: LumenSpacing.md) {
                previewHeaderLayout {
                    VStack(alignment: .leading, spacing: 2) {
                        LumenText(.verbatim(locale.text("Create a project", "Crear un proyecto")), variant: .label)
                        LumenText(.verbatim(locale.text("A little space for your next idea.", "Un pequeño espacio para tu próxima idea.")),
                                  variant: .caption, tone: .muted)
                    }
                    .fixedSize(horizontal: false, vertical: true)
                    if !dynamicTypeSize.isAccessibilitySize {
                        Spacer(minLength: LumenSpacing.sm)
                    }
                    LumenBadge(.verbatim(locale.text("Live preview", "Vista previa en vivo")), tone: .neutral)
                }
                LumenTextField(.verbatim(locale.text("Project name", "Nombre del proyecto")), text: $projectName)
                    .onChange(of: projectName) { _ in savedProject = nil }
                LumenToggle(isOn: $notifications) {
                    LumenText(.verbatim(locale.text("Project notifications", "Notificaciones del proyecto")))
                }
                .onChange(of: notifications) { _ in savedProject = nil }
                if let savedProject {
                    LumenToast(
                        .verbatim(locale.text("Project ready", "Proyecto listo")),
                        description: .verbatim(savedProject + " · " + (notifications
                            ? locale.text("Notifications on", "Notificaciones activadas")
                            : locale.text("Notifications off", "Notificaciones desactivadas"))
                            + locale.text(". Preview only.", ". Solo vista previa.")),
                        variant: .success
                    )
                    .accessibilityIdentifier("home-project-feedback")
                }
                previewFooterLayout {
                    HStack(spacing: LumenSpacing.sm) {
                        LumenAvatar(fallback: "LM", size: .sm, label: locale.text("Workspace owner", "Propietario del espacio"))
                        LumenText(.verbatim(locale.text("Your workspace", "Tu espacio de trabajo")), variant: .caption, tone: .soft)
                            .fixedSize(horizontal: false, vertical: true)
                    }
                    if !dynamicTypeSize.isAccessibilitySize {
                        Spacer(minLength: LumenSpacing.xs)
                    }
                    LumenButton(
                        .verbatim(savedProject == nil ? locale.text("Create", "Crear") : locale.text("Created", "Creado")),
                        size: .sm,
                        disabled: trimmedName.isEmpty || savedProject != nil
                    ) {
                        savedProject = trimmedName
                    }
                    .accessibilityIdentifier("home-project-create")
                }
            }
        }
        .accessibilityIdentifier("home-project-preview")
    }

    private var previewHeaderLayout: AnyLayout {
        dynamicTypeSize.isAccessibilitySize
            ? AnyLayout(VStackLayout(alignment: .leading, spacing: LumenSpacing.sm))
            : AnyLayout(HStackLayout(alignment: .firstTextBaseline, spacing: LumenSpacing.sm))
    }

    private var previewFooterLayout: AnyLayout {
        dynamicTypeSize.isAccessibilitySize
            ? AnyLayout(VStackLayout(alignment: .leading, spacing: LumenSpacing.md))
            : AnyLayout(HStackLayout(spacing: LumenSpacing.sm))
    }

    private var trimmedName: String {
        projectName.trimmingCharacters(in: .whitespacesAndNewlines)
    }
}

extension PlaygroundComponentCategory {
    /// The category icon shared with the Compose and React Native playground home screens.
    var showcaseIcon: LumenIconName {
        switch self {
        case .all: .blocks
        case .foundations: .palette
        case .actions: .mousePointerClick
        case .forms: .textCursorInput
        case .feedback: .bell
        case .data: .chartColumn
        case .ai: .sparkles
        case .navigation: .compass
        }
    }

    func localizedTitle(_ locale: PlaygroundRuntimeLocale) -> String {
        guard locale == .spanish else { return title }
        return switch self {
        case .all: "Todos"
        case .foundations: "Fundamentos"
        case .actions: "Acciones"
        case .forms: "Formularios"
        case .feedback: "Estados"
        case .data: "Datos"
        case .ai: "IA"
        case .navigation: "Navegación"
        }
    }
}

extension PlaygroundExamplePattern {
    func localizedTitle(_ locale: PlaygroundRuntimeLocale) -> String {
        guard locale == .spanish else { return title }
        return switch self {
        case .release: "Versión"
        case .health: "Salud"
        case .profile: "Perfil"
        case .workspace: "Espacio de trabajo"
        case .motion: "Movimiento"
        }
    }

    func localizedSummary(_ locale: PlaygroundRuntimeLocale) -> LumenTextContent {
        guard locale == .spanish else { return .localized(summary) }
        let translation = switch self {
        case .release: "Prepara una versión, guarda un borrador y solicita una revisión."
        case .health: "Explora gráficos y prueba los estados de carga, vacío y error."
        case .profile: "Edita tu perfil y guarda tus preferencias."
        case .workspace: "Encuentra un registro, haz un cambio y revisa su actividad."
        case .motion: "Expande una tarjeta, guarda un cambio y abre una hoja."
        }
        return .verbatim(translation)
    }
}
