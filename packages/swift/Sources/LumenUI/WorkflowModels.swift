import Foundation
import SwiftUI

// Pure workflow logic mirrored from @santi020k/lumen-core (character-count.ts, selection-bar.ts,
// forms.ts and content-lists.ts) so every adapter counts, normalizes and announces the same way.

// MARK: - Count copy

/// English count copy with `{count}` replaced by the locale-formatted count. An explicit zero form
/// wins at 0 and `one` is used for exactly 1; every other count uses `other`. Hosts with other plural
/// rules pass their own formatter closures to the components.
struct LumenCountTemplate: Equatable, Sendable {
    var zero: String?
    var one: String?
    var other: String

    static let token = "{count}"

    func format(_ count: Int, locale: Locale) -> String {
        let template: String
        if count == 0, let zero {
            template = zero
        } else if count == 1, let one {
            template = one
        } else {
            template = other
        }
        return template.replacingOccurrences(of: Self.token, with: count.formatted(.number.locale(locale)))
    }

    static let charactersLeft = Self(one: "{count} character left", other: "{count} characters left")
    static let charactersOver = Self(one: "{count} character over the limit", other: "{count} characters over the limit")
    static let selected = Self(other: "{count} selected")
}

// MARK: - Character count

/// The visual state of a character counter: within the limit, at or below the highest announcement
/// threshold below the limit, or over it.
enum LumenCharacterCountState: Equatable, Sendable {
    case within
    case near
    case over
}

/// A resolved character-count configuration, as `resolveLumenCharacterCountConfig` resolves it.
struct LumenCharacterCountConfiguration: Equatable, Sendable {
    static let defaultThresholds = [20, 10, 0]
    static let maximumThresholdCount = 12
    static let maximumLimit = 1_000_000_000

    /// A positive limit of at most one billion, or nil for any other value.
    let max: Int?
    /// Distinct thresholds between 0 and the maximum limit, at most 12, sorted from highest.
    let thresholds: [Int]

    init(max: Int, announceAt: [Int] = Self.defaultThresholds) {
        self.max = (1...Self.maximumLimit).contains(max) ? max : nil
        thresholds = Self.thresholds(announceAt)
    }

    static func thresholds(_ values: [Int]) -> [Int] {
        var accepted: [Int] = []
        var seen = Set<Int>()
        for value in values where (0...maximumLimit).contains(value) && !seen.contains(value) {
            seen.insert(value)
            accepted.append(value)
            if accepted.count >= maximumThresholdCount { break }
        }
        return accepted.sorted(by: >)
    }

    /// The highest threshold below the limit; at or below it the counter is near the limit.
    var nearThreshold: Int? {
        guard let max else { return nil }
        return thresholds.first { $0 < max }
    }
}

/// One counted value: grapheme clusters (`String.count`), the remaining count (negative when over)
/// and the visible text, which is empty without a valid limit.
struct LumenCharacterCountStatus: Equatable, Sendable {
    let count: Int
    let max: Int?
    let remaining: Int
    let state: LumenCharacterCountState
    let text: String

    init(_ value: String, configuration: LumenCharacterCountConfiguration,
         remainingLabel: (Int) -> String, overLabel: (Int) -> String) {
        count = value.count
        max = configuration.max
        guard let limit = configuration.max else {
            remaining = 0
            state = .within
            text = ""
            return
        }
        let left = limit - count
        remaining = left
        if left < 0 {
            state = .over
            text = overLabel(-left)
        } else {
            state = configuration.nearThreshold.map { left <= $0 } == true ? .near : .within
            text = remainingLabel(left)
        }
    }

    /// The text to announce politely for a change, as `getLumenCharacterCountAnnouncement` decides:
    /// typing past a threshold, going over the limit or coming back within it announces once. The
    /// first value, deletions, other keystrokes and a changed limit stay silent.
    static func announcement(_ configuration: LumenCharacterCountConfiguration,
                             previous: Self?, next: Self) -> String? {
        guard let previous, let limit = next.max, configuration.max == limit, previous.max == limit else { return nil }
        let wasOver = previous.state == .over
        let isOver = next.state == .over
        if wasOver != isOver { return next.text }
        if isOver { return nil }
        let crossed = configuration.thresholds.contains { threshold in
            threshold < limit && previous.remaining > threshold && next.remaining <= threshold
        }
        return crossed ? next.text : nil
    }
}

// MARK: - Form errors

/// One field's validation message. `name` identifies the field for the host, which moves focus to
/// it when the person picks the error. Set `focusable` to false for a field that cannot take focus.
public struct LumenFieldError: Equatable, Sendable {
    public let name: String
    public let message: String
    public let focusable: Bool

    public init(name: String, message: String, focusable: Bool = true) {
        self.name = name
        self.message = message
        self.focusable = focusable
    }
}

/// Normalized form errors, as `normalizeLumenFormErrors` produces them: names and messages are
/// trimmed and blank entries are dropped. A field may repeat to carry several messages. Form-level
/// messages are listed before field errors.
public struct LumenFormErrors: Equatable, Sendable {
    public let fields: [LumenFieldError]
    public let form: [String]

    public init(fields: [LumenFieldError] = [], form: [String] = []) {
        self.fields = fields.compactMap { error in
            let name = error.name.trimmingCharacters(in: .whitespacesAndNewlines)
            let message = error.message.trimmingCharacters(in: .whitespacesAndNewlines)
            guard !name.isEmpty, !message.isEmpty else { return nil }
            return LumenFieldError(name: name, message: message, focusable: error.focusable)
        }
        self.form = form.compactMap { message in
            let trimmed = message.trimmingCharacters(in: .whitespacesAndNewlines)
            return trimmed.isEmpty ? nil : trimmed
        }
    }

    public var isEmpty: Bool { fields.isEmpty && form.isEmpty }

    /// The rows an error summary lists: form messages first, then field errors in order.
    var entries: [LumenErrorSummaryEntry] {
        form.map { LumenErrorSummaryEntry(message: $0, field: nil) }
            + fields.map { LumenErrorSummaryEntry(message: $0.message, field: $0) }
    }
}

struct LumenErrorSummaryEntry: Equatable, Sendable {
    let message: String
    /// Nil for a form-level message, which has no field to focus.
    let field: LumenFieldError?

    /// Whether the entry is an action that focuses its field.
    func isActionable(hasHandler: Bool) -> Bool { hasHandler && field?.focusable == true }
}

// MARK: - Selection bar

enum LumenSelectionBarCopy {
    static let clearLabel = "Clear selection"
    static let clearedLabel = "Selection cleared"
    static let regionLabel = "Selection actions"
    /// Seconds between count announcements, as `lumenSelectionBarAnnounceDelay` (750 ms).
    static let announceDelay = 0.75

    /// A negative count is no selection.
    static func count(_ value: Int) -> Int { Swift.max(0, value) }

    /// The longest delay between announcements, which also keeps the nanosecond conversion in range.
    static let maximumDelay = 60.0

    /// A finite, nonnegative delay capped at a minute; a negative or non-finite one falls back to
    /// 750 ms, as `createLumenThrottledAnnouncer` does.
    static func delay(_ seconds: Double) -> Double {
        guard seconds.isFinite, seconds >= 0 else { return announceDelay }
        return Swift.min(seconds, maximumDelay)
    }

    /// The whole nanoseconds to sleep for a delay, after the same clamp.
    static func nanoseconds(_ seconds: Double) -> UInt64 {
        UInt64((delay(seconds) * 1_000_000_000).rounded())
    }

    /// The announcement for a count change, as `resolveLumenSelectionAnnouncement` decides.
    static func announcement(previous: Int, next: Int, countText: String, clearedLabel: String) -> String? {
        guard previous != next else { return nil }
        return next == 0 ? clearedLabel : countText
    }
}

/// A polite announcer that speaks at most once per delay; the latest queued message wins, as
/// `createLumenThrottledAnnouncer` does. The owner schedules one flush after the delay when
/// `enqueue` reports it.
struct LumenThrottledAnnouncement: Equatable, Sendable {
    private(set) var pending: String?
    private(set) var isScheduled = false

    /// Queues a message and reports whether the caller must schedule a flush.
    mutating func enqueue(_ message: String) -> Bool {
        pending = message
        guard !isScheduled else { return false }
        isScheduled = true
        return true
    }

    /// Returns the latest queued message and lets the next message schedule a new flush.
    mutating func flush() -> String? {
        let message = pending
        pending = nil
        isScheduled = false
        return message
    }

    mutating func cancel() {
        pending = nil
        isScheduled = false
    }
}

// MARK: - Steps

/// One numbered step. `id` defaults to the title; a nil or blank `body` draws no body text.
public struct LumenStep: Identifiable, Equatable, Sendable {
    public let id: String
    public let title: String
    public let body: String?

    public init(id: String? = nil, title: String, body: String? = nil) {
        self.id = id ?? title
        self.title = title
        self.body = body
    }
}

/// `list` stacks numbered steps; `rail` also joins the markers with a vertical connector.
public enum LumenStepsLayout: Sendable {
    case list
    case rail
}

enum LumenStepsNumbering {
    static let maximumStart = 1_000_000

    /// The first visible number, as `resolveLumenStepsStart`: values beyond one million in either
    /// direction fall back to 1.
    static func start(_ value: Int) -> Int {
        (-maximumStart...maximumStart).contains(value) ? value : 1
    }

    /// A step title as assistive technologies read it, led by its visible number.
    static func accessibilityTitle(number: Int, title: String) -> String {
        "\(number). \(title)"
    }

    /// Every step numbered from `start`. A repeated id stays, since dropping it would drop an
    /// instruction; its row gets an identity of its own.
    static func rows(_ steps: [LumenStep], start: Int) -> [LumenStepsRow] {
        zip(lumenOccurrenceKeys(steps.map(\.id)), steps).enumerated().map { index, pair in
            LumenStepsRow(id: pair.0, index: index, number: start + index, step: pair.1)
        }
    }
}

/// One displayed step: its position, visible number and a unique identity.
struct LumenStepsRow: Identifiable, Equatable, Sendable {
    let id: LumenOccurrenceKey
    let index: Int
    let number: Int
    let step: LumenStep

    var accessibilityTitle: String { LumenStepsNumbering.accessibilityTitle(number: number, title: step.title) }
}

// MARK: - Floating badge

enum LumenFloatingBadgeCount {
    static let defaultMax = 99

    /// The badge text, or nil when the badge is hidden. Negative counts are zero; zero is hidden
    /// unless `showZero`; counts above the cap read `99+`. A cap below 1 uses 99.
    static func text(count: Int, max: Int, showZero: Bool, locale: Locale) -> String? {
        let count = Swift.max(0, count)
        guard count > 0 || showZero else { return nil }
        let cap = max >= 1 ? max : defaultMax
        guard count > cap else { return count.formatted(.number.locale(locale)) }
        return cap.formatted(.number.locale(locale)) + "+"
    }
}

// MARK: - Stat group

enum LumenStatGroupColumns {
    static let defaultMinimumWidth: CGFloat = 160

    static func scaledMinimum(_ width: CGFloat, scale: CGFloat) -> CGFloat {
        let minimum = width.isFinite && width > 0 ? width : defaultMinimumWidth
        return minimum * max(1, scale)
    }

    static let gap: CGFloat = LumenSpacing.lg

    /// Columns for `repeat(auto-fit, minmax(min(100%, minimumWidth), 1fr))`: as many columns of at
    /// least `minimumWidth` as fit, never more than the items (auto-fit stretches them) and never
    /// fewer than one. An unbounded width puts every item in one row; an invalid minimum width uses
    /// 160 points.
    static func count(width: CGFloat, minimumWidth: CGFloat, spacing: CGFloat, itemCount: Int) -> Int {
        guard itemCount > 0 else { return 0 }
        guard width.isFinite else { return itemCount }
        guard width > 0 else { return 1 }
        let minimum = minimumWidth.isFinite && minimumWidth > 0 ? minimumWidth : defaultMinimumWidth
        let gap = spacing.isFinite ? Swift.max(spacing, 0) : 0
        let fitting = Int(((width + gap) / (Swift.min(minimum, width) + gap)).rounded(.down))
        return Swift.min(itemCount, Swift.max(1, fitting))
    }
}

// MARK: - Attachment

enum LumenAttachmentSweep {
    /// `ui-shimmer` runs for 1.6 seconds.
    static let duration: Double = 1.6
    /// The highlight is 40% of the bar.
    static let widthFraction: CGFloat = 0.4

    /// The leading offset of the highlight at `elapsed` seconds. A 40%-wide segment travels from
    /// 1.2 widths before the leading edge to 1.2 widths past it (`background-position` 200% to
    /// -200%, reversed so it moves in the reading direction). Invalid input rests before the bar.
    static func offset(elapsed: Double, width: CGFloat) -> CGFloat {
        guard elapsed.isFinite, width.isFinite, width > 0 else { return -1.2 * Swift.max(width, 0) }
        let remainder = elapsed.truncatingRemainder(dividingBy: duration)
        let phase = (remainder < 0 ? remainder + duration : remainder) / duration
        return width * (-1.2 + 2.4 * CGFloat(phase))
    }
}

// MARK: - Identity

/// An identity for an item whose id may repeat: the id and how many earlier items share it.
struct LumenOccurrenceKey: Hashable, Sendable {
    let id: String
    let occurrence: Int
}

/// One key per id, unique however often an id repeats. Adding a later repeat leaves earlier keys
/// unchanged.
func lumenOccurrenceKeys(_ ids: [String]) -> [LumenOccurrenceKey] {
    var counts: [String: Int] = [:]
    return ids.map { id in
        let occurrence = counts[id, default: 0]
        counts[id] = occurrence + 1
        return LumenOccurrenceKey(id: id, occurrence: occurrence)
    }
}

/// The items with the first occurrence of each key kept and later duplicates dropped, so lists
/// keyed by host ids, values or field names never repeat an identity.
func lumenFirstOccurrences<Element, Key: Hashable>(_ items: [Element], key: (Element) -> Key) -> [Element] {
    var seen = Set<Key>()
    return items.filter { seen.insert(key($0)).inserted }
}
