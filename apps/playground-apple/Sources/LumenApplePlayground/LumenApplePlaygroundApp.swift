// cspell:words Capacidad Biblioteca Encuentra componente abre ejemplo interactivo como
// cspell:words Sección aplicación Interfaz Relojes Buscar componentes Borrar búsqueda Categoría Volver Restablecer filtros encontraron Prueba otro nombre restablece catálogo Usar tema claro oscuro
import Foundation
import LumenFonts
import LumenIcons
import LumenPhone
import LumenUI
import SwiftUI

@main
struct LumenApplePlaygroundApp: App {
    #if os(macOS)
    @State private var showsRecipeMenuBarExtra = false
    #endif

    init() {
        // Themes resolve their fonts when they are built, so register the faces first.
        LumenFonts.register()
    }

    var body: some Scene {
        WindowGroup("Lumen Playground", id: "playground") {
            Group {
                if ProcessInfo.processInfo.arguments.contains("--datefield-ax-probe") {
                    DateFieldAXProbe()
                } else {
                    PlaygroundRootView()
                }
            }
                .task {
                    guard ProcessInfo.processInfo.arguments.contains("--capture-ready") else { return }
                    let marker = FileManager.default.temporaryDirectory.appendingPathComponent("lumen-component-capture-ready")
                    do {
                        try Data("ready".utf8).write(to: marker, options: .atomic)
                    } catch {
                        print("Could not mark component capture ready: \(error.localizedDescription)")
                    }
                }
                #if os(macOS)
                .frame(minWidth: 760, minHeight: 620)
                #endif
            // iOS follows the device or window size without a minimum width.
        }
        #if os(macOS)
        .defaultSize(width: 1240, height: 860)
        .commands {
            SidebarCommands()
            PlaygroundMacCommands()
        }
        #endif

        // A postfix #if may only hold modifiers, so the Mac-only scenes need their own block.
        #if os(macOS)
        Window("Desktop Recipes", id: PlaygroundDesktopRecipe.windowID) {
            PlaygroundDesktopRecipe(showsMenuBarExtra: $showsRecipeMenuBarExtra)
                .lumenThemeScope(.studio)
        }
        .defaultSize(width: 880, height: 560)
        .commands { SidebarCommands() }

        MenuBarExtra("Lumen Activity", systemImage: "list.bullet", isInserted: $showsRecipeMenuBarExtra) {
            PlaygroundMenuBarRecipe()
                .lumenThemeScope(.studio)
        }
        .menuBarExtraStyle(.window)
        #endif
    }
}

private struct DateFieldAXProbe: View {
    @State private var date = Date(timeIntervalSince1970: 1_796_299_200)
    private let bounded = ProcessInfo.processInfo.arguments.contains("--probe-bounded")

    var body: some View {
        ScrollView {
            VStack(spacing: 24) {
                DatePicker(selection: $date, displayedComponents: .date) { Text(verbatim: "Concrete plain") }
                    .labelsHidden()
                DatePicker(selection: $date, displayedComponents: .date) { Text(verbatim: "Concrete direct hint") }
                    .labelsHidden()
                    .accessibilityHint(Text(verbatim: "Example hint"))
                DatePicker(selection: $date, displayedComponents: .date) { Text(verbatim: "Concrete optional hint") }
                    .labelsHidden()
                    .dateFieldProbeHint("Example hint")
                conditionalPicker("Conditional plain")
                    .labelsHidden()
                conditionalPicker("Conditional direct hint")
                    .labelsHidden()
                    .accessibilityHint(Text(verbatim: "Example hint"))
                conditionalPicker("Conditional optional hint")
                    .labelsHidden()
                    .dateFieldProbeHint("Example hint")
                LumenDateField(selection: $date, accessibilityLabel: .verbatim("Lumen plain")) {
                    LumenText(.verbatim("Lumen plain"))
                }
                LumenDateField(selection: $date, accessibilityLabel: .verbatim("Lumen hint"), description: .verbatim("Example hint")) {
                    LumenText(.verbatim("Lumen hint"))
                }
            }
            .padding(24)
        }
        .datePickerStyle(.compact)
        .environment(\.locale, Locale(identifier: "en_US"))
        .environment(\.calendar, Calendar(identifier: .gregorian))
        .environment(\.timeZone, TimeZone(secondsFromGMT: 0) ?? .current)
    }

    @ViewBuilder private func conditionalPicker(_ title: String) -> some View {
        if bounded {
            DatePicker(selection: $date, in: Date(timeIntervalSince1970: 0)..., displayedComponents: .date) {
                Text(verbatim: title)
            }
        } else {
            DatePicker(selection: $date, displayedComponents: .date) { Text(verbatim: title) }
        }
    }
}

private extension View {
    @ViewBuilder func dateFieldProbeHint(_ hint: String?) -> some View {
        if let hint { accessibilityHint(Text(verbatim: hint)) } else { self }
    }
}

// SwiftUI reserves stack space for the largest conditional branch, even on the
// directory screen. Store a builder so each example section is built separately.
private struct DeferredCatalogContent<Content: View>: View {
    @ViewBuilder let content: () -> Content

    var body: some View {
        content()
    }
}

struct ComponentsCatalogView: View {
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    @Environment(\.horizontalSizeClass) private var horizontalSizeClass
    @Environment(\.lumenTheme) private var theme
    @Environment(\.playgroundLocale) private var locale
    @State private var email = "hello@lumen.dev"
    @State private var emptyEmail = ""
    @State private var invalidEmail = "hello"
    @State private var invalidNotes = ""
    @State private var limitedName = "e\u{301}👩🏽‍💻🇨🇴"
    @State private var limitedCaption = "e\u{301}👩🏽‍💻🇨🇴ABC"
    @State private var checkboxChecked = true
    @State private var checkboxMixedChecked = false
    @State private var accessibilityReviewed = false
    @State private var componentSearch = ""
    @State private var focusedComponent: String? = nil
    @State private var galleryStates: [String: PlaygroundGallerySampleState] = [:]
    @State private var playgroundSection = PlaygroundCatalogSection.appUI
    @State private var wearablePreview = PlaygroundWearablePreviewState()
    @State private var disclosureExpanded = true
    @Binding private var themePreference: LumenColorScheme
    @Binding private var browseMode: PlaygroundCatalogBrowseMode
    @State private var notificationsEnabled = true
    @State private var notes = "Native components now share one documented contract."
    @State private var phoneNumber = LumenPhoneNumber.empty(
        country: LumenPhoneCountries.forRegion("CO") ?? LumenPhoneCountry(
            regionCode: "CO",
            callingCode: "+57",
            displayName: "Colombia"
        )
    )
    @State private var capacityRange: ClosedRange<Double> = 20...80
    @State private var progress = 76.0
    @State private var query = ""
    @State private var releaseDate = Date()
    @State private var releaseEndDate = Date().addingTimeInterval(86_400)
    @State private var selectedCategory: PlaygroundComponentCategory = .all
    @State private var selectedDensity = "Comfortable"
    @State private var selectedProfile = "balanced"
    @State private var selectedLayout = "comfortable"
    @State private var selectedListRow = "Overview"
    @State private var selectedTab = "overview"
    @State private var selectedSymbol = "sparkles"
    #if os(macOS)
    @State private var shortcut: LumenShortcut?
    #endif
    @State private var showBanner = true
    @State private var showToast = true
    @State private var showAlertDialog = false
    @State private var showSheet = false
    @State private var designSelected = true
    @State private var selectedDestination = "home"

    private let isDeterministicFilter: Bool
    private let componentNames = PlaygroundCatalog.componentNames
    private let onOpenComponent: (String) -> Void

    /// `initialQuery` and `initialComponent` carry a Home search or shortcut into a fresh catalog;
    /// `onOpenComponent` reports each focused example so Home can list it as recent.
    /// `browseMode` chooses the list directory or the live gallery; captures always use the list.
    init(
        themePreference: Binding<LumenColorScheme>,
        browseMode: Binding<PlaygroundCatalogBrowseMode> = .constant(.list),
        componentFilter: String? = nil,
        initialCategory: PlaygroundComponentCategory = .all,
        initialSection: PlaygroundCatalogSection = .appUI,
        initialQuery: String = "",
        initialComponent: String? = nil,
        onOpenComponent: @escaping (String) -> Void = { _ in }
    ) {
        _themePreference = themePreference
        _browseMode = browseMode
        _playgroundSection = State(initialValue: initialSection)
        _selectedCategory = State(initialValue: componentFilter == nil ? initialCategory : .all)
        _query = State(initialValue: componentFilter ?? initialQuery)
        _focusedComponent = State(initialValue: componentFilter == nil
            ? initialComponent.flatMap { name in PlaygroundCatalog.componentNames.contains(name) ? name : nil }
            : nil)
        self.onOpenComponent = onOpenComponent
        _showAlertDialog = State(initialValue: componentFilter == "Alert dialog")
        _showSheet = State(initialValue: componentFilter == "Sheet")
        isDeterministicFilter = componentFilter != nil
    }

    var body: some View {
        GeometryReader { proxy in
            let width = playgroundContentWidth(availableWidth: proxy.size.width, sizeClass: horizontalSizeClass)
            let columns = width >= 700 && !dynamicTypeSize.isAccessibilitySize ? 2 : 1
            DeferredCatalogContent {
                catalogPage(directoryColumns: columns)
            }
        }
        .onChange(of: focusedComponent) { name in
            if let name { onOpenComponent(name) }
        }
    }

    private func catalogPage(directoryColumns: Int) -> some View {
        PlaygroundScrollPage {
            LazyVStack(alignment: .leading, spacing: LumenSpacing.size2xl) {
                if !isDeterministicFilter {
                    LumenSegmentedControl(
                        locale.text("Playground section", "Sección de la aplicación"),
                        selection: $playgroundSection,
                        options: [
                            LumenSelectionOption(locale.text("App UI", "Interfaz"), value: .appUI),
                            LumenSelectionOption(locale.text("Wearables", "Relojes"), value: .wearables)
                        ]
                    )
                    .accessibilityIdentifier("playground-section")
                }

                if playgroundSection == .wearables && !isDeterministicFilter {
                    PlaygroundWearablesView(state: $wearablePreview, columns: directoryColumns)
                } else {
                    appUICatalog(directoryColumns: directoryColumns)
                }
            }
        }
        .id(focusedComponent ?? "component-directory")
    }

    @ViewBuilder
    private func appUICatalog(directoryColumns: Int) -> some View {
        if isDeterministicFilter {
            VStack(alignment: .leading, spacing: LumenSpacing.lg) {
                hero
                LumenSearchField(locale.text("Search components", "Buscar componentes"), text: $query,
                             clearLabel: locale.text("Clear search", "Borrar búsqueda"))
                catalogCountRow
            }
        } else if let focusedComponent {
            focusedHeader(focusedComponent)
        } else {
            catalogHeader
        }

        if isDeterministicFilter || focusedComponent != nil {
            componentExamples
        } else if browseMode == .gallery {
            PlaygroundComponentGallery(
                cardStates: $galleryStates,
                names: componentNames.filter(isVisible),
                open: { focusedComponent = $0 },
                showList: { browseMode = .list }
            )
        } else {
            componentDirectory(columns: directoryColumns)
        }

        if visibleCount == 0 {
            LumenEmptyState(
                LocalizedStringKey(locale.text("No matching component", "No se encontraron componentes")),
                icon: .searchX,
                description: LocalizedStringKey(locale.text("Try another component name or reset the catalog.",
                                                           "Prueba otro nombre o restablece el catálogo."))
            ) {
                LumenButton(.verbatim(locale.text("Reset filters", "Restablecer filtros")), intent: .secondary) {
                    resetFilters()
                }
            }
            .frame(maxWidth: .infinity)
        }
    }

    @ViewBuilder
    private var componentExamples: some View {
        // Gate each pair so an empty pair adds no section spacing.
        if matches(any: CatalogSection.foundations + CatalogSection.visual) {
            AdaptiveColumns {
                DeferredCatalogContent { foundationsSection }
            } secondary: {
                DeferredCatalogContent { visualSection }
            }
        }
        PlaygroundMediaWorkspaceView(matches: { matches($0) })
        PlaygroundAdvancedInputsView(matches: { matches($0) })
        PlaygroundParityExamplesView(matches: { matches($0) })
        if matches(any: CatalogSection.actions + CatalogSection.forms) {
            AdaptiveColumns {
                DeferredCatalogContent { actionsSection }
            } secondary: {
                DeferredCatalogContent { formsSection }
            }
        }
        if matches(any: CatalogSection.feedback + CatalogSection.contentStates) {
            AdaptiveColumns {
                DeferredCatalogContent { feedbackSection }
            } secondary: {
                DeferredCatalogContent { contentStatesSection }
            }
        }
        if matches(any: CatalogSection.data + CatalogSection.charts) {
            AdaptiveColumns {
                DeferredCatalogContent { dataSection }
            } secondary: {
                DeferredCatalogContent { chartSection }
            }
        }
        if matches(any: CatalogSection.navigation + CatalogSection.presentation) {
            AdaptiveColumns {
                DeferredCatalogContent { navigationSection }
            } secondary: {
                DeferredCatalogContent { presentationSection }
            }
        }
        emptyStateSection

        if isDeterministicFilter, query.isEmpty, selectedCategory == .all {
            aboutSection
        }

        #if os(macOS)
        macUtilitiesSection
        #endif
    }

    private func focusedHeader(_ name: String) -> some View {
        VStack(alignment: .leading, spacing: LumenSpacing.md) {
            LumenButton(.verbatim(locale.text("Back to components", "Volver a los componentes")), intent: .quiet, size: .sm) {
                focusedComponent = nil
            }
            // Hardware keyboards on iPad and Mac return to the directory with Command-[.
            .keyboardShortcut("[", modifiers: .command)
            .help("Back to components (⌘[)")
            HStack(alignment: .top, spacing: LumenSpacing.md) {
                VStack(alignment: .leading, spacing: LumenSpacing.sm) {
                    LumenText(.verbatim(name), variant: .title)
                        .accessibilityAddTraits(.isHeader)
                    LumenText("Try the example, then choose another component.", tone: .soft)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                themeButton
            }
        }
    }

    private func componentDirectory(columns: Int) -> some View {
        ForEach(PlaygroundCatalog.liveCategories) { category in
            let names = componentNames.filter { category.contains($0) && isVisible($0) }
            if !names.isEmpty {
                VStack(alignment: .leading, spacing: LumenSpacing.md) {
                    LumenSectionHeader(LocalizedStringKey(category.localizedTitle(locale)))
                    LumenCard(padding: .none, radius: .lg) {
                        LazyVGrid(
                            columns: Array(repeating: GridItem(.flexible(minimum: 0), spacing: 0), count: columns),
                            alignment: .leading,
                            spacing: 0
                        ) {
                            ForEach(Array(names.enumerated()), id: \.element) { index, name in
                                LumenListRow(action: { focusedComponent = name }) {
                                    EmptyView()
                                } content: {
                                    LumenText(.verbatim(name), variant: .label)
                                } trailing: {
                                    LumenIcon(name: .chevronRight, size: .sm, color: theme.colors.inkMuted)
                                }
                                .accessibilityLabel(Text(verbatim: name))
                                .accessibilityHint("Opens an interactive example")
                                .accessibilityIdentifier("component-entry-" + PlaygroundComponentSearch.normalized(name))
                                .overlay(alignment: .bottom) {
                                    if index + columns < names.count {
                                        LumenDivider().padding(.leading, LumenSpacing.lg)
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    private var catalogHeader: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.sm) {
            ViewThatFits(in: .horizontal) {
                HStack(spacing: LumenSpacing.sm) {
                    libraryTitle.fixedSize()
                    Spacer()
                    browseModeControl.fixedSize()
                    themeButton
                }
                VStack(alignment: .leading) {
                    HStack { libraryTitle; Spacer(); themeButton }
                    browseModeControl
                }
            }
            LumenSearchField(locale.text("Search components", "Buscar componentes"), text: $query,
                             clearLabel: locale.text("Clear search", "Borrar búsqueda"))
            categoryChips
            catalogCountRow
        }
    }

    private var libraryTitle: some View {
        PlaygroundDisplayTitle(LocalizedStringKey(locale.text("Library", "Biblioteca")))
    }

    /// The gallery sits beside the list as a visible, labelled choice rather than a hidden setting.
    private var browseModeControl: some View {
        LumenSegmentedControl(
            locale.text("Browse as", "Ver como"),
            selection: $browseMode,
            options: PlaygroundCatalogBrowseMode.allCases.map { mode in
                LumenSelectionOption(mode.title(locale), value: mode)
            },
            showsLabel: false
        )
        .accessibilityIdentifier("catalog-browse-mode")
        #if os(macOS)
        .help("Switch between the list and the live gallery (⇧⌘G)")
        #endif
    }

    private var categoryChips: some View {
        let inset = playgroundPageInset(horizontalSizeClass)
        return ScrollView(.horizontal, showsIndicators: false) {
            HStack(spacing: LumenSpacing.sm) {
                ForEach([PlaygroundComponentCategory.all] + PlaygroundCatalog.liveCategories) { category in
                    LumenChip(
                        LocalizedStringKey(category.localizedTitle(locale)),
                        selected: selectedCategory == category,
                        onPress: { selectedCategory = category }
                    )
                }
            }
            .padding(.horizontal, inset)
            .padding(.vertical, 1)
        }
        .padding(.horizontal, -inset)
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(verbatim: locale.text("Category", "Categoría")))
    }

    private func resetFilters() {
        query = ""
        selectedCategory = .all
    }

    private var catalogCountRow: some View {
        HStack(alignment: .center, spacing: LumenSpacing.md) {
            let unit = visibleCount == 1 ? locale.text("component", "componente") : locale.text("components", "componentes")
            LumenText(.verbatim("\(visibleCount) \(unit)"), variant: .label)
            Spacer(minLength: LumenSpacing.sm)
            if !isDeterministicFilter, !query.isEmpty || selectedCategory != .all {
                LumenButton(.verbatim(locale.text("Reset filters", "Restablecer filtros")), intent: .quiet, size: .sm) { resetFilters() }
            } else {
                LumenText(
                    selectedCategory == .all ? "iOS · iPadOS · macOS" : LocalizedStringKey(selectedCategory.localizedTitle(locale)),
                    variant: .caption,
                    tone: .muted
                )
            }
        }
    }

    private var themeButton: some View {
        LumenIconButton(
            name: theme.scheme == .dark ? .sun : .moon,
            label: .verbatim(theme.scheme == .dark ? locale.text("Use light theme", "Usar tema claro")
                                                      : locale.text("Use dark theme", "Usar tema oscuro"))
        ) {
            themePreference = theme.scheme == .dark ? .light : .dark
        }
    }

    @ViewBuilder
    private var visualSection: some View {
        if matches(any: CatalogSection.visual) {
            PlaygroundSection(
                "Visual composition",
                description: "Decorative primitives use semantic color and keep meaningful artwork labeled."
            ) {
                // The surface clips with the active theme's radius, which a fixed corner radius ignores.
                LumenSurface(tone: .surface, padding: .none, radius: .md) {
                    LumenBackdrop(intensity: .subtle, tone: .accent, variant: .grid) {
                        FlowLayout(spacing: LumenSpacing.lg) {
                            if showsFocusedDemo("Graphic", "Backdrop") {
                                LumenGraphic(label: "Shared component orbit", size: .sm, tone: .brand, variant: .orbit) {
                                    LumenIcon(name: .sparkles, size: .lg)
                                }
                            }
                            if showsFocusedDemo("Illustration", "Backdrop") {
                                LumenIllustration(
                                    variant: .success,
                                    tone: .auto,
                                    size: .sm,
                                    label: "Successful native build"
                                )
                            }
                            if showsFocusedDemo("Image", "Backdrop") {
                                LumenImage(
                                    aspectRatio: 1,
                                    fit: .contain,
                                    radius: .md,
                                    label: "Photo placeholder"
                                ) {
                                    LumenSurface(tone: .muted, padding: .none, radius: .none) {
                                        LumenIcon(name: .image, size: .lg, color: theme.colors.inkMuted)
                                            .frame(maxWidth: .infinity, maxHeight: .infinity)
                                    }
                                }
                                .frame(width: 96)
                            }
                        }
                        .frame(maxWidth: .infinity)
                        .padding(LumenSpacing.md)
                    }
                    .frame(minHeight: 190)
                }
            }
        }
    }

    private var hero: some View {
        HStack(alignment: .center, spacing: LumenSpacing.md) {
            PlaygroundAppMark(size: 32)
            VStack(alignment: .leading, spacing: 2) {
                LumenText("Lumen Playground", variant: .label)
                    .accessibilityAddTraits(.isHeader)
                LumenText(.verbatim("SwiftUI · \(PlaygroundLinks.lumenRelease)"), variant: .caption, tone: .muted)
            }
            .frame(maxWidth: .infinity, alignment: .leading)

            themeButton
        }
    }

    private var aboutSection: some View {
        PlaygroundSection(
            "About Lumen Playground",
            description: "A living, offline catalog for evaluating Lumen's native SwiftUI components."
        ) {
            FlowLayout {
                LumenBadge("Version \(appVersion)", tone: .neutral)
                LumenBadge("No data collection", tone: .success)
            }
            LumenText(
                "Search the complete catalog, exercise interactive states, and compare every theme in light and dark without creating an account.",
                tone: .soft
            )
            .fixedSize(horizontal: false, vertical: true)
            FlowLayout {
                LumenLink("Documentation", destination: PlaygroundLinks.documentation, showsExternalIndicator: true)
                LumenLink("Feedback & support", destination: PlaygroundLinks.support, showsExternalIndicator: true)
                LumenLink("Privacy", destination: PlaygroundLinks.privacy, showsExternalIndicator: true)
            }
        }
    }

    private var appVersion: String {
        Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String
            ?? "Development"
    }

    @ViewBuilder
    private var foundationsSection: some View {
        if matches(any: CatalogSection.foundations) {
            PlaygroundSection(
                "Foundations",
                description: "Theme, typography, surfaces, and shared Lumen icons use semantic roles."
            ) {
                VStack(alignment: .leading, spacing: LumenSpacing.sm) {
                    HStack(spacing: LumenSpacing.md) {
                        LumenIcon(name: .star, label: "Lumen")
                        LumenIcon(name: .brandGithub, label: "GitHub")
                        LumenText("Shared native foundations", variant: .label)
                        Spacer()
                        LumenIconButton(name: .search, label: "Search") {}
                    }
                    LumenText("Colors, spacing, radii, typography, and motion stay native.", tone: .soft)
                    if matches("Icon button") {
                        FlowLayout {
                            iconButtonSample("Primary", intent: .primary)
                            iconButtonSample("Secondary", intent: .secondary)
                            iconButtonSample("Outline", intent: .outline)
                            iconButtonSample("Quiet", intent: .quiet)
                            iconButtonSample("Loading", intent: .primary, loading: true)
                            iconButtonSample("Disabled", intent: .primary, disabled: true)
                        }
                        SearchButtonExample()
                    }
                }
            }
        }
    }

    private func iconButtonSample(_ title: LocalizedStringKey, intent: LumenButtonIntent,
                                  loading: Bool = false, disabled: Bool = false) -> some View {
        VStack(spacing: LumenSpacing.sm) {
            LumenIconButton(name: .search, label: title, intent: intent, loading: loading, disabled: disabled) {}
            LumenText(title, variant: .caption, tone: .soft)
        }
    }

    @ViewBuilder
    private var actionsSection: some View {
        if matches(any: CatalogSection.actions) {
            PlaygroundSection("Buttons", description: "Try every intent, loading, and disabled state.") {
                if showsFocusedDemo("Button", "Button group") {
                    LumenButtonGroup {
                        LumenButton("Primary") {}
                        LumenButton("Secondary", intent: .secondary) {}
                        LumenButton("Outline", intent: .outline) {}
                        LumenButton("Quiet", intent: .quiet) {}
                        LumenButton("Danger", intent: .danger) {}
                        LumenButton("Quiet danger", intent: .quiet, tone: .danger) {}
                        LumenButton("Success", intent: .success) {}
                    }
                }
                FlowLayout {
                    if showsFocusedDemo("Button") {
                        LumenButton("Small", size: .sm) {}
                        LumenButton("Medium", size: .md) {}
                        LumenButton("Large", size: .lg) {}
                        LumenButton(intent: .outline, action: {}) {
                            HStack(spacing: LumenSpacing.sm) {
                                LumenIcon(name: .plus, size: .sm)
                                Text("Add project")
                            }
                        }
                        LumenButton("Saving changes", loading: true) {}
                        LumenButton("Disabled", disabled: true) {}
                    }
                    if showsFocusedDemo("Chip") {
                        LumenChip(
                            "Design",
                            selected: designSelected,
                            onPress: { designSelected.toggle() }
                        )
                    }
                    if showsFocusedDemo("Link") {
                        LumenLink(
                            "Native guidance",
                            destination: URL(string: "https://lumen.santi020k.com/docs/apple")
                                ?? URL(fileURLWithPath: "/docs/apple"),
                            showsExternalIndicator: true
                        )
                    }
                }
            }
        }
    }

    @ViewBuilder
    private var navigationSection: some View {
        if matches(any: CatalogSection.navigation) {
            PlaygroundSection(
                "Navigation",
                description: "Destination state and re-selection remain application-owned."
            ) {
                VStack(spacing: LumenSpacing.lg) {
                    LumenText("Selected: \(selectedDestination.capitalized)", variant: .label)
                    LumenNavigationBar(
                        selection: $selectedDestination,
                        items: [
                            LumenNavigationItem(
                                "Home",
                                value: "home",
                                icon: .house
                            ),
                            LumenNavigationItem(
                                "Activity",
                                value: "activity",
                                icon: .bell,
                                badge: .count(12)
                            ),
                            LumenNavigationItem(
                                "Profile",
                                value: "profile",
                                icon: .circleUser,
                                badge: .dot()
                            )
                        ]
                    )
                    #if os(iOS)
                    if matches("Tab bar minimization") {
                        TabView {
                            ScrollView {
                                LazyVStack(alignment: .leading, spacing: LumenSpacing.md) {
                                    ForEach(1...8, id: \.self) { index in
                                        LumenSurface(tone: .muted, padding: .md, radius: .sm) {
                                            LumenText("Release note \(index)", variant: .label)
                                                .frame(maxWidth: .infinity, alignment: .leading)
                                        }
                                    }
                                }
                                .padding(LumenSpacing.md)
                            }
                            .tabItem { Label { Text("Feed") } icon: { Image(lumenIcon: .newspaper) } }

                            LumenText("Profile", variant: .title)
                                .tabItem { Label { Text("Profile") } icon: { Image(lumenIcon: .circleUser) } }
                        }
                        .frame(height: 320)
                        .lumenTabBarMinimizeBehavior(.onScrollDown)
                    }
                    #endif
                    #if os(iOS)
                    LumenTabAccessory {
                        HStack {
                            LumenText("Upload in progress", variant: .label)
                            Spacer()
                            LumenProgress(value: 64, label: "Upload progress")
                                .frame(width: 120)
                        }
                    } compact: {
                        LumenBadge("64%", tone: .accent)
                    }
                    #endif
                }
            }
        }
    }

    @ViewBuilder
    private var presentationSection: some View {
        if matches(any: CatalogSection.presentation) {
            PlaygroundSection(
                "Presentation",
                description: "System-owned overlays retain native dismissal, keyboard, and assistive behavior."
            ) {
                FlowLayout {
                    if showsFocusedDemo("Alert dialog") {
                        LumenButton("Confirm publication", intent: .danger) {
                            showAlertDialog = true
                        }
                        .lumenAlertDialog(
                            isPresented: $showAlertDialog,
                            title: "Publish components?",
                            description: "This demonstrates a destructive confirmation.",
                            confirmLabel: "Publish",
                            confirmRole: .destructive,
                            onConfirm: {}
                        )
                    }
                    if showsFocusedDemo("Sheet") {
                        LumenButton("Open release sheet", intent: .secondary) {
                            showSheet = true
                        }
                        .lumenSheet(
                            isPresented: $showSheet,
                            title: "Release details",
                            description: "Application-owned content inside a native sheet.",
                            closeLabel: "Close release details"
                        ) {
                            LumenText("All Apple component contracts are represented.", tone: .soft)
                                #if os(iOS)
                                .presentationDetents([.medium, .large])
                                #endif
                        }
                    }
                    if showsFocusedDemo("Menu") {
                        LumenMenu(
                            items: [
                                LumenMenuItem("Duplicate", icon: .copy, action: {}),
                                LumenMenuItem("Archive", icon: .archive, disabled: true, action: {}),
                                LumenMenuItem("Delete", icon: .trash, role: .destructive, action: {})
                            ]
                        ) {
                            HStack(spacing: LumenSpacing.sm) {
                                LumenIcon(name: .ellipsis, size: .sm)
                                Text("More actions")
                            }
                        }
                        .buttonStyle(LumenButtonStyle(intent: .outline))
                    }
                    if showsFocusedDemo("Share button") {
                        LumenShareButton("Share catalog", item: "Lumen SwiftUI component catalog")
                    }
                }
            }
        }
    }

    @ViewBuilder
    private var formsSection: some View {
        if matches(any: CatalogSection.forms) {
            PlaygroundSection("Forms", description: "Edit controls to exercise native focus and input behavior.") {
                VStack(alignment: .leading, spacing: LumenSpacing.lg) {
                    if matches("Text field") {
                        formHeading("Text field")
                        LumenFieldGroup("Email address") {
                            LumenTextField("you@example.com", text: $email)
                        }
                        LumenFieldGroup("Empty email") {
                            LumenTextField("you@example.com", text: $emptyEmail)
                        }
                        LumenFieldGroup("Invalid email") {
                            LumenTextField("you@example.com", text: $invalidEmail,
                                           errorMessage: "Enter a complete email address.")
                        }
                        LumenFieldGroup("Disabled email") {
                            LumenTextField("you@example.com", text: .constant("hello@lumen.dev"))
                                .disabled(true)
                        }
                        LumenFieldGroup("Read-only email") {
                            LumenTextField("you@example.com", text: .constant("hello@lumen.dev"), readOnly: true)
                                .accessibilityIdentifier("read-only-email")
                        }
                        LumenFieldGroup("Display name · character limit") {
                            LumenTextField(
                                .verbatim("Display name"),
                                text: $limitedName,
                                characterLimit: 4,
                                characterCountLabel: { .verbatim("\($0.count) of \($0.max ?? 0) characters") }
                            )
                            .accessibilityIdentifier("character-limited-name")
                        }
                    }
                    if matches("Textarea") {
                        formHeading("Textarea")
                        LumenTextarea(
                            "Release notes",
                            text: $notes,
                            description: "Summarize the native release."
                        )
                        LumenTextarea("Required notes", text: $invalidNotes,
                                      errorMessage: "Add a short release summary.")
                        LumenTextarea("Archived notes", text: .constant("Published release notes."))
                            .disabled(true)
                        LumenTextarea(
                            .verbatim("Short caption"),
                            text: $limitedCaption,
                            description: .verbatim("Emoji and combined accents each count once. Extra text stays editable."),
                            characterLimit: 4
                        )
                        .accessibilityIdentifier("character-limited-caption")
                        LumenTextarea(
                            .verbatim("Read-only notes"),
                            text: .constant("Published release notes."),
                            errorMessage: .verbatim("Published notes cannot be changed."),
                            readOnly: true,
                            characterLimit: 12
                        )
                        .accessibilityIdentifier("read-only-notes")
                    }
                    if matches("Field group") {
                        formHeading("Field group")
                        LumenFieldGroup(
                            "Publication checks",
                            description: "Contained controls retain independent focus and labels.",
                            required: true
                        ) {
                            LumenCheckbox(
                                "Confirm accessibility review",
                                isChecked: $accessibilityReviewed
                            )
                        }
                    }
                    if matches("Phone input") {
                        formHeading("Phone input")
                        LumenPhoneInput(
                            "Contact phone number",
                            value: $phoneNumber,
                            locale: Locale(identifier: "en_US"),
                            description: phoneNumber.e164 ?? "Add the full contact number."
                        )
                        LumenPhoneInput("Invalid phone number", value: $phoneNumber,
                                        errorMessage: "Enter a complete phone number.")
                        LumenPhoneInput("Disabled phone number", value: .constant(phoneNumber), enabled: false)
                        LumenPhoneInput("Read-only phone number", value: .constant(phoneNumber), readOnly: true)
                    }
                    if matches("Settings row") {
                        formHeading("Settings row")
                        LumenSettingsGroup {
                            LumenSettingsRow(
                                "Demo notification preference",
                                description: "Example state only. The playground does not register for notifications.",
                                icon: .bell
                            ) {
                                LumenToggle(isOn: $notificationsEnabled) {
                                    Text("Demo notification preference")
                                }
                                .labelsHidden()
                            }
                            LumenSettingsRow("Accessibility review", description: "Review progress for this session.",
                                             icon: .accessibility) {
                                LumenToggle("Accessibility review", isOn: $accessibilityReviewed).labelsHidden()
                            }
                            // An action row: the whole row is one button with a trailing chevron.
                            LumenSettingsRow("Control density", description: "Switches between compact and comfortable.",
                                             icon: .slidersHorizontal, action: {
                                                 selectedDensity = selectedDensity == "Compact" ? "Comfortable" : "Compact"
                                             }) {
                                LumenText(LocalizedStringKey(selectedDensity), variant: .caption, tone: .soft)
                            }
                        }
                    }
                    if matches("Toggle") {
                        formHeading("Toggle")
                        LumenToggle("Demo notification preference", isOn: $notificationsEnabled)
                    }
                    if matches("Checkbox") {
                        formHeading("Checkbox")
                        LumenCheckbox(
                            "Confirm accessibility review",
                            isChecked: $accessibilityReviewed,
                            description: "Required before publishing this native component set."
                        )
                        LumenCheckbox("Checked", isChecked: $checkboxChecked)
                        LumenCheckbox("Indeterminate", isChecked: $checkboxMixedChecked,
                                      isIndeterminate: !checkboxMixedChecked)
                        LumenCheckbox("Disabled", isChecked: .constant(false)).disabled(true)
                    }
                    if matches("Radio group") {
                        formHeading("Radio group")
                        LumenRadioGroup(
                            "Performance profile",
                            selection: $selectedProfile,
                            options: [
                                LumenSelectionOption("Quiet", value: "quiet", description: "Reduce background activity."),
                                LumenSelectionOption(
                                    "Balanced",
                                    value: "balanced",
                                    description: "Recommended for most projects."
                                ),
                                LumenSelectionOption(
                                    "Performance",
                                    value: "performance",
                                    description: "Prioritize responsiveness."
                                )
                            ]
                        )
                    }
                    if matches("Segmented control") {
                        formHeading("Segmented control")
                        LumenSegmentedControl(
                            "Control density",
                            selection: $selectedLayout,
                            options: [
                                LumenSelectionOption("Compact", value: "compact"),
                                LumenSelectionOption("Comfortable", value: "comfortable"),
                                LumenSelectionOption("Spacious", value: "spacious", isDisabled: true)
                            ]
                        )
                    }
                    if matches("Tabs") {
                        formHeading("Tabs")
                        LumenTabs(
                            "Workspace views",
                            selection: $selectedTab,
                            options: [
                                LumenSelectionOption("Overview", value: "overview"),
                                LumenSelectionOption("Activity", value: "activity"),
                                LumenSelectionOption("Archive", value: "archive", isDisabled: true)
                            ]
                        ) { selected in
                            LumenSurface(tone: .muted, padding: .md) {
                                LumenText(
                                    selected == "overview"
                                        ? "Workspace health is ready."
                                        : "Three components updated today.",
                                    variant: .label
                                )
                            }
                        }
                    }
                    if matches("Picker") {
                        formHeading("Picker")
                        LumenPicker("Density", selection: $selectedDensity, style: .segmented) {
                            Text("Compact").tag("Compact")
                            Text("Comfortable").tag("Comfortable")
                        }
                    }
                    if matches("Slider") {
                        formHeading("Slider")
                        LumenSlider(
                            "Documentation coverage",
                            value: $progress,
                            in: 0...100,
                            step: 1,
                            valueLabel: "\(Int(progress))%",
                            tone: progress == 100 ? .success : .brand
                        )
                    }
                    if matches("Range slider") {
                        formHeading("Range slider")
                        LumenRangeSlider("Capacity", value: $capacityRange, in: 0...100, step: 10,
                            formatValue: { "\(Int($0))%" })
                        LumenRangeSlider("Capacidad", value: .constant(20...80), in: 0...100,
                            readOnly: true, startLabel: "Mínimo", endLabel: "Máximo",
                            formatValue: { "\(Int($0)) %" })
                    }
                    if matches("Date field") {
                        formHeading("Date field")
                        LumenDateField(
                            .verbatim("Release date"),
                            selection: $releaseDate,
                            description: .verbatim("Choose when this component becomes available.")
                        )
                        .accessibilityIdentifier("runtime-release-date")
                        LumenDateField(
                            selection: $releaseDate,
                            accessibilityLabel: .verbatim("Publish on"),
                            description: .verbatim("The custom label uses the same release date.")
                        ) {
                            HStack(spacing: LumenSpacing.sm) {
                                LumenIcon(name: .calendar, size: .sm)
                                    .accessibilityHidden(true)
                                LumenText(.verbatim("Publish on"), variant: .label)
                            }
                        }
                        .accessibilityIdentifier("custom-label-release-date")
                    }
                    if matches("Date range field") {
                        formHeading("Date range field")
                        LumenDateRangeField(
                            "Release window",
                            start: $releaseDate,
                            end: $releaseEndDate,
                            description: "Choose the inclusive availability window."
                        )
                    }
                    if matches("Search field") {
                        formHeading("Search field")
                        LumenSearchField("Search workspaces", text: $componentSearch)
                    }
                }
            }
        }
    }

    @ViewBuilder
    private var contentStatesSection: some View {
        if matches(any: CatalogSection.contentStates) {
            PlaygroundSection(
                "Content states",
                description: "Loading placeholders and disclosures preserve native semantics."
            ) {
                VStack(alignment: .leading, spacing: LumenSpacing.lg) {
                    if showsFocusedDemo("Skeleton") {
                        HStack(spacing: LumenSpacing.md) {
                            LumenSkeleton(width: 44, height: 44, shape: .circle)
                            VStack(alignment: .leading, spacing: LumenSpacing.sm) {
                                LumenSkeleton(width: 180, height: 16, label: "Loading profile")
                                LumenSkeleton(width: 120, height: 12)
                            }
                        }
                    }
                    if showsFocusedDemo("Disclosure") {
                        LumenDisclosure(
                            "Implementation notes",
                            isExpanded: $disclosureExpanded,
                            description: "Expand to inspect native content behavior."
                        ) {
                            LumenText(
                                "Each adapter owns its native rendering and focus behavior.",
                                tone: .soft
                            )
                        }
                    }
                }
            }
        }
    }

    @ViewBuilder
    private var feedbackSection: some View {
        if matches(any: CatalogSection.feedback) {
            PlaygroundSection("Feedback", description: "Status and progress remain understandable without color alone.") {
                VStack(alignment: .leading, spacing: LumenSpacing.lg) {
                    if matches("Badge", "Spinner") {
                        feedbackHeading("Badge", title: "Badges and spinners")
                        FlowLayout {
                            if matches("Badge") {
                                LumenBadge("Soft", tone: .success, variant: .soft)
                                LumenBadge("Solid", tone: .warning, variant: .solid)
                                LumenBadge("Outline", tone: .danger, variant: .outline)
                            }
                            if matches("Spinner") {
                                LumenSpinner("Loading component data")
                            }
                        }
                    }
                    if matches("Divider") {
                        feedbackHeading("Divider")
                        LumenText("Workspace settings", variant: .label)
                        LumenDivider()
                        LumenText("Notification preferences", tone: .soft)
                    }
                    if matches("Alert") {
                        feedbackHeading("Alert")
                        LumenAlert(variant: .success) {
                            VStack(alignment: .leading, spacing: LumenSpacing.xs) {
                                LumenText("Playground is ready", variant: .label)
                                LumenText("This screen uses the real LumenUI package.", tone: .soft)
                            }
                        }
                    }
                    if matches("Progress") {
                        feedbackHeading("Progress")
                        LumenProgress(value: progress, label: "Documentation coverage", segments: 8)
                    }
                    if matches("Banner") {
                        feedbackHeading("Banner")
                        if showBanner {
                            LumenBanner(
                                "Native SwiftUI implementation",
                                description: "Dismiss this banner to exercise local state.",
                                icon: .brandSwift,
                                variant: .default,
                                onDismiss: { showBanner = false }
                            )
                        } else {
                            LumenButton("Restore banner", intent: .secondary) { showBanner = true }
                        }
                    }
                    if matches("Toast"), showToast {
                        feedbackHeading("Toast")
                        LumenToast(
                            "Changes saved",
                            description: "All shared native catalogs were updated.",
                            variant: .success,
                            onDismiss: { showToast = false }
                        )
                        LumenToast("Review needed", description: "Check the release notes.", variant: .warning)
                        LumenToast("Could not save", description: "Try again in a moment.", variant: .destructive)
                    }
                }
            }
        }
    }

    @ViewBuilder
    private var chartSection: some View {
        if matches(any: CatalogSection.charts) {
            PlaygroundSection(
                "Data visualization",
                description: "Tokenized plots include a factual accessibility summary and readable fallback data."
            ) {
                if isVisible("Sparkline") {
                    LumenSparkline(label: "Weekly adoption trend", values: [12, 18, 16, 27, 35], area: true)
                }
                if isVisible("Line chart") {
                    LumenLineChart(
                        label: "Weekly adoption chart",
                        series: [
                            LumenChartSeries(
                                id: "adoption",
                                label: "Projects",
                                data: [
                                    LumenChartDatum(id: "mon", x: .category("Mon"), y: 18),
                                    LumenChartDatum(id: "tue", x: .category("Tue"), y: 26),
                                    LumenChartDatum(id: "wed", x: .category("Wed"), y: nil),
                                    LumenChartDatum(id: "thu", x: .category("Thu"), y: 41),
                                    LumenChartDatum(id: "fri", x: .category("Fri"), y: 53)
                                ]
                            ),
                            LumenChartSeries(id: "teams", label: "Teams", data: [
                                .init(id: "team-mon", x: .category("Mon"), y: 10),
                                .init(id: "team-tue", x: .category("Tue"), y: 17),
                                .init(id: "team-wed", x: .category("Wed"), y: 24),
                                .init(id: "team-thu", x: .category("Thu"), y: 30),
                                .init(id: "team-fri", x: .category("Fri"), y: 38)
                            ])
                        ],
                        heading: "Weekly adoption",
                        area: true
                    )
                }
                if isVisible("Bar chart") {
                    LumenBarChart(
                        label: "Components by platform",
                        series: [
                            LumenChartSeries(
                                id: "components",
                                label: "Components",
                                data: [
                                    LumenChartDatum(id: "web", x: .category("Web"), y: 82),
                                    LumenChartDatum(id: "ios", x: .category("iOS"), y: 61),
                                    LumenChartDatum(id: "android", x: .category("Android"), y: 58)
                                ]
                            )
                        ],
                        heading: "Components by platform"
                    )
                }
                if isVisible("Pie chart") {
                    LumenPieChart(
                        label: "Issue status distribution",
                        series: LumenChartSeries(
                            id: "issues",
                            label: "Issues",
                            data: [
                                LumenChartDatum(id: "complete", x: .category("Complete"), y: 68),
                                LumenChartDatum(id: "active", x: .category("Active"), y: 22),
                                LumenChartDatum(id: "blocked", x: .category("Blocked"), y: 10)
                            ]
                        ),
                        heading: "Issue status distribution"
                    )
                }
                if isVisible("Scatter chart") {
                    LumenScatterChart(
                        label: "Bundle size and render time",
                        series: [
                            LumenChartSeries(
                                id: "releases",
                                label: "Releases",
                                data: [
                                    LumenChartDatum(id: "one", x: .number(12), y: 28, size: 12),
                                    LumenChartDatum(id: "two", x: .number(20), y: 41, size: 20),
                                    LumenChartDatum(id: "three", x: .number(31), y: 54, size: 28)
                                ]
                            )
                        ],
                        heading: "Bundle size and render time", description: "Bundle size in kilobytes · render time in milliseconds"
                    )
                }

                if isVisible("Waterfall chart") {
                    LumenWaterfallChart(label: "Revenue movement", data: [
                        .init(id: "opening", label: "Opening", value: 120, kind: .total),
                        .init(id: "new", label: "New", value: 85),
                        .init(id: "growth", label: "Growth", value: 35),
                        .init(id: "costs", label: "Costs", value: -45),
                        .init(id: "other", label: "Other", value: -10),
                        .init(id: "closing", label: "Closing", value: 185, kind: .total)
                    ], heading: "Revenue movement", description: "Opening balance to closing · USD, thousands", valueLabel: "USD, thousands")
                }
                if isVisible("Lollipop chart") {
                    LumenLollipopChart(data: [.init(id: "design", label: "Design", value: 88, reference: 62), .init(id: "engineering", label: "Engineering", value: 91, reference: 76), .init(id: "support", label: "Support", value: 74, reference: 81), .init(id: "operations", label: "Operations", value: 83, reference: 54)], label: "Team performance", domain: 0...100, heading: "Team performance", valueLabel: "Current")
                }
                if isVisible("Dumbbell chart") {
                    LumenDumbbellChart(data: [.init(id: "design", label: "Design", value: 88, reference: 62), .init(id: "engineering", label: "Engineering", value: 91, reference: 76), .init(id: "support", label: "Support", value: 74, reference: 81), .init(id: "operations", label: "Operations", value: 83, reference: 54)], label: "Progress by team", domain: 0...100, heading: "Progress by team", valueLabel: "Current")
                }
                if isVisible("Bullet chart") {
                    LumenBulletChart(label: "Delivery performance", value: 86, target: 95, ranges: [
                        LumenBulletRange(end: 70, label: "Developing"),
                        LumenBulletRange(end: 90, label: "Consistent"),
                        LumenBulletRange(end: 100, label: "Excellent")
                    ], heading: "On-time delivery", description: "Actual performance against the service target", labels: LumenChartLabels(formatValue: { "\($0.formatted())%" }))
                }
                if isVisible("Calendar heatmap") {
                    let calendarData: [LumenCalendarHeatmapDatum] = (9...11).flatMap { month in
                        (1...LumenCalendarDay.daysInMonth(2026, month)).filter { $0 != 12 }.map { day in
                            let date = String(format: "2026-%02d-%02d", month, day)
                            let amount = day == 1 ? 0 : (day * 7 + month) % 18
                            return LumenCalendarHeatmapDatum(date: date, value: Double(amount))
                        }
                    }
                    LumenCalendarHeatmap(data: calendarData, label: "Daily activity", startDate: "2026-09-01", endDate: "2026-11-30", heading: "Daily activity", description: "Missing days stay distinct from zero")
                }
                if isVisible("Funnel chart") {
                    LumenFunnelChart(data: [
                        .init(id: "visits", label: "Visits", value: 1200),
                        .init(id: "trial", label: "Trial", value: 780),
                        .init(id: "activated", label: "Activated", value: 420),
                        .init(id: "subscribed", label: "Subscribed", value: 210)
                    ], label: "Signup stages", heading: "Signup stages", description: "Observed counts in application-defined order")
                }
                if isVisible("Box plot") {
                    LumenBoxPlot(data: [
                        .init(id: "weekday", label: "Weekday", min: 12, q1: 28, median: 42, q3: 61, max: 82, outliers: [103]),
                        .init(id: "weekend", label: "Weekend", min: 8, q1: 18, median: 29, q3: 46, max: 70, outliers: [91])
                    ], label: "Response-time distribution", heading: "Response times", description: "Application-computed quartiles and outliers · milliseconds")
                }
                if isVisible("Histogram") {
                    LumenHistogram(label: "Response times", data: [3, 8, 18, 34, 48, 57, 51, 37, 26, 15, 8, 3].enumerated().map { index, count in
                        LumenHistogramBin(start: Double(index * 25), end: Double((index + 1) * 25), count: Double(count))
                    }, heading: "Response time", description: "Distribution of requests · milliseconds")
                }
                if isVisible("Heatmap") {
                    LumenHeatmap(
                        label: "Change in activity by day and hour",
                        data: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].enumerated().flatMap { row, day in
                            (0..<12).map { column in
                                let value = row == 4 && column == 6 ? nil : row == 0 && column == 0 ? 0 :
                                    (sin(Double(column - 3) / 2) * 14 + cos(Double(row)) * 6).rounded()
                                return LumenHeatmapDatum(id: "\(row)-\(column)", column: "\(column + 8):00", row: day, value: value)
                            }
                        },
                        heading: "Weekly activity", description: "Change from typical activity · by day and hour",
                        colorScale: .diverging
                    )
                }
                if isVisible("Range chart") {
                    LumenRangeChart(
                        label: "Daily forecast range",
                        data: [
                            LumenRangeDatum(id: "mon", x: .category("Mon"), low: 16, high: 28),
                            LumenRangeDatum(id: "tue", x: .category("Tue"), low: 21, high: 35),
                            LumenRangeDatum(id: "wed", x: .category("Wed"), low: 27, high: 42)
                        ],
                        heading: "Daily forecast range"
                    )
                }
                if isVisible("Combo chart") {
                    LumenComboChart(
                        label: "Deployments and queued releases",
                        series: [
                            LumenChartSeries(
                                id: "deployments",
                                label: "Deployments",
                                data: [
                                    LumenChartDatum(id: "dep-apr", x: .category("Apr"), y: 24),
                                    LumenChartDatum(id: "dep-may", x: .category("May"), y: 31),
                                    LumenChartDatum(id: "dep-jun", x: .category("Jun"), y: 38)
                                ],
                                mark: .bar
                            ),
                            LumenChartSeries(
                                id: "queued",
                                label: "Queued",
                                data: [
                                    LumenChartDatum(id: "queue-apr", x: .category("Apr"), y: 18),
                                    LumenChartDatum(id: "queue-may", x: .category("May"), y: 26),
                                    LumenChartDatum(id: "queue-jun", x: .category("Jun"), y: 32)
                                ]
                            )
                        ],
                        heading: "Deployments and queued releases"
                    )
                }
                summaryChartExamples
            }
        }
    }

    /// Summary charts share one traffic and storage scenario so their readings agree.
    @ViewBuilder
    private var summaryChartExamples: some View {
        let traffic = [
            LumenSummaryDatum("Search", value: 48, id: "search"),
            LumenSummaryDatum("Direct", value: 32, id: "direct"),
            LumenSummaryDatum("Referral", value: 20, id: "referral")
        ]
        let percent = LumenChartLabels(formatValue: { "\($0.formatted())%" })
        if isVisible("Waffle chart") {
            LumenWaffleChart(label: "Traffic by source", data: traffic,
                             description: "Share of weekly visits · each cell is one percent",
                             labels: LumenChartLabels(formatValue: { "\($0.formatted()) visits" }))
        }
        if isVisible("Slope chart") {
            LumenSlopeChart(label: "Weekly traffic change", data: [
                LumenSlopeDatum("Search", before: 42, after: 48, id: "search"),
                LumenSlopeDatum("Direct", before: 35, after: 32, id: "direct"),
                LumenSlopeDatum("Referral", before: 23, after: 20, id: "referral")
            ], domain: 0...60, description: "Share of visits · last week to this week",
               beforeLabel: "Last week", afterLabel: "This week", labels: percent)
        }
        if isVisible("Data legend") {
            LumenDataLegend(label: "Traffic by source", items: traffic.map { datum in
                LumenDataLegendItem(datum.label, value: datum.value, id: datum.id)
            } + [LumenDataLegendItem("Unattributed", value: .missing, muted: true, id: "unattributed")],
            orientation: .horizontal, labels: percent)
        }
        if isVisible("Radar chart") {
            LumenRadarChart(label: "Release readiness", data: [
                LumenSummaryDatum("Accessibility", value: 88, id: "accessibility"),
                LumenSummaryDatum("Performance", value: 76, id: "performance"),
                LumenSummaryDatum("Documentation", value: 64, id: "documentation"),
                LumenSummaryDatum("Testing", value: 82, id: "testing"),
                LumenSummaryDatum("Localization", value: 70, id: "localization")
            ], max: 100, description: "Review scores out of 100")
        }
        if isVisible("Treemap") {
            LumenTreemap(label: "Storage by type", data: [
                LumenSummaryDatum("Photos", value: 28, id: "photos"),
                LumenSummaryDatum("Video", value: 18, id: "video"),
                LumenSummaryDatum("Documents", value: 12, id: "documents"),
                LumenSummaryDatum("Apps", value: 6, id: "apps")
            ], description: "Used storage · gigabytes",
               labels: LumenChartLabels(formatValue: { "\($0.formatted()) GB" }))
        }
        if isVisible("Color scale") {
            LumenColorScale(label: "Storage pressure", stops: [
                LumenColorScaleStop("Low", tone: .success),
                LumenColorScaleStop("Moderate", tone: .warning),
                LumenColorScaleStop("High", tone: .danger)
            ])
        }
        if matches("Gauge chart", "Progress ring") {
            HStack(alignment: .top, spacing: LumenSpacing.md) {
                if isVisible("Gauge chart") {
                    LumenGaugeChart(label: "Storage used", value: 64, tone: .warning)
                        .frame(maxWidth: .infinity)
                }
                if isVisible("Progress ring") {
                    LumenProgressRing(label: "Tasks complete", value: 18, max: 24, tone: .success,
                                      formatValue: { "\($0.formatted()) of 24" })
                        .frame(maxWidth: .infinity)
                }
            }
        }
        if isVisible("Metric comparison card") {
            VStack(alignment: .leading, spacing: LumenSpacing.md) {
                LumenMetricComparisonCard(label: "Weekly visits", value: 1284, previous: 1190,
                                          previousLabel: "Last week", better: .higher)
                LumenMetricComparisonCard(label: "Median load time", value: 1.8, previous: 2.1,
                                          previousLabel: "Last week", better: .lower,
                                          formatValue: { "\($0.formatted()) s" })
            }
        }
    }

    @ViewBuilder
    private var dataSection: some View {
        if matches(any: CatalogSection.data) {
            PlaygroundSection("Data display", description: "Cards, identity, metrics, and structured rows.") {
                VStack(alignment: .leading, spacing: LumenSpacing.lg) {
                    if matches("Section header") {
                        LumenSectionHeader(
                            "Workspace",
                            subtitle: "Native component coverage",
                            count: String(componentNames.count)
                        )
                    }
                    if matches("Status bar") {
                        LumenStatusBar("All changes saved", tone: .success, icon: .circleCheck)
                    }
                    if matches("Stat", "Gauge") {
                        HStack(spacing: LumenSpacing.md) {
                            if matches("Stat") {
                                LumenStat(
                                    "Components",
                                    value: String(componentNames.count),
                                    detail: "SwiftUI APIs",
                                    icon: .blocks,
                                    trend: .init("Up 12% this month", direction: .up, tone: .success)
                                )
                            }
                            if matches("Gauge") {
                                LumenGauge(
                                    "Coverage",
                                    value: progress,
                                    valueLabel: "\(Int(progress))%",
                                    icon: .badgeCheck,
                                    tone: .success
                                )
                                .frame(maxWidth: .infinity)
                                LumenGauge("Segmented readiness", value: 62.5, valueLabel: "62.5%", tone: .success, segments: 8)
                                    .frame(maxWidth: .infinity)
                            }
                        }
                    }
                    if matches("Card") {
                        LumenCard {
                            VStack(alignment: .leading, spacing: LumenSpacing.md) {
                                LumenText("Release workspace", variant: .label)
                                LumenText("Review the components and documentation before publishing.", tone: .soft)
                                LumenDivider()
                                LumenButton("Open workspace", intent: .outline) {}
                            }
                        }
                        FlowLayout {
                            LumenCard(variant: .accent) {
                                LumenText("Accent", variant: .label, tone: .default)
                            }
                            LumenCard(variant: .success) {
                                LumenText("Success", variant: .label, tone: .success)
                            }
                            LumenCard(variant: .warning) {
                                LumenText("Warning", variant: .label, tone: .warning)
                            }
                            LumenCard(variant: .destructive) {
                                LumenText("Destructive", variant: .label, tone: .danger)
                            }
                        }
                    }
                    if matches("Avatar", "List row") {
                        LumenCard(variant: .muted) {
                            LumenListRow {
                                LumenAvatar(fallback: "LU", size: .lg, label: "Lumen UI", rounded: true)
                            } content: {
                                VStack(alignment: .leading, spacing: LumenSpacing.xs) {
                                    LumenText("Lumen UI", variant: .label)
                                    LumenText("Native design system", variant: .caption, tone: .muted)
                                }
                            } trailing: {
                                LumenBadge("Active", tone: .success)
                            }
                        }
                    }
                    if matches("List row") {
                        // Pressable rows: the selected row takes the brand-soft fill and selected trait.
                        LumenCard(padding: .sm, radius: .lg) {
                            VStack(spacing: LumenSpacing.xs) {
                                ForEach(["Overview", "Activity"], id: \.self) { item in
                                    LumenListRow(isSelected: selectedListRow == item, action: { selectedListRow = item }) {
                                        LumenIcon(name: item == "Overview" ? .layoutDashboard : .activity, size: .sm,
                                                  color: theme.colors.inkSoft)
                                    } content: {
                                        LumenText(LocalizedStringKey(item), variant: .label)
                                    } trailing: {
                                        LumenIcon(name: .chevronRight, size: .sm, color: theme.colors.inkMuted)
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    @ViewBuilder
    private var emptyStateSection: some View {
        if matches("Empty state", "Error state") {
            PlaygroundSection("Content outcomes", description: "Purpose-built empty and failure states preserve native SwiftUI behavior.") {
                VStack(spacing: LumenSpacing.lg) {
                    if matches("Empty state") {
                        LumenEmptyState(
                            "Everything is documented",
                            icon: .circleCheck,
                            description: "Browse another category or try the native controls above.",
                            illustration: .empty
                        ) {
                            LumenButton("Explore components") {
                                focusedComponent = nil
                                resetFilters()
                            }
                        }
                    }
                    if matches("Error state") {
                        LumenErrorState(
                            "Could not load projects",
                            description: "Check your connection and try again.",
                            kind: .error,
                            reference: "REQ-4F82"
                        ) {
                            LumenButton("Try again", action: {})
                            LumenButton("Open help", intent: .secondary, action: {})
                        }
                    }
                }
                .frame(minHeight: 240)
            }
        }
    }

    #if os(macOS)
    @ViewBuilder
    private var macUtilitiesSection: some View {
        if matches("Shortcut recorder", "Symbol picker") {
            PlaygroundSection("macOS utilities", description: "Desktop-only keyboard and SF Symbol tools.") {
                VStack(alignment: .leading, spacing: LumenSpacing.lg) {
                    if matches("Shortcut recorder") {
                        LumenShortcutRecorder("Quick switch", shortcut: $shortcut) { candidate in
                            candidate.keyCode == 12 ? "Reserved by Quit." : nil
                        }
                    }
                    if matches("Symbol picker") {
                        LumenSymbolPicker("Workspace symbol", selectedName: $selectedSymbol)
                    }
                }
            }
        }
    }
    #endif

    private var visibleCount: Int {
        componentNames.filter { name in
            isVisible(name)
        }.count
    }

    private func matches(_ names: String...) -> Bool {
        matches(any: names)
    }

    /// Group headings in the Forms card, in the card's render order.
    private func formHeading(_ name: String) -> PlaygroundDemoGroupHeading {
        PlaygroundDemoGroupHeading(name, groups: CatalogSection.forms, isShown: isVisible)
    }

    /// Group headings in the Feedback card; badges and the spinner share one group.
    private func feedbackHeading(_ name: String, title: String? = nil) -> PlaygroundDemoGroupHeading {
        PlaygroundDemoGroupHeading(name, title: title, groups: CatalogSection.feedbackGroups) { group in
            switch group {
            case "Badge": matches("Badge", "Spinner")
            case "Toast": isVisible(group) && showToast
            default: isVisible(group)
            }
        }
    }

    private func matches(any names: [String]) -> Bool {
        names.contains(where: isVisible)
    }

    /// Legacy capture compositions stay intact; normal detail views start with the chosen control.
    private func showsFocusedDemo(_ names: String...) -> Bool {
        guard let focusedComponent else { return true }
        return names.contains { PlaygroundComponentSearch.matches($0, query: focusedComponent, exact: true) }
    }

    private func isVisible(_ name: String) -> Bool {
        if let focusedComponent {
            return PlaygroundComponentSearch.matches(name, query: focusedComponent, exact: true)
        }
        let matchesQuery = PlaygroundComponentSearch.matches(name, query: query, exact: isDeterministicFilter)
        return matchesQuery && selectedCategory.contains(name)
    }
}

/// Catalog entries demonstrated by each built-in section.
private enum CatalogSection {
    static let foundations = ["Theme", "Text", "Surface", "Icon", "Icon button"]
    static let visual = ["Graphic", "Backdrop", "Illustration", "Image"]
    static let actions = ["Button", "Button group", "Chip", "Link"]
    /// In the Forms card's render order, which its group headings follow.
    static let forms = [
        "Text field", "Textarea", "Field group", "Phone input", "Settings row", "Toggle", "Checkbox",
        "Radio group", "Segmented control", "Tabs", "Picker", "Slider", "Range slider", "Date field",
        "Date range field", "Search field"
    ]
    static let feedback = ["Badge", "Divider", "Spinner", "Alert", "Progress", "Banner", "Toast"]
    /// The Feedback card's groups in render order; "Badge" also introduces the spinner.
    static let feedbackGroups = ["Badge", "Divider", "Alert", "Progress", "Banner", "Toast"]
    static let contentStates = ["Skeleton", "Disclosure"]
    static let data = ["Card", "Avatar", "List row", "Stat", "Gauge", "Section header", "Status bar"]
    static let charts = [
        "Sparkline", "Line chart", "Bar chart", "Pie chart", "Scatter chart", "Waterfall chart", "Histogram",
        "Bullet chart", "Lollipop chart", "Dumbbell chart", "Calendar heatmap", "Funnel chart", "Box plot",
        "Heatmap", "Range chart", "Combo chart", "Waffle chart", "Slope chart", "Data legend", "Radar chart",
        "Treemap", "Color scale", "Gauge chart", "Progress ring", "Metric comparison card"
    ]
    static let navigation = ["Navigation bar", "Tab bar minimization", "Tab accessory"]
    static let presentation = ["Alert dialog", "Sheet", "Menu", "Share button"]
}

private struct SearchButtonExample: View {
    @State private var searching = false

    var body: some View {
        LumenButtonGroup {
            LumenIconButton(systemName: "magnifyingglass", label: "Search library", size: .sm,
                            loading: searching, loadingAccessibilityValue: .localizedKey("Searching")) {
                searching = true
            }
            LumenButton("Cancel search", intent: .quiet, role: .cancel, disabled: !searching) {
                searching = false
            }
        }
    }
}

/// An open section header above one contained preview surface. Settings rows use
/// `LumenSettingsSection`, which holds a Lumen settings group instead of a card.
struct PlaygroundSection<Content: View>: View {
    private let content: Content
    private let description: LocalizedStringKey
    private let title: LocalizedStringKey

    init(
        _ title: LocalizedStringKey,
        description: LocalizedStringKey,
        @ViewBuilder content: () -> Content
    ) {
        self.title = title
        self.description = description
        self.content = content()
    }

    var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.md) {
            LumenSectionHeader(title, subtitle: description)
            LumenCard(padding: .lg, radius: .lg) {
                VStack(alignment: .leading, spacing: LumenSpacing.lg) {
                    content
                }
            }
        }
        .frame(maxWidth: .infinity, alignment: .topLeading)
    }
}

/// Lays out actions, chips, and badges in rows that wrap to the available width.
struct FlowLayout<Content: View>: View {
    private let content: Content
    private let spacing: CGFloat

    init(spacing: CGFloat = LumenSpacing.sm, @ViewBuilder content: () -> Content) {
        self.content = content()
        self.spacing = spacing
    }

    var body: some View {
        PlaygroundWrapLayout(spacing: spacing) { content }
    }
}

/// Places children left to right, starts a new row when the next child does not fit, and
/// centers children vertically within each row. Children wider than a row may wrap their text.
struct PlaygroundWrapLayout: Layout {
    let spacing: CGFloat

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        arrange(subviews, maxWidth: proposal.width ?? .infinity).size
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        let arrangement = arrange(subviews, maxWidth: bounds.width)
        for (subview, frame) in zip(subviews, arrangement.frames) {
            subview.place(
                at: CGPoint(x: bounds.minX + frame.minX, y: bounds.minY + frame.minY),
                proposal: ProposedViewSize(frame.size)
            )
        }
    }

    private func arrange(_ subviews: Subviews, maxWidth: CGFloat) -> (frames: [CGRect], size: CGSize) {
        var rows: [[(index: Int, size: CGSize)]] = [[]]
        var rowWidth: CGFloat = 0
        for (index, subview) in subviews.enumerated() {
            var size = subview.sizeThatFits(.unspecified)
            if size.width > maxWidth {
                size = subview.sizeThatFits(ProposedViewSize(width: maxWidth, height: nil))
            }
            let needed = (rows[rows.count - 1].isEmpty ? 0 : spacing) + size.width
            if !rows[rows.count - 1].isEmpty, rowWidth + needed > maxWidth {
                rows.append([])
                rowWidth = 0
            }
            rowWidth += (rows[rows.count - 1].isEmpty ? 0 : spacing) + size.width
            rows[rows.count - 1].append((index, size))
        }

        var frames = Array(repeating: CGRect.zero, count: subviews.count)
        var y: CGFloat = 0
        var width: CGFloat = 0
        for row in rows where !row.isEmpty {
            let height = row.map(\.size.height).max() ?? 0
            var x: CGFloat = 0
            for item in row {
                frames[item.index] = CGRect(
                    origin: CGPoint(x: x, y: y + (height - item.size.height) / 2),
                    size: item.size
                )
                x += item.size.width + spacing
            }
            width = max(width, x - spacing)
            y += height + spacing
        }
        // Pixel rounding during placement must not wrap the last item into an unmeasured row.
        return (frames, CGSize(width: width.rounded(.up), height: max(0, y - spacing)))
    }
}
