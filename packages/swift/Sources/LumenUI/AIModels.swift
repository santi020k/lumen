import Foundation

/// The progress of a streamed assistant response, shared with `@santi020k/lumen-core`.
public enum LumenStreamStatus: String, CaseIterable, Equatable, Sendable {
    case idle
    case streaming
    case complete
    case error
    case canceled
}

/// The progress of one tool call an assistant makes.
public enum LumenToolStatus: String, CaseIterable, Equatable, Sendable {
    case queued
    case running
    case success
    case error
    case canceled
}

/// The decision state of an approval request. The host owns it; the card never changes it.
public enum LumenApprovalStatus: String, CaseIterable, Equatable, Sendable {
    case pending
    case approved
    case rejected
}

/// The answer a person gives an approval request.
public enum LumenApprovalResponse: String, CaseIterable, Equatable, Sendable {
    case approve
    case reject
}

/// A rating of an assistant message. `nil` means the person has not rated it.
public enum LumenMessageFeedback: String, CaseIterable, Equatable, Sendable {
    case positive
    case negative
}

/// Who wrote a chat message: the web `from` property.
public enum LumenMessageSender: String, CaseIterable, Equatable, Sendable {
    case assistant
    case user
}

/// A starter prompt. `value` is the prompt text and defaults to the label.
public struct LumenPromptSuggestion: Equatable, Hashable, Sendable {
    public let label: String
    public let value: String?

    public init(_ label: String, value: String? = nil) {
        self.label = label
        self.value = value
    }
}

/// A normalized suggestion with a trimmed label, a resolved value and a stable identity that stays
/// distinct when the same suggestion appears more than once.
public struct LumenResolvedPromptSuggestion: Equatable, Hashable, Identifiable, Sendable {
    public let id: String
    public let label: String
    public let value: String
}

/// The default prompt limit, the web `maxlength`.
let lumenDefaultPromptLimit = 4000

/// The largest limit core accepts: a signed 32-bit integer, as the web `maxlength` attribute.
let lumenMaximumPromptLimit = 2_147_483_647

/// Normalizes a prompt limit as `normalizeLumenPromptLimit` does: a limit below one falls back to
/// the default, and larger limits are capped at the web maximum.
public func normalizeLumenPromptLimit(_ value: Int) -> Int {
    value < 1 ? lumenDefaultPromptLimit : min(value, lumenMaximumPromptLimit)
}

/// The length a prompt limit counts: UTF-16 code units, as the web `maxlength` does.
func lumenPromptLength(_ text: String) -> Int {
    text.utf16.count
}

/// The code points JavaScript's `String.prototype.trim` removes: WhiteSpace and LineTerminator.
/// Foundation's `.whitespacesAndNewlines` differs (it keeps U+FEFF and removes U+0085), so prompts
/// and suggestions trim with this set to match the web and React Native adapters.
func isLumenJavaScriptWhitespace(_ scalar: Unicode.Scalar) -> Bool {
    switch scalar.value {
    case 0x09...0x0D, 0x20, 0xA0, 0x1680, 0x2000...0x200A, 0x2028, 0x2029, 0x202F, 0x205F, 0x3000, 0xFEFF: true
    default: false
    }
}

/// Trims leading and trailing JavaScript whitespace, as `String.prototype.trim` does.
func lumenTrimmed(_ text: String) -> String {
    let scalars = text.unicodeScalars
    guard let first = scalars.firstIndex(where: { !isLumenJavaScriptWhitespace($0) }),
          let last = scalars.lastIndex(where: { !isLumenJavaScriptWhitespace($0) }) else { return "" }
    return String(scalars[first...last])
}

/// Whether a prompt can be sent: it has visible text and fits the limit (`canSubmitLumenPrompt`).
public func canSubmitLumenPrompt(_ text: String, limit: Int = 4000) -> Bool {
    !lumenTrimmed(text).isEmpty && lumenPromptLength(text) <= normalizeLumenPromptLimit(limit)
}

/// One text edit: the characters both versions share at the start and end, what the edit removed
/// between them and what it inserted. Characters are grapheme clusters, so an edit never splits one.
struct LumenPromptEdit: Equatable {
    let prefix: Substring
    let removed: Substring
    let inserted: Substring
    let suffix: Substring
}

/// Finds the edit that turns `old` into `new` with one linear scan from each end.
func lumenPromptEdit(from old: String, to new: String) -> LumenPromptEdit {
    var oldStart = old.startIndex
    var newStart = new.startIndex
    while oldStart < old.endIndex, newStart < new.endIndex, old[oldStart] == new[newStart] {
        old.formIndex(after: &oldStart)
        new.formIndex(after: &newStart)
    }
    var oldEnd = old.endIndex
    var newEnd = new.endIndex
    while oldEnd > oldStart, newEnd > newStart {
        let previousOld = old.index(before: oldEnd)
        let previousNew = new.index(before: newEnd)
        guard old[previousOld] == new[previousNew] else { break }
        oldEnd = previousOld
        newEnd = previousNew
    }
    return LumenPromptEdit(prefix: old[..<oldStart], removed: old[oldStart..<oldEnd],
                           inserted: new[newStart..<newEnd], suffix: old[oldEnd...])
}

/// The longest run of whole characters from the start of `text` that fits `budget` UTF-16 units.
private func lumenPromptPrefix(_ text: Substring, fitting budget: Int) -> Substring {
    guard budget > 0 else { return text[text.startIndex..<text.startIndex] }
    var length = 0
    var end = text.startIndex
    for index in text.indices {
        length += text[index].utf16.count
        if length > budget { break }
        end = text.index(after: index)
    }
    return text[..<end]
}

/// Applies a text edit under the prompt limit, as the web `maxlength` does. Text that fits, and any
/// edit that does not lengthen the text, applies unchanged: deleting is never blocked, even from an
/// over-limit value the host supplied. An insertion that overflows keeps only the whole characters
/// of the inserted text that fit beside the unchanged text, so typing or pasting mid-text never
/// drops the existing tail; when none fit, the edit is rejected and `old` is returned.
func limitLumenPromptEdit(from old: String, to new: String, limit: Int) -> String {
    let limit = normalizeLumenPromptLimit(limit)
    let length = lumenPromptLength(new)
    guard length > limit, length > lumenPromptLength(old) else { return new }
    let edit = lumenPromptEdit(from: old, to: new)
    let budget = limit - edit.prefix.utf16.count - edit.suffix.utf16.count
    let fitted = lumenPromptPrefix(edit.inserted, fitting: budget)
    guard !fitted.isEmpty else { return old }
    return String(edit.prefix) + String(fitted) + String(edit.suffix)
}

/// True when an edit only inserts one line break and changes nothing else: what pressing Return at
/// the caret produces, from a hardware or on-screen keyboard. A paste, a replaced selection and a
/// composition commit that brings other text along never count.
func isLumenPromptReturnPress(from old: String, to new: String) -> Bool {
    let growth = lumenPromptLength(new) - lumenPromptLength(old)
    guard growth == 1 || growth == 2 else { return false }
    let edit = lumenPromptEdit(from: old, to: new)
    return edit.removed.isEmpty && ["\n", "\r", "\r\n"].contains(String(edit.inserted))
}

/// What the composer does with one edit from its text view.
enum LumenPromptEditOutcome: Equatable {
    /// A typed Return while Return submits: keep the current text and send it.
    case submit
    /// The text the binding should hold after the prompt limit.
    case update(String)
}

/// Decides one composer edit: a typed Return submits when `returnSubmits` is on; anything else
/// passes through the prompt limit.
func resolveLumenPromptEdit(from current: String, to edited: String, limit: Int,
                            returnSubmits: Bool) -> LumenPromptEditOutcome {
    if returnSubmits, isLumenPromptReturnPress(from: current, to: edited) { return .submit }
    return .update(limitLumenPromptEdit(from: current, to: edited, limit: limit))
}

/// The composer's control state for one render, mirroring the web composer's `sync`.
struct LumenPromptComposerState: Equatable {
    let canSend: Bool
    let showsStop: Bool
    let stopEnabled: Bool

    static func resolve(text: String, limit: Int, disabled: Bool, pending: Bool) -> Self {
        Self(canSend: !disabled && !pending && canSubmitLumenPrompt(text, limit: limit),
             showsStop: pending,
             stopEnabled: pending && !disabled)
    }
}

/// Reasoning opens while the model thinks and closes once when it stops, unless the person has
/// already opened or closed it (`resolveLumenReasoningOpen`). Every adapter makes this decision.
public func resolveLumenReasoningOpen(
    open: Bool,
    previous: LumenStreamStatus,
    next: LumenStreamStatus,
    userToggled: Bool,
    collapseOnComplete: Bool = true
) -> Bool {
    if userToggled || previous == next { return open }
    if next == .streaming { return true }
    if previous == .streaming && collapseOnComplete { return false }
    return open
}

/// Pressing the current rating clears it; pressing the other one replaces it.
public func nextLumenMessageFeedback(_ current: LumenMessageFeedback?, pressed: LumenMessageFeedback) -> LumenMessageFeedback? {
    current == pressed ? nil : pressed
}

/// Retry and rating are unavailable while disabled or without a message to act on. Copy stays available.
func isLumenMessageActionDisabled(messageId: String, disabled: Bool) -> Bool {
    disabled || messageId.isEmpty
}

/// Approval buttons respond only to a pending request with an identity.
func isLumenApprovalDisabled(requestId: String, status: LumenApprovalStatus, disabled: Bool) -> Bool {
    disabled || status != .pending || requestId.isEmpty
}

/// Keeps suggestions with a visible label, trims both fields and falls back to the label as the
/// value (`normalizeLumenPromptSuggestions`). Duplicates stay, each with its own identity.
public func normalizeLumenPromptSuggestions(_ suggestions: [LumenPromptSuggestion]) -> [LumenResolvedPromptSuggestion] {
    var occurrences: [String: Int] = [:]
    var resolved: [LumenResolvedPromptSuggestion] = []
    for suggestion in suggestions {
        let label = lumenTrimmed(suggestion.label)
        guard !label.isEmpty else { continue }
        let prompt = suggestion.value.map(lumenTrimmed) ?? ""
        let value = prompt.isEmpty ? label : prompt
        // A unit separator cannot appear in a visible label, so distinct pairs never share a key.
        let key = "\(label)\u{1F}\(value)"
        let occurrence = occurrences[key, default: 0]
        occurrences[key] = occurrence + 1
        resolved.append(.init(id: "\(key)\u{1F}\(occurrence)", label: label, value: value))
    }
    return resolved
}

/// True when a URL candidate holds a C0 control, a space, DEL or a backslash. Browsers strip or
/// reinterpret these while parsing, so Lumen rejects them before resolving any destination.
func hasLumenUnsafeURLCharacter(_ value: String) -> Bool {
    value.utf16.contains { $0 <= 32 || $0 == 127 || $0 == 92 }
}

/// A citation destination that is safe to open: an absolute `http` or `https` URL with a host,
/// without credentials and without characters browsers reinterpret. Anything else returns nil and
/// the citation renders as inert text. Native citations have no relative paths to resolve.
public func resolveLumenCitationURL(_ href: String?) -> URL? {
    guard let href, !href.isEmpty, !hasLumenUnsafeURLCharacter(href),
          let components = URLComponents(string: href),
          let scheme = components.scheme?.lowercased(), scheme == "http" || scheme == "https",
          let host = components.host, !host.isEmpty,
          components.user == nil, components.password == nil
    else { return nil }
    return components.url
}
