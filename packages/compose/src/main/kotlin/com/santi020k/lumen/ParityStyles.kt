package com.santi020k.lumen

import android.provider.Settings
import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.Easing
import androidx.compose.animation.core.TweenSpec
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/** The Compose easing for a token cubic bezier. */
internal fun LumenCubicBezier.toEasing(): Easing = CubicBezierEasing(x1, y1, x2, y2)

/** A tween at a motion token duration on the standard easing. */
internal fun <T> lumenTween(durationMillis: Int = LumenMotion.FastDurationMillis): TweenSpec<T> =
    tween(durationMillis = durationMillis, easing = LumenMotion.StandardEasing.toEasing())

/** Android's minimum touch target. Smaller visuals keep this hit slot by padding around them. */
internal val LumenMinTouchTarget: Dp = 48.dp

/** The opacity of a disabled ghost control, as on the web calendar navigation and segmented options. */
internal const val LumenGhostDisabledOpacity: Float = 0.5f

/** The fill of a quiet row or ghost control: brand soft when selected, muted while pressed, else none. */
internal fun lumenQuietFill(colors: LumenColorPalette, selected: Boolean, pressed: Boolean): Color = when {
    selected -> colors.brandSoft
    pressed -> colors.surfaceMuted
    else -> Color.Transparent
}

/** Draws the web's 2 dp brand focus ring inside [shape] while [focused]. */
internal fun Modifier.lumenFocusRing(focused: Boolean, color: Color, shape: Shape): Modifier =
    if (focused) border(LumenControlMetrics.FocusRingWidth, color, shape) else this

/**
 * One framed surface: the token shadow outside [shape], then a clipped surface fill and a line
 * border, as the web table, command palette, calendar, and popover panels draw it.
 */
internal fun Modifier.lumenFramedSurface(
    colors: LumenColorPalette,
    shape: Shape,
    depth: LumenDepth,
    borderWidth: Dp
): Modifier = lumenDepth(depth, shape).clip(shape).background(colors.surface).border(borderWidth, colors.line, shape)

/**
 * Draws a [width] hairline of [color] across the top or bottom edge, over the node's own
 * background, as the web's border-block hairlines on bars.
 */
internal fun Modifier.lumenEdgeHairline(color: Color, width: Dp, top: Boolean): Modifier = drawWithContent {
    drawContent()
    val stroke = width.toPx()
    val y = if (top) stroke / 2f else size.height - stroke / 2f
    drawLine(color, Offset(0f, y), Offset(size.width, y), stroke)
}

/**
 * True when the user turned animations off. Android's Remove animations setting sets the animator
 * duration scale to zero; any other scale keeps motion.
 */
internal fun lumenReducedMotion(animatorDurationScale: Float): Boolean = animatorDurationScale == 0f

/** Reads the system animator duration scale and reports whether motion should stop. */
@Composable
internal fun lumenReducedMotion(): Boolean {
    val resolver = LocalContext.current.contentResolver
    return remember(resolver) {
        lumenReducedMotion(Settings.Global.getFloat(resolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f))
    }
}

/** A theme radius as a rounded shape, scaled by the scope's appearance. */
@Composable
internal fun lumenScopedShape(radius: LumenSurfaceRadius): Shape =
    RoundedCornerShape(radius.scoped(LocalLumenTheme.current.appearance.radiusScale))

/** A body text style at a web size and weight that keeps the theme font and drops Material tracking. */
@Composable
internal fun lumenTextStyle(
    size: TextUnit,
    weight: Int = LumenTypography.RegularWeight,
    lineHeight: TextUnit = size * 1.5f
): TextStyle = MaterialTheme.typography.bodyMedium.copy(
    fontSize = size,
    fontWeight = FontWeight(weight),
    lineHeight = lineHeight,
    letterSpacing = 0.sp
)

/** True when the enclosing layout reads right to left. */
@Composable
internal fun lumenIsRtl(): Boolean = LocalLayoutDirection.current == LayoutDirection.Rtl

/**
 * A Lumen icon at an exact size. [rotation] turns it in degrees; [mirrored] flips it
 * horizontally, for directional glyphs in right-to-left layouts.
 */
@Composable
internal fun LumenGlyph(
    name: LumenIconResource,
    size: Dp,
    tint: Color,
    modifier: Modifier = Modifier,
    rotation: Float = 0f,
    mirrored: Boolean = false
) {
    Icon(
        painter = painterResource(name.id),
        contentDescription = null,
        modifier = modifier
            .size(size)
            .graphicsLayer {
                rotationZ = rotation
                scaleX = if (mirrored) -1f else 1f
            },
        tint = tint
    )
}

/**
 * A ghost icon button: a [visualSize] rounded visual that fills surface muted while pressed,
 * centered in a [LumenMinTouchTarget] hit slot. Disabled buttons fade to half opacity.
 * [autoMirror] flips directional glyphs in right-to-left layouts.
 */
@Composable
internal fun LumenGhostIconButton(
    name: LumenIconResource,
    contentDescription: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    visualSize: Dp = LumenControlMetrics.SmHeight,
    iconSize: Dp = 18.dp,
    autoMirror: Boolean = false
) {
    val colors = LocalLumenTheme.current.colors
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val focused by interaction.collectIsFocusedAsState()
    val shape = lumenScopedShape(LumenSurfaceRadius.Sm)
    val active = pressed && enabled

    Box(
        modifier
            .size(LumenMinTouchTarget)
            .clickable(
                interactionSource = interaction,
                indication = null,
                enabled = enabled,
                role = Role.Button,
                onClick = onClick
            )
            .semantics { this.contentDescription = contentDescription },
        contentAlignment = Alignment.Center
    ) {
        Box(
            Modifier
                .size(visualSize)
                .alpha(if (enabled) 1f else LumenGhostDisabledOpacity)
                .background(lumenQuietFill(colors, selected = false, pressed = active), shape)
                .lumenFocusRing(focused, colors.brand, shape),
            contentAlignment = Alignment.Center
        ) {
            LumenGlyph(
                name = name,
                size = iconSize,
                tint = if (active) colors.ink else colors.inkSoft,
                mirrored = autoMirror && lumenIsRtl()
            )
        }
    }
}

/**
 * A quiet pressable row: a [LumenMinTouchTarget] hit slot around a rounded visual at least
 * [visualMinHeight] tall that fills brand soft when [selected] and surface muted while pressed or
 * [highlighted] (an active keyboard option), with a brand focus ring for keyboard users. Put
 * semantics on [modifier]; the slot merges its descendants into one accessible node. [content]
 * receives whether the row is pressed.
 */
@Composable
internal fun LumenQuietRow(
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    selected: Boolean = false,
    highlighted: Boolean = false,
    role: Role = Role.Button,
    visualMinHeight: Dp = 32.dp,
    contentPadding: PaddingValues = PaddingValues(horizontal = LumenSpacing.Sm, vertical = LumenSpacing.Xs),
    horizontalArrangement: Arrangement.Horizontal = Arrangement.spacedBy(6.dp),
    content: @Composable RowScope.(pressed: Boolean) -> Unit
) {
    val colors = LocalLumenTheme.current.colors
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val focused by interaction.collectIsFocusedAsState()
    val shape = lumenScopedShape(LumenSurfaceRadius.Sm)
    val active = pressed && enabled

    Box(
        modifier
            .fillMaxWidth()
            .heightIn(min = LumenMinTouchTarget)
            .clickable(
                interactionSource = interaction,
                indication = null,
                enabled = enabled,
                role = role,
                onClick = onClick
            ),
        contentAlignment = Alignment.CenterStart
    ) {
        Row(
            Modifier
                .fillMaxWidth()
                .heightIn(min = visualMinHeight)
                .background(lumenQuietFill(colors, selected, active || (highlighted && enabled)), shape)
                .lumenFocusRing(focused, colors.brand, shape)
                .padding(contentPadding),
            horizontalArrangement = horizontalArrangement,
            verticalAlignment = Alignment.CenterVertically
        ) {
            content(active)
        }
    }
}

/**
 * Select-style field chrome: the shared field chrome (small shadow at rest; brand edge and focus
 * halo while focused or [expanded]), a 48 dp minimum height, start-aligned text, and a trailing
 * [trailingIcon] in muted ink. A chevron-down turns over while [expanded]. With [onClick] null the
 * field is a display, such as a cascader's path summary; [clickEnabled] lets a read-only trigger
 * keep its read-only look while refusing clicks. Put semantics on [modifier].
 *
 * With [labelInside], or inside a [LumenFieldGroup] that places its label there, the text leaves
 * room for the label above it. [cell] is the slot of the component that owns the trigger.
 */
@Composable
internal fun LumenFieldTrigger(
    text: String,
    trailingIcon: LumenIconResource,
    modifier: Modifier = Modifier,
    placeholder: Boolean = false,
    expanded: Boolean = false,
    enabled: Boolean = true,
    readOnly: Boolean = false,
    invalid: Boolean = false,
    clickEnabled: Boolean = enabled,
    labelInside: Boolean = false,
    cell: LumenFieldSlot? = null,
    onClick: (() -> Unit)? = null
) {
    val colors = LocalLumenTheme.current.colors
    val interaction = remember { MutableInteractionSource() }
    val focused by interaction.collectIsFocusedAsState()
    val look = lumenFieldLook()
    val inside = labelInside || rememberLumenLabelClaim(look)
    val frame = lumenFieldFrame(look)
    val chrome = lumenFieldChrome(
        colors,
        enabled = enabled,
        readOnly = readOnly,
        invalid = invalid,
        focused = expanded || focused,
        restBorderWidth = frame.restBorderWidth,
        look = look
    )
    val valueTop = with(LocalDensity.current) { lumenInsideValueTop(singleLine = true) }
    val rotation by animateFloatAsState(
        if (expanded && trailingIcon == LumenChromeIcons.ChevronDown) 180f else 0f,
        lumenTween(LumenMotion.StandardDurationMillis),
        label = "field trigger chevron"
    )
    LumenFieldStateReport(
        cell ?: rememberLumenFieldCell(look),
        focused = enabled && (expanded || focused),
        invalid = invalid,
        muted = !enabled || readOnly
    )

    Row(
        modifier
            .fillMaxWidth()
            .heightIn(min = if (inside) LumenInsideFieldMinHeight else LumenMinTouchTarget)
            .then(
                if (onClick != null) {
                    Modifier.clickable(
                        interactionSource = interaction,
                        indication = null,
                        enabled = clickEnabled,
                        role = Role.Button,
                        onClick = onClick
                    )
                } else {
                    Modifier
                }
            )
            .lumenFieldChrome(chrome, frame)
            .padding(horizontal = look.horizontalPadding, vertical = if (inside) 0.dp else LumenSpacing.Sm),
        horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(
            text = text,
            color = if (placeholder) colors.inkMuted else chrome.text,
            style = lumenTextStyle(16.sp, lineHeight = 24.sp),
            maxLines = 2,
            overflow = TextOverflow.Ellipsis,
            modifier = Modifier
                .weight(1f)
                .then(if (inside) Modifier.padding(top = valueTop, bottom = LumenInsideLabelInset) else Modifier)
        )
        LumenGlyph(trailingIcon, 16.dp, colors.inkMuted, rotation = rotation)
    }
}
