import Foundation

public enum LumenTimerMode: String, Hashable, Sendable { case countdown, elapsed }
public enum LumenTimerFormat: String, Hashable, Sendable { case clock, units }
public enum LumenTimerAnnounce: String, Hashable, Sendable { case off, complete, minute }
public enum LumenTimerState: String, Sendable { case invalid, running, complete }
public enum LumenTimerUnit: String, CaseIterable, Hashable, Sendable {
    case days, hours, minutes, seconds
    var seconds: Double {
        switch self { case .days: 86400; case .hours: 3600; case .minutes: 60; case .seconds: 1 }
    }
    var calendarUnit: NSCalendar.Unit {
        switch self { case .days: .day; case .hours: .hour; case .minutes: .minute; case .seconds: .second }
    }
}

/// An absolute-clock snapshot. A countdown rounds up; elapsed time rounds down, never below zero.
public struct LumenTimerSnapshot: Equatable, Sendable {
    public let state: LumenTimerState
    public let seconds: Double
    public let minute: Double
    public let text: String
    public let spokenMinute: String
}

/// Shared web timer semantics, using native Date and locale formatting. No background work is scheduled here.
public struct LumenTimerConfiguration: Hashable, Sendable {
    public let mode: LumenTimerMode
    public let instant: Date?
    public let format: LumenTimerFormat
    public let units: [LumenTimerUnit]
    public let announce: LumenTimerAnnounce
    public let completeLabel: String

    public init(mode: LumenTimerMode = .countdown, to: Date? = nil, from: Date? = nil,
                format: LumenTimerFormat = .clock, units: [LumenTimerUnit] = [],
                announce: LumenTimerAnnounce = .off, completeLabel: String = "Timer complete") {
        self.mode = mode
        let requestedInstant = mode == .countdown ? to : from
        if let requestedInstant, requestedInstant.timeIntervalSince1970.isFinite,
           abs(requestedInstant.timeIntervalSince1970) <= 8.64e12 {
            instant = requestedInstant
        } else { instant = nil }
        self.format = format
        let requested = Set(units)
        self.units = requested.isEmpty
            ? (mode == .countdown ? LumenTimerUnit.allCases : [.hours, .minutes, .seconds])
            : LumenTimerUnit.allCases.filter { requested.contains($0) }
        self.announce = announce
        let completion = completeLabel.trimmingCharacters(in: .whitespacesAndNewlines)
        self.completeLabel = completion.isEmpty ? "Timer complete" : completion
    }

    public func snapshot(at now: Date, locale: Locale = .current) -> LumenTimerSnapshot {
        guard let instant, instant.timeIntervalSince1970.isFinite, now.timeIntervalSince1970.isFinite,
              abs(instant.timeIntervalSince1970) <= 8.64e12, abs(now.timeIntervalSince1970) <= 8.64e12 else {
            return .init(state: .invalid, seconds: 0, minute: 0, text: "--:--", spokenMinute: "--:--")
        }
        let delta = mode == .countdown ? instant.timeIntervalSince(now) : now.timeIntervalSince(instant)
        let seconds = max(0, mode == .countdown ? ceil(delta) : floor(delta))
        let minute = mode == .countdown ? ceil(seconds / 60) : floor(seconds / 60)
        let spokenUnits = units.filter { $0 != .seconds }
        let spoken = spokenUnits.isEmpty ? units : spokenUnits
        return .init(state: mode == .countdown && seconds == 0 ? .complete : .running,
                     seconds: seconds, minute: minute,
                     text: formatted(seconds, units: units, locale: locale, style: format == .clock ? nil : .abbreviated),
                     spokenMinute: formatted(spokenUnits.isEmpty ? seconds : minute * 60,
                                             units: spoken, locale: locale, style: .full))
    }

    public func announcement(from previous: LumenTimerSnapshot?, to next: LumenTimerSnapshot) -> String? {
        guard announce != .off, let previous else { return nil }
        if previous.state == .running && next.state == .complete { return completeLabel }
        if announce == .minute && previous.state == .running && next.state == .running && previous.minute != next.minute {
            return next.spokenMinute
        }
        return nil
    }

    /// Delay aligned with the next displayed second, independent of how late the previous tick was.
    public func tickDelay(at now: Date) -> TimeInterval {
        guard let instant else { return 1 }
        let elapsed = now.timeIntervalSince(instant)
        guard elapsed.isFinite else { return 1 }
        return 1 - (elapsed - floor(elapsed))
    }

    private func formatted(_ seconds: Double, units: [LumenTimerUnit], locale: Locale,
                           style: DateComponentsFormatter.UnitsStyle?) -> String {
        var remaining = seconds
        let parts = units.map { unit -> (LumenTimerUnit, Int) in
            let amount = Int(floor(remaining / unit.seconds))
            remaining -= Double(amount) * unit.seconds
            return (unit, amount)
        }
        let digits = NumberFormatter()
        digits.locale = locale
        digits.minimumIntegerDigits = 2
        digits.usesGroupingSeparator = false
        if let style {
            let formatter = DateComponentsFormatter()
            var calendar = Calendar(identifier: .gregorian)
            calendar.locale = locale
            formatter.calendar = calendar
            formatter.unitsStyle = style
            formatter.allowedUnits = units.reduce(NSCalendar.Unit()) { $0.union($1.calendarUnit) }
            formatter.zeroFormattingBehavior = .dropLeading
            var components = DateComponents()
            for (unit, value) in parts {
                switch unit { case .days: components.day = value; case .hours: components.hour = value
                case .minutes: components.minute = value; case .seconds: components.second = value }
            }
            if let formatted = formatter.string(from: components) { return formatted }
        }
        let shown = parts.count > 1 && parts.first?.0 == .days && parts.first?.1 == 0 ? Array(parts.dropFirst()) : parts
        return shown.map { digits.string(from: NSNumber(value: $0.1)) ?? String($0.1) }.joined(separator: ":")
    }
}

/// Keeps completion latched across foreground changes, clock corrections and formatting updates.
struct LumenTimerSession {
    var instant: Date?
    var mode: LumenTimerMode?
    var previous: LumenTimerSnapshot?
    var completed = false

    /// Mount uses the displayed clock; a changed identity must not reuse a stopped timer's old clock.
    mutating func seed(_ config: LumenTimerConfiguration, displayedAt: Date, now: Date, locale: Locale) -> Date? {
        guard previous == nil || instant != config.instant || mode != config.mode else { return nil }
        let baseline = mode == nil ? displayedAt : now
        _ = update(config, at: baseline, locale: locale)
        return baseline
    }

    mutating func update(_ config: LumenTimerConfiguration, at now: Date, locale: Locale) -> (LumenTimerSnapshot, String?, Bool) {
        if instant != config.instant || mode != config.mode {
            instant = config.instant; mode = config.mode; previous = nil; completed = false
        }
        let next = config.snapshot(at: now, locale: locale)
        let didComplete = !completed && previous?.state == .running && next.state == .complete
        let message = completed ? nil : config.announcement(from: previous, to: next)
        completed = completed || didComplete
        previous = next
        return (next, message, didComplete)
    }
}
