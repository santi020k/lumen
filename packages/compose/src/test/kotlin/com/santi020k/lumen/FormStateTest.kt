// cspell:words coinciden contraseñas correo marcados UNDISPATCHED
package com.santi020k.lumen

import java.io.IOException
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.CoroutineStart
import kotlinx.coroutines.async
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Assert.fail
import org.junit.Test

class FormStateTest {
    private val returned = LumenFormErrors(
        fields = listOf(
            LumenFieldError(" email ", " Correo en uso "),
            LumenFieldError("email", "Usa tu correo de trabajo"),
            LumenFieldError("plan", "No disponible", focusable = false),
            LumenFieldError("name", "Nombre obligatorio"),
            LumenFieldError("name", "  ")
        ),
        form = listOf("  ", "Revisa los campos marcados")
    )

    @Test fun errorLookupNormalizesAndJoinsFieldMessages() {
        assertEquals(listOf("Correo en uso", "Usa tu correo de trabajo"), returned.messages("email"))
        assertEquals("Correo en uso\nUsa tu correo de trabajo", returned.message(" email"))
        assertNull(returned.message("phone"))
        assertEquals(listOf("Revisa los campos marcados"), returned.form)
        assertEquals("email", returned.firstFocusableField)
        val withoutEmail = returned.withoutField("email")
        assertTrue(withoutEmail.messages("email").isEmpty())
        assertEquals(listOf("Nombre obligatorio"), withoutEmail.messages("name"))
        assertEquals(returned.form, withoutEmail.form)
        assertEquals(LumenFormErrors(returned.fields, returned.form), returned)
    }

    @Test fun returnedErrorsAreShownAndTheFirstFocusableFieldIsRequested() = runBlocking {
        val form = LumenFormState()
        assertFalse(form.submit { returned })
        assertEquals(LumenFormStatus.Invalid, form.status)
        assertEquals(returned, form.errors)
        assertEquals("Correo en uso\nUsa tu correo de trabajo", form.message("email"))
        assertTrue(form.hasError("plan"))
        assertEquals("email", form.pendingFocus)
    }

    @Test fun localValidationStopsTheSubmissionBeforeTheAction() = runBlocking {
        val form = LumenFormState()
        val password = "first value"
        val confirmation = "second value"
        var calls = 0
        val succeeded = form.submit(
            validate = {
                if (password == confirmation) LumenFormErrors()
                else LumenFormErrors(listOf(LumenFieldError("confirmation", "Las contraseñas no coinciden")))
            }
        ) {
            calls += 1
            LumenFormErrors()
        }
        assertFalse(succeeded)
        assertEquals(0, calls)
        assertEquals(LumenFormStatus.Invalid, form.status)
        assertEquals(listOf("Las contraseñas no coinciden"), form.messages("confirmation"))
        assertEquals("confirmation", form.pendingFocus)
    }

    @Test fun editingAFieldClearsOnlyThatFieldsErrors() = runBlocking {
        val form = LumenFormState()
        form.submit { returned }
        form.onFieldChange(" email ")
        assertFalse(form.hasError("email"))
        assertTrue(form.hasError("name"))
        assertEquals(listOf("Revisa los campos marcados"), form.errors.form)
        form.onFieldChange("name")
        form.onFieldChange("plan")
        // A form message keeps the form invalid until it is resolved or the form resets.
        assertEquals(LumenFormStatus.Invalid, form.status)
        form.reset()
        assertEquals(LumenFormStatus.Idle, form.status)
        assertTrue(form.errors.isEmpty)
        assertNull(form.pendingFocus)
    }

    @Test fun clearingTheLastFieldErrorReturnsAnInvalidFormToIdle() {
        val form = LumenFormState()
        val required = LumenFormErrors(listOf(LumenFieldError("email", "Obligatorio")))
        form.setErrors(required)
        assertEquals(LumenFormStatus.Invalid, form.status)
        assertNull(form.pendingFocus)
        form.onFieldChange("email")
        assertEquals(LumenFormStatus.Idle, form.status)
        form.setErrors(required, focusFirstInvalid = true)
        assertEquals("email", form.pendingFocus)
        form.setErrors(LumenFormErrors())
        assertEquals(LumenFormStatus.Idle, form.status)
    }

    @Test fun aSecondSubmissionWhileOneRunsIsIgnored() = runBlocking {
        val form = LumenFormState()
        val gate = CompletableDeferred<Unit>()
        var calls = 0
        val first = async(start = CoroutineStart.UNDISPATCHED) {
            form.submit {
                calls += 1
                gate.await()
                LumenFormErrors()
            }
        }
        assertTrue(form.isSubmitting)
        assertFalse(form.submit { calls += 1; LumenFormErrors() })
        gate.complete(Unit)
        assertTrue(first.await())
        assertEquals(1, calls)
        assertEquals(LumenFormStatus.Succeeded, form.status)
    }

    @Test fun resetDropsAResultThatArrivesLater() = runBlocking {
        val form = LumenFormState()
        val gate = CompletableDeferred<Unit>()
        val late = async(start = CoroutineStart.UNDISPATCHED) {
            form.submit {
                gate.await()
                returned
            }
        }
        form.reset()
        gate.complete(Unit)
        assertFalse(late.await())
        assertEquals(LumenFormStatus.Idle, form.status)
        assertTrue(form.errors.isEmpty)
        assertNull(form.pendingFocus)
    }

    @Test fun aLateFailureCannotReplaceANewerSaveAfterAnEdit() = runBlocking {
        val form = LumenFormState()
        val gate = CompletableDeferred<Unit>()
        val late = async(start = CoroutineStart.UNDISPATCHED) {
            form.submit {
                gate.await()
                throw IOException("old draft")
            }
        }
        form.onFieldChange("email")
        assertTrue(form.submit { LumenFormErrors() })
        gate.complete(Unit)
        assertFalse(late.await())
        assertEquals(LumenFormStatus.Succeeded, form.status)
        assertNull(form.failure)
    }

    @Test fun exceptionsFailAndCancellationLeavesNoOutcome() = runBlocking {
        val form = LumenFormState()
        assertFalse(form.submit { throw IOException("offline") })
        assertEquals(LumenFormStatus.Failed, form.status)
        assertTrue(form.failure is IOException)
        assertTrue(form.errors.isEmpty)

        try {
            form.submit { throw CancellationException("left the screen") }
            fail("Cancellation propagates to the caller")
        } catch (expected: CancellationException) {
            assertEquals("left the screen", expected.message)
        }
        assertEquals(LumenFormStatus.Idle, form.status)
        assertNull(form.failure)

        assertTrue(form.submit { LumenFormErrors() })
        assertEquals(LumenFormStatus.Succeeded, form.status)
    }

    @Test fun focusRequestsRepeatForTheSameFieldAndCanBeDisabled() {
        val quiet = LumenFormState(focusesFirstInvalidField = false)
        quiet.setErrors(returned, focusFirstInvalid = true)
        assertNull(quiet.pendingFocus)

        val form = LumenFormState()
        form.focus(" name ")
        val first = form.focusRequestId
        assertEquals("name", form.pendingFocus)
        assertNull(form.takeFocusRequest())
        form.focusRequester("name")
        form.focus("name")
        assertTrue(form.focusRequestId > first)
        assertTrue(form.takeFocusRequest() === form.focusRequester(" name "))
        assertNull(form.pendingFocus)
    }
}
