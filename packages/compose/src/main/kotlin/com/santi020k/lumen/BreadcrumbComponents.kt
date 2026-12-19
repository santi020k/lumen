package com.santi020k.lumen

import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.sizeIn
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.layout.SubcomposeLayout
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

@Immutable
data class LumenBreadcrumbItem(val id: String, val label: String, val enabled: Boolean = true)

internal fun lumenBreadcrumbHasValidIds(items: List<LumenBreadcrumbItem>): Boolean {
    val ids = mutableSetOf<String>()
    return items.all { it.id.isNotBlank() && ids.add(it.id) }
}

/** Web breadcrumb separator: a 10 dp chevron at 70 % of the muted ink with 11 dp on each side. */
internal val LumenBreadcrumbSeparatorSize: Dp = 10.dp
internal val LumenBreadcrumbSeparatorMargin: Dp = 11.dp
internal const val LumenBreadcrumbSeparatorOpacity: Float = 0.7f

/**
 * Which crumbs a trail shows in the space it has. [visible] lists item indices in order; when
 * [hidden] is not empty, a "…" overflow item stands for those indices, right after the root when
 * the root is shown and at the start otherwise. [truncateLast] means even the overflow item and the
 * current crumb alone do not fit, so the current crumb ends with an ellipsis.
 */
@Immutable
internal data class LumenBreadcrumbPlan(
    val visible: List<Int>,
    val hidden: List<Int>,
    val truncateLast: Boolean
) {
    /** The position in [visible] after which the overflow item sits, or -1 for the start. */
    val overflowAfter: Int get() = if (hidden.isNotEmpty() && visible.firstOrNull() == 0) 0 else -1
}

/**
 * Plans a trail whose crumbs have natural [widths], divided by [separator] gaps, inside
 * [available]: every crumb when they fit; otherwise the root, a "…" item [overflow] wide, and as
 * many trailing crumbs as fit (the current crumb always among them); then the "…" item and the
 * current crumb alone; and only as the last resort a current crumb truncated with an ellipsis.
 */
internal fun lumenBreadcrumbPlan(widths: List<Int>, separator: Int, overflow: Int, available: Int): LumenBreadcrumbPlan {
    val count = widths.size
    if (count == 0) return LumenBreadcrumbPlan(emptyList(), emptyList(), truncateLast = false)
    val last = count - 1
    if (widths.sumOf { it.toLong() } + separator.toLong() * last <= available) {
        return LumenBreadcrumbPlan(widths.indices.toList(), emptyList(), truncateLast = false)
    }
    if (count == 1) return LumenBreadcrumbPlan(listOf(0), emptyList(), truncateLast = true)
    // Keep the root and the longest tail that fits, hiding at least one middle crumb. The tail grows
    // from the current crumb backwards, so long trails plan in linear time.
    val budget = available.toLong() - widths[0] - separator * 2L - overflow
    var tailWidth = widths[last].toLong()
    var firstTail = last
    if (last >= 2 && tailWidth <= budget) {
        while (firstTail - 1 >= 2 && tailWidth + separator + widths[firstTail - 1] <= budget) {
            firstTail -= 1
            tailWidth += separator.toLong() + widths[firstTail]
        }
        return LumenBreadcrumbPlan(listOf(0) + (firstTail..last).toList(), (1 until firstTail).toList(), truncateLast = false)
    }
    return LumenBreadcrumbPlan(
        visible = listOf(last),
        hidden = (0 until last).toList(),
        truncateLast = overflow.toLong() + separator + widths[last] > available
    )
}

private enum class BreadcrumbSlot { Measure, Content }

/**
 * A breadcrumb trail. Ancestors are quiet links and the current location is semibold ink that is
 * never clipped mid-word: when the trail is too long, middle crumbs collapse into a "…" item named
 * [overflowLabel] whose menu lists them. The current crumb ends with an ellipsis only when even the
 * "…" item and the current crumb alone do not fit.
 */
@Composable
fun LumenBreadcrumb(
    label: String,
    items: List<LumenBreadcrumbItem>,
    onNavigate: (String) -> Unit,
    modifier: Modifier = Modifier,
    currentLabel: String = "Current",
    enabled: Boolean = true,
    overflowLabel: String = "Show hidden locations"
) {
    val trail = if (lumenBreadcrumbHasValidIds(items)) items else emptyList()
    val linkStyle = lumenTextStyle(14.sp, LumenTypography.MediumWeight)
    val currentStyle = lumenTextStyle(14.sp, LumenTypography.SemiboldWeight)
    SubcomposeLayout(modifier.semantics { contentDescription = label }) { constraints ->
        // Natural widths come from plain text without semantics, so the measuring pass never
        // exposes duplicate nodes.
        val natural = subcompose(BreadcrumbSlot.Measure) {
            trail.forEachIndexed { index, item ->
                Text(item.label, style = if (index == trail.lastIndex) currentStyle else linkStyle, maxLines = 1,
                    softWrap = false, modifier = Modifier.clearAndSetSemantics {})
            }
        }.map { it.measure(Constraints()).width }
        val target = LumenMinTouchTarget.roundToPx()
        val widths = natural.mapIndexed { index, width -> if (index == trail.lastIndex) width else maxOf(width, target) }
        val separator = LumenBreadcrumbSeparatorSize.roundToPx() + LumenBreadcrumbSeparatorMargin.roundToPx() * 2
        val available = if (constraints.hasBoundedWidth) constraints.maxWidth else Int.MAX_VALUE
        val plan = lumenBreadcrumbPlan(widths, separator, target, available)
        val parts = subcompose(BreadcrumbSlot.Content) {
            BreadcrumbTrail(trail, plan, enabled, currentLabel, overflowLabel, linkStyle, currentStyle, onNavigate)
        }
        // The current crumb is the last part; when it must truncate it gets whatever the others leave.
        val othersWidth = plan.visible.dropLast(1).sumOf { widths[it] } +
            (if (plan.hidden.isEmpty()) 0 else target) +
            separator * (plan.visible.size - 1 + if (plan.hidden.isEmpty()) 0 else 1)
        val lastPartMax = (available - othersWidth +
            if (plan.visible.size > 1 || plan.hidden.isNotEmpty()) separator else 0).coerceAtLeast(0)
        val placeables = parts.mapIndexed { index, part ->
            part.measure(if (index == parts.lastIndex && plan.truncateLast) Constraints(maxWidth = lastPartMax) else Constraints())
        }
        val height = maxOf(placeables.maxOfOrNull { it.height } ?: 0, constraints.minHeight)
        val width = placeables.sumOf { it.width }.coerceIn(constraints.minWidth, available)
        layout(width, height) {
            var x = 0
            placeables.forEach { placeable ->
                placeable.placeRelative(x, (height - placeable.height) / 2)
                x += placeable.width
            }
        }
    }
}

/** The shown crumbs in order, each after its separator, with the "…" item where the plan puts it. */
@Composable
private fun BreadcrumbTrail(
    trail: List<LumenBreadcrumbItem>,
    plan: LumenBreadcrumbPlan,
    enabled: Boolean,
    currentLabel: String,
    overflowLabel: String,
    linkStyle: TextStyle,
    currentStyle: TextStyle,
    onNavigate: (String) -> Unit
) {
    val overflowFirst = plan.hidden.isNotEmpty() && plan.overflowAfter == -1
    if (overflowFirst) BreadcrumbOverflow(trail, plan.hidden, enabled, overflowLabel, onNavigate)
    plan.visible.forEachIndexed { position, index ->
        val separated = position > 0 || overflowFirst
        val item = trail[index]
        if (index == trail.lastIndex) {
            BreadcrumbSeparated(separated) {
                BreadcrumbCurrent(item, currentLabel, currentStyle, plan.truncateLast)
            }
        } else {
            BreadcrumbSeparated(separated) { BreadcrumbLink(item, enabled, linkStyle, onNavigate) }
        }
        if (position == plan.overflowAfter) {
            BreadcrumbSeparated(true) { BreadcrumbOverflow(trail, plan.hidden, enabled, overflowLabel, onNavigate) }
        }
    }
}

/** A crumb with its leading chevron separator, or the crumb alone at the start of the trail. */
@Composable
private fun BreadcrumbSeparated(separated: Boolean, content: @Composable () -> Unit) {
    if (!separated) {
        content()
        return
    }
    val colors = LocalLumenTheme.current.colors
    Row(verticalAlignment = Alignment.CenterVertically) {
        LumenGlyph(
            name = LumenChromeIcons.ChevronRight,
            size = LumenBreadcrumbSeparatorSize,
            tint = colors.inkMuted,
            modifier = Modifier
                .padding(horizontal = LumenBreadcrumbSeparatorMargin)
                .alpha(LumenBreadcrumbSeparatorOpacity)
                .clearAndSetSemantics {},
            mirrored = lumenIsRtl()
        )
        content()
    }
}

@Composable
private fun BreadcrumbCurrent(item: LumenBreadcrumbItem, currentLabel: String, style: TextStyle, truncate: Boolean) {
    Text(
        item.label,
        color = LocalLumenTheme.current.colors.ink,
        style = style,
        maxLines = 1,
        softWrap = false,
        overflow = if (truncate) TextOverflow.Ellipsis else TextOverflow.Clip,
        modifier = Modifier.semantics {
            selected = true
            stateDescription = currentLabel
        }
    )
}

@Composable
private fun BreadcrumbLink(item: LumenBreadcrumbItem, enabled: Boolean, style: TextStyle, onNavigate: (String) -> Unit) {
    val colors = LocalLumenTheme.current.colors
    val active = enabled && item.enabled
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val focused by interaction.collectIsFocusedAsState()
    val shape = lumenScopedShape(LumenSurfaceRadius.Sm)
    // The link keeps a 48 dp hit slot around text that sits flush with its separators.
    Box(
        Modifier
            .sizeIn(minWidth = LumenMinTouchTarget, minHeight = LumenMinTouchTarget)
            .clickable(interactionSource = interaction, indication = null, enabled = active, role = Role.Button) {
                if (active) onNavigate(item.id)
            },
        contentAlignment = Alignment.Center
    ) {
        Text(
            item.label,
            color = if (pressed && active) colors.brand else colors.inkSoft,
            style = style.copy(textDecoration = if (pressed && active) TextDecoration.Underline else null),
            maxLines = 1,
            softWrap = false,
            modifier = Modifier.lumenFocusRing(focused, colors.brand, shape)
        )
    }
}

/** The "…" item: a ghost button whose menu lists the collapsed crumbs as navigable locations. */
@Composable
private fun BreadcrumbOverflow(
    trail: List<LumenBreadcrumbItem>,
    hidden: List<Int>,
    enabled: Boolean,
    overflowLabel: String,
    onNavigate: (String) -> Unit
) {
    var open by remember { mutableStateOf(false) }
    Box {
        LumenGhostIconButton(
            name = LumenChromeIcons.Ellipsis,
            contentDescription = overflowLabel,
            onClick = { if (enabled) open = true },
            enabled = enabled,
            visualSize = LumenControlMetrics.SmHeight,
            iconSize = 16.dp
        )
        LumenMenu(
            expanded = open,
            onDismissRequest = { open = false },
            items = hidden.map { index ->
                val item = trail[index]
                LumenMenuItem(item.label, enabled = enabled && item.enabled) {
                    open = false
                    if (enabled && item.enabled) onNavigate(item.id)
                }
            }
        )
    }
}
