// cspell:words tnum
package com.santi020k.lumen

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/**
 * A controlled transfer between two stacked lists. The label uses the shared field label; each list
 * is a framed panel with its title at the start and [formatCount] at the end over a hairline, then
 * flat rows that tint brand soft while checked. Bordered outline icon buttons between the panels
 * move the checked items down to the target or up to the source.
 */
@Composable
fun LumenTransfer(label: String, items: List<LumenTransferItem>, value: LumenTransferValue, onValueChange: (LumenTransferValue) -> Unit,
    modifier: Modifier = Modifier, enabled: Boolean = true, readOnly: Boolean = false, loading: Boolean = false, error: String? = null,
    sourceTitle: String = "Available", targetTitle: String = "Selected", moveToTargetLabel: String = "Move to selected", moveToSourceLabel: String = "Move to available",
    emptyLabel: String = "No items", loadingLabel: String = "Loading", invalidLabel: String = "Invalid transfer", formatCount: (Int) -> String = { it.toString() }
) {
    val lists = lumenTransferLists(items, value)
    val status = error ?: if (loading) loadingLabel else if (lists == null) invalidLabel else null
    val locked = !enabled || readOnly || status != null
    Column(modifier.semantics { contentDescription = label }, verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
        LumenFieldLabel(label, Modifier.semantics { heading() })
        if (status != null) LumenText(status, tone = if (error != null) LumenTextTone.Danger else LumenTextTone.Muted) else if (lists != null) {
            TransferPanel(sourceTitle, lists.source, value, locked, emptyLabel, formatCount) { item, checked ->
                if (!locked) toggleLumenTransferItem(items, value, item.id, checked)?.let(onValueChange)
            }
            // The stacked panels move items down to the target and up to the source, as the web's
            // single-column layout turns its chevrons.
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm, Alignment.CenterHorizontally)) {
                listOf(
                    Triple(LumenTransferSide.Target, moveToTargetLabel, LumenChromeIcons.ChevronDown),
                    Triple(LumenTransferSide.Source, moveToSourceLabel, LumenChromeIcons.ChevronUp)
                ).forEach { (side, title, icon) ->
                    LumenIconButton(
                        name = icon,
                        contentDescription = title,
                        onClick = { if (!locked) moveLumenTransferItems(items, value, side)?.let(onValueChange) },
                        intent = LumenButtonIntent.Outline,
                        size = LumenControlSize.Sm,
                        enabled = !locked && moveLumenTransferItems(items, value, side) != null
                    )
                }
            }
            TransferPanel(targetTitle, lists.target, value, locked, emptyLabel, formatCount) { item, checked ->
                if (!locked) toggleLumenTransferItem(items, value, item.id, checked)?.let(onValueChange)
            }
        }
    }
}

@Composable
private fun TransferPanel(title: String, items: List<LumenTransferItem>, value: LumenTransferValue, locked: Boolean,
    emptyLabel: String, formatCount: (Int) -> String, onCheck: (LumenTransferItem, Boolean) -> Unit) {
    val theme = LocalLumenTheme.current
    val colors = theme.colors
    val named = LocalLumenNamedTheme.current
    val shape = lumenScopedShape(LumenSurfaceRadius.Md)
    val line = lumenSurfaceLine()
    val lineWidth = lumenStructuralBorderWidth(named, theme.appearance.borderWidth.dp)
    Column(
        Modifier
            .fillMaxWidth()
            .lumenDepth(lumenScopedDepth(LumenShadowLevel.Sm), shape)
            .clip(shape)
            .background(colors.surface)
            .border(lineWidth, line, shape)
    ) {
        Row(
            Modifier
                .fillMaxWidth()
                .lumenEdgeHairline(line, lineWidth, top = false)
                .padding(start = 14.dp, end = 14.dp, top = LumenSpacing.Md, bottom = 10.dp),
            horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(title, Modifier.weight(1f).semantics { heading() }, color = colors.inkSoft,
                style = lumenTextStyle(13.sp, LumenTypography.SemiboldWeight, 16.sp))
            Text(formatCount(items.size), color = colors.inkMuted, textAlign = TextAlign.End,
                style = lumenTextStyle(12.sp, LumenTypography.MediumWeight, 16.sp).copy(fontFeatureSettings = "tnum"))
        }
        if (items.isEmpty()) {
            Text(emptyLabel, Modifier.fillMaxWidth().padding(LumenSpacing.Lg), color = colors.inkMuted, textAlign = TextAlign.Center,
                style = lumenTextStyle(13.sp, lineHeight = 16.sp))
        } else {
            Column(Modifier.heightIn(max = 240.dp).verticalScroll(rememberScrollState()).padding(6.dp)) {
                val rowShape = lumenScopedShape(LumenSurfaceRadius.Sm)
                items.forEach { item ->
                    val name = item.label.ifEmpty { item.id }
                    val checked = item.id in value.checkedIds
                    LumenCheckbox(name, checked, { next -> if (!locked && !item.disabled) onCheck(item, next) },
                        description = item.detail, enabled = !locked && !item.disabled,
                        modifier = Modifier
                            .clip(rowShape)
                            .background(if (checked && !item.disabled) colors.brandSoft else Color.Transparent)
                            .padding(horizontal = LumenSpacing.Sm)
                            .heightIn(min = 48.dp)
                            .semantics { contentDescription = listOfNotNull(name, item.detail).joinToString(", ") })
                }
            }
        }
    }
}
