import SwiftUI

// Pure models for the summary charts. They mirror the Astro `summary-charts` contract: invalid input
// fails closed, empty input is distinct from invalid input, and missing values stay distinct from zero.

/// One labeled amount for `LumenWaffleChart`, `LumenTreemap` and `LumenRadarChart`.
public struct LumenSummaryDatum: Identifiable, Sendable {
    public let id: String
    public let label: String
    public let value: Double
    public let tone: LumenChartTone?

    public init(_ label: String, value: Double, tone: LumenChartTone? = nil, id: String? = nil) {
        self.id = id ?? label
        self.label = label
        self.value = value
        self.tone = tone
    }
}

/// One category for `LumenSlopeChart`. Use `nil` for an unavailable endpoint.
public struct LumenSlopeDatum: Identifiable, Sendable {
    public let id: String
    public let label: String
    public let before: Double?
    public let after: Double?
    public let tone: LumenChartTone?

    public init(_ label: String, before: Double?, after: Double?, tone: LumenChartTone? = nil, id: String? = nil) {
        self.id = id ?? label
        self.label = label
        self.before = before
        self.after = after
        self.tone = tone
    }
}

/// A legend entry's value: a number formatted by the legend, preformatted text, or missing.
public enum LumenDataLegendValue: Sendable, Equatable {
    case number(Double)
    case text(String)
    case missing
}

public struct LumenDataLegendItem: Identifiable, Sendable {
    public let id: String
    public let label: String
    public let value: LumenDataLegendValue
    public let tone: LumenChartTone?
    /// Draws an outlined swatch for a remainder or baseline entry instead of a tone color.
    public let muted: Bool

    public init(_ label: String, value: LumenDataLegendValue, tone: LumenChartTone? = nil, muted: Bool = false, id: String? = nil) {
        self.id = id ?? label
        self.label = label
        self.value = value
        self.tone = tone
        self.muted = muted
    }

    /// A numeric entry; `nil` shows the "Not available" label.
    public init(_ label: String, value: Double?, tone: LumenChartTone? = nil, muted: Bool = false, id: String? = nil) {
        self.init(label, value: value.map(LumenDataLegendValue.number) ?? .missing, tone: tone, muted: muted, id: id)
    }

    /// A preformatted entry, such as "48 (48%)".
    public init(_ label: String, text: String, tone: LumenChartTone? = nil, muted: Bool = false, id: String? = nil) {
        self.init(label, value: .text(text), tone: tone, muted: muted, id: id)
    }
}

/// Whether a summary chart can draw its data.
enum LumenSummaryStatus: Equatable {
    case ready
    case empty
    case invalid
}

func lumenSummaryHasLabel(_ label: String) -> Bool {
    !label.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
}

/// The text a legend shows for a value. Blank strings and non-finite numbers read as missing.
func lumenDataLegendText(_ value: LumenDataLegendValue, format: (Double) -> String, notAvailable: String) -> String {
    switch value {
    case let .number(number): number.isFinite ? format(number) : notAvailable
    case let .text(text): lumenSummaryHasLabel(text) ? text : notAvailable
    case .missing: notAvailable
    }
}

/// A share from 0 to 1 as a whole or one-decimal percentage in `locale`, such as "48%" or "33.3%".
func lumenSummaryPercent(_ share: Double, locale: Locale = .autoupdatingCurrent) -> String {
    guard share.isFinite else { return "" }
    let rounded = (share * 1000).rounded() / 1000
    return rounded.formatted(.percent.precision(.fractionLength(0...1)).locale(locale))
}

// MARK: - Waffle

/// Cells in a waffle chart: a ten by ten grid where each cell is one percent.
let lumenWaffleCellCount = 100

struct LumenWaffleRow: Equatable {
    let id: String
    let label: String
    let value: Double
    let tone: LumenChartTone
    let share: Double
    let cells: Int
}

struct LumenWaffleModel: Equatable {
    let status: LumenSummaryStatus
    let total: Double
    let rows: [LumenWaffleRow]
    /// Cells left for the remainder when `total` exceeds the sum of the values.
    let unfilled: Int
    /// The amount the unfilled cells stand for.
    let remainder: Double

    static func failed(_ status: LumenSummaryStatus) -> Self {
        Self(status: status, total: 0, rows: [], unfilled: lumenWaffleCellCount, remainder: 0)
    }
}

/// Splits `count` whole units between `weights` with the largest remainder (Hamilton) method. Ties go
/// to the earlier weight. Weights must be finite and non-negative; a zero sum gives every weight zero.
func lumenAllocateLargestRemainder(_ weights: [Double], count: Int) -> [Int] {
    let units = max(0, count)
    let sum = weights.reduce(0, +)
    guard sum > 0, sum.isFinite, units > 0 else { return weights.map { _ in 0 } }
    let exact = weights.map { $0 / sum * Double(units) }
    var shares = exact.map { Int($0.rounded(.down)) }
    var remaining = units - shares.reduce(0, +)
    let order = exact.indices
        .filter { weights[$0] > 0 }
        .sorted { left, right in
            let a = exact[left] - exact[left].rounded(.down)
            let b = exact[right] - exact[right].rounded(.down)
            return a == b ? left < right : a > b
        }
    for index in order where remaining > 0 {
        shares[index] += 1
        remaining -= 1
    }
    return shares
}

func lumenWaffleModel(_ data: [LumenSummaryDatum], total requested: Double? = nil) -> LumenWaffleModel {
    guard !data.isEmpty else { return .failed(.empty) }
    guard data.allSatisfy({ lumenSummaryHasLabel($0.label) && $0.value.isFinite && $0.value >= 0 }) else { return .failed(.invalid) }
    let sum = data.reduce(0) { $0 + $1.value }
    guard sum.isFinite else { return .failed(.invalid) }
    if let requested, !(requested.isFinite && requested > 0 && requested >= sum) { return .failed(.invalid) }
    let total = requested ?? sum
    guard total > 0 else { return .failed(.empty) }
    let rest = total - sum
    let weights = data.map(\.value) + (rest > 0 ? [rest] : [])
    let cells = lumenAllocateLargestRemainder(weights, count: lumenWaffleCellCount)
    let rows = data.enumerated().map { index, datum in
        LumenWaffleRow(id: datum.id, label: datum.label, value: datum.value,
                       tone: resolvedLumenChartTone(datum.tone, index: index),
                       share: datum.value / total, cells: cells[index])
    }
    let filled = rows.reduce(0) { $0 + $1.cells }
    return LumenWaffleModel(status: .ready, total: total, rows: rows, unfilled: lumenWaffleCellCount - filled, remainder: max(0, rest))
}

// MARK: - Slope

struct LumenSlopeRow: Equatable {
    let id: String
    let label: String
    let before: Double?
    let after: Double?
    let tone: LumenChartTone
    /// Vertical positions from 0 (top) to 1 (bottom) on the shared domain, or nil without a value.
    let beforePosition: Double?
    let afterPosition: Double?
    /// `after - before`, or nil when either endpoint is missing.
    let change: Double?
}

struct LumenSlopeModel: Equatable {
    let status: LumenSummaryStatus
    let domain: ClosedRange<Double>
    let rows: [LumenSlopeRow]

    static func failed(_ status: LumenSummaryStatus) -> Self { Self(status: status, domain: 0...1, rows: []) }
}

/// One domain for both columns so the slopes compare honestly. A supplied domain must contain every
/// value; clipping would misstate the comparison.
func lumenSlopeDomain(_ values: [Double], requested: ClosedRange<Double>?) -> ClosedRange<Double>? {
    if let requested {
        guard requested.lowerBound.isFinite, requested.upperBound.isFinite, requested.lowerBound < requested.upperBound,
              (requested.upperBound - requested.lowerBound).isFinite,
              values.allSatisfy({ requested.contains($0) }) else { return nil }
        return requested
    }
    guard let low = values.min(), let high = values.max() else { return 0...1 }
    let upper = low == high ? low + (abs(low) > 0 ? abs(low) : 1) : high
    guard upper.isFinite, (upper - low).isFinite, upper > low else { return nil }
    return low...upper
}

func lumenSlopeModel(_ data: [LumenSlopeDatum], domain requested: ClosedRange<Double>? = nil) -> LumenSlopeModel {
    guard !data.isEmpty else { return .failed(.empty) }
    var values: [Double] = []
    for datum in data {
        guard lumenSummaryHasLabel(datum.label) else { return .failed(.invalid) }
        for value in [datum.before, datum.after].compactMap({ $0 }) {
            guard value.isFinite else { return .failed(.invalid) }
            values.append(value)
        }
    }
    guard let domain = lumenSlopeDomain(values, requested: requested) else { return .failed(.invalid) }
    let position = { (value: Double?) in value.map { 1 - lumenChartRatio($0, domain: domain) } }
    let rows = data.enumerated().map { index, datum in
        let change = datum.before.flatMap { before in datum.after.map { $0 - before } }
        return LumenSlopeRow(id: datum.id, label: datum.label, before: datum.before, after: datum.after,
                             tone: resolvedLumenChartTone(datum.tone, index: index),
                             beforePosition: position(datum.before), afterPosition: position(datum.after),
                             change: change.flatMap { $0.isFinite ? $0 : nil })
    }
    return LumenSlopeModel(status: values.isEmpty ? .empty : .ready, domain: domain, rows: rows)
}

// MARK: - Radar

struct LumenRadarAxis: Equatable {
    let id: String
    let label: String
    let value: Double
    /// Clamped share of the maximum, from 0 to 1.
    let ratio: Double
    /// Spoke angle in radians, starting at the top and turning clockwise.
    let angle: Double

    /// The point at `radius` times the unit spoke, around a center at the origin.
    func point(radius: Double) -> CGPoint {
        CGPoint(x: cos(angle) * radius, y: sin(angle) * radius)
    }
}

struct LumenRadarModel: Equatable {
    let valid: Bool
    let max: Double
    let axes: [LumenRadarAxis]
}

let lumenRadarRings: [Double] = [0.25, 0.5, 0.75, 1]

/// Anything but a positive finite maximum falls back to 100.
func lumenRadarMax(_ max: Double?) -> Double {
    guard let max, max.isFinite, max > 0 else { return 100 }
    return max
}

func lumenRadarAngle(_ index: Int, count: Int) -> Double {
    -Double.pi / 2 + Double(index) / Double(Swift.max(1, count)) * Double.pi * 2
}

/// Places each datum on its own spoke. A radar needs three or more finite values to draw an area.
func lumenRadarModel(_ data: [LumenSummaryDatum], max: Double? = nil) -> LumenRadarModel {
    let resolved = lumenRadarMax(max)
    guard data.count >= 3, data.allSatisfy({ $0.value.isFinite }) else { return LumenRadarModel(valid: false, max: resolved, axes: []) }
    let axes = data.enumerated().map { index, datum in
        LumenRadarAxis(id: datum.id, label: datum.label, value: datum.value,
                       ratio: Swift.min(1, Swift.max(0, datum.value / resolved)),
                       angle: lumenRadarAngle(index, count: data.count))
    }
    return LumenRadarModel(valid: true, max: resolved, axes: axes)
}

// MARK: - Treemap

/// A tile in unit coordinates of the plot, from 0 to 1 on both axes.
struct LumenTreemapTile: Equatable {
    /// Rank by value, starting at 1. The plot and the list share it.
    let key: Int
    let index: Int
    let id: String
    let label: String
    let value: Double
    let share: Double
    let tone: LumenChartTone
    let rect: CGRect
}

struct LumenTreemapLayout: Equatable {
    let status: LumenSummaryStatus
    let total: Double
    let tiles: [LumenTreemapTile]
}

/// The split index in `(start, end)` that best balances the two halves of a prefix-summed range.
func lumenTreemapSplit(_ prefix: [Double], start: Int, end: Int) -> Int {
    let base = prefix[start]
    let half = (prefix[end] - base) / 2
    var low = start + 1
    var high = end - 1
    while low < high {
        let middle = (low + high) / 2
        if prefix[middle] - base < half { low = middle + 1 } else { high = middle }
    }
    let before = low - 1
    if before > start, half - (prefix[before] - base) < prefix[low] - base - half { return before }
    return low
}

/// Lays out positive values as a flat treemap. Items sort by value and split into two groups of
/// near-equal sums along the longer side. An explicit stack and prefix sums keep it O(n log n).
/// `aspect` is the plot's width divided by its height.
func lumenTreemapLayout(_ data: [LumenSummaryDatum], aspect: Double = 1.6) -> LumenTreemapLayout {
    guard data.allSatisfy({ $0.value.isFinite && $0.value >= 0 }) else { return LumenTreemapLayout(status: .invalid, total: 0, tiles: []) }
    let items = data.enumerated()
        .filter { $0.element.value > 0 }
        .sorted { $0.element.value == $1.element.value ? $0.offset < $1.offset : $0.element.value > $1.element.value }
    var prefix: [Double] = [0]
    for item in items { prefix.append(prefix[prefix.count - 1] + item.element.value) }
    let total = prefix[prefix.count - 1]
    guard total.isFinite else { return LumenTreemapLayout(status: .invalid, total: 0, tiles: []) }
    guard !items.isEmpty, total > 0 else { return LumenTreemapLayout(status: .empty, total: 0, tiles: []) }

    let ratio = aspect.isFinite && aspect > 0 ? aspect : 1
    var tiles: [LumenTreemapTile] = []
    var stack: [(start: Int, end: Int, rect: CGRect)] = [(0, items.count, CGRect(x: 0, y: 0, width: 1, height: 1))]
    while let task = stack.popLast() {
        let (start, end, rect) = task
        if end - start == 1 {
            let item = items[start]
            tiles.append(LumenTreemapTile(key: start + 1, index: item.offset, id: item.element.id, label: item.element.label,
                                          value: item.element.value, share: item.element.value / total,
                                          tone: resolvedLumenChartTone(item.element.tone, index: start), rect: rect))
            continue
        }
        let split = lumenTreemapSplit(prefix, start: start, end: end)
        let sum = prefix[end] - prefix[start]
        // Tiny values can vanish next to a large running sum; split those groups by count instead.
        let fraction = sum > 0 ? (prefix[split] - prefix[start]) / sum : Double(split - start) / Double(end - start)
        if Double(rect.width) * ratio >= Double(rect.height) {
            let first = rect.width * fraction
            stack.append((split, end, CGRect(x: rect.minX + first, y: rect.minY, width: rect.width - first, height: rect.height)))
            stack.append((start, split, CGRect(x: rect.minX, y: rect.minY, width: first, height: rect.height)))
        } else {
            let first = rect.height * fraction
            stack.append((split, end, CGRect(x: rect.minX, y: rect.minY + first, width: rect.width, height: rect.height - first)))
            stack.append((start, split, CGRect(x: rect.minX, y: rect.minY, width: rect.width, height: first)))
        }
    }
    tiles.sort { $0.key < $1.key }
    return LumenTreemapLayout(status: .ready, total: total, tiles: tiles)
}

// MARK: - Radial readings

/// A clamped gauge or ring reading. Nil when the range or value is not finite or the range is empty.
struct LumenRadialReading: Equatable {
    let current: Double
    let range: ClosedRange<Double>
    /// Share of the range from 0 to 1.
    let fraction: Double
}

func lumenRadialReading(value: Double, range: ClosedRange<Double>) -> LumenRadialReading? {
    let span = range.upperBound - range.lowerBound
    guard value.isFinite, range.lowerBound.isFinite, range.upperBound.isFinite, span.isFinite, span > 0 else { return nil }
    let current = min(range.upperBound, max(range.lowerBound, value))
    return LumenRadialReading(current: current, range: range, fraction: (current - range.lowerBound) / span)
}

// MARK: - Metric comparison

/// Which direction of change counts as an improvement.
public enum LumenComparisonDirection: Sendable {
    case higher
    case lower
    case neutral
}

struct LumenMetricComparison: Equatable {
    /// `value - previous`, or nil when either reading or the difference is not finite.
    let change: Double?
    let tone: LumenStatTrendTone
}

func lumenMetricComparison(value: Double, previous: Double, better: LumenComparisonDirection) -> LumenMetricComparison {
    let difference = value - previous
    guard value.isFinite, previous.isFinite, difference.isFinite else { return LumenMetricComparison(change: nil, tone: .neutral) }
    guard difference != 0, better != .neutral else { return LumenMetricComparison(change: difference, tone: .neutral) }
    return LumenMetricComparison(change: difference, tone: (difference > 0) == (better == .higher) ? .success : .danger)
}
