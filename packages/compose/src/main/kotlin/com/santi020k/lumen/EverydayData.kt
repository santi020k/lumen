package com.santi020k.lumen

import androidx.compose.animation.core.*
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.focusable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.semantics.*
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

@Immutable
data class LumenTag(val value: String, val label: String, val removable: Boolean = true, val disabled: Boolean = false)

@Immutable
data class LumenDescriptionItem(val label: String, val value: String)

enum class LumenStatusDotTone { Current, Neutral, Brand, Success, Warning, Danger }

internal fun lumenTagFocusAfterRemoval(previous: List<String>, current: List<String>, removed: String): String? {
    val index = previous.indexOf(removed)
    if (index < 0 || removed in current) return null
    val surviving = current.toHashSet()
    for (position in index + 1 until previous.size) {
        if (previous[position] in surviving) return previous[position]
    }
    for (position in index - 1 downTo 0) {
        if (previous[position] in surviving) return previous[position]
    }
    return null
}

/** Controlled tags: removal callbacks never silently change the host's collection. */
@Composable
fun LumenTagGroup(label: String, tags: List<LumenTag>, modifier: Modifier = Modifier,
    onRemove: ((String) -> Unit)? = null, removeLabel: (String) -> String = { "Remove $it" }) {
    val tagIds = tags.map { it.value }
    require(tagIds.distinct().size == tags.size) { "Tag values must be unique." }
    val colors = LocalLumenTheme.current.colors
    val groupFocus = remember { FocusRequester() }
    val values = tags.filter { it.removable && !it.disabled && onRemove != null }.map { it.value }
    val requesters = remember(values) { values.associateWith { FocusRequester() } }
    var beforeRemoval by remember { mutableStateOf<List<String>>(emptyList()) }
    var removed by remember { mutableStateOf<String?>(null) }
    var groupFocused by remember { mutableStateOf(false) }
    val pending = removed
    val removalApplied = pending != null && pending !in tagIds
    val next = if (pending != null && removalApplied) lumenTagFocusAfterRemoval(beforeRemoval, values, pending) else null
    val groupFallback = removalApplied && next == null
    LaunchedEffect(tagIds, values, removed) {
        if (removalApplied) {
            if (next == null) groupFocus.requestFocus() else requesters[next]?.requestFocus()
            removed = null
        }
    }
    Box(modifier
        // Empty FlowRow content measures zero; keep fallback focus on this stable outer surface.
        .then(if (tags.isEmpty()) Modifier.sizeIn(minWidth = LumenMinTouchTarget, minHeight = LumenMinTouchTarget) else Modifier)
        .lumenFocusRing(groupFocused, colors.brand, lumenScopedShape(LumenSurfaceRadius.Sm))
        .focusRequester(groupFocus).onFocusChanged { groupFocused = it.isFocused }
        // Keep fallback focus after acknowledging removal until focus moves to another control.
        .focusable(enabled = values.isEmpty() || groupFallback || groupFocused).semantics {
        contentDescription = label; isTraversalGroup = true; collectionInfo = CollectionInfo(tags.size, 1)
    }, propagateMinConstraints = true) {
        FlowRow(horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm), verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
            tags.forEachIndexed { index, tag -> key(tag.value) {
                val tagShape = lumenScopedShape(LumenSurfaceRadius.Sm)
                // The web tag: a 28dp pill with 9dp inline padding and a 6dp gap before the remove circle.
                Row(Modifier.heightIn(min = LumenTagMinHeight).background(colors.brandSoft, tagShape).border(1.dp, colors.line, tagShape)
                    .semantics { collectionItemInfo = CollectionItemInfo(index, 1, 0, 1) }
                    .padding(horizontal = LumenTagInlinePadding),
                    horizontalArrangement = Arrangement.spacedBy(LumenTagGap), verticalAlignment = Alignment.CenterVertically) {
                    Text(tag.label, Modifier.padding(vertical = 4.dp),
                        color = if (tag.disabled) colors.inkMuted else colors.ink, style = lumenTextStyle(13.sp, LumenTypography.SemiboldWeight))
                    if (onRemove != null && tag.removable) {
                        val requester = requesters[tag.value]
                        LumenTagRemoveButton(removeLabel(tag.label), enabled = !tag.disabled, onClick = {
                            beforeRemoval = values
                            removed = tag.value
                            onRemove(tag.value)
                        }, modifier = if (requester == null) Modifier else Modifier.focusRequester(requester))
                    }
                }
            } }
        }
    }
}

internal val LumenTagMinHeight = 28.dp
internal val LumenTagInlinePadding = 9.dp
internal val LumenTagGap = 6.dp
internal val LumenTagRemoveSize = 18.dp

/**
 * The web's 18dp remove circle. It keeps no 48dp layout box: Compose hit testing extends a small
 * pointer target to the platform minimum touch size, and its semantics report those touch bounds.
 */
@Composable
private fun LumenTagRemoveButton(label: String, enabled: Boolean, onClick: () -> Unit, modifier: Modifier = Modifier) {
    val colors = LocalLumenTheme.current.colors
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val focused by interaction.collectIsFocusedAsState()
    val active = pressed && enabled
    Box(modifier.size(LumenTagRemoveSize)
        .clickable(interactionSource = interaction, indication = null, enabled = enabled, role = Role.Button, onClick = onClick)
        .semantics { contentDescription = label }
        .alpha(if (enabled) 1f else LumenGhostDisabledOpacity)
        .background(colors.ink.copy(alpha = if (active) 0.16f else 0.1f), CircleShape)
        .lumenFocusRing(focused && enabled, colors.brand, CircleShape),
        contentAlignment = Alignment.Center) {
        LumenGlyph(LumenChromeIcons.X, 12.dp, if (active) colors.ink else colors.inkSoft)
    }
}

/** Terms and values read together; terms are not promoted to document headings. */
@Composable
fun LumenDescriptions(items: List<LumenDescriptionItem>, modifier: Modifier = Modifier, columns: Int = 1, label: String? = null) {
    val colors = LocalLumenTheme.current.colors
    val count = columns.coerceIn(1, items.size.coerceAtLeast(1))
    val shape = RoundedCornerShape(8.dp * LocalLumenTheme.current.appearance.radiusScale)
    // The frame and the 1dp gaps that draw the dividers share the web's softened surface line.
    val line = lumenSurfaceLine()
    Column(modifier.clip(shape).background(line).border(1.dp, line, shape)
        .semantics { label?.let { contentDescription = it }; isTraversalGroup = true },
        verticalArrangement = Arrangement.spacedBy(1.dp)) {
        items.chunked(count).forEach { row -> Row(Modifier.height(IntrinsicSize.Min), horizontalArrangement = Arrangement.spacedBy(1.dp)) {
            row.forEach { item -> Column(Modifier.weight(1f).fillMaxHeight().background(colors.surface)
                .semantics(mergeDescendants = true) {}.padding(horizontal = LumenSpacing.Lg, vertical = LumenSpacing.Md),
                verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)) {
                Text(item.label, color = colors.inkSoft, style = lumenTextStyle(13.sp))
                Text(item.value, color = colors.ink, style = lumenTextStyle(14.sp))
            } }
            repeat(count - row.size) { Spacer(Modifier.weight(1f)) }
        } }
    }
}

/** Decorative without a nonblank label; Current inherits the surrounding content color. */
@Composable
fun LumenStatusDot(modifier: Modifier = Modifier, tone: LumenStatusDotTone = LumenStatusDotTone.Current,
    pulse: Boolean = false, label: String? = null) {
    val colors = LocalLumenTheme.current.colors
    val color = when (tone) {
        LumenStatusDotTone.Current -> LocalContentColor.current
        LumenStatusDotTone.Neutral -> colors.inkMuted
        LumenStatusDotTone.Brand -> colors.brand
        LumenStatusDotTone.Success -> colors.success
        LumenStatusDotTone.Warning -> colors.warning
        LumenStatusDotTone.Danger -> colors.danger
    }
    val reducedMotion = lumenReducedMotion()
    val progress = if (pulse && !reducedMotion) {
        val transition = rememberInfiniteTransition(label = "status pulse")
        val value by transition.animateFloat(0f, 1f, infiniteRepeatable(tween(1600, easing = LinearOutSlowInEasing)), label = "status ring")
        value
    } else 1f
    val name = label?.trim()?.takeIf { it.isNotEmpty() }
    Box(modifier.size(8.dp).clearAndSetSemantics { if (name != null) { contentDescription = name; role = Role.Image } }
        .drawBehind { if (pulse && !reducedMotion) drawCircle(color.copy(alpha = 0.7f * (1f - progress)), radius = size.minDimension / 2f * (1f + 1.4f * progress)) }
        .background(color, CircleShape))
}
