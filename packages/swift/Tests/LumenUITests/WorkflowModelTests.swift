import Foundation
import SwiftUI
import Testing
@testable import LumenUI

private let english = Locale(identifier: "en_US")

private func status(_ text: String, _ configuration: LumenCharacterCountConfiguration) -> LumenCharacterCountStatus {
    LumenCharacterCountStatus(
        text,
        configuration: configuration,
        remainingLabel: { LumenCountTemplate.charactersLeft.format($0, locale: english) },
        overLabel: { LumenCountTemplate.charactersOver.format($0, locale: english) }
    )
}

private func text(_ count: Int) -> String { String(repeating: "a", count: count) }

// MARK: - Count copy

@Test func countTemplatesPickEnglishFormsAndFormatTheCount() {
    #expect(LumenCountTemplate.charactersLeft.format(1, locale: english) == "1 character left")
    #expect(LumenCountTemplate.charactersLeft.format(0, locale: english) == "0 characters left")
    #expect(LumenCountTemplate.charactersLeft.format(2, locale: english) == "2 characters left")
    #expect(LumenCountTemplate.charactersOver.format(1, locale: english) == "1 character over the limit")
    #expect(LumenCountTemplate.charactersOver.format(1200, locale: english) == "1,200 characters over the limit")
    #expect(LumenCountTemplate.selected.format(3, locale: english) == "3 selected")
}

@Test func countTemplatesLetAnExplicitZeroWinAndReplaceEveryToken() {
    let template = LumenCountTemplate(zero: "Nothing selected", one: "{count} item", other: "{count} items ({count})")
    #expect(template.format(0, locale: english) == "Nothing selected")
    #expect(template.format(1, locale: english) == "1 item")
    #expect(template.format(2, locale: english) == "2 items (2)")
    #expect(LumenCountTemplate(other: "{count} selected").format(0, locale: english) == "0 selected")
}

// MARK: - Character count

@Test func characterCountResolvesLimitsAndThresholdsLikeCore() {
    #expect(LumenCharacterCountConfiguration(max: 1).max == 1)
    #expect(LumenCharacterCountConfiguration(max: 1_000_000_000).max == 1_000_000_000)
    for invalid in [0, -1, Int.min, 1_000_000_001, Int.max] {
        #expect(LumenCharacterCountConfiguration(max: invalid).max == nil)
    }
    #expect(LumenCharacterCountConfiguration(max: 10).thresholds == [20, 10, 0])
    #expect(LumenCharacterCountConfiguration.thresholds([0, 5, 5, -1, 30, 1_000_000_001]) == [30, 5, 0])
    #expect(LumenCharacterCountConfiguration.thresholds([]).isEmpty)
    let many = LumenCharacterCountConfiguration.thresholds(Array(0..<40))
    #expect(many.count == 12)
    #expect(many == Array((0..<12).reversed()))
}

@Test func characterCountStatesFollowTheHighestThresholdBelowTheLimit() {
    let configuration = LumenCharacterCountConfiguration(max: 30)
    #expect(configuration.nearThreshold == 20)
    #expect(status(text(9), configuration).state == .within)
    #expect(status(text(10), configuration).state == .near)
    #expect(status(text(10), configuration).text == "20 characters left")
    #expect(status(text(30), configuration).state == .near)
    let over = status(text(31), configuration)
    #expect(over.state == .over)
    #expect(over.remaining == -1)
    #expect(over.text == "1 character over the limit")
    // A limit at or below every threshold uses the next one down, and none leaves it within.
    #expect(LumenCharacterCountConfiguration(max: 15).nearThreshold == 10)
    #expect(LumenCharacterCountConfiguration(max: 15, announceAt: [20]).nearThreshold == nil)
    #expect(status(text(15), LumenCharacterCountConfiguration(max: 15, announceAt: [20])).state == .within)
}

@Test func characterCountCountsGraphemeClustersAndNeverTruncates() {
    let configuration = LumenCharacterCountConfiguration(max: 3)
    let value = status("e\u{301}👍🏽👨‍👩‍👧‍👦🇨🇴", configuration)
    #expect(value.count == 4)
    #expect(value.remaining == -1)
    #expect(value.state == .over)
}

@Test func characterCountWithoutAValidLimitHasNoText() {
    let value = status("Not counted", LumenCharacterCountConfiguration(max: 0))
    #expect(value.max == nil)
    #expect(value.text.isEmpty)
    #expect(value.state == .within)
}

@Test func characterCountAnnouncesOnlyThresholdCrossingsAndLimitChanges() {
    let configuration = LumenCharacterCountConfiguration(max: 30)
    let announce = { (previous: LumenCharacterCountStatus?, next: LumenCharacterCountStatus) in
        LumenCharacterCountStatus.announcement(configuration, previous: previous, next: next)
    }
    // The first value is silent, even when it is already near or over the limit.
    #expect(announce(nil, status(text(25), configuration)) == nil)
    // Typing across 20 left announces once; the next keystroke stays silent.
    #expect(announce(status(text(9), configuration), status(text(10), configuration)) == "20 characters left")
    #expect(announce(status(text(10), configuration), status(text(11), configuration)) == nil)
    // A paste that jumps several thresholds announces once.
    #expect(announce(status(text(5), configuration), status(text(30), configuration)) == "0 characters left")
    // Deleting back across a threshold is silent.
    #expect(announce(status(text(21), configuration), status(text(19), configuration)) == nil)
    // Going over and coming back within the limit announce.
    #expect(announce(status(text(30), configuration), status(text(31), configuration)) == "1 character over the limit")
    #expect(announce(status(text(31), configuration), status(text(32), configuration)) == nil)
    #expect(announce(status(text(31), configuration), status(text(30), configuration)) == "0 characters left")
}

@Test func characterCountStaysSilentWhenTheLimitChanges() {
    let before = LumenCharacterCountConfiguration(max: 30)
    let after = LumenCharacterCountConfiguration(max: 12)
    #expect(LumenCharacterCountStatus.announcement(after, previous: status(text(10), before),
                                                   next: status(text(10), after)) == nil)
    let invalid = LumenCharacterCountConfiguration(max: 0)
    #expect(LumenCharacterCountStatus.announcement(invalid, previous: status(text(1), invalid),
                                                   next: status(text(2), invalid)) == nil)
}

// MARK: - Form errors

@Test func formErrorsTrimDropBlanksAndListFormMessagesFirst() {
    let errors = LumenFormErrors(
        fields: [
            .init(name: " email ", message: "  Enter an email address. "),
            .init(name: "", message: "Orphan message"),
            .init(name: "password", message: " \n "),
            .init(name: "terms", message: "Accept the terms.", focusable: false)
        ],
        form: ["  Check the highlighted fields. ", "", "   "]
    )
    #expect(errors.form == ["Check the highlighted fields."])
    #expect(errors.fields == [
        LumenFieldError(name: "email", message: "Enter an email address."),
        LumenFieldError(name: "terms", message: "Accept the terms.", focusable: false)
    ])
    #expect(errors.entries.map(\.message) == ["Check the highlighted fields.", "Enter an email address.", "Accept the terms."])
    #expect(errors.entries[0].field == nil)
    #expect(!errors.isEmpty)
    #expect(LumenFormErrors().isEmpty)
    #expect(LumenFormErrors(fields: [.init(name: " ", message: "x")], form: [" "]).isEmpty)
}

@Test func formErrorsKeepEveryMessageForARepeatedFieldName() {
    let errors = LumenFormErrors(fields: [.init(name: "email", message: "Required"),
                                          .init(name: "name", message: "Too short"),
                                          .init(name: " email ", message: "Invalid", focusable: false),
                                          .init(name: "name", message: " "),
                                          .init(name: "email", message: "Required")],
                                 form: ["Try again", "Try again"])
    // As in `normalizeLumenFormErrors`, only blank entries are dropped; repeats stay in order.
    #expect(errors.fields == [.init(name: "email", message: "Required"),
                              .init(name: "name", message: "Too short"),
                              .init(name: "email", message: "Invalid", focusable: false),
                              .init(name: "email", message: "Required")])
    #expect(errors.entries.map(\.message) == ["Try again", "Try again", "Required", "Too short", "Invalid",
                                               "Required"])
    #expect(errors.entries.compactMap(\.field?.name) == ["email", "name", "email", "email"])
}

@Test func firstOccurrencesKeepTheFirstOfEachKeyInOrder() {
    #expect(lumenFirstOccurrences([3, 1, 3, 2, 1, 4]) { $0 } == [3, 1, 2, 4])
    #expect(lumenFirstOccurrences([Int]()) { $0 }.isEmpty)
    let pairs = [("a", 1), ("b", 2), ("a", 3), ("c", 4), ("b", 5)]
    #expect(lumenFirstOccurrences(pairs) { $0.0 }.map { $0.1 } == [1, 2, 4])
}

@Test func occurrenceKeysStayUniqueWhenIdsRepeat() {
    let keys = lumenOccurrenceKeys(["a", "b", "a", "a", "b"])
    #expect(keys.map(\.id) == ["a", "b", "a", "a", "b"])
    #expect(keys.map(\.occurrence) == [0, 0, 1, 2, 1])
    #expect(Set(keys).count == keys.count)
    // A later repeat leaves the earlier keys as they were.
    #expect(Array(lumenOccurrenceKeys(["a", "b", "a", "a", "b", "a"]).prefix(5)) == keys)
    #expect(lumenOccurrenceKeys([]).isEmpty)
}

@Test func errorSummaryEntriesAreActionsOnlyForFocusableFieldsWithAHandler() {
    let errors = LumenFormErrors(fields: [.init(name: "email", message: "Required"),
                                          .init(name: "terms", message: "Accept", focusable: false)],
                                 form: ["Form message"])
    let entries = errors.entries
    #expect(!entries[0].isActionable(hasHandler: true))
    #expect(entries[1].isActionable(hasHandler: true))
    #expect(!entries[1].isActionable(hasHandler: false))
    #expect(!entries[2].isActionable(hasHandler: true))
}

// MARK: - Selection bar

@Test func selectionCountsAreNonnegativeAndDelaysFallBack() {
    #expect(LumenSelectionBarCopy.count(-4) == 0)
    #expect(LumenSelectionBarCopy.count(0) == 0)
    #expect(LumenSelectionBarCopy.count(12) == 12)
    #expect(LumenSelectionBarCopy.delay(0.2) == 0.2)
    #expect(LumenSelectionBarCopy.delay(0) == 0)
    #expect(LumenSelectionBarCopy.delay(-1) == 0.75)
    #expect(LumenSelectionBarCopy.delay(.nan) == 0.75)
    #expect(LumenSelectionBarCopy.delay(.infinity) == 0.75)
}

@Test func selectionDelaysAreCappedAtAMinuteAndConvertWithoutTrapping() {
    #expect(LumenSelectionBarCopy.delay(60) == 60)
    #expect(LumenSelectionBarCopy.delay(120) == 60)
    #expect(LumenSelectionBarCopy.delay(.greatestFiniteMagnitude) == 60)
    #expect(LumenSelectionBarCopy.delay(-.infinity) == 0.75)
    #expect(LumenSelectionBarCopy.nanoseconds(0.2) == 200_000_000)
    #expect(LumenSelectionBarCopy.nanoseconds(0) == 0)
    #expect(LumenSelectionBarCopy.nanoseconds(1e30) == 60_000_000_000)
    #expect(LumenSelectionBarCopy.nanoseconds(-1) == 750_000_000)
    #expect(LumenSelectionBarCopy.nanoseconds(.nan) == 750_000_000)
    #expect(LumenSelectionBarCopy.nanoseconds(.infinity) == 750_000_000)
    #expect(LumenSelectionBarCopy.nanoseconds(-.greatestFiniteMagnitude) == 750_000_000)
}

@Test func selectionAnnouncementsSkipUnchangedCountsAndAnnounceClearing() {
    let announce = { (previous: Int, next: Int) in
        LumenSelectionBarCopy.announcement(previous: previous, next: next,
                                           countText: LumenCountTemplate.selected.format(next, locale: english),
                                           clearedLabel: "Selection cleared")
    }
    #expect(announce(3, 3) == nil)
    #expect(announce(0, 1) == "1 selected")
    #expect(announce(2, 1_500) == "1,500 selected")
    #expect(announce(4, 0) == "Selection cleared")
    #expect(announce(0, 0) == nil)
}

@Test func throttledAnnouncementsSpeakOncePerDelayWithTheLatestMessage() {
    var announcer = LumenThrottledAnnouncement()
    // `#expect` can't call a mutating method, so each result is read first.
    // The first message schedules one flush; later ones only replace the pending message.
    let scheduled = [announcer.enqueue("1 selected"), announcer.enqueue("2 selected"),
                     announcer.enqueue("3 selected")]
    #expect(scheduled == [true, false, false])
    let flushed = [announcer.flush(), announcer.flush()]
    #expect(flushed == ["3 selected", nil])
    // After a flush the next message schedules again.
    let rescheduled = announcer.enqueue("Selection cleared")
    #expect(rescheduled)
    announcer.cancel()
    #expect(announcer.pending == nil)
    #expect(!announcer.isScheduled)
    let afterCancel = announcer.enqueue("4 selected")
    #expect(afterCancel)
}

// MARK: - Steps, badges, groups and attachments

@Test func stepsStartFallsBackBeyondOneMillion() {
    #expect(LumenStepsNumbering.start(1) == 1)
    #expect(LumenStepsNumbering.start(0) == 0)
    #expect(LumenStepsNumbering.start(-3) == -3)
    #expect(LumenStepsNumbering.start(1_000_000) == 1_000_000)
    #expect(LumenStepsNumbering.start(-1_000_000) == -1_000_000)
    #expect(LumenStepsNumbering.start(1_000_001) == 1)
    #expect(LumenStepsNumbering.start(-1_000_001) == 1)
    #expect(LumenStepsNumbering.start(Int.min) == 1)
    #expect(LumenStepsNumbering.start(Int.max) == 1)
}

@Test func stepAccessibleTitlesAnnounceTheDisplayedNumber() {
    #expect(LumenStepsNumbering.accessibilityTitle(number: 3, title: "Invite your team") == "3. Invite your team")
    #expect(LumenStepsNumbering.accessibilityTitle(number: 0, title: "Prepare") == "0. Prepare")
    #expect(LumenStepsNumbering.accessibilityTitle(number: -2, title: "Plan") == "-2. Plan")
}

@MainActor
@Test func stepsKeepEveryRepeatedStepWithItsOwnNumber() {
    let steps = LumenSteps([LumenStep(id: "install", title: "Install"),
                            LumenStep(id: "import", title: "Import"),
                            LumenStep(id: "install", title: "Install again"),
                            LumenStep(title: "Install", body: "A repeated title is a repeated id."),
                            LumenStep(id: "import", title: "Import the styles")], start: 4)
    let rows = steps.rows
    #expect(rows.map(\.accessibilityTitle) == ["4. Install", "5. Import", "6. Install again", "7. Install",
                                                "8. Import the styles"])
    #expect(rows.map(\.number) == [4, 5, 6, 7, 8])
    #expect(Set(rows.map(\.id)).count == rows.count)
    _ = steps.body
}

@Test func stepIdentifiersDefaultToTheTitle() {
    #expect(LumenStep(title: "Install").id == "Install")
    #expect(LumenStep(id: "install", title: "Install", body: "Add the package.").id == "install")
}

@Test func floatingBadgeCapsHidesZeroAndClampsInvalidInput() {
    let badge = { (count: Int, max: Int, showZero: Bool) in
        LumenFloatingBadgeCount.text(count: count, max: max, showZero: showZero, locale: english)
    }
    #expect(badge(3, 99, false) == "3")
    #expect(badge(99, 99, false) == "99")
    #expect(badge(100, 99, false) == "99+")
    #expect(badge(12, 9, false) == "9+")
    #expect(badge(0, 99, false) == nil)
    #expect(badge(0, 99, true) == "0")
    #expect(badge(-5, 99, false) == nil)
    #expect(badge(-5, 99, true) == "0")
    #expect(badge(150, 0, false) == "99+")
    #expect(badge(150, -10, false) == "99+")
    #expect(badge(Int.max, 999, false) == "999+")
    #expect(badge(5_000, 1_000, false) == "1,000+")
}

@Test func statGroupColumnsFitTheMinimumWidthAndNeverExceedTheItems() {
    let columns = { (width: CGFloat, items: Int) in
        LumenStatGroupColumns.count(width: width, minimumWidth: 160, spacing: 16, itemCount: items)
    }
    #expect(columns(358, 4) == 2)
    #expect(columns(336, 4) == 2)
    #expect(columns(335, 4) == 1)
    #expect(columns(1_000, 4) == 4)
    #expect(columns(1_000, 3) == 3)
    #expect(columns(100, 4) == 1)
    #expect(columns(500, 0) == 0)
    #expect(columns(.infinity, 4) == 4)
    #expect(columns(0, 4) == 1)
    // Divided groups have no gap; invalid minimum widths use 160 points.
    #expect(LumenStatGroupColumns.count(width: 480, minimumWidth: 160, spacing: 0, itemCount: 6) == 3)
    #expect(LumenStatGroupColumns.count(width: 480, minimumWidth: .nan, spacing: 0, itemCount: 6) == 3)
    #expect(LumenStatGroupColumns.count(width: 480, minimumWidth: -1, spacing: 0, itemCount: 6) == 3)
}

@Test func attachmentSweepTravelsInTheReadingDirectionAndRepeats() {
    let width: CGFloat = 100
    #expect(LumenAttachmentSweep.offset(elapsed: 0, width: width) == -120)
    #expect(abs(LumenAttachmentSweep.offset(elapsed: 0.8, width: width)) < 0.0001)
    #expect(LumenAttachmentSweep.offset(elapsed: 1.6, width: width) == -120)
    #expect(LumenAttachmentSweep.offset(elapsed: 0.4, width: width) < LumenAttachmentSweep.offset(elapsed: 1.2, width: width))
    #expect(LumenAttachmentSweep.offset(elapsed: -0.8, width: width) == LumenAttachmentSweep.offset(elapsed: 0.8, width: width))
    #expect(LumenAttachmentSweep.offset(elapsed: .nan, width: width) == -120)
    #expect(LumenAttachmentSweep.offset(elapsed: 1, width: 0) == 0)
}

@Test func growRowsWrapAtTheBasisAndLetTheFirstControlGrowTwiceAsFast() {
    // Two 192-point controls and an 8-point gap fit in 400 points; 8 points are left to share.
    let rows = LumenGrowRows.arrange(count: 3, width: 400, basis: 192, spacing: 8)
    #expect(rows.count == 2)
    #expect(rows[0].map(\.index) == [0, 1])
    #expect(abs(rows[0][0].width - (192 + 8 * 2 / 3)) < 0.0001)
    #expect(abs(rows[0][1].width - (192 + 8 / 3)) < 0.0001)
    #expect(rows[1] == [LumenGrowRows.Item(index: 2, width: 400)])
    // A row narrower than the basis shrinks its only control to fit.
    #expect(LumenGrowRows.arrange(count: 2, width: 150, basis: 192, spacing: 8)
        == [[LumenGrowRows.Item(index: 0, width: 150)], [LumenGrowRows.Item(index: 1, width: 150)]])
    #expect(LumenGrowRows.arrange(count: 0, width: 400, basis: 192, spacing: 8).isEmpty)
}

@Test func statGroupsReserveSpaceForLargerType() {
    func columns(_ scale: CGFloat) -> Int {
        let minimum = LumenStatGroupColumns.scaledMinimum(160, scale: scale)
        return LumenStatGroupColumns.count(width: 360, minimumWidth: minimum, spacing: 16, itemCount: 3)
    }
    #expect(columns(0.75) == 2)
    #expect(columns(1) == 2)
    #expect(columns(1.5) == 1)
    #expect(LumenStatGroupColumns.scaledMinimum(.nan, scale: 2) == 320)
}
