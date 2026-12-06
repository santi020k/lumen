// cspell:words FEFF Helllo aend
import Foundation
import Testing
@testable import LumenUI

// MARK: - Status vocabularies

@Test func aiStatusVocabulariesMatchTheSharedContract() {
    #expect(LumenStreamStatus.allCases.map(\.rawValue) == ["idle", "streaming", "complete", "error", "canceled"])
    #expect(LumenToolStatus.allCases.map(\.rawValue) == ["queued", "running", "success", "error", "canceled"])
    #expect(LumenApprovalStatus.allCases.map(\.rawValue) == ["pending", "approved", "rejected"])
    #expect(LumenApprovalResponse.allCases.map(\.rawValue) == ["approve", "reject"])
    #expect(LumenMessageFeedback.allCases.map(\.rawValue) == ["positive", "negative"])
    #expect(LumenMessageSender.allCases.map(\.rawValue) == ["assistant", "user"])
}

// MARK: - Prompt composer

@Test func promptLimitNormalizesLikeCore() {
    #expect(normalizeLumenPromptLimit(4000) == 4000)
    #expect(normalizeLumenPromptLimit(1) == 1)
    #expect(normalizeLumenPromptLimit(120) == 120)
    // Below one falls back to the default rather than clamping to one.
    #expect(normalizeLumenPromptLimit(0) == 4000)
    #expect(normalizeLumenPromptLimit(-12) == 4000)
    #expect(normalizeLumenPromptLimit(Int.min) == 4000)
    #expect(normalizeLumenPromptLimit(Int.max) == 2_147_483_647)
}

@Test func promptSubmissionNeedsVisibleTextWithinTheLimit() {
    #expect(!canSubmitLumenPrompt(""))
    #expect(!canSubmitLumenPrompt("   "))
    #expect(!canSubmitLumenPrompt(" \n\t \n"))
    #expect(canSubmitLumenPrompt("  Summarize the release  "))
    #expect(canSubmitLumenPrompt("abcd", limit: 4))
    #expect(!canSubmitLumenPrompt("abcde", limit: 4))
    // The limit counts the untrimmed text, as the web `maxlength` does.
    #expect(!canSubmitLumenPrompt(" abcd", limit: 4))
    // An invalid limit falls back to the default.
    #expect(canSubmitLumenPrompt("abcde", limit: 0))
    // The limit counts UTF-16 code units: the emoji is two.
    #expect(!canSubmitLumenPrompt("👍", limit: 1))
    #expect(canSubmitLumenPrompt("👍", limit: 2))
}

@Test func promptTrimmingMatchesJavaScriptTrim() {
    // U+FEFF is JavaScript whitespace; U+0085 is not, although Foundation's newline set has it.
    #expect(lumenTrimmed("\u{FEFF} Summarize \u{3000}\u{2028}") == "Summarize")
    #expect(lumenTrimmed("\u{0085}x") == "\u{0085}x")
    #expect(lumenTrimmed("x\u{0085}") == "x\u{0085}")
    #expect(lumenTrimmed("\u{FEFF}") == "")
    #expect(lumenTrimmed("\t\n\u{0B}\u{0C}\r \u{A0}\u{1680}\u{2000}\u{200A}\u{2029}\u{202F}\u{205F}") == "")
    // A combining mark after a leading space survives, as in JavaScript.
    #expect(lumenTrimmed(" \u{301}x") == "\u{301}x")
    #expect(!canSubmitLumenPrompt("\u{FEFF}"))
    #expect(!canSubmitLumenPrompt("\u{FEFF}\u{3000}\n"))
    #expect(canSubmitLumenPrompt("\u{0085}"))
    #expect(canSubmitLumenPrompt("\u{0085}x"))
}

@Test func promptEditsFindTheChangedSegment() {
    let insert = lumenPromptEdit(from: "Hello world", to: "HelloX world")
    #expect(insert == LumenPromptEdit(prefix: "Hello", removed: "", inserted: "X", suffix: " world"))
    let replace = lumenPromptEdit(from: "Hello world", to: "Hello everyone")
    #expect(replace.prefix == "Hello " && replace.removed == "world" && replace.inserted == "everyone" && replace.suffix == "")
    let delete = lumenPromptEdit(from: "Hello world", to: "Hello")
    #expect(delete.prefix == "Hello" && delete.removed == " world" && delete.inserted.isEmpty && delete.suffix.isEmpty)
    // Repeated characters resolve to one insertion without splitting anything.
    let repeated = lumenPromptEdit(from: "Hello", to: "Helllo")
    #expect(repeated.removed.isEmpty && repeated.inserted == "l")
    // A combining mark replaces the whole character it joins.
    let accent = lumenPromptEdit(from: "cafe", to: "cafe\u{301}")
    #expect(accent.prefix == "caf" && accent.removed == "e" && accent.inserted == "e\u{301}")
    #expect(lumenPromptEdit(from: "same", to: "same") == LumenPromptEdit(prefix: "same", removed: "", inserted: "", suffix: ""))
}

@Test func promptLimitKeepsExistingTextWhenTypingMidText() {
    // Typing at the limit, at the end or in the middle, leaves the text unchanged.
    #expect(limitLumenPromptEdit(from: "Hello world!", to: "Hello world!x", limit: 12) == "Hello world!")
    #expect(limitLumenPromptEdit(from: "Hello world!", to: "HelloX world!", limit: 12) == "Hello world!")
    #expect(limitLumenPromptEdit(from: "Hello world!", to: "HelloX world!", limit: 13) == "HelloX world!")
    // Edits that fit pass through.
    #expect(limitLumenPromptEdit(from: "", to: "hello", limit: 10) == "hello")
    #expect(limitLumenPromptEdit(from: "hello", to: "hello", limit: 3) == "hello")
}

@Test func promptLimitTrimsOnlyTheInsertedText() {
    // A paste larger than the budget keeps the characters that fit and the existing tail.
    #expect(limitLumenPromptEdit(from: "Hello world", to: "HelloABCDEF world", limit: 14) == "HelloABC world")
    // A replaced selection keeps what fits of the replacement.
    #expect(limitLumenPromptEdit(from: "Hello world", to: "Hello everyone here", limit: 14) == "Hello everyone")
    // Replacing a selection frees its length for the replacement.
    #expect(limitLumenPromptEdit(from: "Hello world", to: "Hello everyone", limit: 11) == "Hello every")
    // A paste with no budget left is rejected whole.
    #expect(limitLumenPromptEdit(from: "Hello world", to: "Hello, big world", limit: 11) == "Hello world")
}

@Test func promptLimitAlwaysAllowsDeletion() {
    #expect(limitLumenPromptEdit(from: "Hello", to: "Hell", limit: 4000) == "Hell")
    // Host-supplied text over the limit can still shrink, one character or a selection at a time.
    #expect(limitLumenPromptEdit(from: "abcdefghij", to: "abcdefghi", limit: 5) == "abcdefghi")
    #expect(limitLumenPromptEdit(from: "abcdefghij", to: "abj", limit: 5) == "abj")
    // A replacement that does not lengthen over-limit text applies; growing it does not.
    #expect(limitLumenPromptEdit(from: "abcdefghij", to: "abcdefghiX", limit: 5) == "abcdefghiX")
    #expect(limitLumenPromptEdit(from: "abcdefghij", to: "abcdefghijX", limit: 5) == "abcdefghij")
}

@Test func promptLimitNeverSplitsCharactersAtTheBoundary() {
    // The emoji is two UTF-16 units: one unit of budget rejects it, two accept it.
    #expect(limitLumenPromptEdit(from: "abc", to: "abc👍", limit: 4) == "abc")
    #expect(limitLumenPromptEdit(from: "abc", to: "abc👍", limit: 5) == "abc👍")
    #expect(limitLumenPromptEdit(from: "ab", to: "abx👍y", limit: 4) == "abx")
    // A family emoji is one character of eight units and is never cut.
    #expect(limitLumenPromptEdit(from: "abc", to: "abc👨‍👩‍👧", limit: 8) == "abc")
    // A combining accent that would overflow keeps the bare letter.
    #expect(limitLumenPromptEdit(from: "cafe", to: "cafe\u{301}", limit: 4) == "cafe")
    #expect(limitLumenPromptEdit(from: "hello", to: "hello!", limit: 0) == "hello!")
}

@Test func promptLimitStaysLinearForLongPastes() {
    let pasted = String(repeating: "a", count: 1_000_000)
    let limited = limitLumenPromptEdit(from: "", to: pasted, limit: 4000)
    #expect(lumenPromptLength(limited) == 4000)
    let midText = limitLumenPromptEdit(from: "start end", to: "start " + pasted + "end", limit: 4000)
    #expect(midText.hasPrefix("start a") && midText.hasSuffix("aend") && lumenPromptLength(midText) == 4000)
    #expect(!canSubmitLumenPrompt(pasted))
    #expect(canSubmitLumenPrompt(limited))
}

@Test func returnPressesAreSingleLineBreakInsertions() {
    #expect(isLumenPromptReturnPress(from: "Hello", to: "Hello\n"))
    #expect(isLumenPromptReturnPress(from: "Hello", to: "Hel\nlo"))
    #expect(isLumenPromptReturnPress(from: "", to: "\n"))
    #expect(isLumenPromptReturnPress(from: "Line\n", to: "Line\n\n"))
    #expect(isLumenPromptReturnPress(from: "Hello", to: "Hello\r\n"))
    // Pastes, replaced selections, deletions and composition commits are not Return presses.
    #expect(!isLumenPromptReturnPress(from: "Hello", to: "Hello\n\n"))
    #expect(!isLumenPromptReturnPress(from: "Hello", to: "Hello x\n"))
    #expect(!isLumenPromptReturnPress(from: "Hello world", to: "Hello \n"))
    #expect(!isLumenPromptReturnPress(from: "Hello\n", to: "Hello"))
    #expect(!isLumenPromptReturnPress(from: "にほ", to: "日本\n"))
    #expect(!isLumenPromptReturnPress(from: "Hello", to: "Hello!"))
}

@Test func composerEditsSubmitOnReturnOnlyWhenAsked() {
    #expect(resolveLumenPromptEdit(from: "Hi", to: "Hi\n", limit: 4000, returnSubmits: true) == .submit)
    #expect(resolveLumenPromptEdit(from: "Hi", to: "Hi\n", limit: 4000, returnSubmits: false) == .update("Hi\n"))
    // Without submit, a line break at the limit is rejected like any other character.
    #expect(resolveLumenPromptEdit(from: "Hi", to: "Hi\n", limit: 2, returnSubmits: false) == .update("Hi"))
    // Return still submits at the limit, and other edits pass through the limit.
    #expect(resolveLumenPromptEdit(from: "Hi", to: "Hi\n", limit: 2, returnSubmits: true) == .submit)
    #expect(resolveLumenPromptEdit(from: "Hi", to: "Hi there", limit: 5, returnSubmits: true) == .update("Hi th"))
}

@Test func composerSendAndStopFollowTheWebComposer() {
    let ready = LumenPromptComposerState.resolve(text: " Hello ", limit: 4000, disabled: false, pending: false)
    #expect(ready == LumenPromptComposerState(canSend: true, showsStop: false, stopEnabled: false))

    #expect(!LumenPromptComposerState.resolve(text: "   ", limit: 4000, disabled: false, pending: false).canSend)
    #expect(!LumenPromptComposerState.resolve(text: "Hello", limit: 4, disabled: false, pending: false).canSend)
    #expect(!LumenPromptComposerState.resolve(text: "Hello", limit: 4000, disabled: true, pending: false).canSend)

    // While a response is pending, stop shows and send waits.
    let pending = LumenPromptComposerState.resolve(text: "Hello", limit: 4000, disabled: false, pending: true)
    #expect(pending == LumenPromptComposerState(canSend: false, showsStop: true, stopEnabled: true))

    // Disabled keeps stop visible but unavailable.
    let locked = LumenPromptComposerState.resolve(text: "Hello", limit: 4000, disabled: true, pending: true)
    #expect(locked == LumenPromptComposerState(canSend: false, showsStop: true, stopEnabled: false))
}

// MARK: - Reasoning

@Test func reasoningOpensWhileStreamingAndClosesOnceAfter() {
    #expect(resolveLumenReasoningOpen(open: false, previous: .idle, next: .streaming, userToggled: false))
    #expect(resolveLumenReasoningOpen(open: false, previous: .complete, next: .streaming, userToggled: false))
    #expect(!resolveLumenReasoningOpen(open: true, previous: .streaming, next: .complete, userToggled: false))
    #expect(!resolveLumenReasoningOpen(open: true, previous: .streaming, next: .error, userToggled: false))
    #expect(!resolveLumenReasoningOpen(open: true, previous: .streaming, next: .canceled, userToggled: false))
    // Without collapse-on-complete it stays open.
    #expect(resolveLumenReasoningOpen(open: true, previous: .streaming, next: .complete, userToggled: false,
                                      collapseOnComplete: false))
    // Changes that do not involve streaming keep the current state.
    #expect(resolveLumenReasoningOpen(open: true, previous: .complete, next: .error, userToggled: false))
    #expect(!resolveLumenReasoningOpen(open: false, previous: .idle, next: .complete, userToggled: false))
    // An unchanged status never moves it.
    #expect(!resolveLumenReasoningOpen(open: false, previous: .streaming, next: .streaming, userToggled: false))
}

@Test func reasoningLetsThePersonsToggleWin() {
    for previous in LumenStreamStatus.allCases {
        for next in LumenStreamStatus.allCases {
            #expect(resolveLumenReasoningOpen(open: true, previous: previous, next: next, userToggled: true))
            #expect(!resolveLumenReasoningOpen(open: false, previous: previous, next: next, userToggled: true))
        }
    }
}

// MARK: - Message actions

@Test func pressingTheCurrentRatingClearsIt() {
    #expect(nextLumenMessageFeedback(nil, pressed: .positive) == .positive)
    #expect(nextLumenMessageFeedback(nil, pressed: .negative) == .negative)
    #expect(nextLumenMessageFeedback(.positive, pressed: .positive) == nil)
    #expect(nextLumenMessageFeedback(.negative, pressed: .negative) == nil)
    #expect(nextLumenMessageFeedback(.positive, pressed: .negative) == .negative)
    #expect(nextLumenMessageFeedback(.negative, pressed: .positive) == .positive)
}

@Test func messageActionsNeedAnIdentityAndAnEnabledRow() {
    #expect(!isLumenMessageActionDisabled(messageId: "message-1", disabled: false))
    #expect(isLumenMessageActionDisabled(messageId: "message-1", disabled: true))
    #expect(isLumenMessageActionDisabled(messageId: "", disabled: false))
    #expect(isLumenMessageActionDisabled(messageId: "", disabled: true))
}

// MARK: - Approval card

@Test func approvalRespondsOnlyToAPendingIdentifiedRequest() {
    #expect(!isLumenApprovalDisabled(requestId: "deploy-42", status: .pending, disabled: false))
    #expect(isLumenApprovalDisabled(requestId: "deploy-42", status: .approved, disabled: false))
    #expect(isLumenApprovalDisabled(requestId: "deploy-42", status: .rejected, disabled: false))
    #expect(isLumenApprovalDisabled(requestId: "", status: .pending, disabled: false))
    #expect(isLumenApprovalDisabled(requestId: "deploy-42", status: .pending, disabled: true))
}

// MARK: - Prompt suggestions

@Test func suggestionsTrimDropEmptyLabelsAndDefaultTheValue() {
    let resolved = normalizeLumenPromptSuggestions([
        LumenPromptSuggestion("  Summarize  "),
        LumenPromptSuggestion("Translate", value: "  Translate to Spanish "),
        LumenPromptSuggestion("   "),
        LumenPromptSuggestion(""),
        LumenPromptSuggestion("Explain", value: "   ")
    ])
    #expect(resolved.map(\.label) == ["Summarize", "Translate", "Explain"])
    #expect(resolved.map(\.value) == ["Summarize", "Translate to Spanish", "Explain"])
    #expect(normalizeLumenPromptSuggestions([]).isEmpty)
}

@Test func suggestionsTrimLikeJavaScript() {
    let resolved = normalizeLumenPromptSuggestions([
        LumenPromptSuggestion("\u{FEFF}"),
        LumenPromptSuggestion("\u{FEFF}Plan\u{3000}", value: "\u{FEFF}"),
        LumenPromptSuggestion("\u{0085}")
    ])
    #expect(resolved.map(\.label) == ["Plan", "\u{0085}"])
    #expect(resolved.map(\.value) == ["Plan", "\u{0085}"])
}

@Test func duplicateSuggestionsKeepStableDistinctIdentities() {
    let suggestions = [LumenPromptSuggestion("Retry"), LumenPromptSuggestion("Retry"),
                       LumenPromptSuggestion("Retry", value: "Retry with sources"), LumenPromptSuggestion(" Retry ")]
    let resolved = normalizeLumenPromptSuggestions(suggestions)
    #expect(resolved.count == 4)
    #expect(Set(resolved.map(\.id)).count == 4)
    #expect(normalizeLumenPromptSuggestions(suggestions).map(\.id) == resolved.map(\.id))
    // Dropping an unrelated suggestion keeps the identities of the rest.
    let withExtra = normalizeLumenPromptSuggestions([LumenPromptSuggestion("Plan")] + suggestions)
    #expect(Array(withExtra.dropFirst()).map(\.id) == resolved.map(\.id))
}

// MARK: - Source citation

@Test func citationsOpenOnlyAbsoluteWebDestinations() {
    #expect(resolveLumenCitationURL("https://example.com/docs?q=1#intro")?.absoluteString == "https://example.com/docs?q=1#intro")
    #expect(resolveLumenCitationURL("http://example.com")?.absoluteString == "http://example.com")
    #expect(resolveLumenCitationURL("HTTPS://Example.com/Path") != nil)
    #expect(resolveLumenCitationURL(nil) == nil)
    #expect(resolveLumenCitationURL("") == nil)
    for unsafe in ["javascript:alert(1)", "JavaScript:alert(1)", "data:text/html,<p>hi</p>", "mailto:hi@example.com",
                   "ftp://example.com/file", "file:///etc/hosts", "/docs/components", "docs/components",
                   "//example.com/path", "https:example.com", "https://", "example.com"] {
        #expect(resolveLumenCitationURL(unsafe) == nil, "\(unsafe) must stay inert")
    }
}

@Test func citationsRejectCredentialsAndReinterpretedCharacters() {
    for unsafe in ["https://user:secret@example.com", "https://user@example.com", "https://:secret@example.com",
                   " https://example.com", "https://example.com ", "https://example .com", "https://example.com/\tx",
                   "https://example.com/\nx", "https://example.com\\@evil.test", "https://example.com/\u{7F}",
                   "https://example.com/\u{0}"] {
        #expect(resolveLumenCitationURL(unsafe) == nil, "\(unsafe.debugDescription) must stay inert")
    }
}

@Test func unsafeURLCharacterScanStaysLinear() {
    let long = String(repeating: "a", count: 1_000_000)
    #expect(!hasLumenUnsafeURLCharacter(long))
    #expect(hasLumenUnsafeURLCharacter(long + " "))
    #expect(resolveLumenCitationURL("https://example.com/" + long + "\\") == nil)
}
