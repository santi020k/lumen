// cspell:words tnum
package com.santi020k.lumen

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.RectangleShape
import androidx.compose.ui.platform.LocalLocale
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/** The share of the line color in a body row's bottom hairline, mixed into the surface as on the web. */
internal const val LumenTableRowHairlineMix: Float = 0.72f

/** The opacity of the muted fill behind a pressed sort header, as on the web hover. */
private const val LumenTableSortPressedOpacity: Float = 0.6f

private val LumenTableCellHorizontalPadding: Dp = 16.dp
private val LumenTableCellVerticalPadding: Dp = 10.dp
private val LumenTableColumnWidth: Dp = 180.dp
private val LumenTableRowMinHeight: Dp = 40.dp
private val LumenTableRecordPadding: Dp = 16.dp
private val LumenTableRecordGap: Dp = 16.dp
private val LumenTableRecordCellMinWidth: Dp = 144.dp
private val LumenTableSortGlyphSize: Dp = 14.dp

/** The hairline under each body row except the last. */
internal fun lumenTableRowDivider(colors: LumenColorPalette): Color =
    lumenColorMix(colors.line, colors.surface, LumenTableRowHairlineMix)

/** End columns align to the end in the grid; stacked records keep start alignment, as on the web. */
internal fun lumenTableCellTextAlign(align: LumenTableColumnAlign, records: Boolean): TextAlign =
    if (align == LumenTableColumnAlign.End && !records) TextAlign.End else TextAlign.Start

/** End (numeric) columns use tabular figures so digits line up. */
internal fun lumenTableUsesTabularFigures(align: LumenTableColumnAlign): Boolean = align == LumenTableColumnAlign.End

/** The glyph a sort header shows, and whether its column is the sorted one. */
@Immutable
internal data class LumenTableSortIndicator(val glyph: LumenIconResource, val sorted: Boolean)

internal fun lumenTableSortIndicator(sort: LumenTableSort?, key: String): LumenTableSortIndicator = when {
    sort == null || sort.key != key -> LumenTableSortIndicator(LumenChromeIcons.ChevronsUpDown, sorted = false)
    sort.direction == LumenTableSortDirection.Ascending -> LumenTableSortIndicator(LumenChromeIcons.ChevronUp, sorted = true)
    else -> LumenTableSortIndicator(LumenChromeIcons.ChevronDown, sorted = true)
}

/** Header label and sort glyph colors: ink beside a brand chevron when sorted, muted otherwise. */
@Immutable
internal data class LumenTableHeaderPalette(val text: Color, val glyph: Color)

internal fun lumenTableHeaderPalette(colors: LumenColorPalette, sorted: Boolean, enabled: Boolean): LumenTableHeaderPalette =
    when {
        !enabled -> LumenTableHeaderPalette(colors.inkMuted, colors.inkMuted)
        sorted -> LumenTableHeaderPalette(colors.ink, colors.brandSolid)
        else -> LumenTableHeaderPalette(colors.inkMuted, colors.inkMuted)
    }

/**
 * Cells per line in a stacked record, like the web's auto-fit grid of 144 dp tracks with 16 dp
 * gaps: as many tracks as fit, at least one and never more than [cellCount].
 */
internal fun lumenTableRecordColumns(availableWidth: Dp, cellCount: Int): Int {
    if (cellCount <= 0 || !availableWidth.value.isFinite() || availableWidth <= 0.dp) return 1
    val tracks = ((availableWidth + LumenTableRecordGap) / (LumenTableRecordCellMinWidth + LumenTableRecordGap)).toInt()
    return tracks.coerceIn(1, cellCount)
}

@Composable
fun LumenTable(
    label: String,
    columns: List<LumenTableColumn>,
    rows: List<LumenTableRow>,
    modifier: Modifier = Modifier,
    layout: LumenTableLayout = LumenTableLayout.Records,
    emptyLabel: String = "No records",
    invalidLabel: String = "Invalid table data",
    missingLabel: String = ""
) {
    Column(modifier.semantics { contentDescription = label }, verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
        LumenText(label)
        if (!LumenTableModel.isValid(columns, rows)) LumenText(invalidLabel)
        else if (rows.isEmpty() || columns.isEmpty()) LumenText(emptyLabel)
        else LumenNativeTableContent(columns, rows, layout, missingLabel)
    }
}

@Composable
fun LumenDataTable(
    label: String,
    columns: List<LumenTableColumn>,
    rows: List<LumenTableRow>,
    modifier: Modifier = Modifier,
    layout: LumenTableLayout = LumenTableLayout.Records,
    sort: LumenTableSort? = null,
    sortMode: LumenTableSortMode = LumenTableSortMode.Manual,
    onSortChange: ((LumenTableSort?) -> Unit)? = null,
    selectedIds: Set<String> = emptySet(),
    onSelectionChange: ((Set<String>) -> Unit)? = null,
    enabled: Boolean = true,
    readOnly: Boolean = false,
    loading: Boolean = false,
    loadingLabel: String = "Loading",
    error: String? = null,
    onRetry: (() -> Unit)? = null,
    retryLabel: String = "Retry",
    emptyLabel: String = "No records",
    invalidLabel: String = "Invalid table data",
    missingLabel: String = "",
    selectAllLabel: String = "Select visible",
    deselectAllLabel: String = "Deselect visible",
    formatSort: (LumenTableSort?) -> String = { it?.direction?.name ?: "" }
) {
    Column(modifier.semantics { contentDescription = label }, verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
        LumenText(label)
        if (loading) LumenSpinner(label = loadingLabel)
        else if (error != null) {
            LumenText(error)
            if (onRetry != null) LumenButton(onClick = onRetry, enabled = enabled) { LumenText(retryLabel) }
        } else if (!LumenTableModel.isValid(columns, rows)) LumenText(invalidLabel)
        else if (rows.isEmpty() || columns.isEmpty()) LumenText(emptyLabel)
        else {
            val available = rows.filter { it.enabled }
            val allSelected = available.isNotEmpty() && available.all { it.id in selectedIds }
            if (onSelectionChange != null) {
                LumenButton(
                    onClick = { if (enabled && !readOnly) onSelectionChange(LumenTableModel.togglingVisible(rows, selectedIds)) },
                    enabled = enabled && !readOnly && available.isNotEmpty(),
                    intent = LumenButtonIntent.Secondary
                ) { LumenText(if (allSelected) deselectAllLabel else selectAllLabel) }
            }
            LumenNativeTableContent(columns, LumenTableModel.sorted(rows, columns, sort, sortMode, LocalLocale.current.platformLocale), layout, missingLabel,
                sort, onSortChange, selectedIds, onSelectionChange, enabled && !readOnly, formatSort)
        }
    }
}

/** Draws a full-width rule along the top or bottom edge. */
private fun Modifier.lumenTableRule(color: Color, width: Dp, top: Boolean): Modifier = drawBehind {
    val stroke = width.toPx()
    val y = if (top) stroke / 2 else size.height - stroke / 2
    drawLine(color, Offset(0f, y), Offset(size.width, y), stroke)
}

/** The sort inputs every header cell shares. */
private class LumenTableHeaderState(
    val sort: LumenTableSort?,
    val onSortChange: ((LumenTableSort?) -> Unit)?,
    val editable: Boolean,
    val formatSort: (LumenTableSort?) -> String
)

/** One hairline frame around the whole table, as the web `.ui-table-wrap` draws it; no per-row cards. */
@Composable
private fun LumenNativeTableContent(
    columns: List<LumenTableColumn>, rows: List<LumenTableRow>, layout: LumenTableLayout, missingLabel: String,
    sort: LumenTableSort? = null, onSortChange: ((LumenTableSort?) -> Unit)? = null,
    selectedIds: Set<String> = emptySet(), onSelectionChange: ((Set<String>) -> Unit)? = null,
    editable: Boolean = true, formatSort: (LumenTableSort?) -> String = { it?.direction?.name ?: "" }
) {
    val colors = LocalLumenTheme.current.colors
    val borderWidth = lumenStructuralBorderWidth(LocalLumenNamedTheme.current, 1.dp)
    val frame = Modifier
        .fillMaxWidth()
        .lumenFramedSurface(colors, lumenScopedShape(LumenSurfaceRadius.Lg), LumenDepth.None, borderWidth)
        .padding(borderWidth)
    val header = LumenTableHeaderState(sort, onSortChange, editable, formatSort)
    if (layout == LumenTableLayout.Scroll) {
        LumenScrollTable(columns, rows, missingLabel, header, selectedIds, onSelectionChange, borderWidth, frame)
    } else {
        LumenRecordsTable(columns, rows, missingLabel, header, selectedIds, onSelectionChange, borderWidth, frame)
    }
}

/** A grid: a quiet header row over body rows divided by hairlines, scrolled inside the frame. */
@Composable
private fun LumenScrollTable(
    columns: List<LumenTableColumn>, rows: List<LumenTableRow>, missingLabel: String, header: LumenTableHeaderState,
    selectedIds: Set<String>, onSelectionChange: ((Set<String>) -> Unit)?, ruleWidth: Dp, modifier: Modifier
) {
    val colors = LocalLumenTheme.current.colors
    val divider = lumenTableRowDivider(colors)
    val firstKey = columns.first().key
    BoxWithConstraints(modifier) {
        val contentWidth = LumenTableColumnWidth * (columns.size + if (onSelectionChange != null) 1 else 0)
        val tableWidth = if (constraints.hasBoundedWidth) maxOf(maxWidth, contentWidth) else contentWidth
        Column(Modifier.horizontalScroll(rememberScrollState()).width(tableWidth)) {
            Row(Modifier.fillMaxWidth().lumenTableRule(colors.line, ruleWidth, top = false),
                verticalAlignment = Alignment.CenterVertically) {
                if (onSelectionChange != null) Spacer(Modifier.weight(1f))
                columns.forEach { column -> key(column.key) {
                    LumenTableHeaderCell(column, header, records = false, modifier = Modifier.weight(1f))
                } }
            }
            rows.forEachIndexed { index, row -> key(row.id) {
                Row(
                    Modifier
                        .fillMaxWidth()
                        .heightIn(min = LumenTableRowMinHeight)
                        .background(if (row.id in selectedIds) colors.brandSoft else Color.Transparent)
                        .then(if (index < rows.lastIndex) Modifier.lumenTableRule(divider, 1.dp, top = false) else Modifier)
                        .semantics { contentDescription = row.label },
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    if (onSelectionChange != null) {
                        Box(Modifier.weight(1f).padding(horizontal = LumenSpacing.Sm)) {
                            LumenTableRowCheckbox(row, selectedIds, onSelectionChange, header.editable)
                        }
                    }
                    columns.forEach { column -> key(column.key) {
                        LumenNativeTableCell(row, column, missingLabel, records = false, first = column.key == firstKey,
                            modifier = Modifier.weight(1f))
                    } }
                }
            } }
        }
    }
}

/** Stacked records inside the frame, divided by full line rules, with any sort controls above them. */
@Composable
private fun LumenRecordsTable(
    columns: List<LumenTableColumn>, rows: List<LumenTableRow>, missingLabel: String, header: LumenTableHeaderState,
    selectedIds: Set<String>, onSelectionChange: ((Set<String>) -> Unit)?, ruleWidth: Dp, modifier: Modifier
) {
    val colors = LocalLumenTheme.current.colors
    val firstKey = columns.first().key
    val sortable = columns.filter { it.sortable }
    BoxWithConstraints(modifier) {
        val available = if (constraints.hasBoundedWidth) maxWidth - LumenTableRecordPadding * 2 else Dp.Infinity
        val perLine = lumenTableRecordColumns(available, columns.size)
        Column(Modifier.fillMaxWidth()) {
            if (header.onSortChange != null && sortable.isNotEmpty()) {
                FlowRow(Modifier.fillMaxWidth().lumenTableRule(colors.line, ruleWidth, top = false)
                    .padding(horizontal = LumenSpacing.Sm)) {
                    sortable.forEach { column -> key(column.key) {
                        LumenTableHeaderCell(column, header, records = true)
                    } }
                }
            }
            rows.forEachIndexed { index, row -> key(row.id) {
                Column(
                    Modifier
                        .fillMaxWidth()
                        .background(if (row.id in selectedIds) colors.brandSoft else Color.Transparent)
                        .then(if (index > 0) Modifier.lumenTableRule(colors.line, ruleWidth, top = true) else Modifier)
                        .padding(LumenTableRecordPadding)
                        .semantics { contentDescription = row.label },
                    verticalArrangement = Arrangement.spacedBy(LumenTableRecordGap)
                ) {
                    if (onSelectionChange != null) LumenTableRowCheckbox(row, selectedIds, onSelectionChange, header.editable)
                    columns.chunked(perLine).forEach { line ->
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(LumenTableRecordGap)) {
                            line.forEach { column -> key(column.key) {
                                LumenNativeTableCell(row, column, missingLabel, records = true, first = column.key == firstKey,
                                    modifier = Modifier.weight(1f))
                            } }
                            repeat(perLine - line.size) { Spacer(Modifier.weight(1f)) }
                        }
                    }
                }
            } }
        }
    }
}

@Composable
private fun LumenTableRowCheckbox(
    row: LumenTableRow, selectedIds: Set<String>, onSelectionChange: (Set<String>) -> Unit, editable: Boolean
) {
    LumenCheckbox(row.label, checked = row.id in selectedIds, enabled = editable && row.enabled,
        onCheckedChange = { if (editable && row.enabled) onSelectionChange(LumenTableModel.toggling(row, selectedIds)) })
}

/**
 * A quiet column header. A sortable column is an inline button with a 14 dp chevron in a 48 dp
 * hit slot; its visible text stays the label and the sort state joins its accessible name.
 * End columns lead with the chevron so the label's end lines up with the figures.
 */
@Composable
private fun LumenTableHeaderCell(
    column: LumenTableColumn, header: LumenTableHeaderState, records: Boolean, modifier: Modifier = Modifier
) {
    val colors = LocalLumenTheme.current.colors
    val end = !records && column.align == LumenTableColumnAlign.End
    val style = lumenTextStyle(13.sp, LumenTypography.MediumWeight, lineHeight = 20.sp)
        .copy(textAlign = if (end) TextAlign.End else TextAlign.Start)
    val onSortChange = header.onSortChange
    if (!column.sortable || onSortChange == null) {
        Text(
            column.label,
            modifier.padding(horizontal = LumenTableCellHorizontalPadding, vertical = LumenTableCellVerticalPadding),
            color = colors.inkMuted,
            style = style
        )
        return
    }
    val editable = header.editable
    val indicator = lumenTableSortIndicator(header.sort, column.key)
    val palette = lumenTableHeaderPalette(colors, indicator.sorted, editable)
    val description = if (indicator.sorted) "${column.label}, ${header.formatSort(header.sort)}" else null
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val focused by interaction.collectIsFocusedAsState()
    val shape = if (records) lumenScopedShape(LumenSurfaceRadius.Sm) else RectangleShape
    Row(
        modifier
            .heightIn(min = LumenMinTouchTarget)
            .background(
                if (pressed && editable) colors.surfaceMuted.copy(alpha = LumenTableSortPressedOpacity) else Color.Transparent,
                shape
            )
            .lumenFocusRing(focused, colors.brand, shape)
            .clickable(interactionSource = interaction, indication = null, enabled = editable, role = Role.Button) {
                if (editable) onSortChange(LumenTableModel.nextSort(header.sort, column.key))
            }
            .semantics { if (description != null) contentDescription = description }
            .padding(horizontal = if (records) LumenSpacing.Sm else LumenTableCellHorizontalPadding),
        horizontalArrangement = Arrangement.spacedBy(6.dp, if (end) Alignment.End else Alignment.Start),
        verticalAlignment = Alignment.CenterVertically
    ) {
        if (end) LumenGlyph(indicator.glyph, LumenTableSortGlyphSize, palette.glyph)
        Text(column.label, Modifier.weight(1f, fill = false), color = palette.text, style = style)
        if (!end) LumenGlyph(indicator.glyph, LumenTableSortGlyphSize, palette.glyph)
    }
}

/**
 * A body cell. Grid cells pad 10 × 16 dp; record cells stack a small visible label over the value.
 * Either way the cell reads as one accessible "label, value" node.
 */
@Composable
private fun LumenNativeTableCell(
    row: LumenTableRow, column: LumenTableColumn, missingLabel: String, records: Boolean, first: Boolean,
    modifier: Modifier = Modifier
) {
    val colors = LocalLumenTheme.current.colors
    val text = row.cells[column.key]?.text ?: missingLabel
    val valueStyle = lumenTextStyle(
        14.sp,
        if (first) LumenTypography.MediumWeight else LumenTypography.RegularWeight,
        lineHeight = 20.sp
    ).copy(
        textAlign = lumenTableCellTextAlign(column.align, records),
        fontFeatureSettings = if (lumenTableUsesTabularFigures(column.align)) "tnum" else null
    )
    val valueColor = if (first) colors.ink else colors.inkSoft
    if (records) {
        Column(modifier.clearAndSetSemantics { contentDescription = "${column.label}, $text" },
            verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)) {
            Text(column.label, color = colors.inkSoft,
                style = lumenTextStyle(12.sp, LumenTypography.SemiboldWeight, lineHeight = 16.sp))
            Text(text, color = valueColor, style = valueStyle)
        }
    } else {
        Box(modifier
            .padding(horizontal = LumenTableCellHorizontalPadding, vertical = LumenTableCellVerticalPadding)
            .clearAndSetSemantics { contentDescription = "${column.label}, $text" }) {
            Text(text, Modifier.fillMaxWidth(), color = valueColor, style = valueStyle)
        }
    }
}
