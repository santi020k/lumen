// cspell:words tnum measurables
package com.santi020k.lumen

import androidx.compose.ui.res.stringResource
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.focusable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.LocalMinimumInteractiveComponentSize
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.input.InputMode
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.layout
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalInputModeManager
import androidx.compose.ui.platform.LocalLocale
import androidx.compose.ui.semantics.CollectionInfo
import androidx.compose.ui.semantics.CollectionItemInfo
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.collapse
import androidx.compose.ui.semantics.collectionInfo
import androidx.compose.ui.semantics.collectionItemInfo
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.error
import androidx.compose.ui.semantics.expand
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.isTraversalGroup
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.semantics.text
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.TextLayoutResult
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import java.util.Locale

// Shared helpers for the workflow components ----------------------------------------------------

/**
 * True once [value] has changed since this call first entered composition, so a polite live region
 * announces real changes but stays quiet on first render.
 */
@Composable
internal fun rememberLumenChangeAnnouncement(value: String): Boolean = remember { LumenAnnouncementGate(value) }.observe(value)

/**
 * An off-screen live region, polite unless [mode] says otherwise, for announcements that have no
 * visible text of their own. It takes no layout space and draws nothing, but stays in the
 * accessibility tree so changes to [text] are spoken.
 */
@Composable
internal fun LumenHiddenAnnouncer(text: String, mode: LiveRegionMode = LiveRegionMode.Polite) {
    Text(
        text,
        Modifier
            .layout { measurable, _ ->
                val placeable = measurable.measure(Constraints.fixed(1, 1))
                layout(0, 0) { placeable.place(0, 0) }
            }
            .drawWithContent { }
            .semantics { liveRegion = mode }
    )
}

/**
 * Draws a [LumenControlMetrics.FocusRingWidth] outline of [color] [offset] outside a rounded
 * rectangle of [cornerRadius] while [visible], as the web's offset `:focus-visible` outline.
 */
internal fun Modifier.lumenFocusOutline(visible: Boolean, color: Color, cornerRadius: Dp, offset: Dp): Modifier =
    if (!visible) {
        this
    } else {
        drawBehind {
            val stroke = LumenControlMetrics.FocusRingWidth.toPx()
            val outset = offset.toPx() + stroke / 2f
            drawRoundRect(
                color = color,
                topLeft = Offset(-outset, -outset),
                size = Size(size.width + outset * 2f, size.height + outset * 2f),
                cornerRadius = CornerRadius(cornerRadius.toPx() + outset),
                style = Stroke(stroke)
            )
        }
    }

/** True while a hardware keyboard drives focus, when focus outlines show as on the web's `:focus-visible`. */
@Composable
internal fun lumenKeyboardFocusVisible(): Boolean = LocalInputModeManager.current.inputMode == InputMode.Keyboard

/**
 * A ghost small button, as the web's `ui-button--ghost ui-button--sm`. It keeps the 36 dp visual
 * height; Compose extends its touch bounds to the 48 dp minimum without a larger layout box.
 */
@Composable
internal fun LumenWorkflowGhostButton(label: String, onClick: () -> Unit, modifier: Modifier = Modifier, enabled: Boolean = true) {
    CompositionLocalProvider(LocalMinimumInteractiveComponentSize provides Dp.Unspecified) {
        LumenButton(onClick = onClick, modifier = modifier, intent = LumenButtonIntent.Quiet, size = LumenControlSize.Sm, enabled = enabled) {
            Text(label, maxLines = 1, softWrap = false)
        }
    }
}

// Input group -----------------------------------------------------------------------------------

/** The gap between a field and its icon or button addon, as the web group's 0.5 rem. */
internal val LumenInputGroupGap: Dp = LumenSpacing.Sm

/** A trailing slot sits 4 dp from the edge, as the web's button addon. */
internal val LumenInputGroupTrailingInset: Dp = LumenSpacing.Xs

/**
 * The inset of the text or add-on at one side of the group: the look's own inset at the outer edge,
 * and 12 dp [besideAddon], so text always keeps clear of a divider.
 */
internal fun lumenInputGroupInset(look: LumenFieldLook, besideAddon: Boolean): Dp =
    if (besideAddon) LumenSpacing.Md else look.horizontalPadding

/**
 * A single-line text field joined with addons in one frame. [leadingText] and [trailingText] draw
 * muted segments split from the field by a hairline, such as `https://` or `.com`. A [leading]
 * slot sits 12 dp from the edge and suits an icon; a [trailing] slot sits 4 dp from the edge and
 * suits a button such as [LumenIconButton]. Icons and default text in the slots take soft ink.
 *
 * [label] names the field for assistive technology but is not drawn: pair the group with a visible
 * label, such as [LumenFieldGroup]. Addon text joins the field's spoken hint, and addon buttons keep
 * their own names. The frame takes the field focus ring, the invalid border when [invalid] (with
 * [invalidLabel] as the spoken error), and the muted fill when [readOnly] or disabled.
 */
@Composable
fun LumenInputGroup(
    value: String,
    onValueChange: (String) -> Unit,
    label: String,
    modifier: Modifier = Modifier,
    placeholder: String? = null,
    leadingText: String? = null,
    trailingText: String? = null,
    leading: (@Composable () -> Unit)? = null,
    trailing: (@Composable () -> Unit)? = null,
    invalid: Boolean = false,
    invalidLabel: String = "Invalid value",
    readOnly: Boolean = false,
    enabled: Boolean = true,
    keyboardOptions: KeyboardOptions = KeyboardOptions.Default,
    keyboardActions: KeyboardActions = KeyboardActions.Default,
    visualTransformation: VisualTransformation = VisualTransformation.None
) {
    val colors = LocalLumenTheme.current.colors
    val source = remember { MutableInteractionSource() }
    val focused by source.collectIsFocusedAsState()
    val look = lumenFieldLook()
    val cell = rememberLumenFieldCell(look)
    // A field group can draw its label at the top of this frame; everything in it then sits lower.
    val inside = rememberLumenLabelClaim(look)
    val frame = lumenFieldFrame(look)
    val chrome = lumenFieldChrome(colors, enabled, readOnly, invalid, focused, frame.restBorderWidth, look)
    val textStyle = lumenTextStyle(16.sp, lineHeight = 24.sp).copy(color = chrome.text)
    val contentTop = if (inside) with(LocalDensity.current) { lumenInsideValueTop(singleLine = true) } else 0.dp
    val contentBottom = if (inside) LumenInsideLabelInset else 0.dp
    val outerInset = lumenInputGroupInset(look, besideAddon = false)
    LumenFieldStateReport(cell, focused = enabled && focused, invalid = invalid, muted = !enabled || readOnly)

    BasicTextField(
        value = value,
        onValueChange = onValueChange,
        modifier = modifier
            .lumenFieldCell(cell)
            .defaultMinSize(minWidth = LumenFieldMinWidth)
            .semantics { if (invalid) error(invalidLabel) },
        enabled = enabled,
        readOnly = readOnly,
        textStyle = textStyle,
        keyboardOptions = keyboardOptions,
        keyboardActions = keyboardActions,
        singleLine = true,
        maxLines = 1,
        visualTransformation = visualTransformation,
        interactionSource = source,
        cursorBrush = SolidColor(if (invalid) colors.danger else colors.brand),
        decorationBox = { innerTextField ->
            Row(
                Modifier
                    .heightIn(min = if (inside) LumenInsideFieldMinHeight else LumenFieldMinHeight)
                    .height(IntrinsicSize.Min)
                    .lumenFieldChrome(chrome, frame)
                    .clip(frame.shape),
                verticalAlignment = Alignment.CenterVertically
            ) {
                // The label names the field; the addon text below merges into it as the spoken hint.
                Box(Modifier.semantics { text = AnnotatedString(label) })
                if (leadingText != null) {
                    LumenInputGroupTextAddon(
                        leadingText, leading = true, divider = if (inside) 0.dp else frame.restBorderWidth,
                        filled = !look.changesFrame, outerInset = outerInset, top = contentTop, bottom = contentBottom
                    )
                }
                if (leading != null) {
                    Box(
                        Modifier.padding(
                            start = lumenInputGroupInset(look, besideAddon = leadingText != null),
                            top = contentTop,
                            end = LumenInputGroupGap,
                            bottom = contentBottom
                        )
                    ) {
                        LumenTintedSlot(colors.inkSoft, leading)
                    }
                }
                Box(
                    Modifier.weight(1f).padding(
                        start = lumenInputGroupInset(look, besideAddon = leadingText != null || leading != null),
                        top = contentTop,
                        end = lumenInputGroupInset(look, besideAddon = trailingText != null || trailing != null),
                        bottom = contentBottom
                    ),
                    contentAlignment = Alignment.CenterStart
                ) {
                    if (value.isEmpty() && placeholder != null) {
                        Text(placeholder, style = textStyle.copy(color = colors.inkMuted), maxLines = 1, overflow = TextOverflow.Ellipsis)
                    }
                    innerTextField()
                }
                if (trailing != null) {
                    Box(Modifier.padding(start = LumenInputGroupGap, end = LumenInputGroupTrailingInset)) {
                        LumenTintedSlot(colors.inkSoft, trailing)
                    }
                }
                if (trailingText != null) {
                    LumenInputGroupTextAddon(
                        trailingText, leading = false, divider = if (inside) 0.dp else frame.restBorderWidth,
                        filled = !look.changesFrame, outerInset = outerInset, top = contentTop, bottom = contentBottom
                    )
                }
            }
        }
    )
}

/** A muted text segment at the group edge with a hairline on its inner side. A field look drops its fill. */
@Composable
private fun LumenInputGroupTextAddon(
    text: String,
    leading: Boolean,
    divider: Dp,
    filled: Boolean,
    outerInset: Dp,
    top: Dp,
    bottom: Dp
) {
    val colors = LocalLumenTheme.current.colors
    Box(
        Modifier
            .fillMaxHeight()
            .background(if (filled) colors.surfaceMuted else Color.Transparent)
            .drawBehind {
                if (divider <= 0.dp) return@drawBehind
                val stroke = divider.toPx()
                val innerEdgeIsRight = leading == (layoutDirection == LayoutDirection.Ltr)
                val x = if (innerEdgeIsRight) size.width - stroke / 2f else stroke / 2f
                drawLine(colors.line, Offset(x, 0f), Offset(x, size.height), stroke)
            }
            .padding(
                start = if (leading) outerInset else LumenSpacing.Md,
                top = top,
                end = if (leading) LumenSpacing.Md else outerInset,
                bottom = bottom
            ),
        contentAlignment = Alignment.Center
    ) {
        Text(text, color = colors.inkMuted, style = lumenTextStyle(14.sp, lineHeight = 20.sp), maxLines = 1, softWrap = false)
    }
}

// Character count -------------------------------------------------------------------------------

/** Holds the last announced-against counter between compositions without causing recomposition. */
private class LumenCharacterCountMemory {
    var previous: LumenCharacterCountSnapshot? = null
}

/**
 * A remaining-character counter for the field above it: pass the field's current [text] and the
 * [max] user-perceived characters. Characters are grapheme clusters, so an emoji sequence counts
 * once. It never truncates input. The counter turns warning at the highest [announceAt] threshold
 * below the limit and danger once over it.
 *
 * Changes are announced politely only when typing crosses a threshold or the text goes over or
 * comes back within the limit, never on first render, on deletions, or when [max] changes. A
 * [max] outside 1 to 1,000,000,000 shows nothing. Localize with [remainingLabel] and [overLabel],
 * which receive the count of characters left or over.
 */
@Composable
fun LumenCharacterCount(
    text: String,
    max: Int,
    modifier: Modifier = Modifier,
    announceAt: List<Int> = listOf(20, 10, 0),
    locale: Locale = LocalLocale.current.platformLocale,
    remainingLabel: (Int) -> String = { lumenCharacterCountRemainingText(it, locale) },
    overLabel: (Int) -> String = { lumenCharacterCountOverText(it, locale) }
) {
    val colors = LocalLumenTheme.current.colors
    val limit = resolveLumenCharacterCountMax(max)
    val thresholds = remember(announceAt) { resolveLumenCharacterCountThresholds(announceAt) }
    val snapshot = lumenCharacterCountSnapshot(text, limit, thresholds, remainingLabel, overLabel)
    val memory = remember { LumenCharacterCountMemory() }
    var spoken by remember { mutableStateOf("") }

    LaunchedEffect(snapshot, thresholds) {
        val message = lumenCharacterCountAnnouncement(thresholds, memory.previous, snapshot)
        memory.previous = snapshot
        if (message != null) spoken = lumenLiveRegionText(spoken, message)
    }

    val color = when (snapshot.state) {
        LumenCharacterCountState.Within -> colors.inkSoft
        LumenCharacterCountState.Near -> lumenStatusTextColor(colors.warning)
        LumenCharacterCountState.Over -> lumenStatusTextColor(colors.danger)
    }
    val weight = if (snapshot.state == LumenCharacterCountState.Over) LumenTypography.SemiboldWeight else LumenTypography.RegularWeight

    Box(modifier) {
        Text(
            snapshot.text,
            color = color,
            style = lumenTextStyle(13.sp, weight, 19.5.sp).copy(fontFeatureSettings = "tnum")
        )
        LumenHiddenAnnouncer(spoken)
    }
}

// Error summary ---------------------------------------------------------------------------------

/** The share of danger in the summary border, mixed toward the line. */
internal const val LumenErrorSummaryBorderMix = 0.3f

/** The share of danger in a summary link, mixed toward ink for contrast. */
internal const val LumenErrorSummaryLinkMix = 0.78f

/** The opacity of a summary link's underline at rest. */
internal const val LumenErrorSummaryUnderlineOpacity = 0.4f

/**
 * A form-level list of problems. [formErrors] come first, then [errors]; messages are trimmed and
 * blank ones dropped, and nothing renders when none remain. A [LumenFieldError.focusable] error
 * shows as a link that calls [onSelectError], so the host can move focus to its field, for example
 * with a `FocusRequester`.
 *
 * With [focusOnAppear], focus moves to the [heading] whenever errors go from none to some, so
 * keyboard and screen reader users hear the summary first. The heading carries heading semantics
 * and the entries form a list.
 */
@Composable
fun LumenErrorSummary(
    errors: List<LumenFieldError>,
    modifier: Modifier = Modifier,
    formErrors: List<String> = emptyList(),
    heading: String = "There is a problem",
    onSelectError: ((LumenFieldError) -> Unit)? = null,
    focusOnAppear: Boolean = true
) {
    val entries = remember(errors, formErrors) { normalizeLumenErrorSummary(errors, formErrors) }
    val hasErrors = entries.isNotEmpty()
    val headingFocus = remember { FocusRequester() }
    // Saved so a configuration change does not move focus to a summary that was already shown.
    var shown by rememberSaveable { mutableStateOf(false) }

    LaunchedEffect(hasErrors) {
        if (!hasErrors) {
            shown = false
        } else if (!shown) {
            shown = true
            if (focusOnAppear) headingFocus.requestFocus()
        }
    }
    if (!hasErrors) return

    val theme = LocalLumenTheme.current
    val colors = theme.colors
    val radius = LumenSurfaceRadius.Md.scoped(theme.appearance.radiusScale)
    val shape = lumenScopedShape(LumenSurfaceRadius.Md)
    val borderWidth = lumenStructuralBorderWidth(LocalLumenNamedTheme.current, 1.dp)
    var headingFocused by remember { mutableStateOf(false) }
    val ringVisible = headingFocused && lumenKeyboardFocusVisible()

    Row(
        modifier
            .fillMaxWidth()
            .lumenFocusOutline(ringVisible, colors.danger, radius, 2.dp)
            .background(lumenColorMix(colors.danger, colors.surface, LumenColorMix.DangerToneSurface), shape)
            .border(borderWidth, lumenColorMix(colors.danger, colors.line, LumenErrorSummaryBorderMix), shape)
            .padding(horizontal = 18.dp, vertical = LumenSpacing.Lg)
            .semantics { isTraversalGroup = true },
        horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Md)
    ) {
        LumenGlyph(LumenChromeIcons.CircleExclamationPoint, 18.dp, colors.danger, Modifier.padding(top = 1.dp))
        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Text(
                heading,
                Modifier
                    .focusRequester(headingFocus)
                    .onFocusChanged { headingFocused = it.isFocused }
                    .focusable()
                    .semantics { heading() },
                color = colors.ink,
                style = lumenTextStyle(15.sp, LumenTypography.SemiboldWeight, 21.sp)
            )
            Column(
                Modifier.semantics { collectionInfo = CollectionInfo(entries.size, 1) },
                verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)
            ) {
                entries.forEachIndexed { index, entry ->
                    key(index) {
                        val item = Modifier.semantics { collectionItemInfo = CollectionItemInfo(index, 1, 0, 1) }
                        val error = entry.error
                        if (error != null && error.focusable && onSelectError != null) {
                            LumenErrorSummaryLink(entry.message, { onSelectError(error) }, item)
                        } else {
                            Text(entry.message, item, color = colors.ink, style = lumenTextStyle(14.sp))
                        }
                    }
                }
            }
        }
    }
}

/** A summary entry that targets a field: danger mixed toward ink, medium weight, with a soft underline. */
@Composable
private fun LumenErrorSummaryLink(message: String, onClick: () -> Unit, modifier: Modifier) {
    val colors = LocalLumenTheme.current.colors
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val focused by interaction.collectIsFocusedAsState()
    val color = lumenColorMix(colors.danger, colors.ink, LumenErrorSummaryLinkMix)
    val underline = if (pressed) color else colors.danger.copy(alpha = LumenErrorSummaryUnderlineOpacity)
    var layout by remember { mutableStateOf<TextLayoutResult?>(null) }
    val shape = lumenScopedShape(LumenSurfaceRadius.Sm)

    Text(
        message,
        modifier
            .clickable(interactionSource = interaction, indication = null, role = Role.Button, onClick = onClick)
            .lumenFocusRing(focused, colors.brand, shape)
            .drawBehind {
                val result = layout ?: return@drawBehind
                // The web underline sits 0.18 em below the baseline.
                val offset = 14.sp.toPx() * 0.18f
                val stroke = 1.dp.toPx()
                for (line in 0 until result.lineCount) {
                    val y = result.getLineBaseline(line) + offset
                    drawLine(underline, Offset(result.getLineLeft(line), y), Offset(result.getLineRight(line), y), stroke)
                }
            },
        color = color,
        style = lumenTextStyle(14.sp, LumenTypography.MediumWeight),
        onTextLayout = { layout = it }
    )
}

// Filter bar ------------------------------------------------------------------------------------

/** The flex basis of a filter control, as the web's 12 rem. */
internal val LumenFilterControlBasis: Dp = 192.dp

/** A removable filter pill is 28 dp tall, as the web's 1.75 rem. */
internal val LumenFilterPillMinHeight: Dp = 28.dp

/** The summary row is 32 dp tall and starts 8 dp before the content edge, as the web summary. */
internal val LumenFilterSummaryMinHeight: Dp = 32.dp
private val LumenFilterSummaryOverhang: Dp = LumenSpacing.Sm

/**
 * A collapsible filter area: a summary button with [label] that shows or hides the host's filter
 * [content], a row of removable [filters] with an optional reset, and an optional [resultLabel]
 * such as "24 results" on the summary row, announced politely when it changes.
 *
 * Controls in [content] wrap at a 192 dp basis and grow to fill each line; the first grows twice
 * as much. Pass [expanded] with [onExpandedChange] to control the disclosure, or leave [expanded]
 * null to let it keep its own state, open at first. While [pending], removal and reset are off and
 * the region, named by [label], reports [pendingLabel] as its state. [removeLabel] names each
 * pill's remove action; [actions] adds controls after the pills.
 */
@Composable
fun LumenFilterBar(
    filters: List<LumenActiveFilter>,
    modifier: Modifier = Modifier,
    label: String = "Filters",
    onRemoveFilter: ((String) -> Unit)? = null,
    removeLabel: (LumenActiveFilter) -> String = { "Remove ${it.label}: ${it.value}" },
    onReset: (() -> Unit)? = null,
    resetLabel: String = "Reset filters",
    resultLabel: String? = null,
    pending: Boolean = false,
    pendingLabel: String = "Busy",
    expanded: Boolean? = null,
    onExpandedChange: ((Boolean) -> Unit)? = null,
    expandedLabel: String = stringResource(R.string.lumen_expanded),
    collapsedLabel: String = stringResource(R.string.lumen_collapsed),
    actions: (@Composable () -> Unit)? = null,
    content: @Composable () -> Unit
) {
    // A repeated id would break the pill keys; keep the first rather than fail the screen.
    val uniqueFilters = lumenUniqueFilters(filters)
    var ownOpen by rememberSaveable { mutableStateOf(true) }
    val open = expanded ?: ownOpen
    val setOpen: (Boolean) -> Unit = { next ->
        if (expanded == null) ownOpen = next
        onExpandedChange?.invoke(next)
    }
    val announceResult = rememberLumenChangeAnnouncement(resultLabel.orEmpty())
    val showReset = onReset != null && uniqueFilters.isNotEmpty()

    // Each section below the summary brings its own 8 dp gap, so empty controls leave no space.
    Column(
        modifier.fillMaxWidth().semantics {
            isTraversalGroup = true
            contentDescription = label
            if (pending) stateDescription = pendingLabel
        }
    ) {
        LumenFilterBarHeader(
            summary = { LumenFilterBarSummary(label, open, expandedLabel, collapsedLabel) { setOpen(!open) } },
            result = {
                if (resultLabel != null) {
                    Box(Modifier.heightIn(min = LumenFilterSummaryMinHeight), contentAlignment = Alignment.CenterEnd) {
                        Text(
                            resultLabel,
                            // The live region belongs on the node that owns the text, so its change is what gets spoken.
                            if (announceResult) Modifier.semantics { liveRegion = LiveRegionMode.Polite } else Modifier,
                            color = LocalLumenTheme.current.colors.inkSoft,
                            style = lumenTextStyle(13.sp, lineHeight = 19.5.sp).copy(fontFeatureSettings = "tnum"),
                            textAlign = TextAlign.End
                        )
                    }
                }
            }
        )
        // The controls bring their own top gap, so the collapsed body leaves no space.
        LumenExpandableBody(open, label = "filter bar controls") { LumenFilterControls(content) }
        if (uniqueFilters.isNotEmpty() || showReset || actions != null) {
            FlowRow(
                Modifier.padding(top = LumenSpacing.Sm),
                horizontalArrangement = Arrangement.spacedBy(6.dp),
                verticalArrangement = Arrangement.spacedBy(6.dp),
                itemVerticalAlignment = Alignment.CenterVertically
            ) {
                uniqueFilters.forEach { filter ->
                    key(filter.id) {
                        LumenFilterPill(
                            text = "${filter.label}: ${filter.value}",
                            removeLabel = if (onRemoveFilter != null) removeLabel(filter) else null,
                            enabled = !pending,
                            onRemove = { onRemoveFilter?.invoke(filter.id) }
                        )
                    }
                }
                if (showReset) LumenWorkflowGhostButton(resetLabel, onReset, enabled = !pending)
                actions?.invoke()
            }
        }
    }
}

/**
 * The summary row: the summary at the start and the result at the end, at most half the width. The
 * summary starts [LumenFilterSummaryOverhang] before the edge so its icon aligns with the content.
 */
@Composable
private fun LumenFilterBarHeader(summary: @Composable () -> Unit, result: @Composable () -> Unit) {
    Layout(contents = listOf(summary, result), modifier = Modifier.fillMaxWidth()) { (summaries, results), constraints ->
        val bounded = constraints.hasBoundedWidth
        val gap = LumenSpacing.Sm.roundToPx()
        val overhang = LumenFilterSummaryOverhang.roundToPx()
        val resultPlaceables = results.map {
            it.measure(Constraints(maxWidth = if (bounded) constraints.maxWidth / 2 else Constraints.Infinity))
        }
        val resultWidth = resultPlaceables.maxOfOrNull { it.width } ?: 0
        val resultSpace = if (resultWidth > 0) resultWidth + gap else 0
        val summaryPlaceables = summaries.map {
            it.measure(Constraints(maxWidth = if (bounded) (constraints.maxWidth + overhang - resultSpace).coerceAtLeast(0) else Constraints.Infinity))
        }
        val width = if (bounded) {
            constraints.maxWidth
        } else {
            maxOf(constraints.minWidth, (summaryPlaceables.maxOfOrNull { it.width } ?: 0) - overhang + resultSpace)
        }
        val height = maxOf(summaryPlaceables.maxOfOrNull { it.height } ?: 0, resultPlaceables.maxOfOrNull { it.height } ?: 0)
        layout(width, height) {
            summaryPlaceables.forEach { it.placeRelative(-overhang, (height - it.height) / 2) }
            resultPlaceables.forEach { it.placeRelative(width - it.width, 0) }
        }
    }
}

@Composable
private fun LumenFilterBarSummary(label: String, open: Boolean, expandedLabel: String, collapsedLabel: String, onToggle: () -> Unit) {
    val colors = LocalLumenTheme.current.colors
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val focused by interaction.collectIsFocusedAsState()
    val rotation by animateFloatAsState(
        if (open) 180f else 0f,
        lumenChevronSpec(lumenReducedMotion()),
        label = "filter bar chevron"
    )
    val radius = LumenSurfaceRadius.Sm.scoped(LocalLumenTheme.current.appearance.radiusScale)
    val shape = lumenScopedShape(LumenSurfaceRadius.Sm)

    Row(
        Modifier
            .heightIn(min = LumenFilterSummaryMinHeight)
            .lumenFocusOutline(focused, colors.brand, radius, 2.dp)
            .background(if (pressed) colors.surfaceMuted else Color.Transparent, shape)
            .clickable(interactionSource = interaction, indication = null, role = Role.Button, onClick = onToggle)
            .semantics(mergeDescendants = true) {
                stateDescription = if (open) expandedLabel else collapsedLabel
                if (open) collapse { onToggle(); true } else expand { onToggle(); true }
            }
            .padding(start = LumenSpacing.Sm, end = 6.dp),
        horizontalArrangement = Arrangement.spacedBy(6.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        LumenGlyph(LumenChromeIcons.ListFilter, 16.dp, colors.inkMuted)
        Text(label, color = colors.ink, style = lumenTextStyle(14.sp, LumenTypography.SemiboldWeight, 20.sp), maxLines = 1,
            overflow = TextOverflow.Ellipsis, modifier = Modifier.weight(1f, fill = false))
        LumenGlyph(LumenChromeIcons.ChevronDown, 16.dp, colors.inkMuted, rotation = rotation)
    }
}

/**
 * Wraps filter controls as `flex: 1 1 12rem` with an 8 dp gap: every control on a line shares the
 * free space, the first twice as much, and controls on a line align to its bottom edge. The 8 dp
 * gap above the controls exists only when there are controls.
 */
@Composable
private fun LumenFilterControls(content: @Composable () -> Unit) {
    Layout(content, Modifier.fillMaxWidth()) { measurables, constraints ->
        val gap = LumenSpacing.Sm.roundToPx()
        val top = if (measurables.isEmpty()) 0 else gap
        val basis = LumenFilterControlBasis.roundToPx()
        val width = (if (constraints.hasBoundedWidth) constraints.maxWidth else measurables.size * (basis + gap) - gap).coerceAtLeast(0)
        val lines = lumenFilterControlLines(measurables.size, width, basis, gap)
        var index = 0
        val placedLines = lines.map { widths ->
            widths.map { lineWidth ->
                val placeable = measurables[index].measure(Constraints(minWidth = lineWidth, maxWidth = lineWidth))
                index += 1
                placeable
            }
        }
        val heights = placedLines.map { line -> line.maxOfOrNull { it.height } ?: 0 }
        val height = top + heights.sum() + gap * (heights.size - 1).coerceAtLeast(0)
        layout(width.coerceAtLeast(constraints.minWidth), height.coerceAtLeast(constraints.minHeight)) {
            var y = top
            placedLines.forEachIndexed { lineIndex, line ->
                var x = 0
                line.forEach { placeable ->
                    placeable.placeRelative(x, y + heights[lineIndex] - placeable.height)
                    x += placeable.width + gap
                }
                y += heights[lineIndex] + gap
            }
        }
    }
}

/** An applied filter: a muted pill, and with [removeLabel] a button that removes it. */
@Composable
private fun LumenFilterPill(text: String, removeLabel: String?, enabled: Boolean, onRemove: () -> Unit) {
    val colors = LocalLumenTheme.current.colors
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val focused by interaction.collectIsFocusedAsState()
    val removable = removeLabel != null
    val active = removable && enabled && pressed
    val borderWidth = lumenStructuralBorderWidth(LocalLumenNamedTheme.current, 1.dp)

    Row(
        Modifier
            .heightIn(min = LumenFilterPillMinHeight)
            .lumenFocusOutline(focused, colors.brand, LumenFilterPillMinHeight / 2, 2.dp)
            .background(if (active) colors.surfaceStrong else colors.surfaceMuted, CircleShape)
            .border(borderWidth, colors.line, CircleShape)
            .then(
                if (removeLabel != null) {
                    Modifier
                        .clickable(interactionSource = interaction, indication = null, enabled = enabled, role = Role.Button, onClick = onRemove)
                        .semantics { contentDescription = removeLabel }
                } else {
                    Modifier
                }
            )
            .alpha(if (removable && !enabled) LumenGhostDisabledOpacity else 1f)
            .padding(horizontal = 10.dp),
        horizontalArrangement = Arrangement.spacedBy(6.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(
            text,
            if (removable) Modifier.clearAndSetSemantics { } else Modifier,
            color = if (active) colors.ink else colors.inkSoft,
            style = lumenTextStyle(12.sp, LumenTypography.MediumWeight, 16.sp),
            maxLines = 1,
            overflow = TextOverflow.Ellipsis
        )
        if (removable) LumenGlyph(LumenChromeIcons.X, 14.dp, if (active) colors.ink else colors.inkMuted)
    }
}
