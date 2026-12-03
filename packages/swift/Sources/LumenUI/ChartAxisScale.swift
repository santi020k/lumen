// cspell:words ulp
import Foundation

/// A value-axis extent. Unlike `ClosedRange`, it can hold the unusable extents that the shared
/// algorithm returns unchanged, so callers validate it before building a range.
struct LumenChartAxisDomain: Equatable, Sendable {
    let lower: Double
    let upper: Double

    /// The extent as a range for Swift Charts, or 0...1 when it is not finite and increasing.
    var range: ClosedRange<Double> {
        lower.isFinite && upper.isFinite && lower < upper ? lower...upper : 0...1
    }
}

/// A port of the value-axis helpers in `packages/core/src/charts.ts`: `getLumenChartDomain`,
/// `getLumenChartNiceDomain`, `resolveLumenChartAxisDomain`, `getLumenChartTicks`, and
/// `createLumenChartTickFormatter`. Keep it in step with core; the tests pin core's fixtures.
enum LumenChartAxisScale {
    static let defaultTickCount = 5.0

    private static let maximumTickCount = 4_096.0
    /// Steps are 1, 2, 2.5 or 5 × 10ⁿ. A 2.5 step below 10 adds a decimal place that the
    /// neighboring 2 and 5 steps avoid, so it ranks behind them when both fit.
    private static let multipliers: [Double] = [1, 2, 2.5, 5]
    /// Characters of a tick label beyond which an axis switches to compact notation.
    private static let defaultLabelLength = 5

    private enum Mode {
        case inner
        case outer
    }

    private struct Candidate {
        let aligned: Bool
        let firstIndex: Double
        let intervals: Double
        let lastIndex: Double
        let penalty: Double
        let step: Double
    }

    // MARK: Domains

    /// The data extent, optionally including zero. Empty data uses 0–1 and a single value gains a
    /// tenth of its magnitude on each side.
    static func dataDomain(_ values: [Double?], includeZero: Bool = true) -> LumenChartAxisDomain {
        var lower = Double.infinity
        var upper = -Double.infinity

        for case let value? in values where value.isFinite {
            lower = min(lower, value)
            upper = max(upper, value)
        }

        guard lower.isFinite, upper.isFinite else { return LumenChartAxisDomain(lower: 0, upper: 1) }

        if includeZero {
            lower = min(0, lower)
            upper = max(0, upper)
        }

        if lower == upper {
            let offset = max(Double.leastNonzeroMagnitude, abs(lower == 0 ? 1 : lower) * 0.1)
            lower = max(-Double.greatestFiniteMagnitude, lower - offset)
            upper = min(Double.greatestFiniteMagnitude, upper + offset)
        }

        return LumenChartAxisDomain(lower: lower, upper: upper)
    }

    /// Extends a domain outward to the nearest nice ticks so the data never rises past the last
    /// labelled gridline. Non-finite, empty, or overflowing domains are returned unchanged.
    static func niceDomain(_ domain: LumenChartAxisDomain, count: Double = defaultTickCount) -> LumenChartAxisDomain {
        guard
            isUsable(domain),
            let best = selectCandidate(domain.lower, domain.upper, target: resolvedCount(count) - 1, mode: .outer)
        else { return domain }

        let rawLower = best.firstIndex * best.step
        let rawUpper = best.lastIndex * best.step
        let precision = tickPrecision(rawLower, rawUpper, step: best.step)
        let lower = min(domain.lower, roundedTick(rawLower, step: best.step, precision: precision))
        let upper = max(domain.upper, roundedTick(rawUpper, step: best.step, precision: precision))

        return lower.isFinite && upper.isFinite ? LumenChartAxisDomain(lower: lower, upper: upper) : domain
    }

    /// The automatic extent of a value axis: the data (and zero when requested) rounded outward to
    /// nice ticks. Finite requested bounds stay exact and only the automatic side is rounded.
    static func axisDomain(
        _ values: [Double?],
        requestedLower: Double? = nil,
        requestedUpper: Double? = nil,
        includeZero: Bool = true,
        count: Double = defaultTickCount
    ) -> LumenChartAxisDomain {
        let hasNonZeroValue = values.contains { value in value.map { $0.isFinite && $0 != 0 } ?? false }
        let automatic = hasNonZeroValue
            ? dataDomain(values, includeZero: includeZero)
            : LumenChartAxisDomain(lower: 0, upper: 1)
        let lower = requestedLower.flatMap { $0.isFinite ? $0 : nil }
        let upper = requestedUpper.flatMap { $0.isFinite ? $0 : nil }
        let merged = LumenChartAxisDomain(lower: lower ?? automatic.lower, upper: upper ?? automatic.upper)

        if (lower != nil && upper != nil) || !(merged.upper > merged.lower) { return merged }

        let nice = niceDomain(merged, count: count)

        return LumenChartAxisDomain(lower: lower ?? nice.lower, upper: upper ?? nice.upper)
    }

    // MARK: Ticks

    /// Ticks inside a domain on 1, 2, 2.5 or 5 × 10ⁿ steps. When both ends are multiples of a
    /// suitable step, as they are for `niceDomain`, the ends are ticks too.
    static func ticks(_ domain: LumenChartAxisDomain, count: Double = defaultTickCount) -> [Double] {
        let safeCount = resolvedCount(count)
        let fallback = [domain.lower, domain.upper]

        guard
            isUsable(domain),
            let best = selectCandidate(domain.lower, domain.upper, target: safeCount - 1, mode: .inner)
        else { return fallback }

        let first = best.firstIndex * best.step
        let last = best.lastIndex * best.step

        guard
            first.isFinite, last.isFinite, best.intervals.isFinite,
            best.intervals >= 1, best.intervals <= safeCount * 4
        else { return fallback }

        return collectTicks(first: first, last: last, step: best.step, intervals: best.intervals, domain: domain) ?? fallback
    }

    // MARK: Labels

    /// Formats every tick on one axis with the same rule: grouped standard notation (`1,000`,
    /// `2.5`), or compact notation (`15K`, `1.25M`) for the whole axis when the longest standard
    /// label exceeds `maximumLength` characters and compact labels are shorter and still distinct.
    static func tickFormatter(
        for ticks: [Double],
        locale: Locale = Locale(identifier: "en_US"),
        maximumLength: Int = defaultLabelLength
    ) -> (Double) -> String {
        let values = ticks.filter(\.isFinite)
        let decimals = values.reduce(0) { max($0, tickDecimals($1)) }
        let standard = FloatingPointFormatStyle<Double>(locale: locale)
            .precision(.fractionLength(0...decimals))
            .rounded(rule: .toNearestOrAwayFromZero)
        let formatStandard: (Double) -> String = { standard.format(normalizedZero($0)) }
        let standardLabels = values.map(formatStandard)
        let limit = maximumLength >= 1 ? maximumLength : defaultLabelLength
        let standardLength = standardLabels.reduce(0) { max($0, $1.count) }

        guard standardLength > limit else { return formatStandard }

        let digits = values.reduce(1) { max($0, significantDigits($1)) }
        let compact = FloatingPointFormatStyle<Double>(locale: locale)
            .notation(.compactName)
            .precision(.significantDigits(1...digits))
            .rounded(rule: .toNearestOrAwayFromZero)
        let formatCompact: (Double) -> String = { compact.format(normalizedZero($0)) }
        let compactLabels = values.map(formatCompact)
        let compactIsUsable = compactLabels.reduce(0) { max($0, $1.count) } < standardLength
            && Set(compactLabels).count == Set(standardLabels).count

        return compactIsUsable ? formatCompact : formatStandard
    }

    /// The label formatter for an axis. Every explicitly supplied consumer formatter wins;
    /// only an omitted formatter uses compact labels and the environment locale.
    static func tickLabelFormatter(
        for ticks: [Double],
        format: ((Double) -> String)? = nil,
        locale: Locale
    ) -> (Double) -> String {
        format ?? tickFormatter(for: ticks, locale: locale)
    }

    // MARK: Candidate selection

    private static func isUsable(_ domain: LumenChartAxisDomain) -> Bool {
        let span = domain.upper - domain.lower

        return domain.lower.isFinite && domain.upper.isFinite && span.isFinite && span > 0
    }

    private static func resolvedCount(_ count: Double) -> Double {
        count.isFinite ? min(maximumTickCount, max(2, roundedHalfUp(count))) : defaultTickCount
    }

    /// JavaScript `Math.round`: ties go toward positive infinity.
    private static func roundedHalfUp(_ value: Double) -> Double {
        let floor = value.rounded(.down)

        return value - floor >= 0.5 ? floor + 1 : floor
    }

    private static func stepSize(multiplier: Double, exponent: Double) -> Double {
        exponent < 0 ? multiplier / pow(10, -exponent) : multiplier * pow(10, exponent)
    }

    /// Quotients within floating-point error of an integer are treated as that integer.
    private static func isWhole(_ quotient: Double) -> Bool {
        abs(quotient - roundedHalfUp(quotient)) <= min(1e-7, max(1e-9, abs(quotient) * 16 * Double.ulpOfOne))
    }

    private static func floorQuotient(_ quotient: Double) -> Double {
        isWhole(quotient) ? roundedHalfUp(quotient) : quotient.rounded(.down)
    }

    private static func ceilQuotient(_ quotient: Double) -> Double {
        isWhole(quotient) ? roundedHalfUp(quotient) : quotient.rounded(.up)
    }

    private static func makeCandidate(
        _ lower: Double,
        _ upper: Double,
        multiplier: Double,
        exponent: Double,
        mode: Mode
    ) -> Candidate? {
        let step = stepSize(multiplier: multiplier, exponent: exponent)
        let low = lower / step
        let high = upper / step

        guard step.isFinite, step > 0, low.isFinite, high.isFinite else { return nil }

        let firstIndex = mode == .outer ? floorQuotient(low) : ceilQuotient(low)
        let lastIndex = mode == .outer ? ceilQuotient(high) : floorQuotient(high)

        return Candidate(
            aligned: isWhole(low) && isWhole(high),
            firstIndex: firstIndex,
            intervals: lastIndex - firstIndex,
            lastIndex: lastIndex,
            penalty: multiplier == 2.5 && exponent <= 0 ? 1 : 0,
            step: step
        )
    }

    private static func candidates(_ lower: Double, _ upper: Double, target: Double, mode: Mode) -> [Candidate] {
        let rough = (upper - lower) / target
        let exponent = log10(rough).rounded(.down)

        guard rough.isFinite, rough > 0, exponent.isFinite else { return [] }

        var result: [Candidate] = []

        for offset in -1...1 {
            for multiplier in multipliers {
                if let candidate = makeCandidate(
                    lower, upper, multiplier: multiplier, exponent: exponent + Double(offset), mode: mode
                ), candidate.intervals >= 1 {
                    result.append(candidate)
                }
            }
        }

        return result
    }

    private static func compareKeys(_ left: [Double], _ right: [Double]) -> Double {
        for (index, value) in left.enumerated() {
            let difference = value - (index < right.count ? right[index] : 0)

            if abs(difference) > 1e-9 { return difference }
        }

        return 0
    }

    /// Ranks steps so the ticks land within one of the requested count, prefer axis ends that are
    /// ticks, avoid needless decimals, waste little of the plot, and otherwise use the coarser step.
    private static func candidateKey(_ candidate: Candidate, span: Double, target: Double, mode: Mode) -> [Double] {
        let distance = abs(candidate.intervals - target)
        let acceptable = candidate.intervals >= max(1, target - 1) && candidate.intervals <= target + 1
        let extent = (candidate.intervals * candidate.step) / span
        let density: [Double] = [acceptable ? 0 : 1, acceptable ? 0 : distance]

        if mode == .outer { return density + [candidate.penalty, extent, distance, -candidate.step] }

        return density + [candidate.aligned ? 0 : 1, candidate.penalty, distance, -extent, -candidate.step]
    }

    private static func selectCandidate(_ lower: Double, _ upper: Double, target: Double, mode: Mode) -> Candidate? {
        let span = upper - lower
        var best: Candidate?
        var bestKey: [Double] = []

        for candidate in candidates(lower, upper, target: target, mode: mode) {
            let key = candidateKey(candidate, span: span, target: target, mode: mode)

            if best == nil || compareKeys(key, bestKey) < 0 {
                best = candidate
                bestKey = key
            }
        }

        return best
    }

    private static func collectTicks(
        first: Double, last: Double, step: Double, intervals: Double, domain: LumenChartAxisDomain
    ) -> [Double]? {
        let precision = tickPrecision(first, last, step: step)
        var ticks: [Double] = []
        var index = 0.0

        while index <= intervals {
            var tick = roundedTick(first + index * step, step: step, precision: precision)
            index += 1

            if !tick.isFinite { return nil }

            // Snap decimal arithmetic noise only relative to the step, never the domain's
            // magnitude. Other out-of-domain values cannot become axis ticks.
            if tick < domain.lower {
                if domain.lower - tick > step * 1e-9 { continue }
                tick = domain.lower
            } else if tick > domain.upper {
                if tick - domain.upper > step * 1e-9 { continue }
                tick = domain.upper
            }

            if let previous = ticks.last, tick <= previous { return nil }

            ticks.append(tick)
        }

        return ticks.count >= 2 ? ticks : nil
    }

    // MARK: Decimal rounding

    private static func tickPrecision(_ first: Double, _ last: Double, step: Double) -> Int {
        let largest = max(abs(first), abs(last), step)
        let digits = (log10(largest / step)).rounded(.up) + 2
        let bounded = digits.isFinite ? min(15, max(12, digits)) : 15

        return Int(bounded)
    }

    /// `Number(value.toPrecision(precision))`, kept only when it moves the tick by under a
    /// thousandth of a step.
    private static func roundedTick(_ rawValue: Double, step: Double, precision: Int) -> Double {
        let text = String(format: "%.\(max(0, precision - 1))e", rawValue)
        let rounded = normalizedZero(Double(text) ?? rawValue)

        return rounded.isFinite && abs(rounded - rawValue) <= step * 1e-3 ? rounded : rawValue
    }

    private static func normalizedZero(_ value: Double) -> Double {
        value == 0 ? 0 : value
    }

    /// The fifteen-significant-digit decimal form of |value|: its digits with trailing zeros
    /// removed, and the power of ten of the first digit. Linear scans keep untrusted input cheap.
    private static func decimalDigits(_ value: Double) -> (digits: [Character], exponent: Int) {
        let text = String(format: "%.14e", abs(value))
        var digits: [Character] = []
        var exponentText = ""
        var readingExponent = false

        for character in text {
            if readingExponent {
                exponentText.append(character)
            } else if character == "e" || character == "E" {
                readingExponent = true
            } else if character.isASCII, character.isNumber {
                digits.append(character)
            }
        }

        while digits.count > 1, digits.last == "0" { digits.removeLast() }

        return (digits, Int(exponentText) ?? 0)
    }

    private static func tickDecimals(_ value: Double) -> Int {
        guard value.isFinite, value != 0 else { return 0 }

        let decimal = decimalDigits(value)

        return max(0, min(20, decimal.digits.count - 1 - decimal.exponent))
    }

    private static func significantDigits(_ value: Double) -> Int {
        guard value.isFinite, value != 0 else { return 1 }

        return max(1, min(21, decimalDigits(value).digits.count))
    }
}
