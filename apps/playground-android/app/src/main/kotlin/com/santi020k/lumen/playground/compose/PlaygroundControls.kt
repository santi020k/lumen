package com.santi020k.lumen.playground.compose

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import com.santi020k.lumen.LumenButton
import com.santi020k.lumen.LumenButtonIntent
import com.santi020k.lumen.LumenControlSize
import com.santi020k.lumen.LumenDivider
import com.santi020k.lumen.LumenIcon
import com.santi020k.lumen.LumenIconName
import com.santi020k.lumen.LumenIconSize
import com.santi020k.lumen.LumenSpacing
import com.santi020k.lumen.LumenText

/**
 * Demo state controls behind a quiet, collapsed "Test controls" disclosure under a hairline, so a
 * demo shows the component first and keeps its debugging switches out of the way.
 */
@Composable
internal fun PlaygroundTestControls(
    label: String = "Test controls",
    content: @Composable ColumnScope.() -> Unit
) {
    var expanded by rememberSaveable { mutableStateOf(false) }
    Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)) {
        LumenDivider()
        LumenButton(
            onClick = { expanded = !expanded },
            intent = LumenButtonIntent.Quiet,
            size = LumenControlSize.Sm,
            modifier = Modifier.semantics { stateDescription = if (expanded) "Expanded" else "Collapsed" }
        ) {
            LumenText(label)
            Spacer(Modifier.width(LumenSpacing.Xs))
            LumenIcon(
                if (expanded) LumenIconName.ChevronUp else LumenIconName.ChevronDown,
                contentDescription = null,
                size = LumenIconSize.Sm
            )
        }
        if (expanded) Column(content = content)
    }
}

/** A wrapping row of quiet actions inside [PlaygroundTestControls]. */
@Composable
internal fun PlaygroundQuietActions(content: @Composable () -> Unit) {
    FlowRow(
        horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Xs),
        verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)
    ) { content() }
}

/** One quiet action button inside [PlaygroundQuietActions]. */
@Composable
internal fun PlaygroundQuietAction(label: String, onClick: () -> Unit) {
    LumenButton(onClick = onClick, intent = LumenButtonIntent.Outline, size = LumenControlSize.Sm) {
        LumenText(label)
    }
}
