// cspell:words Galería Selección Campos Acciones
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

    @Test("every style list starts with the default look and has unique ids")
    func styleLists() {
        for name in PlaygroundGallery.liveSamples {
            let styles = PlaygroundGallery.styles(for: name)
            guard !styles.isEmpty else { continue }
            #expect(styles.first == .standard, "\(name) doesn't start with the default")
            #expect(Set(styles.map(\.id)).count == styles.count, "\(name) repeats a style")
            #expect(styles.allSatisfy { !$0.english.isEmpty && !$0.spanish.isEmpty })
        }
        #expect(PlaygroundGallery.styles(for: "Badge").isEmpty)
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
        #expect(ids("Text field").contains("persistentLabel"))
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
