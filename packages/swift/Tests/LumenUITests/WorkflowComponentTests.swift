import SwiftUI
import Testing
@testable import LumenUI

@MainActor
@Test func workflowPublicInitializersAvailableOnEveryApplePlatform() {
    _ = LumenCharacterCount(text: "Hello", max: 20).body
    _ = LumenCharacterCount(text: "Hello", max: 3, announceAt: [2, 0],
                            remainingLabel: { "\($0) left" }, overLabel: { "\($0) over" }).body
    _ = LumenErrorSummary(errors: LumenFormErrors(fields: [.init(name: "email", message: "Enter an email.")],
                                                  form: ["Check the form."])) { _ in }.body
    _ = LumenErrorSummary("Fix these fields", errors: LumenFormErrors(), focusOnAppear: false).body
    _ = LumenAttachment("report.pdf", meta: "2.4 MB").body
    _ = LumenAttachment("photo.heic", meta: "Uploading", systemName: "photo", busy: true, action: {}) {
        Text(verbatim: "Remove")
    }.body
    _ = LumenAttachment("avatar.png", busyLabel: "Sending") {
        Circle().frame(width: 40, height: 40)
    } trailing: {
        EmptyView()
    }.body
    _ = LumenAttachmentList("Attachments") {
        LumenAttachment("brief.pdf")
        LumenAttachment("notes.txt", systemName: "doc.text")
    }.body
    _ = LumenFloatingBadge(count: 120, label: "120 unread messages") { Text(verbatim: "Inbox") }.body
    _ = LumenFloatingBadge(count: 0, max: 9, showZero: true) { Text(verbatim: "Inbox") }.body
    _ = LumenStatGroup("Revenue") { LumenStat("Revenue", value: "$12k") }.body
    _ = LumenStatGroup("Usage", dividers: true, minimumWidth: 120) {
        LumenStat("Seats", value: "48")
        LumenStat("Projects", value: "12")
    }.body
    _ = LumenSteps([LumenStep(title: "Install", body: "Add the package."), LumenStep(title: "Import")]).body
    _ = LumenSteps([LumenStep(id: "one", title: "Run")], start: 4, layout: .rail) { step in
        Text(verbatim: step.id)
    }.body
}

#if os(iOS) || os(macOS) || os(visionOS)
@MainActor
@Test func workflowPublicInitializersAvailableOnTouchAndPointerPlatforms() {
    _ = LumenInputGroup("Website", text: .constant(""), placeholder: "example", leadingText: "https://",
                        trailingText: ".com").body
    _ = LumenInputGroup("Search", text: .constant("lumen"), invalid: true, leading: {
        LumenIcon(systemName: "magnifyingglass", size: .sm)
    }).body
    _ = LumenInputGroup("Token", text: .constant("abc"), readOnly: true, trailing: {
        LumenIconButton(systemName: "doc.on.doc", label: "Copy") {}
    }).body
    _ = LumenInputGroup("Amount", text: .constant("12"), leadingText: "$", disabled: true) {
        LumenIcon(systemName: "magnifyingglass", size: .sm)
    } trailing: {
        LumenIconButton(systemName: "xmark", label: "Clear") {}
    }.body
    _ = LumenFilterBar(filters: [LumenActiveFilter(id: "status", label: "Status", value: "Active")],
                       resultLabel: "24 results", onRemoveFilter: { _ in }, onReset: {}) {
        Text(verbatim: "Controls")
    }.body
    _ = LumenFilterBar("Filters", isExpanded: .constant(false), pending: true) {
        Text(verbatim: "Controls")
    } actions: {
        LumenButton("Save view") {}
    }.body
    _ = LumenSelectionBar(count: 3, onClear: {}) { LumenButton("Archive") {} }.body
    _ = LumenSelectionBar(count: 0, label: { "\($0) files" }, announceDelay: 0.2).body
    _ = LumenSpeedDial(actions: [LumenSpeedDialAction("Share", systemName: "square.and.arrow.up")], onAction: { _ in }).body
    _ = LumenSpeedDial("Create", actions: [], direction: .left, isExpanded: .constant(true), onAction: { _ in }).body
}

@MainActor
@Test func filterBarsAndSpeedDialsKeepTheFirstOfARepeatedId() {
    let bar = LumenFilterBar(filters: [LumenActiveFilter(id: "status", label: "Status", value: "Active"),
                                       LumenActiveFilter(id: "owner", label: "Owner", value: "Me"),
                                       LumenActiveFilter(id: "status", label: "Status", value: "Archived")]) {
        Text(verbatim: "Controls")
    }
    #expect(bar.filters.map(\.value) == ["Active", "Me"])
    _ = bar.body
    let dial = LumenSpeedDial(actions: [LumenSpeedDialAction("Share"),
                                        LumenSpeedDialAction("Copy", value: "copy"),
                                        LumenSpeedDialAction("Share again", value: "Share")],
                              isExpanded: .constant(true), onAction: { _ in })
    #expect(dial.actions.map(\.label) == ["Share", "Copy"])
    _ = dial.body
}

@Test func speedDialActionValuesDefaultToTheirLabels() {
    #expect(LumenSpeedDialAction("Share").value == "Share")
    #expect(LumenSpeedDialAction("Share").id == "Share")
    #expect(LumenSpeedDialAction("Share", value: "share", systemName: "square.and.arrow.up").value == "share")
}

@Test func speedDialDirectionsMirrorLeftAndRightUnderRightToLeftLayout() {
    let side = LumenSpeedDialPlacement.side
    #expect(side(.up, .leftToRight) == .top)
    #expect(side(.up, .rightToLeft) == .top)
    #expect(side(.down, .rightToLeft) == .bottom)
    #expect(side(.left, .leftToRight) == .left)
    #expect(side(.left, .rightToLeft) == .right)
    #expect(side(.right, .leftToRight) == .right)
    #expect(side(.right, .rightToLeft) == .left)
}

@Test func speedDialPhysicalSidesMapToTheEdgesSwiftUIMirrors() {
    let edge = { (direction: LumenSpeedDialDirection, layout: LayoutDirection) in
        LumenSpeedDialPlacement.edge(LumenSpeedDialPlacement.side(direction, layoutDirection: layout),
                                     layoutDirection: layout)
    }
    // Left opens before the trigger in reading order in either direction; SwiftUI then draws the
    // leading edge on the physical left or right.
    #expect(edge(.left, .leftToRight) == .leading)
    #expect(edge(.left, .rightToLeft) == .leading)
    #expect(edge(.right, .rightToLeft) == .trailing)
    #expect(LumenSpeedDialPlacement.edge(.left, layoutDirection: .rightToLeft) == .trailing)
    #expect(LumenSpeedDialPlacement.edge(.right, layoutDirection: .rightToLeft) == .leading)
    #expect(edge(.up, .rightToLeft) == .top)
    #expect(edge(.down, .leftToRight) == .bottom)
    // The first action always sits next to the trigger.
    #expect(LumenSpeedDialPlacement.listsNearestLast(.top))
    #expect(LumenSpeedDialPlacement.listsNearestLast(.leading))
    #expect(!LumenSpeedDialPlacement.listsNearestLast(.bottom))
    #expect(!LumenSpeedDialPlacement.listsNearestLast(.trailing))
}

@Test func speedDialStacksCenterOnTheTriggerWhenTheWindowHasRoom() {
    // A 176-point stack over a 56-point trigger overflows 60 points on each side.
    #expect(LumenSpeedDialPlacement.crossShift(stack: 176, trigger: 56, before: 160, after: 160) == 0)
    #expect(LumenSpeedDialPlacement.crossShift(stack: 176, trigger: 56, before: 68, after: 68) == 0)
    // A stack narrower than the trigger never moves.
    #expect(LumenSpeedDialPlacement.crossShift(stack: 40, trigger: 56, before: 0, after: 0) == 0)
}

@Test func speedDialStacksLineUpWithTheTriggerEdgeNearAWindowEdge() {
    // A trailing corner trigger: the stack's right edge lines up with the trigger's.
    #expect(LumenSpeedDialPlacement.crossShift(stack: 176, trigger: 56, before: 300, after: 16) == -60)
    // A leading corner trigger: the stack's left edge lines up with the trigger's.
    #expect(LumenSpeedDialPlacement.crossShift(stack: 176, trigger: 56, before: 16, after: 300) == 60)
}

@Test func speedDialStacksStayThePaddingInsideTheWindow() {
    // A trigger 2 points from the edge still keeps the stack 8 points inside.
    #expect(LumenSpeedDialPlacement.crossShift(stack: 176, trigger: 56, before: 300, after: 2) == -66)
    #expect(LumenSpeedDialPlacement.crossShift(stack: 176, trigger: 56, before: 2, after: 300) == 66)
    // A stack wider than the window keeps its start edge inside.
    #expect(LumenSpeedDialPlacement.crossShift(stack: 400, trigger: 56, before: 100, after: 100) == 80)
    #expect(LumenSpeedDialPlacement.crossShift(stack: 176, trigger: 56, before: .infinity, after: 10) == 0)
}
#endif
