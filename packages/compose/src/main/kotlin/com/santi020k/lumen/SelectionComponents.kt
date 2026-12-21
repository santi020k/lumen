package com.santi020k.lumen

import androidx.compose.animation.animateColorAsState
import androidx.compose.foundation.background
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.selection.triStateToggleable
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.CheckboxDefaults
import androidx.compose.material3.TriStateCheckbox
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.RadioButton
import androidx.compose.material3.RadioButtonDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.dropShadow
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.state.ToggleableState
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

@Immutable
data class LumenSelectionOption(
    val value: String,
    val label: String,
    val description: String? = null,
    val enabled: Boolean = true
)

/**
 * A labeled checkbox. An [indeterminate] box shows a dash for a partly selected group and is
 * announced as mixed; activating it reports `true`.
 */
@Composable
fun LumenCheckbox(
    label: String,
    checked: Boolean,
    onCheckedChange: (Boolean) -> Unit,
    modifier: Modifier = Modifier,
    description: String? = null,
    enabled: Boolean = true,
    indeterminate: Boolean = false
) {
    val colors = LocalLumenTheme.current.colors
    val state = lumenCheckboxState(checked, indeterminate)

    Row(
        modifier = modifier
            .fillMaxWidth()
            .heightIn(min = LumenButtonMetrics.resolve(LumenControlSize.Md).minHeight)
            .triStateToggleable(
                state = state,
                enabled = enabled,
                role = Role.Checkbox,
                onClick = { onCheckedChange(lumenCheckboxNextValue(checked, indeterminate)) }
            )
            // The visible label and description name the merged row; a content description would repeat them.
            .padding(vertical = LumenSpacing.Sm),
        horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Md),
        verticalAlignment = Alignment.Top
    ) {
        TriStateCheckbox(
            state = state,
            onClick = null,
            modifier = Modifier.clearAndSetSemantics {},
            enabled = enabled,
            colors = CheckboxDefaults.colors(
                checkedColor = colors.brandSolid,
                uncheckedColor = colors.line,
                checkmarkColor = colors.onBrand,
                disabledCheckedColor = colors.brandSolid.copy(alpha = 0.52f),
                disabledUncheckedColor = colors.line.copy(alpha = 0.52f)
            )
        )
        Column(
            modifier = Modifier.weight(1f).padding(top = 2.dp),
            verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)
        ) {
            Text(
                text = label,
                color = if (enabled) colors.ink else colors.inkMuted,
                style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.SemiBold)
            )
            if (description != null) {
                Text(text = description, color = colors.inkMuted, style = MaterialTheme.typography.bodySmall)
            }
        }
    }
}

/** The shown checkbox state: an indeterminate box overrides [checked]. */
internal fun lumenCheckboxState(checked: Boolean, indeterminate: Boolean): ToggleableState = when {
    indeterminate -> ToggleableState.Indeterminate
    checked -> ToggleableState.On
    else -> ToggleableState.Off
}

/** The value a checkbox reports when activated: a mixed box becomes checked. */
internal fun lumenCheckboxNextValue(checked: Boolean, indeterminate: Boolean): Boolean = indeterminate || !checked

@Composable
fun LumenRadioGroup(
    label: String,
    options: List<LumenSelectionOption>,
    value: String,
    onValueChange: (String) -> Unit,
    modifier: Modifier = Modifier,
    showLabel: Boolean = true
) {
    val colors = LocalLumenTheme.current.colors

    Column(
        modifier = modifier
            .fillMaxWidth()
            .selectableGroup()
            .semantics { contentDescription = label },
        verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)
    ) {
        if (showLabel) {
            Text(
                text = label,
                color = colors.ink,
                style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.SemiBold)
            )
        }
        options.forEach { option ->
            val selected = value == option.value

            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .heightIn(min = LumenButtonMetrics.resolve(LumenControlSize.Md).minHeight)
                    .selectable(
                        selected = selected,
                        enabled = option.enabled,
                        role = Role.RadioButton,
                        onClick = { onValueChange(option.value) }
                    )
                    .padding(vertical = LumenSpacing.Sm),
                horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Md),
                verticalAlignment = Alignment.Top
            ) {
                RadioButton(
                    selected = selected,
                    onClick = null,
                    modifier = Modifier.clearAndSetSemantics {},
                    enabled = option.enabled,
                    colors = RadioButtonDefaults.colors(
                        selectedColor = colors.brandSolid,
                        unselectedColor = colors.line,
                        disabledSelectedColor = colors.brandSolid.copy(alpha = 0.52f),
                        disabledUnselectedColor = colors.line.copy(alpha = 0.52f)
                    )
                )
                Column(
                    modifier = Modifier.weight(1f).padding(top = 2.dp),
                    verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)
                ) {
                    Text(text = option.label, color = colors.ink, style = MaterialTheme.typography.bodyMedium)
                    if (option.description != null) {
                        Text(
                            text = option.description,
                            color = colors.inkMuted,
                            style = MaterialTheme.typography.bodySmall
                        )
                    }
                }
            }
        }
    }
}


/** The web segmented track: a 1 dp border, 3 dp inset padding, and 3 dp gaps between options. */
internal val LumenSegmentedTrackPadding: Dp = 3.dp
internal val LumenSegmentedTrackRadius: Dp = 8.dp
internal val LumenSegmentedOptionRadius: Dp = 6.dp

/** The selected segment's lift, `0 1px 2px` in ink at 12 %, as on the web. */
internal fun lumenSegmentedSelectedShadow(colors: LumenColorPalette): LumenShadowToken =
    LumenShadowToken(color = colors.ink, opacity = 0.12f, offsetX = 0.dp, offsetY = 1.dp, blur = 2.dp, spread = 0.dp)

/**
 * Segment widths in px for a track with [available] px between its insets. A [fill] track shares
 * the width equally. Otherwise segments keep their natural widths, as the web's inline-flex track;
 * when those overflow, every segment wider than a common cap narrows to it, so the track fits.
 */
internal fun lumenSegmentedWidths(natural: List<Int>, available: Int, spacing: Int, fill: Boolean): List<Int> {
    if (natural.isEmpty()) return emptyList()
    val room = (available.toLong() - spacing.toLong() * (natural.size - 1)).coerceAtLeast(0L)
    if (fill) {
        val share = room / natural.size
        val remainder = room - share * natural.size
        return List(natural.size) { index -> (share + if (index < remainder) 1 else 0).toInt() }
    }
    if (natural.sumOf { it.toLong() } <= room) return natural
    var remaining = room
    var open = natural.size
    for (width in natural.sorted()) {
        if (width.toLong() * open > remaining) break
        remaining -= width
        open -= 1
    }
    val cap = if (open > 0) remaining / open else 0L
    return natural.map { minOf(it.toLong(), cap).toInt() }
}

/**
 * A labeled choice of mutually exclusive options on a track. The track hugs its segments, as the
 * web's inline segmented control; give it `Modifier.fillMaxWidth()` or another fixed width and the
 * segments share that width equally. Segments that would overflow the available width narrow and
 * truncate their labels. At 2x font scale, [adaptive] presents the same choices as wrapping radio
 * rows, preserving the controlled selection, disabled options and group name.
 */
@Composable
fun LumenSegmentedControl(
    label: String,
    options: List<LumenSelectionOption>,
    value: String,
    onValueChange: (String) -> Unit,
    modifier: Modifier = Modifier,
    showLabel: Boolean = true,
    adaptive: Boolean = true
) {
    if (adaptive && lumenUsesLargeText()) {
        LumenRadioGroup(label, options, value, onValueChange, modifier, showLabel)
        return
    }
    val theme = LocalLumenTheme.current
    val colors = theme.colors
    val radiusScale = theme.appearance.radiusScale
    val borderWidth = lumenStructuralBorderWidth(LocalLumenNamedTheme.current, 1.dp)
    val trackRadius = LumenSegmentedTrackRadius * radiusScale
    val optionShape = RoundedCornerShape(LumenSegmentedOptionRadius * radiusScale)
    val selectedShadow = lumenSegmentedSelectedShadow(colors).scaled(theme.appearance.elevationScale)
    // The track draws inside a 48 dp hit row; each option's hit slot spans the full row height.
    val hitInset = LumenSpacing.Xs

    Layout(
        modifier = modifier,
        content = {
            if (showLabel) {
                Text(
                    text = label,
                    color = colors.ink,
                    style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.SemiBold)
                )
            }
            Layout(
                modifier = Modifier
                    .drawBehind {
                        val inset = hitInset.toPx()
                        val stroke = borderWidth.toPx()
                        val radius = trackRadius.toPx()
                        val trackSize = Size(size.width, (size.height - inset * 2).coerceAtLeast(0f))
                        drawRoundRect(colors.surfaceStrong, Offset(0f, inset), trackSize, CornerRadius(radius))
                        drawRoundRect(
                            color = colors.line,
                            topLeft = Offset(stroke / 2, inset + stroke / 2),
                            size = Size(trackSize.width - stroke, (trackSize.height - stroke).coerceAtLeast(0f)),
                            cornerRadius = CornerRadius((radius - stroke / 2).coerceAtLeast(0f)),
                            style = Stroke(stroke)
                        )
                    }
                    .selectableGroup()
                    .semantics { contentDescription = label },
                content = {
                    options.forEach { option ->
                        LumenSegment(option, value == option.value, hitInset + borderWidth, optionShape, selectedShadow) {
                            onValueChange(option.value)
                        }
                    }
                }
            ) { segments, constraints ->
                val inset = (borderWidth + LumenSegmentedTrackPadding).roundToPx()
                val spacing = LumenSegmentedTrackPadding.roundToPx()
                // A fixed width, such as fillMaxWidth, shares it; any other width hugs the segments.
                val fill = constraints.hasFixedWidth
                val available = if (constraints.hasBoundedWidth) constraints.maxWidth - inset * 2 else Int.MAX_VALUE
                val natural = if (fill) segments.map { 0 } else segments.map { it.maxIntrinsicWidth(Constraints.Infinity) }
                val widths = lumenSegmentedWidths(natural, available.coerceAtLeast(0), spacing, fill)
                val contentHeight = segments.zip(widths).maxOfOrNull { (segment, width) -> segment.minIntrinsicHeight(width) } ?: 0
                val height = maxOf(LumenMinTouchTarget.roundToPx(), contentHeight)
                    .coerceIn(constraints.minHeight, constraints.maxHeight)
                val placeables = segments.zip(widths) { segment, width -> segment.measure(Constraints.fixed(width, height)) }
                val contentWidth = widths.sum() + spacing * (widths.size - 1).coerceAtLeast(0) + inset * 2
                val width = if (fill) constraints.maxWidth else contentWidth.coerceIn(constraints.minWidth, constraints.maxWidth)

                layout(width, height) {
                    var x = inset
                    placeables.forEach { placeable ->
                        placeable.placeRelative(x, 0)
                        x += placeable.width + spacing
                    }
                }
            }
        }
    ) { parts, constraints ->
        val fill = constraints.hasFixedWidth
        val labelPlaceable = if (parts.size > 1) parts.first().measure(Constraints(maxWidth = constraints.maxWidth)) else null
        val gap = if (labelPlaceable == null) 0 else LumenSpacing.Sm.roundToPx()
        val labelHeight = (labelPlaceable?.height ?: 0) + gap
        val trackMaxHeight = if (constraints.hasBoundedHeight) {
            (constraints.maxHeight - labelHeight).coerceAtLeast(0)
        } else {
            Constraints.Infinity
        }
        // The track takes a fixed width on to its segments; otherwise it measures loose and hugs them.
        val track = parts.last().measure(
            if (fill) {
                Constraints.fixedWidth(constraints.maxWidth).copy(maxHeight = trackMaxHeight)
            } else {
                Constraints(maxWidth = constraints.maxWidth, maxHeight = trackMaxHeight)
            }
        )
        val width = if (fill) {
            constraints.maxWidth
        } else {
            maxOf(labelPlaceable?.width ?: 0, track.width).coerceIn(constraints.minWidth, constraints.maxWidth)
        }
        val height = (labelHeight + track.height).coerceIn(constraints.minHeight, constraints.maxHeight)

        layout(width, height) {
            labelPlaceable?.placeRelative(0, 0)
            track.placeRelative(0, labelHeight)
        }
    }
}

/** One segment: a full-height radio hit slot around the inset pill that lifts when selected. */
@Composable
private fun LumenSegment(
    option: LumenSelectionOption,
    selected: Boolean,
    trackInset: Dp,
    shape: RoundedCornerShape,
    selectedShadow: LumenShadowToken,
    onSelect: () -> Unit
) {
    val theme = LocalLumenTheme.current
    val colors = theme.colors
    val interaction = remember { MutableInteractionSource() }
    val focused by interaction.collectIsFocusedAsState()
    val fill by animateColorAsState(
        if (selected) colors.surface else Color.Transparent,
        lumenTween(),
        label = "segment fill"
    )
    val textColor by animateColorAsState(
        if (selected) colors.ink else colors.inkSoft,
        lumenTween(),
        label = "segment text"
    )

    Box(
        modifier = Modifier
            .selectable(
                selected = selected,
                interactionSource = interaction,
                indication = null,
                enabled = option.enabled,
                role = Role.RadioButton,
                onClick = onSelect
            )
            .padding(vertical = trackInset + LumenSegmentedTrackPadding)
            .alpha(if (option.enabled) 1f else LumenGhostDisabledOpacity),
        contentAlignment = Alignment.Center
    ) {
        Box(
            modifier = Modifier
                .fillMaxSize()
                .then(
                    if (selected && theme.appearance.elevationScale > 0f) {
                        Modifier.dropShadow(shape, selectedShadow.toShadow())
                    } else {
                        Modifier
                    }
                )
                .background(fill, shape)
                .lumenFocusRing(focused, colors.brand, shape)
                .padding(horizontal = 14.dp, vertical = 6.dp),
            contentAlignment = Alignment.Center
        ) {
            Text(
                text = option.label,
                color = textColor,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
                style = lumenTextStyle(14.sp, LumenTypography.MediumWeight, 21.sp)
            )
        }
    }
}

/** The web tab: 36 dp tall at rest inside a 48 dp hit slot, with 7 × 12 dp padding. */
internal val LumenTabMinHeight: Dp = LumenControlMetrics.SmHeight

/**
 * Tab labels use 600: the web's 650 falls between the bundled instances, and the nearest heavier
 * match would jump to bold.
 */
internal const val LumenTabLabelWeight: Int = LumenTypography.SemiboldWeight

@Composable
fun LumenTabs(
    label: String,
    options: List<LumenSelectionOption>,
    value: String,
    onValueChange: (String) -> Unit,
    modifier: Modifier = Modifier,
    panelAccessibilityLabel: String? = null,
    content: @Composable (String) -> Unit
) {
    val colors = LocalLumenTheme.current.colors
    val selectedLabel = options.firstOrNull { it.value == value }?.label ?: value
    val selectedIndex = options.indexOfFirst { it.value == value }
    val tabListState = rememberLazyListState()
    val trackShape = lumenScopedShape(LumenSurfaceRadius.Md)
    val tabShape = lumenScopedShape(LumenSurfaceRadius.Sm)
    val selectedDepth = lumenScopedDepth(LumenShadowLevel.Sm)
    // A transparent hairline border and a 4 dp inset frame the tabs, as on the web.
    val trackInset = lumenStructuralBorderWidth(LocalLumenNamedTheme.current, 1.dp) + LumenSpacing.Xs

    LaunchedEffect(selectedIndex) {
        if (selectedIndex >= 0) tabListState.animateScrollToItem(selectedIndex)
    }

    Column(
        modifier = modifier.fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(LumenSpacing.Lg)
    ) {
        LazyRow(
            modifier = Modifier
                .clip(trackShape)
                .background(colors.surfaceMuted)
                .selectableGroup()
                .semantics { contentDescription = label },
            state = tabListState,
            contentPadding = PaddingValues(horizontal = trackInset),
            horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Xs),
            verticalAlignment = Alignment.CenterVertically
        ) {
            itemsIndexed(options, key = { _, option -> option.value }) { _, option ->
                val selected = option.value == value
                val interaction = remember { MutableInteractionSource() }
                val pressed by interaction.collectIsPressedAsState()
                val focused by interaction.collectIsFocusedAsState()
                val fill by animateColorAsState(
                    if (selected) colors.surface else Color.Transparent,
                    lumenTween(),
                    label = "tab fill"
                )
                val textColor by animateColorAsState(
                    if (selected || (pressed && option.enabled)) colors.ink else colors.inkSoft,
                    lumenTween(),
                    label = "tab text"
                )

                Box(
                    modifier = Modifier
                        .heightIn(min = LumenMinTouchTarget)
                        .widthIn(min = LumenMinTouchTarget)
                        .selectable(
                            selected = selected,
                            interactionSource = interaction,
                            indication = null,
                            enabled = option.enabled,
                            role = Role.Tab,
                            onClick = { onValueChange(option.value) }
                        )
                        .alpha(if (option.enabled) 1f else LumenGhostDisabledOpacity),
                    contentAlignment = Alignment.Center
                ) {
                    Box(
                        modifier = Modifier
                            .heightIn(min = LumenTabMinHeight)
                            .lumenDepth(if (selected) selectedDepth else LumenDepth.None, tabShape)
                            .background(fill, tabShape)
                            .lumenFocusRing(focused, colors.brand, tabShape)
                            .padding(horizontal = LumenSpacing.Md, vertical = 7.dp),
                        contentAlignment = Alignment.Center
                    ) {
                        Text(
                            text = option.label,
                            color = textColor,
                            maxLines = 1,
                            style = lumenTextStyle(14.sp, LumenTabLabelWeight, 21.sp)
                        )
                    }
                }
            }
        }
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .semantics { contentDescription = panelAccessibilityLabel ?: selectedLabel }
        ) {
            content(value)
        }
    }
}
