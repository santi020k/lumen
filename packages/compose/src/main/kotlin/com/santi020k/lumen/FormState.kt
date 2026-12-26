package com.santi020k.lumen

import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import kotlinx.coroutines.currentCoroutineContext
import kotlinx.coroutines.ensureActive
import kotlin.coroutines.cancellation.CancellationException

/**
 * Normalized form errors, as the core `normalizeLumenFormErrors` produces them: names and messages
 * are trimmed and blank entries dropped. A field may repeat to carry several messages. Pass [fields]
 * and [form] to [LumenErrorSummary] as `errors` and `formErrors`.
 */
@Immutable
class LumenFormErrors(fields: List<LumenFieldError> = emptyList(), form: List<String> = emptyList()) {
    val fields: List<LumenFieldError> = fields.mapNotNull { error ->
        val name = error.name.trim()
        val message = error.message.trim()
        if (name.isEmpty() || message.isEmpty()) null else LumenFieldError(name, message, error.focusable)
    }
    val form: List<String> = form.map { it.trim() }.filter { it.isNotEmpty() }

    val isEmpty: Boolean get() = fields.isEmpty() && form.isEmpty()

    /** The name of the first field error that can take focus, or `null`. */
    val firstFocusableField: String? get() = fields.firstOrNull { it.focusable }?.name

    /** Every message for the field [name], in order. Names compare after trimming. */
    fun messages(name: String): List<String> {
        val key = name.trim()
        return fields.filter { it.name == key }.map { it.message }
    }

    /** The field's messages joined by line breaks, or `null` when it has none. */
    fun message(name: String): String? = messages(name).takeIf { it.isNotEmpty() }?.joinToString("\n")

    /** These errors without the field [name]; other fields and form messages stay. */
    fun withoutField(name: String): LumenFormErrors {
        val key = name.trim()
        return LumenFormErrors(fields.filter { it.name != key }, form)
    }

    override fun equals(other: Any?): Boolean =
        other is LumenFormErrors && fields == other.fields && form == other.form

    override fun hashCode(): Int = 31 * fields.hashCode() + form.hashCode()

    override fun toString(): String = "LumenFormErrors(fields=$fields, form=$form)"
}

/** Where a form submission stands. */
enum class LumenFormStatus {
    /** Nothing is pending and no outcome is shown. */
    Idle,

    /** A submission is running; further submissions are ignored. */
    Submitting,

    /** The last submission returned no errors. */
    Succeeded,

    /** Local validation or the submission returned field or form errors. */
    Invalid,

    /** The submission threw an exception other than cancellation. */
    Failed
}

/**
 * Opt-in submission state for a Compose form. Values stay in the app: the state only keeps the
 * returned errors, the submission status and focus requests. Create it with [rememberLumenFormState].
 *
 * - [submit] runs local, cross-field validation first, then the suspending action. It ignores a
 *   second submission while one runs, drops a result that arrives after [reset], and treats
 *   cancellation as no outcome (the cancellation still propagates). Other exceptions set
 *   [LumenFormStatus.Failed].
 * - Read errors per field with [message] for a labelled field's `errorMessage`, and pass [errors] to
 *   [LumenErrorSummary].
 * - Call [onFieldChange] from a field's `onValueChange` to clear that field's errors without touching
 *   other fields or form messages.
 * - Attach [lumenFormField] to each control so a rejected submission and a summary link can move focus to it.
 */
@Stable
class LumenFormState(
    errors: LumenFormErrors = LumenFormErrors(),
    private val focusesFirstInvalidField: Boolean = true
) {
    var errors: LumenFormErrors by mutableStateOf(errors)
        private set

    var status: LumenFormStatus by mutableStateOf(if (errors.isEmpty) LumenFormStatus.Idle else LumenFormStatus.Invalid)
        private set

    /** The exception the last submission threw, or `null`. */
    var failure: Throwable? by mutableStateOf(null)
        private set

    /** The field the form asked to focus, until the request is handled. */
    internal var pendingFocus: String? by mutableStateOf(null)
        private set

    internal var focusRequestId: Int by mutableStateOf(0)
        private set

    private val requesters = HashMap<String, FocusRequester>()
    private var generation = 0

    val isSubmitting: Boolean get() = status == LumenFormStatus.Submitting

    /** The field's messages joined by line breaks, for `errorMessage` on a labelled field. */
    fun message(name: String): String? = errors.message(name)

    fun messages(name: String): List<String> = errors.messages(name)

    fun hasError(name: String): Boolean = errors.messages(name).isNotEmpty()

    /** Clears the errors of one field after the person edits it. Other fields and form messages stay. */
    fun onFieldChange(name: String) {
        if (status != LumenFormStatus.Idle) setErrors(errors.withoutField(name))
    }

    /**
     * Shows errors without a submission, for example from a server push. Non-empty errors set
     * [LumenFormStatus.Invalid]; empty ones return an invalid form to [LumenFormStatus.Idle].
     */
    fun setErrors(errors: LumenFormErrors, focusFirstInvalid: Boolean = false) {
        generation += 1
        this.errors = errors
        failure = null
        pendingFocus = null
        status = if (errors.isEmpty) LumenFormStatus.Idle else LumenFormStatus.Invalid
        if (focusFirstInvalid) focusFirstInvalidField()
    }

    /** Requests focus for a field, for example from `LumenErrorSummary(onSelectError = ...)`. */
    fun focus(name: String) {
        pendingFocus = name.trim()
        focusRequestId += 1
    }

    /** Clears errors, the outcome and any focus request. A running submission is ignored when it ends. */
    fun reset() {
        generation += 1
        errors = LumenFormErrors()
        status = LumenFormStatus.Idle
        failure = null
        pendingFocus = null
    }

    /**
     * Validates and submits once. Returns `true` only when [action] finished with no errors.
     *
     * [validate] holds local, synchronous checks, including rules that compare fields; non-empty
     * errors stop the submission. [action] sends the values and returns the errors the receiver
     * reported, or empty errors for success.
     */
    suspend fun submit(
        validate: () -> LumenFormErrors = { LumenFormErrors() },
        action: suspend () -> LumenFormErrors
    ): Boolean {
        if (status == LumenFormStatus.Submitting) return false
        val current = ++generation
        failure = null
        pendingFocus = null
        errors = LumenFormErrors()
        status = LumenFormStatus.Submitting
        val returned = try {
            currentCoroutineContext().ensureActive()
            val local = validate()
            if (current != generation) return false
            if (!local.isEmpty) {
                reject(local)
                return false
            }
            val result = action()
            currentCoroutineContext().ensureActive()
            result
        } catch (cancellation: CancellationException) {
            if (current == generation) status = LumenFormStatus.Idle
            throw cancellation
        } catch (exception: Exception) {
            if (current == generation) {
                failure = exception
                status = LumenFormStatus.Failed
            }
            return false
        }
        if (current != generation) return false
        if (!returned.isEmpty) {
            reject(returned)
            return false
        }
        status = LumenFormStatus.Succeeded
        return true
    }

    /**
     * The focus requester for the field [name], which [lumenFormField] attaches. Pass it to
     * `LumenDialogForm(invalidField = ...)` when the form lives in a dialog.
     */
    fun focusRequester(name: String): FocusRequester = requesters.getOrPut(name.trim()) { FocusRequester() }

    internal fun takeFocusRequest(): FocusRequester? {
        val name = pendingFocus ?: return null
        pendingFocus = null
        return requesters[name]
    }

    private fun reject(errors: LumenFormErrors) {
        this.errors = errors
        status = LumenFormStatus.Invalid
        focusFirstInvalidField()
    }

    private fun focusFirstInvalidField() {
        if (!focusesFirstInvalidField) return
        errors.firstFocusableField?.let(::focus)
    }
}

/** Attaches the field [name] so [LumenFormState.focus] and a rejected submission can move focus to it. */
fun Modifier.lumenFormField(state: LumenFormState, name: String): Modifier =
    focusRequester(state.focusRequester(name))

/**
 * Remembers a [LumenFormState] and moves focus to each field it asks for, one frame after the request
 * so fields disabled during a submission are enabled again first.
 */
@Composable
fun rememberLumenFormState(focusesFirstInvalidField: Boolean = true): LumenFormState {
    val state = remember(focusesFirstInvalidField) { LumenFormState(focusesFirstInvalidField = focusesFirstInvalidField) }
    LaunchedEffect(state, state.focusRequestId) {
        if (state.pendingFocus == null) return@LaunchedEffect
        withFrameNanos { }
        val requester = state.takeFocusRequest() ?: return@LaunchedEffect
        try {
            requester.requestFocus()
        } catch (_: IllegalStateException) {
            // A conditional field may have left the screen since validation.
        }
    }
    return state
}
