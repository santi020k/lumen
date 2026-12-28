// cspell:words Galería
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
