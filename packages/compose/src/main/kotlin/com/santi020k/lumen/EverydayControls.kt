package com.santi020k.lumen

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
import androidx.compose.ui.semantics.*
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

enum class LumenAccordionType { Single, Multiple }
enum class LumenAccordionVariant { Default, Flush, Hairline }
enum class LumenAccordionIcon { Chevron, Plus, None }
enum class LumenSelectionCardVariant { Outline, Soft }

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

/** Controlled expansion; collapsed bodies leave both the composition and accessibility tree. */
@Composable
fun LumenAccordion(
    items: List<LumenAccordionItem>, expanded: Set<String>, onExpandedChange: (Set<String>) -> Unit,
    modifier: Modifier = Modifier, type: LumenAccordionType = LumenAccordionType.Multiple,
    variant: LumenAccordionVariant = LumenAccordionVariant.Default, icon: LumenAccordionIcon = LumenAccordionIcon.Chevron,
    expandedLabel: String = "Expanded", collapsedLabel: String = "Collapsed", content: @Composable (LumenAccordionItem) -> Unit
) {
    require(items.map { it.value }.distinct().size == items.size) { "Accordion values must be unique." }
    val colors = LocalLumenTheme.current.colors
    val effectiveExpanded = lumenAccordionExpansion(items, expanded, type)
    Column(modifier, verticalArrangement = Arrangement.spacedBy(if (variant == LumenAccordionVariant.Default) LumenSpacing.Md else 0.dp)) {
        items.forEach { item -> key(item.value) {
            val open = item.value in effectiveExpanded
            val interaction = remember { MutableInteractionSource() }
            val focused by interaction.collectIsFocusedAsState()
            val pressed by interaction.collectIsPressedAsState()
            val shape = lumenScopedShape(LumenSurfaceRadius.Lg)
            val rotation by animateFloatAsState(if (open) 180f else 0f, lumenTween(LumenMotion.FastDurationMillis), label = "accordion indicator")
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
                    if (variant == LumenAccordionVariant.Flush && open) Box(Modifier.size(3.dp, 20.dp).background(colors.brand, CircleShape))
                    Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)) {
                        Text(item.title, color = if (variant == LumenAccordionVariant.Hairline && pressed) colors.brand else colors.ink,
                            style = lumenTextStyle(15.sp, LumenTypography.SemiboldWeight))
                        item.description?.let { Text(it, color = colors.inkSoft, style = lumenTextStyle(13.sp)) }
                    }
                    if (icon != LumenAccordionIcon.None) Box(
                        Modifier.size(32.dp).clearAndSetSemantics {}.then(if (framed) Modifier.background(if (open) colors.surfaceStrong else colors.surfaceMuted, CircleShape) else Modifier),
                        contentAlignment = Alignment.Center
                    ) {
                        LumenGlyph(if (icon == LumenAccordionIcon.Chevron) LumenChromeIcons.ChevronDown else if (open) LumenChromeIcons.Minus else LumenChromeIcons.Plus,
                            16.dp, if (open) colors.ink else colors.inkMuted, rotation = if (icon == LumenAccordionIcon.Chevron) rotation else 0f)
                    }
                }
                if (open) Box(Modifier.padding(start = LumenSpacing.Lg, end = LumenSpacing.Lg, bottom = LumenSpacing.Lg)) {
                    LumenSoftContentSlot(colors.inkSoft, lumenTextStyle(14.sp, lineHeight = 22.4.sp)) { content(item) }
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
    val shape = lumenScopedShape(LumenSurfaceRadius.Sm)
    val fill by animateColorAsState(if (active) colors.brandSoft else Color.Transparent, lumenTween(LumenMotion.StandardDurationMillis), label = "toggle fill")
    Row(modifier.heightIn(min = LumenMinTouchTarget).widthIn(min = LumenMinTouchTarget)
        .clip(shape).background(fill).border(1.dp, if (active) colors.brand.copy(alpha = 0.28f) else Color.Transparent, shape)
        .toggleable(pressed, interactionSource = interaction, indication = null, enabled = !disabled, role = Role.Button, onValueChange = onPressedChange)
        .semantics(mergeDescendants = true) { contentDescription = label }
        .lumenFocusRing(focused && !disabled, colors.brand, shape).alpha(if (disabled) 0.6f else 1f)
        .padding(horizontal = LumenSpacing.Md, vertical = 7.dp),
        horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm, Alignment.CenterHorizontally), verticalAlignment = Alignment.CenterVertically
    ) {
        icon?.let { LumenGlyph(it, 16.dp, if (active) colors.ink else colors.inkSoft) }
        if (!iconOnly || icon == null) Text(label, Modifier.clearAndSetSemantics {}, color = if (active) colors.ink else colors.inkSoft,
            style = lumenTextStyle(14.sp, LumenTypography.SemiboldWeight))
    }
}

/** Independent pressed values; native Tab/directional focus skips disabled buttons. */
@Composable
fun LumenToggleGroup(label: String, items: List<LumenToggleOption>, pressed: Set<String>, onPressedChange: (Set<String>) -> Unit,
    modifier: Modifier = Modifier, enabled: Boolean = true) {
    val disabled = !enabled
    require(items.map { it.value }.distinct().size == items.size) { "Toggle values must be unique." }
    val colors = LocalLumenTheme.current.colors
    val shape = lumenScopedShape(LumenSurfaceRadius.Md)
    // Inside a toolbar the group is spacing, not a box: it drops its frame and sits 2 dp apart.
    val toolbar = lumenInToolbar()
    val gap = if (toolbar) LumenToolbarMetrics.Gap else LumenSpacing.Xs
    FlowRow(modifier.then(if (toolbar) Modifier else Modifier.background(colors.surface, shape).border(1.dp, colors.line, shape).padding(LumenSpacing.Xs))
        .semantics { contentDescription = label; isTraversalGroup = true },
        horizontalArrangement = Arrangement.spacedBy(gap), verticalArrangement = Arrangement.spacedBy(gap)) {
        items.forEach { item -> key(item.value) {
            LumenToggleButton(item.label, item.value in pressed, { onPressedChange(lumenToggleSelection(pressed, item.value)) }, icon = item.icon,
                enabled = !disabled && !item.disabled)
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

@Composable
private fun SelectionCard(
    label: String, description: String?, selected: Boolean, disabled: Boolean, invalid: Boolean,
    variant: LumenSelectionCardVariant, icon: LumenIconResource?, modifier: Modifier,
    radio: Boolean, onClick: () -> Unit, addon: (@Composable () -> Unit)?
) {
    val colors = LocalLumenTheme.current.colors
    val shape = lumenScopedShape(LumenSurfaceRadius.Lg)
    val interaction = remember { MutableInteractionSource() }
    val focused by interaction.collectIsFocusedAsState()
    val fill by animateColorAsState(when { disabled -> colors.surfaceMuted; selected -> colors.brandSoft; variant == LumenSelectionCardVariant.Soft -> colors.surfaceMuted; else -> colors.surface },
        lumenTween(LumenMotion.FastDurationMillis), label = "selection card fill")
    val edge = when { invalid -> colors.danger; selected -> colors.brand; else -> colors.line }
    Row(modifier.heightIn(min = LumenMinTouchTarget).clip(shape).background(fill).border(if (selected) 2.dp else 1.dp, edge, shape)
        .then(if (radio) Modifier.selectable(selected, interactionSource = interaction, indication = null, enabled = !disabled, role = Role.RadioButton, onClick = onClick)
            else Modifier.toggleable(selected, interactionSource = interaction, indication = null, enabled = !disabled, role = Role.Checkbox, onValueChange = { onClick() }))
        // The visible label and description name the merged card; a content description would repeat them.
        .semantics(mergeDescendants = true) { if (invalid) error("Invalid selection") }
        .lumenFocusRing(focused && !disabled, colors.brand, shape).alpha(if (disabled) 0.6f else 1f).padding(LumenSpacing.Lg),
        horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm), verticalAlignment = Alignment.Top) {
        val marks = lumenSelectionCardMarkColors(colors)
        if (radio) RadioButton(selected, null, Modifier.size(18.dp).clearAndSetSemantics {}, enabled = !disabled,
            colors = RadioButtonDefaults.colors(selectedColor = marks.selected, unselectedColor = marks.unselected))
        else Checkbox(selected, null, Modifier.size(18.dp).clearAndSetSemantics {}, enabled = !disabled,
            colors = CheckboxDefaults.colors(checkedColor = marks.selected, uncheckedColor = marks.unselected, checkmarkColor = marks.checkmark))
        icon?.let { LumenGlyph(it, 18.dp, colors.inkSoft) }
        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)) {
            Text(label, color = colors.ink, style = lumenTextStyle(14.sp, LumenTypography.SemiboldWeight, 19.6.sp))
            description?.let { Text(it, color = colors.inkSoft, style = lumenTextStyle(14.sp)) }
            addon?.invoke()
        }
    }
}

@Composable
fun LumenCheckboxCard(label: String, checked: Boolean, onCheckedChange: (Boolean) -> Unit, modifier: Modifier = Modifier,
    description: String? = null, icon: LumenIconResource? = null, variant: LumenSelectionCardVariant = LumenSelectionCardVariant.Outline,
    invalid: Boolean = false, enabled: Boolean = true, addon: (@Composable () -> Unit)? = null) {
    val disabled = !enabled
    SelectionCard(label, description, checked, disabled, invalid, variant, icon, modifier, false, { onCheckedChange(!checked) }, addon)
}

@Composable
fun LumenRadioCardGroup(label: String, options: List<LumenSelectionCardOption>, value: String?, onValueChange: (String) -> Unit,
    modifier: Modifier = Modifier, variant: LumenSelectionCardVariant = LumenSelectionCardVariant.Outline,
    orientation: Orientation = Orientation.Vertical, errorMessage: String? = null, enabled: Boolean = true) {
    val disabled = !enabled
    require(options.map { it.value }.distinct().size == options.size) { "Radio values must be unique." }
    Column(modifier.selectableGroup().semantics { contentDescription = label; errorMessage?.let { error(it) } }, verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
        ChoiceLegend(label, null, errorMessage)
        if (orientation == Orientation.Horizontal) FlowRow(horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Md), verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
            options.forEach { option -> SelectionCard(option.label, option.description, option.value == value, disabled || option.disabled, errorMessage != null,
                variant, option.icon, Modifier.widthIn(max = 280.dp), true, { onValueChange(option.value) }, null) }
        } else options.forEach { option -> SelectionCard(option.label, option.description, option.value == value, disabled || option.disabled, errorMessage != null,
            variant, option.icon, Modifier.fillMaxWidth(), true, { onValueChange(option.value) }, null) }
    }
}
