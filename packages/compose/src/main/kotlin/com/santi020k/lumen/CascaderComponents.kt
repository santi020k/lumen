package com.santi020k.lumen

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/** Web cascader option padding: 6 × 8 dp inside the row's rounded visual. */
private val LumenCascaderOptionPadding = PaddingValues(horizontal = LumenSpacing.Sm, vertical = 6.dp)

@Composable
fun LumenCascader(
    label: String, nodes: List<LumenTreeNode>, selectedPath: List<String>, onSelectionChange: (List<String>) -> Unit,
    modifier: Modifier = Modifier, enabled: Boolean = true, readOnly: Boolean = false,
    loading: Boolean = false, error: String? = null, loadingLabel: String = "Loading", emptyLabel: String = "No options",
    invalidLabel: String = "Invalid options", unknownSelectionLabel: String = "Unavailable selection",
    placeholder: String = "Select…", backLabel: String = "Back", formatDisclosure: (String) -> String = { "Open $it" }
) {
    val model = LumenCascaderModel(nodes)
    var browsingId by remember { mutableStateOf<String?>(null) }
    val parent = browsingId?.takeIf { model.tree.valid && !model.tree.isDisabled(it) }?.let { model.tree.node(it) }
    val selectionLabel = when {
        selectedPath.isEmpty() -> placeholder
        !model.isPathValid(selectedPath) -> unknownSelectionLabel
        else -> selectedPath.joinToString(" / ") { model.tree.node(it)?.label ?: it }
    }
    val colors = LocalLumenTheme.current.colors
    val rtl = lumenIsRtl()
    Column(modifier.semantics { contentDescription = label }, verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
        LumenText(label)
        // The panel below stays open, so the path summary is field-styled display, not a control.
        LumenFieldTrigger(
            text = selectionLabel,
            trailingIcon = LumenIconName.ChevronsUpDown,
            placeholder = selectedPath.isEmpty(),
            enabled = enabled,
            readOnly = readOnly,
            modifier = Modifier.semantics(mergeDescendants = true) { liveRegion = LiveRegionMode.Polite }
        )
        when {
            loading -> LumenText(loadingLabel, modifier = Modifier.semantics { liveRegion = LiveRegionMode.Polite })
            error != null -> LumenText(error, modifier = Modifier.semantics { liveRegion = LiveRegionMode.Polite })
            !model.tree.valid -> LumenText(invalidLabel)
            else -> Column(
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
                    val disabled = model.tree.isDisabled(node.id)
                    val interactive = enabled && !disabled && (branch || (!readOnly && model.canSelect(node.id)))
                    val selected = !branch && selectedPath.lastOrNull() == node.id
                    LumenQuietRow(
                        onClick = {
                            if (interactive) {
                                if (branch) browsingId = node.id
                                else onSelectionChange(model.selecting(node.id, selectedPath))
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
    }
}
