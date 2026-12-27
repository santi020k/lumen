// cspell:words Animatable
package com.santi020k.lumen

import androidx.compose.ui.res.stringResource
import androidx.compose.animation.core.Animatable
import androidx.compose.foundation.focusable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.key.*
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.layout.positionInWindow
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalWindowInfo
import androidx.compose.ui.semantics.paneTitle
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.unit.*
import androidx.compose.ui.window.Popup
import androidx.compose.ui.window.PopupPositionProvider
import androidx.compose.ui.window.PopupProperties
import kotlin.math.max
import kotlin.math.roundToInt

enum class LumenPopoverPlacement { BottomStart, BottomEnd, TopStart, TopEnd }

/** Translate the measured trigger into the same coordinate space as the popup's enclosing layout. */
internal fun lumenPopoverAnchorBounds(trigger: IntRect, container: IntRect, popupAnchor: IntRect): IntRect {
    val origin = popupAnchor.topLeft + (trigger.topLeft - container.topLeft)
    return IntRect(origin, trigger.size)
}

internal fun lumenPopoverPosition(anchor: IntRect, window: IntSize, panel: IntSize, placement: LumenPopoverPlacement,
    direction: LayoutDirection, gap: Int, padding: Int): IntOffset {
    val bottom = placement == LumenPopoverPlacement.BottomStart || placement == LumenPopoverPlacement.BottomEnd
    val start = placement == LumenPopoverPlacement.BottomStart || placement == LumenPopoverPlacement.TopStart
    val alignLeft = start == (direction == LayoutDirection.Ltr)
    val below = (window.height - padding - anchor.bottom - gap).coerceAtLeast(0)
    val above = (anchor.top - gap - padding).coerceAtLeast(0)
    val placeBelow = if (bottom) below >= panel.height || below >= above else !(above >= panel.height || above >= below)
    val x = if (alignLeft) anchor.left else anchor.right - panel.width
    val y = if (placeBelow) anchor.bottom + gap else anchor.top - gap - panel.height
    return IntOffset(x.coerceIn(padding, max(padding, window.width - padding - panel.width)),
        y.coerceIn(padding, max(padding, window.height - padding - panel.height)))
}

/** Focusable native popup with outside/Back/Escape dismissal and RTL-aware collision handling. */
@Composable
fun LumenPopover(expanded: Boolean, onDismissRequest: () -> Unit, anchor: @Composable (Modifier) -> Unit,
    modifier: Modifier = Modifier, placement: LumenPopoverPlacement = LumenPopoverPlacement.BottomStart,
    label: String = "Popover", expandedLabel: String = stringResource(R.string.lumen_expanded), collapsedLabel: String = stringResource(R.string.lumen_collapsed), content: @Composable () -> Unit) {
    val density = LocalDensity.current
    val window = LocalWindowInfo.current.containerSize
    val gap = with(density) { 6.dp.roundToPx() }
    val padding = with(density) { 8.dp.roundToPx() }
    var bounds by remember { mutableStateOf(IntRect.Zero) }
    var containerBounds by remember { mutableStateOf<IntRect?>(null) }
    val anchorFocus = remember { FocusRequester() }
    val panelFocus = remember { FocusRequester() }
    var wasOpen by remember { mutableStateOf(false) }
    LaunchedEffect(expanded) {
        if (expanded) wasOpen = true
        else if (wasOpen) { anchorFocus.requestFocus(); wasOpen = false }
    }
    val provider = remember(placement, gap, padding, bounds, containerBounds) { object : PopupPositionProvider {
        override fun calculatePosition(anchorBounds: IntRect, windowSize: IntSize, layoutDirection: LayoutDirection, popupContentSize: IntSize): IntOffset {
            val trigger = containerBounds?.let { lumenPopoverAnchorBounds(bounds, it, anchorBounds) } ?: anchorBounds
            return lumenPopoverPosition(trigger, windowSize, popupContentSize, placement, layoutDirection, gap, padding)
        }
    } }
    Box(modifier.onGloballyPositioned {
        val origin = it.positionInWindow()
        containerBounds = IntRect(IntOffset(origin.x.roundToInt(), origin.y.roundToInt()), it.size)
    }) {
        anchor(Modifier.focusRequester(anchorFocus).onGloballyPositioned {
            val origin = it.positionInWindow()
            bounds = IntRect(IntOffset(origin.x.roundToInt(), origin.y.roundToInt()), it.size)
        }.semantics { stateDescription = if (expanded) expandedLabel else collapsedLabel })
        if (expanded) {
            val reducedMotion = lumenReducedMotion()
            val progress = remember { Animatable(if (reducedMotion) 1f else 0f) }
            val enter = lumenTween<Float>(LumenMotion.FastDurationMillis)
            LaunchedEffect(reducedMotion) {
                if (reducedMotion) progress.snapTo(1f) else progress.animateTo(1f, enter)
            }
            val available = max(bounds.top - gap - padding, window.height - bounds.bottom - gap - padding)
                .coerceIn(1, (window.height - padding * 2).coerceAtLeast(1))
            val maxHeight = with(density) { available.toDp() }
            val maxWidth = with(density) { (window.width - padding * 2).coerceAtLeast(1).toDp() }
            val minWidth = minOf(288.dp, (maxWidth - 16.dp).coerceAtLeast(1.dp))
            LumenOverlayScope {
                Popup(popupPositionProvider = provider, onDismissRequest = onDismissRequest,
                    properties = PopupProperties(focusable = true, dismissOnBackPress = true, dismissOnClickOutside = true)) {
                    LaunchedEffect(Unit) { panelFocus.requestFocus() }
                    Column(Modifier.widthIn(min = minWidth, max = maxWidth).heightIn(max = maxHeight)
                        .graphicsLayer {
                            alpha = progress.value
                            scaleX = 0.98f + progress.value * 0.02f
                            scaleY = scaleX
                            translationY = with(density) { (-4).dp.toPx() } * (1f - progress.value)
                        }
                        .lumenFramedSurface(LocalLumenTheme.current.colors, lumenScopedShape(LumenSurfaceRadius.Md), lumenScopedDepth(LumenShadowLevel.Lg), 1.dp)
                        .focusRequester(panelFocus).focusable().semantics { paneTitle = label }
                        .onPreviewKeyEvent { event ->
                            if (event.type == KeyEventType.KeyDown && event.key == Key.Escape) { onDismissRequest(); true } else false
                        }.verticalScroll(rememberScrollState()).padding(LumenSpacing.Lg)) {
                        LumenSoftContentSlot(LocalLumenTheme.current.colors.inkSoft, lumenTextStyle(14.sp), content)
                    }
                }
            }
        }
    }
}
