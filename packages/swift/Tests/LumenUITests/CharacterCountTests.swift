import SwiftUI
import Testing
@testable import LumenUI

@Test func characterLimitsCountUserPerceivedCharacters() {
    for text in ["e\u{301}", "👍🏽", "👨‍👩‍👧‍👦", "🇨🇴", "\r\n"] {
        let snapshot = LumenCharacterCountSnapshot(text: text, max: 1)
        #expect(snapshot.count == 1)
        #expect(snapshot.remaining == 0)
        #expect(!snapshot.isOverLimit)
    }
    let pasted = LumenCharacterCountSnapshot(text: "e\u{301}👍🏽👨‍👩‍👧‍👦🇨🇴", max: 3)
    #expect(pasted.count == 4)
    #expect(pasted.remaining == -1)
    #expect(pasted.isOverLimit)
}

@Test func characterLimitsKeepEmptyBoundaryAndInvalidValuesDistinct() {
    let empty = LumenCharacterCountSnapshot(text: "", max: 10)
    #expect(empty.count == 0)
    #expect(empty.remaining == 10)
    #expect(!empty.isOverLimit)
    #expect(LumenCharacterCountSnapshot(text: "a", max: 1).remaining == 0)
    #expect(LumenCharacterCountSnapshot(text: "ab", max: 1).isOverLimit)
    #expect(!LumenCharacterCountSnapshot(text: "a", max: 1_000_000_000).isOverLimit)

    for invalid: Int? in [nil, 0, -1, Int.min, 1_000_000_001, Int.max] {
        let snapshot = LumenCharacterCountSnapshot(text: "Not discarded", max: invalid)
        #expect(snapshot.count == 13)
        #expect(snapshot.max == nil)
        #expect(snapshot.remaining == nil)
        #expect(!snapshot.isOverLimit)
        #expect(snapshot.label(format: { _ in
            Issue.record("An absent limit must not render or format a counter")
            return .verbatim("Unexpected counter")
        }) == nil)
    }
}

@Test func characterCounterFormattersReceiveTheOverLimitSnapshot() {
    let snapshot = LumenCharacterCountSnapshot(text: "Long name", max: 4)
    let label = snapshot.label { value in
        #expect(value.count == 9)
        #expect(value.max == 4)
        #expect(value.remaining == -5)
        #expect(value.isOverLimit)
        return .verbatim("**5** over")
    }
    guard let label, case let .verbatim(value) = label else {
        Issue.record("Application-resolved counter content must stay verbatim")
        return
    }
    #expect(value == "**5** over")
}

@MainActor
@Test func textFieldLimitsDoNotRewriteBoundEdits() {
    var text = ""
    var writes = 0
    let binding = Binding(get: { text }, set: { text = $0; writes += 1 })
    for edit in ["e", "e\u{301}", "e\u{301}👍🏽", "pasted text beyond the limit", ""] {
        binding.wrappedValue = edit
        let writeCount = writes
        _ = LumenTextField(.verbatim("Name"), text: binding, characterLimit: 1).body
        #expect(text == edit)
        #expect(writes == writeCount)
    }
}

#if os(iOS) || os(macOS) || os(visionOS)
@MainActor
@Test func textareaLimitsKeepPastedAndComposingTextInTheHost() {
    var text = ""
    var writes = 0
    let binding = Binding(get: { text }, set: { text = $0; writes += 1 })
    for edit in ["n", "ni", "你", "你好", "👨‍👩‍👧‍👦\nPasted paragraph", ""] {
        binding.wrappedValue = edit
        let writeCount = writes
        _ = LumenTextarea(.verbatim("Notes"), text: binding, characterLimit: 1).body
        #expect(text == edit)
        #expect(writes == writeCount)
    }
}
#endif
