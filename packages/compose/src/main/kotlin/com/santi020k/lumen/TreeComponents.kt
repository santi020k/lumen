package com.santi020k.lumen

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.selection.toggleable
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CheckboxDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.collapse
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.expand
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/**
 * Web tree geometry: rows at least 32 dp tall with 4 × 8 dp padding, a 14 dp disclosure chevron
 * and 6 dp gap, and one 20 dp indent per level with a 1 dp guide under the parent's chevron.
 */
internal object LumenTreeMetrics {
    val RowMinHeight: Dp = 32.dp
    val RowVerticalPadding: Dp = 4.dp
    val RowHorizontalPadding: Dp = 8.dp
    val ChevronSize: Dp = 14.dp
    val Gap: Dp = 6.dp
    val IndentStep: Dp = 20.dp
    val GuideWidth: Dp = 1.dp
    const val MaxIndentDepth: Int = 8
}

/** The leading inset of a row at [depth]. Depth clamps to 0…8 so deep trees keep their labels on screen. */
internal fun lumenTreeIndent(depth: Int): Dp =
    LumenTreeMetrics.IndentStep * depth.coerceIn(0, LumenTreeMetrics.MaxIndentDepth)

/**
 * The center of each ancestor's guide from the row's leading edge: one per indented level,
 * running under that ancestor's chevron (its row padding plus half the chevron).
 */
internal fun lumenTreeGuideOffsets(depth: Int): List<Dp> {
    val chevronCenter = LumenTreeMetrics.RowHorizontalPadding + LumenTreeMetrics.ChevronSize / 2
    return (0 until depth.coerceIn(0, LumenTreeMetrics.MaxIndentDepth)).map { level ->
        LumenTreeMetrics.IndentStep * level + chevronCenter
    }
}

/** The disclosure chevron's rotation: right when collapsed (left in RTL), down when expanded. */
internal fun lumenTreeChevronRotation(expanded: Boolean, rtl: Boolean): Float = when {
    expanded -> 90f
    rtl -> 180f
    else -> 0f
}

/** Label color and weight for one tree row state. */
@Immutable
internal data class LumenTreeRowText(val color: Color, val weight: Int)

/**
 * Leaves read soft at regular weight and parents in ink at medium weight; selected and pressed
 * rows step up to ink, and disabled rows stay muted.
 */
internal fun lumenTreeRowText(
    colors: LumenColorPalette,
    parent: Boolean,
    selected: Boolean,
    pressed: Boolean,
    disabled: Boolean
): LumenTreeRowText = when {
    disabled -> LumenTreeRowText(colors.inkMuted, if (parent) LumenTypography.MediumWeight else LumenTypography.RegularWeight)
    selected -> LumenTreeRowText(colors.ink, LumenTypography.MediumWeight)
    parent -> LumenTreeRowText(colors.ink, LumenTypography.MediumWeight)
    pressed -> LumenTreeRowText(colors.ink, LumenTypography.RegularWeight)
    else -> LumenTreeRowText(colors.inkSoft, LumenTypography.RegularWeight)
}

/** Draws the ancestor guides of a row at [depth] across the row's full height. */
internal fun DrawScope.drawLumenTreeGuides(depth: Int, color: Color) {
    val width = LumenTreeMetrics.GuideWidth.toPx()
    lumenTreeGuideOffsets(depth).forEach { offset ->
        val x = if (layoutDirection == LayoutDirection.Rtl) size.width - offset.toPx() else offset.toPx()
        drawLine(color, Offset(x, 0f), Offset(x, size.height), width)
    }
}

/** Fills the row's visual, inset vertically so a 48 dp hit slot shows a 32 dp row. */
internal fun DrawScope.drawLumenTreeRowFill(fill: Color, inset: Float, radius: Float, start: Float, ring: Color?) {
    if (fill == Color.Transparent && ring == null) return
    val left = if (layoutDirection == LayoutDirection.Rtl) 0f else start
    val rowSize = Size((size.width - start).coerceAtLeast(0f), (size.height - inset * 2).coerceAtLeast(0f))
    if (fill != Color.Transparent) drawRoundRect(fill, Offset(left, inset), rowSize, CornerRadius(radius))
    if (ring != null) {
        val stroke = LumenControlMetrics.FocusRingWidth.toPx()
        drawRoundRect(
            color = ring,
            topLeft = Offset(left + stroke / 2, inset + stroke / 2),
            size = Size((rowSize.width - stroke).coerceAtLeast(0f), (rowSize.height - stroke).coerceAtLeast(0f)),
            cornerRadius = CornerRadius((radius - stroke / 2).coerceAtLeast(0f)),
            style = Stroke(stroke)
        )
    }
}

@Composable
fun LumenTree(
    label: String,
    nodes: List<LumenTreeNode>,
    expandedIds: Set<String>,
    onExpandedChange: (Set<String>) -> Unit,
    modifier: Modifier = Modifier,
    selectedIds: Set<String> = emptySet(),
    onSelectionChange: ((Set<String>) -> Unit)? = null,
    enabled: Boolean = true,
    readOnly: Boolean = false,
    loading: Boolean = false,
    error: String? = null,
    loadingLabel: String = "Loading",
    emptyLabel: String = "No items",
    invalidLabel: String = "Invalid tree data",
    formatDisclosure: (String, Boolean) -> String = { name, expanded -> "${if (expanded) "Collapse" else "Expand"} $name" },
    formatLevel: (Int) -> String = { "Level ${it + 1}" }
) {
    val model = LumenTreeModel(nodes)
    Column(modifier.semantics { contentDescription = label }, verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
        LumenText(label)
        when {
            loading -> LumenText(loadingLabel, modifier = Modifier.semantics { liveRegion = LiveRegionMode.Polite })
            error != null -> LumenText(error, modifier = Modifier.semantics { liveRegion = LiveRegionMode.Polite })
            !model.valid -> LumenText(invalidLabel)
            nodes.isEmpty() -> LumenText(emptyLabel)
            else -> Column {
                model.visibleRows(expandedIds).forEach { row ->
                    androidx.compose.runtime.key(row.node.id) {
                        val interactive = enabled && !row.disabled
                        val expanded = row.node.id in expandedIds
                        LumenTreeItemRow(
                            row = row,
                            expanded = expanded,
                            selected = row.node.id in selectedIds,
                            interactive = interactive,
                            selectable = onSelectionChange != null && row.node.selectable,
                            selectionEnabled = interactive && !readOnly,
                            disclosureLabel = formatDisclosure(row.node.label, expanded),
                            levelLabel = formatLevel(row.depth),
                            onToggleExpansion = {
                                if (interactive) onExpandedChange(model.togglingExpansion(row.node.id, expandedIds))
                            },
                            onToggleSelection = {
                                if (interactive && !readOnly && onSelectionChange != null) {
                                    onSelectionChange(model.togglingSelection(row.node.id, selectedIds))
                                }
                            }
                        )
                    }
                }
            }
        }
    }
}

/**
 * One tree row in a 48 dp hit slot. Without selection the whole row toggles a branch. With
 * multi-select the chevron keeps its own disclosure target and the rest of the row toggles the
 * checkbox. The level is announced, not shown.
 */
@Composable
private fun LumenTreeItemRow(
    row: LumenTreeRow,
    expanded: Boolean,
    selected: Boolean,
    interactive: Boolean,
    selectable: Boolean,
    selectionEnabled: Boolean,
    disclosureLabel: String,
    levelLabel: String,
    onToggleExpansion: () -> Unit,
    onToggleSelection: () -> Unit
) {
    val colors = LocalLumenTheme.current.colors
    val radius = LumenSurfaceRadius.Sm.scoped(LocalLumenTheme.current.appearance.radiusScale)
    val rtl = lumenIsRtl()
    val disclosureInteraction = remember { MutableInteractionSource() }
    val rowInteraction = remember { MutableInteractionSource() }
    val disclosurePressed by disclosureInteraction.collectIsPressedAsState()
    val rowPressed by rowInteraction.collectIsPressedAsState()
    val disclosureFocused by disclosureInteraction.collectIsFocusedAsState()
    val rowFocused by rowInteraction.collectIsFocusedAsState()
    val pressed = (disclosurePressed || rowPressed) && interactive
    val focused = disclosureFocused || rowFocused
    val text = lumenTreeRowText(colors, row.hasChildren, selected, pressed, !interactive)
    val fill = lumenQuietFill(colors, selected, pressed)
    val rotation by animateFloatAsState(
        lumenTreeChevronRotation(expanded, rtl),
        lumenChevronSpec(lumenReducedMotion(), LumenMotion.StandardDurationMillis),
        label = "tree chevron"
    )
    val indent = lumenTreeIndent(row.depth)
    val slotInset = (LumenMinTouchTarget - LumenTreeMetrics.RowMinHeight) / 2
    val name = "${row.node.label}, $levelLabel"
    val splitDisclosure = selectable && row.hasChildren

    val expansionSemantics = Modifier.semantics {
        if (row.hasChildren && interactive) {
            if (expanded) collapse { onToggleExpansion(); true } else expand { onToggleExpansion(); true }
        }
    }
    // Rows that only expand, or only display, carry the label; selectable rows carry it on the checkbox target.
    val rowAction: Modifier = when {
        selectable -> Modifier
            .toggleable(
                value = selected,
                interactionSource = rowInteraction,
                indication = null,
                enabled = selectionEnabled,
                role = Role.Checkbox,
                onValueChange = { onToggleSelection() }
            )
            .semantics { contentDescription = name }
        row.hasChildren -> Modifier
            .clickable(
                interactionSource = rowInteraction,
                indication = null,
                enabled = interactive,
                onClickLabel = disclosureLabel,
                role = Role.Button,
                onClick = onToggleExpansion
            )
            .then(expansionSemantics)
            .semantics { contentDescription = name }
        else -> Modifier.semantics(mergeDescendants = true) { contentDescription = name }
    }

    Row(
        modifier = Modifier
            .fillMaxWidth()
            .heightIn(min = LumenMinTouchTarget)
            .height(IntrinsicSize.Min)
            .drawBehind {
                drawLumenTreeGuides(row.depth, colors.line)
                drawLumenTreeRowFill(
                    fill = fill,
                    inset = slotInset.toPx(),
                    radius = radius.toPx(),
                    start = indent.toPx(),
                    ring = if (focused) colors.brand else null
                )
            }
            .padding(start = indent),
        verticalAlignment = Alignment.CenterVertically
    ) {
        if (splitDisclosure) {
            // The chevron keeps a 48 dp disclosure target of its own beside the checkbox.
            Box(
                Modifier
                    .fillMaxHeight()
                    .width(LumenMinTouchTarget)
                    .clickable(
                        interactionSource = disclosureInteraction,
                        indication = null,
                        enabled = interactive,
                        role = Role.Button,
                        onClick = onToggleExpansion
                    )
                    .then(expansionSemantics)
                    .semantics { contentDescription = disclosureLabel },
                contentAlignment = Alignment.CenterStart
            ) {
                LumenGlyph(
                    name = LumenChromeIcons.ChevronRight,
                    size = LumenTreeMetrics.ChevronSize,
                    tint = if (selected) colors.brand else colors.inkMuted,
                    modifier = Modifier.padding(start = LumenTreeMetrics.RowHorizontalPadding),
                    rotation = rotation
                )
            }
        }
        Row(
            modifier = Modifier
                .weight(1f)
                .fillMaxHeight()
                .then(rowAction)
                .padding(
                    start = if (splitDisclosure) 0.dp else LumenTreeMetrics.RowHorizontalPadding,
                    end = LumenTreeMetrics.RowHorizontalPadding
                )
                .padding(vertical = slotInset + LumenTreeMetrics.RowVerticalPadding),
            horizontalArrangement = Arrangement.spacedBy(LumenTreeMetrics.Gap),
            verticalAlignment = Alignment.CenterVertically
        ) {
            if (!splitDisclosure) {
                if (row.hasChildren) {
                    LumenGlyph(
                        name = LumenChromeIcons.ChevronRight,
                        size = LumenTreeMetrics.ChevronSize,
                        tint = if (selected) colors.brand else colors.inkMuted,
                        rotation = rotation
                    )
                } else {
                    // Leaves reserve the chevron slot so labels at one level share an edge.
                    Spacer(Modifier.width(LumenTreeMetrics.ChevronSize))
                }
            }
            if (selectable) {
                Checkbox(
                    checked = selected,
                    onCheckedChange = null,
                    modifier = Modifier.clearAndSetSemantics {},
                    enabled = selectionEnabled,
                    colors = CheckboxDefaults.colors(
                        checkedColor = colors.brandSolid,
                        uncheckedColor = colors.line,
                        checkmarkColor = colors.onBrand,
                        disabledCheckedColor = colors.brandSolid.copy(alpha = 0.52f),
                        disabledUncheckedColor = colors.line.copy(alpha = 0.52f)
                    )
                )
            }
            Text(
                text = row.node.label,
                color = text.color,
                style = lumenTextStyle(14.sp, text.weight, 17.5.sp),
                // The row's name already reads the label with its level.
                modifier = Modifier.weight(1f).clearAndSetSemantics {}
            )
        }
    }
}
