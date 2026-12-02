import Testing
@testable import LumenUI

@Test func cascaderCommitsOnlyEnabledSelectableLeaves() {
    let model = LumenCascaderModel(nodes: [.init(id: "r", label: "Root"), .init(id: "l", label: "Leaf", parentId: "r"),
        .init(id: "no", label: "No", selectable: false), .init(id: "d", label: "Disabled", disabled: true),
        .init(id: "x", label: "Inherited", parentId: "d")])
    for id in ["r", "no", "d", "x", "missing"] {
        #expect(!model.canSelect(id))
        #expect(model.selecting(id, current: ["unknown"]) == ["unknown"])
    }
    #expect(model.selecting("l", current: ["unknown"]) == ["r", "l"])
    #expect(model.isPathValid(["r", "l"]))
    #expect(!model.isPathValid(["l"]))
    #expect(!model.isPathValid(["r", "unknown"]))
    #expect(!model.isPathValid(["l", "r"]))
}
@Test func cascaderRejectsInvalidGraphWithoutMutatingHost() {
    let model = LumenCascaderModel(nodes: [.init(id: "a", label: "", parentId: "a")])
    #expect(!model.canSelect("a"))
    #expect(!model.isPathValid(["a"]))
    #expect(model.selecting("a", current: ["host"]) == ["host"])
}

private let regionModel = LumenCascaderModel(nodes: [
    .init(id: "eu", label: "Europe"), .init(id: "fr", label: "France", parentId: "eu"),
    .init(id: "paris", label: "Paris", parentId: "fr"), .init(id: "lyon", label: "Lyon", parentId: "fr", selectable: false),
    .init(id: "closed", label: "Closed", disabled: true), .init(id: "inside", label: "Inside", parentId: "closed")
])

@Test func cascaderPanelStartsClosedAndTogglesFromTheTrigger() {
    let closed = LumenCascaderPanelState()
    #expect(!closed.open)
    #expect(closed.browsingId == nil)
    let open = closed.toggled(enabled: true)
    #expect(open == LumenCascaderPanelState(open: true))
    #expect(open.toggled(enabled: true) == closed)
    // Closing forgets the browsed branch, so the next open starts at the root column.
    let browsing = LumenCascaderPanelState(open: true, browsingId: "fr")
    #expect(browsing.toggled(enabled: true) == closed)
    #expect(closed.toggled(enabled: true).parent(in: regionModel) == nil)
}

@Test func disabledCascadersCannotOpenOrChoose() {
    let closed = LumenCascaderPanelState()
    #expect(closed.toggled(enabled: false) == closed)
    let open = LumenCascaderPanelState(open: true, browsingId: "fr")
    #expect(open.toggled(enabled: false) == open)
    let choice = open.choosing("paris", in: regionModel, current: [], enabled: false, readOnly: false)
    #expect(choice.state == open)
    #expect(choice.path.isEmpty)
    #expect(open.goingBack(in: regionModel, enabled: false) == open)
}

@Test func choosingABranchBrowsesAndALeafCommitsAndCloses() {
    var state = LumenCascaderPanelState().toggled(enabled: true)
    var path = ["host"]
    for id in ["eu", "fr"] {
        let choice = state.choosing(id, in: regionModel, current: path, enabled: true, readOnly: false)
        #expect(choice.state == LumenCascaderPanelState(open: true, browsingId: id))
        #expect(choice.path == path)
        state = choice.state
    }
    #expect(state.parent(in: regionModel)?.id == "fr")
    let leaf = state.choosing("paris", in: regionModel, current: path, enabled: true, readOnly: false)
    #expect(leaf.state == LumenCascaderPanelState())
    #expect(leaf.path == ["eu", "fr", "paris"])
    path = leaf.path
    // A closed panel ignores choices, as no option is reachable.
    #expect(leaf.state.choosing("paris", in: regionModel, current: path, enabled: true, readOnly: false).path == path)
}

@Test func readOnlyCascadersBrowseWithoutCommitting() {
    let open = LumenCascaderPanelState().toggled(enabled: true)
    #expect(open.open)
    let branch = open.choosing("eu", in: regionModel, current: [], enabled: true, readOnly: true)
    #expect(branch.state.browsingId == "eu")
    let browsing = LumenCascaderPanelState(open: true, browsingId: "fr")
    let leaf = browsing.choosing("paris", in: regionModel, current: ["host"], enabled: true, readOnly: true)
    #expect(leaf.state == browsing)
    #expect(leaf.path == ["host"])
}

@Test func blockedOptionsKeepThePanelOpenAndBackReturnsToTheParentColumn() {
    let browsing = LumenCascaderPanelState(open: true, browsingId: "fr")
    for id in ["lyon", "closed", "inside", "missing"] {
        let choice = browsing.choosing(id, in: regionModel, current: ["host"], enabled: true, readOnly: false)
        #expect(choice.state == browsing)
        #expect(choice.path == ["host"])
    }
    #expect(browsing.goingBack(in: regionModel, enabled: true) == LumenCascaderPanelState(open: true, browsingId: "eu"))
    let root = LumenCascaderPanelState(open: true)
    #expect(root.goingBack(in: regionModel, enabled: true) == root)
    // A disabled branch is never browsed into.
    #expect(LumenCascaderPanelState(open: true, browsingId: "closed").parent(in: regionModel) == nil)
}
