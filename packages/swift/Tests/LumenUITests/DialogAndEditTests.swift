#if os(iOS) || os(macOS) || os(visionOS)
import SwiftUI
import Testing
@testable import LumenUI

@Test func providerSearchSkipsBlankQueriesAndRetriesTheSameTrimmedQuery() async {
    let blank = LumenSearchRequest(query: " \n ", attempt: 0)
    let skipped = await blank.load { _ in
        Issue.record("An empty query should not reach the provider")
        return []
    }
    #expect(skipped == nil)
    let request = LumenSearchRequest(query: "  archivo\n", attempt: 0)
    let failed = await request.load { _ in throw URLError(.timedOut) }
    #expect(failed == .failure)
    let retry = LumenSearchRequest(query: request.query, attempt: 1)
    #expect(request != retry)
    let item = LumenCommandItem(id: "a", label: "Proyectos", detail: "Carpeta")
    let response = await retry.load { query in
        #expect(query == "archivo")
        return [item]
    }
    // A provider can match metadata outside the visible label.
    #expect(response == .results([item]))
    let duplicate = await retry.load { _ in [item, item] }
    #expect(duplicate == .failure)
    let empty = await retry.load { _ in [] }
    #expect(empty == .results([]))
}

@Test func providerSearchDropsLateResultsAndErrorsAfterCancellation() async {
    for fail in [false, true] {
        let operation = Task {
            await LumenSearchRequest(query: "old", attempt: 0).load { _ in
                withUnsafeCurrentTask { $0?.cancel() }
                if fail { throw URLError(.cancelled) }
                return [LumenCommandItem(id: "stale", label: "Obsoleto")]
            }
        }
        let outcome = await operation.value
        #expect(outcome == nil)
    }
}

@Test func dialogSubmissionRetainsErrorsAndClosesOnlyAfterExplicitSuccess() {
    var submission = LumenDialogSubmission()
    let unsolicited = submission.finish(LumenFormErrors())
    #expect(!unsolicited)
    submission.begin()
    #expect(submission.pending)
    let errors = LumenFormErrors(fields: [
        LumenFieldError(name: "plan", message: "No disponible", focusable: false),
        LumenFieldError(name: " name ", message: "Nombre obligatorio")
    ])
    let rejected = submission.finish(errors)
    #expect(!rejected)
    #expect(!submission.pending)
    #expect(submission.errors == errors)
    #expect(submission.firstInvalidField == "name")
    submission.begin()
    #expect(submission.errors.isEmpty)
    let failed = submission.finish(nil)
    #expect(!failed)
    #expect(submission.failed)
    submission.begin()
    #expect(!submission.failed)
    let accepted = submission.finish(LumenFormErrors())
    #expect(accepted)
    #expect(!submission.pending)
}

@Test func inlineEditPreservesRejectedTextAndOnlyCommitsValidTrimmedInput() {
    var draft = LumenInlineDraft()
    draft.begin("Antes")
    draft.text = "  \n"
    let rejected = draft.save { $0.isEmpty ? .verbatim("Nombre obligatorio") : nil }
    #expect(rejected == nil)
    #expect(draft.editing)
    #expect(draft.text == "  \n")
    #expect(draft.error != nil)
    draft.cancel()
    #expect(!draft.editing)
    #expect(draft.error == nil)
    draft.begin("Nombre actualizado")
    #expect(draft.text == "Nombre actualizado")
    draft.text = "  Después  "
    let accepted = draft.save { _ in nil }
    #expect(accepted == "Después")
    #expect(!draft.editing)
}

@MainActor @Test func nativeCompositionsAcceptResolvedCopyAndCallerOwnedFields() {
    let label = LumenTextContent.verbatim("Nombre")
    _ = LumenInlineEdit(label, value: .constant("Ana")).body
    _ = LumenSearchDialog(label, query: .constant("Ana"), search: { _ in [] }, onSelect: { _ in }).body
    _ = LumenDialogForm(label, initialFocus: "name", submit: { LumenFormErrors() }) { focus, errors in
        LumenTextField(label, text: .constant("Ana"), error: !errors.fields.isEmpty)
            .focused(focus, equals: "name")
    }.body
}
#endif
