import SwiftUI
import LumenUI

struct TreeSelectParityExample: View {
    @State private var value: String?
    @State private var disabled = false
    @State private var readOnly = false
    @State private var loading = false
    @State private var error = false
    @State private var empty = false
    private let nodes: [LumenTreeNode] = [
        .init(id: "workspace", label: "Workspace"), .init(id: "design", label: "Design", parentId: "workspace"),
        .init(id: "mobile", label: "Mobile", parentId: "design"), .init(id: "archive", label: "Locked archive", disabled: true),
        .init(id: "past", label: "Past project", parentId: "archive")
    ]
    var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.md) {
            LumenTreeSelect("Project", nodes: empty ? [] : nodes, value: $value, readOnly: readOnly,
                loading: loading, error: error ? "Projects unavailable" : nil, placeholder: "Choose a project").disabled(disabled)
            LumenText(.verbatim("Controlled ID: \(value ?? "none")"), variant: .caption, tone: .muted)
            VStack(alignment: .leading, spacing: 0) {
                LumenCheckbox("Disable picker", isChecked: $disabled)
                LumenCheckbox("Read-only picker", isChecked: $readOnly)
                LumenCheckbox("Loading", isChecked: $loading)
                LumenCheckbox("Error", isChecked: $error)
                LumenCheckbox("Empty options", isChecked: $empty)
            }
            FlowLayout {
                LumenButton(.verbatim("Restore unknown ID"), intent: .outline, size: .sm) { value = "retained-record" }
                LumenButton(.verbatim("Clear selection"), intent: .outline, size: .sm) { value = nil }
            }
        }
    }
}
