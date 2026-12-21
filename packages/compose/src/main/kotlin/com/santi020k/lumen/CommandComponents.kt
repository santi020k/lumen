// cspell:words borderless tnum
package com.santi020k.lumen

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.RectangleShape
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEvent
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/** The panel's text inset, matching the web input's 0.875rem inline padding. */
private val LumenCommandInset: Dp = 14.dp

/** The inset that lines a 36 dp ghost visual up with the panel edge despite its 48 dp hit slot. */
private val LumenCommandGhostInset: Dp = 2.dp

@Composable
fun LumenCommand(label: String, groups: List<LumenCommandGroup>, open: Boolean, onOpenChange: (Boolean) -> Unit,
    query: String, onQueryChange: (String) -> Unit, activeId: String?, onActiveIdChange: (String) -> Unit, onSelect: (LumenCommandItem) -> Unit,
    modifier: Modifier = Modifier, enabled: Boolean = true, readOnly: Boolean = false, autoFocus: Boolean = true, loading: Boolean = false, error: String? = null,
    searchLabel: String = "Search commands", closeLabel: String = "Close commands", previousLabel: String = "Previous command", nextLabel: String = "Next command",
    selectLabel: String = "Run highlighted command", noActiveLabel: String = "No command highlighted", emptyLabel: String = "No matching commands",
    loadingLabel: String = "Loading", invalidLabel: String = "Invalid commands", formatCount: (Int) -> String = { it.toString() },
    formatActive: (LumenCommandItem) -> String = { it.label.ifEmpty { it.id } }
) {
    if (!open) return
    val colors = LocalLumenTheme.current.colors
    val named = LocalLumenNamedTheme.current
    val filtered = lumenCommandGroups(groups, query)
    val status = error ?: if (loading) loadingLabel else if (filtered == null) invalidLabel else null
    val locked = !enabled || readOnly || status != null
    val active = resolveLumenCommandActive(groups, query, activeId)
    val searchFocus = remember { FocusRequester() }
    LaunchedEffect(locked, autoFocus) { if (autoFocus && !locked) searchFocus.requestFocus() }
    fun navigate(direction: LumenCommandNavigation) { if (!locked) moveLumenCommandActive(groups, query, activeId, direction)?.let(onActiveIdChange) }
    fun select(id: String?) { if (!locked) resolveLumenCommandActive(groups, query, id)?.let { onActiveIdChange(it.id); onSelect(it) } }
    fun searchKey(event: KeyEvent): Boolean {
        if (event.type != KeyEventType.KeyDown) return false
        return when (event.key) {
            Key.DirectionDown -> { navigate(LumenCommandNavigation.Next); true }
            Key.DirectionUp -> { navigate(LumenCommandNavigation.Previous); true }
            Key.MoveHome -> { navigate(LumenCommandNavigation.First); true }
            Key.MoveEnd -> { navigate(LumenCommandNavigation.Last); true }
            Key.Enter, Key.NumPadEnter -> { select(activeId); true }
            else -> false
        }
    }
    Column(
        modifier
            .semantics { contentDescription = label }
            .onPreviewKeyEvent { event ->
                if (event.type == KeyEventType.KeyDown && event.key == Key.Escape) { onOpenChange(false); true } else false
            }
            .lumenFramedSurface(
                colors = colors,
                shape = lumenScopedShape(LumenSurfaceRadius.Lg),
                depth = lumenScopedDepth(LumenShadowLevel.Md),
                borderWidth = lumenStructuralBorderWidth(named, 1.dp)
            )
    ) {
        Row(
            Modifier.fillMaxWidth().padding(start = LumenCommandInset, end = LumenCommandGhostInset),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(
                text = label,
                modifier = Modifier.weight(1f).semantics { heading() },
                color = colors.ink,
                style = lumenTextStyle(15.sp, LumenTypography.SemiboldWeight)
            )
            LumenGhostIconButton(name = LumenChromeIcons.X, contentDescription = closeLabel, onClick = { onOpenChange(false) })
        }
        if (status != null) {
            HorizontalDivider(color = colors.line)
            Text(
                text = status,
                modifier = Modifier.padding(horizontal = LumenCommandInset, vertical = LumenSpacing.Md),
                color = colors.inkSoft,
                style = lumenTextStyle(14.sp)
            )
        } else if (filtered != null) {
            LumenCommandSearch(
                query = query,
                onQueryChange = { if (!locked) onQueryChange(it) },
                label = searchLabel,
                enabled = !locked,
                modifier = Modifier.focusRequester(searchFocus).onPreviewKeyEvent(::searchKey)
                    .semantics { contentDescription = searchLabel }
            )
            Row(
                Modifier.fillMaxWidth().padding(start = LumenCommandInset, end = LumenCommandGhostInset),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = formatCount(filtered.sumOf { it.items.size }),
                    color = colors.inkMuted,
                    style = lumenTextStyle(12.sp, LumenTypography.MediumWeight).copy(fontFeatureSettings = "tnum")
                )
                Spacer(Modifier.width(LumenSpacing.Sm))
                Text(
                    text = active?.let(formatActive) ?: noActiveLabel,
                    modifier = Modifier.weight(1f),
                    color = colors.inkMuted,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                    style = lumenTextStyle(12.sp)
                )
                listOf(
                    Triple(LumenCommandNavigation.Previous, previousLabel, LumenChromeIcons.ChevronUp),
                    Triple(LumenCommandNavigation.Next, nextLabel, LumenChromeIcons.ChevronDown)
                ).forEach { (direction, title, icon) ->
                    LumenGhostIconButton(
                        name = icon,
                        contentDescription = title,
                        onClick = { navigate(direction) },
                        enabled = !locked && moveLumenCommandActive(groups, query, activeId, direction) != null
                    )
                }
            }
            if (filtered.isEmpty()) {
                Text(
                    text = emptyLabel,
                    modifier = Modifier.padding(horizontal = LumenCommandInset, vertical = LumenSpacing.Md),
                    color = colors.inkMuted,
                    style = lumenTextStyle(14.sp)
                )
            }
            Column(
                Modifier
                    .fillMaxWidth()
                    .heightIn(max = 240.dp)
                    .verticalScroll(rememberScrollState())
                    .padding(horizontal = 6.dp)
            ) {
                filtered.forEach { group ->
                    Text(
                        text = group.label.ifEmpty { group.id },
                        modifier = Modifier
                            .padding(start = 10.dp, end = 10.dp, top = LumenSpacing.Sm, bottom = LumenSpacing.Xs)
                            .semantics { heading() },
                        color = colors.inkMuted,
                        style = lumenTextStyle(12.sp, LumenTypography.MediumWeight)
                    )
                    group.items.forEach { item ->
                        LumenCommandRow(
                            item = item,
                            name = listOfNotNull(item.label.ifEmpty { item.id }, item.detail, item.shortcut).joinToString(", "),
                            active = item.id == active?.id,
                            enabled = !locked && !item.disabled,
                            onClick = { select(item.id) }
                        )
                    }
                }
            }
            HorizontalDivider(color = colors.line)
            Row(Modifier.fillMaxWidth().padding(6.dp), horizontalArrangement = Arrangement.End) {
                LumenButton(
                    onClick = { select(activeId) },
                    enabled = !locked && active != null,
                    intent = LumenButtonIntent.Quiet,
                    size = LumenControlSize.Sm
                ) { LumenText(selectLabel) }
            }
        }
    }
}

/**
 * The palette's search header: a borderless field whose bottom hairline separates it from the
 * results and turns into a 2 dp brand line while focused, as on the web.
 */
@Composable
private fun LumenCommandSearch(
    query: String,
    onQueryChange: (String) -> Unit,
    label: String,
    enabled: Boolean,
    modifier: Modifier
) {
    val colors = LocalLumenTheme.current.colors
    val interaction = remember { MutableInteractionSource() }
    val focused by interaction.collectIsFocusedAsState()
    val textStyle = lumenTextStyle(14.sp, lineHeight = 20.sp)

    OutlinedTextField(
        value = query,
        onValueChange = onQueryChange,
        modifier = modifier
            .fillMaxWidth()
            .drawBehind {
                val stroke = (if (focused) LumenControlMetrics.FocusRingWidth else 1.dp).toPx()
                drawRect(
                    color = if (focused) colors.brand else colors.line,
                    topLeft = Offset(0f, size.height - stroke),
                    size = Size(size.width, stroke)
                )
            },
        enabled = enabled,
        singleLine = true,
        textStyle = textStyle,
        placeholder = { Text(text = label, style = textStyle) },
        leadingIcon = { LumenGlyph(name = LumenChromeIcons.Search, size = 16.dp, tint = colors.inkMuted) },
        interactionSource = interaction,
        shape = RectangleShape,
        colors = OutlinedTextFieldDefaults.colors(
            focusedTextColor = colors.ink,
            unfocusedTextColor = colors.ink,
            disabledTextColor = colors.inkMuted,
            focusedContainerColor = Color.Transparent,
            unfocusedContainerColor = Color.Transparent,
            disabledContainerColor = Color.Transparent,
            cursorColor = colors.brand,
            focusedBorderColor = Color.Transparent,
            unfocusedBorderColor = Color.Transparent,
            disabledBorderColor = Color.Transparent,
            focusedPlaceholderColor = colors.inkMuted,
            unfocusedPlaceholderColor = colors.inkMuted,
            disabledPlaceholderColor = colors.inkMuted
        )
    )
}

/**
 * A quiet result row: a 48 dp hit slot around a 36 dp visual that fills surface muted while it is
 * the highlighted command or pressed, as the web palette highlights its active option.
 */
@Composable
internal fun LumenCommandRow(
    item: LumenCommandItem,
    name: String,
    active: Boolean,
    enabled: Boolean,
    onClick: () -> Unit
) {
    val colors = LocalLumenTheme.current.colors
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val focused by interaction.collectIsFocusedAsState()
    val shape = lumenScopedShape(LumenSurfaceRadius.Sm)

    Box(
        Modifier
            .fillMaxWidth()
            .heightIn(min = LumenMinTouchTarget)
            .clickable(interactionSource = interaction, indication = null, enabled = enabled, role = Role.Button, onClick = onClick)
            .semantics {
                contentDescription = name
                selected = active
            },
        contentAlignment = Alignment.CenterStart
    ) {
        Row(
            Modifier
                .fillMaxWidth()
                .heightIn(min = 36.dp)
                .background(lumenQuietFill(colors, selected = false, pressed = active || (pressed && enabled)), shape)
                .lumenFocusRing(focused, colors.brand, shape)
                .padding(horizontal = 10.dp, vertical = LumenSpacing.Sm),
            horizontalArrangement = Arrangement.spacedBy(10.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column(Modifier.weight(1f)) {
                Text(
                    text = item.label.ifEmpty { item.id },
                    color = if (item.disabled) colors.inkMuted else colors.ink,
                    style = lumenTextStyle(14.sp, lineHeight = 20.sp)
                )
                item.detail?.let { detail ->
                    Text(text = detail, color = colors.inkMuted, style = lumenTextStyle(13.sp, lineHeight = 18.sp))
                }
            }
            item.shortcut?.let { shortcut ->
                Text(
                    text = shortcut,
                    color = colors.inkMuted,
                    style = lumenTextStyle(12.sp, LumenTypography.MediumWeight).copy(fontFeatureSettings = "tnum")
                )
            }
        }
    }
}
