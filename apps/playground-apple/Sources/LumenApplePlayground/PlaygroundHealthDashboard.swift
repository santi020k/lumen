// cspell:words Ejemplos públicos categorías Entradas categoría Toca compararla Proporción Muestra comparación Comparación elegida frente catálogo promedio sobre bajo detrás más grande Categoría
import LumenIcons
import LumenUI
import SwiftUI

extension PlaygroundCatalog {
    /// Product categories that currently hold catalog entries, in catalog order. Derived from the
    /// generated catalog so counts never drift from a hand-written number.
    static var liveCategories: [PlaygroundComponentCategory] {
        categories.map(\.category).filter { $0 != .all && count(in: $0) > 0 }
    }
}

/// Factual catalog distribution for the Health dashboard, computed from the live catalog.
struct PlaygroundHealthSummary: Equatable {
    struct Entry: Equatable, Identifiable {
        let category: PlaygroundComponentCategory
        let count: Int
        var id: String { category.rawValue }
    }

    let entries: [Entry]

    init(entries: [Entry]) {
        self.entries = entries
    }

    /// The live catalog summary.
    static var catalog: PlaygroundHealthSummary {
        PlaygroundHealthSummary(entries: PlaygroundCatalog.liveCategories.map {
            Entry(category: $0, count: PlaygroundCatalog.count(in: $0))
        })
    }

    var total: Int { entries.reduce(0) { $0 + $1.count } }
    var categoryCount: Int { entries.count }
    var largest: Entry? { entries.max { $0.count < $1.count } }
    var smallest: Entry? { entries.min { $0.count < $1.count } }

    /// The mean entries per category, rounded to one decimal place.
    var average: Double {
        guard !entries.isEmpty else { return 0 }
        return (Double(total) / Double(entries.count) * 10).rounded() / 10
    }

    func entry(for category: PlaygroundComponentCategory) -> Entry? {
        entries.first { $0.category == category }
    }

    /// Whole-number share of the catalog, 0 when the catalog is empty.
    func share(of category: PlaygroundComponentCategory) -> Int {
        guard total > 0, let entry = entry(for: category) else { return 0 }
        return Int((Double(entry.count) / Double(total) * 100).rounded())
    }

    /// Entries above (positive) or below (negative) the per-category average, rounded.
    func differenceFromAverage(_ category: PlaygroundComponentCategory) -> Int {
        guard let entry = entry(for: category) else { return 0 }
        return Int((Double(entry.count) - average).rounded())
    }

    /// Entries behind the largest category; 0 for the largest itself.
    func gapToLargest(_ category: PlaygroundComponentCategory) -> Int {
        guard let entry = entry(for: category), let largest else { return 0 }
        return largest.count - entry.count
    }

    /// Size relative to the largest category, 0–100, for in-row bars.
    func relativeSize(of category: PlaygroundComponentCategory) -> Double {
        guard let entry = entry(for: category), let largest, largest.count > 0 else { return 0 }
        return Double(entry.count) / Double(largest.count) * 100
    }

    /// A chart selection that maps back to a category, and the reverse.
    func category(for selection: LumenChartSelection?) -> PlaygroundComponentCategory? {
        guard case .category(let title)? = selection?.x else { return nil }
        return entries.first { $0.category.title == title }?.category
    }

    func selection(for category: PlaygroundComponentCategory?) -> LumenChartSelection? {
        guard let category, entry(for: category) != nil else { return nil }
        return LumenChartSelection(seriesID: "components", x: .category(category.title))
    }

    var chartSeries: [LumenChartSeries] {
        [LumenChartSeries(
            id: "components",
            label: "Components",
            data: entries.map {
                LumenChartDatum(id: $0.category.rawValue, x: .category($0.category.title), y: Double($0.count))
            },
            tone: .brand,
            mark: .bar
        )]
    }
}

/// The Health pattern: one featured metric, compact adaptive metrics, and a touch-selectable
/// category breakdown whose detail compares the chosen category with the rest of the catalog.
/// Wide layouts place the category list and its detail side by side.
struct PlaygroundHealthDashboard: View {
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    @Environment(\.lumenTheme) private var theme
    @Environment(\.playgroundLocale) private var locale
    @State private var selectedCategory: PlaygroundComponentCategory?

    let summary: PlaygroundHealthSummary

    init(summary: PlaygroundHealthSummary = .catalog) {
        self.summary = summary
        _selectedCategory = State(initialValue: summary.largest?.category)
    }

    var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.xl) {
            featuredMetric
            compactMetrics
            AdaptiveColumns {
                categoryDetail
            } secondary: {
                categoryList
            }
        }
        .accessibilityElement(children: .contain)
        .accessibilityIdentifier("health-dashboard")
    }

    private var featuredMetric: some View {
        LumenCard(variant: .accent, padding: .lg, radius: .lg) {
            VStack(alignment: .leading, spacing: LumenSpacing.md) {
                LumenStat(
                    "Components",
                    value: String(summary.total),
                    detail: LocalizedStringKey(locale.text(
                        "Public examples across \(summary.categoryCount) categories",
                        "Ejemplos públicos en \(summary.categoryCount) categorías"
                    )),
                    icon: .blocks,
                    tone: .brand
                )
            }
        }
        .accessibilityIdentifier("health-featured-metric")
    }

    private var compactMetrics: some View {
        LazyVGrid(columns: metricColumns, alignment: .leading, spacing: LumenSpacing.md) {
            LumenStat(
                "Categories",
                value: String(summary.categoryCount),
                density: .compact,
                icon: .tags,
                tone: .accent
            )
            .accessibilityIdentifier("health-metric-categories")
            LumenStat(
                "Average",
                value: summary.average.formatted(.number.precision(.fractionLength(0...1))),
                detail: "Entries per category",
                density: .compact,
                icon: .chartColumn,
                tone: .neutral
            )
        }
    }

    private var metricColumns: [GridItem] {
        let minimum: CGFloat = dynamicTypeSize.isAccessibilitySize ? 260 : 150
        return [GridItem(.adaptive(minimum: minimum), spacing: LumenSpacing.md, alignment: .topLeading)]
    }

    private var categoryList: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.md) {
            LumenSectionHeader(
                .verbatim(locale.text("By category", "Por categoría")),
                subtitle: .verbatim(locale.text("Tap a category to compare it.", "Toca una categoría para compararla.")),
                count: String(summary.categoryCount)
            )
            LumenCard(padding: .sm, radius: .lg) {
                VStack(spacing: LumenSpacing.xs) {
                    ForEach(summary.entries) { entry in
                        categoryRow(entry)
                    }
                }
            }
        }
    }

    private func categoryRow(_ entry: PlaygroundHealthSummary.Entry) -> some View {
        let title = entry.category.localizedTitle(locale)
        let selected = selectedCategory == entry.category
        return LumenListRow(isSelected: selected, action: { selectedCategory = entry.category }) {
            LumenIcon(name: entry.category.showcaseIcon, size: .sm, color: selected ? theme.colors.brand : theme.colors.inkSoft)
                .frame(width: 20, height: 20)
        } content: {
            VStack(alignment: .leading, spacing: LumenSpacing.xs) {
                LumenText(.verbatim(title), variant: .label)
                LumenProgress(value: summary.relativeSize(of: entry.category),
                              label: LocalizedStringKey(locale.text("\(title) share", "Proporción de \(title)")))
                    .accessibilityHidden(true)
            }
        } trailing: {
            LumenText(.verbatim(String(entry.count)), variant: .label)
                .monospacedDigit()
        }
        .accessibilityLabel(Text(verbatim: "\(title), \(entry.count)"))
        .accessibilityValue(Text(verbatim: locale.text("\(summary.share(of: entry.category))% of the catalog",
                                                       "\(summary.share(of: entry.category)) % del catálogo")))
        .accessibilityHint(Text(verbatim: locale.text("Shows this category's comparison",
                                                      "Muestra la comparación de esta categoría")))
        .accessibilityIdentifier("health-category-" + entry.category.rawValue)
    }

    @ViewBuilder
    private var categoryDetail: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.md) {
            LumenSectionHeader(
                .verbatim(locale.text("Comparison", "Comparación")),
                subtitle: .verbatim(locale.text("The selected category against the catalog.",
                                                "La categoría elegida frente al catálogo."))
            )
            LumenCard(padding: .lg, radius: .lg) {
                VStack(alignment: .leading, spacing: LumenSpacing.lg) {
                    if let category = selectedCategory, let entry = summary.entry(for: category) {
                        comparison(entry)
                    }
                    LumenBarChart(
                        label: "Components by product category",
                        series: summary.chartSeries,
                        summary: "\(summary.total) catalog entries grouped across \(summary.categoryCount) categories.",
                        showData: true,
                        selection: chartSelection,
                        height: 180
                    )
                }
            }
        }
        .accessibilityIdentifier("health-category-detail")
    }

    private func comparison(_ entry: PlaygroundHealthSummary.Entry) -> some View {
        let difference = summary.differenceFromAverage(entry.category)
        let gap = summary.gapToLargest(entry.category)
        let averageText = difference == 0
            ? locale.text("At the average", "En el promedio")
            : difference > 0
                ? locale.text("\(difference) above average", "\(difference) sobre el promedio")
                : locale.text("\(-difference) below average", "\(-difference) bajo el promedio")
        return VStack(alignment: .leading, spacing: LumenSpacing.sm) {
            HStack(alignment: .firstTextBaseline, spacing: LumenSpacing.sm) {
                LumenText(.verbatim(entry.category.localizedTitle(locale)), variant: .title)
                Spacer(minLength: LumenSpacing.sm)
                LumenBadge(.verbatim("\(summary.share(of: entry.category))%"), tone: .accent)
            }
            FlowLayout {
                LumenBadge(.verbatim(averageText), tone: difference >= 0 ? .success : .warning, variant: .outline)
                LumenBadge(.verbatim(gap == 0
                    ? locale.text("Largest category", "Categoría más grande")
                    : locale.text("\(gap) behind the largest", "\(gap) detrás de la más grande")),
                           tone: .neutral, variant: .outline)
            }
        }
        .accessibilityElement(children: .combine)
        .accessibilityIdentifier("health-comparison")
    }

    /// Chart taps select a category too, so the list, chart, and comparison stay in step.
    private var chartSelection: Binding<LumenChartSelection?> {
        Binding(
            get: { summary.selection(for: selectedCategory) },
            set: { selection in
                if let category = summary.category(for: selection) { selectedCategory = category }
            }
        )
    }
}
