package com.santi020k.lumen.playground.compose

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun TransferParityExample() {
    var value by remember { mutableStateOf(LumenTransferValue(selectedIds = listOf("release", "external-id"), checkedIds = listOf("design"))) }
    var readOnly by remember { mutableStateOf(false) }
    var loading by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf(false) }
    var empty by remember { mutableStateOf(false) }
    val items = listOf(LumenTransferItem("design", "Design", "Interface library"), LumenTransferItem("docs", "Documentation"), LumenTransferItem("release", "Release", "Managed by the host", disabled = true))
    Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
        LumenTransfer("Project transfer", if (empty) emptyList() else items, value, { value = it }, readOnly = readOnly, loading = loading, error = if (error) "Transfer unavailable" else null, formatCount = { count -> if (count == 1) "1 item" else "$count items" })
        LumenText("Target IDs: ${value.selectedIds.joinToString(", ")}", variant = LumenTextVariant.Caption, tone = LumenTextTone.Muted)
        PlaygroundTestControls {
            LumenCheckbox("Read only", readOnly, { readOnly = it })
            LumenCheckbox("Loading", loading, { loading = it })
            LumenCheckbox("Error", error, { error = it })
            LumenCheckbox("Empty", empty, { empty = it })
            LumenText("Checked IDs: ${value.checkedIds.joinToString(", ").ifEmpty { "None" }}", variant = LumenTextVariant.Caption, tone = LumenTextTone.Muted)
        }
    }
}
