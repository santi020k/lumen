// cspell:words ulp
import Foundation
import Testing
@testable import LumenUI

// Fixtures mirror packages/core/src/charts.test.ts so the Swift port stays in step with core.

private let englishUS = Locale(identifier: "en_US")

private struct ChartTickBoundsFixture: Decodable {
    struct Bounds: Decodable {
        let min: Double
        let max: Double
    }

    let name: String
    let domain: Bounds
    let count: Double
    let expected: [Double]
}

private struct ChartConformanceFixtures: Decodable {
    let tickBounds: [ChartTickBoundsFixture]
}

private func domain(_ lower: Double, _ upper: Double) -> LumenChartAxisDomain {
    LumenChartAxisDomain(lower: lower, upper: upper)
}

private func tickStep(_ ticks: [Double]) -> Double {
    ticks.count > 1 ? ticks[1] - ticks[0] : 0
}

private func isWholeStep(_ value: Double, _ step: Double) -> Bool {
    let quotient = value / step
    let floor = quotient.rounded(.down)
    let rounded = quotient - floor >= 0.5 ? floor + 1 : floor

    return abs(quotient - rounded) < 1e-6
}

private func formatTicks(_ ticks: [Double], locale: Locale = englishUS, maximumLength: Int = 5) -> [String] {
    let format = LumenChartAxisScale.tickFormatter(for: ticks, locale: locale, maximumLength: maximumLength)

    return ticks.map(format)
}

@Test func chartDataDomainsMatchCoreForEmptyFlatPositiveAndMixedValues() {
    #expect(LumenChartAxisScale.dataDomain([]) == domain(0, 1))
    #expect(LumenChartAxisScale.dataDomain([5]) == domain(0, 5))
    #expect(LumenChartAxisScale.dataDomain([5], includeZero: false) == domain(4.5, 5.5))
    #expect(LumenChartAxisScale.dataDomain([-4, 8]) == domain(-4, 8))
}

@Test func chartTicksAreDeterministicAndBounded() {
    #expect(LumenChartAxisScale.ticks(domain(0, 10), count: 3) == [0, 5, 10])
    #expect(LumenChartAxisScale.ticks(domain(0, 100), count: 101).count == 101)
    #expect(LumenChartAxisScale.ticks(domain(1e16, 1e16 + 2)) == [1e16, 1e16 + 2])
    #expect(LumenChartAxisScale.ticks(domain(2, 2.0000000000000004)) == [2, 2.0000000000000004])
    #expect(LumenChartAxisScale.ticks(domain(0, Double.leastNonzeroMagnitude * 2)) == [0, Double.leastNonzeroMagnitude * 2])
    #expect(LumenChartAxisScale.ticks(domain(0, 10), count: .nan) == [0, 2, 4, 6, 8, 10])
    #expect(LumenChartAxisScale.ticks(domain(0, 10), count: .infinity) == [0, 2, 4, 6, 8, 10])

    let capped = LumenChartAxisScale.ticks(domain(0, 10), count: 1_000_000_000)

    #expect(capped.count >= 2 && capped.count <= 4_096 * 2)
    #expect(capped.allSatisfy { $0.isFinite })
    #expect(zip(capped, capped.dropFirst()).allSatisfy { $0 < $1 })
    #expect(LumenChartAxisScale.ticks(domain(1_794_835_801_010, 1_794_835_801_020), count: 5) == [
        1_794_835_801_010, 1_794_835_801_012, 1_794_835_801_014, 1_794_835_801_016, 1_794_835_801_018, 1_794_835_801_020
    ])

    let extreme = LumenChartAxisScale.ticks(domain(1.5e308, 1.79e308), count: 5)

    #expect(extreme.allSatisfy { $0.isFinite })
    #expect(Set(extreme).count == extreme.count)
}

@Test func chartAxisDomainsRoundOutToTicks() {
    // Audited docs examples: the data maximum must never rise past the last labelled gridline.
    let cases: [(values: [Double], includeZero: Bool, expected: LumenChartAxisDomain)] = [
        ([82, 104, 97, 128, 146, 120, 168, 154, 201, 238], false, domain(50, 250)),
        ([0, 120, 205, 237, 217, 162, 148], true, domain(0, 250)),
        ([12, 13, 14, 24, 27, 31], false, domain(10, 35)),
        ([128, 146, 274, 250], true, domain(0, 300)),
        ([18_420, 9_870, 6_320, 4_210], true, domain(0, 20_000)),
        ([18, 96, 218, 302, 11], true, domain(0, 400)),
        ([-40, 120], true, domain(-50, 150)),
        ([-238, -82], false, domain(-250, -50)),
        ([12, 18, 16], false, domain(12, 18))
    ]

    for item in cases {
        let resolved = LumenChartAxisScale.axisDomain(item.values.map(Optional.some), includeZero: item.includeZero)
        let ticks = LumenChartAxisScale.ticks(resolved)

        #expect(resolved == item.expected)
        #expect(ticks.first == resolved.lower)
        #expect(ticks.last == resolved.upper)
        #expect(ticks.count >= 4 && ticks.count <= 6)
    }
}

@Test func chartTicksStayInsideExplicitBoundsAtLargeOffsets() throws {
    var root = URL(fileURLWithPath: #filePath)

    for _ in 0..<5 { root.deleteLastPathComponent() }

    let data = try Data(contentsOf: root.appendingPathComponent("charts/lumen.chart-conformance.json"))
    let fixtures = try JSONDecoder().decode(ChartConformanceFixtures.self, from: data)

    #expect(!fixtures.tickBounds.isEmpty)

    for fixture in fixtures.tickBounds {
        let extent = domain(fixture.domain.min, fixture.domain.max)
        let ticks = LumenChartAxisScale.ticks(extent, count: fixture.count)

        #expect(ticks == fixture.expected, "\(fixture.name)")
        #expect(ticks.count >= 2)
        #expect(ticks.allSatisfy { $0.isFinite && $0 >= extent.lower && $0 <= extent.upper })
        #expect(zip(ticks, ticks.dropFirst()).allSatisfy { $0 < $1 })
        #expect(Set(ticks).count == ticks.count)
        #expect(ticks == LumenChartAxisScale.ticks(extent, count: fixture.count))
    }

    #expect(LumenChartAxisScale.ticks(domain(0.1 + 0.2, 0.6)) == [0.1 + 0.2, 0.4, 0.5, 0.6])
    #expect(LumenChartAxisScale.ticks(domain(0.1, 0.3)) == [0.1, 0.15, 0.2, 0.25, 0.3])
}

@Test func chartAxisTicksPreferWholeStepsOverFractionalHalfSteps() {
    #expect(LumenChartAxisScale.ticks(LumenChartAxisScale.axisDomain([0, 95])) == [0, 25, 50, 75, 100])
    #expect(LumenChartAxisScale.ticks(LumenChartAxisScale.axisDomain([12, 18], includeZero: false)) == [12, 14, 16, 18])
    #expect(LumenChartAxisScale.ticks(LumenChartAxisScale.axisDomain([0, 0.93])) == [0, 0.2, 0.4, 0.6, 0.8, 1])
    #expect(LumenChartAxisScale.ticks(LumenChartAxisScale.axisDomain([0.1, 0.3], includeZero: false)) == [0.1, 0.15, 0.2, 0.25, 0.3])
}

@Test func chartAxisDomainsAndTicksStayConsistentForRandomExtents() {
    var seed = 7.0

    func random() -> Double {
        seed = (seed * 16_807).truncatingRemainder(dividingBy: 2_147_483_647)

        return seed / 2_147_483_647
    }

    for _ in 0..<2_000 {
        let scale = pow(10, (random() * 16 - 8).rounded(.down))
        let first = (random() - 0.3) * 1_000 * scale
        let second = first + random() * 1_000 * scale + Double.ulpOfOne * abs(first) * 64
        let resolved = LumenChartAxisScale.axisDomain([first, second], includeZero: false)
        let ticks = LumenChartAxisScale.ticks(resolved)
        let step = tickStep(ticks)

        #expect(resolved.lower <= first)
        #expect(resolved.upper >= second)
        #expect(ticks.count >= 3 && ticks.count <= 7)
        #expect(abs((ticks.first ?? 0) - resolved.lower) <= abs(step) * 1e-6)
        #expect(abs((ticks.last ?? 0) - resolved.upper) <= abs(step) * 1e-6)
        #expect(ticks.allSatisfy { isWholeStep($0, step) })
    }
}

@Test func chartAxisDomainsKeepExplicitBoundsExact() {
    #expect(LumenChartAxisScale.axisDomain([82, 238], requestedLower: 0, includeZero: false) == domain(0, 250))
    #expect(LumenChartAxisScale.axisDomain([82, 238], requestedUpper: 240, includeZero: false) == domain(50, 240))
    #expect(LumenChartAxisScale.axisDomain([82, 238], requestedLower: 7, requestedUpper: 237, includeZero: false) == domain(7, 237))
    #expect(LumenChartAxisScale.axisDomain([82, 238], requestedLower: .nan, requestedUpper: .infinity, includeZero: false) == domain(50, 250))
}

@Test func chartAxisDomainsUseReadableUnitScaleWithoutData() {
    let cases: [[Double?]] = [[], [nil, nil], [0, 0, 0], [Double.nan, Double.infinity, -Double.infinity]]

    for values in cases {
        let resolved = LumenChartAxisScale.axisDomain(values)

        #expect(resolved == domain(0, 1))
        #expect(LumenChartAxisScale.ticks(resolved) == [0, 0.2, 0.4, 0.6, 0.8, 1])
    }
}

@Test func chartAxisDomainsHandleSingleValuesHugeRangesAndExtremes() {
    #expect(LumenChartAxisScale.axisDomain([5]) == domain(0, 5))
    #expect(LumenChartAxisScale.axisDomain([50], includeZero: false) == domain(45, 55))
    #expect(LumenChartAxisScale.axisDomain([0, 9e15]) == domain(0, 1e16))

    let cases: [[Double]] = [
        [.greatestFiniteMagnitude],
        [-.greatestFiniteMagnitude, .greatestFiniteMagnitude],
        [.leastNonzeroMagnitude],
        [1e-300, 2e-300],
        [1e16, 1e16 + 2],
        [1.5e308, 1.79e308]
    ]

    for values in cases {
        let resolved = LumenChartAxisScale.axisDomain(values.map(Optional.some), includeZero: false)
        let ticks = LumenChartAxisScale.ticks(resolved)

        #expect(resolved.lower.isFinite && resolved.upper.isFinite)
        #expect(resolved.lower <= (values.min() ?? 0))
        #expect(resolved.upper >= (values.max() ?? 0))
        #expect(ticks.allSatisfy { $0.isFinite })
        #expect(Set(ticks).count == ticks.count)
    }
}

@Test func chartNiceDomainsReturnUnusableDomainsUnchanged() {
    for unusable in [
        domain(.nan, 1),
        domain(0, .infinity),
        domain(5, 5),
        domain(10, 1),
        domain(-.greatestFiniteMagnitude, .greatestFiniteMagnitude)
    ] {
        let nice = LumenChartAxisScale.niceDomain(unusable)

        #expect(nice.lower.bitPattern == unusable.lower.bitPattern)
        #expect(nice.upper.bitPattern == unusable.upper.bitPattern)
    }

    #expect(LumenChartAxisScale.niceDomain(domain(0, 238), count: .nan) == domain(0, 250))
}

@Test func chartTickLabelsGroupAndSwitchTheWholeAxisToCompactNotation() {
    #expect(formatTicks([0, 500, 1_000, 1_500]) == ["0", "500", "1,000", "1,500"])
    #expect(formatTicks([0, 5_000, 10_000, 15_000, 20_000]) == ["0", "5K", "10K", "15K", "20K"])
    #expect(formatTicks([0, 2_500, 5_000, 7_500, 10_000]) == ["0", "2.5K", "5K", "7.5K", "10K"])
    #expect(formatTicks([-20_000, 0, 20_000]) == ["-20K", "0", "20K"])
    #expect(formatTicks([0, 0.25, 0.5]) == ["0", "0.25", "0.5"])
    #expect(formatTicks([1_000_000, 1_250_000, 1_500_000]) == ["1M", "1.25M", "1.5M"])
}

@Test func chartTickLabelsLocalizeSeparatorsAndKeepLongLabelsOnRequest() {
    #expect(formatTicks([0, 1_000, 12_500.5], locale: Locale(identifier: "de_DE"), maximumLength: 10) == ["0", "1.000", "12.500,5"])
    #expect(formatTicks([0, 15_000], maximumLength: 10) == ["0", "15,000"])
    #expect(LumenChartAxisScale.tickFormatter(for: [.nan, 1_000], locale: englishUS)(1_000) == "1,000")
    #expect(formatTicks([0, 1e20]).allSatisfy { !$0.isEmpty })
    #expect(formatTicks([-0.0, 1]) == ["0", "1"])
}

@Test func chartTickLabelsKeepAConsumerFormatter() {
    let ticks: [Double] = [0, 5_000, 10_000, 15_000, 20_000]
    let automatic = LumenChartAxisScale.tickLabelFormatter(
        for: ticks, format: LumenChartLabels.english.customFormatValue, locale: englishUS
    )
    let custom = LumenChartAxisScale.tickLabelFormatter(for: ticks, format: { "\(Int($0)) ms" }, locale: englishUS)

    #expect(ticks.map(automatic) == ["0", "5K", "10K", "15K", "20K"])
    #expect(ticks.map(custom) == ["0 ms", "5000 ms", "10000 ms", "15000 ms", "20000 ms"])
}

@Test func chartTickLabelsHonorExplicitStandardFormattingEvenWhenItMatchesTheDefault() {
    let ticks: [Double] = [100_000, 200_000, 300_000]
    let labels = LumenChartLabels(formatValue: { $0.formatted() })
    let format = LumenChartAxisScale.tickLabelFormatter(
        for: ticks, format: labels.customFormatValue, locale: Locale(identifier: "de_DE")
    )

    #expect(ticks.map(format) == ticks.map { $0.formatted() })
    #expect(ticks.map(format) == ticks.map(labels.formatValue))
    let automatic = LumenChartAxisScale.tickLabelFormatter(
        for: ticks, format: LumenChartLabels(formatValue: nil).customFormatValue, locale: englishUS
    )

    #expect(ticks.map(automatic) == ["100K", "200K", "300K"])
    #expect(LumenChartLabels.english.formatValue(100_000) == Double(100_000).formatted())
}

@Test func chartValueAxesHonorPinnedLocaleFormattersThatMatchTheDefault() {
    let pinnedLocale = Locale.current
    let labels = LumenChartLabels(formatValue: { $0.formatted(.number.locale(pinnedLocale)) })
    let axis = LumenChartValueAxis(
        values: [100_000, 300_000], includeZero: false,
        format: labels.customFormatValue, locale: Locale(identifier: "de_DE")
    )

    #expect(axis.ticks.map(labels.formatValue) == axis.ticks.map { $0.formatted() })
    #expect(axis.ticks.map(axis.format) == axis.ticks.map(labels.formatValue))
    let english = LumenChartLabels(formatValue: { $0.formatted(.number.locale(Locale(identifier: "en_US"))) })
    let pinned = LumenChartValueAxis(
        values: [100_000, 300_000], includeZero: false,
        format: english.customFormatValue, locale: Locale(identifier: "de_DE")
    )

    #expect(pinned.ticks.map(pinned.format) == ["100,000", "150,000", "200,000", "250,000", "300,000"])
}

@Test func chartValueAxesFollowEachChartsZeroRule() {
    let bars = LumenChartValueAxis(values: [18_420, 9_870, 6_320, 4_210], includeZero: true, format: LumenChartLabels.english.customFormatValue, locale: englishUS)

    #expect(bars.domain == domain(0, 20_000))
    #expect(bars.ticks == [0, 5_000, 10_000, 15_000, 20_000])
    #expect(bars.ticks.map(bars.format) == ["0", "5K", "10K", "15K", "20K"])
    #expect(bars.baseline == 0)

    let line = LumenChartValueAxis(values: [82, 104, 238], includeZero: false, format: LumenChartLabels.english.customFormatValue, locale: englishUS)

    #expect(line.domain == domain(50, 250))
    #expect(line.baseline == 50)
    #expect(domain(.nan, 1).range == 0...1)
}

@Test func chartAxisValuesUseStackedTotalsAndNumericScatterCoordinates() {
    let series = [
        LumenChartSeries(id: "a", label: "A", data: [
            .init(id: "a1", x: .category("Mon"), y: 4), .init(id: "a2", x: .category("Tue"), y: -2)
        ]),
        LumenChartSeries(id: "b", label: "B", data: [
            .init(id: "b1", x: .category("Mon"), y: 3), .init(id: "b2", x: .category("Tue"), y: -5)
        ])
    ]

    #expect(lumenChartAxisValues(series, stacked: true) == [0, 7, -7, 0])
    #expect(lumenChartAxisValues(series) == [4, -2, 3, -5])
    #expect(lumenScatterNumericX(series) == nil)
    #expect(lumenScatterNumericX([
        LumenChartSeries(id: "s", label: "S", data: [.init(id: "p", x: .number(18), y: 12), .init(id: "q", x: .number(91), y: nil)])
    ]) == [18])
}

@Test func tickRowsWidenUntilUnevenLabelsNoLongerCollide() {
    let widths: [CGFloat] = [20, 20, 20]
    let even = lumenTickRowMinimumWidth(widths: widths, positions: [0, 0.5, 1], inset: 0, spacing: 8)

    // Evenly placed labels need only their side-by-side width.
    #expect(even == 76)
    #expect(!lumenTickLabelsCollide(widths: widths, positions: [0, 0.5, 1], width: even, inset: 0, spacing: 8))

    // A midpoint near one end, as on a skewed diverging heatmap scale, needs a wider row.
    let skewed = lumenTickRowMinimumWidth(widths: widths, positions: [0, 0.1, 1], inset: 0, spacing: 8)
    #expect(skewed > even)
    #expect(!lumenTickLabelsCollide(widths: widths, positions: [0, 0.1, 1], width: skewed, inset: 0, spacing: 8))
    #expect(lumenTickLabelsCollide(widths: widths, positions: [0, 0.1, 1], width: skewed - 4, inset: 0, spacing: 8))

    // Labels that share a position collide at every width, so the row falls back to fewer labels.
    #expect(lumenTickRowMinimumWidth(widths: [20, 20], positions: [0, 0], inset: 0, spacing: 8) >= 1_000_000)
    #expect(lumenTickLabelOrigins(widths: [20, 30, 20], positions: [0, 0.5, 1], width: 200, inset: 0) == [0, 85, 180])
}
