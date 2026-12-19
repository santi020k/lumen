import Foundation
import Testing
@testable import LumenUI

@Test func appVersionFormatsWithTheGivenPattern() {
    let version = LumenAppVersion(version: "2.1.0", build: "42")
    #expect(version.formatted() == "Version 2.1.0 (42)")
    #expect(version.formatted("Versión %@ (%@)") == "Versión 2.1.0 (42)")
}

@Test func feedbackDraftRequiresSubjectAndDetailsWithinLimits() {
    var draft = LumenFeedbackDraft()
    #expect(!draft.canSubmit)
    draft.subject = "  Crash  "
    draft.details = "The timer stops after the phone locks."
    #expect(draft.submission == LumenFeedbackSubmission(
        kind: .bug, subject: "Crash", details: "The timer stops after the phone locks.", email: nil
    ))
    draft.subject = "Hey"
    #expect(!draft.canSubmit, "A subject shorter than five characters is refused")
}

@Test func feedbackDraftCapsFieldsAtTheirMaximumLength() {
    var draft = LumenFeedbackDraft()
    draft.subject = String(repeating: "a", count: 500)
    draft.details = String(repeating: "b", count: 5_000)
    draft.email = String(repeating: "c", count: 400)
    #expect(draft.subject.count == 120)
    #expect(draft.details.count == 2_000)
    #expect(draft.email.count == 254)
}

@Test func feedbackDraftAcceptsAnEmptyOrWellFormedEmail() {
    var draft = LumenFeedbackDraft(kind: .idea, subject: "Dark mode", details: "A darker theme for night feeds, please.")
    #expect(draft.submission?.email == nil)
    draft.email = "not an email"
    #expect(!draft.canSubmit)
    draft.email = " person@example.com "
    #expect(draft.submission?.email == "person@example.com")
    #expect(draft.submission?.kind == .idea)
}

@Test func feedbackDraftResetKeepsTheKind() {
    var draft = LumenFeedbackDraft(kind: .idea, subject: "Widgets", details: "A lock screen widget would help.")
    draft.reset()
    #expect(draft == LumenFeedbackDraft(kind: .idea))
}
