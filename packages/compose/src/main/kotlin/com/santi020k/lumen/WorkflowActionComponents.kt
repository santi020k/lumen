// cspell:words tnum Animatable measurables
package com.santi020k.lumen

import androidx.compose.ui.res.stringResource
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.wrapContentSize
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.dropShadow
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.shadow.Shadow
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLocale
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.collapse
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.expand
import androidx.compose.ui.semantics.isTraversalGroup
import androidx.compose.ui.semantics.paneTitle
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.semantics.traversalIndex
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.DpOffset
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntRect
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Popup
import androidx.compose.ui.window.PopupPositionProvider
import androidx.compose.ui.window.PopupProperties
import java.util.Locale
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

// Selection bar ---------------------------------------------------------------------------------

/** The selection bar panel: at least 48 dp tall and at most 768 dp wide, as the web's 3 and 48 rem. */
internal val LumenSelectionBarMinHeight: Dp = 48.dp
internal val LumenSelectionBarMaxWidth: Dp = 768.dp

/** Holds the last count a selection bar compared against, without causing recomposition. */
private class LumenSelectionMemory(var previous: Int)

/**
 * A bulk-action panel for the current selection: the [count] text from [label], the host's
 * [actions], and a clear button when [onClear] is set. It is not shown at zero.
 *
 * Count changes are announced politely at most once per [announceDelayMillis], always ending on the
 * latest count, and never on first render; dropping to zero announces [clearedLabel]. [regionLabel]
 * names the group. The host places the bar, for example pinned to the bottom of the screen above the
 * navigation bar inset with `Modifier.windowInsetsPadding(WindowInsets.navigationBars)`.
 */
@Composable
fun LumenSelectionBar(
    count: Int,
    modifier: Modifier = Modifier,
    locale: Locale = LocalLocale.current.platformLocale,
    label: (Int) -> String = { lumenSelectionCountText(it, locale) },
    onClear: (() -> Unit)? = null,
    clearLabel: String = "Clear selection",
    clearedLabel: String = "Selection cleared",
    regionLabel: String = "Selection actions",
    announceDelayMillis: Long = LumenSelectionBarAnnounceDelayMillis,
    actions: (@Composable () -> Unit)? = null
) {
    val value = normalizeLumenSelectionCount(count)
    val countText = label(value)
    val memory = remember { LumenSelectionMemory(value) }
    val throttle = remember { LumenAnnouncementThrottle() }
    var wait by remember { mutableIntStateOf(0) }
    var spoken by remember { mutableStateOf("") }

    LaunchedEffect(value) {
        val message = resolveLumenSelectionAnnouncement(memory.previous, value, countText, clearedLabel)
        memory.previous = value
        if (message != null && throttle.offer(message)) wait += 1
    }
    LaunchedEffect(wait) {
        if (wait == 0) return@LaunchedEffect
        delay(announceDelayMillis.coerceAtLeast(0L))
        throttle.flush()?.let { spoken = lumenLiveRegionText(spoken, it) }
    }

    Box(modifier.fillMaxWidth(), contentAlignment = Alignment.Center) {
        if (value > 0) LumenSelectionBarPanel(countText, regionLabel, onClear, clearLabel, actions)
        LumenHiddenAnnouncer(spoken)
    }
}

@Composable
private fun LumenSelectionBarPanel(
    countText: String,
    regionLabel: String,
    onClear: (() -> Unit)?,
    clearLabel: String,
    actions: (@Composable () -> Unit)?
) {
    val colors = LocalLumenTheme.current.colors
    val shape = lumenScopedShape(LumenSurfaceRadius.Lg)
    val borderWidth = lumenStructuralBorderWidth(LocalLumenNamedTheme.current, 1.dp)
    val countSlot: @Composable () -> Unit = {
        Text(
            countText,
            color = colors.ink,
            style = lumenTextStyle(14.sp, LumenTypography.SemiboldWeight, 20.sp).copy(fontFeatureSettings = "tnum"),
            maxLines = 1,
            softWrap = false
        )
    }
    val actionSlot: @Composable () -> Unit = {
        if (actions != null) {
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) { actions() }
        }
    }
    val clearSlot: @Composable () -> Unit = {
        if (onClear != null) LumenWorkflowGhostButton(clearLabel, onClear)
    }

    Box(
        Modifier
            .widthIn(max = LumenSelectionBarMaxWidth)
            .heightIn(min = LumenSelectionBarMinHeight)
            .lumenDepth(lumenScopedDepth(LumenShadowLevel.Lg), shape)
            .clip(shape)
            .background(colors.surface)
            .border(borderWidth, lumenSurfaceLine(), shape)
            .semantics {
                contentDescription = regionLabel
                isTraversalGroup = true
            }
            .padding(start = LumenSpacing.Lg, top = 6.dp, end = 6.dp, bottom = 6.dp),
        contentAlignment = Alignment.CenterStart
    ) {
        LumenSelectionBarFlow(countSlot, actionSlot, clearSlot)
    }
}

/**
 * Lays out the count, actions, and clear button in wrapping lines with an 8 dp row gap and a 12 dp
 * column gap. One line keeps its content width; once lines wrap, the panel fills the width and the
 * clear button keeps to the trailing edge, as the web's `margin-inline-start: auto`.
 */
@Composable
private fun LumenSelectionBarFlow(count: @Composable () -> Unit, actions: @Composable () -> Unit, clear: @Composable () -> Unit) {
    Layout(contents = listOf(count, actions, clear)) { slots, constraints ->
        val columnGap = LumenSpacing.Md.roundToPx()
        val rowGap = LumenSpacing.Sm.roundToPx()
        val maxWidth = if (constraints.hasBoundedWidth) constraints.maxWidth else Constraints.Infinity
        val placeables = slots.flatten().map { it.measure(Constraints(maxWidth = maxWidth)) }
        val hasClear = slots[2].isNotEmpty()
        val lines = ArrayList<MutableList<Int>>()
        var lineWidth = 0
        placeables.forEachIndexed { index, placeable ->
            val current = lines.lastOrNull()
            if (current == null || lineWidth + columnGap + placeable.width > maxWidth) {
                lines += mutableListOf(index)
                lineWidth = placeable.width
            } else {
                current += index
                lineWidth += columnGap + placeable.width
            }
        }
        val lineWidths = lines.map { line -> line.sumOf { placeables[it].width } + columnGap * (line.size - 1) }
        val width = (if (lines.size > 1 && constraints.hasBoundedWidth) maxWidth else lineWidths.maxOrNull() ?: 0)
            .coerceIn(constraints.minWidth, maxOf(constraints.minWidth, maxWidth))
        val lineHeights = lines.map { line -> line.maxOf { placeables[it].height } }
        val height = (lineHeights.sum() + rowGap * (lines.size - 1).coerceAtLeast(0)).coerceAtLeast(constraints.minHeight)
        layout(width, height) {
            var y = 0
            lines.forEachIndexed { lineIndex, line ->
                var x = 0
                line.forEach { index ->
                    val placeable = placeables[index]
                    val pushToEnd = hasClear && index == placeables.lastIndex && lines.size > 1
                    val left = if (pushToEnd) width - placeable.width else x
                    placeable.placeRelative(left, y + (lineHeights[lineIndex] - placeable.height) / 2)
                    x += placeable.width + columnGap
                }
                y += lineHeights[lineIndex] + rowGap
            }
        }
    }
}

// Floating badge --------------------------------------------------------------------------------

/** The badge pill: at least 24 dp tall with a 2 dp canvas ring, as the web floating badge. */
internal val LumenFloatingBadgeMinSize: Dp = 24.dp
internal val LumenFloatingBadgeRing: Dp = 2.dp

/** The badge count weight, as the web's 800. */
internal const val LumenFloatingBadgeWeight = 800

/** How far the badge reaches past the anchor's top and trailing edges. */
internal val LumenFloatingBadgeOffset: Dp = 8.dp

/**
 * Overlays a danger count pill on the top-trailing corner of [content], such as an icon button or
 * avatar. Counts above [max] show as `max+`, and zero hides the badge unless [showZero].
 *
 * The badge is decorative by default, so include the count in the anchor's own accessible name.
 * With a [label], the badge becomes its own accessible element with that text.
 */
@Composable
fun LumenFloatingBadge(
    count: Int,
    modifier: Modifier = Modifier,
    max: Int = 99,
    showZero: Boolean = false,
    label: String? = null,
    content: @Composable () -> Unit
) {
    val text = lumenFloatingBadgeText(count, max, showZero, LocalLocale.current.platformLocale)
    Box(modifier) {
        content()
        if (text != null) {
            // Like the web's absolutely positioned badge, a pill wider than the anchor never resizes
            // the anchor's box or moves the corner it sits on.
            Box(Modifier.matchParentSize(), contentAlignment = Alignment.TopEnd) {
                LumenFloatingBadgePill(
                    text,
                    label,
                    Modifier
                        .wrapContentSize(Alignment.TopEnd, unbounded = true)
                        .offset(x = LumenFloatingBadgeOffset, y = -LumenFloatingBadgeOffset)
                )
            }
        }
    }
}

@Composable
private fun LumenFloatingBadgePill(text: String, label: String?, modifier: Modifier) {
    val colors = LocalLumenTheme.current.colors
    val name = label?.trim()?.takeIf { it.isNotEmpty() }
    Box(
        modifier
            .heightIn(min = LumenFloatingBadgeMinSize)
            .widthIn(min = LumenFloatingBadgeMinSize)
            .lumenDepth(lumenScopedDepth(LumenShadowLevel.Sm), CircleShape)
            .background(colors.danger, CircleShape)
            .border(LumenFloatingBadgeRing, colors.canvas, CircleShape)
            .clearAndSetSemantics { if (name != null) contentDescription = name }
            // The web pads 0.2 and 0.55 rem inside its 2 dp ring.
            .padding(horizontal = LumenFloatingBadgeRing + 8.8.dp, vertical = LumenFloatingBadgeRing + 3.2.dp),
        contentAlignment = Alignment.Center
    ) {
        Text(
            text,
            color = colors.onDanger,
            style = lumenTextStyle(11.sp, LumenFloatingBadgeWeight, 11.sp),
            maxLines = 1,
            softWrap = false
        )
    }
}

// Speed dial ------------------------------------------------------------------------------------

/** The speed dial trigger, its icon, the gap to the actions, and the action pill height. */
internal val LumenSpeedDialTriggerSize: Dp = 56.dp
internal val LumenSpeedDialIconSize: Dp = 20.dp
internal val LumenSpeedDialGap: Dp = 10.dp
internal val LumenSpeedDialActionMinHeight: Dp = 40.dp

/** Transparent room around the actions inside their popup, so shadows and touch targets fit. */
internal val LumenSpeedDialPopupInset: Dp = 24.dp

/** The stagger between actions as they open, as the web's 35 ms. */
internal const val LumenSpeedDialStaggerMillis = 35L

/** The open trigger turns its plus by this many degrees into a close mark. */
internal const val LumenSpeedDialOpenRotation = 45f

/**
 * A floating action button that expands into labeled [actions]. Choosing one calls [onAction] with
 * its value and closes the dial; an outside press, Back, and Escape also close it. The actions open
 * toward [direction], nearest first, and stagger in unless motion is reduced.
 *
 * Pass [expanded] with [onExpandedChange] to control it, or leave [expanded] null to let it keep its
 * own state. The trigger is a button named [label] that reports [expandedLabel] or
 * [collapsedLabel]; keyboard focus moves to the first action on open and back to the trigger on close.
 */
@Composable
fun LumenSpeedDial(
    actions: List<LumenSpeedDialAction>,
    onAction: (String) -> Unit,
    modifier: Modifier = Modifier,
    label: String = "Actions",
    expanded: Boolean? = null,
    onExpandedChange: ((Boolean) -> Unit)? = null,
    direction: LumenSpeedDialDirection = LumenSpeedDialDirection.Up,
    expandedLabel: String = stringResource(R.string.lumen_expanded),
    collapsedLabel: String = stringResource(R.string.lumen_collapsed)
) {
    // Repeated values would be ambiguous to onAction; keep the first rather than fail the screen.
    val uniqueActions = lumenUniqueSpeedDialActions(actions)
    val theme = LocalLumenTheme.current
    val colors = theme.colors
    var ownOpen by rememberSaveable { mutableStateOf(false) }
    val open = expanded ?: ownOpen
    val setOpen: (Boolean) -> Unit = { next ->
        if (expanded == null) ownOpen = next
        onExpandedChange?.invoke(next)
    }
    val reducedMotion = lumenReducedMotion()
    val triggerFocus = remember { FocusRequester() }
    val firstActionFocus = remember { FocusRequester() }
    var wasOpen by remember { mutableStateOf(false) }
    LaunchedEffect(open) {
        if (open) {
            wasOpen = true
        } else if (wasOpen) {
            wasOpen = false
            triggerFocus.requestFocus()
        }
    }
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val focused by interaction.collectIsFocusedAsState()
    val rotation by animateFloatAsState(
        if (open) LumenSpeedDialOpenRotation else 0f,
        if (reducedMotion) snap() else tween(LumenMotion.SlowDurationMillis, easing = LumenMotion.EmphasizedEasing.toEasing()),
        label = "speed dial icon"
    )
    val scale by animateFloatAsState(
        if (pressed) 0.97f else 1f,
        if (reducedMotion) snap() else lumenTween(LumenMotion.StandardDurationMillis),
        label = "speed dial press"
    )
    val elevated = theme.appearance.elevationScale > 0f
    val iconColor = colors.onBrand

    Box(modifier.size(LumenSpeedDialTriggerSize)) {
        Box(
            Modifier
                .matchParentSize()
                .graphicsLayer {
                    scaleX = scale
                    scaleY = scale
                }
                .lumenFocusOutline(focused, colors.brand, LumenSpeedDialTriggerSize / 2, 3.dp)
                .then(
                    if (elevated) {
                        Modifier
                            .dropShadow(CircleShape, Shadow(radius = 2.dp, color = colors.ink, offset = DpOffset(0.dp, 1.dp), alpha = 0.14f))
                            .dropShadow(CircleShape, Shadow(radius = 24.dp, color = colors.brand, offset = DpOffset(0.dp, 10.dp), alpha = 0.28f))
                    } else {
                        Modifier
                    }
                )
                .clip(CircleShape)
                .background(colors.brandSolid)
                .border(1.dp, colors.brand.copy(alpha = 0.62f), CircleShape)
                .focusRequester(triggerFocus)
                .clickable(interactionSource = interaction, indication = null, role = Role.Button) { setOpen(!open) }
                .semantics {
                    contentDescription = label
                    stateDescription = if (open) expandedLabel else collapsedLabel
                    if (open) collapse { setOpen(false); true } else expand { setOpen(true); true }
                },
            contentAlignment = Alignment.Center
        ) {
            Box(
                Modifier
                    .size(LumenSpeedDialIconSize)
                    .graphicsLayer { rotationZ = rotation }
                    .drawBehind {
                        val bar = 2.dp.toPx()
                        val corner = CornerRadius(bar)
                        drawRoundRect(iconColor, Offset((size.width - bar) / 2f, 0f), Size(bar, size.height), corner)
                        drawRoundRect(iconColor, Offset(0f, (size.height - bar) / 2f), Size(size.width, bar), corner)
                    }
            )
        }
        if (open) {
            LumenSpeedDialPopup(
                actions = uniqueActions,
                direction = direction,
                label = label,
                firstFocus = firstActionFocus,
                reducedMotion = reducedMotion,
                onDismiss = { setOpen(false) },
                onAction = { value ->
                    setOpen(false)
                    onAction(value)
                }
            )
        }
    }
}

@Composable
private fun LumenSpeedDialPopup(
    actions: List<LumenSpeedDialAction>,
    direction: LumenSpeedDialDirection,
    label: String,
    firstFocus: FocusRequester,
    reducedMotion: Boolean,
    onDismiss: () -> Unit,
    onAction: (String) -> Unit
) {
    val density = LocalDensity.current
    val gap = with(density) { LumenSpeedDialGap.roundToPx() }
    val inset = with(density) { LumenSpeedDialPopupInset.roundToPx() }
    val windowPadding = with(density) { LumenSpacing.Sm.roundToPx() }
    val provider = remember(direction, gap, inset, windowPadding) {
        object : PopupPositionProvider {
            override fun calculatePosition(
                anchorBounds: IntRect,
                windowSize: IntSize,
                layoutDirection: LayoutDirection,
                popupContentSize: IntSize
            ): IntOffset = lumenSpeedDialPopupPosition(
                anchorBounds,
                popupContentSize,
                windowSize,
                lumenSpeedDialSide(direction, layoutDirection),
                gap,
                inset,
                windowPadding
            )
        }
    }

    LumenOverlayScope {
        Popup(
            popupPositionProvider = provider,
            onDismissRequest = onDismiss,
            properties = PopupProperties(focusable = true, dismissOnBackPress = true, dismissOnClickOutside = true, clippingEnabled = false)
        ) {
            LaunchedEffect(Unit) { if (actions.isNotEmpty()) firstFocus.requestFocus() }
            Box(
                Modifier
                    // A press in the transparent room around the actions also closes the dial.
                    .pointerInput(onDismiss) { detectTapGestures { onDismiss() } }
                    .semantics { paneTitle = label }
                    .padding(LumenSpeedDialPopupInset)
            ) {
                LumenSpeedDialActionsLayout(direction, Modifier.semantics { isTraversalGroup = true }) {
                    actions.forEachIndexed { index, action ->
                        key(action.value) {
                            LumenSpeedDialActionPill(
                                action = action,
                                index = index,
                                focusRequester = if (index == 0) firstFocus else null,
                                reducedMotion = reducedMotion,
                                onClick = { onAction(action.value) }
                            )
                        }
                    }
                }
            }
        }
    }
}

/**
 * Stacks the actions toward the opening side with the first action nearest the trigger. Vertical
 * stacks align to the inline end, as the web's `align-items: flex-end`; sideways rows are centered.
 */
@Composable
private fun LumenSpeedDialActionsLayout(direction: LumenSpeedDialDirection, modifier: Modifier, content: @Composable () -> Unit) {
    Layout(content, modifier) { measurables, _ ->
        val gap = LumenSpeedDialGap.roundToPx()
        val placeables = measurables.map { it.measure(Constraints()) }
        if (placeables.isEmpty()) return@Layout layout(0, 0) { }
        val side = lumenSpeedDialSide(direction, layoutDirection)
        val vertical = side == LumenSpeedDialSide.Top || side == LumenSpeedDialSide.Bottom
        val spread = (if (vertical) placeables.sumOf { it.height } else placeables.sumOf { it.width }) + gap * (placeables.size - 1)
        val width = if (vertical) placeables.maxOf { it.width } else spread
        val height = if (vertical) spread else placeables.maxOf { it.height }
        layout(width, height) {
            var cursor = 0
            placeables.forEach { placeable ->
                when (side) {
                    LumenSpeedDialSide.Bottom -> placeable.placeRelative(width - placeable.width, cursor)
                    LumenSpeedDialSide.Top -> placeable.placeRelative(width - placeable.width, height - cursor - placeable.height)
                    LumenSpeedDialSide.Right -> placeable.place(cursor, (height - placeable.height) / 2)
                    LumenSpeedDialSide.Left -> placeable.place(width - cursor - placeable.width, (height - placeable.height) / 2)
                }
                cursor += (if (vertical) placeable.height else placeable.width) + gap
            }
        }
    }
}

@Composable
private fun LumenSpeedDialActionPill(
    action: LumenSpeedDialAction,
    index: Int,
    focusRequester: FocusRequester?,
    reducedMotion: Boolean,
    onClick: () -> Unit
) {
    val theme = LocalLumenTheme.current
    val colors = theme.colors
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val focused by interaction.collectIsFocusedAsState()
    val fade = remember { Animatable(if (reducedMotion) 1f else 0f) }
    val rise = remember { Animatable(if (reducedMotion) 1f else 0f) }
    LaunchedEffect(reducedMotion) {
        if (reducedMotion) {
            fade.snapTo(1f)
            rise.snapTo(1f)
            return@LaunchedEffect
        }
        delay(index * LumenSpeedDialStaggerMillis)
        launch { fade.animateTo(1f, lumenTween(LumenMotion.StandardDurationMillis)) }
        rise.animateTo(1f, tween(LumenMotion.SlowDurationMillis, easing = LumenMotion.EmphasizedEasing.toEasing()))
    }
    val shape: Shape = CircleShape
    val elevated = theme.appearance.elevationScale > 0f

    Row(
        Modifier
            .graphicsLayer {
                alpha = fade.value
                translationY = 4.dp.toPx() * (1f - rise.value)
                val grow = 0.97f + 0.03f * rise.value
                scaleX = grow
                scaleY = grow
            }
            .lumenFocusOutline(focused, colors.brand, LumenSpeedDialActionMinHeight / 2, 3.dp)
            .then(
                if (elevated) {
                    Modifier
                        .dropShadow(shape, Shadow(radius = 2.dp, color = colors.ink, offset = DpOffset(0.dp, 1.dp), alpha = 0.08f))
                        .dropShadow(shape, Shadow(radius = 20.dp, color = colors.ink, offset = DpOffset(0.dp, 8.dp), alpha = 0.12f))
                } else {
                    Modifier
                }
            )
            .clip(shape)
            .background(if (pressed) colors.brandSoft else colors.surface.copy(alpha = 0.96f))
            .border(1.dp, if (pressed) colors.brand.copy(alpha = 0.38f) else colors.line, shape)
            .then(if (focusRequester != null) Modifier.focusRequester(focusRequester) else Modifier)
            .clickable(interactionSource = interaction, indication = null, role = Role.Button, onClick = onClick)
            .semantics {
                contentDescription = action.label
                traversalIndex = index.toFloat()
            }
            .heightIn(min = LumenSpeedDialActionMinHeight)
            .padding(start = if (action.icon != null) 10.dp else 14.dp, end = 14.dp, top = LumenSpacing.Sm, bottom = LumenSpacing.Sm),
        horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm),
        verticalAlignment = Alignment.CenterVertically
    ) {
        if (action.icon != null) {
            Box(Modifier.size(28.dp).background(colors.brandSoft, CircleShape), contentAlignment = Alignment.Center) {
                LumenGlyph(action.icon, 16.dp, colors.brand)
            }
        }
        Text(
            action.label,
            Modifier.clearAndSetSemantics { },
            color = if (pressed) colors.brand else colors.ink,
            style = lumenTextStyle(13.sp, 650, 15.6.sp),
            maxLines = 1,
            softWrap = false
        )
    }
}
