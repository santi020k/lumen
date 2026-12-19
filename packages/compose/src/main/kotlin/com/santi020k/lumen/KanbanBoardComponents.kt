package com.santi020k.lumen

import androidx.compose.foundation.gestures.detectDragGesturesAfterLongPress
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.key
import androidx.compose.runtime.remember
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.boundsInRoot
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

/**
 * A controlled kanban board. Columns are quiet surface-muted lanes with 14 sp semibold headings;
 * cards are framed surfaces. Each card keeps a quiet icon button for every reachable move, named
 * by [formatMove], beside the long-press drag gesture.
 */
@Composable
fun LumenKanbanBoard(
    label: String,
    columns: List<LumenKanbanColumnData>,
    onColumnsChange: (List<LumenKanbanColumnData>) -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    readOnly: Boolean = false,
    loading: Boolean = false,
    error: String? = null,
    loadingLabel: String = "Loading",
    emptyLabel: String = "No cards",
    invalidLabel: String = "Invalid board data",
    formatMove: (String, String, Int) -> String = { card, column, position -> "Move $card to $column, position $position" },
    onMove: ((LumenKanbanMoveDetail) -> Unit)? = null,
    formatCount: (Int, Int?) -> String = { count, capacity -> if (capacity == null) "$count" else "$count/$capacity" },
    cardContent: @Composable (LumenKanbanCard) -> Unit = { LumenKanbanCardLabel(it) }
) {
    val reportMove by rememberUpdatedState(onMove)
    val reportColumns by rememberUpdatedState(onColumnsChange)
    val model = LumenKanbanModel(columns)
    val columnBounds = remember { mutableStateMapOf<String, Rect>() }
    val cardBounds = remember { mutableStateMapOf<String, Rect>() }
    val interactive = enabled && !readOnly && !loading && error == null
    val frame = lumenKanbanColumnFrame()
    Column(modifier.semantics { contentDescription = label }, verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
        LumenText(label, variant = LumenTextVariant.Label, modifier = Modifier.semantics { heading() })
        val status = when { loading -> loadingLabel; error != null -> error; !model.valid -> invalidLabel; columns.isEmpty() -> emptyLabel; else -> null }
        if (status != null) LumenText(status, modifier = Modifier.semantics { liveRegion = LiveRegionMode.Polite })
        else BoxWithConstraints(Modifier.fillMaxWidth()) {
          // On a phone the next column keeps a readable peek (its heading and count) beside the first.
          val columnWidth = lumenKanbanBoardColumnWidth(if (constraints.hasBoundedWidth) maxWidth else Dp.Infinity)
          Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
            columns.forEachIndexed { columnIndex, column -> key(column.id) {
                Column(Modifier.width(columnWidth).heightIn(min = 88.dp).onGloballyPositioned { columnBounds[column.id] = it.boundsInRoot() }
                    .lumenKanbanColumn(frame), verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
                    LumenKanbanColumnHeader(column.label, formatCount(column.cards.size, column.capacity))
                    if (column.cards.isEmpty()) LumenKanbanNote(emptyLabel)
                    column.cards.forEachIndexed { index, card -> key(card.id) {
                        val movable = interactive && !card.disabled && !column.disabled
                        val dragModifier = Modifier.onGloballyPositioned { cardBounds[card.id] = it.boundsInRoot() }
                            .pointerInput(columns, movable) {
                                if (!movable) return@pointerInput
                                var position = Offset.Zero
                                detectDragGesturesAfterLongPress(
                                    onDragStart = { offset -> position = (cardBounds[card.id]?.topLeft ?: Offset.Zero) + offset },
                                    onDrag = { change, amount -> if (movable) { change.consume(); position += amount } },
                                    onDragEnd = {
                                        if (movable) {
                                            val target = columns.find { columnBounds[it.id]?.contains(position) == true }
                                            if (target != null) {
                                                val remaining = target.cards.filter { it.id != card.id }
                                                val before = remaining.indexOfFirst { candidate ->
                                                    cardBounds[candidate.id]?.let { position.y < it.center.y } == true
                                                }
                                                val next = model.movingWithDetail(card.id, target.id, if (before < 0) remaining.size else before, LumenKanbanMoveInput.Pointer)
                                                if (next != null) { reportColumns(next.columns); reportMove?.invoke(next.detail) }
                                            }
                                        }
                                    }
                                )
                            }
                        LumenKanbanCardSurface(dragModifier, draggable = movable, footer = {
                            FlowRow(Modifier.fillMaxWidth().padding(top = LumenSpacing.Xs), horizontalArrangement = Arrangement.End) {
                                columns.forEachIndexed { targetIndex, target ->
                                    val positions = if (target.id == column.id) listOf(index - 1, index + 1).filter { it in column.cards.indices } else listOf(target.cards.size)
                                    positions.forEach { position ->
                                        val next = model.movingWithDetail(card.id, target.id, position, LumenKanbanMoveInput.Keyboard)
                                        LumenGhostIconButton(
                                            name = lumenKanbanMoveIcon(columnIndex, targetIndex, index, position),
                                            contentDescription = formatMove(card.label, target.label, position + 1),
                                            onClick = { if (interactive && next != null) { reportColumns(next.columns); reportMove?.invoke(next.detail) } },
                                            enabled = interactive && next != null,
                                            visualSize = LumenKanbanMoveVisualSize,
                                            iconSize = LumenKanbanMoveIconSize,
                                            autoMirror = targetIndex != columnIndex
                                        )
                                    }
                                }
                            }
                        }) { cardContent(card) }
                    } }
                }
            } }
          }
        }
    }
}

/** The narrowest a board column gets, and the widest, as the web's 18 rem column. */
internal val LumenKanbanBoardColumnMinWidth: Dp = 208.dp
internal val LumenKanbanBoardColumnMaxWidth: Dp = 272.dp

/** What a phone keeps of the next column beside the first: enough for its heading and count. */
internal val LumenKanbanBoardColumnPeek: Dp = 112.dp

/** A board column's width: up to 272 dp, leaving the next column a readable peek on narrow screens. */
internal fun lumenKanbanBoardColumnWidth(available: Dp): Dp =
    if (!available.value.isFinite()) LumenKanbanBoardColumnMaxWidth
    else (available - LumenKanbanBoardColumnPeek).coerceIn(LumenKanbanBoardColumnMinWidth, LumenKanbanBoardColumnMaxWidth)
