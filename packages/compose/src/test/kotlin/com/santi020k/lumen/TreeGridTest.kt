package com.santi020k.lumen

import androidx.compose.ui.unit.dp
import org.junit.Assert.*
import org.junit.Test

class TreeGridTest {
    private val columns = listOf(LumenTreeGridColumn("status", "Status"))
    private val records = listOf(
        LumenTreeGridRecord(LumenTreeNode("root", "Packages"), mapOf("status" to LumenTableCell("Group"))),
        LumenTreeGridRecord(LumenTreeNode("child", "Astro", "root"), mapOf("status" to LumenTableCell("Ready"))),
        LumenTreeGridRecord(LumenTreeNode("locked", "Locked", disabled = true), emptyMap()),
        LumenTreeGridRecord(LumenTreeNode("locked-child", "Locked child", "locked"), emptyMap()),
        LumenTreeGridRecord(LumenTreeNode("locked-leaf", "Locked leaf", "locked-child"), emptyMap())
    )
    @Test fun recordsPreserveCellsLevelsAndHostExpansion() {
        val model = LumenTreeGridModel(columns, records)
        val expanded = setOf("root", "child", "unknown", "locked", "locked-child")
        assertTrue(model.valid)
        assertEquals(listOf("root", "locked"), model.visibleRows(emptySet()).map { it.tree.node.id })
        assertEquals("Ready", model.visibleRows(expanded)[1].record.cells["status"]?.text)
        assertEquals(1, model.visibleRows(expanded)[1].tree.depth)
        assertEquals(expanded - "root", model.togglingExpansion("root", expanded))
        assertEquals(expanded, model.togglingExpansion("locked-child", expanded))
        assertTrue(model.visibleRows(expanded).first { it.tree.node.id == "locked-child" }.tree.disabled)
    }
    @Test fun invalidGraphAndIdentityHideAllRows() {
        for (badColumns in listOf(emptyList(), columns + columns, listOf(LumenTreeGridColumn(" ", "Status")))) {
            assertFalse(LumenTreeGridModel(badColumns, records).valid)
        }
        for (badRecords in listOf(listOf(records[0], records[0]),
            listOf(LumenTreeGridRecord(LumenTreeNode(" ", "Blank"), emptyMap())),
            listOf(LumenTreeGridRecord(LumenTreeNode("cycle", "Cycle", "cycle"), emptyMap())))) {
            val model = LumenTreeGridModel(columns, badRecords)
            assertFalse(model.valid)
            assertTrue(model.visibleRows(setOf("cycle")).isEmpty())
            assertEquals(setOf("unknown"), model.togglingExpansion("cycle", setOf("unknown")))
        }
    }
    @Test fun deepSemanticLevelsRemainUncapped() {
        val deep = (0 until 1000).map { LumenTreeGridRecord(LumenTreeNode("$it", "Record $it", if (it == 0) null else "${it - 1}"), emptyMap()) }
        val model = LumenTreeGridModel(columns, deep)
        assertEquals(999, model.visibleRows(deep.map { it.node.id }.toSet()).last().tree.depth)
    }
    @Test fun levelsIndentInStepsAndCapOnDeepTrees() {
        assertEquals(0.dp, lumenTreeGridIndent(0))
        assertEquals(LumenTreeGridLevelIndent * 2, lumenTreeGridIndent(2))
        assertEquals(LumenTreeGridLevelIndent * LumenTreeGridMaxIndentLevel, lumenTreeGridIndent(999))
        assertEquals(0.dp, lumenTreeGridIndent(-1))
        assertEquals(90f, lumenTreeChevronRotation(expanded = true, rtl = false), 0f)
        assertEquals(0f, lumenTreeChevronRotation(expanded = false, rtl = false), 0f)
        assertEquals(180f, lumenTreeChevronRotation(expanded = false, rtl = true), 0f)
    }
    @Test fun deepVisibleRowsKeepRootLabelSpaceAndSharedColumnWidths() {
        val labelInsets = LumenSpacing.Xs + LumenSpacing.Sm + LumenMinTouchTarget
        val rootLabelWidth = LumenTreeGridNameColumnMinWidth - labelInsets
        for (depth in listOf(1, 6, 999)) {
            val layout = lumenTreeGridLayout(400.dp, 2, depth)
            assertEquals(rootLabelWidth, layout.nameWidth - lumenTreeGridIndent(depth) - labelInsets)
            assertEquals(LumenTreeGridCellColumnMinWidth, layout.cellWidth)
            assertEquals(layout.nameWidth + layout.cellWidth * 2, layout.tableWidth)
        }
        assertEquals(LumenTreeGridLayout(264.dp, 120.dp, 504.dp), lumenTreeGridLayout(503.dp, 2, 6))
        assertEquals(LumenTreeGridLayout(264.dp, 128.dp, 520.dp), lumenTreeGridLayout(520.dp, 2, 6))
        val wide = lumenTreeGridLayout(800.dp, 2, 6)
        assertTrue(wide.nameWidth >= 264.dp)
        assertTrue(wide.cellWidth >= LumenTreeGridCellColumnMinWidth)
        assertEquals(800f, (wide.nameWidth + wide.cellWidth * 2).value, 0.001f)
        assertEquals(lumenTreeGridLayout(null, 2, 6), lumenTreeGridLayout(0.dp, 2, 999))
    }
    @Test fun collapsedDeepDescendantsDoNotWidenVisibleTracks() {
        val deep = (0..7).map { LumenTreeGridRecord(LumenTreeNode("$it", "Record $it", if (it == 0) null else "${it - 1}"), emptyMap()) }
        val model = LumenTreeGridModel(columns, deep)
        val expandedRows = model.visibleRows(deep.map { it.node.id }.toSet())
        val collapsedRows = model.visibleRows(emptySet())
        assertEquals(264.dp, lumenTreeGridLayout(null, 1, expandedRows.maxOf { it.tree.depth }).nameWidth)
        assertEquals(168.dp, lumenTreeGridLayout(null, 1, collapsedRows.maxOf { it.tree.depth }).nameWidth)
    }
}
