// cspell:ignore FEFF
package com.santi020k.lumen

/** The state of a streamed assistant reply or of a reasoning disclosure. */
enum class LumenStreamStatus { Idle, Streaming, Complete, Error, Canceled }

/** The state of one tool call. */
enum class LumenToolStatus { Queued, Running, Success, Error, Canceled }

/** The state of an approval request. The host changes it after it acts on a response. */
enum class LumenApprovalStatus { Pending, Approved, Rejected }

/** The decision a person gives an approval request. */
enum class LumenApprovalResponse { Approve, Reject }

/** A person's rating of a message. Null, where a parameter accepts it, means no rating. */
enum class LumenMessageFeedback { Positive, Negative }

/** Who wrote a chat message: the assistant on the leading edge, the person on the trailing edge. */
enum class LumenMessageSender { Assistant, User }

/** A starter prompt. [value] is the prompt text and defaults to [label]. */
data class LumenPromptSuggestion(val label: String, val value: String? = null)

/** The default and fallback prompt length limit, as on the web. */
internal const val LumenPromptDefaultLimit: Int = 4000

/** A normalized suggestion: trimmed text, a value that falls back to the label, and a key unique in its list. */
internal data class LumenResolvedPromptSuggestion(val key: String, val label: String, val value: String)

/** The prompt composer controls one state shows. */
internal data class LumenPromptComposerControls(
    val sendEnabled: Boolean,
    val stopVisible: Boolean,
    val stopEnabled: Boolean
)

/**
 * The whitespace JavaScript's `String.prototype.trim` removes: ASCII spaces and line breaks, the
 * Unicode space separators, the line and paragraph separators, and the byte order mark. Kotlin's
 * own trim differs at the edges (it removes U+001C–U+001F and keeps U+FEFF), so prompts trim here.
 */
private fun isLumenPromptWhitespace(character: Char): Boolean = when (character) {
    '\t', '\n', '\u000B', '\u000C', '\r', ' ', '\u00A0', '\u1680', '\u2028', '\u2029', '\u202F', '\u205F',
    '\u3000', '\uFEFF' -> true
    else -> character in '\u2000'..'\u200A'
}

/** Trims [text] as the web adapters do. */
internal fun trimLumenPrompt(text: String): String = text.trim(::isLumenPromptWhitespace)

/** A usable prompt limit: values below one fall back to the 4,000-character default. */
internal fun normalizeLumenPromptLimit(limit: Int): Int = if (limit < 1) LumenPromptDefaultLimit else limit

/** A prompt can be sent when its trimmed text is not empty and the text fits the limit. */
internal fun canSubmitLumenPrompt(text: String, limit: Int = LumenPromptDefaultLimit): Boolean =
    trimLumenPrompt(text).isNotEmpty() && text.length <= normalizeLumenPromptLimit(limit)

/**
 * Send is off while the composer is disabled or a reply is pending, or when the prompt cannot be
 * sent. Stop shows only while a reply is pending and is off while the composer is disabled.
 */
internal fun resolveLumenPromptComposerControls(
    text: String,
    limit: Int,
    disabled: Boolean,
    pending: Boolean
): LumenPromptComposerControls = LumenPromptComposerControls(
    sendEnabled = !disabled && !pending && canSubmitLumenPrompt(text, limit),
    stopVisible = pending,
    stopEnabled = !disabled
)

/** How a prompt field takes one edit under its length limit. */
internal sealed interface LumenPromptEdit {
    /** The edit fits, or it shortens the text: keep it as typed, caret included. */
    data object Accepted : LumenPromptEdit

    /** None of the inserted text fits: keep the text and caret from before the edit. */
    data object Rejected : LumenPromptEdit

    /** Only the start of the inserted text fits: keep [text] and put the caret at [caret], right after it. */
    data class Cut(val text: String, val caret: Int) : LumenPromptEdit
}

private fun splitsSurrogatePair(text: String, index: Int): Boolean =
    index in 1 until text.length && text[index - 1].isHighSurrogate() && text[index].isLowSurrogate()

/**
 * Limits one edit from [current] to [next] like a browser `maxlength`. Edits that fit and edits that
 * shorten the text pass unchanged, so text set above the limit can still shrink. Otherwise the
 * inserted segment (the part between the unchanged prefix and suffix) is cut to the room left,
 * never inside a surrogate pair, and the text around it stays as it was; with no room the edit is
 * rejected.
 */
internal fun limitLumenPromptText(current: String, next: String, limit: Int): LumenPromptEdit {
    val maximum = normalizeLumenPromptLimit(limit)
    if (next.length <= maximum || next.length <= current.length) return LumenPromptEdit.Accepted
    // Here next is longer than current, so current bounds both the shared prefix and suffix.
    var prefix = 0
    while (prefix < current.length && current[prefix] == next[prefix]) prefix++
    if (splitsSurrogatePair(next, prefix)) prefix--
    var suffix = 0
    while (suffix < current.length - prefix && current[current.length - 1 - suffix] == next[next.length - 1 - suffix]) suffix++
    if (suffix > 0 && splitsSurrogatePair(next, next.length - suffix)) suffix--
    val insertionEnd = next.length - suffix
    val room = maximum - (prefix + suffix)
    if (room <= 0) return LumenPromptEdit.Rejected
    var kept = minOf(room, insertionEnd - prefix)
    if (splitsSurrogatePair(next, prefix + kept)) kept--
    if (kept <= 0) return LumenPromptEdit.Rejected
    return LumenPromptEdit.Cut(next.substring(0, prefix + kept) + next.substring(insertionEnd), prefix + kept)
}

/**
 * Keeps a live region quiet on first render: [observe] reports false until the value first differs
 * from the one the gate started with, then true from then on, so a status is announced on each real
 * change but never when it first appears or scrolls back into view.
 */
internal class LumenAnnouncementGate(private val initial: String) {
    var open: Boolean = false
        private set

    fun observe(value: String): Boolean {
        if (value != initial) open = true
        return open
    }
}

/** A reasoning disclosure starts open only while the model is still thinking. */
internal fun lumenReasoningInitiallyExpanded(status: LumenStreamStatus): Boolean = status == LumenStreamStatus.Streaming

/**
 * Reasoning opens when streaming starts and closes once when it stops (with [collapseOnComplete]),
 * unless the person already opened or closed it; their choice always wins. Mirrors the core
 * `resolveLumenReasoningOpen` decision every adapter shares.
 */
internal fun resolveLumenReasoningExpanded(
    expanded: Boolean,
    previous: LumenStreamStatus,
    next: LumenStreamStatus,
    userToggled: Boolean,
    collapseOnComplete: Boolean = true
): Boolean = when {
    userToggled || previous == next -> expanded
    next == LumenStreamStatus.Streaming -> true
    previous == LumenStreamStatus.Streaming && collapseOnComplete -> false
    else -> expanded
}

/** Pressing the current rating clears it; pressing the other one replaces it. */
internal fun nextLumenMessageFeedback(
    current: LumenMessageFeedback?,
    pressed: LumenMessageFeedback
): LumenMessageFeedback? = if (current == pressed) null else pressed

/** Retry and rating need a message to refer to; copy stays available either way. */
internal fun isLumenMessageActionsInactive(disabled: Boolean, messageId: String): Boolean =
    disabled || messageId.isEmpty()

/** Approve and reject answer only a pending request with an ID, while the card is enabled. */
internal fun isLumenApprovalActionable(disabled: Boolean, status: LumenApprovalStatus, requestId: String): Boolean =
    !disabled && status == LumenApprovalStatus.Pending && requestId.isNotEmpty()

/**
 * Keeps suggestions with a visible label: both fields are trimmed and the value falls back to the
 * label. Duplicates stay, each with its own stable key, so a list may repeat a prompt on purpose.
 */
internal fun normalizeLumenPromptSuggestions(suggestions: List<LumenPromptSuggestion>): List<LumenResolvedPromptSuggestion> {
    val occurrences = HashMap<String, Int>()
    val resolved = ArrayList<LumenResolvedPromptSuggestion>(suggestions.size)
    for (suggestion in suggestions) {
        val label = trimLumenPrompt(suggestion.label)
        if (label.isEmpty()) continue
        val value = suggestion.value?.let(::trimLumenPrompt).orEmpty().ifEmpty { label }
        val identity = "$label\u0000$value"
        val occurrence = occurrences.getOrElse(identity) { 0 }
        occurrences[identity] = occurrence + 1
        resolved += LumenResolvedPromptSuggestion("$identity\u0000$occurrence", label, value)
    }
    return resolved
}

/** A C0 control, space, delete, or backslash; browsers strip or reinterpret these while parsing a URL. */
private fun isUnsafeLumenUrlCharacter(character: Char): Boolean =
    character.code <= 32 || character.code == 127 || character == '\\'

/** A port after the host: empty, as browsers allow, or up to five digits no larger than 65535. */
private fun isLumenUrlPort(port: String): Boolean =
    port.isEmpty() || (port.length <= 5 && port.all { it in '0'..'9' } && port.toInt() <= 65_535)

/**
 * The citation destination when [href] is a safe absolute `http` or `https` URL, else null. A single
 * linear scan mirrors the web resolver: the scheme matches case-insensitively, the host is not
 * empty, the authority carries no user information, and the string has no control, space, delete,
 * or backslash characters. Characters browsers accept elsewhere in a URL, such as brackets in a
 * query, stay valid. Native citations open only web pages, so relative and local paths are inert.
 */
internal fun resolveLumenCitationHref(href: String?): String? {
    if (href.isNullOrEmpty() || href.any(::isUnsafeLumenUrlCharacter)) return null
    val authorityStart = when {
        href.startsWith("https://", ignoreCase = true) -> 8
        href.startsWith("http://", ignoreCase = true) -> 7
        else -> return null
    }
    var authorityEnd = authorityStart
    while (authorityEnd < href.length && href[authorityEnd] != '/' && href[authorityEnd] != '?' && href[authorityEnd] != '#') {
        authorityEnd++
    }
    val authority = href.substring(authorityStart, authorityEnd)
    if (authority.isEmpty() || '@' in authority) return null
    // A bracketed IPv6 host ends at its closing bracket; any other host ends at the port colon.
    val bracketed = authority.startsWith('[')
    val hostEnd = if (bracketed) authority.indexOf(']') + 1 else authority.indexOf(':').let { if (it < 0) authority.length else it }
    if (hostEnd <= if (bracketed) 2 else 0) return null
    val rest = authority.substring(hostEnd)
    if (rest.isNotEmpty() && (rest[0] != ':' || !isLumenUrlPort(rest.substring(1)))) return null
    return href
}
