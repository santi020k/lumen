package com.santi020k.lumen

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.collapse
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.expand
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/** Web cascader option padding: 6 × 8 dp inside the row's rounded visual. */
private val LumenCascaderOptionPadding = PaddingValues(horizontal = LumenSpacing.Sm, vertical = 6.dp)

// Keep the released signature for consumers compiled before the expanded and collapsed labels.
@Deprecated("Kept for binary compatibility.", level = DeprecationLevel.HIDDEN)
@Composable
fun LumenCascader(
    label: String, nodes: List<LumenTreeNode>, selectedPath: List<String>, onSelectionChange: (List<String>) -> Unit,
    modifier: Modifier = Modifier, enabled: Boolean = true, readOnly: Boolean = false,
    loading: Boolean = false, error: String? = null, loadingLabel: String = "Loading", emptyLabel: String = "No options",
    invalidLabel: String = "Invalid options", unknownSelectionLabel: String = "Unavailable selection",
    placeholder: String = "Select…", backLabel: String = "Back", formatDisclosure: (String) -> String = { "Open $it" }
) = LumenCascader(
    label = label, nodes = nodes, selectedPath = selectedPath, onSelectionChange = onSelectionChange,
    modifier = modifier, enabled = enabled, readOnly = readOnly, loading = loading, error = error,
    loadingLabel = loadingLabel, emptyLabel = emptyLabel, invalidLabel = invalidLabel,
    unknownSelectionLabel = unknownSelectionLabel, placeholder = placeholder, backLabel = backLabel,
    formatDisclosure = formatDisclosure, expandedLabel = "Expanded", collapsedLabel = "Collapsed"
)

/**
 * A select-style cascader: a field trigger shows the selected path and opens an inline panel that
 * browses branches. Choosing a leaf closes the panel. Disabled cascaders cannot open; read-only
 * ones open to browse but cannot choose. Loading, error, and invalid data replace the trigger.
 */
@Composable
fun LumenCascader(
    label: String, nodes: List<LumenTreeNode>, selectedPath: List<String>, onSelectionChange: (List<String>) -> Unit,
    modifier: Modifier = Modifier, enabled: Boolean = true, readOnly: Boolean = false,
    loading: Boolean = false, error: String? = null, loadingLabel: String = "Loading", emptyLabel: String = "No options",
    invalidLabel: String = "Invalid options", unknownSelectionLabel: String = "Unavailable selection",
    placeholder: String = "Select…", backLabel: String = "Back", formatDisclosure: (String) -> String = { "Open $it" },
    expandedLabel: String = "Expanded", collapsedLabel: String = "Collapsed"
) {
    val model = LumenCascaderModel(nodes)
    var open by rememberSaveable { mutableStateOf(false) }
    val selectionLabel = when {
        selectedPath.isEmpty() -> placeholder
        !model.isPathValid(selectedPath) -> unknownSelectionLabel
        else -> selectedPath.joinToString(" / ") { model.tree.node(it)?.label ?: it }
    }
    val status = when {
        loading -> loadingLabel
        error != null -> error
        !model.tree.valid -> invalidLabel
        else -> null
    }
    LaunchedEffect(enabled) { if (!enabled) open = false }
    Column(modifier.semantics { contentDescription = label }, verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
        LumenText(label)
        if (status != null) {
            // Status replaces the trigger, so no stale action stays reachable.
            LumenText(selectionLabel, modifier = Modifier.semantics { liveRegion = LiveRegionMode.Polite })
            LumenText(status, modifier = Modifier.semantics { liveRegion = LiveRegionMode.Polite })
        } else {
            val expanded = lumenCascaderPanelVisible(open, enabled)
            LumenFieldTrigger(
                text = selectionLabel,
                trailingIcon = LumenIconName.ChevronsUpDown,
                placeholder = selectedPath.isEmpty(),
                expanded = expanded,
                enabled = enabled,
                readOnly = readOnly,
                onClick = { open = lumenCascaderToggled(open, enabled) },
                modifier = Modifier.semantics {
                    contentDescription = "$label: $selectionLabel"
                    stateDescription = if (expanded) expandedLabel else collapsedLabel
                    liveRegion = LiveRegionMode.Polite
                    if (enabled) {
                        if (expanded) collapse { open = false; true } else expand { open = true; true }
                    }
                }
            )
            if (expanded) {
                LumenCascaderPanel(
                    model, selectedPath, enabled, readOnly, emptyLabel, backLabel, formatDisclosure,
                    onChoose = { path -> onSelectionChange(path); open = false }
                )
            }
        }
    }
}

/** The inline option panel; its browsing position resets each time the panel closes. */
@Composable
private fun LumenCascaderPanel(
    model: LumenCascaderModel, selectedPath: List<String>, enabled: Boolean, readOnly: Boolean,
    emptyLabel: String, backLabel: String, formatDisclosure: (String) -> String, onChoose: (List<String>) -> Unit
) {
    var browsingId by rememberSaveable { mutableStateOf<String?>(null) }
    val parent = browsingId?.takeIf { model.tree.valid && !model.tree.isDisabled(it) }?.let { model.tree.node(it) }
    val colors = LocalLumenTheme.current.colors
    val rtl = lumenIsRtl()
    Column(
        Modifier
            .fillMaxWidth()
            .lumenFramedSurface(
                colors,
                lumenScopedShape(LumenSurfaceRadius.Md),
                lumenScopedDepth(LumenShadowLevel.Lg),
                lumenStructuralBorderWidth(LocalLumenNamedTheme.current, 1.dp)
            )
            .padding(LumenSpacing.Sm)
    ) {
        if (parent != null) {
            LumenQuietRow(
                onClick = { if (enabled) browsingId = parent.parentId },
                enabled = enabled,
                contentPadding = LumenCascaderOptionPadding
            ) {
                LumenGlyph(LumenIconName.ChevronLeft, LumenTreeMetrics.ChevronSize, colors.inkMuted, mirrored = rtl)
                Text(backLabel, color = colors.inkSoft, style = lumenTextStyle(14.sp, LumenTypography.MediumWeight))
            }
            Text(
                model.tree.path(parent.id).joinToString(" / ") { it.label },
                color = colors.inkMuted,
                style = lumenTextStyle(12.sp, LumenTypography.MediumWeight),
                modifier = Modifier
                    .padding(horizontal = LumenSpacing.Sm, vertical = LumenSpacing.Xs)
                    .semantics { heading() }
            )
        }
        val options = model.tree.childrenOf(parent?.id)
        if (options.isEmpty()) {
            LumenText(emptyLabel, modifier = Modifier.padding(LumenSpacing.Sm))
        }
        options.forEach { node -> key(node.id) {
            val branch = model.tree.childrenOf(node.id).isNotEmpty()
            val action = model.action(node.id, selectedPath, enabled, readOnly)
            val interactive = action != LumenCascaderAction.Blocked
            val selected = !branch && selectedPath.lastOrNull() == node.id
            LumenQuietRow(
                onClick = {
                    when (action) {
                        is LumenCascaderAction.Browse -> browsingId = action.id
                        is LumenCascaderAction.Choose -> onChoose(action.path)
                        LumenCascaderAction.Blocked -> Unit
                    }
                },
                enabled = interactive,
                selected = selected,
                contentPadding = LumenCascaderOptionPadding,
                horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm),
                modifier = Modifier.semantics {
                    contentDescription = if (branch) formatDisclosure(node.label) else node.label
                    this.selected = selected
                }
            ) {
                Text(
                    node.label,
                    color = if (interactive || selected) colors.ink else colors.inkMuted,
                    style = lumenTextStyle(
                        14.sp,
                        if (selected) LumenTypography.MediumWeight else LumenTypography.RegularWeight
                    ),
                    modifier = Modifier.weight(1f)
                )
                if (branch) {
                    LumenGlyph(LumenIconName.ChevronRight, LumenTreeMetrics.ChevronSize, colors.inkMuted, mirrored = rtl)
                }
            }
        } }
    }
}
