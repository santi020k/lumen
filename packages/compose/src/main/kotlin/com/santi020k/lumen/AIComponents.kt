package com.santi020k.lumen

import android.content.ActivityNotFoundException
import android.content.ClipData
import androidx.compose.animation.core.AnimationSpec
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.sizeIn
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.input.InputTransformation
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.ProvideTextStyle
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.State
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.BlendMode
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.CompositingStrategy
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.TileMode
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.isAltPressed
import androidx.compose.ui.input.key.isCtrlPressed
import androidx.compose.ui.input.key.isMetaPressed
import androidx.compose.ui.input.key.isShiftPressed
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.layout.layout
import androidx.compose.ui.platform.ClipEntry
import androidx.compose.ui.platform.LocalClipboard
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.collapse
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.expand
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.semantics.text
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.LinkAnnotation
import androidx.compose.ui.text.TextRange
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.withLink
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlin.coroutines.cancellation.CancellationException
import kotlin.math.roundToInt
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

/** A chat message never spans the full column, so the sender's edge stays readable. */
private const val LumenMessageMaxWidthFraction = 0.85f

/** One streaming dot pulse, as the web's 1.2 s `ui-skeleton-pulse`. */
private const val LumenStreamPulseCycleMillis = 1_200

/** One reasoning label shimmer, as the web's 2.4 s `ui-shimmer`. */
private const val LumenReasoningShimmerMillis = 2_400

/** Copy feedback stays on the button for two seconds. */
private const val LumenCopyFeedbackMillis = 2_000L

/** Message actions fade further than ghost controls when disabled, as on the web, because they rest at muted ink. */
private const val LumenMessageActionDisabledOpacity = 0.45f

/** The outline of a pressed prompt suggestion, as the web's brand at 48 %. */
private const val LumenPromptSuggestionPressedBorderAlpha = 0.48f

/** The citation globe is quieter than the citation text. */
private const val LumenCitationIconOpacity = 0.75f

/** Prose line height for streamed answers: 14 sp at the web's 1.7. */
private const val LumenProseLineHeight = 23.8f

/** The prompt composer's send and stop visuals: a 40 dp control height less 8. */
private val LumenPromptControlSize = 32.dp

/** The prompt frame never starts shorter than three lines plus its action row. */
private val LumenPromptMinHeight = 120.dp

/** The prompt frame grows with its text up to this height, then scrolls. */
private val LumenPromptMaxHeight = 320.dp

/** The text keeps clear of the action row: the 32 dp controls with an 8 dp inset above and below. */
private val LumenPromptActionRowHeight = LumenPromptControlSize + LumenSpacing.Sm * 2

/** Limits a child to a fraction of the incoming maximum width while it keeps its own width below that. */
private fun Modifier.lumenMaxWidthFraction(fraction: Float): Modifier = layout { measurable, constraints ->
    val maxWidth = if (constraints.hasBoundedWidth) {
        (constraints.maxWidth * fraction).roundToInt().coerceAtLeast(constraints.minWidth)
    } else {
        constraints.maxWidth
    }
    val placeable = measurable.measure(constraints.copy(maxWidth = maxWidth))
    layout(placeable.width, placeable.height) { placeable.placeRelative(0, 0) }
}

/** Draws a [width] line of [color] along the leading edge, on the right in right-to-left layouts. */
private fun Modifier.lumenLeadingRule(color: Color, width: Dp): Modifier = drawBehind {
    val stroke = width.toPx()
    val x = if (layoutDirection == LayoutDirection.Rtl) size.width - stroke / 2f else stroke / 2f
    drawLine(color, Offset(x, 0f), Offset(x, size.height), stroke)
}

/** The hairline of a surface or card, a step lighter than control borders, as the web's surface line. */
@Composable
private fun lumenSurfaceLine(colors: LumenColorPalette): Color {
    val named = LocalLumenNamedTheme.current
    return lumenCardPalette(colors, LumenCardVariant.Default, named?.elevation, named?.flatCards == true).border
}

/** A chevron turn: 120 ms on the standard easing, or no animation when motion is reduced. */
private fun lumenChevronSpec(reducedMotion: Boolean): AnimationSpec<Float> =
    if (reducedMotion) snap() else lumenTween(LumenMotion.FastDurationMillis)

/** Gives host content the message body text: [color] at 14 sp on a 21 sp line in the theme font. */
@Composable
private fun AIBodyText(color: Color, lineHeight: Float = 21f, content: @Composable () -> Unit) {
    CompositionLocalProvider(LocalContentColor provides color) {
        ProvideTextStyle(lumenTextStyle(14.sp, lineHeight = lineHeight.sp), content)
    }
}

/**
 * True once [value] has changed since this call first entered composition, so a polite live region
 * announces real changes but stays quiet on first render and when its node scrolls back into view.
 */
@Composable
private fun rememberLumenAnnouncement(value: String): Boolean = remember { LumenAnnouncementGate(value) }.observe(value)

/** A polite live region, applied only once [announce] is true. */
private fun Modifier.lumenPoliteAnnouncement(announce: Boolean): Modifier =
    if (announce) semantics { liveRegion = LiveRegionMode.Polite } else this

/**
 * One chat message: the message itself is the bubble, a muted fill for the assistant on the leading
 * edge and a brand tint for the person on the trailing edge, at most 85 % of the column wide. An
 * optional 32 dp [avatar], such as `LumenAvatar(size = LumenAvatarSize.Sm)`, sits on the outer side.
 * Content keeps its own reading order and accessible nodes; use Material `Text` to inherit the
 * message text style.
 */
@Composable
fun LumenMessage(
    modifier: Modifier = Modifier,
    from: LumenMessageSender = LumenMessageSender.Assistant,
    avatar: (@Composable () -> Unit)? = null,
    content: @Composable () -> Unit
) {
    val theme = LocalLumenTheme.current
    val colors = theme.colors
    val user = from == LumenMessageSender.User
    val shape = RoundedCornerShape(LumenSurfaceRadius.Lg.scoped(theme.appearance.radiusScale) + LumenSpacing.Xs)

    Box(modifier.fillMaxWidth(), contentAlignment = if (user) Alignment.TopEnd else Alignment.TopStart) {
        Row(
            Modifier.lumenMaxWidthFraction(LumenMessageMaxWidthFraction),
            horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm),
            verticalAlignment = Alignment.Top
        ) {
            if (!user && avatar != null) MessageAvatar(avatar)
            Box(
                Modifier
                    .weight(1f, fill = false)
                    .background(if (user) colors.brandSoft else colors.surfaceMuted, shape)
                    .padding(horizontal = 14.dp, vertical = LumenSpacing.Sm)
            ) {
                AIBodyText(colors.ink, content = content)
            }
            if (user && avatar != null) MessageAvatar(avatar)
        }
    }
}

/** The avatar's top inset centers it on a one-line bubble. */
@Composable
private fun MessageAvatar(avatar: @Composable () -> Unit) {
    Box(Modifier.padding(top = LumenSpacing.Xs)) { avatar() }
}

/**
 * An assistant reply without a bubble: the streamed [content], then a status line with optional
 * [actions], then optional [sources]. [statusLabel] is announced politely when it changes, never on
 * first render. The content reads as prose in soft ink and is never a live region. [label] names
 * the reply for assistive technology.
 */
@Composable
fun LumenStreamMessage(
    statusLabel: String,
    modifier: Modifier = Modifier,
    label: String = stringResource(R.string.lumen_assistant),
    status: LumenStreamStatus = LumenStreamStatus.Idle,
    actions: (@Composable () -> Unit)? = null,
    sources: (@Composable () -> Unit)? = null,
    content: @Composable () -> Unit
) {
    val colors = LocalLumenTheme.current.colors

    Column(
        modifier.fillMaxWidth().semantics { contentDescription = label },
        verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)
    ) {
        // Streamed answers read as prose: soft ink on a 1.7 line height, as the web's `.ui-prose`.
        Box(Modifier.fillMaxWidth()) { AIBodyText(colors.inkSoft, lineHeight = LumenProseLineHeight, content = content) }
        FlowRow(
            horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm),
            itemVerticalAlignment = Alignment.CenterVertically
        ) {
            StreamStatus(status, statusLabel)
            actions?.invoke()
        }
        sources?.invoke()
    }
}

/** The dot and text color of a stream status. */
private fun lumenStreamStatusColor(colors: LumenColorPalette, status: LumenStreamStatus): Color = when (status) {
    LumenStreamStatus.Streaming -> colors.brand
    LumenStreamStatus.Complete -> colors.success
    LumenStreamStatus.Error -> colors.danger
    LumenStreamStatus.Idle, LumenStreamStatus.Canceled -> colors.inkMuted
}

@Composable
private fun StreamStatus(status: LumenStreamStatus, statusLabel: String) {
    val colors = LocalLumenTheme.current.colors
    val pulse: State<Float>? = if (status == LumenStreamStatus.Streaming && !lumenReducedMotion()) {
        rememberInfiniteTransition(label = "Lumen stream status").animateFloat(
            initialValue = 1f,
            targetValue = LumenSkeletonPulseMinAlpha,
            animationSpec = infiniteRepeatable(
                animation = tween(LumenStreamPulseCycleMillis / 2, easing = LumenSkeletonPulseEasing),
                repeatMode = RepeatMode.Reverse
            ),
            label = "Lumen stream dot opacity"
        )
    } else {
        null
    }
    val textColor = if (status == LumenStreamStatus.Error) lumenStatusTextColor(colors.danger) else colors.inkMuted

    Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
        Box(
            Modifier
                .size(6.dp)
                // Reading the pulse while drawing keeps it from recomposing every frame.
                .graphicsLayer { alpha = pulse?.value ?: 1f }
                .background(lumenStreamStatusColor(colors, status), CircleShape)
        )
        Text(
            text = statusLabel,
            color = textColor,
            style = lumenTextStyle(LumenTypography.XsSize, lineHeight = 16.8.sp),
            modifier = Modifier.lumenPoliteAnnouncement(rememberLumenAnnouncement(statusLabel))
        )
    }
}

/**
 * A 32 dp square icon action inside the prompt frame, in a 48 dp hit slot. Enabled actions take
 * [fill] and [content]; disabled ones take the flat neutral disabled button colors.
 */
@Composable
private fun PromptAction(
    contentDescription: String,
    enabled: Boolean,
    fill: Color,
    content: Color,
    onClick: () -> Unit,
    icon: LumenIconResource?,
    raised: Boolean = false
) {
    val colors = LocalLumenTheme.current.colors
    val named = LocalLumenNamedTheme.current
    val shape = lumenActionShape(named)
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val focused by interaction.collectIsFocusedAsState()
    val palette = if (enabled) {
        LumenButtonPalette(fill, Color.Transparent, content)
    } else {
        lumenDisabledButtonPalette(colors, LumenButtonIntent.Primary)
    }
    val reducedMotion = lumenReducedMotion()
    val depth = if (raised && enabled) lumenScopedDepth(LumenShadowLevel.Sm) else LumenDepth.None

    Box(
        Modifier
            .size(LumenMinTouchTarget)
            .clickable(interactionSource = interaction, indication = null, enabled = enabled, role = Role.Button, onClick = onClick)
            .semantics { this.contentDescription = contentDescription },
        contentAlignment = Alignment.Center
    ) {
        Box(
            Modifier
                .size(LumenPromptControlSize)
                .graphicsLayer {
                    val scale = if (pressed && enabled && !reducedMotion) 0.975f else 1f
                    scaleX = scale
                    scaleY = scale
                }
                .lumenDepth(depth, shape)
                .background(palette.background, shape)
                .border(lumenStructuralBorderWidth(named, 1.dp), palette.border, shape)
                .lumenFocusRing(focused, colors.brand, shape),
            contentAlignment = Alignment.Center
        ) {
            if (icon != null) {
                LumenGlyph(icon, 16.dp, palette.foreground)
            } else {
                // The web stop control is a filled square rather than the stroked square icon.
                Box(Modifier.size(10.dp).background(palette.foreground, RoundedCornerShape(2.dp)))
            }
        }
    }
}

/**
 * A prompt field with send and stop actions inside its frame. The host owns [value] and clears it
 * after [onSubmit], which receives the trimmed text. Send is off unless [enabled], while [pending], or
 * when the trimmed text is empty or longer than [maxLength]; the field never takes more than
 * [maxLength] characters. Stop appears only while [pending] and calls [onStop]. With
 * [submitOnEnter], a hardware Enter without modifiers sends and Shift+Enter adds a line; the
 * on-screen keyboard's Enter always adds a line. [actions] sit at the start of the action row.
 */
@Composable
fun LumenPromptComposer(
    value: String,
    onValueChange: (String) -> Unit,
    onSubmit: (String) -> Unit,
    modifier: Modifier = Modifier,
    label: String = stringResource(R.string.lumen_message),
    sendLabel: String = stringResource(R.string.lumen_send),
    stopLabel: String = stringResource(R.string.lumen_stop),
    maxLength: Int = LumenPromptDefaultLimit,
    enabled: Boolean = true,
    pending: Boolean = false,
    submitOnEnter: Boolean = false,
    onStop: () -> Unit = {},
    actions: (@Composable RowScope.() -> Unit)? = null
) {
    val disabled = !enabled
    val theme = LocalLumenTheme.current
    val colors = theme.colors
    val limit = normalizeLumenPromptLimit(maxLength)
    val controls = resolveLumenPromptComposerControls(value, limit, disabled = disabled, pending = pending)
    val interaction = remember { MutableInteractionSource() }
    val focused by interaction.collectIsFocusedAsState()
    val base = lumenFieldFrame()
    val radius = LumenSurfaceRadius.Md.scoped(theme.appearance.radiusScale)
    val frame = LumenFieldFrame(RoundedCornerShape(radius), radius, base.depth, base.restBorderWidth)
    val chrome = lumenFieldChrome(colors, enabled = !disabled, readOnly = false, invalid = false, focused = focused,
        restBorderWidth = frame.restBorderWidth)
    val submit = { if (controls.sendEnabled) onSubmit(trimLumenPrompt(value)) }
    val fieldState = rememberLumenControlledField(value) { next, _ -> onValueChange(next) }
    val limitInput = remember(limit) {
        InputTransformation {
            when (val edit = limitLumenPromptText(originalText.toString(), asCharSequence().toString(), limit)) {
                LumenPromptEdit.Accepted -> Unit
                LumenPromptEdit.Rejected -> revertAllChanges()
                is LumenPromptEdit.Cut -> {
                    replace(0, length, edit.text)
                    selection = TextRange(edit.caret)
                }
            }
        }
    }

    Column(modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(LumenFieldGap)) {
        // The field takes the label as its accessible name, so the visible copy stays out of the tree.
        LumenFieldLabel(label, Modifier.clearAndSetSemantics {})
        Box(Modifier.fillMaxWidth()) {
            BasicTextField(
                state = fieldState,
                inputTransformation = limitInput,
                modifier = Modifier
                    .fillMaxWidth()
                    .semantics { contentDescription = label }
                    .onPreviewKeyEvent { event ->
                        val plainEnter = (event.key == Key.Enter || event.key == Key.NumPadEnter) &&
                            !event.isShiftPressed && !event.isAltPressed && !event.isCtrlPressed && !event.isMetaPressed
                        if (!submitOnEnter || !plainEnter) {
                            false
                        } else {
                            if (event.type == KeyEventType.KeyDown) submit()
                            true
                        }
                    },
                enabled = !disabled,
                textStyle = lumenTextStyle(LumenTypography.MdSize, lineHeight = 24.sp).copy(color = chrome.text),
                cursorBrush = SolidColor(colors.brand),
                interactionSource = interaction,
                decorator = { innerTextField ->
                    Box(
                        Modifier
                            .fillMaxWidth()
                            .heightIn(min = LumenPromptMinHeight, max = LumenPromptMaxHeight)
                            .lumenFieldChrome(chrome, frame)
                            .padding(
                                start = LumenSpacing.Md,
                                end = LumenSpacing.Md,
                                top = 10.dp,
                                bottom = LumenPromptActionRowHeight
                            )
                    ) {
                        innerTextField()
                    }
                }
            )
            // The row overlays the frame's reserved lower edge; taps between its actions reach the field.
            Row(
                Modifier.align(Alignment.BottomStart).fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically
            ) {
                actions?.invoke(this)
                Spacer(Modifier.weight(1f))
                // Send, then stop, as the web and the other native adapters order them.
                PromptAction(
                    sendLabel, controls.sendEnabled, colors.brandSolid, colors.onBrand, submit,
                    icon = LumenChromeIcons.ArrowUp, raised = true
                )
                if (controls.stopVisible) {
                    PromptAction(stopLabel, controls.stopEnabled, colors.surfaceMuted, colors.ink, onStop, icon = null)
                }
            }
        }
    }
}

/**
 * The shown state of a disclosure whose host may or may not control it: [toggle] is the person's
 * action, and [set] applies a status-driven change. Both update the internal state and tell the host.
 */
private class AIDisclosureState(
    val expanded: Boolean,
    val toggle: () -> Unit,
    val set: (Boolean) -> Unit
)

/** Header semantics: the merged text names the button; the state follows the host's localized labels. */
private fun Modifier.aiDisclosureSemantics(
    expanded: Boolean,
    expandedLabel: String,
    collapsedLabel: String,
    toggle: () -> Unit
): Modifier = semantics {
    stateDescription = if (expanded) expandedLabel else collapsedLabel
    if (expanded) {
        collapse { toggle(); true }
    } else {
        expand { toggle(); true }
    }
}

@Composable
private fun rememberAIDisclosureState(
    expanded: Boolean?,
    onExpandedChange: ((Boolean) -> Unit)?,
    initial: Boolean,
    onUserToggle: () -> Unit = {}
): AIDisclosureState {
    var internal by rememberSaveable { mutableStateOf(initial) }
    val shown = expanded ?: internal
    val latestChange by rememberUpdatedState(onExpandedChange)
    val set: (Boolean) -> Unit = { next ->
        internal = next
        latestChange?.invoke(next)
    }
    return AIDisclosureState(shown, toggle = { onUserToggle(); set(!shown) }, set = set)
}

/**
 * A reasoning disclosure. It opens while [status] is streaming and closes once when streaming ends
 * (with [collapseOnComplete]); once the person opens or closes it, it never changes on its own
 * again. Pass [expanded] to control it, else it keeps its own state; [onExpandedChange] hears every
 * change. While streaming the label shimmers, unless the system removes animations. [expandedLabel]
 * and [collapsedLabel] localize the announced state.
 */
@Composable
fun LumenReasoning(
    label: String,
    modifier: Modifier = Modifier,
    status: LumenStreamStatus = LumenStreamStatus.Complete,
    collapseOnComplete: Boolean = true,
    expanded: Boolean? = null,
    onExpandedChange: ((Boolean) -> Unit)? = null,
    expandedLabel: String = stringResource(R.string.lumen_expanded),
    collapsedLabel: String = stringResource(R.string.lumen_collapsed),
    content: @Composable () -> Unit
) {
    val colors = LocalLumenTheme.current.colors
    var userToggled by rememberSaveable { mutableStateOf(false) }
    val state = rememberAIDisclosureState(
        expanded, onExpandedChange, lumenReasoningInitiallyExpanded(status), onUserToggle = { userToggled = true }
    )
    val previousStatus = remember { mutableStateOf(status) }
    val latestShown by rememberUpdatedState(state.expanded)
    val latestCollapse by rememberUpdatedState(collapseOnComplete)
    LaunchedEffect(status) {
        val previous = previousStatus.value
        previousStatus.value = status
        val next = resolveLumenReasoningExpanded(latestShown, previous, status, userToggled, latestCollapse)
        if (next != latestShown) state.set(next)
    }

    val reducedMotion = lumenReducedMotion()
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val focused by interaction.collectIsFocusedAsState()
    val tint = if (pressed) colors.ink else colors.inkSoft
    val rotation by animateFloatAsState(
        if (state.expanded) 180f else 0f, lumenChevronSpec(reducedMotion), label = "reasoning chevron"
    )
    val shimmer: State<Float>? = if (status == LumenStreamStatus.Streaming && !reducedMotion) {
        rememberInfiniteTransition(label = "Lumen reasoning shimmer").animateFloat(
            initialValue = 0f,
            targetValue = 1f,
            animationSpec = infiniteRepeatable(tween(LumenReasoningShimmerMillis, easing = LinearEasing), RepeatMode.Restart),
            label = "Lumen reasoning shimmer offset"
        )
    } else {
        null
    }
    val shape = lumenScopedShape(LumenSurfaceRadius.Sm)

    Column(modifier.fillMaxWidth()) {
        Box(
            Modifier
                .heightIn(min = LumenMinTouchTarget)
                .clickable(interactionSource = interaction, indication = null, role = Role.Button, onClick = state.toggle)
                .aiDisclosureSemantics(state.expanded, expandedLabel, collapsedLabel, state.toggle),
            contentAlignment = Alignment.CenterStart
        ) {
            // The header bleeds 4 dp past the content edge so its glyph lines up with the text below.
            Row(
                Modifier
                    .offset(x = -LumenSpacing.Xs)
                    .heightIn(min = 32.dp)
                    .lumenFocusRing(focused, colors.brand, shape)
                    .padding(horizontal = LumenSpacing.Xs),
                horizontalArrangement = Arrangement.spacedBy(6.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                LumenGlyph(LumenChromeIcons.Sparkle, 16.dp, tint)
                Text(
                    text = label,
                    color = tint,
                    style = lumenTextStyle(LumenTypography.SmSize, LumenTypography.MediumWeight, 22.4.sp),
                    modifier = Modifier.weight(1f, fill = false).then(
                        if (shimmer == null) {
                            Modifier
                        } else {
                            Modifier
                                .graphicsLayer { compositingStrategy = CompositingStrategy.Offscreen }
                                .drawWithContent {
                                    drawContent()
                                    // A 2× wide highlight band travels from the leading side across the label.
                                    val band = size.width * 2f
                                    val start = -band + band * 2f * shimmer.value
                                    drawRect(
                                        brush = Brush.linearGradient(
                                            0f to colors.inkMuted,
                                            0.35f to colors.inkMuted,
                                            0.5f to colors.ink,
                                            0.65f to colors.inkMuted,
                                            1f to colors.inkMuted,
                                            start = Offset(start, 0f),
                                            end = Offset(start + band, 0f),
                                            tileMode = TileMode.Repeated
                                        ),
                                        blendMode = BlendMode.SrcIn
                                    )
                                }
                        }
                    )
                )
                LumenGlyph(
                    LumenChromeIcons.ChevronDown, 16.dp, tint,
                    modifier = Modifier.padding(start = 2.dp),
                    rotation = rotation
                )
            }
        }
        if (state.expanded) {
            Column(
                Modifier
                    .padding(top = LumenSpacing.Sm)
                    .fillMaxWidth()
                    .lumenLeadingRule(lumenSurfaceLine(colors), 1.dp)
                    .padding(start = LumenSpacing.Md),
                verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)
            ) {
                AIBodyText(colors.inkMuted, lineHeight = 22.4f, content = content)
            }
        }
    }
}

/** The look of one message action. */
private enum class MessageActionTone { Rest, Selected, Copied, Failed }

/**
 * A 32 dp ghost icon action in a 48 dp hit slot: muted ink at rest, ink on surface muted while
 * pressed, a brand tint on brand soft when selected, and a success or danger tint for copy
 * feedback. Put the click handling and semantics on [modifier] with the same [interaction].
 */
@Composable
private fun MessageActionButton(
    icon: LumenIconResource,
    enabled: Boolean,
    tone: MessageActionTone,
    interaction: MutableInteractionSource,
    modifier: Modifier
) {
    val colors = LocalLumenTheme.current.colors
    val pressed by interaction.collectIsPressedAsState()
    val focused by interaction.collectIsFocusedAsState()
    val shape: Shape = lumenScopedShape(LumenSurfaceRadius.Sm)
    val active = pressed && enabled
    val tint = when {
        tone == MessageActionTone.Selected -> colors.brand
        tone == MessageActionTone.Copied -> colors.success
        tone == MessageActionTone.Failed -> colors.danger
        active -> colors.ink
        else -> colors.inkMuted
    }
    val fill = when {
        tone == MessageActionTone.Selected -> colors.brandSoft
        active -> colors.surfaceMuted
        else -> Color.Transparent
    }

    Box(modifier.size(LumenMinTouchTarget), contentAlignment = Alignment.Center) {
        Box(
            Modifier
                .size(32.dp)
                .alpha(if (enabled) 1f else LumenMessageActionDisabledOpacity)
                .background(fill, shape)
                .lumenFocusRing(focused && enabled, colors.brand, shape),
            contentAlignment = Alignment.Center
        ) {
            LumenGlyph(icon, 16.dp, tint)
        }
    }
}

private enum class CopyFeedback { Idle, Copied, Failed }

/**
 * Compact actions under an assistant reply, in this order: copy (when [copyValue] is set), retry
 * (with [retry]), a good and bad rating pair (with [showFeedback]), then [content]. Copy writes
 * [copyValue] to the system clipboard, shows [copiedLabel] or [copyErrorLabel] for two seconds
 * (announced once; the reset is silent), and tells [onCopy]. Clearing [enabled] or an empty [messageId]
 * turns off retry and rating; copy stays on. The rating is controlled: the buttons show [feedback]
 * only, and a press reports the next rating to [onFeedback] (null when the press clears the current
 * one) for the host to store.
 */
@Composable
fun LumenMessageActions(
    messageId: String,
    modifier: Modifier = Modifier,
    label: String = stringResource(R.string.lumen_message_actions),
    copyValue: String? = null,
    copyLabel: String = stringResource(R.string.lumen_copy),
    copiedLabel: String = stringResource(R.string.lumen_copied),
    copyErrorLabel: String = stringResource(R.string.lumen_copy_failed),
    onCopy: ((messageId: String, value: String) -> Unit)? = null,
    retry: Boolean = false,
    retryLabel: String = stringResource(R.string.lumen_retry),
    onRetry: (messageId: String) -> Unit = {},
    showFeedback: Boolean = true,
    positiveLabel: String = stringResource(R.string.lumen_good_response),
    negativeLabel: String = stringResource(R.string.lumen_bad_response),
    feedback: LumenMessageFeedback? = null,
    onFeedback: (messageId: String, feedback: LumenMessageFeedback?) -> Unit = { _, _ -> },
    enabled: Boolean = true,
    content: (@Composable () -> Unit)? = null
) {
    val disabled = !enabled
    val inactive = isLumenMessageActionsInactive(disabled, messageId)
    // A toolbar can stay in place while its message changes; the copy result belongs to one message.
    var copyFeedback by remember(messageId) { mutableStateOf(CopyFeedback.Idle) }
    var copyAttempt by remember(messageId) { mutableIntStateOf(0) }
    val clipboard = LocalClipboard.current
    val scope = rememberCoroutineScope()
    LaunchedEffect(messageId, copyAttempt) {
        if (copyFeedback != CopyFeedback.Idle) {
            delay(LumenCopyFeedbackMillis)
            copyFeedback = CopyFeedback.Idle
        }
    }

    FlowRow(
        modifier.semantics { contentDescription = label },
        itemVerticalAlignment = Alignment.CenterVertically
    ) {
        if (copyValue != null) {
            val interaction = remember { MutableInteractionSource() }
            val copyName = when (copyFeedback) {
                CopyFeedback.Idle -> copyLabel
                CopyFeedback.Copied -> copiedLabel
                CopyFeedback.Failed -> copyErrorLabel
            }
            MessageActionButton(
                icon = if (copyFeedback == CopyFeedback.Copied) LumenChromeIcons.Check else LumenChromeIcons.Copy,
                enabled = true,
                tone = when (copyFeedback) {
                    CopyFeedback.Idle -> MessageActionTone.Rest
                    CopyFeedback.Copied -> MessageActionTone.Copied
                    CopyFeedback.Failed -> MessageActionTone.Failed
                },
                interaction = interaction,
                modifier = Modifier
                    .clickable(interactionSource = interaction, indication = null, role = Role.Button) {
                        scope.launch {
                            val copied = try {
                                clipboard.setClipEntry(ClipEntry(ClipData.newPlainText(label, copyValue)))
                                true
                            } catch (cancellation: CancellationException) {
                                throw cancellation
                            } catch (_: RuntimeException) {
                                false
                            }
                            copyFeedback = if (copied) CopyFeedback.Copied else CopyFeedback.Failed
                            copyAttempt += 1
                            if (copied) onCopy?.invoke(messageId, copyValue)
                        }
                    }
                    .semantics {
                        contentDescription = copyName
                        // Announce the result once; the reset to the copy label stays silent.
                        if (copyFeedback != CopyFeedback.Idle) liveRegion = LiveRegionMode.Polite
                    }
            )
        }
        if (retry) {
            val interaction = remember { MutableInteractionSource() }
            MessageActionButton(
                icon = LumenChromeIcons.RotateCcw,
                enabled = !inactive,
                tone = MessageActionTone.Rest,
                interaction = interaction,
                modifier = Modifier
                    .clickable(interactionSource = interaction, indication = null, enabled = !inactive, role = Role.Button) {
                        onRetry(messageId)
                    }
                    .semantics { contentDescription = retryLabel }
            )
        }
        if (showFeedback) {
            listOf(
                Triple(LumenMessageFeedback.Positive, positiveLabel, LumenChromeIcons.ThumbsUp),
                Triple(LumenMessageFeedback.Negative, negativeLabel, LumenChromeIcons.ThumbsDown)
            ).forEach { (value, name, icon) ->
                val interaction = remember(value) { MutableInteractionSource() }
                val selected = feedback == value
                MessageActionButton(
                    icon = icon,
                    enabled = !inactive,
                    tone = if (selected) MessageActionTone.Selected else MessageActionTone.Rest,
                    interaction = interaction,
                    modifier = Modifier
                        .toggleable(
                            value = selected,
                            interactionSource = interaction,
                            indication = null,
                            enabled = !inactive,
                            role = Role.Checkbox
                        ) {
                            onFeedback(messageId, nextLumenMessageFeedback(feedback, value))
                        }
                        .semantics { contentDescription = name }
                )
            }
        }
        content?.invoke()
    }
}

/**
 * Starter prompts as wrapping pill buttons. Labels are trimmed, empty ones are dropped, and each
 * value falls back to its label; [onSuggestionSelect] receives the value so the host can fill or
 * send its composer. Nothing renders when no suggestion remains and there is no [content].
 */
@Composable
fun LumenPromptSuggestions(
    suggestions: List<LumenPromptSuggestion>,
    onSuggestionSelect: (String) -> Unit,
    modifier: Modifier = Modifier,
    label: String = stringResource(R.string.lumen_suggested_prompts),
    enabled: Boolean = true,
    content: (@Composable () -> Unit)? = null
) {
    val disabled = !enabled
    val resolved = remember(suggestions) { normalizeLumenPromptSuggestions(suggestions) }
    if (resolved.isEmpty() && content == null) return

    FlowRow(
        modifier.semantics { contentDescription = label },
        horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm),
        verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs),
        itemVerticalAlignment = Alignment.CenterVertically
    ) {
        resolved.forEach { suggestion ->
            androidx.compose.runtime.key(suggestion.key) {
                PromptSuggestionPill(suggestion.label, enabled = !disabled) { onSuggestionSelect(suggestion.value) }
            }
        }
        content?.invoke()
    }
}

@Composable
private fun PromptSuggestionPill(text: String, enabled: Boolean, onClick: () -> Unit) {
    val colors = LocalLumenTheme.current.colors
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val focused by interaction.collectIsFocusedAsState()
    val active = pressed && enabled
    val palette = if (enabled) {
        LumenButtonPalette(
            background = colors.surface,
            border = if (active) colors.brand.copy(alpha = LumenPromptSuggestionPressedBorderAlpha) else colors.line,
            foreground = if (active) colors.brand else colors.ink
        )
    } else {
        lumenDisabledButtonPalette(colors, LumenButtonIntent.Secondary)
    }

    Box(
        Modifier
            .heightIn(min = LumenMinTouchTarget)
            .clickable(interactionSource = interaction, indication = null, enabled = enabled, role = Role.Button, onClick = onClick),
        contentAlignment = Alignment.CenterStart
    ) {
        Text(
            text = text,
            color = palette.foreground,
            style = lumenTextStyle(13.sp, LumenTypography.MediumWeight, 18.sp),
            modifier = Modifier
                .heightIn(min = 36.dp)
                .background(palette.background, CircleShape)
                .border(1.dp, palette.border, CircleShape)
                .lumenFocusRing(focused, colors.brand, CircleShape)
                .padding(horizontal = LumenSpacing.Md, vertical = 9.dp)
        )
    }
}

/**
 * The record of one tool call: a framed disclosure whose summary shows [label] and whose body shows
 * [statusLabel], then [content]. Collapsed, the summary also speaks the status. A changed status is
 * announced politely either way, never on first render. It starts collapsed; pass
 * [expanded] to control it. [status] is the shared tool state; like the web, the view does not
 * change color or icon per status. [expandedLabel] and [collapsedLabel] localize the announced state.
 */
@Composable
fun LumenToolActivity(
    label: String,
    statusLabel: String,
    modifier: Modifier = Modifier,
    status: LumenToolStatus = LumenToolStatus.Queued,
    expanded: Boolean? = null,
    onExpandedChange: ((Boolean) -> Unit)? = null,
    expandedLabel: String = stringResource(R.string.lumen_expanded),
    collapsedLabel: String = stringResource(R.string.lumen_collapsed),
    content: (@Composable () -> Unit)? = null
) {
    val theme = LocalLumenTheme.current
    val colors = theme.colors
    val named = LocalLumenNamedTheme.current
    val state = rememberAIDisclosureState(expanded, onExpandedChange, initial = false)
    val shape = lumenScopedShape(LumenSurfaceRadius.Lg)
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val focused by interaction.collectIsFocusedAsState()
    val rotation by animateFloatAsState(
        if (state.expanded) 180f else 0f, lumenChevronSpec(lumenReducedMotion()), label = "tool activity chevron"
    )
    // While collapsed, the status joins the summary's spoken text and, once it changes, the summary
    // announces it politely; the gate starts fresh each time the summary collapses, so toggling is quiet.
    val collapsedAnnouncement = if (state.expanded) false else rememberLumenAnnouncement(statusLabel)

    Surface(
        modifier = modifier.fillMaxWidth(),
        color = colors.surface,
        contentColor = colors.ink,
        shape = shape,
        border = BorderStroke(lumenStructuralBorderWidth(named, theme.appearance.borderWidth.dp), lumenSurfaceLine(colors))
    ) {
        Column {
            Row(
                Modifier
                    .fillMaxWidth()
                    .heightIn(min = 56.dp)
                    .clickable(interactionSource = interaction, indication = null, role = Role.Button, onClick = state.toggle)
                    .aiDisclosureSemantics(state.expanded, expandedLabel, collapsedLabel, state.toggle)
                    .lumenPoliteAnnouncement(collapsedAnnouncement)
                    .background(if (pressed) colors.surfaceMuted else Color.Transparent)
                    .lumenFocusRing(focused, colors.brand, shape)
                    .padding(LumenSpacing.Lg),
                horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Md),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = label,
                    modifier = Modifier.weight(1f),
                    color = colors.ink,
                    style = lumenTextStyle(15.sp, LumenTypography.SemiboldWeight, 22.5.sp)
                )
                Box(
                    Modifier
                        .size(32.dp)
                        .background(if (state.expanded) colors.surfaceStrong else colors.surfaceMuted, CircleShape),
                    contentAlignment = Alignment.Center
                ) {
                    LumenGlyph(
                        LumenChromeIcons.ChevronDown, 16.dp,
                        if (state.expanded || pressed) colors.ink else colors.inkMuted,
                        rotation = rotation
                    )
                }
                if (!state.expanded) {
                    // Not drawn: it only adds the status to the summary's merged text, after the label.
                    Box(Modifier.semantics { text = AnnotatedString(statusLabel) })
                }
            }
            if (state.expanded) {
                Column(
                    Modifier
                        .fillMaxWidth()
                        .padding(start = LumenSpacing.Lg, end = LumenSpacing.Lg, bottom = LumenSpacing.Lg),
                    verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)
                ) {
                    Text(
                        text = statusLabel,
                        color = colors.inkSoft,
                        style = lumenTextStyle(LumenTypography.SmSize, lineHeight = 21.sp),
                        modifier = Modifier.lumenPoliteAnnouncement(rememberLumenAnnouncement(statusLabel))
                    )
                    if (content != null) AIBodyText(colors.inkSoft, lineHeight = 22.4f, content = content)
                }
            }
        }
    }
}

/**
 * A request for the person's decision on a card: [label] as its title, [content], [statusLabel]
 * (announced politely when it changes), then approve and reject buttons. Both buttons are off
 * unless [enabled], when [status] is no longer pending, or when [requestId] is empty. The card
 * never changes [status] itself: [onResponse] asks the host to act, and the host must still
 * authorize the operation before it updates [status] and [statusLabel].
 */
@Composable
fun LumenApprovalCard(
    label: String,
    requestId: String,
    statusLabel: String,
    onResponse: (requestId: String, response: LumenApprovalResponse) -> Unit,
    modifier: Modifier = Modifier,
    status: LumenApprovalStatus = LumenApprovalStatus.Pending,
    approveLabel: String = stringResource(R.string.lumen_approve),
    rejectLabel: String = stringResource(R.string.lumen_reject),
    enabled: Boolean = true,
    content: (@Composable () -> Unit)? = null
) {
    val disabled = !enabled
    val colors = LocalLumenTheme.current.colors
    val actionable = isLumenApprovalActionable(disabled, status, requestId)
    fun respond(response: LumenApprovalResponse) {
        if (actionable) onResponse(requestId, response)
    }

    LumenCard(modifier = modifier.fillMaxWidth().semantics { contentDescription = label }) {
        Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Lg)) {
            Text(
                text = label,
                color = colors.ink,
                style = lumenTextStyle(LumenTypography.SmSize, LumenTypography.SemiboldWeight, 21.sp)
            )
            if (content != null) AIBodyText(colors.ink, content = content)
            Text(
                text = statusLabel,
                color = colors.inkSoft,
                style = lumenTextStyle(LumenTypography.SmSize, lineHeight = 21.sp),
                modifier = Modifier.lumenPoliteAnnouncement(rememberLumenAnnouncement(statusLabel))
            )
            FlowRow(
                horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm),
                verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)
            ) {
                // Material text takes the button's 14 sp semibold label style, as the web buttons do.
                LumenButton(onClick = { respond(LumenApprovalResponse.Approve) }, enabled = actionable) {
                    Text(approveLabel)
                }
                LumenButton(
                    onClick = { respond(LumenApprovalResponse.Reject) },
                    intent = LumenButtonIntent.Secondary,
                    enabled = actionable
                ) {
                    Text(rejectLabel)
                }
            }
        }
    }
}

/**
 * A compact source chip: a globe and [label] on a muted pill. A safe absolute `http` or `https`
 * [href] without credentials makes it a link that opens through [LocalUriHandler], with a 48 dp hit
 * slot around the pill; anything else renders the same chip as inert text.
 */
@Composable
fun LumenSourceCitation(
    label: String,
    href: String?,
    modifier: Modifier = Modifier
) {
    val colors = LocalLumenTheme.current.colors
    val destination = resolveLumenCitationHref(href)

    if (destination == null) {
        Box(modifier) { CitationPill(label, pressed = false, focused = false) }
        return
    }

    val uriHandler = LocalUriHandler.current
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val focused by interaction.collectIsFocusedAsState()
    val linkText: AnnotatedString = remember(label, destination) {
        buildAnnotatedString { withLink(LinkAnnotation.Url(destination)) { append(label) } }
    }

    Box(
        modifier
            .sizeIn(minWidth = LumenMinTouchTarget, minHeight = LumenMinTouchTarget)
            .clickable(interactionSource = interaction, indication = null) {
                try {
                    uriHandler.openUri(destination)
                } catch (_: IllegalArgumentException) {
                    // No installed app can open the page; the chip stays as it was.
                } catch (_: ActivityNotFoundException) {
                    // As above, on versions that report the missing app directly.
                }
            }
            .semantics { text = linkText },
        contentAlignment = Alignment.Center
    ) {
        CitationPill(label, pressed = pressed, focused = focused, hidden = true)
    }
}

@Composable
private fun CitationPill(label: String, pressed: Boolean, focused: Boolean, hidden: Boolean = false) {
    val colors = LocalLumenTheme.current.colors
    val tint = if (pressed) colors.ink else colors.inkSoft

    Row(
        Modifier
            .then(if (hidden) Modifier.clearAndSetSemantics {} else Modifier)
            .clip(CircleShape)
            .background(if (pressed) colors.surfaceStrong else colors.surfaceMuted)
            .lumenFocusRing(focused, colors.brand, CircleShape)
            .padding(start = 7.dp, end = LumenSpacing.Sm, top = 1.dp, bottom = 1.dp),
        horizontalArrangement = Arrangement.spacedBy(5.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        LumenGlyph(LumenChromeIcons.Globe, 13.dp, tint, modifier = Modifier.alpha(LumenCitationIconOpacity))
        Text(text = label, color = tint, style = lumenTextStyle(13.sp, LumenTypography.MediumWeight, 20.sp))
    }
}
