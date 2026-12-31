// cspell:words Inicio Explorar Crear Biblioteca Ajustes sistema vistazo Flujos producto completos forma propio experimento Cada primitiva vivo Hazlo tuyo Navegar Mostrar galería lista
import Foundation
import LumenIcons
import LumenUI
import SwiftUI
#if os(macOS)
import AppKit
#elseif os(iOS)
import UIKit
#endif

let playgroundBottomScrollClearance: CGFloat = {
    #if os(iOS)
    LumenSpacing.size3xl
    #else
    0
    #endif
}()

let playgroundPageMaximumWidth: CGFloat = {
    #if os(macOS)
    1280
    #else
    1040
    #endif
}()

/// Raw values are the stable `--destination` launch ids and `destination-*` accessibility ids, so
/// `examples` and `components` keep their names while the visible titles read Explore and Library.
enum PlaygroundDestination: String, CaseIterable, Identifiable {
    case home
    case examples
    case create
    case components
    case settings

    var id: String { rawValue }

    /// The English title, used where no playground locale is available, such as the Mac menu bar.
    var title: String {
        title(.english)
    }

    func title(_ locale: PlaygroundRuntimeLocale) -> String {
        switch self {
        case .home: locale.text("Home", "Inicio")
        case .examples: locale.text("Explore", "Explorar")
        case .create: locale.text("Create", "Crear")
        case .components: locale.text("Library", "Biblioteca")
        case .settings: locale.text("Settings", "Ajustes")
        }
    }

    func sidebarDetail(_ locale: PlaygroundRuntimeLocale) -> String {
        switch self {
        case .home: locale.text("The system at a glance", "El sistema de un vistazo")
        case .examples: locale.text("Composed product flows", "Flujos de producto completos")
        case .create: locale.text("Shape your own experiment", "Da forma a tu propio experimento")
        case .components: locale.text("Every primitive, live", "Cada primitiva, en vivo")
        case .settings: locale.text("Make it your own", "Hazlo tuyo")
        }
    }

    /// The shared navigation icon, identical in the SwiftUI, Compose, and React Native playgrounds.
    var icon: LumenIconName {
        switch self {
        case .home: .house
        case .examples: .layers
        case .create: .wandSparkles
        case .components: .blocks
        case .settings: .settings
        }
    }
}

/// Light native confirmation when a studio hands its scene to Create.
@MainActor
enum PlaygroundCreateFeedback {
    static func play() {
        #if os(iOS)
        UIImpactFeedbackGenerator(style: .soft).impactOccurred()
        #elseif os(macOS)
        NSHapticFeedbackManager.defaultPerformer.perform(.alignment, performanceTime: .now)
        #endif
    }
}

/// Every appearance the SwiftUI adapter ships, in the shared playground order.
/// Raw values are the stable `--theme` launch-argument ids.
enum PlaygroundThemePreset: String, CaseIterable, Identifiable {
    case lumen
    case classic
    case glass
    case paper
    case luminous
    case voltage
    case signal
    case studio
    case aura
    case dots
    case santi020k

    var id: String { rawValue }

    var title: String {
        switch self {
        case .lumen: "Lumen"
        case .classic: "Classic"
        case .glass: "Glass"
        case .paper: "Paper"
        case .luminous: "Luminous"
        case .voltage: "Voltage"
        case .signal: "Signal"
        case .studio: "Studio"
        case .aura: "Aura"
        case .dots: "Dots"
        case .santi020k: "santi020k"
        }
    }

    /// One line from the SwiftUI adapter's appearance documentation.
    var summary: String {
        switch self {
        case .lumen: "\(PlaygroundLinks.lumenRelease) uses cool neutrals, ink actions, violet focus, and Inter."
        case .classic: "Lumen 5 look: warm paper, teal actions, Montserrat, full borders, and flat cards."
        case .glass: "Rounded translucent surfaces with accessible fallbacks."
        case .paper: "Ivory surfaces, burgundy actions, and serif titles."
        case .luminous: "Manrope, pill buttons, and soft brand-tinted shadows."
        case .voltage: "Inter, hairline ink rings, and compact button chrome."
        case .signal: "Bricolage Grotesque, 1.5 pt outlines, and offset shadows."
        case .studio: "Inter, dense pro-tool grays, ink actions, blue selection, and flat cards."
        case .aura: "Geist, violet-to-blue gradient actions, and glow elevation."
        case .dots: "Porcelain or near-black surfaces, orange actions and pill controls."
        case .santi020k: "Ink actions with violet links and charts."
        }
    }

    func theme(for scheme: LumenColorScheme) -> LumenTheme {
        switch self {
        case .lumen: LumenTheme(preset: .default, scheme: scheme)
        case .classic: LumenTheme(.classic, scheme: scheme)
        case .glass: LumenTheme(preset: .glass, scheme: scheme)
        case .paper: LumenTheme(.paper, scheme: scheme)
        case .luminous: LumenTheme(.luminous, scheme: scheme)
        case .voltage: LumenTheme(.voltage, scheme: scheme)
        case .signal: LumenTheme(.signal, scheme: scheme)
        case .studio: LumenTheme(.studio, scheme: scheme)
        case .aura: LumenTheme(.aura, scheme: scheme)
        case .dots: LumenTheme(.dots, scheme: scheme)
        case .santi020k: LumenTheme(.santi020k, scheme: scheme)
        }
    }
}

struct PlaygroundLaunchConfiguration: Equatable {
    let componentFilter: String?
    let destination: PlaygroundDestination
    let catalogSection: PlaygroundCatalogSection
    let themePreset: PlaygroundThemePreset
    let forcesDarkAppearance: Bool
    /// `--studio dots` opens a Home studio directly, for captures and UI tests.
    let studio: PlaygroundStudio?
    /// `--language es` selects Spanish copy; otherwise the first preferred language decides.
    let language: PlaygroundRuntimeLocale

    init(arguments: [String], preferredLanguages: [String] = Locale.preferredLanguages) {
        let studioArgument = arguments.firstIndex(of: "--studio").flatMap { arguments.dropFirst($0 + 1).first }
        studio = studioArgument.flatMap { PlaygroundStudio(rawValue: $0.lowercased()) }
        let languageArgument = arguments.firstIndex(of: "--language").flatMap { arguments.dropFirst($0 + 1).first }
        language = languageArgument.flatMap { PlaygroundRuntimeLocale(rawValue: $0.lowercased()) }
            ?? PlaygroundRuntimeLocale.preferred(preferredLanguages)
        forcesDarkAppearance = arguments.contains("--dark")
        let section = arguments.firstIndex(of: "--section").flatMap { arguments.dropFirst($0 + 1).first }
        catalogSection = section.flatMap { PlaygroundCatalogSection(rawValue: $0.lowercased()) } ?? .appUI
        let preset = arguments.firstIndex(of: "--theme").flatMap { arguments.dropFirst($0 + 1).first }
        themePreset = preset.flatMap { PlaygroundThemePreset(rawValue: $0.lowercased()) } ?? .lumen

        if let index = arguments.firstIndex(of: "--component"),
           arguments.indices.contains(index + 1) {
            componentFilter = arguments[index + 1]
        } else {
            componentFilter = nil
        }

        if let index = arguments.firstIndex(of: "--destination"),
           arguments.indices.contains(index + 1),
           let parsedDestination = PlaygroundDestination(rawValue: arguments[index + 1].lowercased()) {
            destination = parsedDestination
        } else {
            destination = .home
        }
    }
}

struct PlaygroundRootView: View {
    #if os(macOS)
    @State private var systemColorScheme = PlaygroundMacAppearance.scheme(for: NSApplication.shared.effectiveAppearance)
    #else
    @Environment(\.colorScheme) private var colorScheme
    #endif
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    /// The most recent Create experiment, as a `PlaygroundStudioSeed` string.
    @AppStorage(PlaygroundStudioSeed.storageKey) private var latest = PlaygroundStudioSeed.fallback
    /// A studio cross-link seed; nil means Create opened normally and starts from `latest`.
    @State private var createSeed: String?
    @State private var createRequest = UUID()
    @State private var destination: PlaygroundDestination
    @State private var visitedDestinations: Set<PlaygroundDestination>
    @State private var themePreference: LumenColorScheme
    @State private var themePreset = PlaygroundThemePreset.lumen
    @State private var catalogCategory = PlaygroundComponentCategory.all
    @State private var catalogSection: PlaygroundCatalogSection
    @State private var catalogRequest = UUID()
    @State private var catalogQuery = ""
    @State private var catalogComponent: String? = nil
    /// Survives fresh catalog requests so a reader who chose the gallery stays in it.
    @State private var catalogBrowseMode = PlaygroundCatalogBrowseMode.list
    @State private var examplePattern = PlaygroundExamplePattern.release
    @State private var sidebarVisibility = NavigationSplitViewVisibility.all
    @State private var showsAppearance = false
    @State private var studio: PlaygroundStudio? = nil
    @State private var locale: PlaygroundRuntimeLocale
    @State private var library = PlaygroundLibrary()

    private let launchConfiguration: PlaygroundLaunchConfiguration

    init(arguments: [String] = ProcessInfo.processInfo.arguments) {
        let configuration = PlaygroundLaunchConfiguration(arguments: arguments)
        launchConfiguration = configuration
        _destination = State(initialValue: configuration.destination)
        _catalogSection = State(initialValue: configuration.catalogSection)
        _visitedDestinations = State(initialValue: [configuration.destination])
        _themePreset = State(initialValue: configuration.themePreset)
        _themePreference = State(initialValue: configuration.forcesDarkAppearance ? .dark : .system)
        _locale = State(initialValue: configuration.language)
        var library = PlaygroundLibrary()
        if let studio = configuration.studio, configuration.destination == .home {
            _studio = State(initialValue: studio)
            library.visit(.studio(studio))
        }
        _library = State(initialValue: library)
    }

    var body: some View {
        Group {
            if let filter = launchConfiguration.componentFilter, filter.hasPrefix("button-tone-audit-") {
                ButtonToneAuditView(state: String(filter.dropFirst("button-tone-audit-".count)))
            } else if let componentFilter = launchConfiguration.componentFilter {
                ComponentsCatalogView(
                    themePreference: $themePreference,
                    componentFilter: componentFilter
                )
            } else {
                applicationShell
            }
        }
        .environment(\.playgroundLocale, locale)
        // On Mac, resolve System independently of the window preference. Clearing the
        // preference to nil can leave the window environment on its previous scheme.
        .lumenTheme(activeTheme, enforceColorScheme: enforcesWindowAppearance)
        #if os(macOS)
        .onReceive(NSApplication.shared.publisher(for: \.effectiveAppearance)) { appearance in
            systemColorScheme = PlaygroundMacAppearance.scheme(for: appearance)
        }
        #endif
    }

    @ViewBuilder
    private var applicationShell: some View {
        #if os(macOS)
        splitShell
            .focusedSceneValue(\.playgroundDestination, navigationSelection)
        #elseif os(iOS)
        // Keep one shell identity throughout iPad window resizing. NavigationSplitView
        // collapses natively instead of replacing the destination with a second tab tree.
        if UIDevice.current.userInterfaceIdiom == .pad {
            splitShell
        } else {
            phoneTabs
        }
        #else
        phoneTabs
        #endif
    }

    private var splitShell: some View {
        NavigationSplitView(columnVisibility: $sidebarVisibility) {
            sidebar
                .navigationSplitViewColumnWidth(min: 220, ideal: 240, max: 280)
        } detail: {
            retainedDestinations
                .navigationTitle(navigationTitle)
                #if os(iOS)
                .navigationBarTitleDisplayMode(.inline)
                #endif
                .toolbar {
                    #if os(macOS)
                    ToolbarItemGroup(placement: .navigation) {
                        // Only the Library offers a gallery; the control leaves the toolbar elsewhere.
                        if destination == .components {
                            LumenIconButton(
                                name: catalogBrowseMode.toggled.icon,
                                label: .verbatim(catalogBrowseMode == .list
                                    ? locale.text("Show gallery", "Mostrar galería")
                                    : locale.text("Show list", "Mostrar lista")),
                                intent: .quiet,
                                size: .sm
                            ) {
                                catalogBrowseMode = catalogBrowseMode.toggled
                            }
                            .keyboardShortcut("g", modifiers: [.command, .shift])
                            .help(catalogBrowseMode == .list ? "Show the live gallery (⇧⌘G)" : "Show the list (⇧⌘G)")
                            .accessibilityIdentifier("toolbar-browse-mode")
                        }
                    }
                    ToolbarItemGroup(placement: .automatic) {
                        themePicker.frame(width: 150)
                        appearancePicker.frame(width: 155)
                    }
                    #else
                    ToolbarItem(placement: .primaryAction) {
                        LumenIconButton(name: .palette, label: "Theme and appearance") {
                            showsAppearance = true
                        }
                        .popover(isPresented: $showsAppearance) {
                            VStack(alignment: .leading, spacing: LumenSpacing.lg) {
                                LumenText("Appearance", variant: .title)
                                themePicker
                                appearancePicker
                            }
                            .padding(LumenSpacing.lg)
                            .frame(width: 300)
                            .lumenTheme(activeTheme)
                        }
                    }
                    #endif
                }
        }
        .navigationSplitViewStyle(.balanced)
    }

    /// Match TabView's per-destination state lifetime without rendering a tab strip on large screens.
    /// Mount on first visit; hide inactive roots from input, focusable controls, and accessibility.
    private var retainedDestinations: some View {
        ZStack {
            ForEach(PlaygroundDestination.allCases) { item in
                if item == destination || visitedDestinations.contains(item) {
                    destinationView(item)
                        .opacity(item == destination ? 1 : 0)
                        .disabled(item != destination)
                        .allowsHitTesting(item == destination)
                        .accessibilityHidden(item != destination)
                        .zIndex(item == destination ? 1 : 0)
                }
            }
        }
        .onChange(of: destination) { selected in
            visitedDestinations.insert(selected)
            #if os(iOS)
            UIApplication.shared.sendAction(#selector(UIResponder.resignFirstResponder), to: nil, from: nil, for: nil)
            #elseif os(macOS)
            if NSApplication.shared.keyWindow?.firstResponder is NSTextView {
                NSApplication.shared.keyWindow?.makeFirstResponder(nil)
            }
            #endif
        }
    }

    private var navigationSelection: Binding<PlaygroundDestination> {
        Binding(get: { destination }, set: { selected in
            // Native sheets and alerts retain priority over Command-1…5. The state
            // remains with its visible destination until that presentation is dismissed.
            guard !showsAppearance else { return }
            #if os(macOS)
            guard !PlaygroundMacPresentation.blocksNavigation else { return }
            #elseif os(iOS)
            guard !PlaygroundUIKitPresentation.blocksNavigation else { return }
            #endif
            // Choosing Home again while a studio is open returns to Home itself.
            if selected == .home && destination == .home { studio = nil }
            select(selected)
        })
    }

    /// Tab selection keeps TabView's direct binding behavior and adds the normal Create entry.
    private var tabSelection: Binding<PlaygroundDestination> {
        Binding(get: { destination }, set: { select($0) })
    }

    /// Every normal route into a destination. Create entered this way starts from the latest
    /// experiment; it keeps its mounted state unless a studio cross-link replaced the seed.
    private func select(_ selected: PlaygroundDestination) {
        if selected == .create && destination != .create && createSeed != nil {
            createSeed = nil
            createRequest = UUID()
        }
        destination = selected
    }

    /// A studio hands its current scene to Create with native feedback and, unless Reduce Motion
    /// is on, a short cross-fade.
    private func openCreate(seed: String) {
        PlaygroundCreateFeedback.play()
        withAnimation(reduceMotion ? nil : .easeInOut(duration: LumenMotion.standardDuration)) {
            createSeed = seed
            createRequest = UUID()
            destination = .create
        }
    }

    private var navigationTitle: String {
        if destination == .home, let studio { return studio.title(locale) }
        return destination.title(locale)
    }

    private func openCatalog(category: PlaygroundComponentCategory = .all, query: String = "", component: String? = nil) {
        catalogCategory = category
        catalogSection = .appUI
        catalogQuery = query
        catalogComponent = component
        catalogRequest = UUID()
        destination = .components
    }

    private var sidebarSelection: Binding<PlaygroundDestination?> {
        Binding(get: { destination }, set: { selected in
            if let selected { navigationSelection.wrappedValue = selected }
        })
    }

    private var themePicker: some View {
        LumenPicker(selection: $themePreset, style: .menu) {
            Text("Theme")
        } currentValueLabel: {
            Text(themePreset.title)
        } content: {
            ForEach(PlaygroundThemePreset.allCases) { preset in
                Text(preset.title).tag(preset)
            }
        }
        .accessibilityLabel("Theme")
        .help("Choose the playground theme")
    }

    private var appearancePicker: some View {
        LumenPicker(selection: $themePreference, style: .menu) {
            Text("Appearance")
        } currentValueLabel: {
            Text(themePreference.rawValue.capitalized)
        } content: {
            ForEach(LumenColorScheme.allCases, id: \.self) { preference in
                Text(preference.rawValue.capitalized).tag(preference)
            }
        }
        .accessibilityLabel("Appearance")
        .help("Choose light, dark, or system appearance")
    }

    private var phoneTabs: some View {
        TabView(selection: tabSelection) {
            ForEach(PlaygroundDestination.allCases) { item in
                destinationView(item)
                    .background(activeTheme.colors.canvas.ignoresSafeArea())
                    .ignoresSafeArea(.container, edges: .bottom)
                    .tabItem {
                        Label {
                            Text(verbatim: item.title(locale))
                        } icon: {
                            Image(lumenIcon: item.icon)
                        }
                    }
                    .tag(item)
            }
        }
    }

    @ViewBuilder
    private func destinationView(_ item: PlaygroundDestination) -> some View {
        switch item {
        case .home:
            PlaygroundHomeView(
                themePreset: $themePreset,
                themePreference: $themePreference,
                studio: $studio,
                library: $library,
                openDestination: { select($0) },
                openCategory: { openCatalog(category: $0) },
                openExample: { pattern in
                    examplePattern = pattern
                    destination = .examples
                },
                openComponent: { name in
                    library.visit(.component(name))
                    openCatalog(component: name)
                },
                searchCatalog: { openCatalog(query: $0) },
                openCreate: { openCreate(seed: $0) }
            )
        case .examples:
            PlaygroundExamplesView(pattern: $examplePattern)
        case .create:
            // The creator owns its editing state and the `studio.last` value; a new request
            // remounts it so a studio cross-link always starts from the scene it handed over.
            StudioCreator(seed: createSeed ?? latest)
                .id(createRequest)
                .transition(reduceMotion ? AnyTransition.identity : AnyTransition.opacity)
                .accessibilityIdentifier("create-destination")
        case .components:
            ComponentsCatalogView(
                themePreference: $themePreference,
                browseMode: $catalogBrowseMode,
                initialCategory: catalogCategory,
                initialSection: catalogSection,
                initialQuery: catalogQuery,
                initialComponent: catalogComponent,
                onOpenComponent: { library.visit(.component($0)) }
            )
                .id(catalogRequest)
        case .settings:
            PlaygroundSettingsView(themePreference: $themePreference, themePreset: $themePreset, locale: $locale)
        }
    }

    @ViewBuilder
    private var sidebar: some View {
        #if os(macOS)
        PlaygroundMacSidebar(selection: navigationSelection)
        #else
        VStack(alignment: .leading, spacing: 0) {
            HStack(spacing: LumenSpacing.sm) {
                PlaygroundAppMark(size: 28)
                VStack(alignment: .leading, spacing: 2) {
                    LumenText(.verbatim(PlaygroundLinks.studioName), variant: .label)
                    LumenText(.verbatim(PlaygroundLinks.lumenRelease), variant: .caption, tone: .muted)
                }
                .fixedSize(horizontal: false, vertical: true)
                Spacer(minLength: 0)
            }
            .padding(.horizontal, LumenSpacing.lg)
            .padding(.top, LumenSpacing.lg)
            .padding(.bottom, LumenSpacing.sm)

            List(selection: sidebarSelection) {
                Section(locale.text("Navigate", "Navegar")) {
                    ForEach(PlaygroundDestination.allCases) { item in
                        NavigationLink(value: item) {
                            HStack(spacing: LumenSpacing.sm) {
                                // Native navigation labels inherit the system selection foreground.
                                // LumenText and LumenIcon intentionally resolve their own semantic colors.
                                Image(lumenIcon: item.icon)
                                    .resizable()
                                    .scaledToFit()
                                    .frame(width: 20, height: 20)
                                    .accessibilityHidden(true)
                                VStack(alignment: .leading, spacing: 2) {
                                    Text(verbatim: item.title(locale))
                                        .font(activeTheme.textStyles.label)
                                    Text(verbatim: item.sidebarDetail(locale))
                                        .font(activeTheme.textStyles.caption)
                                        .opacity(0.8)
                                }
                                .padding(.vertical, LumenSpacing.xs)
                            }
                        }
                        #if os(iOS)
                        .keyboardShortcut(item.keyboardShortcut, modifiers: .command)
                        #endif
                        .accessibilityIdentifier("destination-" + item.rawValue)
                        .tag(item)
                    }
                }
            }
            .listStyle(.sidebar)

            PlaygroundFooter()
                .padding(LumenSpacing.lg)
        }
        .background(activeTheme.colors.surfaceMuted)
        .accessibilityIdentifier("playground-sidebar")
        #endif
    }

    private var enforcesWindowAppearance: Bool {
        #if os(macOS)
        true
        #else
        themePreference != .system
        #endif
    }

    private var activeTheme: LumenTheme {
        themePreset.theme(for: resolvedScheme)
    }

    private var resolvedScheme: LumenColorScheme {
        #if os(macOS)
        themePreference.resolved(for: systemColorScheme)
        #else
        themePreference.resolved(for: colorScheme)
        #endif
    }
}

#if os(iOS)
@MainActor
private enum PlaygroundUIKitPresentation {
    static var blocksNavigation: Bool {
        UIApplication.shared.connectedScenes
            .compactMap { $0 as? UIWindowScene }
            .filter { $0.activationState == .foregroundActive }
            .flatMap(\.windows)
            .filter(\.isKeyWindow)
            .contains { hasPresentation($0.rootViewController) }
    }

    private static func hasPresentation(_ controller: UIViewController?) -> Bool {
        guard let controller else { return false }
        return controller.presentedViewController != nil
            || controller.children.contains { hasPresentation($0) }
    }
}
#endif

#if os(macOS)
/// Keep the background and foreground under one theme owner. Native List selection uses the
/// system accent fill, which cannot safely be paired with Lumen's explicit semantic text colors.
struct PlaygroundMacSidebar: View {
    @Environment(\.lumenTheme) private var theme
    @Environment(\.playgroundLocale) private var locale
    @Binding var selection: PlaygroundDestination
    @FocusState private var focusedDestination: PlaygroundDestination?

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack(spacing: LumenSpacing.sm) {
                PlaygroundAppMark(size: 28)
                VStack(alignment: .leading, spacing: 2) {
                    LumenText(.verbatim(PlaygroundLinks.studioName), variant: .label)
                    LumenText(.verbatim(PlaygroundLinks.lumenRelease), variant: .caption, tone: .soft)
                }
                .fixedSize(horizontal: false, vertical: true)
                Spacer(minLength: 0)
            }
            .padding(LumenSpacing.lg)

            ScrollView {
                VStack(alignment: .leading, spacing: LumenSpacing.xs) {
                    LumenText(.verbatim(locale.text("Navigate", "Navegar")), variant: .caption, tone: .soft)
                        .accessibilityAddTraits(.isHeader)
                        .padding(.horizontal, LumenSpacing.sm)
                        .padding(.bottom, LumenSpacing.xs)

                    ForEach(PlaygroundDestination.allCases) { item in
                        PlaygroundSidebarRow(item: item, selected: selection == item) {
                            activate(item)
                        }
                        .focusable()
                        .focused($focusedDestination, equals: item)
                        .modifier(PlaygroundSidebarFocusStyle(focused: focusedDestination == item) {
                            activate(item)
                        })
                    }
                }
                .padding(.horizontal, LumenSpacing.sm)
                .padding(.bottom, LumenSpacing.sm)
            }
            .onMoveCommand { direction in
                guard direction == .up || direction == .down, let focusedDestination else { return }
                let next = PlaygroundSidebarNavigation.destination(after: focusedDestination, direction: direction)
                self.focusedDestination = next
                selection = next
            }
            .onChange(of: selection) { selected in
                if focusedDestination != nil { focusedDestination = selected }
            }

            PlaygroundFooter()
                .padding(LumenSpacing.lg)
        }
        .background(theme.colors.surfaceMuted)
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(verbatim: PlaygroundLinks.studioName))
        .accessibilityIdentifier("playground-sidebar")
    }

    private func activate(_ item: PlaygroundDestination) {
        selection = item
        focusedDestination = item
    }
}

private struct PlaygroundSidebarFocusStyle: ViewModifier {
    @Environment(\.lumenTheme) private var theme
    @Environment(\.controlActiveState) private var controlActiveState
    let focused: Bool
    let activate: () -> Void

    @ViewBuilder
    func body(content: Content) -> some View {
        if #available(macOS 14, *) {
            // Replace the system accent halo with one theme-owned ring, rather than stacking both.
            content.focusEffectDisabled()
                .overlay {
                    RoundedRectangle(cornerRadius: LumenRadius.md, style: .continuous)
                        .strokeBorder(focused ? theme.colors.brand : .clear, lineWidth: 2)
                        .allowsHitTesting(false)
                }
                .onKeyPress(keys: [.space, .return], phases: .down) { press in
                    guard focused, press.modifiers.isEmpty else { return .ignored }
                    activate()
                    return .handled
                }
        } else {
            // macOS 13 keeps its native halo and routes Space to the contained Lumen button.
            // Only the focused row in the key window may register this activation shortcut.
            content.keyboardShortcut(focused && controlActiveState == .key
                ? KeyboardShortcut(.space, modifiers: []) : nil)
        }
    }
}

struct PlaygroundSidebarRow: View {
    @Environment(\.lumenTheme) private var theme
    @Environment(\.playgroundLocale) private var locale
    @Environment(\.colorSchemeContrast) private var contrast
    @State private var hovered = false

    let item: PlaygroundDestination
    let selected: Bool
    var action: () -> Void = {}

    var body: some View {
        let shape = RoundedRectangle(cornerRadius: LumenRadius.md, style: .continuous)
        LumenButton(intent: .quiet, size: .sm, action: action) {
            HStack(spacing: LumenSpacing.sm) {
                LumenIcon(name: item.icon, size: .sm, color: selected ? theme.colors.brand : theme.colors.inkSoft)
                    .frame(width: 20)
                VStack(alignment: .leading, spacing: 2) {
                    LumenText(.verbatim(item.title(locale)), variant: .label)
                    LumenText(.verbatim(item.sidebarDetail(locale)), variant: .caption, tone: .soft)
                }
                .fixedSize(horizontal: false, vertical: true)
                .frame(maxWidth: .infinity, alignment: .leading)
            }
            .padding(.vertical, LumenSpacing.sm)
            .frame(minHeight: 44)
        }
        .background(shape.fill(selected || hovered ? theme.colors.surface : .clear))
        .overlay {
            shape.strokeBorder(selected ? theme.colors.line : .clear, lineWidth: contrast == .increased ? 2 : 1)
                .allowsHitTesting(false)
        }
        .overlay(alignment: .leading) {
            if selected {
                Capsule()
                    .fill(theme.colors.brand)
                    .frame(width: 3, height: 18)
                    .padding(.leading, LumenSpacing.xs)
                    .accessibilityHidden(true)
                    .allowsHitTesting(false)
            }
        }
        .onHover { hovered = $0 }
        .accessibilityLabel(Text(verbatim: item.title(locale)))
        .accessibilityHint(Text(verbatim: item.sidebarDetail(locale)))
        .accessibilityAddTraits(selected ? .isSelected : [])
        .accessibilityIdentifier("destination-" + item.rawValue)
    }
}

enum PlaygroundSidebarNavigation {
    static func destination(after current: PlaygroundDestination, direction: MoveCommandDirection) -> PlaygroundDestination {
        let items = PlaygroundDestination.allCases
        guard let index = items.firstIndex(of: current) else { return current }
        switch direction {
        case .up: return items[max(items.startIndex, index - 1)]
        case .down: return items[min(items.endIndex - 1, index + 1)]
        default: return current
        }
    }
}
#endif

#if os(macOS)
@MainActor
enum PlaygroundMacPresentation {
    static var blocksNavigation: Bool {
        let application = NSApplication.shared
        return application.modalWindow != nil
            || application.keyWindow?.sheetParent != nil
            || application.keyWindow?.attachedSheet != nil
    }
}

enum PlaygroundMacAppearance {
    static func scheme(for appearance: NSAppearance) -> ColorScheme {
        appearance.bestMatch(from: [.aqua, .darkAqua]) == .darkAqua ? .dark : .light
    }
}
#endif

/// Horizontal inset of every destination. Edge-to-edge carousels bleed by the same amount.
func playgroundPageInset(_ sizeClass: UserInterfaceSizeClass?) -> CGFloat {
    sizeClass == .compact ? LumenSpacing.lg : LumenSpacing.xl
}

/// Use the destination's proposed width after native sidebar and window chrome have taken space.
func playgroundContentWidth(availableWidth: CGFloat, sizeClass: UserInterfaceSizeClass?) -> CGFloat {
    min(max(0, availableWidth - playgroundPageInset(sizeClass) * 2), playgroundPageMaximumWidth)
}

/// Canvas, scroll view, readable maximum width, and tab-bar clearance shared by destinations.
struct PlaygroundScrollPage<Content: View>: View {
    @Environment(\.horizontalSizeClass) private var horizontalSizeClass
    @Environment(\.lumenTheme) private var theme
    private let content: Content

    init(@ViewBuilder content: () -> Content) {
        self.content = content()
    }

    var body: some View {
        LumenSurface(tone: .canvas, padding: .none, radius: .none) {
            ScrollView {
                content
                    .frame(maxWidth: playgroundPageMaximumWidth, alignment: .leading)
                    .padding(.horizontal, playgroundPageInset(horizontalSizeClass))
                    .padding(.top, LumenSpacing.lg)
                    .padding(.bottom, LumenSpacing.size2xl + playgroundBottomScrollClearance)
                    .frame(maxWidth: .infinity)
            }
        }
        .background(theme.colors.canvas.ignoresSafeArea())
    }
}

/// An open destination: a focal title, one supporting line, then sections on the canvas.
struct PlaygroundPage<Content: View>: View {
    private let content: Content
    private let subtitle: LocalizedStringKey
    private let title: LocalizedStringKey

    init(
        _ title: LocalizedStringKey,
        subtitle: LocalizedStringKey,
        @ViewBuilder content: () -> Content
    ) {
        self.title = title
        self.subtitle = subtitle
        self.content = content()
    }

    var body: some View {
        PlaygroundScrollPage {
            LazyVStack(alignment: .leading, spacing: LumenSpacing.size2xl) {
                PlaygroundPageHeading(title, subtitle: subtitle)
                content
            }
        }
    }
}

/// Two sections side by side when both fit at a readable width, otherwise stacked with the
/// same rhythm as the rest of the page.
struct AdaptiveColumns<Primary: View, Secondary: View>: View {
    private let primary: Primary
    private let secondary: Secondary

    init(
        @ViewBuilder primary: () -> Primary,
        @ViewBuilder secondary: () -> Secondary
    ) {
        self.primary = primary()
        self.secondary = secondary()
    }

    var body: some View {
        PlaygroundColumnLayout {
            primary
            secondary
        }
    }
}

/// Measures wrapped content at its column width instead of testing its unwrapped ideal width.
/// A child that measures empty (a filtered-out section) takes no column and adds no gap.
struct PlaygroundColumnLayout: Layout {
    static let columnGap = LumenSpacing.xl
    static let rowGap = LumenSpacing.size2xl
    static let minimumColumnWidth: CGFloat = 340

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let width = proposal.width ?? Self.minimumColumnWidth
        let frames = arrange(subviews, width: width)
        return CGSize(width: width, height: frames.map(\.maxY).max() ?? 0)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        for (child, frame) in zip(subviews, arrange(subviews, width: bounds.width)) {
            child.place(
                at: CGPoint(x: bounds.minX + frame.minX, y: bounds.minY + frame.minY),
                anchor: .topLeading,
                proposal: ProposedViewSize(width: frame.width, height: frame.height)
            )
        }
    }

    private func arrange(_ subviews: Subviews, width: CGFloat) -> [CGRect] {
        let present = subviews.indices.filter {
            subviews[$0].sizeThatFits(ProposedViewSize(width: width, height: nil)).height > 0
        }
        var frames = Array(repeating: CGRect.zero, count: subviews.count)
        let columns = present.count > 1 && width >= Self.minimumColumnWidth * 2 + Self.columnGap
        let columnWidth = columns ? (width - Self.columnGap) / 2 : width
        var origin = CGPoint.zero
        for index in present {
            let height = subviews[index].sizeThatFits(ProposedViewSize(width: columnWidth, height: nil)).height
            frames[index] = CGRect(origin: origin, size: CGSize(width: columnWidth, height: height))
            if columns {
                origin.x += columnWidth + Self.columnGap
            } else {
                origin.y += height + Self.rowGap
            }
        }
        return frames
    }
}

/// Search accepts displayed labels and copyable component IDs such as `date-range-field`.
enum PlaygroundComponentSearch {
    static func normalized(_ value: String) -> String {
        String(value.lowercased().filter { !$0.isWhitespace && $0 != "-" && $0 != "_" })
    }

    static func matches(_ name: String, query: String, exact: Bool = false) -> Bool {
        let needle = normalized(query)
        let label = normalized(name)
        return needle.isEmpty || (exact ? label == needle : label.contains(needle))
    }
}

enum PlaygroundLinks {
    static let author = url("https://santi020k.com")
    static let documentation = url("https://lumen.santi020k.com/docs/apple")
    static let privacy = url("https://lumen.santi020k.com/privacy")
    static let support = url("https://lumen.santi020k.com/support")

    static func url(_ value: String) -> URL {
        URL(string: value) ?? URL(fileURLWithPath: "/")
    }

    /// The marketing major from the generated catalog version.
    static var lumenRelease: String {
        let version = PlaygroundCatalog.lumenVersion
        return "Lumen " + (version.split(separator: ".").first.map(String.init) ?? version)
    }

    /// Version featured in the curated studio highlights, independent of the installed adapter.
    static let studioRelease = "7.2"

    /// The in-app brand. A proper name, so it is not translated.
    static let studioName = "Lumen Studio"
}

/// A focal destination title. LumenText has no display variant, so on iOS this renders the
/// theme's title style four Dynamic Type steps larger; it keeps the theme font and still
/// follows the reader's text size.
struct PlaygroundDisplayTitle: View {
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    private let title: LumenTextContent

    init(_ title: LocalizedStringKey) {
        self.title = .localized(title)
    }

    init(verbatim title: String) {
        self.title = .verbatim(title)
    }

    var body: some View {
        LumenText(title, variant: .title)
            .fixedSize(horizontal: false, vertical: true)
            .environment(\.dynamicTypeSize, displaySize)
            .accessibilityAddTraits(.isHeader)
    }

    private var displaySize: DynamicTypeSize {
        let sizes = DynamicTypeSize.allCases
        guard let index = sizes.firstIndex(of: dynamicTypeSize) else { return dynamicTypeSize }
        return sizes[min(index + 4, sizes.count - 1)]
    }
}

/// The open heading every secondary destination starts with.
struct PlaygroundPageHeading: View {
    let title: LocalizedStringKey
    let subtitle: LocalizedStringKey

    init(_ title: LocalizedStringKey, subtitle: LocalizedStringKey) {
        self.title = title
        self.subtitle = subtitle
    }

    var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.sm) {
            PlaygroundDisplayTitle(title)
            LumenText(subtitle, tone: .soft)
                .fixedSize(horizontal: false, vertical: true)
                .frame(maxWidth: 640, alignment: .leading)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}

/// The installed application icon, reused as the in-app mark instead of redrawing it.
/// Unbundled `swift run` builds have no icon and draw the canonical path-based mark instead.
struct PlaygroundAppMark: View {
    let size: CGFloat

    var body: some View {
        Group {
            if let icon = Self.applicationIcon() {
                icon
                    .resizable()
                    .interpolation(.high)
                    .aspectRatio(contentMode: .fill)
            } else {
                PlaygroundMonogram()
            }
        }
        .frame(width: size, height: size)
        .clipShape(RoundedRectangle(cornerRadius: size * 0.225, style: .continuous))
        .accessibilityHidden(true)
    }

    private static func applicationIcon() -> Image? {
        #if os(macOS)
        guard Bundle.main.object(forInfoDictionaryKey: "CFBundleIconName") != nil else { return nil }
        return Image(nsImage: NSApplication.shared.applicationIconImage)
        #else
        guard let icons = Bundle.main.object(forInfoDictionaryKey: "CFBundleIcons") as? [String: Any],
              let primary = icons["CFBundlePrimaryIcon"] as? [String: Any],
              let name = (primary["CFBundleIconFiles"] as? [String])?.last,
              let image = UIImage(named: name) else { return nil }
        return Image(uiImage: image)
        #endif
    }
}

/// The canonical Lumen mark from `apps/docs/public/icon.svg`, drawn on its 64-unit canvas: the
/// stroked `lu` monogram and warm point of light on the dark tile. The caller clips the tile.
private struct PlaygroundMonogram: View {
    private static let tile = Color(red: 15 / 255, green: 23 / 255, blue: 42 / 255)
    private static let ink = Color(red: 248 / 255, green: 250 / 255, blue: 252 / 255)
    private static let light = Color(red: 245 / 255, green: 158 / 255, blue: 11 / 255)

    var body: some View {
        Canvas { context, canvasSize in
            context.fill(Path(CGRect(origin: .zero, size: canvasSize)), with: .color(Self.tile))
            context.scaleBy(x: canvasSize.width / 64, y: canvasSize.height / 64)

            // M15 16V47H24 M33 28V40C33 46 36.5 49 42 49S51 46 51 40V28
            var monogram = Path()
            monogram.move(to: CGPoint(x: 15, y: 16))
            monogram.addLine(to: CGPoint(x: 15, y: 47))
            monogram.addLine(to: CGPoint(x: 24, y: 47))
            monogram.move(to: CGPoint(x: 33, y: 28))
            monogram.addLine(to: CGPoint(x: 33, y: 40))
            monogram.addCurve(
                to: CGPoint(x: 42, y: 49),
                control1: CGPoint(x: 33, y: 46),
                control2: CGPoint(x: 36.5, y: 49)
            )
            monogram.addCurve(
                to: CGPoint(x: 51, y: 40),
                control1: CGPoint(x: 47.5, y: 49),
                control2: CGPoint(x: 51, y: 46)
            )
            monogram.addLine(to: CGPoint(x: 51, y: 28))

            context.stroke(
                monogram,
                with: .color(Self.ink),
                style: StrokeStyle(lineWidth: 6.5, lineCap: .round, lineJoin: .round)
            )
            context.fill(Path(ellipseIn: CGRect(x: 47, y: 12, width: 8, height: 8)), with: .color(Self.light))
        }
    }
}

/// Quiet attribution shared by Home and the Mac sidebar.
struct PlaygroundFooter: View {
    @Environment(\.lumenTheme) private var theme

    var body: some View {
        ViewThatFits(in: .horizontal) {
            HStack(spacing: LumenSpacing.sm) {
                builtWith
                Spacer(minLength: LumenSpacing.sm)
                authorLink
            }
            VStack(alignment: .leading, spacing: LumenSpacing.xs) {
                builtWith
                authorLink
            }
        }
    }

    private var builtWith: some View {
        LumenText(.verbatim("Built with LumenUI \(PlaygroundCatalog.lumenVersion)"), variant: .caption, tone: .muted)
    }

    private var authorLink: some View {
        LumenLink("santi020k", destination: PlaygroundLinks.author, showsExternalIndicator: true)
            .font(theme.textStyles.caption.weight(.semibold))
            .accessibilityHint("Opens santi020k.com")
    }
}

extension View {
    /// Adds Mac pointer and focus feedback without changing the native button's label or geometry.
    func playgroundInteractionStyle(cornerRadius: CGFloat, inset: CGFloat = LumenSpacing.xs) -> some View {
        modifier(PlaygroundInteractionStyle(cornerRadius: cornerRadius, inset: inset))
    }
}

private struct PlaygroundInteractionStyle: ViewModifier {
    #if os(macOS)
    @FocusState private var isFocused: Bool
    #endif
    let cornerRadius: CGFloat
    let inset: CGFloat

    @ViewBuilder
    func body(content: Content) -> some View {
        #if os(macOS)
        if #available(macOS 14, *) {
            content
                .buttonStyle(PlaygroundInteractionButtonStyle(cornerRadius: cornerRadius, inset: inset,
                                                               isFocused: isFocused))
                .focused($isFocused)
                .focusEffectDisabled()
        } else {
            // Older macOS keeps the native button's focus halo as its only focus treatment.
            content.buttonStyle(PlaygroundInteractionButtonStyle(cornerRadius: cornerRadius, inset: inset,
                                                                 isFocused: false))
        }
        #else
        content.buttonStyle(.plain)
        #endif
    }
}

#if os(macOS)
private struct PlaygroundInteractionButtonStyle: ButtonStyle {
    let cornerRadius: CGFloat
    let inset: CGFloat
    let isFocused: Bool

    func makeBody(configuration: Configuration) -> some View {
        PlaygroundInteractionButtonBody(configuration: configuration, cornerRadius: cornerRadius,
                                        inset: inset, isFocused: isFocused)
    }
}

private struct PlaygroundInteractionButtonBody: View {
    @Environment(\.controlActiveState) private var controlActiveState
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenTheme) private var theme
    @State private var hovered = false

    let configuration: ButtonStyleConfiguration
    let cornerRadius: CGFloat
    let inset: CGFloat
    let isFocused: Bool

    var body: some View {
        // Keep row feedback clear of a containing card's clipped edge and separator.
        let shape = RoundedRectangle(cornerRadius: cornerRadius + inset, style: .continuous).inset(by: inset)
        let highlighted = isEnabled && (hovered || configuration.isPressed)
        let focused = isEnabled && isFocused && controlActiveState == .key
        configuration.label
            .background {
                shape.fill(fill).allowsHitTesting(false)
            }
            .overlay {
                // The edge remains visible around labels containing their own painted theme preview.
                shape.strokeBorder(highlighted ? theme.colors.line : .clear, lineWidth: 1)
                    .allowsHitTesting(false)
            }
            .overlay {
                shape.strokeBorder(focused ? theme.colors.brand : .clear, lineWidth: 2)
                    .allowsHitTesting(false)
            }
            .onHover { hovered = $0 }
    }

    private var fill: Color {
        guard isEnabled else { return .clear }
        if configuration.isPressed { return theme.colors.surfaceStrong }
        return hovered ? theme.colors.surfaceMuted : .clear
    }
}
#endif

/// Decorative selection feedback; the containing button exposes the selected accessibility trait.
struct PlaygroundThemeSelectionBadge: View {
    @Environment(\.lumenTheme) private var theme

    var body: some View {
        LumenIcon(name: .check, size: .sm, color: theme.colors.onBrand)
            .frame(width: 22, height: 22)
            .background(Circle().fill(theme.colors.brandSolid))
            .accessibilityHidden(true)
    }
}

/// A theme choice drawn with that theme's own canvas, title typeface, and action colors.
struct PlaygroundThemeSwatch: View {
    @Environment(\.lumenTheme) private var activeTheme
    @ScaledMetric(relativeTo: .caption) private var tileWidth: CGFloat = 88

    let preset: PlaygroundThemePreset
    let scheme: LumenColorScheme
    let isSelected: Bool
    let select: () -> Void

    var body: some View {
        Button(action: select) {
            VStack(alignment: .leading, spacing: LumenSpacing.sm) {
                tile
                LumenText(.verbatim(preset.title), variant: .caption, tone: isSelected ? .default : .soft)
                    .lineLimit(1)
                    #if os(macOS)
                    .padding(.horizontal, LumenSpacing.sm)
                    .padding(.bottom, LumenSpacing.sm)
                    #else
                    .padding(.horizontal, 3)
                    #endif
            }
            .frame(width: tileWidth + 6, alignment: .leading)
            .contentShape(Rectangle())
        }
        .playgroundInteractionStyle(cornerRadius: LumenRadius.md + 3, inset: 0)
        .accessibilityLabel(Text(verbatim: preset.title))
        .accessibilityHint(Text(verbatim: preset.summary))
        .accessibilityAddTraits(isSelected ? [.isSelected] : [])
    }

    private var tile: some View {
        let theme = preset.theme(for: scheme)
        let radius = LumenRadius.md
        // A miniature screen in the theme's own roles: title type, a surface card with ink and
        // muted text lines, its primary action, and the brand and accent marks.
        return VStack(alignment: .leading, spacing: 0) {
            LumenText(.verbatim("Aa"), variant: .title)
                .lineLimit(1)
                .minimumScaleFactor(0.5)
            Spacer(minLength: LumenSpacing.xs)
            HStack(spacing: LumenSpacing.xs) {
                Capsule().fill(theme.colors.brandSolid)
                    .frame(width: 24, height: 9)
                    .overlay { Capsule().fill(theme.colors.onBrand).frame(width: 10, height: 2) }
                Circle().fill(theme.colors.brand).frame(width: 8, height: 8)
                Circle().fill(theme.colors.accent).frame(width: 8, height: 8)
            }
        }
        .padding(LumenSpacing.sm + 2)
        .frame(width: tileWidth, height: tileWidth * 0.72, alignment: .topLeading)
        .background(theme.colors.canvas)
        .overlay(alignment: .topTrailing) {
            let cardRadius: CGFloat = 4
            VStack(alignment: .leading, spacing: 3) {
                Capsule().fill(theme.colors.ink).frame(width: tileWidth * 0.2, height: 3)
                Capsule().fill(theme.colors.inkMuted).frame(width: tileWidth * 0.26, height: 2)
                Capsule().fill(theme.colors.inkMuted.opacity(0.6)).frame(width: tileWidth * 0.16, height: 2)
            }
            .padding(5)
            .frame(width: tileWidth * 0.38, height: tileWidth * 0.3, alignment: .topLeading)
            .background(RoundedRectangle(cornerRadius: cardRadius, style: .continuous).fill(theme.colors.surface))
            .overlay {
                RoundedRectangle(cornerRadius: cardRadius, style: .continuous)
                    .strokeBorder(theme.colors.line.opacity(0.7), lineWidth: 1)
            }
            .padding(LumenSpacing.sm)
        }
        .clipShape(RoundedRectangle(cornerRadius: radius, style: .continuous))
        .overlay {
            RoundedRectangle(cornerRadius: radius, style: .continuous)
                .strokeBorder(theme.colors.line.opacity(0.8), lineWidth: 1)
        }
        .lumenTheme(theme, enforceColorScheme: false, applyTint: false)
        .padding(3)
        .overlay {
            if isSelected {
                RoundedRectangle(cornerRadius: radius + 3, style: .continuous)
                    .strokeBorder(activeTheme.colors.brand, lineWidth: 2)
            }
        }
        .overlay(alignment: .bottomTrailing) {
            if isSelected {
                PlaygroundThemeSelectionBadge()
                    .padding(LumenSpacing.sm)
            }
        }
    }
}

/// Horizontally scrolling theme choices that run to the page edges.
struct PlaygroundThemeSwatchStrip: View {
    @Environment(\.horizontalSizeClass) private var horizontalSizeClass
    @Binding var selection: PlaygroundThemePreset
    let scheme: LumenColorScheme

    var body: some View {
        let inset = playgroundPageInset(horizontalSizeClass)
        ScrollViewReader { proxy in
            ScrollView(.horizontal, showsIndicators: false) {
                HStack(alignment: .top, spacing: LumenSpacing.md) {
                    ForEach(PlaygroundThemePreset.allCases) { preset in
                        PlaygroundThemeSwatch(
                            preset: preset,
                            scheme: scheme,
                            isSelected: selection == preset,
                            select: { selection = preset }
                        )
                        .id(preset)
                    }
                }
                .padding(.horizontal, inset - 3)
                .padding(.vertical, 2)
            }
            .padding(.horizontal, -inset)
            .onAppear { proxy.scrollTo(selection, anchor: .center) }
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel("Theme")
    }
}

/// Every theme at once, wrapping to the available width.
struct PlaygroundThemeSwatchGrid: View {
    @ScaledMetric(relativeTo: .caption) private var tileWidth: CGFloat = 88
    @Binding var selection: PlaygroundThemePreset
    let scheme: LumenColorScheme

    var body: some View {
        LazyVGrid(
            columns: [GridItem(.adaptive(minimum: tileWidth + 6), spacing: LumenSpacing.md, alignment: .top)],
            alignment: .leading,
            spacing: LumenSpacing.lg
        ) {
            ForEach(PlaygroundThemePreset.allCases) { preset in
                PlaygroundThemeSwatch(
                    preset: preset,
                    scheme: scheme,
                    isSelected: selection == preset,
                    select: { selection = preset }
                )
            }
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel("Theme")
    }
}

/// Deterministic native fixture launched with --component button-tone-audit-ready (or disabled/loading).
private struct ButtonToneAuditView: View {
    let state: String
    @State private var activationCount = 0
    private let hierarchies: [(String, LumenButtonIntent)] = [("Primary", .primary), ("Secondary", .secondary), ("Quiet", .quiet)]

    var body: some View {
        ScrollView {
            LumenSurface(tone: .canvas, padding: .lg, radius: .none) {
                VStack(alignment: .leading, spacing: LumenSpacing.lg) {
                    LumenText("Native actions", variant: .title)
                    LumenText(.verbatim("SwiftUI · \(state) · Activations: \(activationCount)"), tone: .soft)
                    ForEach(hierarchies, id: \.0) { title, intent in
                        VStack(alignment: .leading, spacing: LumenSpacing.sm) {
                            LumenText(.verbatim(title), variant: .label)
                            actionRow(intent: intent, tone: .danger)
                            actionRow(intent: intent, tone: .success)
                        }
                    }
                }
                .frame(maxWidth: .infinity, alignment: .leading)
            }
        }
    }

    private func actionRow(intent: LumenButtonIntent, tone: LumenButtonTone) -> some View {
        HStack(spacing: LumenSpacing.sm) {
            LumenButton(intent: intent, tone: tone, loading: state == "loading", role: tone == .danger ? .destructive : nil,
                        disabled: state == "disabled", action: { activationCount += 1 }) {
                LumenText(tone == .danger ? "Remove device" : "Connect device")
            }
            LumenIconButton(name: tone == .danger ? .trash : .plus, label: tone == .danger ? "Remove device" : "Connect device",
                            intent: intent, tone: tone, role: tone == .danger ? .destructive : nil,
                            loading: state == "loading", disabled: state == "disabled") { activationCount += 1 }
        }
    }
}
