package com.santi020k.lumen

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.rememberScrollState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/** The indent each tree level adds to the first column, as the web tree grid's level step. */
internal val LumenTreeGridLevelIndent: Dp = 16.dp

/** Deeper levels keep the last indent so the name column never collapses on very deep trees. */
internal const val LumenTreeGridMaxIndentLevel: Int = 6

/** The narrowest the name column and each cell column get before the grid scrolls sideways. */
internal val LumenTreeGridNameColumnMinWidth: Dp = 168.dp
internal val LumenTreeGridCellColumnMinWidth: Dp = 120.dp

/** The visual size of the expander chevron inside its 48 dp hit slot. */
internal val LumenTreeGridExpanderVisualSize: Dp = 28.dp

/** The name column takes a larger share of the row than each cell column. */
private const val LumenTreeGridNameWeight: Float = 1.4f

/** The start inset of a row's name for its tree [depth], capped at [LumenTreeGridMaxIndentLevel]. */
internal fun lumenTreeGridIndent(depth: Int): Dp = LumenTreeGridLevelIndent * depth.coerceIn(0, LumenTreeGridMaxIndentLevel)

internal data class LumenTreeGridLayout(val nameWidth: Dp, val cellWidth: Dp, val tableWidth: Dp)

/** Keeps the root-level label space after the deepest visible indent, using shared header/body tracks. */
internal fun lumenTreeGridLayout(availableWidth: Dp?, columnCount: Int, deepestVisibleDepth: Int = 0): LumenTreeGridLayout {
    val columns = columnCount.coerceAtLeast(0)
    val nameMinimum = LumenTreeGridNameColumnMinWidth + lumenTreeGridIndent(deepestVisibleDepth)
    val minimum = nameMinimum + LumenTreeGridCellColumnMinWidth * columns
    val tableWidth = maxOf(availableWidth?.takeIf { it.value.isFinite() } ?: minimum, minimum)
    val nameWidth = maxOf(nameMinimum, tableWidth * (LumenTreeGridNameWeight / (LumenTreeGridNameWeight + columns)))
    val cellWidth = if (columns > 0) (tableWidth - nameWidth) / columns else LumenTreeGridCellColumnMinWidth
    return LumenTreeGridLayout(nameWidth, cellWidth, tableWidth)
}

/** Draws a full-width hairline along the bottom edge. */
private fun Modifier.lumenTreeGridRule(color: Color, width: Dp): Modifier = drawBehind {
    val stroke = width.toPx()
    val y = size.height - stroke / 2
    drawLine(color, Offset(0f, y), Offset(size.width, y), stroke)
}

/**
 * A controlled tree grid drawn as one framed table, like [LumenTable]: a quiet header row with
 * [nameColumnLabel] and the column labels, then rows divided by hairlines. The first column indents
 * each level and leads parents with a ghost chevron that expands or collapses them; its accessible
 * name comes from [formatDisclosure] and the row's level from [formatLevel]. [cellContent] renders
 * custom cells, such as status badges; by default a cell shows its text in soft ink.
 */
@Composable
fun LumenTreeGrid(
    label: String,
    columns: List<LumenTreeGridColumn>,
    records: List<LumenTreeGridRecord>,
    expandedIds: Set<String>,
    onExpandedChange: (Set<String>) -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    readOnly: Boolean = false,
    loading: Boolean = false,
    error: String? = null,
    loadingLabel: String = "Loading",
    emptyLabel: String = "No records",
    invalidLabel: String = "Invalid tree grid data",
    missingCellLabel: String = "—",
    formatDisclosure: (String, Boolean) -> String = { name, expanded -> "${if (expanded) "Collapse" else "Expand"} $name" },
    formatLevel: (Int) -> String = { "Level ${it + 1}" },
    nameColumnLabel: String = "",
    cellContent: (@Composable (LumenTreeGridRecord, LumenTreeGridColumn, LumenTableCell?, Boolean, Boolean) -> Unit)? = null
) {
    val model = LumenTreeGridModel(columns, records)
    val colors = LocalLumenTheme.current.colors
    val ruleWidth = lumenStructuralBorderWidth(LocalLumenNamedTheme.current, 1.dp)
    val divider = lumenTableRowDivider(colors)
    Column(modifier.semantics { contentDescription = label }, verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
        LumenText(label, variant = LumenTextVariant.Label, modifier = Modifier.semantics { heading() })
        when {
            loading -> LumenText(loadingLabel, tone = LumenTextTone.Muted, modifier = Modifier.semantics { liveRegion = LiveRegionMode.Polite })
            error != null -> LumenText(error, tone = LumenTextTone.Danger, modifier = Modifier.semantics { liveRegion = LiveRegionMode.Polite })
            !model.valid || label.isBlank() -> LumenText(invalidLabel, tone = LumenTextTone.Muted)
            records.isEmpty() -> LumenText(emptyLabel, tone = LumenTextTone.Muted)
            else -> BoxWithConstraints(
                Modifier
                    .fillMaxWidth()
                    .lumenFramedSurface(colors, lumenScopedShape(LumenSurfaceRadius.Lg), LumenDepth.None, ruleWidth)
                    .padding(ruleWidth)
            ) {
                val rows = model.visibleRows(expandedIds)
                val layout = lumenTreeGridLayout(if (constraints.hasBoundedWidth) maxWidth else null,
                    columns.size, rows.maxOfOrNull { it.tree.depth } ?: 0)
                val headerStyle = lumenTextStyle(13.sp, LumenTypography.MediumWeight, lineHeight = 20.sp)
                Column(Modifier.horizontalScroll(rememberScrollState()).width(layout.tableWidth)) {
                    Row(Modifier.fillMaxWidth().lumenTreeGridRule(colors.line, ruleWidth), verticalAlignment = Alignment.CenterVertically) {
                        Text(nameColumnLabel, Modifier.width(layout.nameWidth).padding(horizontal = LumenSpacing.Lg, vertical = 10.dp),
                            color = colors.inkMuted, style = headerStyle, maxLines = 1, overflow = TextOverflow.Ellipsis)
                        columns.forEach { column -> key(column.key) {
                            Text(column.label, Modifier.width(layout.cellWidth).padding(horizontal = LumenSpacing.Lg, vertical = 10.dp),
                                color = colors.inkMuted, style = headerStyle, maxLines = 1, overflow = TextOverflow.Ellipsis)
                        } }
                    }
                    LazyColumn(Modifier.fillMaxWidth().heightIn(max = 480.dp)) {
                        itemsIndexed(rows, key = { _, row -> row.tree.node.id }) { index, row ->
                            TreeGridRow(row, last = index == rows.lastIndex, layout, expandedIds, model, columns, enabled, readOnly,
                                missingCellLabel, formatDisclosure, formatLevel, divider, onExpandedChange, cellContent)
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun TreeGridRow(
    row: LumenTreeGridRow,
    last: Boolean,
    layout: LumenTreeGridLayout,
    expandedIds: Set<String>,
    model: LumenTreeGridModel,
    columns: List<LumenTreeGridColumn>,
    enabled: Boolean,
    readOnly: Boolean,
    missingCellLabel: String,
    formatDisclosure: (String, Boolean) -> String,
    formatLevel: (Int) -> String,
    divider: Color,
    onExpandedChange: (Set<String>) -> Unit,
    cellContent: (@Composable (LumenTreeGridRecord, LumenTreeGridColumn, LumenTableCell?, Boolean, Boolean) -> Unit)?
) {
    val colors = LocalLumenTheme.current.colors
    val interactive = enabled && !row.tree.disabled
    val expanded = row.tree.node.id in expandedIds
    val parent = row.tree.hasChildren
    Row(
        Modifier
            .fillMaxWidth()
            .heightIn(min = LumenMinTouchTarget)
            .then(if (last) Modifier else Modifier.lumenTreeGridRule(divider, 1.dp))
            .semantics {
                contentDescription = row.tree.node.label
                stateDescription = formatLevel(row.tree.depth)
            },
        verticalAlignment = Alignment.CenterVertically
    ) {
        Row(
            Modifier
                .width(layout.nameWidth)
                .padding(start = LumenSpacing.Xs + lumenTreeGridIndent(row.tree.depth), end = LumenSpacing.Sm),
            verticalAlignment = Alignment.CenterVertically
        ) {
            if (parent) {
                val rotation by animateFloatAsState(
                    lumenTreeChevronRotation(expanded, lumenIsRtl()),
                    lumenChevronSpec(lumenReducedMotion(), LumenMotion.StandardDurationMillis),
                    label = "tree grid chevron"
                )
                LumenGhostIconButton(
                    name = LumenChromeIcons.ChevronRight,
                    contentDescription = formatDisclosure(row.tree.node.label, expanded),
                    onClick = { if (interactive) onExpandedChange(model.togglingExpansion(row.tree.node.id, expandedIds)) },
                    enabled = interactive,
                    visualSize = LumenTreeGridExpanderVisualSize,
                    iconSize = 16.dp,
                    rotation = rotation
                )
            } else {
                Spacer(Modifier.width(LumenMinTouchTarget))
            }
            Text(
                row.tree.node.label,
                modifier = Modifier.alpha(if (row.tree.disabled) LumenControlMetrics.DisabledOpacity else 1f),
                color = colors.ink,
                style = lumenTextStyle(14.sp, if (parent) LumenTypography.MediumWeight else LumenTypography.RegularWeight, lineHeight = 20.sp),
                maxLines = 2,
                overflow = TextOverflow.Ellipsis
            )
        }
        columns.forEach { column -> key(column.key) {
            Box(Modifier.width(layout.cellWidth).padding(horizontal = LumenSpacing.Lg, vertical = LumenSpacing.Xs)) {
                val cell = row.record.cells[column.key]
                if (cellContent != null) cellContent(row.record, column, cell, interactive, readOnly)
                else {
                    val value = cell?.text ?: missingCellLabel
                    Text(value, modifier = Modifier.semantics { contentDescription = "${column.label}, $value" }, color = colors.inkSoft,
                        style = lumenTextStyle(14.sp, lineHeight = 20.sp), maxLines = 2, overflow = TextOverflow.Ellipsis)
                }
            }
        } }
    }
}
