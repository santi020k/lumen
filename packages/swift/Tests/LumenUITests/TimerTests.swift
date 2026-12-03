import Foundation
import Testing
@testable import LumenUI

private let timerLocale = Locale(identifier: "en_US")
private func timerDate(_ seconds: Double) -> Date { Date(timeIntervalSince1970: seconds) }

@Test func timerRoundingAndInvalidInstants() {
    let countdown = LumenTimerConfiguration(to: timerDate(1.25))
    #expect(countdown.snapshot(at: timerDate(0), locale: timerLocale).seconds == 2)
    #expect(countdown.snapshot(at: timerDate(0.25), locale: timerLocale).seconds == 1)
    #expect(countdown.snapshot(at: timerDate(1.25), locale: timerLocale).state == .complete)
    #expect(countdown.tickDelay(at: timerDate(0)) == 0.25)
    let elapsed = LumenTimerConfiguration(mode: .elapsed, from: timerDate(1))
    #expect(elapsed.snapshot(at: timerDate(0)).seconds == 0)
    #expect(elapsed.snapshot(at: timerDate(2.99)).seconds == 1)
    #expect(LumenTimerConfiguration().snapshot(at: timerDate(0)).state == .invalid)
    #expect(LumenTimerConfiguration(to: timerDate(.infinity)).snapshot(at: timerDate(0)).text == "--:--")
}

@Test func timerFormattingAndMinuteAnnouncements() {
    let config = LumenTimerConfiguration(mode: .elapsed, from: timerDate(0), units: [.seconds, .hours, .minutes, .hours], announce: .minute)
    #expect(config.snapshot(at: timerDate(90061), locale: timerLocale).text == "25:01:01")
    let previous = config.snapshot(at: timerDate(59), locale: timerLocale)
    let next = config.snapshot(at: timerDate(60), locale: timerLocale)
    #expect(config.announcement(from: nil, to: next) == nil)
    #expect(config.announcement(from: previous, to: next) == next.spokenMinute)
    #expect(config.announcement(from: next, to: config.snapshot(at: timerDate(61), locale: timerLocale)) == nil)
}

@Test func timerSessionCompletesOnceAfterForegroundAndResetsForNewTarget() {
    var session = LumenTimerSession()
    let config = LumenTimerConfiguration(to: timerDate(2), announce: .complete, completeLabel: "Done")
    #expect(!session.update(config, at: timerDate(0), locale: timerLocale).2)
    let foreground = session.update(config, at: timerDate(10), locale: timerLocale)
    #expect(foreground.1 == "Done")
    #expect(foreground.2)
    #expect(!session.update(config, at: timerDate(11), locale: timerLocale).2)
    _ = session.update(config, at: timerDate(0), locale: timerLocale)
    #expect(!session.update(config, at: timerDate(3), locale: timerLocale).2)
    let retarget = LumenTimerConfiguration(to: timerDate(20))
    #expect(!session.update(retarget, at: timerDate(15), locale: timerLocale).2)
    #expect(session.update(retarget, at: timerDate(20), locale: timerLocale).2)
    var expired = LumenTimerSession()
    #expect(!expired.update(config, at: timerDate(10), locale: timerLocale).2)
}

@Test func timerNormalizesNaNBeforeTaskIdentityAndPreservesRenderedBaseline() {
    let invalid = LumenTimerConfiguration(to: timerDate(.nan))
    #expect(invalid.instant == nil)
    #expect(invalid == invalid)
    #expect(invalid.snapshot(at: timerDate(0)).state == .invalid)
    var session = LumenTimerSession()
    let config = LumenTimerConfiguration(to: timerDate(1))
    // The first display is running; an effect delayed past its deadline must still report completion.
    _ = session.seed(config, displayedAt: timerDate(0), now: timerDate(2), locale: timerLocale)
    #expect(session.update(config, at: timerDate(2), locale: timerLocale).2)
    #expect(session.update(config, at: timerDate(0), locale: timerLocale).0.state == .running)
    #expect(!session.update(config, at: timerDate(2), locale: timerLocale).2)
}


@Test func timerExpiredRetargetDoesNotReuseCompletedDisplayClock() {
    var session = LumenTimerSession()
    let original = LumenTimerConfiguration(to: timerDate(1), announce: .complete)
    _ = session.seed(original, displayedAt: timerDate(0), now: timerDate(0), locale: timerLocale)
    #expect(session.update(original, at: timerDate(1), locale: timerLocale).2)
    let expired = LumenTimerConfiguration(to: timerDate(5), announce: .complete)
    #expect(session.seed(expired, displayedAt: timerDate(1), now: timerDate(10), locale: timerLocale) == timerDate(10))
    let result = session.update(expired, at: timerDate(10), locale: timerLocale)
    #expect(result.0.state == .complete)
    #expect(result.1 == nil)
    #expect(!result.2)
    let future = LumenTimerConfiguration(to: timerDate(12))
    _ = session.seed(future, displayedAt: timerDate(10), now: timerDate(10), locale: timerLocale)
    #expect(session.update(future, at: timerDate(12), locale: timerLocale).2)
}
