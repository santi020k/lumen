import Testing
import SwiftUI
@testable import LumenUI

private let treeGridColumns = [LumenTreeGridColumn(key: "status", label: "Status")]
private let treeGridRecords = [
    LumenTreeGridRecord(node: LumenTreeNode(id: "root", label: "Packages"), cells: ["status": LumenTableCell("Group")]),
    LumenTreeGridRecord(node: LumenTreeNode(id: "child", label: "Astro", parentId: "root"), cells: ["status": LumenTableCell("Ready")]),
    LumenTreeGridRecord(node: LumenTreeNode(id: "locked", label: "Locked", disabled: true), cells: [:]),
    LumenTreeGridRecord(node: LumenTreeNode(id: "locked-child", label: "Locked child", parentId: "locked"), cells: [:]),
    LumenTreeGridRecord(node: LumenTreeNode(id: "locked-leaf", label: "Locked leaf", parentId: "locked-child"), cells: [:])
]
@Test func treeGridPreservesCellsLevelsAndHostExpansion() {
    let model = LumenTreeGridModel(columns: treeGridColumns, records: treeGridRecords)
    let expanded: Set<String> = ["root", "child", "unknown", "locked", "locked-child"]
    #expect(model.valid)
    #expect(model.visibleRows(expandedIds: []).map(\.id) == ["root", "locked"])
    #expect(model.visibleRows(expandedIds: expanded)[1].record.cells["status"]?.text == "Ready")
    #expect(model.visibleRows(expandedIds: expanded)[1].tree.depth == 1)
    #expect(model.togglingExpansion("root", expandedIds: expanded) == ["child", "unknown", "locked", "locked-child"])
    #expect(model.togglingExpansion("locked-child", expandedIds: expanded) == expanded)
    #expect(model.visibleRows(expandedIds: expanded).first { $0.id == "locked-child" }?.tree.disabled == true)
    #expect(expanded.contains("root"))
}
@Test func treeGridRejectsInvalidGraphAndColumnIdentity() {
    for columns in [[], [treeGridColumns[0], treeGridColumns[0]], [LumenTreeGridColumn(key: " ", label: "Status")]] {
        #expect(!LumenTreeGridModel(columns: columns, records: treeGridRecords).valid)
    }
    for records in [
        [treeGridRecords[0], treeGridRecords[0]],
        [LumenTreeGridRecord(node: LumenTreeNode(id: " ", label: "Blank"), cells: [:])],
        [LumenTreeGridRecord(node: LumenTreeNode(id: "cycle", label: "Cycle", parentId: "cycle"), cells: [:])]
    ] {
        let model = LumenTreeGridModel(columns: treeGridColumns, records: records)
        #expect(!model.valid)
        #expect(model.visibleRows(expandedIds: ["cycle"]).isEmpty)
        #expect(model.togglingExpansion("cycle", expandedIds: ["unknown"]) == ["unknown"])
    }
}
@MainActor @Test func treeGridControlledCustomCellsCompile() {
    let value = Binding<Set<String>>(get: { ["unknown"] }, set: { _ in })
    _ = LumenTreeGrid("Project status", columns: treeGridColumns, records: treeGridRecords, expandedIds: value)
    _ = LumenTreeGrid("Project status", columns: treeGridColumns, records: treeGridRecords, expandedIds: value,
        readOnly: true, cellContent: { _, _, cell in AnyView(LumenText(.verbatim(cell?.text ?? "Unavailable"))) })
    _ = LumenTreeGrid("Project status", columns: treeGridColumns, records: treeGridRecords, expandedIds: value,
        treeColumnLabel: "Package", badgeTone: { column, cell in
            column.key == "status" && cell.text == "Ready" ? .success : nil
        }).body
    #expect(value.wrappedValue == ["unknown"])
}
@Test func treeGridTracksFitContentThenShareSpaceTwoToOne() {
    #expect(LumenTreeGridTracks.shares(count: 3) == [2, 1, 1])
    #expect(LumenTreeGridTracks.shares(count: 0).isEmpty)
    // Every column fits: the leftover is spread two to one, so the table fills its frame.
    #expect(LumenTreeGridTracks.widths(ideals: [100, 50, 50], available: 400) == [200, 100, 100])
    // A phone-width grid keeps short status and size cells on one line instead of splitting 2:1:1.
    #expect(LumenTreeGridTracks.widths(ideals: [125, 95, 89], available: 329) == [135, 100, 94])
    // Nothing fits: plain shares, so long text wraps inside each track.
    #expect(LumenTreeGridTracks.widths(ideals: [300, 200, 200], available: 400) == [200, 100, 100])
    // Narrow columns keep their width and a long column takes the rest.
    #expect(LumenTreeGridTracks.widths(ideals: [50, 300, 40], available: 300) == [50, 210, 40])
    #expect(LumenTreeGridTracks.widths(ideals: [80, 60], available: nil) == [80, 60])
    #expect(LumenTreeGridTracks.widths(ideals: [.nan, -4, .infinity], available: nil) == [0, 0, 0])
    #expect(LumenTreeGridTracks.widths(ideals: [], available: 300).isEmpty)
    for available in [CGFloat(0), -10, .nan, .infinity] {
        #expect(LumenTreeGridTracks.widths(ideals: [80, 60], available: available) == [80, 60])
    }
    let widths = LumenTreeGridTracks.widths(ideals: [140, 120, 160, 90], available: 358)
    #expect(abs(widths.reduce(0, +) - 358) < 0.001)
}
@Test func treeGridIndentsPerLevelUpToTheWebDepth() {
    #expect(LumenTreeGridMetrics.leadingInset(depth: 0) == 12)
    #expect(LumenTreeGridMetrics.leadingInset(depth: 2) == 44)
    #expect(LumenTreeGridMetrics.leadingInset(depth: -1) == 12)
    #expect(LumenTreeGridMetrics.leadingInset(depth: 40) == LumenTreeGridMetrics.leadingInset(depth: 7))
    // Body rows keep a touch target for the disclosure.
    #expect(LumenTreeGridMetrics.rowMinHeight >= 44)
}
