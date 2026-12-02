import Foundation

public struct LumenCascaderModel: Sendable {
    public let tree: LumenTreeModel
    public init(nodes: [LumenTreeNode]) { tree = LumenTreeModel(nodes: nodes) }
    public func canSelect(_ id: String) -> Bool {
        guard tree.valid, let node = tree.node(id) else { return false }
        return node.selectable && !tree.isDisabled(id) && tree.childrenOf(id).isEmpty
    }
    public func isPathValid(_ path: [String]) -> Bool {
        guard let last = path.last else { return tree.valid }
        return tree.valid && tree.path(last).map(\.id) == path
    }
    public func selecting(_ id: String, current: [String]) -> [String] {
        canSelect(id) ? tree.path(id).map(\.id) : current
    }
}

/// The open and browsing state behind a cascader's trigger and inline panel. The panel starts
/// closed at the root column; a disabled cascader cannot open; choosing a branch browses into it;
/// choosing a selectable leaf commits its path and closes. Read-only cascaders open and browse
/// but never commit.
struct LumenCascaderPanelState: Equatable, Sendable {
    var open = false
    var browsingId: String?

    /// Opening starts at the root column, and closing forgets the browsed branch.
    func toggled(enabled: Bool) -> Self {
        guard enabled else { return self }
        return open ? Self() : Self(open: true)
    }

    /// The browsed branch, or nil at the root and for unknown or disabled branches.
    func parent(in model: LumenCascaderModel) -> LumenTreeNode? {
        guard model.tree.valid, let browsingId, !model.tree.isDisabled(browsingId) else { return nil }
        return model.tree.node(browsingId)
    }

    /// Returns to the column that contains the browsed branch.
    func goingBack(in model: LumenCascaderModel, enabled: Bool) -> Self {
        guard enabled, open, let parent = parent(in: model) else { return self }
        return Self(open: true, browsingId: parent.parentId)
    }

    /// The panel state and selected path after choosing an option. Blocked choices change nothing.
    func choosing(_ id: String, in model: LumenCascaderModel, current: [String], enabled: Bool,
                  readOnly: Bool) -> (state: Self, path: [String]) {
        guard enabled, open, model.tree.valid, model.tree.node(id) != nil, !model.tree.isDisabled(id) else {
            return (self, current)
        }
        if !model.tree.childrenOf(id).isEmpty { return (Self(open: true, browsingId: id), current) }
        guard !readOnly, model.canSelect(id) else { return (self, current) }
        return (Self(), model.selecting(id, current: current))
    }
}
