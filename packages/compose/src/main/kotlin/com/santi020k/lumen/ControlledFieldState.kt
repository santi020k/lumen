package com.santi020k.lumen

import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.text.TextRange
import kotlinx.coroutines.flow.first

/**
 * Bridge a controlled value to Compose's state-based editor. Never persist an extra copy of the
 * value in saved instance state. Native selection and composition survive accepted edits. When
 * the host transforms or rejects a proposal, reconcile it after the host has recomposed.
 */
@Composable
internal fun rememberLumenControlledField(
    value: String,
    selection: TextRange? = null,
    deferDuringComposition: Boolean = false,
    onEdit: (String, TextRange) -> Unit
): TextFieldState {
    val editor = remember { TextFieldState(value, selection ?: TextRange(value.length)) }
    val currentText by rememberUpdatedState(value)
    val currentSelection by rememberUpdatedState(selection)
    val currentEdit by rememberUpdatedState(onEdit)
    var proposal by remember { mutableIntStateOf(0) }

    LaunchedEffect(editor) {
        snapshotFlow { editor.text.toString() to editor.selection }.collect { (next, range) ->
            if (next != currentText || (currentSelection != null && currentSelection != range)) {
                currentEdit(next, range)
                proposal += 1
            }
        }
    }
    LaunchedEffect(value, selection, proposal) {
        if (deferDuringComposition) snapshotFlow { editor.composition }.first { it == null }
        val changed = editor.text.toString() != value
        if (changed || (selection != null && editor.selection != selection)) {
            val previous = editor.selection
            editor.edit {
                if (changed) replace(0, length, value)
                this.selection = selection ?: TextRange(
                    previous.start.coerceAtMost(value.length),
                    previous.end.coerceAtMost(value.length)
                )
            }
        }
    }
    return editor
}
