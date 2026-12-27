package com.santi020k.lumen

import androidx.compose.ui.res.stringResource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

@Composable
fun LumenTreeSelect(
    label: String,
    nodes: List<LumenTreeNode>,
    value: String?,
    onValueChange: (String) -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    readOnly: Boolean = false,
    loading: Boolean = false,
    error: String? = null,
    placeholder: String = "Select…",
    unknownSelectionLabel: String = "Unavailable selection",
    loadingLabel: String = "Loading",
    emptyLabel: String = "No options",
    invalidLabel: String = "Invalid options",
    expandedLabel: String = stringResource(R.string.lumen_expanded),
    collapsedLabel: String = stringResource(R.string.lumen_collapsed),
    formatOption: (String, List<String>, Int) -> String = { _, path, level -> "${path.joinToString(" / ")}, level $level" }
) {
    val model = LumenTreeSelectModel(nodes)
    var open by remember { mutableStateOf(false) }
    val selection = model.selectionLabel(value, placeholder, unknownSelectionLabel)
    val status = when { loading -> loadingLabel; error != null -> error; !model.valid -> invalidLabel; else -> null }
    val theme = LocalLumenTheme.current
    val colors = theme.colors
    val borderWidth = lumenStructuralBorderWidth(LocalLumenNamedTheme.current, 1.dp)
    val expanded = status == null && open
    // Without its trigger the field has no frame to hold the label.
    val look = lumenFieldLook(framed = status == null)
    val cell = rememberLumenFieldCell(look)
    LumenTriggerFieldStack(
        label = label,
        look = look,
        modifier = modifier.lumenFieldCell(cell).semantics { contentDescription = label },
        below = if (!expanded) {
            null
        } else {
            {
                Box(
                    Modifier
                        .fillMaxWidth()
                        .lumenFramedSurface(
                            colors,
                            lumenScopedShape(LumenSurfaceRadius.Md),
                            lumenScopedDepth(LumenShadowLevel.Lg),
                            borderWidth
                        )
                        .padding(LumenSpacing.Sm)
                ) {
                    LazyColumn(Modifier.heightIn(max = 320.dp)) {
                        if (model.rows.isEmpty()) item { LumenText(emptyLabel) }
                        items(model.rows, key = { it.node.id }) { row ->
                            val interactive = enabled && !readOnly && model.canSelect(row.node.id)
                            val selected = value == row.node.id
                            val name = formatOption(row.node.label, model.tree.path(row.node.id).map { it.label }, row.depth + 1)
                            LumenQuietRow(
                                onClick = {
                                    if (interactive) {
                                        val next = model.selecting(row.node.id, value)
                                        if (next != null && next != value) onValueChange(next)
                                        open = false
                                    }
                                },
                                enabled = interactive,
                                selected = selected,
                                contentPadding = PaddingValues(
                                    horizontal = LumenTreeMetrics.RowHorizontalPadding,
                                    vertical = LumenTreeMetrics.RowVerticalPadding
                                ),
                                horizontalArrangement = Arrangement.spacedBy(LumenTreeMetrics.Gap),
                                modifier = Modifier
                                    .drawBehind { drawLumenTreeGuides(row.depth, colors.line) }
                                    .padding(start = lumenTreeIndent(row.depth))
                                    .semantics {
                                        contentDescription = name
                                        this.selected = selected
                                    }
                            ) { pressed ->
                                // Every branch is open in the panel, so its chevron points down.
                                if (row.hasChildren) {
                                    LumenGlyph(
                                        name = LumenChromeIcons.ChevronRight,
                                        size = LumenTreeMetrics.ChevronSize,
                                        tint = if (selected) colors.brand else colors.inkMuted,
                                        rotation = lumenTreeChevronRotation(expanded = true, rtl = false)
                                    )
                                } else {
                                    Spacer(Modifier.width(LumenTreeMetrics.ChevronSize))
                                }
                                val text = lumenTreeRowText(colors, row.hasChildren, selected, pressed, !interactive)
                                Text(
                                    text = row.node.label,
                                    color = text.color,
                                    style = lumenTextStyle(14.sp, text.weight, 17.5.sp),
                                    modifier = Modifier.weight(1f)
                                )
                            }
                        }
                    }
                }
            }
        }
    ) {
        if (status != null) {
            LumenText(selection, modifier = Modifier.semantics { liveRegion = LiveRegionMode.Polite })
            LumenText(status, modifier = Modifier.semantics { liveRegion = LiveRegionMode.Polite })
        } else {
            LumenFieldTrigger(
                text = selection,
                trailingIcon = LumenChromeIcons.ChevronDown,
                placeholder = value == null,
                expanded = open,
                enabled = enabled,
                readOnly = readOnly,
                labelInside = look.labelInside,
                cell = cell,
                onClick = { if (enabled) open = !open },
                modifier = Modifier.semantics {
                    contentDescription = "$label: $selection"
                    stateDescription = if (open) expandedLabel else collapsedLabel
                }
            )
        }
    }
}
