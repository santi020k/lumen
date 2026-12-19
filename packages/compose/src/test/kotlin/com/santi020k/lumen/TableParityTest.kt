package com.santi020k.lumen

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import org.junit.Assert.*
import org.junit.Test

class TableParityTest {
    @Test fun identityValidationAndEmptyInputsRemainUnchanged() {
        val columns = listOf(LumenTableColumn("description", "Description"))
        val row = LumenTableRow("one", "One", emptyMap())
        assertTrue(LumenTableModel.isValid(emptyList(), emptyList()))
        assertTrue(LumenTableModel.isValid(columns, emptyList()))
        assertFalse(LumenTableModel.isValid(columns, listOf(row, row)))
        assertFalse(LumenTableModel.isValid(columns + columns, listOf(row)))
        assertFalse(LumenTableModel.isValid(columns, listOf(row.copy(id = ""))))
        assertEquals("one", row.id)
        assertTrue(row.cells.isEmpty())
    }
    @Test fun literalKeysAndMultilineUnicodeDoNotAliasMissingCells() {
        val text = "Synthetic record with long content 😀.\nSecond line preserved."
        val row = LumenTableRow("Unicode 😀", "Synthetic", mapOf("__proto__" to LumenTableCell(text)))
        val columns = listOf(LumenTableColumn("__proto__", "Literal key"), LumenTableColumn("constructor", "Missing"))
        assertTrue(LumenTableModel.isValid(columns, listOf(row)))
        assertEquals(text, row.cells["__proto__"]?.text)
        assertNull(row.cells["constructor"])
        assertEquals(1, row.cells.size)
    }
    @Test fun columnAlignmentIsAdditiveAndDefaultsToStart() {
        val column = LumenTableColumn("amount", "Amount", sortable = true)
        assertEquals(LumenTableColumnAlign.Start, column.align)
        assertEquals(LumenTableColumnAlign.Start, LumenTableColumn("a", "b").align)
        assertEquals(LumenTableColumnAlign.Start, column.copy(label = "Total").align)
        val end = column.copy(align = LumenTableColumnAlign.End)
        assertEquals(LumenTableColumnAlign.End, end.align)
        assertEquals(LumenTableColumnAlign.End, end.copy(label = "Total").align)
        assertNotEquals(column, end)
        assertEquals(LumenTableColumn("amount", "Amount", true, LumenTableColumnAlign.Start), column)
    }
    @Test fun endColumnsAlignToTheEndOnlyInTheGridAndUseTabularFigures() {
        assertEquals(TextAlign.End, lumenTableCellTextAlign(LumenTableColumnAlign.End, records = false))
        assertEquals(TextAlign.Start, lumenTableCellTextAlign(LumenTableColumnAlign.End, records = true))
        assertEquals(TextAlign.Start, lumenTableCellTextAlign(LumenTableColumnAlign.Start, records = false))
        assertEquals(TextAlign.Start, lumenTableCellTextAlign(LumenTableColumnAlign.Start, records = true))
        assertTrue(lumenTableUsesTabularFigures(LumenTableColumnAlign.End))
        assertFalse(lumenTableUsesTabularFigures(LumenTableColumnAlign.Start))
    }
    @Test fun sortIndicatorFollowsTheSortedColumnAndDirection() {
        val unsorted = LumenTableSortIndicator(LumenChromeIcons.ChevronsUpDown, sorted = false)
        assertEquals(unsorted, lumenTableSortIndicator(null, "amount"))
        assertEquals(unsorted, lumenTableSortIndicator(LumenTableSort("name", LumenTableSortDirection.Ascending), "amount"))
        assertEquals(LumenTableSortIndicator(LumenChromeIcons.ChevronUp, sorted = true),
            lumenTableSortIndicator(LumenTableSort("amount", LumenTableSortDirection.Ascending), "amount"))
        assertEquals(LumenTableSortIndicator(LumenChromeIcons.ChevronDown, sorted = true),
            lumenTableSortIndicator(LumenTableSort("amount", LumenTableSortDirection.Descending), "amount"))
    }
    @Test fun headerColorsAreInkAndBrandOnlyWhenSortedAndEditable() {
        val colors = LumenColors.Light
        assertEquals(LumenTableHeaderPalette(colors.ink, colors.brandSolid), lumenTableHeaderPalette(colors, sorted = true, enabled = true))
        assertEquals(LumenTableHeaderPalette(colors.inkMuted, colors.inkMuted), lumenTableHeaderPalette(colors, sorted = false, enabled = true))
        assertEquals(LumenTableHeaderPalette(colors.inkMuted, colors.inkMuted), lumenTableHeaderPalette(colors, sorted = true, enabled = false))
    }
    @Test fun rowHairlineMixesTheLineIntoTheSurface() {
        // color-mix(in srgb, line 72%, surface): 0xCD → round(205 × 0.72 + 255 × 0.28) = 0xDB, 0xD5 → 0xE1.
        assertEquals(Color(0xFFDBDBE1), lumenTableRowDivider(LumenColors.Light))
        assertEquals(lumenColorMix(LumenColors.Dark.line, LumenColors.Dark.surface, 0.72f), lumenTableRowDivider(LumenColors.Dark))
        assertEquals(1f, lumenTableRowDivider(LumenColors.Dark).alpha)
    }
    @Test fun recordCellsFillAutoFitTracksWithoutExceedingTheCellCount() {
        assertEquals(2, lumenTableRecordColumns(326.dp, 3))
        assertEquals(3, lumenTableRecordColumns(1000.dp, 3))
        assertEquals(1, lumenTableRecordColumns(100.dp, 3))
        assertEquals(1, lumenTableRecordColumns(144.dp, 3))
        assertEquals(2, lumenTableRecordColumns(304.dp, 3))
        assertEquals(1, lumenTableRecordColumns(Dp.Infinity, 3))
        assertEquals(1, lumenTableRecordColumns(Dp.Unspecified, 3))
        assertEquals(1, lumenTableRecordColumns(0.dp, 3))
        assertEquals(1, lumenTableRecordColumns(326.dp, 0))
    }
}
