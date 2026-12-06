package com.santi020k.lumen

class LumenCascaderModel(nodes: List<LumenTreeNode>) {
    val tree = LumenTreeModel(nodes)
    fun canSelect(id: String): Boolean = tree.valid && tree.node(id)?.selectable == true &&
        !tree.isDisabled(id) && tree.childrenOf(id).isEmpty()
    fun isPathValid(path: List<String>): Boolean = tree.valid &&
        (path.isEmpty() || tree.path(path.last()).map { it.id } == path)
    fun selecting(id: String, current: List<String>): List<String> =
        if (canSelect(id)) tree.path(id).map { it.id } else current
}

/** What pressing a cascader option does: browse into a branch, choose a leaf path, or nothing. */
internal sealed interface LumenCascaderAction {
    data class Browse(val id: String) : LumenCascaderAction
    data class Choose(val path: List<String>) : LumenCascaderAction
    data object Blocked : LumenCascaderAction
}

/**
 * Resolves an option press. A disabled cascader or disabled branch does nothing; read-only
 * cascaders still browse branches but cannot choose a leaf. Choosing a leaf closes the panel.
 */
internal fun LumenCascaderModel.action(
    id: String,
    selectedPath: List<String>,
    enabled: Boolean,
    readOnly: Boolean
): LumenCascaderAction = when {
    !enabled || !tree.valid || tree.node(id) == null || tree.isDisabled(id) -> LumenCascaderAction.Blocked
    tree.childrenOf(id).isNotEmpty() -> LumenCascaderAction.Browse(id)
    readOnly || !canSelect(id) -> LumenCascaderAction.Blocked
    else -> LumenCascaderAction.Choose(selecting(id, selectedPath))
}

/** The trigger toggles the panel while enabled; a disabled cascader stays closed. */
internal fun lumenCascaderToggled(open: Boolean, enabled: Boolean): Boolean = enabled && !open

/** The panel shows only while open and enabled, so disabling a cascader hides it. */
internal fun lumenCascaderPanelVisible(open: Boolean, enabled: Boolean): Boolean = open && enabled
