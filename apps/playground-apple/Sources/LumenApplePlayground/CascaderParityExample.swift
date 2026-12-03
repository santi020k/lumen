import SwiftUI
import LumenUI

struct CascaderParityExample: View {
    @State private var path: [String] = []
    @State private var disabled = false
    @State private var readOnly = false
    @State private var loading = false
    @State private var error = false
    private let nodes: [LumenTreeNode] = [.init(id: "americas", label: "Americas"),
        .init(id: "colombia", label: "Colombia", parentId: "americas"), .init(id: "bogota", label: "Bogotá", parentId: "colombia"),
        .init(id: "locked", label: "Unavailable region", disabled: true)]
    var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.md) {
            LumenCascader("Destination", nodes: nodes, selectedPath: $path, readOnly: readOnly,
                          loading: loading, error: error ? "Destinations unavailable" : nil,
                          placeholder: "Choose a destination").disabled(disabled)
            LumenText(.verbatim("Selected path: \(path.isEmpty ? "none" : path.joined(separator: " / "))"), variant: .caption, tone: .muted)
            VStack(alignment: .leading, spacing: 0) {
                LumenCheckbox("Disable cascader", isChecked: $disabled)
                LumenCheckbox("Read-only selection", isChecked: $readOnly)
                LumenCheckbox("Loading", isChecked: $loading)
                LumenCheckbox("Error", isChecked: $error)
            }
            FlowLayout {
                LumenButton(.verbatim("Unknown path"), intent: .outline, size: .sm) { path = ["missing"] }
                LumenButton(.verbatim("Clear selection"), intent: .outline, size: .sm) { path = [] }
            }
        }
    }
}
