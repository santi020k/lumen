// cspell:words measurables
package com.santi020k.lumen

import androidx.compose.ui.res.stringResource
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.Orientation
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CheckboxDefaults
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.ProvideTextStyle
import androidx.compose.material3.RadioButton
import androidx.compose.material3.RadioButtonDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.RectangleShape
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.semantics.*
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

enum class LumenAccordionType { Single, Multiple }
enum class LumenAccordionVariant { Default, Flush, Hairline }
enum class LumenAccordionIcon { Chevron, Plus, None }

/**
 * The look of a selection card. [Tile] stacks a large icon over the text with the mark in the top
 * trailing corner; [Chip] is a pill that shows only the icon and label and fills when selected.
 */
enum class LumenSelectionCardVariant { Outline, Soft, Tile, Chip }

@Immutable
data class LumenAccordionItem(val value: String, val title: String, val description: String? = null, val disabled: Boolean = false)

@Immutable
data class LumenToggleOption(val value: String, val label: String, val icon: LumenIconResource? = null, val disabled: Boolean = false)

@Immutable
data class LumenSelectionCardOption(
    val value: String, val label: String, val description: String? = null,
    val icon: LumenIconResource? = null, val disabled: Boolean = false
)

internal fun lumenToggleSelection(values: Set<String>, value: String): Set<String> =
    if (value in values) values - value else values + value

internal fun lumenAccordionSelection(values: Set<String>, value: String, type: LumenAccordionType): Set<String> =
    if (value in values) values - value else if (type == LumenAccordionType.Single) setOf(value) else values + value

/** Single mode keeps the first expanded item in declared order, including after a mode change. */
internal fun lumenAccordionExpansion(items: List<LumenAccordionItem>, expanded: Set<String>, type: LumenAccordionType): Set<String> =
    if (type == LumenAccordionType.Multiple) expanded
    else items.firstOrNull { it.value in expanded }?.let { setOf(it.value) } ?: emptySet()

/**
 * The accordion indicator at an open [progress] from 0 (collapsed) to 1 (expanded): the chevron
 * turns over, the plus's vertical bar turns flat and fades over the minus beneath it, and the
 * flush variant's brand marker fades into its reserved slot.
 */
internal data class LumenAccordionIndicatorLook(
    val chevronRotation: Float,
    val plusRotation: Float,
    val plusAlpha: Float,
    val markerAlpha: Float
)

internal fun lumenAccordionIndicatorLook(progress: Float): LumenAccordionIndicatorLook {
    val open = progress.coerceIn(0f, 1f)
    return LumenAccordionIndicatorLook(
        chevronRotation = 180f * open,
        plusRotation = 90f * (1f - open),
        plusAlpha = 1f - open,
        markerAlpha = open
    )
}

/** The flush variant's brand marker: 3 × 20 dp, with its slot kept while collapsed so titles never move. */
internal val LumenAccordionMarkerWidth: Dp = 3.dp
internal val LumenAccordionMarkerHeight: Dp = 20.dp

/**
 * Controlled expansion; collapsed bodies leave both the composition and accessibility tree once
 * they finish closing, and closing bodies ignore touches and are hidden from accessibility.
 */
@Composable
fun LumenAccordion(
    items: List<LumenAccordionItem>, expanded: Set<String>, onExpandedChange: (Set<String>) -> Unit,
    modifier: Modifier = Modifier, type: LumenAccordionType = LumenAccordionType.Multiple,
    variant: LumenAccordionVariant = LumenAccordionVariant.Default, icon: LumenAccordionIcon = LumenAccordionIcon.Chevron,
    expandedLabel: String = stringResource(R.string.lumen_expanded), collapsedLabel: String = stringResource(R.string.lumen_collapsed), content: @Composable (LumenAccordionItem) -> Unit
) {
    require(items.map { it.value }.distinct().size == items.size) { "Accordion values must be unique." }
    val colors = LocalLumenTheme.current.colors
    val effectiveExpanded = lumenAccordionExpansion(items, expanded, type)
    val reducedMotion = lumenReducedMotion()
    Column(modifier, verticalArrangement = Arrangement.spacedBy(if (variant == LumenAccordionVariant.Default) LumenSpacing.Md else 0.dp)) {
        items.forEach { item -> key(item.value) {
            val open = item.value in effectiveExpanded
            val interaction = remember { MutableInteractionSource() }
            val focused by interaction.collectIsFocusedAsState()
            val pressed by interaction.collectIsPressedAsState()
            val shape = lumenScopedShape(LumenSurfaceRadius.Lg)
            val progress by animateFloatAsState(if (open) 1f else 0f, lumenChevronSpec(reducedMotion), label = "accordion indicator")
            val look = lumenAccordionIndicatorLook(progress)
            val framed = variant == LumenAccordionVariant.Default
            val named = LocalLumenNamedTheme.current
            val border = lumenCardPalette(colors, LumenCardVariant.Default, named?.elevation, named?.flatCards == true).border
            Column(Modifier.fillMaxWidth().then(
                if (framed) Modifier.clip(shape).background(colors.surface).border(1.dp, border, shape)
                else Modifier.lumenEdgeHairline(colors.line, 1.dp, true).lumenEdgeHairline(colors.line, 1.dp, false)
            )) {
                Row(Modifier.fillMaxWidth().heightIn(min = if (framed) 56.dp else 64.dp)
                    .clickable(interactionSource = interaction, indication = null, enabled = !item.disabled, role = Role.Button) {
                        onExpandedChange(lumenAccordionSelection(effectiveExpanded, item.value, type))
                    }
                    .semantics(mergeDescendants = true) {
                        contentDescription = item.title
                        stateDescription = if (open) expandedLabel else collapsedLabel
                    }
                    .background(if (pressed && !item.disabled) colors.surfaceMuted else Color.Transparent)
                    .lumenFocusRing(focused && !item.disabled, colors.brand, shape)
                    .alpha(if (item.disabled) 0.6f else 1f).padding(LumenSpacing.Lg),
                    horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Md), verticalAlignment = Alignment.CenterVertically
                ) {
                    if (variant == LumenAccordionVariant.Flush) Box(
                        Modifier.size(LumenAccordionMarkerWidth, LumenAccordionMarkerHeight)
                            .graphicsLayer { alpha = look.markerAlpha; scaleY = look.markerAlpha }
                            .background(colors.brand, CircleShape)
                    )
                    Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)) {
                        Text(item.title, color = if (variant == LumenAccordionVariant.Hairline && pressed) colors.brand else colors.ink,
                            style = lumenTextStyle(15.sp, LumenTypography.SemiboldWeight))
                        item.description?.let { Text(it, color = colors.inkSoft, style = lumenTextStyle(13.sp)) }
                    }
                    if (icon != LumenAccordionIcon.None) Box(
                        Modifier.size(32.dp).clearAndSetSemantics {}.then(if (framed) Modifier.background(if (open) colors.surfaceStrong else colors.surfaceMuted, CircleShape) else Modifier),
                        contentAlignment = Alignment.Center
                    ) {
                        val tint = if (open) colors.ink else colors.inkMuted
                        if (icon == LumenAccordionIcon.Chevron) {
                            LumenGlyph(LumenChromeIcons.ChevronDown, 16.dp, tint, rotation = look.chevronRotation)
                        } else {
                            // Keep the horizontal stroke still as the vertical stroke turns flat.
                            LumenGlyph(LumenChromeIcons.Minus, 16.dp, tint)
                            LumenGlyph(LumenChromeIcons.Minus, 16.dp, tint,
                                Modifier.graphicsLayer { alpha = look.plusAlpha }, rotation = look.plusRotation)
                        }
                    }
                }
                LumenExpandableBody(open, label = "accordion body") {
                    Box(Modifier.padding(start = LumenSpacing.Lg, end = LumenSpacing.Lg, bottom = LumenSpacing.Lg)) {
                        LumenSoftContentSlot(colors.inkSoft, lumenTextStyle(14.sp, lineHeight = 22.4.sp)) { content(item) }
                    }
                }
            }
        } }
    }
}

/**
 * Body copy of a content slot, as the web accordion body and popover panel inherit ink soft at their
 * own size: default-tone body [LumenText] and default-tinted icons take [color] and [style], while
 * explicit tones, variants, and nested controls keep their own.
 */
@Composable
internal fun LumenSoftContentSlot(color: Color, style: TextStyle, content: @Composable () -> Unit) {
    CompositionLocalProvider(
        LocalContentColor provides color,
        LocalLumenControlInheritsContentColor provides true,
        LocalLumenSlotBodyText provides true
    ) { ProvideTextStyle(style, content) }
}

/**
 * A pressed-state button, not an on/off switch. Inside a [LumenToolbar] it takes the compact
 * toolbar look: a 32 dp ghost control that fills brand soft with brand content while pressed.
 */
@Composable
fun LumenToggleButton(
    label: String, pressed: Boolean, onPressedChange: (Boolean) -> Unit, modifier: Modifier = Modifier,
    icon: LumenIconResource? = null, iconOnly: Boolean = false, enabled: Boolean = true
) {
    LumenToggleButtonImpl(label, pressed, onPressedChange, modifier, icon, iconOnly, enabled, LumenToggleGroupAppearance.Connected)
}

/** The toggle button, drawn for one group [appearance]; [LumenToggleGroupAppearance.Connected] is the standalone look. */
@Composable
private fun LumenToggleButtonImpl(
    label: String, pressed: Boolean, onPressedChange: (Boolean) -> Unit, modifier: Modifier,
    icon: LumenIconResource?, iconOnly: Boolean, enabled: Boolean, appearance: LumenToggleGroupAppearance
) {
    val disabled = !enabled
    if (lumenInToolbar()) {
        LumenToolbarToggleButton(label, pressed, onPressedChange, modifier, icon, iconOnly, disabled)
        return
    }
    val colors = LocalLumenTheme.current.colors
    val interaction = remember { MutableInteractionSource() }
    val down by interaction.collectIsPressedAsState()
    val focused by interaction.collectIsFocusedAsState()
    val active = pressed || down
    val shape = if (appearance == LumenToggleGroupAppearance.Pill) CircleShape else lumenScopedShape(LumenSurfaceRadius.Sm)
    val fill by animateColorAsState(if (active) colors.brandSoft else Color.Transparent, lumenTween(LumenMotion.StandardDurationMillis), label = "toggle fill")
    Row(modifier.heightIn(min = LumenMinTouchTarget).widthIn(min = LumenMinTouchTarget)
        .alpha(if (disabled) LumenGhostDisabledOpacity else 1f)
        .clip(shape).background(fill).border(1.dp, lumenToggleButtonBorder(colors, appearance, active), shape)
        .toggleable(pressed, interactionSource = interaction, indication = null, enabled = !disabled, role = Role.Button, onValueChange = onPressedChange)
        .semantics(mergeDescendants = true) { contentDescription = label }
        .lumenFocusRing(focused && !disabled, colors.brand, shape)
        .padding(horizontal = LumenSpacing.Md, vertical = 7.dp),
        horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm, Alignment.CenterHorizontally), verticalAlignment = Alignment.CenterVertically
    ) {
        icon?.let { LumenGlyph(it, 16.dp, if (active) colors.ink else colors.inkSoft) }
        if (!iconOnly || icon == null) Text(label, Modifier.clearAndSetSemantics {}, color = if (active) colors.ink else colors.inkSoft,
            style = lumenTextStyle(14.sp, LumenTypography.SemiboldWeight))
    }
}

/**
 * Independent pressed values; native Tab/directional focus skips disabled buttons. [appearance]
 * changes only how the group is drawn: [LumenToggleGroupAppearance.Connected] frames the buttons in
 * one box, [LumenToggleGroupAppearance.Separated] gives each button its own edge, and
 * [LumenToggleGroupAppearance.Pill] draws separate rounded buttons. Inside a toolbar every appearance
 * takes the toolbar look.
 */
@Composable
fun LumenToggleGroup(label: String, items: List<LumenToggleOption>, pressed: Set<String>, onPressedChange: (Set<String>) -> Unit,
    modifier: Modifier = Modifier, enabled: Boolean = true,
    appearance: LumenToggleGroupAppearance = LumenToggleGroupAppearance.Connected) {
    val disabled = !enabled
    require(items.map { it.value }.distinct().size == items.size) { "Toggle values must be unique." }
    val colors = LocalLumenTheme.current.colors
    val shape = lumenScopedShape(LumenSurfaceRadius.Md)
    // Inside a toolbar the group is spacing, not a box: it drops its frame and sits 2 dp apart.
    val toolbar = lumenInToolbar()
    val framed = !toolbar && appearance == LumenToggleGroupAppearance.Connected
    val gap = when {
        toolbar -> LumenToolbarMetrics.Gap
        framed -> LumenSpacing.Xs
        else -> LumenSpacing.Sm
    }
    FlowRow(modifier.then(if (framed) Modifier.background(colors.surface, shape).border(1.dp, colors.line, shape).padding(LumenSpacing.Xs) else Modifier)
        .semantics { contentDescription = label; isTraversalGroup = true },
        horizontalArrangement = Arrangement.spacedBy(gap), verticalArrangement = Arrangement.spacedBy(gap)) {
        items.forEach { item -> key(item.value) {
            LumenToggleButtonImpl(item.label, item.value in pressed, { onPressedChange(lumenToggleSelection(pressed, item.value)) }, Modifier,
                item.icon, false, !disabled && !item.disabled, appearance)
        } }
    }
}

@Composable
private fun ChoiceLegend(label: String, description: String?, errorMessage: String?, required: Boolean = false, requiredLabel: String = "Required") {
    val colors = LocalLumenTheme.current.colors
    Text(if (required) "$label · $requiredLabel" else label, color = if (errorMessage != null) colors.danger else colors.ink,
        style = lumenTextStyle(14.sp, 650))
    description?.let { Text(it, color = colors.inkSoft, style = lumenTextStyle(14.sp)) }
    errorMessage?.let { Text(it, Modifier.semantics { liveRegion = LiveRegionMode.Polite }, color = colors.danger, style = lumenTextStyle(14.sp)) }
}

@Composable
fun LumenCheckboxGroup(
    label: String, options: List<LumenSelectionOption>, selected: Set<String>, onSelectedChange: (Set<String>) -> Unit,
    modifier: Modifier = Modifier, description: String? = null, orientation: Orientation = Orientation.Vertical,
    errorMessage: String? = null, enabled: Boolean = true, required: Boolean = false, requiredLabel: String = "Required"
) {
    val disabled = !enabled
    require(options.map { it.value }.distinct().size == options.size) { "Checkbox values must be unique." }
    Column(modifier.semantics { contentDescription = label; isTraversalGroup = true; errorMessage?.let { error(it) } },
        verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)) {
        ChoiceLegend(label, description, errorMessage, required, requiredLabel)
        if (orientation == Orientation.Horizontal) FlowRow(horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Md), verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
            options.forEach { option -> Box(Modifier.widthIn(max = 280.dp)) {
                LumenCheckbox(option.label, option.value in selected, { onSelectedChange(lumenToggleSelection(selected, option.value)) }, description = option.description, enabled = !disabled && option.enabled)
            } }
        } else Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
            options.forEach { option -> LumenCheckbox(option.label, option.value in selected, { onSelectedChange(lumenToggleSelection(selected, option.value)) },
                description = option.description, enabled = !disabled && option.enabled) }
        }
    }
}

/** The check or radio mark of a selection card. */
@Immutable
internal data class LumenSelectionCardMarkColors(val selected: Color, val unselected: Color, val checkmark: Color)

/**
 * Card marks take the brand accent, as the web card's native input uses `accent-color: brand`, with a
 * checkmark readable on it. The standalone checkbox and radio group keep their brand solid marks.
 */
internal fun lumenSelectionCardMarkColors(colors: LumenColorPalette): LumenSelectionCardMarkColors =
    LumenSelectionCardMarkColors(colors.brand, colors.line, lumenReadableButtonForeground(colors.brand, colors.onBrand))

/** The icon of a tile, and the room its title leaves for the mark when there is no icon. */
internal val LumenTileIconSize: Dp = 28.dp
internal val LumenTileMarkClearance: Dp = 28.dp

/** The narrowest tile in a row of them; tighter groups use fewer columns. */
internal val LumenTileMinWidth: Dp = 140.dp

/** A chip is a 40 dp pill inside a 48 dp touch slot. */
internal val LumenChipCardMinHeight: Dp = 40.dp
internal val LumenChipCardIconSize: Dp = 18.dp

/** The drawn state of a selection card. */
@Immutable
internal data class LumenSelectionCardChrome(val fill: Color, val edge: Color, val edgeWidth: Dp, val content: Color)

/**
 * Resolves a selection card's fill, edge and label color. A selected chip has no mark, so it takes the
 * brand fill; an invalid one keeps the soft fill under its danger edge. A [row] of a [LumenChoiceList]
 * draws no edge, because the list's frame and hairlines separate it.
 */
internal fun lumenSelectionCardChrome(
    colors: LumenColorPalette,
    variant: LumenSelectionCardVariant,
    selected: Boolean,
    disabled: Boolean,
    invalid: Boolean,
    row: Boolean = false
): LumenSelectionCardChrome {
    val chip = !row && variant == LumenSelectionCardVariant.Chip
    val solid = chip && selected && !invalid
    return LumenSelectionCardChrome(
        fill = when {
            solid -> colors.brandSolid
            disabled -> colors.surfaceMuted
            selected -> colors.brandSoft
            variant == LumenSelectionCardVariant.Soft -> colors.surfaceMuted
            row -> Color.Transparent
            else -> colors.surface
        },
        edge = when {
            row -> Color.Transparent
            invalid -> colors.danger
            solid -> colors.brandSolid
            selected -> colors.brand
            chip -> lumenFieldEdgeColor(colors)
            else -> colors.line
        },
        edgeWidth = if (selected && !chip) 2.dp else 1.dp,
        content = if (solid) lumenReadableButtonForeground(colors.brandSolid, colors.onBrand) else colors.ink
    )
}

/** The columns of equal tiles that fit [width]; accessibility text sizes stack them. */
internal fun lumenTileColumns(width: Dp, count: Int, largeText: Boolean): Int =
    if (largeText || count <= 1) 1
    else ((width + LumenSpacing.Md) / (LumenTileMinWidth + LumenSpacing.Md)).toInt().coerceIn(1, count)

@Composable
private fun SelectionCard(
    label: String, description: String?, selected: Boolean, disabled: Boolean, invalid: Boolean,
    variant: LumenSelectionCardVariant, icon: LumenIconResource?, modifier: Modifier,
    radio: Boolean, onClick: () -> Unit, addon: (@Composable () -> Unit)?
) {
    val colors = LocalLumenTheme.current.colors
    val row = LocalLumenChoiceRow.current
    val chip = !row && variant == LumenSelectionCardVariant.Chip
    val tile = !row && variant == LumenSelectionCardVariant.Tile
    val shape = if (row) RectangleShape else if (chip) CircleShape else lumenScopedShape(LumenSurfaceRadius.Lg)
    val interaction = remember { MutableInteractionSource() }
    val focused by interaction.collectIsFocusedAsState()
    val chrome = lumenSelectionCardChrome(colors, variant, selected, disabled, invalid, row)
    val fill by animateColorAsState(chrome.fill, lumenTween(LumenMotion.FastDurationMillis), label = "selection card fill")
    // A chip has no room for a ring inside its pill, so its focus outline sits around it.
    val sized = when {
        chip -> Modifier.lumenTouchSlot(LumenMinTouchTarget).lumenFocusOutline(focused && !disabled, colors.brand, LumenRadius.Full, 2.dp)
            .heightIn(min = LumenChipCardMinHeight)
        // Room for the mark beside the icon when the tile sizes itself.
        tile -> Modifier.widthIn(min = LumenTileMinWidth).heightIn(min = LumenMinTouchTarget)
        else -> Modifier.heightIn(min = LumenMinTouchTarget)
    }
    val card = modifier.then(sized).clip(shape).background(fill).border(chrome.edgeWidth, chrome.edge, shape)
        .then(if (radio) Modifier.selectable(selected, interactionSource = interaction, indication = null, enabled = !disabled, role = Role.RadioButton, onClick = onClick)
            else Modifier.toggleable(selected, interactionSource = interaction, indication = null, enabled = !disabled, role = Role.Checkbox, onValueChange = { onClick() }))
        // The visible label and description name the merged card; a content description would repeat them.
        .semantics(mergeDescendants = true) { if (invalid) error("Invalid selection") }
        .lumenFocusRing(focused && !disabled && !chip, colors.brand, shape).alpha(if (disabled) 0.6f else 1f)
    when {
        chip -> Row(card.padding(horizontal = LumenSpacing.Lg, vertical = 6.dp),
            horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm, Alignment.CenterHorizontally), verticalAlignment = Alignment.CenterVertically) {
            icon?.let { LumenGlyph(it, LumenChipCardIconSize, chrome.content) }
            Text(label, Modifier.weight(1f, fill = false), color = chrome.content, style = lumenTextStyle(14.sp, LumenTypography.SemiboldWeight, 19.6.sp))
        }
        tile -> Box(card.padding(LumenSpacing.Lg)) {
            Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
                icon?.let { LumenGlyph(it, LumenTileIconSize, colors.brand) }
                SelectionCardText(label, description, addon, titleEnd = if (icon == null) LumenTileMarkClearance else 0.dp)
            }
            SelectionCardMark(radio, selected, disabled, invalid = false, Modifier.align(Alignment.TopEnd))
        }
        row -> Row(card.fillMaxWidth().padding(LumenSpacing.Lg),
            horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Md), verticalAlignment = Alignment.CenterVertically) {
            icon?.let { LumenGlyph(it, 18.dp, colors.inkSoft) }
            Box(Modifier.weight(1f)) {
                CompositionLocalProvider(LocalLumenChoiceRow provides false) { SelectionCardText(label, description, addon) }
            }
            // The row has no edge to turn red, so its mark carries the error.
            SelectionCardMark(radio, selected, disabled, invalid)
        }
        else -> Row(card.padding(LumenSpacing.Lg),
            horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm), verticalAlignment = Alignment.Top) {
            SelectionCardMark(radio, selected, disabled, invalid = false)
            icon?.let { LumenGlyph(it, 18.dp, colors.inkSoft) }
            SelectionCardText(label, description, addon, Modifier.weight(1f))
        }
    }
}

@Composable
private fun SelectionCardText(label: String, description: String?, addon: (@Composable () -> Unit)?, modifier: Modifier = Modifier, titleEnd: Dp = 0.dp) {
    val colors = LocalLumenTheme.current.colors
    Column(modifier, verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)) {
        Text(label, Modifier.padding(end = titleEnd), color = colors.ink, style = lumenTextStyle(14.sp, LumenTypography.SemiboldWeight, 19.6.sp))
        description?.let { Text(it, color = colors.inkSoft, style = lumenTextStyle(14.sp)) }
        addon?.invoke()
    }
}

/** The drawn radio or checkbox; the card around it carries the state for assistive technology. */
@Composable
private fun SelectionCardMark(radio: Boolean, selected: Boolean, disabled: Boolean, invalid: Boolean, modifier: Modifier = Modifier) {
    val colors = LocalLumenTheme.current.colors
    val marks = lumenSelectionCardMarkColors(colors)
    val unselected = if (invalid) colors.danger else marks.unselected
    if (radio) RadioButton(selected, null, modifier.size(18.dp).clearAndSetSemantics {}, enabled = !disabled,
        colors = RadioButtonDefaults.colors(selectedColor = marks.selected, unselectedColor = unselected))
    else Checkbox(selected, null, modifier.size(18.dp).clearAndSetSemantics {}, enabled = !disabled,
        colors = CheckboxDefaults.colors(checkedColor = marks.selected, uncheckedColor = unselected, checkmarkColor = marks.checkmark))
}

/** Equal columns of tiles, and equal heights within each row. */
@Composable
private fun SelectionTileGrid(count: Int, content: @Composable () -> Unit) {
    val largeText = lumenUsesLargeText()
    Layout(content = content) { measurables, constraints ->
        val gap = LumenSpacing.Md.roundToPx()
        val natural = (LumenTileMinWidth * count + LumenSpacing.Md * (count - 1).coerceAtLeast(0)).roundToPx()
        val width = if (constraints.hasBoundedWidth) constraints.maxWidth else maxOf(natural, constraints.minWidth)
        val columns = lumenTileColumns(width.toDp(), count, largeText)
        val tileWidth = ((width - gap * (columns - 1)) / columns).coerceAtLeast(0)
        val rows = measurables.chunked(columns).map { tiles ->
            val height = tiles.maxOf { it.maxIntrinsicHeight(tileWidth) }
            tiles.map { it.measure(Constraints(tileWidth, tileWidth, minHeight = height)) }
        }
        val heights = rows.map { tiles -> tiles.maxOf { it.height } }
        layout(width, heights.sum() + gap * (rows.size - 1).coerceAtLeast(0)) {
            var y = 0
            rows.forEachIndexed { index, tiles ->
                tiles.forEachIndexed { column, tile -> tile.placeRelative(column * (tileWidth + gap), y) }
                y += heights[index] + gap
            }
        }
    }
}

/**
 * One option that can be on or off. [variant] sets the look; a [LumenSelectionCardVariant.Chip] shows only
 * [icon] and [label]. Inside a [LumenChoiceList] the card is a row of the list's frame.
 */
@Composable
fun LumenCheckboxCard(label: String, checked: Boolean, onCheckedChange: (Boolean) -> Unit, modifier: Modifier = Modifier,
    description: String? = null, icon: LumenIconResource? = null, variant: LumenSelectionCardVariant = LumenSelectionCardVariant.Outline,
    invalid: Boolean = false, enabled: Boolean = true, addon: (@Composable () -> Unit)? = null) {
    val disabled = !enabled
    SelectionCard(label, description, checked, disabled, invalid, variant, icon, modifier, false, { onCheckedChange(!checked) }, addon)
}

/**
 * One choice among cards. Horizontal tiles share equal columns, and chips wrap at their own width.
 * Inside a [LumenChoiceList] the options are rows of the list's frame, and [label] only names the group for
 * assistive technology, because the list shows its own legend.
 */
@Composable
fun LumenRadioCardGroup(label: String, options: List<LumenSelectionCardOption>, value: String?, onValueChange: (String) -> Unit,
    modifier: Modifier = Modifier, variant: LumenSelectionCardVariant = LumenSelectionCardVariant.Outline,
    orientation: Orientation = Orientation.Vertical, errorMessage: String? = null, enabled: Boolean = true) {
    val disabled = !enabled
    require(options.map { it.value }.distinct().size == options.size) { "Radio values must be unique." }
    val group = modifier.selectableGroup().semantics { contentDescription = label; errorMessage?.let { error(it) } }
    val card: @Composable (LumenSelectionCardOption, Modifier) -> Unit = { option, cardModifier ->
        SelectionCard(option.label, option.description, option.value == value, disabled || option.disabled, errorMessage != null,
            variant, option.icon, cardModifier, true, { onValueChange(option.value) }, null)
    }
    if (LocalLumenChoiceRow.current) {
        val colors = LocalLumenTheme.current.colors
        Column(group.fillMaxWidth()) {
            options.forEachIndexed { index, option ->
                if (index > 0) Box(Modifier.fillMaxWidth().height(1.dp).background(colors.line))
                card(option, Modifier)
            }
            errorMessage?.let { Text(it, Modifier.padding(start = LumenSpacing.Lg, end = LumenSpacing.Lg, bottom = LumenSpacing.Md)
                .semantics { liveRegion = LiveRegionMode.Polite }, color = colors.danger, style = lumenTextStyle(14.sp)) }
        }
        return
    }
    Column(group, verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
        ChoiceLegend(label, null, errorMessage)
        val horizontal = orientation == Orientation.Horizontal
        when {
            variant == LumenSelectionCardVariant.Chip && horizontal ->
                FlowRow(horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm), verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)) {
                    options.forEach { option -> card(option, Modifier) }
                }
            variant == LumenSelectionCardVariant.Chip ->
                Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)) { options.forEach { option -> card(option, Modifier) } }
            variant == LumenSelectionCardVariant.Tile && horizontal ->
                SelectionTileGrid(options.size) { options.forEach { option -> card(option, Modifier) } }
            horizontal ->
                FlowRow(horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Md), verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
                    options.forEach { option -> card(option, Modifier.widthIn(max = 280.dp)) }
                }
            else -> options.forEach { option -> card(option, Modifier.fillMaxWidth()) }
        }
    }
}
