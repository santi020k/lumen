// cspell:words Puesto Empata componente
// cspell:words Componentes categorías categoría Promedio Distribución Toca compararla Proporción Muestra comparación Comparación elegida frente catálogo promedio sobre bajo detrás más grande Categoría componentes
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

    /// Entries largest first; ties keep catalog order, so the ranking is stable.
    var rankedEntries: [Entry] {
        entries.enumerated()
            .sorted { $0.element.count != $1.element.count ? $0.element.count > $1.element.count : $0.offset < $1.offset }
            .map(\.element)
    }

    /// The 1-based rank of a category in `rankedEntries`, nil when it holds no entries.
    func rank(of category: PlaygroundComponentCategory) -> Int? {
        rankedEntries.firstIndex { $0.category == category }.map { $0 + 1 }
    }

    /// Entries above (positive) or below (negative) the per-category average, to one decimal
    /// place, so a category 1.4 above a decimal average isn't reported as 1.
    func differenceFromAverage(_ category: PlaygroundComponentCategory) -> Double {
        guard let entry = entry(for: category) else { return 0 }
        return ((Double(entry.count) - average) * 10).rounded() / 10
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

    /// The category the comparison measures against: the first ranked entry.
    var leader: Entry? { rankedEntries.first }

    /// "1 component" or "12.5 components", with a locale-formatted amount.
    static func components(_ amount: Double, locale: PlaygroundRuntimeLocale) -> String {
        let number = amount.formatted(.number.precision(.fractionLength(0...1)).locale(locale.formattingLocale))
        return amount == 1
            ? locale.text("\(number) component", "\(number) componente")
            : locale.text("\(number) components", "\(number) componentes")
    }

    /// How a category sits against the per-category average, with units and the average itself.
    func averageComparison(_ category: PlaygroundComponentCategory, locale: PlaygroundRuntimeLocale) -> String {
        let difference = differenceFromAverage(category)
        let average = average.formatted(.number.precision(.fractionLength(0...1)).locale(locale.formattingLocale))
        let amount = Self.components(abs(difference), locale: locale)
        if difference == 0 {
            return locale.text("At the average of \(average)", "En el promedio de \(average)")
        }
        return difference > 0
            ? locale.text("\(amount) above the average of \(average)", "\(amount) sobre el promedio de \(average)")
            : locale.text("\(amount) below the average of \(average)", "\(amount) bajo el promedio de \(average)")
    }

    /// How a category sits against the largest one, naming that leader.
    func leaderComparison(_ category: PlaygroundComponentCategory, locale: PlaygroundRuntimeLocale) -> String {
        guard let leader, entry(for: category) != nil else { return "" }
        let name = leader.category.localizedTitle(locale)
        if leader.category == category {
            return locale.text("Largest category", "Categoría más grande")
        }
        let gap = gapToLargest(category)
        if gap == 0 {
            return locale.text("Tied with \(name), the largest", "Empata con \(name), la más grande")
        }
        let amount = Self.components(Double(gap), locale: locale)
        return locale.text("\(amount) behind \(name), the largest", "\(amount) detrás de \(name), la más grande")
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

/// The Health pattern: one adaptive summary of the catalog with the chosen category's comparison
/// beside it, then a touch-selectable distribution of horizontal bars with full category names.
/// The comparison stays compact and above the bars, so the distribution starts on the first screen.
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
            overview
            distribution
        }
        .accessibilityElement(children: .contain)
        .accessibilityIdentifier("health-dashboard")
    }

    // MARK: Summary

    /// The summary and comparison share a row when both fit at a readable width, and stack with a
    /// small gap otherwise, so neither pushes the distribution far down.
    @ViewBuilder
    private var overview: some View {
        if dynamicTypeSize.isAccessibilitySize {
            stackedOverview
        } else {
            ViewThatFits(in: .horizontal) {
                HStack(alignment: .top, spacing: LumenSpacing.md) {
                    catalogSummary.frame(minWidth: 300, maxHeight: .infinity, alignment: .top)
                    categoryDetail.frame(minWidth: 300, maxHeight: .infinity, alignment: .top)
                }
                .fixedSize(horizontal: false, vertical: true)
                stackedOverview
            }
        }
    }

    private var stackedOverview: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.sm) {
            catalogSummary
            categoryDetail
        }
    }

    /// Total, categories and average in one card: a row on phones and tablets, a stack at
    /// accessibility text sizes so values never truncate.
    private var catalogSummary: some View {
        let stacked = dynamicTypeSize >= .xxLarge
        let layout = stacked
            ? AnyLayout(VStackLayout(alignment: .leading, spacing: LumenSpacing.md))
            : AnyLayout(HStackLayout(alignment: .top, spacing: LumenSpacing.md))
        let average = summary.average.formatted(
            .number.precision(.fractionLength(0...1)).locale(locale.formattingLocale)
        )
        return LumenCard(padding: .md, radius: .lg) {
            layout {
                summaryItem(icon: .blocks, value: String(summary.total),
                            label: locale.text("Components", "Componentes"), tint: theme.colors.brand)
                    .accessibilityIdentifier("health-featured-metric")
                summaryItem(icon: .tags, value: String(summary.categoryCount),
                            label: locale.text("Categories", "Categorías"), tint: theme.colors.accent)
                    .accessibilityIdentifier("health-metric-categories")
                summaryItem(icon: .chartColumn, value: average,
                            label: locale.text("Average per category", "Promedio por categoría"),
                            tint: theme.colors.inkSoft)
                    .accessibilityIdentifier("health-metric-average")
            }
        }
        .accessibilityElement(children: .contain)
        .accessibilityIdentifier("health-summary")
    }

    private func summaryItem(icon: LumenIconName, value: String, label: String, tint: Color) -> some View {
        VStack(alignment: .leading, spacing: LumenSpacing.xs) {
            HStack(spacing: LumenSpacing.xs) {
                LumenIcon(name: icon, size: .sm, color: tint)
                    .accessibilityHidden(true)
                LumenText(.verbatim(value), variant: .title)
                    .monospacedDigit()
            }
            LumenText(.verbatim(label), variant: .caption, tone: .muted)
                .fixedSize(horizontal: false, vertical: true)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: label))
        .accessibilityValue(Text(verbatim: value))
    }

    // MARK: Distribution

    /// Horizontal bars keep every full category name readable, unlike a crowded x-axis; the
    /// selected category's count and share sit beside the section title.
    private var distribution: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.md) {
            LumenSectionHeader(
                .verbatim(locale.text("Distribution", "Distribución")),
                subtitle: .verbatim(locale.text("Tap a category to compare it.", "Toca una categoría para compararla."))
            ) {
                selectedBadge
            }
            LumenCard(padding: .sm, radius: .lg) {
                VStack(spacing: LumenSpacing.xs) {
                    ForEach(summary.rankedEntries) { entry in
                        categoryRow(entry)
                    }
                }
            }
        }
        .accessibilityIdentifier("health-distribution")
    }

    @ViewBuilder
    private var selectedBadge: some View {
        if let category = selectedCategory, let entry = summary.entry(for: category) {
            let share = summary.share(of: category)
            LumenBadge(.verbatim(locale.text("\(category.localizedTitle(locale)) · \(entry.count) · \(share)%",
                                             "\(category.localizedTitle(locale)) · \(entry.count) · \(share) %")),
                       tone: .accent, variant: .solid)
                .accessory { LumenIcon(name: category.showcaseIcon, size: .sm) }
                .monospacedDigit()
                .accessibilityLabel(Text(verbatim: locale.text(
                    "\(category.localizedTitle(locale)): \(entry.count) components, \(share)% of the catalog",
                    "\(category.localizedTitle(locale)): \(entry.count) componentes, \(share) % del catálogo"
                )))
                .accessibilityIdentifier("health-selected-summary")
        }
    }

    private func categoryRow(_ entry: PlaygroundHealthSummary.Entry) -> some View {
        let title = entry.category.localizedTitle(locale)
        let selected = selectedCategory == entry.category
        let rank = summary.rank(of: entry.category) ?? 0
        return LumenListRow(isSelected: selected, action: { selectedCategory = entry.category }) {
            HStack(spacing: LumenSpacing.xs) {
                LumenText(.verbatim(String(rank)), variant: .caption, tone: selected ? .default : .muted)
                    .monospacedDigit()
                    .frame(minWidth: 16, alignment: .trailing)
                LumenIcon(name: entry.category.showcaseIcon, size: .sm, color: selected ? theme.colors.accent : theme.colors.inkSoft)
                    .frame(width: 20, height: 20)
            }
            .accessibilityHidden(true)
        } content: {
            VStack(alignment: .leading, spacing: LumenSpacing.xs) {
                LumenText(.verbatim(title), variant: .label, tone: selected ? .default : .soft)
                    .fixedSize(horizontal: false, vertical: true)
                LumenProgress(value: summary.relativeSize(of: entry.category),
                              label: .verbatim(locale.text("\(title) share", "Proporción de \(title)")))
                    .environment(\.lumenTheme, LumenTheme(
                        colors: theme.colors.overriding(brandAccent: selected ? theme.colors.brand : theme.colors.inkMuted),
                        scheme: theme.scheme
                    ))
                    .accessibilityHidden(true)
            }
        } trailing: {
            LumenText(.verbatim(String(entry.count)), variant: .label, tone: selected ? .default : .muted)
                .monospacedDigit()
        }
        .accessibilityLabel(Text(verbatim: "\(rank). \(title), \(entry.count)"))
        .accessibilityValue(Text(verbatim: locale.text("\(summary.share(of: entry.category))% of the catalog",
                                                       "\(summary.share(of: entry.category)) % del catálogo")))
        .accessibilityHint(Text(verbatim: locale.text("Shows this category's comparison",
                                                      "Muestra la comparación de esta categoría")))
        .accessibilityIdentifier("health-category-" + entry.category.rawValue)
    }

    // MARK: Comparison

    /// A compact card: the selected category with its count, then how it compares with the
    /// average and with the named largest category, each with units.
    @ViewBuilder
    private var categoryDetail: some View {
        if let category = selectedCategory, let entry = summary.entry(for: category) {
            LumenCard(padding: .md, radius: .lg) {
                comparison(entry)
            }
            .accessibilityIdentifier("health-category-detail")
        }
    }

    private func comparison(_ entry: PlaygroundHealthSummary.Entry) -> some View {
        let difference = summary.differenceFromAverage(entry.category)
        let rank = summary.rank(of: entry.category) ?? 0
        let title = entry.category.localizedTitle(locale)
        return VStack(alignment: .leading, spacing: LumenSpacing.xs) {
            LumenText(.verbatim(locale.text("Comparison", "Comparación")), variant: .caption, tone: .muted)
                .accessibilityAddTraits(.isHeader)
            FlowLayout(spacing: LumenSpacing.xs) {
                LumenIcon(name: entry.category.showcaseIcon, size: .sm, color: theme.colors.accent)
                    .accessibilityHidden(true)
                LumenText(.verbatim(title), variant: .label)
                    .fixedSize(horizontal: false, vertical: true)
                LumenText(.verbatim(PlaygroundHealthSummary.components(Double(entry.count), locale: locale)),
                          variant: .caption, tone: .soft)
                    .monospacedDigit()
                LumenBadge(.verbatim(locale.text("Rank \(rank) of \(summary.categoryCount)",
                                                 "Puesto \(rank) de \(summary.categoryCount)")),
                           tone: .accent)
                    .monospacedDigit()
            }
            comparisonLine(icon: difference >= 0 ? .trendingUp : .trendingDown,
                           text: summary.averageComparison(entry.category, locale: locale))
                .accessibilityIdentifier("health-comparison-average")
            comparisonLine(icon: .trophy, text: summary.leaderComparison(entry.category, locale: locale))
                .accessibilityIdentifier("health-comparison-leader")
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .accessibilityElement(children: .combine)
        .accessibilityIdentifier("health-comparison")
    }

    private func comparisonLine(icon: LumenIconName, text: String) -> some View {
        HStack(alignment: .firstTextBaseline, spacing: LumenSpacing.xs) {
            LumenIcon(name: icon, size: .sm, color: theme.colors.inkSoft)
                .accessibilityHidden(true)
            LumenText(.verbatim(text), variant: .caption, tone: .soft)
                .monospacedDigit()
                .fixedSize(horizontal: false, vertical: true)
        }
    }
}
