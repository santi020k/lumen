package com.santi020k.lumen.playground.compose

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import com.santi020k.lumen.*

@Composable
fun TreeGridParityExample() {
    var expanded by remember { mutableStateOf(setOf("packages", "unknown-host-id")) }
    val records = listOf(
        LumenTreeGridRecord(LumenTreeNode("packages", "packages"), mapOf("status" to LumenTableCell("3 adapters"), "size" to LumenTableCell("164.8 kB"))),
        LumenTreeGridRecord(LumenTreeNode("astro", "astro", "packages"), mapOf("status" to LumenTableCell("Ready"), "size" to LumenTableCell("64.2 kB"))),
        LumenTreeGridRecord(LumenTreeNode("react", "react", "packages"), mapOf("status" to LumenTableCell("Ready"), "size" to LumenTableCell("58.9 kB"))),
        LumenTreeGridRecord(LumenTreeNode("elements", "elements", "packages"), mapOf("status" to LumenTableCell("Building"), "size" to LumenTableCell("41.7 kB"))),
        LumenTreeGridRecord(LumenTreeNode("apps", "apps", disabled = true), mapOf("status" to LumenTableCell("2 apps"), "size" to LumenTableCell("1.2 MB"))),
        LumenTreeGridRecord(LumenTreeNode("docs", "docs", "apps"), emptyMap())
    )
    Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
        LumenTreeGrid("Workspace packages", listOf(LumenTreeGridColumn("status", "Status"), LumenTreeGridColumn("size", "Size")), records,
            expanded, { expanded = it }, nameColumnLabel = "Package",
            cellContent = { _, column, cell, _, _ ->
                val text = cell?.text ?: "—"
                when {
                    column.key == "status" && text == "Ready" -> LumenBadge(text, tone = LumenBadgeTone.Success)
                    column.key == "status" && text == "Building" -> LumenBadge(text, tone = LumenBadgeTone.Warning)
                    else -> Text(text, color = LocalLumenTheme.current.colors.inkSoft, style = MaterialTheme.typography.bodyMedium)
                }
            })
        LumenText("Expand a package to see its adapters. The apps group is locked.", tone = LumenTextTone.Muted, variant = LumenTextVariant.Caption)
    }
}
