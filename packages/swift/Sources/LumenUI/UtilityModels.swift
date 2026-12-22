import Foundation
import SwiftUI

// Pure utility logic mirrored from @santi020k/lumen-core (odometer.ts, language.ts and
// secret-value.ts) and the web toast and list box runtimes, so every adapter formats, normalizes and
// times the same way.

// MARK: - Motion

/// A named motion duration from the shared motion tokens.
public enum LumenMotionDuration: Sendable {
    /// 120 milliseconds.
    case fast
    /// 160 milliseconds.
    case standard
    /// 300 milliseconds.
    case slow
    /// 700 milliseconds.
    case entrance
    /// 1 second.
    case scene

    var seconds: Double {
        switch self {
        case .fast: LumenMotion.fastDuration
        case .standard: LumenMotion.standardDuration
        case .slow: LumenMotion.slowDuration
        case .entrance: LumenMotion.entranceDuration
        case .scene: LumenMotion.sceneDuration
        }
    }
}

/// How much a view hierarchy moves, matching the web `data-ui-motion` intensity and
/// `lumenMotionIntensityModels` in `@santi020k/lumen-core`. Reduce Motion still keeps every
/// intensity still.
public enum LumenMotionIntensity: String, CaseIterable, Equatable, Sendable {
    /// Shorter durations that settle without overshoot, for dense tools.
    case calm
    /// The shared motion tokens as they are.
    case standard
    /// Longer durations, overshooting movement and deeper press feedback.
    case expressive

    /// Multiplies every motion duration.
    public var durationScale: Double {
        switch self {
        case .calm: 0.75
        case .standard: 1
        case .expressive: 1.2
        }
    }

    /// The scale a pressed control settles at.
    public var pressScale: CGFloat {
        switch self {
        case .calm: 0.985
        case .standard: 0.975
        case .expressive: 0.95
        }
    }

    /// Points an interactive card rises under a pointer; zero keeps it still.
    public var hoverLift: CGFloat {
        switch self {
        case .calm: 0
        case .standard: 2
        case .expressive: 4
        }
    }

    /// The spring behind spatial movement such as toasts and interactive cards.
    public var moveSpring: LumenSpring {
        switch self {
        case .calm: LumenMotion.fastSpring
        case .standard: LumenMotion.standardSpring
        case .expressive: LumenMotion.bouncySpring
        }
    }

    /// The spring behind press feedback and its release.
    public var pressSpring: LumenSpring {
        self == .expressive ? LumenMotion.bouncySpring : LumenMotion.fastSpring
    }

    /// A duration token scaled for this intensity, in seconds.
    public func seconds(_ duration: LumenMotionDuration) -> Double {
        duration.seconds * durationScale
    }
}

private struct LumenMotionIntensityKey: EnvironmentKey {
    static let defaultValue: LumenMotionIntensity? = nil
}

public extension EnvironmentValues {
    /// An explicit intensity takes precedence over the current named theme.
    var lumenMotionIntensity: LumenMotionIntensity {
        get { self[LumenMotionIntensityKey.self] ?? lumenTheme.named?.motionIntensity ?? .standard }
        set { self[LumenMotionIntensityKey.self] = newValue }
    }
}

public extension View {
    /// Sets how much Lumen components in this hierarchy move: calm, standard or expressive.
    func lumenMotionIntensity(_ intensity: LumenMotionIntensity) -> some View {
        environment(\.lumenMotionIntensity, intensity)
    }
}

extension LumenCubicBezier {
    /// The curve as a SwiftUI timing curve over `duration` seconds.
    func animation(duration: Double) -> Animation {
        .timingCurve(x1, y1, x2, y2, duration: duration)
    }
}

/// Converts the delays the utility components sleep for (count settling, automatic hides, toast
/// timers and copy feedback) to `Task.sleep` nanoseconds.
enum LumenTaskDelay {
    /// A year: the longest delay, which keeps the conversion in range.
    static let maximum: TimeInterval = 31_536_000

    /// Whole nanoseconds for `seconds`, capped at `maximum`. Zero, negative and NaN delays don't wait.
    static func nanoseconds(_ seconds: TimeInterval) -> UInt64 {
        guard seconds > 0 else { return 0 }
        return UInt64((Swift.min(seconds, maximum) * 1_000_000_000).rounded())
    }
}

// MARK: - Animated number

/// `count` eases the number from its start value; `odometer` rolls each digit on a reel.
public enum LumenAnimatedNumberVariant: Sendable {
    case count
    case odometer

    /// The default duration: slow for a count, a full scene for odometer reels.
    var defaultDuration: LumenMotionDuration { self == .count ? .slow : .scene }
}

/// One number format: `prefix + number + suffix`, with exactly `decimals` fraction digits rounded
/// half away from zero, as `Intl.NumberFormat` does.
struct LumenAnimatedNumberFormat: Equatable, Sendable {
    static let maximumDecimals = 20

    let decimals: Int
    let grouping: Bool
    let locale: Locale
    let prefix: String
    let suffix: String

    init(decimals: Int, grouping: Bool, locale: Locale, prefix: String, suffix: String) {
        self.decimals = Self.decimals(decimals)
        self.grouping = grouping
        self.locale = locale
        self.prefix = prefix
        self.suffix = suffix
    }

    /// Clamps the fraction digits to 0 through 20.
    static func decimals(_ value: Int) -> Int { Swift.min(Swift.max(value, 0), maximumDecimals) }

    func number(_ value: Double) -> String {
        value.formatted(
            .number
                .precision(.fractionLength(decimals))
                .rounded(rule: .toNearestOrAwayFromZero)
                .grouping(grouping ? .automatic : .never)
                .locale(locale)
        )
    }

    func string(_ value: Double) -> String { prefix + number(value) + suffix }
}

/// One piece of an odometer: a reel for an ASCII digit, or a run of text.
enum LumenOdometerPart: Equatable, Sendable {
    /// `index` counts reels from the start of the number and staggers the roll. `place` counts them
    /// from the right, so a reel keeps its identity as the number gains or loses digits.
    case digit(Int, index: Int, place: Int)
    /// `before` is the place of the next reel to the right, or -1 after the last reel.
    case text(String, before: Int)

    /// A stable identity: reels by place value, text by the reel that follows it. 999 becoming 1,000
    /// keeps the three reels it had and adds one at place 3.
    var key: LumenOdometerKey {
        switch self {
        case let .digit(_, _, place): .reel(place)
        case let .text(_, before): .text(before: before)
        }
    }
}

enum LumenOdometerKey: Hashable, Sendable {
    case reel(Int)
    case text(before: Int)
}

enum LumenOdometer {
    /// Digits beyond this many stay text, so untrusted values can't create unbounded reels.
    static let maxReels = 24
    /// Rows in a reel: the digits 0 to 9 twice. A reel rests on its second turn.
    static let rows = 20
    /// The delay between neighboring reels as they start rolling.
    static let stagger: Double = 0.07

    /// Splits a formatted number into reels and text runs with one linear scan over its Unicode
    /// scalars, as `splitLumenOdometer` does over code points.
    static func split(_ formatted: String) -> [LumenOdometerPart] {
        // The first pass splits; the second numbers places from the right once the reel count is known.
        var pieces: [(digit: Int?, text: String)] = []
        var text = String.UnicodeScalarView()
        var reels = 0
        for scalar in formatted.unicodeScalars {
            let value = scalar.value
            if value >= 48 && value <= 57 && reels < maxReels {
                if !text.isEmpty {
                    pieces.append((nil, String(text)))
                    text = String.UnicodeScalarView()
                }
                pieces.append((Int(value - 48), ""))
                reels += 1
            } else {
                text.append(scalar)
            }
        }
        if !text.isEmpty { pieces.append((nil, String(text))) }
        var parts: [LumenOdometerPart] = []
        parts.reserveCapacity(pieces.count)
        var index = 0
        for piece in pieces {
            if let digit = piece.digit {
                parts.append(.digit(digit, index: index, place: reels - 1 - index))
                index += 1
            } else {
                parts.append(.text(piece.text, before: index < reels ? reels - 1 - index : -1))
            }
        }
        return parts
    }

    /// The row a reel rests on for a digit: the same digit on the reel's second turn.
    static func restingRow(_ digit: Int) -> Int { Swift.min(Swift.max(digit, 0), 9) + 10 }
}

/// One count from `start` to `end`, eased out with `1 - (1 - p)^3` like the web count. The last
/// frame is the exact end value.
struct LumenCountRun: Equatable, Sendable {
    let start: Double
    let end: Double
    let began: Date
    let duration: Double

    /// A run, or `nil` when there is nothing to animate: equal or non-finite ends, or no duration.
    static func make(from start: Double, to end: Double, began: Date, duration: Double) -> LumenCountRun? {
        guard start.isFinite, end.isFinite, start != end, duration.isFinite, duration > 0 else { return nil }
        return LumenCountRun(start: start, end: end, began: began, duration: duration)
    }

    static func easeOutCubic(_ progress: Double) -> Double {
        let clamped = Swift.min(Swift.max(progress, 0), 1)
        return 1 - Foundation.pow(1 - clamped, 3)
    }

    func progress(at date: Date) -> Double {
        Swift.min(Swift.max(date.timeIntervalSince(began) / duration, 0), 1)
    }

    func value(at date: Date) -> Double {
        let progress = progress(at: date)
        guard progress < 1 else { return end }
        return start + (end - start) * Self.easeOutCubic(progress)
    }

    /// A count toward `next` that starts from what is on screen at `now`: the running count's
    /// current value, or the settled value when nothing is running.
    static func retarget(_ running: LumenCountRun?, settled: Double, to next: Double, at now: Date,
                         duration: Double) -> LumenCountRun? {
        make(from: running?.value(at: now) ?? settled, to: next, began: now, duration: duration)
    }
}

// MARK: - Language

/// A locale the language toggle cycles through: its visible `label` and its `value`, such as `es`.
public struct LumenLocaleOption: Identifiable, Equatable, Sendable {
    public let label: String
    public let value: String

    public var id: String { value }

    public init(_ label: String, value: String) {
        self.label = label
        self.value = value
    }

    /// English (`en`) and Español (`es`).
    public static let defaults: [LumenLocaleOption] = [
        LumenLocaleOption("English", value: "en"),
        LumenLocaleOption("Español", value: "es")
    ]
}

enum LumenLocales {
    static let defaultLabelTemplate = "Change language from {current} to {next}"

    /// Trimmed locales without blank or repeated values, the first occurrence winning, or the
    /// defaults when none remain, as `normalizeLumenLocales` does.
    static func normalized(_ locales: [LumenLocaleOption]) -> [LumenLocaleOption] {
        var seen = Set<String>()
        let normalized = locales.compactMap { locale -> LumenLocaleOption? in
            let label = locale.label.trimmingCharacters(in: .whitespacesAndNewlines)
            let value = locale.value.trimmingCharacters(in: .whitespacesAndNewlines)
            guard !label.isEmpty, !value.isEmpty, seen.insert(value).inserted else { return nil }
            return LumenLocaleOption(label, value: value)
        }
        return normalized.isEmpty ? LumenLocaleOption.defaults : normalized
    }

    /// The current locale and the one after it. An unknown value is the first locale, and the last
    /// wraps to the first, as `getLumenLocalePair` does.
    static func pair(_ locales: [LumenLocaleOption], value: String) -> (current: LumenLocaleOption, next: LumenLocaleOption) {
        let fallback = LumenLocaleOption.defaults[0]
        guard !locales.isEmpty else { return (fallback, fallback) }
        let index = locales.firstIndex { $0.value == value } ?? 0
        return (locales[index], locales[(index + 1) % locales.count])
    }

    /// Fills `{current}` and `{next}` in one pass, so a label that contains a token is never
    /// replaced again, as `formatLumenLanguageLabel` does.
    static func label(_ template: String, current: LumenLocaleOption, next: LumenLocaleOption) -> String {
        String(accessibleLabel(template, current: current, next: next).characters)
    }

    /// The filled label with each locale's label tagged with that locale's language identifier.
    static func accessibleLabel(_ template: String, current: LumenLocaleOption,
                                next: LumenLocaleOption) -> AttributedString {
        let tokens = [("{current}", current), ("{next}", next)]
        var result = AttributedString()
        var literal = ""
        var index = template.startIndex
        scan: while index < template.endIndex {
            for (token, locale) in tokens where template[index...].hasPrefix(token) {
                result += AttributedString(literal)
                literal = ""
                result += tagged(locale)
                index = template.index(index, offsetBy: token.count)
                continue scan
            }
            literal.append(template[index])
            index = template.index(after: index)
        }
        result += AttributedString(literal)
        return result
    }

    /// A locale's label tagged with its language identifier.
    static func tagged(_ locale: LumenLocaleOption) -> AttributedString {
        var label = AttributedString(locale.label)
        label.languageIdentifier = locale.value
        return label
    }
}

// MARK: - Secret value

/// Where a secret value is: masked, loading on demand, shown, or failed to load.
public enum LumenSecretValueState: Sendable {
    case hidden
    case loading
    case revealed
    case error
}

/// The text a secret value shows and announces. A blank label falls back to its English default,
/// as `resolveLumenSecretValueLabels` does.
public struct LumenSecretValueLabels: Equatable, Sendable {
    /// The copy action; its accessible name appends the field label, such as "Copy API key".
    public let copy: String
    public let copied: String
    public let copyError: String
    public let error: String
    /// Read in place of the mask, and announced after an automatic hide.
    public let hidden: String
    public let hide: String
    public let loading: String
    public let retry: String
    public let show: String

    public init(
        copy: String = "Copy",
        copied: String = "Copied",
        copyError: String = "Could not copy",
        error: String = "Could not load the value.",
        hidden: String = "Value hidden",
        hide: String = "Hide",
        loading: String = "Loading value",
        retry: String = "Try again",
        show: String = "Show"
    ) {
        func resolve(_ value: String, _ fallback: String) -> String {
            value.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty ? fallback : value
        }
        self.copy = resolve(copy, "Copy")
        self.copied = resolve(copied, "Copied")
        self.copyError = resolve(copyError, "Could not copy")
        self.error = resolve(error, "Could not load the value.")
        self.hidden = resolve(hidden, "Value hidden")
        self.hide = resolve(hide, "Hide")
        self.loading = resolve(loading, "Loading value")
        self.retry = resolve(retry, "Try again")
        self.show = resolve(show, "Show")
    }
}

enum LumenSecretValueRules {
    static let maskCharacter: Character = "•"
    static let defaultMaskLength = 8
    static let maximumMaskLength = 64
    /// The longest automatic hide: a year.
    static let maximumAutoHide: TimeInterval = LumenTaskDelay.maximum
    /// How long a copy result shows before the button returns to Copy.
    static let copyFeedbackDuration: TimeInterval = 2

    /// A nonblank `mask` wins; otherwise `•` repeated `length` times (8 when not positive, at most
    /// 64). The mask never reflects the secret's length.
    static func mask(_ mask: String?, length: Int) -> String {
        if let mask, !mask.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty { return mask }
        let count = length > 0 ? Swift.min(length, maximumMaskLength) : defaultMaskLength
        return String(repeating: maskCharacter, count: count)
    }

    /// Seconds before a revealed value hides itself, rounded to the millisecond and capped at a
    /// year, or nil to never hide: nil, zero, negative and non-finite values never hide.
    static func autoHide(_ seconds: TimeInterval?) -> TimeInterval? {
        guard let seconds, seconds.isFinite, seconds > 0 else { return nil }
        let rounded = (seconds * 1000).rounded() / 1000
        return rounded > 0 ? Swift.min(rounded, maximumAutoHide) : nil
    }

    /// The copy action's accessible name, as `getLumenSecretValueCopyLabel` builds it.
    static func copyLabel(_ labels: LumenSecretValueLabels, label: String) -> String {
        "\(labels.copy) \(label)".trimmingCharacters(in: .whitespacesAndNewlines)
    }

    /// The reveal toggle's accessible name: "Show {label}" while hidden, "Hide {label}" otherwise.
    static func toggleLabel(_ labels: LumenSecretValueLabels, label: String, expanded: Bool) -> String {
        "\(expanded ? labels.hide : labels.show) \(label)".trimmingCharacters(in: .whitespacesAndNewlines)
    }

    /// Whether a finished load still applies. Only a load this view cancelled or superseded (its
    /// task cancelled, a newer request, or no longer loading) is dropped; a host's own cancellation
    /// or timeout error still applies and becomes a failure.
    static func appliesLoad(taskCancelled: Bool, request: Int, current: Int, state: LumenSecretValueState) -> Bool {
        !taskCancelled && request == current && state == .loading
    }

    /// What a change of scene activity does with `hidesWhenInactive` on: going inactive hides a
    /// revealed or failed value but lets a load continue, and becoming active shows a value that
    /// finished loading meanwhile.
    static func sceneAction(active: Bool, state: LumenSecretValueState, hidesWhenInactive: Bool,
                            waitingToReveal: Bool) -> LumenSecretSceneAction {
        guard hidesWhenInactive else { return .none }
        if !active { return state == .revealed || state == .error ? .hide : .none }
        return waitingToReveal && state == .loading ? .reveal : .none
    }
}

/// A secret value's response to the scene becoming active or inactive.
enum LumenSecretSceneAction: Equatable, Sendable {
    case none
    case hide
    case reveal
}

/// A copy button's temporary result. `serial` grows with every copy, so a second copy with the same
/// result still restarts the timer that returns the button to Copy.
struct LumenCopyFeedback: Equatable, Sendable {
    enum Phase: Equatable, Sendable {
        case idle
        case copied
        case failed
    }

    var state: Phase
    var serial: Int

    static let idle = Self(state: .idle, serial: 0)

    /// The feedback after a copy: always a new serial.
    func next(copied: Bool) -> Self { Self(state: copied ? .copied : .failed, serial: serial &+ 1) }

    /// Back to Copy. The serial stays, so the next copy is still new.
    var reset: Self { Self(state: .idle, serial: serial) }
}

/// The secret value's state transitions, kept apart from the view so they can be tested. The view
/// keeps one in `@State` and runs the effects a transition reports: announcements, focus moves,
/// timers and loads.
struct LumenSecretValueModel: Equatable, Sendable {
    private(set) var state = LumenSecretValueState.hidden
    /// The loaded value while it shows or waits to show.
    private(set) var loaded: String?
    /// A loaded value kept across hides with `cacheOnHide`.
    private(set) var cache: String?
    /// Grows with every reveal, hide and drop, so a load can tell it was superseded.
    private(set) var operation = 0
    /// The operation whose load is running; it keys the load task.
    private(set) var loadRequest: Int?
    /// Grows with every reveal and restarts the automatic hide.
    private(set) var reveals = 0
    /// Set while the scene isn't active.
    private(set) var inactive = false
    /// A loaded value waiting for the scene to become active before it shows.
    private(set) var revealWhenActive = false
    private(set) var copyFeedback = LumenCopyFeedback.idle

    /// What a reveal did.
    enum Reveal: Equatable, Sendable {
        /// The value shows at once.
        case shown
        /// A load started.
        case loading
        /// There was nothing to show or load.
        case none
    }

    /// Shows a direct value or a cached load at once; otherwise starts a load.
    mutating func reveal(hasValue: Bool, canLoad: Bool) -> Reveal {
        supersede()
        if hasValue || cache != nil {
            loaded = hasValue ? nil : cache
            show()
            return .shown
        }
        guard canLoad else { return .none }
        state = .loading
        loadRequest = operation
        return .loading
    }

    /// Masks the value, keeping a loaded value for the next reveal only with `cacheOnHide`.
    mutating func hide(cacheOnHide: Bool) {
        supersede()
        if !cacheOnHide { cache = nil }
        loaded = nil
        copyFeedback = copyFeedback.reset
        state = .hidden
    }

    /// Forgets the value, any cached copy and any load in progress, as on disappearing or a new
    /// label.
    mutating func drop() {
        hide(cacheOnHide: false)
    }

    /// Applies a finished load and reports whether it applied. A load this view cancelled or
    /// superseded is dropped. A value that arrives while the scene is inactive waits for it to be
    /// active again.
    mutating func finishLoad(_ value: String, request: Int, taskCancelled: Bool, cacheOnHide: Bool,
                             hidesWhenInactive: Bool) -> Bool {
        guard LumenSecretValueRules.appliesLoad(taskCancelled: taskCancelled, request: request, current: operation,
                                                state: state) else { return false }
        if cacheOnHide { cache = value }
        loaded = value
        if hidesWhenInactive && inactive {
            revealWhenActive = true
        } else {
            show()
        }
        return true
    }

    /// Applies a failed load and reports whether it applied, under the same rule as `finishLoad`.
    mutating func failLoad(request: Int, taskCancelled: Bool) -> Bool {
        guard LumenSecretValueRules.appliesLoad(taskCancelled: taskCancelled, request: request, current: operation,
                                                state: state) else { return false }
        state = .error
        return true
    }

    /// Records whether the scene is active when the view appears, before any change arrives.
    mutating func appear(active: Bool) {
        inactive = !active
    }

    /// Follows the scene's activity and reports what it did.
    mutating func sceneChanged(active: Bool, hidesWhenInactive: Bool, cacheOnHide: Bool) -> LumenSecretSceneAction {
        inactive = !active
        let action = LumenSecretValueRules.sceneAction(active: active, state: state,
                                                       hidesWhenInactive: hidesWhenInactive,
                                                       waitingToReveal: revealWhenActive && loaded != nil)
        switch action {
        case .hide: hide(cacheOnHide: cacheOnHide)
        case .reveal: show()
        case .none: break
        }
        return action
    }

    /// Hides the value when the reveal that started the timer is still the current one, and reports
    /// whether it did.
    mutating func autoHide(reveal: Int, cacheOnHide: Bool) -> Bool {
        guard state == .revealed, reveals == reveal else { return false }
        hide(cacheOnHide: cacheOnHide)
        return true
    }

    mutating func copied(_ success: Bool) {
        copyFeedback = copyFeedback.next(copied: success)
    }

    /// Returns the copy action to Copy, unless a newer copy restarted its timer.
    mutating func resetCopyFeedback(serial: Int) {
        guard copyFeedback.serial == serial else { return }
        copyFeedback = copyFeedback.reset
    }

    private mutating func supersede() {
        operation &+= 1
        loadRequest = nil
        revealWhenActive = false
    }

    private mutating func show() {
        revealWhenActive = false
        state = .revealed
        reveals &+= 1
    }
}

// MARK: - Change summary

/// One reviewed field: what it was, what it will be, and whether the host considers it changed.
/// The summary does no diffing, so the host sets `changed`. Repeated ids are kept.
public struct LumenChangeSummaryItem: Identifiable, Equatable, Sendable {
    public let id: String
    public let label: String
    public let before: String
    public let after: String
    public let changed: Bool

    public init(id: String, label: String, before: String, after: String, changed: Bool) {
        self.id = id
        self.label = label
        self.before = before
        self.after = after
        self.changed = changed
    }

    /// The row as one accessible element: "Owner, Changed, Before Alice, After Bob".
    func accessibilityLabel(beforeLabel: String, afterLabel: String, changedLabel: String,
                            unchangedLabel: String) -> String {
        "\(label), \(changed ? changedLabel : unchangedLabel), \(beforeLabel) \(before), \(afterLabel) \(after)"
    }
}

// MARK: - Toasts

/// Where a toast viewport stacks its toasts. Left and right are physical, as on the web, and stay put
/// under right-to-left layout.
public enum LumenToastPlacement: Sendable, CaseIterable {
    case topLeft
    case topCenter
    case topRight
    case bottomLeft
    case bottomCenter
    case bottomRight

    var isTop: Bool { self == .topLeft || self == .topCenter || self == .topRight }
    var isCenter: Bool { self == .topCenter || self == .bottomCenter }
}

/// How a toast is announced when it appears or changes: politely after current speech, assertively
/// at once, or not at all.
public enum LumenToastAnnouncement: Sendable {
    case polite
    case assertive
    case off
}

/// A toast's single action. Pressing it runs `action`, then dismisses the toast.
public struct LumenToastAction {
    public let label: String
    public let action: @MainActor () -> Void

    public init(_ label: String, action: @escaping @MainActor () -> Void) {
        self.label = label
        self.action = action
    }
}

/// What a toast shows and how long it stays.
public struct LumenToastContent {
    /// A blank title shows "Notification".
    public var title: String
    public var description: String?
    public var variant: LumenBannerVariant
    /// Seconds before the toast dismisses itself; zero, negative or non-finite durations keep it
    /// until it is dismissed.
    public var duration: TimeInterval
    public var action: LumenToastAction?
    /// Nil announces destructive toasts assertively and the rest politely.
    public var announce: LumenToastAnnouncement?

    public init(
        _ title: String,
        description: String? = nil,
        variant: LumenBannerVariant = .default,
        duration: TimeInterval = 5,
        action: LumenToastAction? = nil,
        announce: LumenToastAnnouncement? = nil
    ) {
        self.title = title
        self.description = description
        self.variant = variant
        self.duration = duration
        self.action = action
        self.announce = announce
    }

    /// The title, or "Notification" when it is blank.
    var resolvedTitle: String {
        title.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty ? LumenToastRules.defaultTitle : title
    }

    var resolvedDescription: String? {
        guard let description, !description.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else { return nil }
        return description
    }

    var resolvedAnnouncement: LumenToastAnnouncement {
        announce ?? (variant == .destructive ? .assertive : .polite)
    }

    /// The title and description as one announcement.
    var announcementText: String {
        [resolvedTitle, resolvedDescription].compactMap { $0 }.joined(separator: ". ")
    }
}

/// One toast in a queue.
public struct LumenToastItem: Identifiable {
    public let id: String
    public internal(set) var content: LumenToastContent
    /// Changes every time the toast is shown again or updated, which restarts its timer and
    /// announces it again.
    var revision: Int
}

enum LumenToastRules {
    /// Five seconds.
    static let defaultDuration: TimeInterval = 5
    static let defaultTitle = "Notification"
    static let defaultMaxCount = 3
    /// The longest timer, a year; longer toasts stay.
    static let maximumDuration: TimeInterval = LumenTaskDelay.maximum

    /// Seconds until a toast dismisses itself, or nil to keep it.
    static func duration(_ seconds: TimeInterval) -> TimeInterval? {
        guard seconds.isFinite, seconds > 0, seconds <= maximumDuration else { return nil }
        return seconds
    }

    /// A positive visible count, or 3.
    static func maxCount(_ value: Int) -> Int { value > 0 ? value : defaultMaxCount }

    /// The ids to close so at most `maxCount` toasts stay, oldest first.
    static func overflow(_ ids: [String], maxCount: Int) -> [String] {
        Array(ids.prefix(Swift.max(0, ids.count - self.maxCount(maxCount))))
    }

    /// Toasts in drawing order, top to bottom: the newest sits nearest the viewport's edge.
    static func drawingOrder<Item>(_ items: [Item], placement: LumenToastPlacement) -> [Item] {
        placement.isTop ? Array(items.reversed()) : items
    }

    /// A toast's timer pauses while it is hovered or touched, or while one of its parts holds
    /// keyboard, focus-engine or VoiceOver focus, and resumes with the time left.
    static func paused(hovering: Bool, touching: Bool, focused: Bool) -> Bool {
        hovering || touching || focused
    }

    /// While VoiceOver runs, a toast with an action has no timer, so the action stays reachable.
    static func holds(voiceOver: Bool, hasAction: Bool) -> Bool {
        voiceOver && hasAction
    }
}

/// A toast's remaining time. It runs, pauses while the toast is touched, hovered or focused, and
/// resumes with what was left.
struct LumenToastCountdown: Equatable, Sendable {
    let revision: Int
    private(set) var remaining: TimeInterval
    private(set) var runningSince: Date?

    init(revision: Int, duration: TimeInterval) {
        self.revision = revision
        self.remaining = Swift.max(duration, 0)
    }

    mutating func resume(at now: Date) {
        guard runningSince == nil else { return }
        runningSince = now
    }

    mutating func pause(at now: Date) {
        guard let since = runningSince else { return }
        remaining = Swift.max(remaining - Swift.max(now.timeIntervalSince(since), 0), 0)
        runningSince = nil
    }

    func remaining(at now: Date) -> TimeInterval {
        guard let since = runningSince else { return remaining }
        return Swift.max(remaining - Swift.max(now.timeIntervalSince(since), 0), 0)
    }
}

/// The pure queue behind `LumenToastQueue`, oldest first.
struct LumenToastQueueState {
    private(set) var items: [LumenToastItem] = []
    private var counter = 0

    /// Shows a toast as the newest. Showing an id that is already queued replaces that toast and
    /// moves it to the newest place, even when nothing changed, as the web viewport does. A
    /// generated id skips any id already queued, so it never replaces a toast the host named.
    mutating func show(_ content: LumenToastContent, id: String?) -> String {
        counter += 1
        let requested = id.flatMap { $0.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty ? nil : $0 }
        let resolvedId = requested ?? generatedId()
        items.removeAll { $0.id == resolvedId }
        items.append(LumenToastItem(id: resolvedId, content: content, revision: counter))
        return resolvedId
    }

    /// `lumen-toast-N`, moving past any id already queued, including one the host chose.
    private mutating func generatedId() -> String {
        var candidate = "lumen-toast-\(counter)"
        while items.contains(where: { $0.id == candidate }) {
            counter += 1
            candidate = "lumen-toast-\(counter)"
        }
        return candidate
    }

    /// Changes a queued toast in place and reports whether it exists.
    @discardableResult
    mutating func update(_ id: String, _ change: (inout LumenToastContent) -> Void) -> Bool {
        guard let index = items.firstIndex(where: { $0.id == id }) else { return false }
        counter += 1
        change(&items[index].content)
        items[index].revision = counter
        return true
    }

    mutating func dismiss(_ id: String) {
        items.removeAll { $0.id == id }
    }

    mutating func dismissAll() {
        items.removeAll()
    }
}

// MARK: - List box

/// One list box option. `value` defaults to the label. Consecutive options with the same `section`
/// share one header.
public struct LumenListBoxOption: Identifiable, Equatable, Sendable, ExpressibleByStringLiteral {
    public let label: String
    public let value: String
    public let disabled: Bool
    public let section: String?
    public let description: String?

    public var id: String { value }

    public init(_ label: String, value: String? = nil, disabled: Bool = false, section: String? = nil,
                description: String? = nil) {
        self.label = label
        self.value = value ?? label
        self.disabled = disabled
        self.section = section
        self.description = description
    }

    public init(stringLiteral value: String) {
        self.init(value)
    }
}

/// A run of consecutive options under one optional header. `start` is the first option's index in
/// the whole list.
struct LumenListBoxSection: Equatable, Sendable {
    let title: String?
    let start: Int
    let options: [LumenListBoxOption]
}

enum LumenListBoxRules {
    static let defaultMaxHeight: CGFloat = 288
    /// Type-ahead keeps collecting characters until this many seconds pass without a key.
    static let typeaheadReset: Double = 0.7

    /// The options with each value's first occurrence kept.
    static func options(_ options: [LumenListBoxOption]) -> [LumenListBoxOption] {
        lumenFirstOccurrences(options) { $0.value }
    }

    /// Consecutive options with the same section under one header; options without a section share
    /// an untitled run.
    static func sections(_ options: [LumenListBoxOption]) -> [LumenListBoxSection] {
        var sections: [LumenListBoxSection] = []
        var current: [LumenListBoxOption] = []
        var title: String?
        var start = 0
        for (index, option) in options.enumerated() {
            let section = option.section.flatMap { $0.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty ? nil : $0 }
            if !current.isEmpty && section != title {
                sections.append(LumenListBoxSection(title: title, start: start, options: current))
                current = []
            }
            if current.isEmpty {
                title = section
                start = index
            }
            current.append(option)
        }
        if !current.isEmpty { sections.append(LumenListBoxSection(title: title, start: start, options: current)) }
        return sections
    }

    /// The values after choosing `value`: single selection always selects it, multiple toggles it.
    static func selecting(_ value: String, in selection: Set<String>, multiple: Bool) -> Set<String> {
        guard multiple else { return [value] }
        var next = selection
        if next.contains(value) { next.remove(value) } else { next.insert(value) }
        return next
    }

    /// Whether the active option shows its highlight. It follows keyboard focus. Where the list can't
    /// take focus (iOS 16), a list that `autoFocus` started keeps the highlight while it stays interactive.
    static func showsHighlight(focused: Bool, autoFocused: Bool, focusable: Bool, interactive: Bool) -> Bool {
        focused || (autoFocused && !focusable && interactive)
    }

    /// The highlighted option: `active` while it is enabled, else the first selected enabled option,
    /// else the first enabled one.
    static func resolvedActive(_ options: [LumenListBoxOption], active: Int?, selection: Set<String>) -> Int? {
        if let active, options.indices.contains(active), !options[active].disabled { return active }
        return options.firstIndex { !$0.disabled && selection.contains($0.value) }
            ?? options.firstIndex { !$0.disabled }
    }

    enum Move: Sendable {
        case next
        case previous
        case first
        case last
    }

    /// Moves the highlight, wrapping at either end and skipping disabled options.
    static func move(_ options: [LumenListBoxOption], from active: Int?, _ move: Move) -> Int? {
        let enabled = options.indices.filter { !options[$0].disabled }
        guard let first = enabled.first, let last = enabled.last else { return nil }
        switch move {
        case .first: return first
        case .last: return last
        case .next:
            guard let active else { return first }
            return enabled.first { $0 > active } ?? first
        case .previous:
            guard let active else { return last }
            return enabled.last { $0 < active } ?? last
        }
    }

    /// The first enabled option whose label starts with the typed text, ignoring case.
    static func typeahead(_ options: [LumenListBoxOption], query: String) -> Int? {
        let needle = query.lowercased()
        guard !needle.isEmpty else { return nil }
        return options.firstIndex { !$0.disabled && $0.label.lowercased().hasPrefix(needle) }
    }

    /// The type-ahead text after a key: it restarts once `typeaheadReset` seconds pass between keys.
    static func typeaheadQuery(_ previous: String, lastKey: Date, now: Date, typed: String) -> String {
        let elapsed = now.timeIntervalSince(lastKey)
        return elapsed >= 0 && elapsed < typeaheadReset ? previous + typed : typed
    }

    /// The value choosing `index` selects, or nil: a disabled or loading list, a disabled option or
    /// an index outside the list selects nothing.
    static func choice(_ options: [LumenListBoxOption], at index: Int, enabled: Bool) -> String? {
        guard enabled, options.indices.contains(index), !options[index].disabled else { return nil }
        return options[index].value
    }

    /// The list's height: its measured rows up to `maxHeight`. Before the rows are measured the list
    /// takes the cap, so a long list never draws taller than it.
    static func height(content: CGFloat?, maxHeight: CGFloat) -> CGFloat {
        guard let content, content.isFinite else { return maxHeight }
        return Swift.min(Swift.max(content, 0), maxHeight)
    }

    /// Whether the rows outgrow `maxHeight` and scroll inside it. A list that fits doesn't scroll.
    static func scrolls(content: CGFloat?, maxHeight: CGFloat) -> Bool {
        guard let content, content.isFinite else { return true }
        return content > maxHeight
    }
}

/// A list box keyboard action.
enum LumenListBoxKey: Equatable, Sendable {
    case next
    case previous
    case first
    case last
    case select
    case character(String)
}

#if os(iOS) || os(macOS) || os(visionOS)
extension LumenListBoxRules {
    /// The action for a key press: the arrows move the highlight, Home and End jump to either end,
    /// Space and Return select, and one printable character types ahead. Command, Control and Option
    /// chords stay with the system. Key equivalents compare from iPadOS 17 and macOS 14, as key presses
    /// arrive.
    @available(iOS 17, macOS 14, *)
    static func key(_ key: KeyEquivalent, characters: String, modifiers: EventModifiers) -> LumenListBoxKey? {
        guard modifiers.isDisjoint(with: [.command, .control, .option]) else { return nil }
        switch key {
        case .downArrow: return .next
        case .upArrow: return .previous
        case .home: return .first
        case .end: return .last
        case .space, .return: return .select
        default:
            let trimmed = characters.trimmingCharacters(in: .whitespacesAndNewlines.union(.controlCharacters))
            guard trimmed.count == 1 else { return nil }
            return .character(trimmed)
        }
    }
}
#endif
