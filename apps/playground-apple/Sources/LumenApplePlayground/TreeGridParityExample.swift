import SwiftUI
import LumenUI

struct TreeGridParityExample: View {
    @State private var expanded: Set<String> = ["packages", "unknown-host-id"]
    @State private var readOnly = false
    private let columns = [
        LumenTreeGridColumn(key: "status", label: "Status"),
        LumenTreeGridColumn(key: "size", label: "Bundle size")
    ]
    private let records = [
        LumenTreeGridRecord(node: LumenTreeNode(id: "packages", label: "packages"),
                            cells: ["status": LumenTableCell("3 adapters"), "size": LumenTableCell("164.8 kB")]),
        LumenTreeGridRecord(node: LumenTreeNode(id: "astro", label: "astro", parentId: "packages"),
                            cells: ["status": LumenTableCell("Ready"), "size": LumenTableCell("64.2 kB")]),
        LumenTreeGridRecord(node: LumenTreeNode(id: "react", label: "react", parentId: "packages"),
                            cells: ["status": LumenTableCell("Ready"), "size": LumenTableCell("58.9 kB")]),
        LumenTreeGridRecord(node: LumenTreeNode(id: "elements", label: "elements", parentId: "packages"),
                            cells: ["status": LumenTableCell("Building"), "size": LumenTableCell("41.7 kB")]),
        LumenTreeGridRecord(node: LumenTreeNode(id: "apps", label: "apps"),
                            cells: ["status": LumenTableCell("2 apps"), "size": LumenTableCell("1.2 MB")]),
        LumenTreeGridRecord(node: LumenTreeNode(id: "docs", label: "docs", parentId: "apps"),
                            cells: ["status": LumenTableCell("Ready"), "size": LumenTableCell("1.1 MB")]),
        LumenTreeGridRecord(node: LumenTreeNode(id: "archived", label: "archived", disabled: true),
                            cells: ["status": LumenTableCell("Locked")]),
        LumenTreeGridRecord(node: LumenTreeNode(id: "legacy", label: "legacy", parentId: "archived"), cells: [:])
    ]
    var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.md) {
            LumenCheckbox("Read only cells", isChecked: $readOnly)
            LumenTreeGrid("Workspace packages", columns: columns, records: records, expandedIds: $expanded,
                readOnly: readOnly, treeColumnLabel: "Package",
                badgeTone: { column, cell in column.key == "status" ? Self.tone(cell.text) : nil })
        }
    }

    /// Status cells read as tone badges; group summaries keep the grid's soft text.
    private static func tone(_ status: String) -> LumenBadgeTone? {
        switch status {
        case "Ready": .success
        case "Building": .warning
        case "Locked": .neutral
        default: nil
        }
    }
}
