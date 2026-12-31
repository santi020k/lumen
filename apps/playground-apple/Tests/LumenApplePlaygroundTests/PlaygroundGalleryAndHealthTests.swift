// cspell:words Galería Selección Campos Acciones componentes componente promedio detrás Formularios más grande bajo
@testable import LumenApplePlayground
import LumenUI
import Testing

@Suite("Catalog categories")
struct PlaygroundLiveCategoryTests {
    @Test("live categories come from the generated catalog, not a fixed count")
    func liveCategoriesMatchCatalog() {
        let live = PlaygroundCatalog.liveCategories
        #expect(!live.contains(.all))
        #expect(live == PlaygroundCatalog.categories.map(\.category).filter { PlaygroundCatalog.count(in: $0) > 0 })
        #expect(live.reduce(0) { $0 + PlaygroundCatalog.count(in: $1) } == PlaygroundCatalog.componentNames.count)
    }
}

@Suite("Health dashboard summary")
struct PlaygroundHealthSummaryTests {
    private let sample = PlaygroundHealthSummary(entries: [
        .init(category: .forms, count: 40),
        .init(category: .actions, count: 20),
        .init(category: .ai, count: 10),
        .init(category: .navigation, count: 10)
    ])

    @Test("the catalog summary counts every entry across live categories")
    func catalogSummary() {
        let summary = PlaygroundHealthSummary.catalog
        #expect(summary.total == PlaygroundCatalog.componentNames.count)
        #expect(summary.categoryCount == PlaygroundCatalog.liveCategories.count)
        #expect(summary.chartSeries.first?.data.count == summary.categoryCount)
    }

    @Test("featured and compact metrics derive from the entries")
    func metrics() {
        #expect(sample.total == 80)
        #expect(sample.categoryCount == 4)
        #expect(sample.average == 20)
        #expect(sample.largest?.category == .forms)
        #expect(sample.smallest?.count == 10)
    }

    @Test("comparison reports share, average difference, and gap to the largest")
    func comparison() {
        #expect(sample.share(of: .forms) == 50)
        #expect(sample.share(of: .navigation) == 13)
        #expect(sample.differenceFromAverage(.forms) == 20)
        #expect(sample.differenceFromAverage(.actions) == 0)
        #expect(sample.differenceFromAverage(.ai) == -10)
        #expect(sample.gapToLargest(.forms) == 0)
        #expect(sample.gapToLargest(.actions) == 20)
        #expect(sample.relativeSize(of: .actions) == 50)
        #expect(sample.share(of: .data) == 0)
    }

    @Test("chart selection and category selection map to each other")
    func selectionRoundTrip() {
        for entry in sample.entries {
            #expect(sample.category(for: sample.selection(for: entry.category)) == entry.category)
        }
        #expect(sample.selection(for: .data) == nil)
        #expect(sample.category(for: nil) == nil)
        #expect(sample.category(for: LumenChartSelection(seriesID: "components", x: .number(3))) == nil)
    }

    @Test("ranking puts the largest category first and keeps catalog order for ties")
    func ranking() {
        let summary = PlaygroundHealthSummary(entries: [
            .init(category: .ai, count: 10),
            .init(category: .forms, count: 40),
            .init(category: .navigation, count: 10),
            .init(category: .actions, count: 20)
        ])
        #expect(summary.rankedEntries.map(\.category) == [.forms, .actions, .ai, .navigation])
        #expect(summary.rank(of: .forms) == 1)
        #expect(summary.rank(of: .navigation) == 4)
        #expect(summary.rank(of: .data) == nil)
        #expect(summary.entries.map(\.category) == [.ai, .forms, .navigation, .actions])
    }

    @Test("average differences keep one decimal place")
    func decimalDifferences() {
        let summary = PlaygroundHealthSummary(entries: [
            .init(category: .forms, count: 7),
            .init(category: .actions, count: 4),
            .init(category: .ai, count: 4)
        ])
        #expect(summary.average == 5)
        let uneven = PlaygroundHealthSummary(entries: [
            .init(category: .forms, count: 8),
            .init(category: .actions, count: 3),
            .init(category: .ai, count: 3)
        ])
        #expect(uneven.average == 4.7)
        #expect(uneven.differenceFromAverage(.forms) == 3.3)
        #expect(uneven.differenceFromAverage(.ai) == -1.7)
    }

    @Test("comparison copy carries units and names the largest category")
    func comparisonCopy() {
        #expect(sample.leader?.category == .forms)
        #expect(sample.averageComparison(.forms, locale: .english) == "20 components above the average of 20")
        #expect(sample.averageComparison(.actions, locale: .english) == "At the average of 20")
        #expect(sample.averageComparison(.ai, locale: .spanish) == "10 componentes bajo el promedio de 20")
        #expect(sample.leaderComparison(.forms, locale: .english) == "Largest category")
        #expect(sample.leaderComparison(.actions, locale: .english) == "20 components behind Forms, the largest")
        #expect(sample.leaderComparison(.ai, locale: .spanish) == "30 componentes detrás de Formularios, la más grande")
        #expect(sample.leaderComparison(.data, locale: .english).isEmpty)
        #expect(PlaygroundHealthSummary.components(1, locale: .english) == "1 component")
        #expect(PlaygroundHealthSummary.components(1, locale: .spanish) == "1 componente")
        let tied = PlaygroundHealthSummary(entries: [.init(category: .forms, count: 5), .init(category: .ai, count: 5)])
        #expect(tied.leaderComparison(.ai, locale: .english) == "Tied with Forms, the largest")
    }

    @Test("an empty summary stays at zero instead of dividing by zero")
    func emptySummary() {
        let empty = PlaygroundHealthSummary(entries: [])
        #expect(empty.total == 0)
        #expect(empty.average == 0)
        #expect(empty.largest == nil)
        #expect(empty.share(of: .forms) == 0)
        #expect(empty.relativeSize(of: .forms) == 0)
    }
}

@Suite("Component gallery")
struct PlaygroundGalleryTests {
    @Test("every live sample names a catalog entry")
    func liveSamplesExist() {
        for name in PlaygroundGallery.liveSamples {
            #expect(PlaygroundCatalog.componentNames.contains(name), "\(name) is not in the catalog")
        }
        #expect(Set(PlaygroundGallery.liveSamples).count == PlaygroundGallery.liveSamples.count)
    }

    @Test("sections keep every visible name once, grouped by category with live samples first")
    func sections() {
        let names = PlaygroundCatalog.componentNames
        let sections = PlaygroundGallery.sections(for: names)
        #expect(sections.flatMap(\.names).sorted() == names.sorted())
        #expect(sections.map(\.category) == PlaygroundCatalog.liveCategories)
        for section in sections {
            let live = section.names.prefix { PlaygroundGallery.hasLiveSample($0) }
            #expect(section.names.dropFirst(live.count).allSatisfy { !PlaygroundGallery.hasLiveSample($0) })
            #expect(section.names.allSatisfy { PlaygroundCatalog.category(for: $0) == section.category })
        }
    }

    @Test("appearance selectors have live samples")
    func controlSamples() {
        for name in ["Checkbox", "Radio group", "Tabs", "Segmented control", "Toggle",
                     "Toggle group", "Rating", "Slider", "Text field"] {
            #expect(PlaygroundGallery.hasLiveSample(name))
        }
    }

    @Test("every style list starts with the component's own look and never repeats it")
    func styleLists() {
        // The look each component draws with no appearance.
        let firstAppearance: [String: String] = [
            "Checkbox": LumenCheckboxAppearance.solid.rawValue,
            "Radio group": LumenRadioGroupAppearance.ring.rawValue,
            "Tabs": LumenTabsAppearance.track.rawValue,
            "Toggle": LumenToggleAppearance.standard.rawValue,
            "Toggle group": LumenToggleGroupAppearance.connected.rawValue,
            "Slider": LumenSliderAppearance.continuous.rawValue,
            "Rating": LumenRatingAppearance.stars.rawValue,
            "Text field": LumenTextFieldAppearance.outlined.rawValue,
            "Segmented control": PlaygroundGalleryStyle.standard.id
        ]
        for name in PlaygroundGallery.liveSamples {
            let styles = PlaygroundGallery.styles(for: name)
            guard !styles.isEmpty else { continue }
            #expect(styles.first?.id == firstAppearance[name], "\(name) doesn't start with its default look")
            #expect(Set(styles.map(\.id)).count == styles.count, "\(name) repeats a style")
            #expect(styles.allSatisfy { !$0.english.isEmpty && !$0.spanish.isEmpty })
            if name != "Segmented control" {
                #expect(!styles.contains(.standard), "\(name) lists Default beside the same first look")
            }
        }
        #expect(PlaygroundGallery.styles(for: "Badge").isEmpty)
    }

    @Test("Compare styles opens the next distinct look and wraps")
    func comparisonStyle() {
        let checkbox = PlaygroundGallery.styles(for: "Checkbox")
        let next = PlaygroundGallery.comparisonStyle(for: 0, count: checkbox.count)
        #expect(checkbox[0].id == "solid")
        #expect(checkbox[next].id == "tinted")
        #expect(PlaygroundGallery.comparisonStyle(for: checkbox.count - 1, count: checkbox.count) == 0)
        #expect(PlaygroundGallery.comparisonStyle(for: 40, count: 3) == 1)
        #expect(PlaygroundGallery.comparisonStyle(for: 0, count: 1) == 0)
        for name in PlaygroundGallery.liveSamples {
            let styles = PlaygroundGallery.styles(for: name)
            guard styles.count > 1 else { continue }
            for index in styles.indices {
                #expect(PlaygroundGallery.comparisonStyle(for: index, count: styles.count) != index)
            }
        }
    }

    @Test("Tabs and Segmented control share Day, Week and Month with a calendar month icon")
    func rangeOptions() {
        #expect(PlaygroundGallery.rangeValues == ["day", "week", "month"])
        #expect(PlaygroundGallery.rangeIcon("month").rawValue == "calendar-days")
        #expect(Set(PlaygroundGallery.rangeValues.map { PlaygroundGallery.rangeIcon($0).rawValue }).count == 3)
    }

    @Test("percentages follow the chosen language")
    func percentages() {
        #expect(PlaygroundGallery.percent(60, locale: .english) == "60%")
        #expect(PlaygroundGallery.percent(60, locale: .spanish).hasPrefix("60"))
        #expect(PlaygroundGallery.percent(60, locale: .spanish).hasSuffix("%"))
    }

    @Test("style lists expose every cross-platform appearance and the SwiftUI variants")
    func styleCoverage() {
        func ids(_ name: String) -> Set<String> { Set(PlaygroundGallery.styles(for: name).map(\.id)) }
        #expect(Set(LumenCheckboxAppearance.allCases.map(\.rawValue)).isSubset(of: ids("Checkbox")))
        #expect(ids("Checkbox").isSuperset(of: ["rounded", "circular", "card", "row"]))
        #expect(Set(LumenRadioGroupAppearance.allCases.map(\.rawValue)).isSubset(of: ids("Radio group")))
        #expect(ids("Radio group").isSuperset(of: ["icons", "horizontal", "tiles"]))
        #expect(Set(LumenTabsAppearance.allCases.map(\.rawValue)).isSubset(of: ids("Tabs")))
        #expect(ids("Tabs").isSuperset(of: ["icon", "iconAndTitle", "badge", "fullWidth"]))
        #expect(Set(LumenSegmentedControlAppearance.allCases.map(\.rawValue)).isSubset(of: ids("Segmented control")))
        #expect(Set(LumenToggleAppearance.allCases.map(\.rawValue)).isSubset(of: ids("Toggle")))
        #expect(Set(LumenToggleGroupAppearance.allCases.map(\.rawValue)).isSubset(of: ids("Toggle group")))
        #expect(Set(LumenSliderAppearance.allCases.map(\.rawValue)).isSubset(of: ids("Slider")))
        #expect(Set(LumenRatingAppearance.allCases.map(\.rawValue)).isSubset(of: ids("Rating")))
        #expect(Set(LumenTextFieldAppearance.allCases.map(\.rawValue)).isSubset(of: ids("Text field")))
        // The persistent label is a switch that combines with every field style, not a style.
        #expect(!ids("Text field").contains("persistentLabel"))
    }

    @Test("the style position reads in both languages and clamps")
    func stylePosition() {
        #expect(PlaygroundGallery.position(1, of: 9, locale: .english) == "2 of 9")
        #expect(PlaygroundGallery.position(1, of: 9, locale: .spanish) == "2 de 9")
        #expect(PlaygroundGallery.position(20, of: 4, locale: .english) == "4 of 4")
        #expect(PlaygroundGallery.position(-1, of: 4, locale: .english) == "1 of 4")
    }

    @Test("a card's sample state reports changes and resets to the initial state")
    func sampleState() {
        var state = PlaygroundGallerySampleState.initial
        #expect(!state.isModified)
        state.style = 2
        state.rating = 1
        #expect(state.isModified)
        state = .initial
        #expect(!state.isModified)
        #expect(state.isOn && !state.secondaryOn, "the Toggle sample shows one switch on and one off")
        #expect(!state.persistentLabel)
        state.persistentLabel = true
        state.style = 1
        #expect(state.isModified)
        state = .initial
        #expect(!state.persistentLabel)
    }

    @Test("the compare panel offers three sets with Spanish titles")
    func comparisonSets() {
        #expect(PlaygroundGalleryComparison.allCases.count == 3)
        #expect(PlaygroundGalleryComparison.allCases.map { $0.title(.spanish) } == ["Selección", "Campos", "Acciones"])
    }

    @Test("a filtered search keeps only matching sections")
    func filteredSections() {
        let sections = PlaygroundGallery.sections(for: ["Toggle", "Button"])
        #expect(sections.map(\.category) == [.actions, .forms])
        #expect(PlaygroundGallery.sections(for: []).isEmpty)
    }

    @Test("browse mode defaults to the list and toggles between the two modes")
    func browseMode() {
        #expect(PlaygroundCatalogBrowseMode.allCases == [.list, .gallery])
        #expect(PlaygroundCatalogBrowseMode.list.toggled == .gallery)
        #expect(PlaygroundCatalogBrowseMode.gallery.toggled == .list)
        #expect(PlaygroundCatalogBrowseMode.gallery.title(.spanish) == "Galería")
    }
}
