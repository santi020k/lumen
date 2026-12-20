// cspell:words Cambiado curren Femi
import Foundation
import SwiftUI
import Testing
@testable import LumenUI

// MARK: - Motion intensity

@Test func motionIntensityMatchesTheWebModel() {
    #expect(LumenMotionIntensity.allCases.map(\.rawValue) == ["calm", "standard", "expressive"])
    #expect(LumenMotionIntensity.standard.seconds(.standard) == LumenMotion.standardDuration)
    #expect(abs(LumenMotionIntensity.calm.seconds(.fast) - 0.09) < 0.000_001)
    #expect(abs(LumenMotionIntensity.expressive.seconds(.scene) - 1.2) < 0.000_001)
    #expect(LumenMotionIntensity.calm.moveSpring == LumenMotion.fastSpring)
    #expect(LumenMotionIntensity.standard.moveSpring == LumenMotion.standardSpring)
    #expect(LumenMotionIntensity.expressive.moveSpring == LumenMotion.bouncySpring)
    #expect(LumenMotionIntensity.standard.pressSpring == LumenMotion.fastSpring)
    #expect(LumenMotionIntensity.expressive.pressScale < LumenMotionIntensity.standard.pressScale)
    #expect(LumenMotionIntensity.calm.hoverLift == 0)
}

@Test func motionIntensityDefaultsToStandardInTheEnvironment() {
    var environment = EnvironmentValues()
    #expect(environment.lumenMotionIntensity == .standard)
    environment.lumenMotionIntensity = .calm
    #expect(environment.lumenMotionIntensity == .calm)
}

@Test func motionIntensityFollowsTheLocalThemeUntilExplicitlySet() {
    var environment = EnvironmentValues()
    environment.lumenTheme = LumenTheme(.aura.overridingBrandGradient(nil), scheme: .light)
    #expect(environment.lumenMotionIntensity == .expressive)
    environment.lumenTheme = LumenTheme(.studio, scheme: .dark)
    #expect(environment.lumenMotionIntensity == .calm)
    environment.lumenTheme = LumenTheme(.paper, scheme: .light)
    #expect(environment.lumenMotionIntensity == .standard)
    environment.lumenTheme = LumenTheme(.signal, scheme: .light)
    #expect(environment.lumenMotionIntensity == .expressive)
    environment.lumenMotionIntensity = .standard
    #expect(environment.lumenMotionIntensity == .standard)
    environment.lumenTheme = LumenTheme(.studio, scheme: .dark)
    #expect(environment.lumenMotionIntensity == .standard)
}

// MARK: - Animated number

@Test func animatedNumberFormatClampsDecimalsAndRoundsHalfAwayFromZero() {
    let locale = Locale(identifier: "en_US")
    #expect(LumenAnimatedNumberFormat.decimals(-1) == 0)
    #expect(LumenAnimatedNumberFormat.decimals(25) == 20)
    let whole = LumenAnimatedNumberFormat(decimals: 0, grouping: true, locale: locale, prefix: "", suffix: "")
    #expect(whole.number(1234.5) == "1,235")
    #expect(whole.number(-2.5) == "-3")
    let plain = LumenAnimatedNumberFormat(decimals: 0, grouping: false, locale: locale, prefix: "", suffix: "")
    #expect(plain.number(1234.5) == "1235")
    let money = LumenAnimatedNumberFormat(decimals: 2, grouping: true, locale: locale, prefix: "$", suffix: " total")
    #expect(money.string(1234.5) == "$1,234.50 total")
}

@Test func animatedNumberFormatFollowsTheLocale() {
    let german = LumenAnimatedNumberFormat(decimals: 2, grouping: true, locale: Locale(identifier: "de_DE"),
                                           prefix: "", suffix: "")
    #expect(german.number(1234.5) == "1.234,50")
}

@Test func odometerSplitsAsciiDigitsIntoIndexedReels() {
    #expect(LumenOdometer.split("$1,204.5") == [
        .text("$", before: 4), .digit(1, index: 0, place: 4), .text(",", before: 3), .digit(2, index: 1, place: 3),
        .digit(0, index: 2, place: 2), .digit(4, index: 3, place: 1), .text(".", before: 0),
        .digit(5, index: 4, place: 0)
    ])
    #expect(LumenOdometer.split("").isEmpty)
    #expect(LumenOdometer.split("—") == [.text("—", before: -1)])
    #expect(LumenOdometer.split("12 km") == [
        .digit(1, index: 0, place: 1), .digit(2, index: 1, place: 0), .text(" km", before: -1)
    ])
}

@Test func odometerKeepsNonAsciiDigitsAsText() {
    #expect(LumenOdometer.split("١٢3") == [.text("١٢", before: 0), .digit(3, index: 0, place: 0)])
}

@Test func odometerCapsReelsAtTwentyFour() {
    let parts = LumenOdometer.split(String(repeating: "7", count: 30))
    let reels = parts.filter { if case .digit = $0 { true } else { false } }
    #expect(reels.count == LumenOdometer.maxReels)
    #expect(parts.last == .text(String(repeating: "7", count: 6), before: -1))
}

@Test func odometerReelsKeepTheirIdentityByPlaceValue() {
    func reels(_ formatted: String) -> [LumenOdometerKey: Int] {
        var digits: [LumenOdometerKey: Int] = [:]
        for part in LumenOdometer.split(formatted) {
            if case let .digit(digit, _, _) = part { digits[part.key] = digit }
        }
        return digits
    }
    // 999 → 1,000: the ones, tens and hundreds reels roll from 9 to 0, and a thousands reel is new.
    let before = reels("999")
    let after = reels("1,000")
    #expect(before == [.reel(0): 9, .reel(1): 9, .reel(2): 9])
    #expect(after == [.reel(0): 0, .reel(1): 0, .reel(2): 0, .reel(3): 1])
    #expect(Set(after.keys).subtracting(before.keys) == [.reel(3)])
    // 9 → 10: the ones reel rolls from 9 to 0 and a tens reel is new.
    #expect(reels("9") == [.reel(0): 9])
    #expect(reels("10") == [.reel(0): 0, .reel(1): 1])
    // Keys are unique, as ForEach needs.
    for formatted in ["$1,204.5", "1,000", "—", "12 km", "-0.50 %"] {
        let keys = LumenOdometer.split(formatted).map(\.key)
        #expect(Set(keys).count == keys.count)
    }
}

@Test func odometerHandlesAdversarialLengthsLinearly() {
    let parts = LumenOdometer.split(String(repeating: "1a", count: 50_000))
    #expect(parts.count == 2 * LumenOdometer.maxReels)
}

@Test func odometerReelsRestOnTheirSecondTurn() {
    #expect(LumenOdometer.restingRow(0) == 10)
    #expect(LumenOdometer.restingRow(9) == 19)
    #expect(LumenOdometer.restingRow(-3) == 10)
    #expect(LumenOdometer.restingRow(12) == 19)
}

@Test func countRunEasesOutAndEndsOnTheExactValue() throws {
    let began = Date(timeIntervalSinceReferenceDate: 1000)
    let run = try #require(LumenCountRun.make(from: 0, to: 100, began: began, duration: 0.3))
    #expect(run.value(at: began) == 0)
    #expect(run.value(at: began.addingTimeInterval(-1)) == 0)
    #expect(abs(run.value(at: began.addingTimeInterval(0.15)) - 87.5) < 0.0001)
    #expect(run.value(at: began.addingTimeInterval(0.3)) == 100)
    #expect(run.value(at: began.addingTimeInterval(5)) == 100)
    #expect(LumenCountRun.easeOutCubic(0) == 0)
    #expect(LumenCountRun.easeOutCubic(1) == 1)
    #expect(LumenCountRun.easeOutCubic(2) == 1)
}

@Test func animatedNumberChangesStartFromTheDisplayedValue() throws {
    let began = Date(timeIntervalSinceReferenceDate: 1000)
    let running = try #require(LumenCountRun.make(from: 0, to: 100, began: began, duration: 0.3))
    let midway = began.addingTimeInterval(0.15)
    // A change mid-count starts from the 87.5 on screen, not the settled 100 or the original 0.
    let retargeted = try #require(LumenCountRun.retarget(running, settled: 100, to: 40, at: midway, duration: 0.3))
    #expect(abs(retargeted.start - 87.5) < 0.0001)
    #expect(retargeted.end == 40)
    #expect(retargeted.began == midway)
    // After the count ends, or with none running, a change starts from the settled value.
    let settled = try #require(LumenCountRun.retarget(nil, settled: 100, to: 40, at: midway, duration: 0.3))
    #expect(settled.start == 100)
    let finished = try #require(LumenCountRun.retarget(running, settled: 100, to: 40, at: began.addingTimeInterval(1),
                                                        duration: 0.3))
    #expect(finished.start == 100)
    // Changing to the value on screen animates nothing.
    #expect(LumenCountRun.retarget(nil, settled: 40, to: 40, at: midway, duration: 0.3) == nil)
}

@Test func countRunSkipsNothingToAnimate() {
    let now = Date()
    #expect(LumenCountRun.make(from: 5, to: 5, began: now, duration: 1) == nil)
    #expect(LumenCountRun.make(from: 0, to: .infinity, began: now, duration: 1) == nil)
    #expect(LumenCountRun.make(from: .nan, to: 1, began: now, duration: 1) == nil)
    #expect(LumenCountRun.make(from: 0, to: 1, began: now, duration: 0) == nil)
}

@Test func animatedNumberDurationsFollowTheVariant() {
    #expect(LumenAnimatedNumberVariant.count.defaultDuration == .slow)
    #expect(LumenAnimatedNumberVariant.odometer.defaultDuration == .scene)
    #expect(LumenMotionDuration.fast.seconds == 0.12)
    #expect(LumenMotionDuration.scene.seconds == 1)
}

// MARK: - Language

@Test func localesNormalizeLikeCore() {
    let locales = LumenLocales.normalized([
        LumenLocaleOption("  Deutsch ", value: " de "),
        LumenLocaleOption("Duplicate", value: "de"),
        LumenLocaleOption(" ", value: "fr"),
        LumenLocaleOption("Blank", value: "  "),
        LumenLocaleOption("Français", value: "fr")
    ])
    #expect(locales == [LumenLocaleOption("Deutsch", value: "de"), LumenLocaleOption("Français", value: "fr")])
    #expect(LumenLocales.normalized([]) == LumenLocaleOption.defaults)
    #expect(LumenLocales.normalized([LumenLocaleOption("", value: "")]) == LumenLocaleOption.defaults)
}

@Test func localePairWrapsAndFallsBackToTheFirst() {
    let locales = [LumenLocaleOption("English", value: "en"), LumenLocaleOption("Español", value: "es"),
                   LumenLocaleOption("Français", value: "fr")]
    #expect(LumenLocales.pair(locales, value: "es").next.value == "fr")
    #expect(LumenLocales.pair(locales, value: "fr").next.value == "en")
    let unknown = LumenLocales.pair(locales, value: "pt")
    #expect(unknown.current.value == "en")
    #expect(unknown.next.value == "es")
    let single = LumenLocales.pair([LumenLocaleOption("English", value: "en")], value: "en")
    #expect(single.current == single.next)
}

@Test func languageLabelFillsTokensInOnePass() {
    let current = LumenLocaleOption("{next}", value: "x")
    let next = LumenLocaleOption("Español", value: "es")
    #expect(LumenLocales.label(LumenLocales.defaultLabelTemplate, current: LumenLocaleOption.defaults[0], next: next)
            == "Change language from English to Español")
    #expect(LumenLocales.label("{current} → {next} {other}", current: current, next: next) == "{next} → Español {other}")
    #expect(LumenLocales.label("", current: current, next: next).isEmpty)
}

@Test func languageAccessibleLabelTagsEachLocaleWithItsLanguage() {
    let current = LumenLocaleOption("English", value: "en")
    let next = LumenLocaleOption("Español", value: "es")
    let label = LumenLocales.accessibleLabel("Change language from {current} to {next}", current: current, next: next)
    #expect(String(label.characters) == "Change language from English to Español")
    let tagged = label.runs.compactMap { run -> String? in
        run.languageIdentifier.map { "\(String(label[run.range].characters))=\($0)" }
    }
    #expect(tagged == ["English=en", "Español=es"])
    let untagged = label.runs.filter { $0.languageIdentifier == nil }.map { String(label[$0.range].characters) }
    #expect(untagged == ["Change language from ", " to "])
    #expect(LumenLocales.tagged(next).runs.first?.languageIdentifier == "es")
}

@Test func languageLabelHandlesAdversarialTemplates() {
    let template = String(repeating: "{curren", count: 20_000) + "{next}"
    let label = LumenLocales.label(template, current: LumenLocaleOption.defaults[0], next: LumenLocaleOption.defaults[1])
    #expect(label.hasSuffix("Español"))
}

// MARK: - Secret value

@Test func secretMaskNeverReflectsTheSecret() {
    #expect(LumenSecretValueRules.mask(nil, length: 8) == "••••••••")
    #expect(LumenSecretValueRules.mask(nil, length: 0) == "••••••••")
    #expect(LumenSecretValueRules.mask(nil, length: -4) == "••••••••")
    #expect(LumenSecretValueRules.mask(nil, length: 500).count == 64)
    #expect(LumenSecretValueRules.mask("  ", length: 3) == "•••")
    #expect(LumenSecretValueRules.mask("sk-…", length: 3) == "sk-…")
}

@Test func secretAutoHideIgnoresInvalidDurations() {
    #expect(LumenSecretValueRules.autoHide(nil) == nil)
    #expect(LumenSecretValueRules.autoHide(0) == nil)
    #expect(LumenSecretValueRules.autoHide(-1) == nil)
    #expect(LumenSecretValueRules.autoHide(.infinity) == nil)
    #expect(LumenSecretValueRules.autoHide(.nan) == nil)
    #expect(LumenSecretValueRules.autoHide(0.0001) == nil)
    #expect(LumenSecretValueRules.autoHide(1.23456) == 1.235)
    #expect(LumenSecretValueRules.autoHide(1e12) == LumenSecretValueRules.maximumAutoHide)
}

@Test func secretLabelsFallBackWhenBlankAndNameActions() {
    let labels = LumenSecretValueLabels(copy: "  ", hide: "Ocultar")
    #expect(labels.copy == "Copy")
    #expect(labels.hide == "Ocultar")
    #expect(labels.show == "Show")
    #expect(LumenSecretValueRules.copyLabel(labels, label: "API key") == "Copy API key")
    #expect(LumenSecretValueRules.toggleLabel(labels, label: "API key", expanded: false) == "Show API key")
    #expect(LumenSecretValueRules.toggleLabel(labels, label: "API key", expanded: true) == "Ocultar API key")
}

@Test func taskDelaysStayInRange() {
    #expect(LumenTaskDelay.nanoseconds(2) == 2_000_000_000)
    #expect(LumenTaskDelay.nanoseconds(0.0005) == 500_000)
    #expect(LumenTaskDelay.nanoseconds(0) == 0)
    #expect(LumenTaskDelay.nanoseconds(-1) == 0)
    #expect(LumenTaskDelay.nanoseconds(.nan) == 0)
    #expect(LumenTaskDelay.nanoseconds(1e20) == 31_536_000_000_000_000)
    #expect(LumenTaskDelay.nanoseconds(.infinity) == 31_536_000_000_000_000)
    #expect(LumenSecretValueRules.maximumAutoHide == LumenTaskDelay.maximum)
    #expect(LumenToastRules.maximumDuration == LumenTaskDelay.maximum)
}

@Test func secretLoadsApplyUnlessTheViewSupersededThem() {
    // A host-thrown cancellation or timeout arrives with the view's own task still running.
    #expect(LumenSecretValueRules.appliesLoad(taskCancelled: false, request: 3, current: 3, state: .loading))
    // Hiding, revealing again, disappearing or a new label cancel the task or start a newer request.
    #expect(!LumenSecretValueRules.appliesLoad(taskCancelled: true, request: 3, current: 3, state: .loading))
    #expect(!LumenSecretValueRules.appliesLoad(taskCancelled: false, request: 3, current: 4, state: .loading))
    #expect(!LumenSecretValueRules.appliesLoad(taskCancelled: false, request: 3, current: 3, state: .hidden))
}

@Test func secretInactiveScenesHideShownValuesButLetLoadsFinish() {
    func action(active: Bool, _ state: LumenSecretValueState, hides: Bool = true,
                waiting: Bool = false) -> LumenSecretSceneAction {
        LumenSecretValueRules.sceneAction(active: active, state: state, hidesWhenInactive: hides,
                                          waitingToReveal: waiting)
    }
    #expect(action(active: false, .revealed) == .hide)
    #expect(action(active: false, .error) == .hide)
    #expect(action(active: false, .loading) == .none)
    #expect(action(active: false, .hidden) == .none)
    #expect(action(active: false, .revealed, hides: false) == .none)
    // A value that finished loading while inactive shows once the scene is active again.
    #expect(action(active: true, .loading, waiting: true) == .reveal)
    #expect(action(active: false, .loading, waiting: true) == .none)
    #expect(action(active: true, .loading) == .none)
    #expect(action(active: true, .hidden, waiting: true) == .none)
    #expect(action(active: true, .loading, hides: false, waiting: true) == .none)
}

@Test func secretModelRevealsDirectValuesAndLoadsTheRest() {
    var direct = LumenSecretValueModel()
    #expect(direct.reveal(hasValue: true, canLoad: false) == .shown)
    #expect(direct.state == .revealed)
    #expect(direct.loadRequest == nil)

    var model = LumenSecretValueModel()
    #expect(model.reveal(hasValue: false, canLoad: true) == .loading)
    #expect(model.state == .loading)
    #expect(model.loadRequest == model.operation)
    let applied = model.finishLoad("sk-live", request: model.operation, taskCancelled: false, cacheOnHide: false,
                                   hidesWhenInactive: true)
    #expect(applied)
    #expect(model.state == .revealed)
    #expect(model.loaded == "sk-live")
    #expect(model.reveals == 1)
}

@Test func secretModelCachesOnlyWithCacheOnHide() {
    var cached = LumenSecretValueModel()
    _ = cached.reveal(hasValue: false, canLoad: true)
    _ = cached.finishLoad("sk-live", request: cached.operation, taskCancelled: false, cacheOnHide: true,
                          hidesWhenInactive: true)
    cached.hide(cacheOnHide: true)
    #expect(cached.state == .hidden)
    #expect(cached.loaded == nil)
    // The next reveal shows the cached value without loading.
    #expect(cached.reveal(hasValue: false, canLoad: true) == .shown)
    #expect(cached.loaded == "sk-live")
    #expect(cached.loadRequest == nil)

    var uncached = LumenSecretValueModel()
    _ = uncached.reveal(hasValue: false, canLoad: true)
    _ = uncached.finishLoad("sk-live", request: uncached.operation, taskCancelled: false, cacheOnHide: false,
                            hidesWhenInactive: true)
    uncached.hide(cacheOnHide: false)
    #expect(uncached.cache == nil)
    #expect(uncached.reveal(hasValue: false, canLoad: true) == .loading)
}

@Test func secretModelDropsTheCacheOnANewLabel() {
    var model = LumenSecretValueModel()
    _ = model.reveal(hasValue: false, canLoad: true)
    _ = model.finishLoad("sk-live", request: model.operation, taskCancelled: false, cacheOnHide: true,
                         hidesWhenInactive: true)
    // A new label (or leaving the view) drops even a cached value.
    model.drop()
    #expect(model.state == .hidden)
    #expect(model.loaded == nil)
    #expect(model.cache == nil)
    #expect(model.reveal(hasValue: false, canLoad: true) == .loading)
}

@Test func secretModelDropsAStaleLoadAfterHideAndReveal() {
    var model = LumenSecretValueModel()
    _ = model.reveal(hasValue: false, canLoad: true)
    let stale = model.operation
    model.hide(cacheOnHide: true)
    _ = model.reveal(hasValue: false, canLoad: true)
    let current = model.operation
    // The first load finishes late: it is dropped, cached nowhere, and the second load still applies.
    let lateValue = model.finishLoad("old", request: stale, taskCancelled: false, cacheOnHide: true,
                                     hidesWhenInactive: true)
    #expect(!lateValue)
    #expect(model.state == .loading)
    #expect(model.cache == nil)
    let lateFailure = model.failLoad(request: stale, taskCancelled: false)
    #expect(!lateFailure)
    #expect(model.state == .loading)
    let currentValue = model.finishLoad("new", request: current, taskCancelled: false, cacheOnHide: true,
                                        hidesWhenInactive: true)
    #expect(currentValue)
    #expect(model.loaded == "new")
    // A load whose task the view cancelled is dropped too.
    var cancelled = LumenSecretValueModel()
    _ = cancelled.reveal(hasValue: false, canLoad: true)
    let cancelledValue = cancelled.finishLoad("x", request: cancelled.operation, taskCancelled: true,
                                              cacheOnHide: false, hidesWhenInactive: true)
    #expect(!cancelledValue)
}

@Test func secretModelRetriesAfterAFailure() {
    var model = LumenSecretValueModel()
    _ = model.reveal(hasValue: false, canLoad: true)
    let first = model.operation
    // A host's own cancellation or timeout arrives with the view's task still running: it fails.
    let failed = model.failLoad(request: first, taskCancelled: false)
    #expect(failed)
    #expect(model.state == .error)
    // Retry starts a new load with a new request, which keys a new task.
    #expect(model.reveal(hasValue: false, canLoad: true) == .loading)
    #expect(model.loadRequest != first)
    let retried = model.finishLoad("sk-live", request: model.operation, taskCancelled: false, cacheOnHide: false,
                                   hidesWhenInactive: true)
    #expect(retried)
    #expect(model.state == .revealed)
}

@Test func secretModelWaitsForAnActiveSceneBeforeShowingALoad() {
    var model = LumenSecretValueModel()
    model.appear(active: true)
    _ = model.reveal(hasValue: false, canLoad: true)
    // A credential prompt makes the scene inactive; the load keeps running.
    #expect(model.sceneChanged(active: false, hidesWhenInactive: true, cacheOnHide: false) == .none)
    let waiting = model.finishLoad("sk-live", request: model.operation, taskCancelled: false, cacheOnHide: false,
                                   hidesWhenInactive: true)
    #expect(waiting)
    #expect(model.state == .loading)
    #expect(model.revealWhenActive)
    #expect(model.sceneChanged(active: true, hidesWhenInactive: true, cacheOnHide: false) == .reveal)
    #expect(model.state == .revealed)
    // Going inactive again hides it.
    #expect(model.sceneChanged(active: false, hidesWhenInactive: true, cacheOnHide: false) == .hide)
    #expect(model.state == .hidden)
    #expect(model.loaded == nil)

    // A view that appears in an inactive scene knows it before any change arrives.
    var background = LumenSecretValueModel()
    background.appear(active: false)
    _ = background.reveal(hasValue: false, canLoad: true)
    _ = background.finishLoad("sk-live", request: background.operation, taskCancelled: false, cacheOnHide: false,
                              hidesWhenInactive: true)
    #expect(background.state == .loading)
    #expect(background.revealWhenActive)
}

@Test func secretModelAutoHidesOnlyTheRevealThatStartedTheTimer() {
    var model = LumenSecretValueModel()
    _ = model.reveal(hasValue: true, canLoad: false)
    let first = model.reveals
    model.hide(cacheOnHide: false)
    _ = model.reveal(hasValue: true, canLoad: false)
    let staleTimer = model.autoHide(reveal: first, cacheOnHide: false)
    #expect(!staleTimer)
    #expect(model.state == .revealed)
    let currentTimer = model.autoHide(reveal: model.reveals, cacheOnHide: false)
    #expect(currentTimer)
    #expect(model.state == .hidden)
}

@Test func secretCopyFeedbackRestartsOnEveryCopy() {
    var model = LumenSecretValueModel()
    model.copied(true)
    let first = model.copyFeedback
    #expect(first.state == .copied)
    // A second copy with the same result is a new value, so the reset timer keyed on it restarts.
    model.copied(true)
    let second = model.copyFeedback
    #expect(second.state == .copied)
    #expect(second != first)
    // The first timer ends without clearing the second copy's feedback.
    model.resetCopyFeedback(serial: first.serial)
    #expect(model.copyFeedback == second)
    model.resetCopyFeedback(serial: second.serial)
    #expect(model.copyFeedback.state == .idle)
    // The next copy is new even after a reset.
    model.copied(false)
    #expect(model.copyFeedback.state == .failed)
    #expect(model.copyFeedback.serial > second.serial)
    // Hiding returns the action to Copy.
    model.hide(cacheOnHide: false)
    #expect(model.copyFeedback.state == .idle)
}

// MARK: - Change summary

@Test func changeSummaryRowsReadInOrder() {
    let item = LumenChangeSummaryItem(id: "owner", label: "Owner", before: "Alice", after: "Bob", changed: true)
    #expect(item.accessibilityLabel(beforeLabel: "Before", afterLabel: "After", changedLabel: "Changed",
                                    unchangedLabel: "Unchanged") == "Owner, Changed, Before Alice, After Bob")
    let same = LumenChangeSummaryItem(id: "plan", label: "Plan", before: "Pro", after: "Pro", changed: false)
    #expect(same.accessibilityLabel(beforeLabel: "Antes", afterLabel: "Después", changedLabel: "Cambiado",
                                    unchangedLabel: "Sin cambios") == "Plan, Sin cambios, Antes Pro, Después Pro")
}

// MARK: - Toasts

@Test func toastContentResolvesDefaults() {
    let blank = LumenToastContent("  ", description: " ")
    #expect(blank.resolvedTitle == "Notification")
    #expect(blank.resolvedDescription == nil)
    #expect(blank.resolvedAnnouncement == .polite)
    #expect(blank.duration == 5)
    let failure = LumenToastContent("Upload failed", description: "Try again.", variant: .destructive)
    #expect(failure.resolvedAnnouncement == .assertive)
    #expect(failure.announcementText == "Upload failed. Try again.")
    #expect(LumenToastContent("Saved", variant: .destructive, announce: .off).resolvedAnnouncement == .off)
}

@Test func toastDurationsTreatInvalidValuesAsPersistent() {
    #expect(LumenToastRules.duration(5) == 5)
    #expect(LumenToastRules.duration(0) == nil)
    #expect(LumenToastRules.duration(-2) == nil)
    #expect(LumenToastRules.duration(.infinity) == nil)
    #expect(LumenToastRules.duration(.nan) == nil)
    #expect(LumenToastRules.maxCount(0) == 3)
    #expect(LumenToastRules.maxCount(-1) == 3)
    #expect(LumenToastRules.maxCount(5) == 5)
}

@Test func toastOverflowClosesTheOldestFirst() {
    #expect(LumenToastRules.overflow(["a", "b", "c", "d", "e"], maxCount: 3) == ["a", "b"])
    #expect(LumenToastRules.overflow(["a", "b"], maxCount: 3).isEmpty)
    #expect(LumenToastRules.overflow(["a", "b", "c", "d"], maxCount: 0) == ["a"])
}

@Test func toastsStackWithTheNewestNearestTheEdge() {
    #expect(LumenToastRules.drawingOrder(["old", "new"], placement: .bottomRight) == ["old", "new"])
    #expect(LumenToastRules.drawingOrder(["old", "new"], placement: .topCenter) == ["new", "old"])
    #expect(LumenToastPlacement.allCases.filter(\.isTop).count == 3)
    #expect(LumenToastPlacement.allCases.filter(\.isCenter) == [.topCenter, .bottomCenter])
}

@Test func toastQueueStateShowsUpdatesAndDismisses() {
    var state = LumenToastQueueState()
    let first = state.show(LumenToastContent("Saved"), id: nil)
    let second = state.show(LumenToastContent("Synced"), id: "  ")
    #expect(first != second)
    #expect(state.items.map(\.id) == [first, second])

    let revision = state.items[0].revision
    let custom = state.show(LumenToastContent("Saved again"), id: first)
    #expect(custom == first)
    #expect(state.items.count == 2)
    #expect(state.items.map(\.id) == [second, first])
    #expect(state.items[1].content.title == "Saved again")
    #expect(state.items[1].revision > revision)

    #expect(state.update(second) { $0.description = "All devices" })
    #expect(state.items[0].content.description == "All devices")
    #expect(!state.update("missing") { $0.title = "Nope" })

    state.dismiss(first)
    #expect(state.items.map(\.id) == [second])
    state.dismissAll()
    #expect(state.items.isEmpty)
}

@Test func generatedToastIdsNeverReplaceAQueuedToast() {
    var state = LumenToastQueueState()
    // The host takes the ids the queue would generate next.
    _ = state.show(LumenToastContent("Host two"), id: "lumen-toast-2")
    _ = state.show(LumenToastContent("Host three"), id: "lumen-toast-3")
    let generated = state.show(LumenToastContent("Generated"), id: nil)
    #expect(generated != "lumen-toast-2")
    #expect(generated != "lumen-toast-3")
    #expect(state.items.map(\.content.title) == ["Host two", "Host three", "Generated"])
    #expect(Set(state.items.map(\.id)).count == 3)
}

@Test func reshowingAToastMovesItToTheNewestPlace() {
    var state = LumenToastQueueState()
    _ = state.show(LumenToastContent("Saved"), id: "a")
    _ = state.show(LumenToastContent("Synced"), id: "b")
    _ = state.show(LumenToastContent("Shared"), id: "c")
    // Showing "a" again replaces it and moves it to the newest place, as the web viewport does.
    _ = state.show(LumenToastContent("Saved again"), id: "a")
    #expect(state.items.map(\.id) == ["b", "c", "a"])
    #expect(state.items[2].content.title == "Saved again")
    // Updating keeps the toast where it is.
    #expect(state.update("b") { $0.title = "Synced everywhere" })
    #expect(state.items.map(\.id) == ["b", "c", "a"])
    // With the default cap of three, the re-shown toast is the last to overflow.
    _ = state.show(LumenToastContent("Exported"), id: "d")
    #expect(LumenToastRules.overflow(state.items.map(\.id), maxCount: 3) == ["b"])
}

@Test func toastTimersPauseOnFocusAndHoldActionsForVoiceOver() {
    #expect(!LumenToastRules.paused(hovering: false, touching: false, focused: false))
    #expect(LumenToastRules.paused(hovering: true, touching: false, focused: false))
    #expect(LumenToastRules.paused(hovering: false, touching: true, focused: false))
    #expect(LumenToastRules.paused(hovering: false, touching: false, focused: true))
    #expect(LumenToastRules.holds(voiceOver: true, hasAction: true))
    #expect(!LumenToastRules.holds(voiceOver: true, hasAction: false))
    #expect(!LumenToastRules.holds(voiceOver: false, hasAction: true))
}

@Test func reshowingAToastAnnouncesItAgainEvenUnchanged() {
    var state = LumenToastQueueState()
    let id = state.show(LumenToastContent("Saved"), id: "save")
    let revision = state.items[0].revision
    // The row announces on every new revision, so identical text still gets a new one.
    #expect(state.show(LumenToastContent("Saved"), id: id) == id)
    #expect(state.items.count == 1)
    #expect(state.items[0].revision > revision)
}

@Test func toastUpdatesRecomputeTheDefaultAnnouncement() {
    var state = LumenToastQueueState()
    let id = state.show(LumenToastContent("Uploading"), id: nil)
    #expect(state.items[0].content.resolvedAnnouncement == .polite)
    state.update(id) { $0.variant = .destructive }
    #expect(state.items[0].content.resolvedAnnouncement == .assertive)
    state.update(id) { $0.announce = .polite }
    #expect(state.items[0].content.resolvedAnnouncement == .polite)
}

@Test func toastCountdownPausesAndResumesWithTheTimeLeft() {
    let start = Date(timeIntervalSinceReferenceDate: 0)
    var countdown = LumenToastCountdown(revision: 1, duration: 5)
    #expect(countdown.remaining(at: start) == 5)
    countdown.resume(at: start)
    #expect(countdown.remaining(at: start.addingTimeInterval(2)) == 3)
    countdown.pause(at: start.addingTimeInterval(2))
    #expect(countdown.remaining(at: start.addingTimeInterval(60)) == 3)
    countdown.resume(at: start.addingTimeInterval(60))
    countdown.resume(at: start.addingTimeInterval(61))
    #expect(countdown.remaining(at: start.addingTimeInterval(62)) == 1)
    #expect(countdown.remaining(at: start.addingTimeInterval(99)) == 0)
}

@MainActor
@Test func toastQueuePublishesItsToasts() {
    let queue = LumenToastQueue()
    let id = queue.show("Saved", description: "Your changes are live.", variant: .success)
    queue.show("Heads up", duration: 0, id: "persistent")
    #expect(queue.toasts.map(\.id) == [id, "persistent"])
    #expect(queue.update("persistent") { $0.title = "Still here" })
    #expect(queue.toasts[1].content.title == "Still here")
    queue.dismiss(id)
    #expect(queue.toasts.map(\.id) == ["persistent"])
    queue.dismissAll()
    #expect(queue.toasts.isEmpty)
}

// MARK: - List box

@Test func listBoxKeepsTheFirstOptionForEachValue() {
    let options = LumenListBoxRules.options([
        LumenListBoxOption("Amina", value: "amina"),
        LumenListBoxOption("Amina again", value: "amina"),
        "Bruno"
    ])
    #expect(options.map(\.label) == ["Amina", "Bruno"])
    #expect(options[1].value == "Bruno")
}

@Test func listBoxGroupsConsecutiveSections() {
    let sections = LumenListBoxRules.sections([
        LumenListBoxOption("Amina", section: "Design"),
        LumenListBoxOption("Bruno", section: " Design"),
        LumenListBoxOption("Chen", section: "Design"),
        LumenListBoxOption("Dana", section: " "),
        LumenListBoxOption("Eli"),
        LumenListBoxOption("Femi", section: "Design")
    ])
    #expect(sections.map(\.title) == ["Design", " Design", "Design", nil, "Design"])
    #expect(sections.map(\.start) == [0, 1, 2, 3, 5])
    #expect(sections[3].options.map(\.label) == ["Dana", "Eli"])
}

@Test func listBoxSelectionRules() {
    #expect(LumenListBoxRules.selecting("a", in: ["b"], multiple: false) == ["a"])
    #expect(LumenListBoxRules.selecting("a", in: ["a"], multiple: false) == ["a"])
    #expect(LumenListBoxRules.selecting("a", in: ["b"], multiple: true) == ["a", "b"])
    #expect(LumenListBoxRules.selecting("a", in: ["a", "b"], multiple: true) == ["b"])
}

@Test func listBoxKeyboardSkipsDisabledOptionsAndWraps() {
    let options = [
        LumenListBoxOption("Amina", disabled: true),
        LumenListBoxOption("Bruno"),
        LumenListBoxOption("Chen", disabled: true),
        LumenListBoxOption("Dana")
    ]
    #expect(LumenListBoxRules.move(options, from: nil, .next) == 1)
    #expect(LumenListBoxRules.move(options, from: 1, .next) == 3)
    #expect(LumenListBoxRules.move(options, from: 3, .next) == 1)
    #expect(LumenListBoxRules.move(options, from: 1, .previous) == 3)
    #expect(LumenListBoxRules.move(options, from: nil, .previous) == 3)
    #expect(LumenListBoxRules.move(options, from: 3, .first) == 1)
    #expect(LumenListBoxRules.move(options, from: 1, .last) == 3)
    #expect(LumenListBoxRules.move([LumenListBoxOption("Off", disabled: true)], from: nil, .next) == nil)
    #expect(LumenListBoxRules.resolvedActive(options, active: 0, selection: ["Dana"]) == 3)
    #expect(LumenListBoxRules.resolvedActive(options, active: 1, selection: ["Dana"]) == 1)
    #expect(LumenListBoxRules.resolvedActive(options, active: nil, selection: []) == 1)
}

@Test func listBoxHighlightFollowsFocusOrAutoFocusWhereTheListCannotFocus() {
    #expect(LumenListBoxRules.showsHighlight(focused: true, autoFocused: false, focusable: true, interactive: true))
    #expect(!LumenListBoxRules.showsHighlight(focused: false, autoFocused: true, focusable: true, interactive: true))
    // iOS 16 can't focus the list, so autoFocus alone keeps the highlight while the list is interactive.
    #expect(LumenListBoxRules.showsHighlight(focused: false, autoFocused: true, focusable: false, interactive: true))
    #expect(!LumenListBoxRules.showsHighlight(focused: false, autoFocused: true, focusable: false, interactive: false))
    #expect(!LumenListBoxRules.showsHighlight(focused: false, autoFocused: false, focusable: false, interactive: true))
}

@Test func listBoxTypeaheadMatchesEnabledLabelPrefixes() {
    let options = [LumenListBoxOption("Bruno", disabled: true), LumenListBoxOption("Bea"), LumenListBoxOption("Chen")]
    #expect(LumenListBoxRules.typeahead(options, query: "b") == 1)
    #expect(LumenListBoxRules.typeahead(options, query: "CH") == 2)
    #expect(LumenListBoxRules.typeahead(options, query: "z") == nil)
    #expect(LumenListBoxRules.typeahead(options, query: "") == nil)
    let start = Date(timeIntervalSinceReferenceDate: 0)
    #expect(LumenListBoxRules.typeaheadQuery("b", lastKey: start, now: start.addingTimeInterval(0.3), typed: "e") == "be")
    #expect(LumenListBoxRules.typeaheadQuery("b", lastKey: start, now: start.addingTimeInterval(0.8), typed: "c") == "c")
}

@Test func listBoxHugsMeasuredRowsUpToTheCap() {
    // Short lists hug their rows and don't scroll.
    #expect(LumenListBoxRules.height(content: 180, maxHeight: 288) == 180)
    #expect(!LumenListBoxRules.scrolls(content: 180, maxHeight: 288))
    #expect(!LumenListBoxRules.scrolls(content: 288, maxHeight: 288))
    // Described rows or large Dynamic Type measure taller; the cap still holds and the rows scroll.
    #expect(LumenListBoxRules.height(content: 1_240, maxHeight: 288) == 288)
    #expect(LumenListBoxRules.scrolls(content: 1_240, maxHeight: 288))
    // Before the first measurement the list takes the cap and may scroll.
    #expect(LumenListBoxRules.height(content: nil, maxHeight: 288) == 288)
    #expect(LumenListBoxRules.scrolls(content: nil, maxHeight: 288))
    #expect(LumenListBoxRules.height(content: .infinity, maxHeight: 120) == 120)
    #expect(LumenListBoxRules.height(content: -4, maxHeight: 120) == 0)
}

@Test func listBoxChoosesOnlyEnabledOptions() {
    let options = [LumenListBoxOption("Amina"), LumenListBoxOption("Bruno", value: "b", disabled: true)]
    #expect(LumenListBoxRules.choice(options, at: 0, enabled: true) == "Amina")
    #expect(LumenListBoxRules.choice(options, at: 1, enabled: true) == nil)
    #expect(LumenListBoxRules.choice(options, at: 2, enabled: true) == nil)
    #expect(LumenListBoxRules.choice(options, at: -1, enabled: true) == nil)
    // A disabled or loading list selects nothing.
    #expect(LumenListBoxRules.choice(options, at: 0, enabled: false) == nil)
}

#if os(iOS) || os(macOS) || os(visionOS)
@available(iOS 17, macOS 14, *)
@Test func listBoxMapsKeysToActions() {
    #expect(LumenListBoxRules.key(.downArrow, characters: "", modifiers: []) == .next)
    #expect(LumenListBoxRules.key(.upArrow, characters: "", modifiers: []) == .previous)
    #expect(LumenListBoxRules.key(.home, characters: "", modifiers: []) == .first)
    #expect(LumenListBoxRules.key(.end, characters: "", modifiers: []) == .last)
    #expect(LumenListBoxRules.key(.space, characters: " ", modifiers: []) == .select)
    #expect(LumenListBoxRules.key(.return, characters: "\r", modifiers: []) == .select)
    #expect(LumenListBoxRules.key(KeyEquivalent("b"), characters: "b", modifiers: []) == .character("b"))
    #expect(LumenListBoxRules.key(KeyEquivalent("B"), characters: "B", modifiers: .shift) == .character("B"))
    // System chords and keys without one printable character are left alone.
    #expect(LumenListBoxRules.key(KeyEquivalent("a"), characters: "a", modifiers: .command) == nil)
    #expect(LumenListBoxRules.key(.downArrow, characters: "", modifiers: .option) == nil)
    #expect(LumenListBoxRules.key(.tab, characters: "\t", modifiers: []) == nil)
    #expect(LumenListBoxRules.key(.escape, characters: "\u{1b}", modifiers: []) == nil)
}
#endif
