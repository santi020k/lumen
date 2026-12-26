// cspell:words coinciden contraseñas correo marcados
import Foundation
import SwiftUI
import Testing
@testable import LumenUI

private struct Offline: Error {}

private let returned = LumenFormErrors(
    fields: [
        LumenFieldError(name: " email ", message: " Correo en uso "),
        LumenFieldError(name: "email", message: "Usa tu correo de trabajo"),
        LumenFieldError(name: "plan", message: "No disponible", focusable: false),
        LumenFieldError(name: "name", message: "Nombre obligatorio"),
        LumenFieldError(name: "name", message: "  ")
    ],
    form: ["  ", "Revisa los campos marcados"]
)

@Test func formErrorLookupNormalizesAndJoinsFieldMessages() {
    #expect(returned.messages(for: "email") == ["Correo en uso", "Usa tu correo de trabajo"])
    #expect(returned.message(for: " email") == "Correo en uso\nUsa tu correo de trabajo")
    #expect(returned.message(for: "phone") == nil)
    #expect(returned.form == ["Revisa los campos marcados"])
    #expect(returned.firstFocusableField == "email")
    let withoutEmail = returned.removingField("email")
    #expect(withoutEmail.messages(for: "email").isEmpty)
    #expect(withoutEmail.messages(for: "name") == ["Nombre obligatorio"])
    #expect(withoutEmail.form == returned.form)
    #expect(withoutEmail.firstFocusableField == "name")
}

@MainActor
@Test func formStateShowsReturnedErrorsAndFocusesTheFirstFocusableField() async {
    let form = LumenFormState()
    let succeeded = await form.submit { returned }
    #expect(!succeeded)
    #expect(form.status == .invalid)
    #expect(form.errors == returned)
    if case let .verbatim(message)? = form.message(for: "email") {
        #expect(message == "Correo en uso\nUsa tu correo de trabajo")
    } else {
        Issue.record("A field message is shown verbatim")
    }
    #expect(form.message(for: "phone") == nil)
    #expect(form.hasError("plan"))
    #expect(form.focusRequest?.field == "email")
}

@MainActor
@Test func localValidationStopsTheSubmissionBeforeTheAction() async {
    let form = LumenFormState()
    let password = "first value"
    let confirmation = "second value"
    var calls = 0
    let succeeded = await form.submit {
        password == confirmation ? LumenFormErrors() : LumenFormErrors(fields: [
            LumenFieldError(name: "confirmation", message: "Las contraseñas no coinciden")
        ])
    } action: {
        calls += 1
        return LumenFormErrors()
    }
    #expect(!succeeded)
    #expect(calls == 0)
    #expect(form.status == .invalid)
    #expect(form.messages(for: "confirmation") == ["Las contraseñas no coinciden"])
    #expect(form.focusRequest?.field == "confirmation")
}

@MainActor
@Test func editingAFieldClearsOnlyThatFieldsErrors() async {
    let form = LumenFormState()
    await form.submit { returned }
    form.fieldDidChange(" email ")
    #expect(!form.hasError("email"))
    #expect(form.hasError("name"))
    #expect(form.errors.form == ["Revisa los campos marcados"])
    #expect(form.status == .invalid)

    var name = "Ana"
    let binding = form.binding(for: "name", Binding(get: { name }, set: { name = $0 }))
    binding.wrappedValue = "Ana"
    #expect(form.hasError("name"))
    binding.wrappedValue = "Ana María"
    #expect(name == "Ana María")
    #expect(!form.hasError("name"))
    #expect(form.hasError("plan"))
    form.fieldDidChange("plan")
    // A form message keeps the form invalid until it is resolved or the form resets.
    #expect(form.status == .invalid)
    form.reset()
    #expect(form.status == .idle)
    #expect(form.errors.isEmpty)
    #expect(form.focusRequest == nil)
}

@MainActor
@Test func clearingTheLastFieldErrorReturnsAnInvalidFormToIdle() {
    let form = LumenFormState()
    form.setErrors(LumenFormErrors(fields: [LumenFieldError(name: "email", message: "Obligatorio")]))
    #expect(form.status == .invalid)
    #expect(form.focusRequest == nil)
    form.fieldDidChange("email")
    #expect(form.status == .idle)
    form.setErrors(LumenFormErrors(fields: [LumenFieldError(name: "email", message: "Obligatorio")]),
                   focusFirstInvalid: true)
    #expect(form.focusRequest?.field == "email")
    form.setErrors(LumenFormErrors())
    #expect(form.status == .idle)
}

@MainActor
@Test func aSecondSubmissionWhileOneRunsIsIgnored() async {
    let form = LumenFormState()
    let succeeded = await form.submit {
        #expect(form.isSubmitting)
        let duplicate = await form.submit {
            Issue.record("A second submission started")
            return returned
        }
        #expect(!duplicate)
        return LumenFormErrors()
    }
    #expect(succeeded)
    #expect(form.status == .succeeded)
}

@MainActor
@Test func resetDropsAResultThatArrivesLater() async {
    let form = LumenFormState()
    let saved = await form.submit {
        form.reset()
        return returned
    }
    #expect(!saved)
    #expect(form.status == .idle)
    #expect(form.errors.isEmpty)
    #expect(form.focusRequest == nil)
}

@MainActor
@Test func editingDuringSubmissionKeepsTheNewerOutcome() async {
    let form = LumenFormState()
    let saved = await form.submit {
        form.fieldDidChange("email")
        let retried = await form.submit { LumenFormErrors() }
        #expect(retried)
        return returned
    }
    #expect(!saved)
    #expect(form.status == .succeeded)
    #expect(form.errors.isEmpty)
}

@MainActor
@Test func thrownErrorsFailAndCancellationLeavesNoOutcome() async {
    let form = LumenFormState()
    let failed = await form.submit { throw Offline() }
    #expect(!failed)
    #expect(form.status == .failed)
    #expect(form.failure is Offline)
    #expect(form.errors.isEmpty)

    let cancelled = await form.submit { throw CancellationError() }
    #expect(!cancelled)
    #expect(form.status == .idle)
    #expect(form.failure == nil)

    let cancelledTask = Task { @MainActor in
        await form.submit {
            withUnsafeCurrentTask { $0?.cancel() }
            return returned
        }
    }
    #expect(!(await cancelledTask.value))
    #expect(form.status == .idle)
    #expect(form.errors.isEmpty)

    let retried = await form.submit { LumenFormErrors() }
    #expect(retried)
    #expect(form.status == .succeeded)
}

@MainActor
@Test func focusRequestsRepeatForTheSameField() {
    let form = LumenFormState(focusesFirstInvalidField: false)
    form.setErrors(returned, focusFirstInvalid: true)
    #expect(form.focusRequest == nil)
    form.focus("name")
    let first = form.focusRequest
    form.focus("name")
    #expect(form.focusRequest?.field == "name")
    #expect(form.focusRequest != first)
}
