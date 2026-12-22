package com.santi020k.lumen

import androidx.compose.foundation.gestures.detectDragGesturesAfterLongPress
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.key
import androidx.compose.runtime.remember
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.boundsInRoot
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp

/**
 * A controlled kanban column: a quiet surface-muted lane with a 14 sp semibold heading and a
 * [formatCount] pill, framed cards, and per-card quiet controls. Reorder controls are icon
 * buttons named by [formatMove]; [onCardPress] and [onAdd] keep their labeled quiet buttons.
 */
@Composable
fun LumenKanbanColumn(
    column: LumenKanbanColumnData,
    onColumnChange: (LumenKanbanColumnData) -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    readOnly: Boolean = false,
    loading: Boolean = false,
    error: String? = null,
    onAdd: (() -> Unit)? = null,
    onCardPress: ((String) -> Unit)? = null,
    addLabel: String = "Add card",
    loadingLabel: String = "Loading",
    emptyLabel: String = "No cards",
    invalidLabel: String = "Invalid column data",
    formatCount: (Int, Int?) -> String = { count, capacity -> if (capacity == null) "$count cards" else "$count of $capacity cards" },
    formatMove: (String, Int) -> String = { card, position -> "Move $card to position $position" },
    formatOpen: (String) -> String = { "Open $it" },
    onMove: ((LumenKanbanMoveDetail) -> Unit)? = null,
    cardContent: @Composable (LumenKanbanCard) -> Unit = { LumenKanbanCardLabel(it) }
) {
    val reportMove by rememberUpdatedState(onMove)
    val reportColumn by rememberUpdatedState(onColumnChange)
    val model = LumenKanbanModel(listOf(column))
    val bounds = remember { mutableStateMapOf<String, Rect>() }
    val interactive = enabled && !readOnly && !column.disabled && !loading && error == null
    val frame = lumenKanbanColumnFrame()
    fun move(id: String, index: Int, input: LumenKanbanMoveInput) {
        if (!interactive) return
        val result = model.movingWithDetail(id, column.id, index, input) ?: return
        val next = result.columns.firstOrNull() ?: return
        reportColumn(next)
        reportMove?.invoke(result.detail)
    }
    val status = when { loading -> loadingLabel; error != null -> error; !model.valid -> invalidLabel; else -> null }
    Column(modifier.heightIn(min = 88.dp).onGloballyPositioned { bounds["column:${column.id}"] = it.boundsInRoot() }
        .semantics { contentDescription = column.label }.lumenKanbanColumn(frame), verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
        LumenKanbanColumnHeader(column.label, if (status == null) formatCount(column.cards.size, column.capacity) else null)
        if (status != null) LumenKanbanNote(status, modifier = Modifier.semantics { liveRegion = LiveRegionMode.Polite })
        else {
            if (column.cards.isEmpty()) LumenKanbanNote(emptyLabel)
            column.cards.forEachIndexed { index, card -> key(card.id) {
                val movable = interactive && !card.disabled
                val drag = Modifier.onGloballyPositioned { bounds["card:${card.id}"] = it.boundsInRoot() }
                    .pointerInput(column, movable) {
                        if (!movable) return@pointerInput
                        var position = Offset.Zero
                        detectDragGesturesAfterLongPress(
                            onDragStart = { position = (bounds["card:${card.id}"]?.topLeft ?: Offset.Zero) + it },
                            onDrag = { change, amount -> change.consume(); position += amount },
                            onDragEnd = {
                                if (bounds["column:${column.id}"]?.contains(position) == true) {
                                    val remaining = column.cards.filter { it.id != card.id }
                                    val before = remaining.indexOfFirst { candidate -> bounds["card:${candidate.id}"]?.let { position.y < it.center.y } == true }
                                    move(card.id, if (before < 0) remaining.size else before, LumenKanbanMoveInput.Pointer)
                                }
                            }
                        )
                    }
                val positions = listOf(index - 1, index + 1).filter { it in column.cards.indices }
                val footer: (@Composable () -> Unit)? = if (onCardPress != null || positions.isNotEmpty()) {
                    {
                        Row(Modifier.fillMaxWidth().padding(top = LumenSpacing.Xs), verticalAlignment = Alignment.CenterVertically) {
                            if (onCardPress != null) LumenButton(enabled = enabled && !column.disabled && !card.disabled,
                                onClick = { if (enabled && !column.disabled && !card.disabled) onCardPress(card.id) },
                                intent = LumenButtonIntent.Quiet, size = LumenControlSize.Sm) { LumenText(formatOpen(card.label)) }
                            Spacer(Modifier.weight(1f))
                            positions.forEach { position ->
                                LumenGhostIconButton(
                                    name = lumenKanbanMoveIcon(0, 0, index, position),
                                    contentDescription = formatMove(card.label, position + 1),
                                    onClick = { if (movable) move(card.id, position, LumenKanbanMoveInput.Keyboard) },
                                    enabled = movable && model.moving(card.id, column.id, position) != null,
                                    visualSize = LumenKanbanMoveVisualSize,
                                    iconSize = LumenKanbanMoveIconSize
                                )
                            }
                        }
                    }
                } else null
                LumenKanbanCardSurface(drag, draggable = movable, footer = footer) { cardContent(card) }
            } }
            if (onAdd != null) {
                val canAdd = interactive && (column.capacity == null || column.cards.size < column.capacity)
                LumenButton(enabled = canAdd, onClick = { if (canAdd) onAdd() }, intent = LumenButtonIntent.Quiet,
                    size = LumenControlSize.Sm) {
                    LumenIcon(LumenChromeIcons.Plus, size = LumenIconSize.Sm)
                    Spacer(Modifier.width(6.dp))
                    LumenText(addLabel)
                }
            }
        }
    }
}
