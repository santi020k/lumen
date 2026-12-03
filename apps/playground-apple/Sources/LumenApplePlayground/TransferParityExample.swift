import SwiftUI
import LumenUI

struct TransferParityExample: View {
    @State private var value = LumenTransferValue(selectedIds: ["release", "external-id"], checkedIds: ["design"])
    @State private var readOnly = false
    @State private var loading = false
    @State private var error = false
    @State private var empty = false
    private let items = [LumenTransferItem(id: "design", label: "Design", detail: "Interface library"), LumenTransferItem(id: "docs", label: "Documentation"), LumenTransferItem(id: "release", label: "Release", detail: "Managed by the host", disabled: true)]
    var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.md) {
            LumenTransfer("Project transfer", items: empty ? [] : items, value: $value, readOnly: readOnly, loading: loading, error: error ? "Transfer unavailable" : nil, formatCount: Self.itemCount)
            LumenText(.verbatim("Target IDs: \(value.selectedIds.joined(separator: ", "))"), variant: .caption, tone: .muted)
            VStack(alignment: .leading, spacing: 0) {
                LumenCheckbox("Read only", isChecked: $readOnly)
                LumenCheckbox("Loading", isChecked: $loading)
                LumenCheckbox("Error", isChecked: $error)
                LumenCheckbox("Empty", isChecked: $empty)
            }
            LumenText(.verbatim("Checked IDs: \(value.checkedIds.isEmpty ? "none" : value.checkedIds.joined(separator: ", "))"), variant: .caption, tone: .muted)
        }
    }

    /// "1 item", "2 items": Foundation's automatic grammar agreement inflects the noun for the count
    /// in the app's language.
    static func itemCount(_ count: Int) -> String {
        String(AttributedString(localized: "^[\(count) item](inflect: true)").characters)
    }
}
