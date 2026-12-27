@testable import LumenApplePlayground
import LumenUI
import Testing
import SwiftUI
#if os(macOS)
import AppKit
#endif

@Test("theme presets preserve brand and appearance choices")
func themePresets() {
    let lumenLight = PlaygroundThemePreset.lumen.theme(for: .light)
    let lumenDark = PlaygroundThemePreset.lumen.theme(for: .dark)

    #expect(PlaygroundThemePreset.lumen.summary.contains(PlaygroundLinks.lumenRelease))
    #expect(PlaygroundThemePreset.allCases.map(\.title) == ["Lumen", "Classic", "Glass", "Paper", "Luminous", "Voltage", "Signal", "Studio", "Aura", "Dots", "santi020k"])
    #expect(lumenLight.scheme == .light)
    #expect(lumenLight.colors.brand == LumenColors.light.brand)
    #expect(lumenLight.colors.canvas == LumenColors.light.canvas)
    #expect(lumenDark.scheme == .dark)
    #expect(lumenDark.colors.brand == LumenColors.dark.brand)
    #expect(lumenDark.colors.canvas == LumenColors.dark.canvas)
    #expect(PlaygroundThemePreset.santi020k.theme(for: .light).scheme == .light)
    #expect(PlaygroundThemePreset.santi020k.theme(for: .dark).scheme == .dark)
    for scheme in [LumenColorScheme.light, .dark] {
        let studio = PlaygroundThemePreset.studio.theme(for: scheme)
        #expect(studio.scheme == scheme)
        // Ink primary actions, one blue for links and selection, and a separate violet accent.
        #expect(studio.colors.brandSolid == studio.colors.ink)
        #expect(studio.colors.brand != studio.colors.ink)
        #expect(studio.colors.accent != studio.colors.brand)

        let aura = PlaygroundThemePreset.aura.theme(for: scheme)
        #expect(aura.scheme == scheme)
        // Gradient actions keep the solid brand as their fallback, and the coral accent stays separate.
        #expect(aura.colors.brand == aura.colors.brandSolid)
        #expect(aura.colors.accent != aura.colors.brandSolid)
        #expect(aura.colors.canvas != PlaygroundThemePreset.lumen.theme(for: scheme).colors.canvas)
    }
}

@Suite("Playground launch configuration")
struct PlaygroundLaunchConfigurationTests {
    @Test("selects named themes for captures and falls back for unknown choices")
    func launchThemes() {
        for preset in PlaygroundThemePreset.allCases {
            #expect(PlaygroundLaunchConfiguration(arguments: ["--theme", preset.rawValue]).themePreset == preset)
        }
        #expect(PlaygroundLaunchConfiguration(arguments: ["--theme", "retired"]).themePreset == .lumen)
        #expect(PlaygroundLaunchConfiguration(arguments: ["--theme", "Studio"]).themePreset == .studio)
        #expect(PlaygroundLaunchConfiguration(arguments: ["--theme", "Aura"]).themePreset == .aura)
        #expect(PlaygroundLaunchConfiguration(arguments: ["--theme", "Dots"]).themePreset == .dots)
        #expect(PlaygroundLaunchConfiguration(arguments: ["--theme", "field"]).themePreset == .lumen)
        #expect(PlaygroundLaunchConfiguration(arguments: ["--theme"]).themePreset == .lumen)
    }

    @Test("parses a deterministic component filter")
    func componentFilter() {
        let configuration = PlaygroundLaunchConfiguration(
            arguments: ["LumenApplePlayground", "--component", "Navigation bar"]
        )

        #expect(configuration.componentFilter == "Navigation bar")
        #expect(configuration.destination == .home)
        #expect(!configuration.forcesDarkAppearance)
    }

    @Test("preserves dark component captures")
    func darkComponentFilter() {
        let configuration = PlaygroundLaunchConfiguration(
            arguments: ["LumenApplePlayground", "--dark", "--component", "Alert dialog"]
        )

        #expect(configuration.componentFilter == "Alert dialog")
        #expect(configuration.forcesDarkAppearance)
    }

    @Test("ignores an incomplete component argument")
    func incompleteComponentFilter() {
        let configuration = PlaygroundLaunchConfiguration(
            arguments: ["LumenApplePlayground", "--component"]
        )

        #expect(configuration.componentFilter == nil)
    }

    @Test("opens a requested reference destination")
    func destination() {
        let configuration = PlaygroundLaunchConfiguration(
            arguments: ["LumenApplePlayground", "--destination", "settings"]
        )

        #expect(configuration.destination == .settings)
        #expect(configuration.componentFilter == nil)
    }

    @Test("opens wearable previews without changing deterministic component captures")
    func catalogSection() {
        let configuration = PlaygroundLaunchConfiguration(
            arguments: ["--destination", "components", "--section", "Wearables"]
        )
        #expect(configuration.destination == .components)
        #expect(configuration.catalogSection == .wearables)
        #expect(configuration.componentFilter == nil)
        #expect(PlaygroundLaunchConfiguration(arguments: ["--section", "app-ui"]).catalogSection == .appUI)
        #expect(PlaygroundLaunchConfiguration(arguments: ["--section", "unknown"]).catalogSection == .appUI)
        #expect(PlaygroundLaunchConfiguration(arguments: ["--section"]).catalogSection == .appUI)
        #expect(PlaygroundLaunchConfiguration(arguments: []).catalogSection == .appUI)

        let capture = PlaygroundLaunchConfiguration(
            arguments: ["--section", "wearables", "--component", "Gauge"]
        )
        #expect(capture.componentFilter == "Gauge")
        #expect(capture.catalogSection == .wearables)
    }
}

@Suite("Playground catalog")
struct PlaygroundCatalogTests {
    @Test("every component has exactly one product category")
    func categoryCoverage() {
        let categorizedCount = PlaygroundComponentCategory.allCases
            .filter { $0 != .all }
            .reduce(into: 0) { count, category in
                count += PlaygroundCatalog.count(in: category)
            }

        #expect(categorizedCount == PlaygroundCatalog.componentNames.count)
        #expect(Set(PlaygroundCatalog.componentNames).count == PlaygroundCatalog.componentNames.count)
    }

    @Test("normal catalog categories preserve deterministic launch entries")
    func deterministicEntriesRemainCategorized() {
        #expect(PlaygroundComponentCategory.actions.contains("Button"))
        #expect(PlaygroundComponentCategory.navigation.contains("Alert dialog"))
        #expect(PlaygroundComponentCategory.navigation.contains("Sheet"))
        #expect(PlaygroundComponentCategory.data.contains("Line chart"))
        #expect(PlaygroundComponentCategory.allCases.map(\.title) == [
            "All", "Foundations", "Actions", "Forms", "Feedback", "Data", "AI", "Navigation"
        ])
        #expect(PlaygroundComponentCategory.ai.contains("Prompt composer"))
    }
}

@Test("runtime locale copy covers visible, validation, and action text in English and Spanish")
func runtimeLocaleCopy() {
    let english = PlaygroundRuntimeLocale.english.copy
    let spanish = PlaygroundRuntimeLocale.spanish.copy

    #expect(english != spanish)
    #expect(english.fieldLabel == "Release note")
    #expect(spanish.fieldLabel == "Nota de la versión")
    #expect(!english.validation.isEmpty)
    #expect(!spanish.validation.isEmpty)
    #expect(!english.action.isEmpty)
    #expect(!spanish.action.isEmpty)
}

@Test("example Spanish flags map onto the shared language control's options")
func runtimeLocaleFromSpanishFlag() {
    #expect(PlaygroundRuntimeLocale(spanish: true) == .spanish)
    #expect(PlaygroundRuntimeLocale(spanish: false) == .english)
    #expect(PlaygroundRuntimeLocale.allCases.map(\.title) == ["English", "Español"])
}

@Test("component search accepts IDs and preserves exact capture filters")
func componentSearch() {
    #expect(PlaygroundComponentSearch.matches("Date range field", query: "  DATE-range_field  "))
    #expect(PlaygroundComponentSearch.matches("Icon button", query: "IconButton"))
    #expect(PlaygroundComponentSearch.matches("Button group", query: "button"))
    #expect(!PlaygroundComponentSearch.matches("Button group", query: "button", exact: true))
    #expect(PlaygroundComponentSearch.matches("Button", query: " BUTTON ", exact: true))
    #expect(PlaygroundComponentSearch.matches("Button", query: "  "))
    #expect(!PlaygroundComponentSearch.matches("Button", query: "missing"))
}

@Test("Glass uses the shared appearance in both schemes")
func sharedAppearancePresets() {
    for scheme in [LumenColorScheme.light, .dark] {
        let glass = PlaygroundThemePreset.glass.theme(for: scheme)
        #expect(glass.scheme == scheme)
        #expect(glass.colors.canvas == LumenThemePreset.glass.colors(for: scheme).canvas)
        #expect(glass.colors.brandSolid == LumenThemePreset.glass.colors(for: scheme).brandSolid)
        #expect(glass.appearance.radiusScale == LumenThemePreset.glass.appearance.radiusScale)
        #expect(glass.appearance.elevationScale == LumenThemePreset.glass.appearance.elevationScale)
        #expect(glass.appearance.material == .glass)
    }
}

@Suite("Appearance transitions")
struct PlaygroundAppearanceTests {
    @Test("returning to System uses the system scheme after either explicit override")
    func returnToSystem() {
        for systemScheme in [ColorScheme.light, .dark] {
            var preference = LumenColorScheme.dark
            #expect(preference.resolved(for: systemScheme) == .dark)
            preference = .system
            #expect(preference.resolved(for: systemScheme) == (systemScheme == .dark ? .dark : .light))
            preference = .light
            #expect(preference.resolved(for: systemScheme) == .light)
            preference = .system
            #expect(preference.resolved(for: systemScheme) == (systemScheme == .dark ? .dark : .light))
        }
    }

    @Test("system changes affect System and preserve explicit overrides for every preset")
    func systemChanges() {
        for preset in PlaygroundThemePreset.allCases {
            for preference in LumenColorScheme.allCases {
                let light = preset.theme(for: preference.resolved(for: .light))
                let dark = preset.theme(for: preference.resolved(for: .dark))
                if preference == .system {
                    #expect(light.scheme == .light)
                    #expect(dark.scheme == .dark)
                } else {
                    #expect(light.scheme == dark.scheme)
                }
            }
        }
    }

    #if os(macOS)
    @Test("AppKit matching handles standard and increased-contrast appearances")
    func nativeAppearances() throws {
        for name in [NSAppearance.Name.aqua, .accessibilityHighContrastAqua] {
            let appearance = try #require(NSAppearance(named: name))
            #expect(PlaygroundMacAppearance.scheme(for: appearance) == .light)
        }
        for name in [NSAppearance.Name.darkAqua, .accessibilityHighContrastDarkAqua] {
            let appearance = try #require(NSAppearance(named: name))
            #expect(PlaygroundMacAppearance.scheme(for: appearance) == .dark)
        }
    }
    #endif
}

#if os(macOS)
@MainActor
@Test("Desktop columns use available width and stack in narrow windows")
func desktopColumnLayout() {
    for (width, expectedHeight) in [(500.0, 120.0 + LumenSpacing.size2xl), (900.0, 80.0)] {
        let view = AdaptiveColumns {
            Color.clear.frame(height: 40)
        } secondary: {
            Color.clear.frame(height: 80)
        }.frame(width: width)
        #expect(abs(NSHostingView(rootView: view).fittingSize.height - expectedHeight) < 1)
    }
}
#endif

@Suite("Home studios")
struct PlaygroundStudioTests {
    @Test("launch arguments open a studio and choose the language")
    func studioAndLanguageArguments() {
        let capture = PlaygroundLaunchConfiguration(arguments: ["--studio", "Photos", "--language", "ES"], preferredLanguages: ["en-US"])
        #expect(capture.studio == .photos)
        #expect(capture.language == .spanish)
        #expect(capture.destination == .home)
        #expect(PlaygroundLaunchConfiguration(arguments: ["--studio", "unknown"]).studio == nil)
        #expect(PlaygroundLaunchConfiguration(arguments: ["--studio"]).studio == nil)
        #expect(PlaygroundLaunchConfiguration(arguments: [], preferredLanguages: ["es-CO", "en"]).language == .spanish)
        #expect(PlaygroundLaunchConfiguration(arguments: ["--language", "en"], preferredLanguages: ["es-MX"]).language == .english)
        #expect(PlaygroundLaunchConfiguration(arguments: ["--language", "fr"], preferredLanguages: ["de"]).language == .english)
        for studio in PlaygroundStudio.allCases {
            #expect(PlaygroundLaunchConfiguration(arguments: ["--studio", studio.rawValue]).studio == studio)
        }
    }

    @Test("the reader's first preferred language picks the starting copy")
    func preferredLanguage() {
        #expect(PlaygroundRuntimeLocale.preferred(["es"]) == .spanish)
        #expect(PlaygroundRuntimeLocale.preferred(["ES-419"]) == .spanish)
        #expect(PlaygroundRuntimeLocale.preferred(["en-GB", "es"]) == .english)
        #expect(PlaygroundRuntimeLocale.preferred([]) == .english)
        #expect(PlaygroundRuntimeLocale.spanish.text("Back", "Atrás") == "Atrás")
        #expect(PlaygroundRuntimeLocale.english.text("Back", "Atrás") == "Back")
    }

    @Test("the release mark shows the major and minor version")
    func minorRelease() {
        #expect(PlaygroundLinks.minorRelease(of: "7.2.0") == "7.2")
        #expect(PlaygroundLinks.minorRelease(of: "7.2.0-beta.1") == "7.2")
        #expect(PlaygroundLinks.minorRelease(of: "8") == "8")
        #expect(PlaygroundLinks.minorRelease(of: "") == "")
        #expect(PlaygroundLinks.lumenRelease.hasSuffix(PlaygroundLinks.lumenMinorRelease.split(separator: ".").first.map(String.init) ?? ""))
    }

    @Test("every studio and highlight has distinct English and Spanish copy")
    func localizedCopy() {
        for studio in PlaygroundStudio.allCases {
            #expect(!studio.title(.english).isEmpty)
            #expect(studio.summary(.english) != studio.summary(.spanish))
            #expect(!studio.relatedComponents.isEmpty, "\(studio.rawValue) needs a catalog link")
            #expect(studio.relatedComponents.allSatisfy { PlaygroundCatalog.componentNames.contains($0) })
        }
        #expect(PlaygroundStudio.allCases.map { $0.title(.english) } == ["Dots", "Motion", "Photos", "Data", "Appearance"])
        #expect(Set(PlaygroundStudio.allCases.map { $0.title(.spanish) }).count == PlaygroundStudio.allCases.count)
        for highlight in PlaygroundReleaseHighlight.allCases {
            #expect(highlight.title(.english) != highlight.title(.spanish))
            #expect(highlight.summary(.english) != highlight.summary(.spanish))
        }
        #expect(Set(PlaygroundReleaseHighlight.allCases.map(\.studio)).isSubset(of: Set(PlaygroundStudio.allCases)))
        for category in PlaygroundComponentCategory.allCases {
            #expect(category.localizedTitle(.english) == category.title)
            #expect(!category.localizedTitle(.spanish).isEmpty)
        }
    }

    @Test("favorites toggle and recents lead with the newest visit without duplicates")
    func library() {
        var library = PlaygroundLibrary()
        library.toggleFavorite(.studio(.dots))
        #expect(library.isFavorite(.studio(.dots)))
        library.toggleFavorite(.studio(.dots))
        #expect(!library.isFavorite(.studio(.dots)))

        library.visit(.studio(.dots))
        library.visit(.component("Button"))
        library.visit(.studio(.dots))
        #expect(library.recents == [.studio(.dots), .component("Button")])
        for studio in PlaygroundStudio.allCases { library.visit(.studio(studio)) }
        library.visit(.component("Gauge"))
        #expect(library.recents.count == PlaygroundLibrary.recentLimit)
        #expect(library.recents.first == .component("Gauge"))
        #expect(PlaygroundShortcut.studio(.data).id != PlaygroundShortcut.component("data").id)
    }

    @Test("Home search suggests prefix matches first and ignores empty queries")
    func suggestions() {
        let names = ["Button group", "Icon button", "Button", "Badge"]
        #expect(PlaygroundComponentSearch.suggestions(for: "button", in: names) == ["Button group", "Button", "Icon button"])
        #expect(PlaygroundComponentSearch.suggestions(for: "  ", in: names).isEmpty)
        #expect(PlaygroundComponentSearch.suggestions(for: "b", in: names, limit: 2).count == 2)
        #expect(PlaygroundComponentSearch.suggestions(for: "icon-button", in: names) == ["Icon button"])
        let long = String(repeating: "a", count: 20_000)
        #expect(PlaygroundComponentSearch.suggestions(for: long, in: PlaygroundCatalog.componentNames).isEmpty)
    }

    @Test("the live data feed is deterministic, bounded, and keeps a fixed window")
    func liveData() {
        #expect(PlaygroundLiveData.seed.count == PlaygroundLiveData.capacity)
        #expect(PlaygroundLiveData.seed.allSatisfy { (8...98).contains($0) })
        #expect(PlaygroundLiveData.next(after: 50, tick: 3) == PlaygroundLiveData.next(after: 50, tick: 3))
        #expect(PlaygroundLiveData.next(after: 98, tick: 1) <= 98)
        #expect(PlaygroundLiveData.next(after: 8, tick: 4) >= 8)
        let appended = PlaygroundLiveData.append(42, to: PlaygroundLiveData.seed)
        #expect(appended.count == PlaygroundLiveData.capacity)
        #expect(appended.last == 42)
        #expect(PlaygroundLiveData.tone(for: 90, threshold: 85) == .danger)
        #expect(PlaygroundLiveData.tone(for: 75, threshold: 85) == .warning)
        #expect(PlaygroundLiveData.tone(for: 40, threshold: 85) == .success)
    }

    @Test("photo edit presets differ from the original")
    func photoPresets() {
        #expect(PlaygroundPhotoEdit.original.isOriginal)
        #expect(!PlaygroundPhotoEdit.vivid.isOriginal)
        #expect(PlaygroundPhotoEdit.soft != PlaygroundPhotoEdit.vivid)
    }
}

@Test("Page width uses the space remaining after the native sidebar")
func availableContentWidth() {
    #expect(playgroundContentWidth(availableWidth: 520, sizeClass: .regular) == 520 - LumenSpacing.xl * 2)
    #expect(playgroundContentWidth(availableWidth: 390, sizeClass: .compact) == 390 - LumenSpacing.lg * 2)
    #expect(playgroundContentWidth(availableWidth: 2000, sizeClass: .regular) == playgroundPageMaximumWidth)
    #expect(playgroundContentWidth(availableWidth: 0, sizeClass: .regular) == 0)
}
