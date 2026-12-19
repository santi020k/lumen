package com.santi020k.lumen

/**
 * One kanban card. [meta] is a muted detail line; [tag] is a short localized category, such as a
 * team, shown as a soft badge under the title by the default card content.
 */
data class LumenKanbanCard(
    val id: String,
    val label: String,
    val disabled: Boolean = false,
    val meta: String? = null,
    val tag: String? = null
)
data class LumenKanbanColumnData(val id: String, val label: String, val cards: List<LumenKanbanCard>, val capacity: Int? = null, val disabled: Boolean = false)

/** How a person asked for a kanban move: a move button or a long-press drag. */
enum class LumenKanbanMoveInput { Keyboard, Pointer }

/**
 * A validated move request, in the shape every Lumen platform reports. [beforeId] is the card the
 * moved card now sits in front of in [toColumn], or null when it ends the column.
 */
data class LumenKanbanMoveDetail(
    val itemId: String,
    val fromColumn: String,
    val toColumn: String,
    val input: LumenKanbanMoveInput,
    val beforeId: String? = null
)
internal data class LumenKanbanMoveResult(val columns: List<LumenKanbanColumnData>, val detail: LumenKanbanMoveDetail)

/** Destination index is measured after removing the moving card. */
class LumenKanbanModel(val columns: List<LumenKanbanColumnData>) {
    val valid: Boolean = run {
        val columnIds = mutableSetOf<String>()
        val cardIds = mutableSetOf<String>()
        columns.all { column ->
            column.id.isNotBlank() && columnIds.add(column.id) &&
                (column.capacity == null || column.capacity >= column.cards.size) &&
                column.cards.all { it.id.isNotBlank() && cardIds.add(it.id) }
        }
    }
    fun moving(cardId: String, toColumnId: String, toIndex: Int): List<LumenKanbanColumnData>? = movingWithDetail(cardId, toColumnId, toIndex)?.columns
    internal fun movingWithDetail(
        cardId: String,
        toColumnId: String,
        toIndex: Int,
        input: LumenKanbanMoveInput = LumenKanbanMoveInput.Keyboard
    ): LumenKanbanMoveResult? {
        if (!valid) return null
        val source = columns.find { column -> column.cards.any { it.id == cardId } } ?: return null
        val target = columns.find { it.id == toColumnId } ?: return null
        val card = source.cards.find { it.id == cardId } ?: return null
        if (source.disabled || target.disabled || card.disabled) return null
        val destination = target.cards.filter { it.id != cardId }.toMutableList()
        if (toIndex !in 0..destination.size || (target.capacity != null && destination.size >= target.capacity)) return null
        if (source.id == target.id && source.cards.indexOf(card) == toIndex) return null
        destination.add(toIndex, card)
        val next = columns.map { column -> when (column.id) {
            target.id -> column.copy(cards = destination)
            source.id -> column.copy(cards = column.cards.filter { it.id != cardId })
            else -> column
        } }
        val detail = LumenKanbanMoveDetail(card.id, source.id, target.id, input, destination.getOrNull(toIndex + 1)?.id)
        return LumenKanbanMoveResult(next, detail)
    }
}
