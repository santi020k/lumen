package com.santi020k.lumen.playground.compose

import androidx.compose.foundation.layout.Column
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import com.santi020k.lumen.LumenCheckbox
import com.santi020k.lumen.LumenKanbanBoard
import com.santi020k.lumen.LumenKanbanCard
import com.santi020k.lumen.LumenKanbanColumnData
import com.santi020k.lumen.LumenText

@Composable
fun KanbanBoardParityExample() {
    var columns by remember { mutableStateOf(listOf(
        LumenKanbanColumnData("todo", "To do", listOf(LumenKanbanCard("design", "Design mobile board", meta = "Due tomorrow", tag = "Design"), LumenKanbanCard("test", "Test keyboard moves", meta = "2 checks", tag = "Accessibility"))),
        LumenKanbanColumnData("done", "Done", emptyList(), capacity = 1)
    )) }
    var disabled by remember { mutableStateOf(false) }
    var empty by remember { mutableStateOf(false) }
    var readOnly by remember { mutableStateOf(false) }
    var loading by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf(false) }
    var lastMove by remember { mutableStateOf("No move requested") }
    Column {
        LumenCheckbox("Disable board", disabled, { disabled = it })
        LumenCheckbox("Empty board", empty, { empty = it })
        LumenCheckbox("Read-only board", readOnly, { readOnly = it })
        LumenCheckbox("Loading", loading, { loading = it })
        LumenCheckbox("Error", error, { error = it })
        LumenKanbanBoard("Project board", if (empty) emptyList() else columns, { columns = it }, enabled = !disabled, readOnly = readOnly,
            loading = loading, error = if (error) "Board unavailable" else null,
            onMove = { move -> lastMove = "${move.itemId}: ${move.fromColumn} → ${move.toColumn}, before ${move.beforeId ?: "the end"} (${move.input})" })
        LumenText(lastMove)
    }
}
