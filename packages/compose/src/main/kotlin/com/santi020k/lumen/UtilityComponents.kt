// cspell:words tnum Animatable measurables
package com.santi020k.lumen

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.Orientation
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.LocalMinimumInteractiveComponentSize
import androidx.compose.material3.LocalTextStyle
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableDoubleStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.layout.FirstBaseline
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.LocalLocale
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.isTraversalGroup
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.text
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.TextLayoutResult
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.intl.LocaleList
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDirection
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import java.util.Locale
import kotlinx.coroutines.delay

// Animated number --------------------------------------------------------------------------------

/**
 * A formatted metric that animates the first time it appears: `prefix + format(value) + suffix`
 * with exactly [decimals] fraction digits (0–20) and optional [grouping] for [locale].
 *
 * [LumenAnimatedNumberVariant.Count] shows [from] until it first composes, then eases to [value]
 * with an ease-out cubic over [duration] (slow by default). [LumenAnimatedNumberVariant.Odometer]
 * rolls each ASCII digit on a reel over [duration] (scene by default), neighbors 70 ms apart; digits
 * beyond 24 reels stay text. A later [value] eases or rolls from what is shown. With Android's
 * Remove animations setting on, the final value shows at once.
 *
 * The number keeps tabular figures, one left-to-right line, and the ambient [style] and content
 * color unless [color] is set. Assistive technology reads only the final formatted string.
 */
@Composable
fun LumenAnimatedNumber(
    value: Double,
    modifier: Modifier = Modifier,
    from: Double = 0.0,
    decimals: Int = 0,
    grouping: Boolean = true,
    locale: Locale = LocalLocale.current.platformLocale,
    prefix: String = "",
    suffix: String = "",
    variant: LumenAnimatedNumberVariant = LumenAnimatedNumberVariant.Count,
    duration: LumenMotionDuration? = null,
    style: TextStyle = LocalTextStyle.current,
    color: Color = Color.Unspecified
) {
    val format = remember(decimals, grouping, locale) { lumenAnimatedNumberFormat(decimals, grouping, locale) }
    val finalText = formatLumenAnimatedNumber(value, format, prefix, suffix)
    val millis = resolveLumenAnimatedNumberDuration(duration, variant).millis
    val reducedMotion = lumenReducedMotion()
    val numberStyle = style.merge(
        TextStyle(
            fontFeatureSettings = listOfNotNull(style.fontFeatureSettings, "tnum").joinToString(","),
            textDirection = TextDirection.Ltr
        )
    )
    val semantics = Modifier.clearAndSetSemantics { text = AnnotatedString(finalText) }

    when (variant) {
        LumenAnimatedNumberVariant.Count -> LumenCountNumber(
            value, from, format, prefix, suffix, millis, reducedMotion, numberStyle, color, modifier.then(semantics)
        )
        LumenAnimatedNumberVariant.Odometer -> LumenOdometerNumber(
            finalText, millis, reducedMotion, numberStyle, color, modifier.then(semantics)
        )
    }
}

@Composable
private fun LumenCountNumber(
    value: Double,
    from: Double,
    format: java.text.NumberFormat,
    prefix: String,
    suffix: String,
    millis: Int,
    reducedMotion: Boolean,
    style: TextStyle,
    color: Color,
    modifier: Modifier
) {
    var start by remember { mutableDoubleStateOf(from) }
    var target by remember { mutableDoubleStateOf(from) }
    var started by remember { mutableStateOf(false) }
    val progress = remember { Animatable(1f) }
    // The last frame writes the exact value rather than an interpolated one.
    val shown = if (progress.value >= 1f) target else start + (target - start) * progress.value

    LaunchedEffect(value, reducedMotion, millis) {
        val current = if (started) start + (target - start) * progress.value.coerceIn(0f, 1f) else from
        started = true
        if (reducedMotion || !value.isFinite() || !current.isFinite()) {
            start = value
            target = value
            progress.snapTo(1f)
            return@LaunchedEffect
        }
        start = current
        target = value
        progress.snapTo(0f)
        progress.animateTo(1f, tween(millis, easing = LumenCountEasing))
    }

    Text(
        formatLumenAnimatedNumber(shown, format, prefix, suffix),
        modifier,
        color = color,
        style = style,
        maxLines = 1,
        softWrap = false
    )
}

@Composable
private fun LumenOdometerNumber(
    text: String,
    millis: Int,
    reducedMotion: Boolean,
    style: TextStyle,
    color: Color,
    modifier: Modifier
) {
    val parts = remember(text) { splitLumenOdometer(text) }
    val reels = parts.count { it is LumenOdometerPart.Digit }

    // The number reads left to right as one run in every layout direction.
    CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr) {
        Row(modifier) {
            parts.forEach { part ->
                when (part) {
                    is LumenOdometerPart.Text -> Text(
                        part.value,
                        Modifier.alignByBaseline(),
                        color = color,
                        style = style,
                        maxLines = 1,
                        softWrap = false
                    )
                    // Reels are keyed from the end, so the ones digit keeps its reel when the number grows.
                    is LumenOdometerPart.Digit -> key(reels - part.index) {
                        LumenOdometerReel(part.digit, part.index, millis, reducedMotion, style, color, Modifier.alignByBaseline())
                    }
                }
            }
        }
    }
}

/**
 * One clipped digit window the size of its tabular digit, holding a two-turn reel that rests on the
 * digit's second turn. The first appearance rolls from the top after the reel's stagger; later
 * digits roll from the current row.
 */
@Composable
private fun LumenOdometerReel(
    digit: Int,
    index: Int,
    millis: Int,
    reducedMotion: Boolean,
    style: TextStyle,
    color: Color,
    modifier: Modifier
) {
    val rest = lumenOdometerRestRow(digit).toFloat()
    val row = remember { Animatable(if (reducedMotion) rest else 0f) }
    var rolled by remember { mutableStateOf(false) }

    LaunchedEffect(digit, reducedMotion) {
        if (reducedMotion) {
            row.snapTo(rest)
            rolled = true
            return@LaunchedEffect
        }
        if (!rolled) delay(index * LumenOdometerStaggerMillis)
        rolled = true
        row.animateTo(rest, tween(millis, easing = LumenMotion.EmphasizedEasing.toEasing()))
    }

    Layout(
        content = {
            Text(digit.toString(), color = color, style = style, maxLines = 1, softWrap = false)
            Column {
                repeat(LumenOdometerReelRows) { reelRow ->
                    Text(
                        (reelRow % 10).toString(),
                        Modifier.fillMaxWidth(),
                        color = color,
                        style = style,
                        textAlign = TextAlign.Center,
                        maxLines = 1,
                        softWrap = false
                    )
                }
            }
        },
        modifier = modifier.clipToBounds()
    ) { measurables, _ ->
        // The placeholder is measured for size and baseline only; the reel draws the digit.
        val placeholder = measurables[0].measure(Constraints())
        val strip = measurables[1].measure(Constraints.fixedWidth(placeholder.width))
        val rowHeight = strip.height / LumenOdometerReelRows.toFloat()
        layout(placeholder.width, placeholder.height, mapOf(FirstBaseline to placeholder[FirstBaseline])) {
            strip.placeWithLayer(0, 0) { translationY = -row.value * rowHeight }
        }
    }
}

// Theme toggle -----------------------------------------------------------------------------------

/** The theme toggle circle and its icons, as the web's 2.75 and 1.25 rem. */
internal val LumenThemeToggleSize: Dp = 44.dp
internal val LumenThemeToggleIconSize: Dp = 20.dp

/** The theme toggle's press spring, as the web's cubic-bezier(.34, 1.56, .64, 1) over 350 ms. */
private val LumenThemeTogglePressEasing = CubicBezierEasing(0.34f, 1.56f, 0.64f, 1f)

/** CSS `ease-out`, used by the sun and moon swap. */
private val LumenEaseOut = CubicBezierEasing(0f, 0f, 0.58f, 1f)

/**
 * A round icon button bound to the host's light or dark scheme, as [LumenTheme]'s `darkTheme`.
 * Pressing it reports the other scheme to [onDarkThemeChange]; the host applies it.
 *
 * The sun shows in light and the moon in dark, swapping with a turn and scale that stop when
 * Android's Remove animations setting is on. The button is named [label] and exposes the dark
 * scheme as its on state, as [LumenToggleButton] does. Its 44 dp circle keeps a 48 dp touch target.
 */
@Composable
fun LumenThemeToggle(
    darkTheme: Boolean,
    onDarkThemeChange: (Boolean) -> Unit,
    modifier: Modifier = Modifier,
    label: String = "Toggle color theme",
    enabled: Boolean = true
) {
    val disabled = !enabled
    val colors = LocalLumenTheme.current.colors
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val hovered by interaction.collectIsHoveredAsState()
    val focused by interaction.collectIsFocusedAsState()
    val reducedMotion = lumenReducedMotion()
    val highlighted = hovered && !disabled
    val emphasized = LumenMotion.EmphasizedEasing.toEasing()

    val scale by animateFloatAsState(
        if (pressed && !disabled && !reducedMotion) 0.93f else 1f,
        if (reducedMotion) snap() else tween(350, easing = LumenThemeTogglePressEasing),
        label = "theme toggle press"
    )
    val fill by animateColorAsState(
        if (highlighted) colors.brandSoft.copy(alpha = 0.35f) else colors.surface.copy(alpha = 0.68f),
        if (reducedMotion) snap() else tween(LumenMotion.SlowDurationMillis, easing = emphasized),
        label = "theme toggle fill"
    )
    val border by animateColorAsState(
        if (highlighted) Color.Transparent else colors.line.copy(alpha = 0.5f),
        if (reducedMotion) snap() else tween(LumenMotion.SlowDurationMillis, easing = emphasized),
        label = "theme toggle border"
    )
    val tint by animateColorAsState(
        if (highlighted) colors.brand else colors.inkSoft,
        if (reducedMotion) snap() else tween(200),
        label = "theme toggle icon"
    )
    val sun by animateFloatAsState(
        if (darkTheme) 0f else 1f,
        if (reducedMotion) snap() else tween(LumenMotion.SlowDurationMillis, easing = LumenEaseOut),
        label = "theme toggle sun"
    )
    val moon by animateFloatAsState(
        if (darkTheme) 1f else 0f,
        if (reducedMotion) snap() else tween(LumenMotion.SlowDurationMillis, delayMillis = 30, easing = LumenEaseOut),
        label = "theme toggle moon"
    )

    Box(
        modifier
            .size(LumenThemeToggleSize)
            .graphicsLayer {
                scaleX = scale
                scaleY = scale
            }
            .lumenFocusOutline(focused && !disabled, colors.brand, LumenThemeToggleSize / 2, 2.dp)
            .alpha(if (disabled) LumenGhostDisabledOpacity else 1f)
            .clip(CircleShape)
            .background(fill)
            .border(1.dp, border, CircleShape)
            .toggleable(
                value = darkTheme,
                interactionSource = interaction,
                indication = null,
                enabled = !disabled,
                role = androidx.compose.ui.semantics.Role.Button,
                onValueChange = onDarkThemeChange
            )
            .semantics { contentDescription = label },
        contentAlignment = Alignment.Center
    ) {
        LumenGlyph(
            LumenChromeIcons.Sun,
            LumenThemeToggleIconSize,
            tint,
            Modifier.graphicsLayer {
                scaleX = sun
                scaleY = sun
                rotationZ = 90f * (1f - sun)
                alpha = sun
            }
        )
        LumenGlyph(
            LumenChromeIcons.Moon,
            LumenThemeToggleIconSize,
            tint,
            Modifier.graphicsLayer {
                scaleX = moon
                scaleY = moon
                rotationZ = -90f * (1f - moon)
                alpha = moon
            }
        )
    }
}

// Language toggle --------------------------------------------------------------------------------

/** The language pill's minimum size, as the web's 2.5 rem. */
internal val LumenLanguageToggleMinSize: Dp = 40.dp

/**
 * A pill that switches to the next of [locales] and shows that locale's label. Pressing it reports
 * the next value to [onValueChange]; the host applies the language. Locales are trimmed, blank
 * entries and repeated values are dropped (keeping the first), and an empty list falls back to
 * English and Español. An unknown [value] counts as the first locale, and the last wraps to the first.
 *
 * The button is named by [labelTemplate] with `{current}` and `{next}` filled in. Each filled-in
 * label, and the visible one, is tagged with its locale's language, so its glyphs follow that
 * language and a screen reader can speak it in that language.
 */
@Composable
fun LumenLanguageToggle(
    value: String,
    onValueChange: (String) -> Unit,
    modifier: Modifier = Modifier,
    locales: List<LumenLocaleOption> = LumenDefaultLocales,
    labelTemplate: String = LumenLanguageLabelTemplate,
    enabled: Boolean = true
) {
    val disabled = !enabled
    val colors = LocalLumenTheme.current.colors
    val normalized = remember(locales) { normalizeLumenLocales(locales) }
    val (current, next) = getLumenLocalePair(normalized, value)
    val name = remember(labelTemplate, current, next) { lumenLanguageToggleName(labelTemplate, current, next) }
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val hovered by interaction.collectIsHoveredAsState()
    val focused by interaction.collectIsFocusedAsState()
    val fill by animateColorAsState(
        if ((pressed || hovered) && !disabled) colors.surfaceMuted else colors.surface,
        lumenTween(LumenMotion.StandardDurationMillis),
        label = "language toggle fill"
    )
    val borderWidth = lumenStructuralBorderWidth(LocalLumenNamedTheme.current, 1.dp)
    val visible = remember(next.label, next.value) { lumenLanguageLabel(next) }

    Row(
        modifier
            .heightIn(min = LumenLanguageToggleMinSize)
            .widthIn(min = LumenLanguageToggleMinSize)
            .lumenFocusOutline(focused && !disabled, colors.brand, LumenRadius.Full, 2.dp)
            .alpha(if (disabled) LumenGhostDisabledOpacity else 1f)
            .clip(CircleShape)
            .background(fill)
            .border(borderWidth, colors.line, CircleShape)
            .clickable(
                interactionSource = interaction,
                indication = null,
                enabled = !disabled,
                role = androidx.compose.ui.semantics.Role.Button
            ) { onValueChange(next.value) }
            // The name is text, not a content description, so its locale spans reach TalkBack.
            .clearAndSetSemantics { text = name }
            .padding(horizontal = LumenSpacing.Md, vertical = LumenSpacing.Sm),
        horizontalArrangement = Arrangement.spacedBy(6.dp, Alignment.CenterHorizontally),
        verticalAlignment = Alignment.CenterVertically
    ) {
        LumenGlyph(LumenChromeIcons.Languages, 16.dp, colors.inkSoft)
        Text(
            visible,
            Modifier.clearAndSetSemantics { },
            color = colors.ink,
            style = lumenTextStyle(13.sp, LumenTypography.MediumWeight, 16.sp),
            maxLines = 1,
            softWrap = false
        )
    }
}

/**
 * [labelTemplate] with `{current}` and `{next}` replaced by [current]'s and [next]'s labels in one
 * linear scan, so a label that itself contains a token is never expanded again. Each label is tagged
 * with its language as [lumenLanguageLabel] does.
 */
internal fun lumenLanguageToggleName(labelTemplate: String, current: LumenLocaleOption, next: LumenLocaleOption): AnnotatedString =
    buildAnnotatedString {
        var index = 0
        while (index < labelTemplate.length) {
            when {
                labelTemplate.startsWith(LumenLanguageCurrentToken, index) -> {
                    append(lumenLanguageLabel(current))
                    index += LumenLanguageCurrentToken.length
                }
                labelTemplate.startsWith(LumenLanguageNextToken, index) -> {
                    append(lumenLanguageLabel(next))
                    index += LumenLanguageNextToken.length
                }
                else -> {
                    append(labelTemplate[index])
                    index += 1
                }
            }
        }
    }

private const val LumenLanguageCurrentToken = "{current}"
private const val LumenLanguageNextToken = "{next}"

/**
 * A locale's label, tagged with its language when [LumenLocaleOption.value] is a valid language tag.
 * An unparsable tag leaves the label untagged rather than failing.
 */
internal fun lumenLanguageLabel(locale: LumenLocaleOption): AnnotatedString {
    val tag = locale.value
    val valid = tag.isNotBlank() && Locale.forLanguageTag(tag).toLanguageTag() != "und"
    if (!valid) return AnnotatedString(locale.label)
    return buildAnnotatedString {
        withStyle(SpanStyle(localeList = LocaleList(androidx.compose.ui.text.intl.Locale(tag)))) { append(locale.label) }
    }
}

// Toolbar ----------------------------------------------------------------------------------------

/**
 * The orientation of the enclosing [LumenToolbar], or null outside one. [LumenButton],
 * [LumenIconButton], [LumenToggleButton], [LumenDivider], [LumenButtonGroup], and
 * [LumenToggleGroup] read it to take the compact toolbar look.
 */
internal val LocalLumenToolbar = staticCompositionLocalOf<Orientation?> { null }

/**
 * The compact toolbar control: 32 dp visuals, 8 dp inline content inset, 13 sp labels, 16 dp icons,
 * and 6 dp gaps. The web pads 0.5 rem less its 1 px border; a Compose border takes no layout space.
 */
internal object LumenToolbarMetrics {
    val ControlSize: Dp = 32.dp
    val ControlPadding: Dp = 8.dp
    val ControlGap: Dp = 6.dp
    val IconSize: Dp = 16.dp
    val LabelSize = 13.sp
    val LabelLineHeight = 16.sp
    val Inset: Dp = 4.dp
    val Gap: Dp = 2.dp
    val WrapGap: Dp = 4.dp
    val SeparatorLength: Dp = 20.dp
    val SeparatorMargin: Dp = 4.dp
}

/**
 * Ends the scopes that belong to the anchor for overlay content: the enclosing toolbar and the
 * joined frame of a field set or choice list. Composition locals cross into popups and dialogs, so
 * without it a menu, sheet, or dialog opened from a toolbar control would take the compact toolbar
 * look, and a field in a dialog opened from a field set would lose its frame.
 */
@Composable
internal fun LumenOverlayScope(content: @Composable () -> Unit) {
    CompositionLocalProvider(
        LocalLumenToolbar provides null,
        LocalLumenFieldLook provides LocalLumenFieldLook.current.copy(cell = false),
        LocalLumenFieldSlot provides null,
        LocalLumenChoiceRow provides false,
        content = content
    )
}

/** True inside a [LumenToolbar]. */
@Composable
internal fun lumenInToolbar(): Boolean = LocalLumenToolbar.current != null

/** An icon button's metrics: the compact 32 dp toolbar control inside a toolbar, else its [size]. */
internal fun lumenIconButtonMetrics(size: LumenControlSize, toolbar: Boolean): LumenIconButtonMetrics =
    if (toolbar) LumenIconButtonMetrics(LumenIconSize.Sm, LumenToolbarMetrics.ControlSize) else LumenIconButtonMetrics.resolve(size)

/**
 * Inside a toolbar, Material's minimum interactive size is turned off so a control keeps its compact
 * layout; Compose still extends the touch bounds of a small control to 48 dp.
 */
@Composable
internal fun LumenToolbarTouchScope(content: @Composable () -> Unit) {
    CompositionLocalProvider(
        LocalMinimumInteractiveComponentSize provides if (lumenInToolbar()) 0.dp else LocalMinimumInteractiveComponentSize.current,
        content = content
    )
}

/**
 * A framed row, or with [Orientation.Vertical] a column, of compact controls named
 * [label]. A horizontal toolbar fills the width and wraps its controls 2 dp apart; a vertical one
 * hugs its widest control and stretches the others to match.
 *
 * Inside the toolbar, [LumenButton], [LumenIconButton], and [LumenToggleButton] take the compact
 * toolbar size, whatever size they are given: 32 dp visuals that keep a 48 dp touch target, 13 sp
 * labels, and 16 dp icons; pressed toggles fill brand soft with brand content. [LumenButtonGroup]
 * and [LumenToggleGroup] drop their own frame and become 2 dp groups, and a [LumenDivider] draws a
 * 20 dp hairline across the toolbar's direction to separate them, whatever its own orientation.
 * Controls keep their names and states, and focus moves through them in order. Menus, popovers,
 * sheets, dialogs, and tooltips opened from a toolbar control leave its scope and keep their own look.
 *
 * A vertical toolbar sizes itself from its children's intrinsic widths, so its direct children
 * must support intrinsic measurement: put controls in it, not lazy lists, `BoxWithConstraints`, or
 * other `SubcomposeLayout`-based layouts, which can't report intrinsics and would throw.
 */
@Composable
fun LumenToolbar(
    modifier: Modifier = Modifier,
    label: String = "Toolbar",
    orientation: Orientation = Orientation.Horizontal,
    content: @Composable () -> Unit
) {
    val colors = LocalLumenTheme.current.colors
    val named = LocalLumenNamedTheme.current
    val borderWidth = lumenStructuralBorderWidth(named, 1.dp)
    // Concentric with its controls in every theme: control radius + inset + hairline.
    val shape: Shape = if (named?.controlShape == LumenControlShape.Pill) {
        CircleShape
    } else {
        RoundedCornerShape(LumenSurfaceRadius.Sm.inTheme(named?.radii, 1f) + LumenToolbarMetrics.Inset + borderWidth)
    }
    val frame = Modifier
        .clip(shape)
        .background(colors.surface)
        .border(borderWidth, colors.line, shape)
        .semantics {
            contentDescription = label
            isTraversalGroup = true
        }
        .padding(LumenToolbarMetrics.Inset)

    CompositionLocalProvider(
        LocalLumenToolbar provides orientation,
        LocalContentColor provides colors.inkSoft
    ) {
        when (orientation) {
            Orientation.Horizontal -> FlowRow(
                modifier.fillMaxWidth().then(frame),
                horizontalArrangement = Arrangement.spacedBy(LumenToolbarMetrics.Gap),
                verticalArrangement = Arrangement.spacedBy(LumenToolbarMetrics.WrapGap),
                itemVerticalAlignment = Alignment.CenterVertically
            ) { content() }
            Orientation.Vertical -> LumenStretchColumn(modifier.then(frame), LumenToolbarMetrics.Gap, content)
        }
    }
}

/**
 * A column as wide as its widest child that stretches every child to that width, as a flex column
 * with `align-items: stretch` and `width: max-content`.
 */
@Composable
private fun LumenStretchColumn(modifier: Modifier, gap: Dp, content: @Composable () -> Unit) {
    Layout(content, modifier) { measurables, constraints ->
        val spacing = gap.roundToPx()
        val intrinsic = measurables.maxOfOrNull { it.maxIntrinsicWidth(Constraints.Infinity) } ?: 0
        val width = intrinsic.coerceIn(constraints.minWidth, constraints.maxWidth)
        val placeables = measurables.map { it.measure(Constraints(minWidth = width, maxWidth = width)) }
        val height = (placeables.sumOf { it.height } + spacing * (placeables.size - 1).coerceAtLeast(0))
            .coerceIn(constraints.minHeight, constraints.maxHeight)
        layout(width, height) {
            var y = 0
            placeables.forEach { placeable ->
                placeable.placeRelative(0, y)
                y += placeable.height + spacing
            }
        }
    }
}

/**
 * A [LumenToggleButton] inside a toolbar: a 32 dp ghost control in ink soft that fills surface muted
 * with ink content while touched or hovered, and brand soft with brand content while pressed.
 */
@Composable
internal fun LumenToolbarToggleButton(
    label: String,
    pressed: Boolean,
    onPressedChange: (Boolean) -> Unit,
    modifier: Modifier,
    icon: LumenIconResource?,
    iconOnly: Boolean,
    disabled: Boolean
) {
    val colors = LocalLumenTheme.current.colors
    val interaction = remember { MutableInteractionSource() }
    val down by interaction.collectIsPressedAsState()
    val hovered by interaction.collectIsHoveredAsState()
    val focused by interaction.collectIsFocusedAsState()
    val active = (down || hovered) && !disabled
    val shape = lumenScopedShape(LumenSurfaceRadius.Sm)
    val fill by animateColorAsState(
        when {
            pressed -> colors.brandSoft
            active -> colors.surfaceMuted
            else -> Color.Transparent
        },
        lumenTween(LumenMotion.FastDurationMillis),
        label = "toolbar toggle fill"
    )
    val content = when {
        pressed -> colors.brand
        active -> colors.ink
        else -> colors.inkSoft
    }

    Row(
        modifier
            .heightIn(min = LumenToolbarMetrics.ControlSize)
            .widthIn(min = LumenToolbarMetrics.ControlSize)
            .clip(shape)
            .background(fill)
            .toggleable(
                pressed,
                interactionSource = interaction,
                indication = null,
                enabled = !disabled,
                role = androidx.compose.ui.semantics.Role.Button,
                onValueChange = onPressedChange
            )
            .semantics(mergeDescendants = true) { contentDescription = label }
            .lumenFocusRing(focused && !disabled, colors.brand, shape)
            .alpha(if (disabled) 0.6f else 1f)
            .padding(horizontal = LumenToolbarMetrics.ControlPadding),
        horizontalArrangement = Arrangement.spacedBy(LumenToolbarMetrics.ControlGap, Alignment.CenterHorizontally),
        verticalAlignment = Alignment.CenterVertically
    ) {
        icon?.let { LumenGlyph(it, LumenToolbarMetrics.IconSize, content) }
        if (!iconOnly || icon == null) {
            Text(label, Modifier.clearAndSetSemantics { }, color = content, style = lumenToolbarLabelStyle(LumenTypography.MediumWeight))
        }
    }
}

/**
 * A toolbar group separator: a 20 dp line-colored hairline across [orientation], with 4 dp margins,
 * as the web's separator inside a toolbar. It is decorative and hidden from accessibility services.
 */
@Composable
internal fun LumenToolbarSeparator(orientation: Orientation, modifier: Modifier = Modifier) {
    val colors = LocalLumenTheme.current.colors
    val thickness = lumenDividerThickness(LocalLumenNamedTheme.current)
    val size = when (orientation) {
        Orientation.Horizontal -> Modifier
            .padding(horizontal = LumenToolbarMetrics.SeparatorMargin)
            .size(width = thickness, height = LumenToolbarMetrics.SeparatorLength)
        Orientation.Vertical -> Modifier
            .padding(vertical = LumenToolbarMetrics.SeparatorMargin)
            .fillMaxWidth()
            .height(thickness)
    }
    Spacer(modifier.then(size).background(colors.line))
}

// Change summary ---------------------------------------------------------------------------------

/**
 * A static before-and-after review list headed by [label]. Each [LumenChangeSummaryItem] shows its
 * field label, a Changed or Unchanged pill, and its before and after values; the host decides what
 * changed and may pass a localized [summary] such as "2 of 4 fields changed". Repeated ids are kept.
 *
 * Changed rows strike the old value through and set the new one in medium weight; unchanged rows
 * recede to muted ink. On containers at least 768 dp wide a row lays out in three columns; narrower
 * or unbounded containers, such as a horizontal scroller, stack the values under the field. Each row
 * reads as one element: "{label}, {state}, {Before} {before}, {After} {after}". [content] follows
 * the list, for actions such as Confirm.
 */
@Composable
fun LumenChangeSummary(
    items: List<LumenChangeSummaryItem>,
    modifier: Modifier = Modifier,
    label: String = "Changes",
    beforeLabel: String = "Before",
    afterLabel: String = "After",
    changedLabel: String = "Changed",
    unchangedLabel: String = "Unchanged",
    summary: String? = null,
    content: (@Composable () -> Unit)? = null
) {
    val colors = LocalLumenTheme.current.colors
    val shape = lumenScopedShape(LumenSurfaceRadius.Md)
    val line = lumenSurfaceLine()
    val borderWidth = lumenStructuralBorderWidth(LocalLumenNamedTheme.current, 1.dp)

    Column(
        modifier.semantics { isTraversalGroup = true },
        verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)
    ) {
        Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
            Text(
                label,
                Modifier.semantics { heading() },
                color = colors.ink,
                style = lumenTextStyle(15.sp, LumenTypography.SemiboldWeight, 21.sp)
            )
            if (!summary.isNullOrBlank()) {
                Text(summary, color = colors.inkMuted, style = lumenTextStyle(14.sp, lineHeight = 20.sp))
            }
        }
        if (items.isNotEmpty()) {
            LumenChangeSummaryList(items, shape, line, borderWidth) { item ->
                LumenChangeSummaryRow(item, beforeLabel, afterLabel, changedLabel, unchangedLabel)
            }
        }
        content?.invoke()
    }
}

@Composable
private fun LumenChangeSummaryList(
    items: List<LumenChangeSummaryItem>,
    shape: Shape,
    line: Color,
    borderWidth: Dp,
    row: @Composable (LumenChangeSummaryItem) -> Unit
) {
    val colors = LocalLumenTheme.current.colors
    Column(
        Modifier
            .fillMaxWidth()
            .clip(shape)
            .background(colors.surface)
            .border(borderWidth, line, shape)
    ) {
        items.forEachIndexed { index, item ->
            // Repeated ids are allowed, so rows key by position.
            key(index) {
                Box(
                    Modifier
                        .fillMaxWidth()
                        .then(if (index > 0) Modifier.lumenEdgeHairline(line, borderWidth, top = true) else Modifier)
                ) { row(item) }
            }
        }
    }
}

@Composable
private fun LumenChangeSummaryRow(
    item: LumenChangeSummaryItem,
    beforeLabel: String,
    afterLabel: String,
    changedLabel: String,
    unchangedLabel: String
) {
    val description = lumenChangeSummaryRowDescription(item, changedLabel, unchangedLabel, beforeLabel, afterLabel)
    val field: @Composable () -> Unit = {
        Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs), horizontalAlignment = Alignment.Start) {
            Text(
                item.label,
                color = LocalLumenTheme.current.colors.ink,
                style = lumenTextStyle(14.sp, LumenTypography.SemiboldWeight, 20.sp)
            )
            LumenChangeSummaryPill(if (item.changed) changedLabel else unchangedLabel, item.changed)
        }
    }

    Layout(
        content = {
            field()
            LumenChangeSummaryValue(beforeLabel, item.before, item.changed, before = true)
            LumenChangeSummaryValue(afterLabel, item.after, item.changed, before = false)
        },
        modifier = Modifier
            .fillMaxWidth()
            .clearAndSetSemantics { contentDescription = description }
            .padding(horizontal = LumenSpacing.Lg, vertical = LumenSpacing.Md)
    ) { measurables, constraints ->
        val columnGap = LumenSpacing.Lg.roundToPx()
        val rowGap = LumenSpacing.Xs.roundToPx()
        if (!constraints.hasBoundedWidth) {
            // Unbounded width, as in a horizontal scroller: the phone layout, as wide as its content.
            val head = measurables[0].measure(Constraints())
            val before = measurables[1].measure(Constraints())
            val after = measurables[2].measure(Constraints())
            val width = maxOf(head.width, before.width + columnGap + after.width).coerceAtLeast(constraints.minWidth)
            val height = head.height + rowGap + maxOf(before.height, after.height)
            return@Layout layout(width, height) {
                head.placeRelative(0, 0)
                before.placeRelative(0, head.height + rowGap)
                after.placeRelative(before.width + columnGap, head.height + rowGap)
            }
        }
        val width = constraints.maxWidth
        val wide = width.toDp() >= (LumenChangeSummaryWideWidthDp.dp - LumenSpacing.Lg * 2)
        if (wide) {
            // Desktop layout: 1.1fr / 1fr / 1fr.
            val available = (width - columnGap * 2).coerceAtLeast(0)
            val first = (available * 1.1f / 3.1f).toInt()
            val other = ((available - first) / 2).coerceAtLeast(0)
            val placeables = measurables.mapIndexed { index, measurable ->
                measurable.measure(Constraints(maxWidth = if (index == 0) first else other))
            }
            val height = placeables.maxOf { it.height }
            layout(width, height) {
                placeables[0].placeRelative(0, 0)
                placeables[1].placeRelative(first + columnGap, 0)
                placeables[2].placeRelative(first + columnGap + other + columnGap, 0)
            }
        } else {
            // Phone layout: the field spans both columns above the before and after values.
            val half = ((width - columnGap) / 2).coerceAtLeast(0)
            val head = measurables[0].measure(Constraints(maxWidth = width))
            val before = measurables[1].measure(Constraints(maxWidth = half))
            val after = measurables[2].measure(Constraints(maxWidth = half))
            val height = head.height + rowGap + maxOf(before.height, after.height)
            layout(width, height) {
                head.placeRelative(0, 0)
                before.placeRelative(0, head.height + rowGap)
                after.placeRelative(half + columnGap, head.height + rowGap)
            }
        }
    }
}

@Composable
private fun LumenChangeSummaryPill(text: String, changed: Boolean) {
    val colors = LocalLumenTheme.current.colors
    Text(
        text,
        Modifier
            .background(if (changed) colors.brandSoft else colors.surfaceMuted, CircleShape)
            .padding(horizontal = 6.dp),
        color = if (changed) colors.brand else colors.inkMuted,
        style = lumenTextStyle(12.sp, LumenTypography.MediumWeight, 18.sp),
        maxLines = 1,
        softWrap = false
    )
}

/** The share of danger in a changed row's strikethrough, as the web's `danger / 0.7`. */
internal const val LumenChangeSummaryStrikeOpacity = 0.7f

/** A value label above a value. A changed row's old value is struck through in danger. */
@Composable
private fun LumenChangeSummaryValue(label: String, value: String, changed: Boolean, before: Boolean) {
    val colors = LocalLumenTheme.current.colors
    var layout by remember { mutableStateOf<TextLayoutResult?>(null) }
    val strike = changed && before
    val strikeColor = colors.danger.copy(alpha = LumenChangeSummaryStrikeOpacity)

    Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
        Text(label, color = colors.inkMuted, style = lumenTextStyle(12.sp, lineHeight = 16.sp))
        Text(
            value,
            Modifier.then(
                if (!strike) {
                    Modifier
                } else {
                    Modifier.drawWithContent {
                        drawContent()
                        val result = layout ?: return@drawWithContent
                        val stroke = 1.dp.toPx()
                        // The strike sits through the middle of the lowercase letters, as CSS line-through.
                        val lift = 14.sp.toPx() * 0.3f
                        for (line in 0 until result.lineCount) {
                            val y = result.getLineBaseline(line) - lift
                            drawLine(strikeColor, Offset(result.getLineLeft(line), y), Offset(result.getLineRight(line), y), stroke)
                        }
                    }
                }
            ),
            color = if (changed && !before) colors.ink else colors.inkMuted,
            style = lumenTextStyle(
                14.sp,
                if (changed && !before) LumenTypography.MediumWeight else LumenTypography.RegularWeight,
                20.sp
            ),
            onTextLayout = { layout = it }
        )
    }
}

/** The toolbar label style: 13 sp at [weight]. */
@Composable
internal fun lumenToolbarLabelStyle(weight: Int): TextStyle =
    lumenTextStyle(LumenToolbarMetrics.LabelSize, weight, LumenToolbarMetrics.LabelLineHeight)
