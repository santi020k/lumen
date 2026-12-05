package com.santi020k.lumen.playground.compose

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import com.santi020k.lumen.LumenButton
import com.santi020k.lumen.LumenButtonGroup
import com.santi020k.lumen.LumenButtonIntent
import com.santi020k.lumen.LumenControlSize
import com.santi020k.lumen.LumenDisclosure
import com.santi020k.lumen.LumenDisclosureVariant
import com.santi020k.lumen.LumenDivider

/**
 * Demo state controls behind a collapsed, unframed "Test controls" disclosure under a hairline, so
 * a demo shows the component first and keeps its debugging switches out of the way without nesting
 * a second frame inside the demo card.
 */
@Composable
internal fun PlaygroundTestControls(
    label: String = "Test controls",
    content: @Composable ColumnScope.() -> Unit
) {
    var expanded by rememberSaveable { mutableStateOf(false) }
    Column {
        LumenDivider()
        LumenDisclosure(
            title = label,
            expanded = expanded,
            onExpandedChange = { expanded = it },
            variant = LumenDisclosureVariant.Unframed
        ) {
            Column(content = content)
        }
    }
}

/** One-shot demo actions inside [PlaygroundTestControls], wrapped in a Lumen button group. */
@Composable
internal fun PlaygroundQuietActions(content: @Composable () -> Unit) {
    LumenButtonGroup(content = content)
}

/** One small secondary action inside [PlaygroundQuietActions]. */
@Composable
internal fun PlaygroundQuietAction(label: String, onClick: () -> Unit) {
    LumenButton(onClick = onClick, intent = LumenButtonIntent.Secondary, size = LumenControlSize.Sm) {
        Text(label)
    }
}
