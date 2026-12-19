package com.santi020k.lumen

import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import org.junit.Assert.*
import org.junit.Test

class KanbanTest {
    @Test fun movesAndReordersWithoutMutation() {
        val columns = listOf(LumenKanbanColumnData("todo", "Todo", listOf(LumenKanbanCard("a", "A"), LumenKanbanCard("b", "B")), 2), LumenKanbanColumnData("done", "Done", emptyList(), 1))
        val model = LumenKanbanModel(columns)
        assertTrue(model.valid)
        assertEquals(listOf("b", "a"), model.moving("a", "todo", 1)?.first()?.cards?.map { it.id })
        assertEquals(listOf("b"), model.moving("b", "done", 0)?.last()?.cards?.map { it.id })
        assertEquals(listOf("a", "b"), columns.first().cards.map { it.id })
        assertNull(model.moving("a", "done", -1))
        assertNull(model.moving("a", "todo", 0))
        assertNull(model.moving("missing", "done", 0))
    }
    @Test fun rejectsInvalidCapacityIdentitiesAndDisabled() {
        assertFalse(LumenKanbanModel(listOf(LumenKanbanColumnData("", "", emptyList()))).valid)
        assertFalse(LumenKanbanModel(listOf(LumenKanbanColumnData("c", "", listOf(LumenKanbanCard("a", ""), LumenKanbanCard("a", ""))))).valid)
        assertFalse(LumenKanbanModel(listOf(LumenKanbanColumnData("c", "", emptyList(), -1))).valid)
        val model = LumenKanbanModel(listOf(LumenKanbanColumnData("a", "", listOf(LumenKanbanCard("card", "")), disabled = true), LumenKanbanColumnData("b", "", emptyList())))
        assertNull(model.moving("card", "b", 0))
    }
    @Test fun respectsCardAndCapacityGuards() {
        val columns = listOf(LumenKanbanColumnData("a", "", listOf(LumenKanbanCard("one", ""), LumenKanbanCard("two", "", disabled = true)), capacity = 2), LumenKanbanColumnData("b", "", emptyList(), capacity = 0))
        val model = LumenKanbanModel(columns)
        assertTrue(model.valid)
        assertNull(model.moving("one", "b", 0))
        assertNull(model.moving("two", "a", 0))
        assertEquals(listOf("two", "one"), model.moving("one", "a", 1)?.first()?.cards?.map { it.id })
        assertNull(model.moving("one", "unknown", 0))
    }
    @Test fun moveDetailsDescribeValidatedFinalPositions() {
        val columns = listOf(LumenKanbanColumnData("todo", "Todo", listOf(LumenKanbanCard("a", "A"), LumenKanbanCard("b", "B"))), LumenKanbanColumnData("done", "Done", emptyList(), capacity = 1))
        val model = LumenKanbanModel(columns)
        val moved = model.movingWithDetail("b", "done", 0)
        assertEquals(LumenKanbanMoveDetail("b", "todo", "done", LumenKanbanMoveInput.Keyboard), moved?.detail)
        assertEquals(listOf("b"), moved?.columns?.last()?.cards?.map { it.id })
        // The moved card ends the column, so it sits in front of nothing.
        assertEquals(LumenKanbanMoveDetail("a", "todo", "todo", LumenKanbanMoveInput.Pointer),
            model.movingWithDetail("a", "todo", 1, LumenKanbanMoveInput.Pointer)?.detail)
        assertEquals("a", model.movingWithDetail("b", "todo", 0)?.detail?.beforeId)
        assertNull(model.movingWithDetail("a", "todo", 0))
        assertNull(model.movingWithDetail("a", "done", 2))
        assertEquals(listOf("a", "b"), columns[0].cards.map { it.id })
    }

    @Test fun cardTagsAreOptionalAndSurviveMoves() {
        assertNull(LumenKanbanCard("a", "A").tag)
        assertNull(lumenKanbanCardTag(LumenKanbanCard("a", "A")))
        assertNull(lumenKanbanCardTag(LumenKanbanCard("a", "A", tag = "  ")))
        assertEquals("Docs", lumenKanbanCardTag(LumenKanbanCard("a", "A", tag = "Docs")))
        val columns = listOf(
            LumenKanbanColumnData("todo", "Todo", listOf(LumenKanbanCard("a", "A", tag = "Docs"), LumenKanbanCard("b", "B"))),
            LumenKanbanColumnData("done", "Done", emptyList())
        )
        val moved = LumenKanbanModel(columns).moving("a", "done", 0)
        assertEquals("Docs", moved?.last()?.cards?.single()?.tag)
        assertNull(moved?.first()?.cards?.single()?.tag)
    }
    @Test fun boardColumnsLeaveTheNextColumnAReadablePeekOnPhones() {
        assertEquals(248.dp, lumenKanbanBoardColumnWidth(360.dp))
        assertEquals(LumenKanbanBoardColumnMaxWidth, lumenKanbanBoardColumnWidth(1024.dp))
        assertEquals(LumenKanbanBoardColumnMinWidth, lumenKanbanBoardColumnWidth(240.dp))
        assertEquals(LumenKanbanBoardColumnMaxWidth, lumenKanbanBoardColumnWidth(Dp.Infinity))
    }
}
