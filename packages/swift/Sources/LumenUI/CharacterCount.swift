import SwiftUI

/// A validation-only limit in user-perceived characters, matching web `CharacterCount`.
///
/// Counting never rewrites text, truncates a paste, changes selection, or interrupts marked text.
/// The host owns submission and can use ``isOverLimit`` to decide whether an action is available.
public struct LumenCharacterCountSnapshot: Equatable, Sendable {
    public let count: Int
    public let max: Int?

    /// Zero, negative, and limits above one billion are treated as no limit, as on the web.
    public init(text: String, max: Int?) {
        count = text.count
        if let max, (1...1_000_000_000).contains(max) {
            self.max = max
        } else {
            self.max = nil
        }
    }

    /// The number of characters left; negative when the text exceeds the limit.
    public var remaining: Int? { max.map { $0 - count } }

    public var isOverLimit: Bool { remaining.map { $0 < 0 } ?? false }

    /// Native localization keys; hosts can supply a formatter for application-resolved copy.
    var defaultLabel: LumenTextContent? {
        guard let remaining else { return nil }
        return remaining < 0
            ? .localizedKey("\(-remaining) characters over the limit")
            : .localizedKey("\(remaining) characters left")
    }

    func label(format: ((Self) -> LumenTextContent)?) -> LumenTextContent? {
        guard max != nil else { return nil }
        return format?(self) ?? defaultLabel
    }
}

/// A visible counter with no per-keystroke live announcement, including during IME composition.
struct LumenCharacterCountCaption: View {
    @Environment(\.lumenTheme) private var theme

    let snapshot: LumenCharacterCountSnapshot
    let label: LumenTextContent?

    var body: some View {
        if let label {
            label.text
                .font(theme.font(.caption, weight: .regular))
                .foregroundStyle(snapshot.isOverLimit ? theme.statusText(theme.colors.danger) : theme.colors.inkMuted)
                .fixedSize(horizontal: false, vertical: true)
        }
    }
}
