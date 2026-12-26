package com.santi020k.lumen

import androidx.compose.foundation.focusGroup
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.text.TextAutoSize
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.focus.focusProperties
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.geometry.isSpecified
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.CanvasDrawScope
import androidx.compose.ui.graphics.layer.GraphicsLayer
import androidx.compose.ui.graphics.painter.Painter
import androidx.compose.ui.graphics.rememberGraphicsLayer
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.onPlaced
import androidx.compose.ui.layout.positionInParent
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/** The theme color of the dots. */
enum class LumenDotTone { Brand, Accent, Neutral }

/** The space between the dots of a [LumenDotField]. */
enum class LumenDotDensity(internal val gap: Double) { Low(22.0), Medium(16.0), High(12.0) }

/** What a [LumenDotSurface] shows: loose dots, its content, or dots held in the danger color. */
enum class LumenDotSurfaceStatus { Pending, Ready, Error }

/** What a [LumenDotStatus] shows: a loading pattern, a check or a cross. */
enum class LumenDotStatusState { Pending, Success, Error }

/** The loading pattern of a [LumenDotStatus]. */
enum class LumenDotStatusPattern { Ripple, Orbit, Scan }

/** The side of a [LumenDotStatus]. `Sm` has five dots a side instead of nine, so it reads inline. */
enum class LumenDotStatusSize(val dimension: Dp) { Sm(20.dp), Md(48.dp), Lg(96.dp) }

/**
 * The color of a [LumenDotStatus]. `Semantic` uses the brand, success and danger colors; `Inherit`
 * uses `LocalContentColor`, for buttons and other colored surfaces.
 */
enum class LumenDotStatusTone { Semantic, Inherit }

/** Theme colors of a tone. Most loose dots take the tone itself; the others take a companion. */
@Composable
private fun lumenDotColors(tone: LumenDotTone): DotColors {
    val colors = LocalLumenTheme.current.colors
    return remember(colors, tone) {
        val (main, second, spark) = when (tone) {
            LumenDotTone.Brand -> Triple(colors.brand, colors.accent, colors.inkSoft)
            LumenDotTone.Accent -> Triple(colors.accent, colors.brand, colors.inkSoft)
            LumenDotTone.Neutral -> Triple(colors.inkSoft, colors.inkMuted, colors.brand)
        }
        DotColors(main.toArgb(), second.toArgb(), spark.toArgb(), colors.inkMuted.toArgb(), colors.danger.toArgb())
    }
}

/**
 * A lattice of dots with a slow wave through it, behind [content]. Without content it is a plain
 * background: give it the size of its area, for example with `Modifier.matchParentSize()`.
 *
 * With [calm] the dots thin out around the frame of the content at its natural size, so text stays
 * easy to read; content that fills the field hides most dots. With [interactive] a tap sends a
 * ripple and a mouse or stylus pushes dots away. The field never consumes a pointer event, so
 * buttons and scrolling keep working. The dots are decoration and mean nothing to assistive technology.
 */
@Composable
fun LumenDotField(
    modifier: Modifier = Modifier,
    density: LumenDotDensity = LumenDotDensity.Medium,
    tone: LumenDotTone = LumenDotTone.Brand,
    calm: Boolean = true,
    interactive: Boolean = true,
    contentAlignment: Alignment = Alignment.Center,
    content: (@Composable BoxScope.() -> Unit)? = null
) {
    val scene = remember { DotFieldScene() }
    val scale = LocalDensity.current.density
    SideEffect {
        scene.arrange(density.gap, calm)
        if (content == null) scene.placeContent(null)
    }
    Box(
        modifier = modifier
            .defaultMinSize(minHeight = DotFieldMinHeight)
            .then(if (interactive) Modifier.dotPointer(scene) else Modifier),
        contentAlignment = contentAlignment
    ) {
        DotLayer(scene, lumenDotColors(tone), Modifier.matchParentSize().clipToBounds())
        if (content != null) Box(
            Modifier.onPlaced {
                val size = it.size
                val start = it.positionInParent()
                val end = start + Offset(size.width.toFloat(), size.height.toFloat())
                scene.placeContent(
                    if (size.width == 0 || size.height == 0) {
                        null
                    } else {
                        DotRect(start.x / scale, start.y / scale, end.x / scale, end.y / scale)
                    }
                )
            },
            content = content
        )
    }
}

private val DotFieldMinHeight = 192.dp

/**
 * A surface that is loose dots while its content is on the way and settles into the content once
 * [status] is `Ready`. Set the status from the real request, never from a timer.
 *
 * The surface takes the size of [content] from the start, so render the content with its final
 * size. Until it is ready the content can't be seen, touched, focused or read by assistive
 * technology. From Android 9 the dots settle in the colors of the content; earlier releases settle
 * in [tone] and fade over to it. `Error` holds the shape in the danger color; put the reason and a
 * retry action beside the surface.
 *
 * [label] says what the surface is doing, such as "Adding your card". It is announced politely when
 * it changes, so update it together with the status. [cornerRadius] is the radius of the content;
 * null uses the large radius of the theme.
 */
@Composable
fun LumenDotSurface(
    modifier: Modifier = Modifier,
    status: LumenDotSurfaceStatus = LumenDotSurfaceStatus.Pending,
    label: String? = null,
    tone: LumenDotTone = LumenDotTone.Brand,
    cornerRadius: Dp? = null,
    content: @Composable BoxScope.() -> Unit
) {
    val scene = remember { DotSurfaceScene(status) }
    val layer = if (DotCanReadContent) rememberGraphicsLayer() else null
    val radius = cornerRadius ?: LumenSurfaceRadius.Lg.scoped(LocalLumenTheme.current.appearance.radiusScale)
    val name = label?.trim()?.takeIf { it.isNotEmpty() }
    SideEffect { scene.arrange(radius.value.toDouble()) }
    LaunchedEffect(scene, status, layer) { scene.show(status, layer) }

    Box(
        modifier = if (name == null) {
            modifier
        } else {
            modifier.semantics {
                contentDescription = name
                liveRegion = LiveRegionMode.Polite
            }
        },
        propagateMinConstraints = true
    ) {
        val isShown = status == LumenDotSurfaceStatus.Ready && scene.isRevealed
        DotSurfaceContent(scene, layer, isShown, content)
        // Keeps touches from content that is still placed. The surface's parents receive them as usual.
        if (!isShown) Box(Modifier.matchParentSize().pointerInput(Unit) {})
        DotLayer(scene, lumenDotColors(tone), Modifier.matchParentSize())
    }
}

/** Measures the content in every status, and places it only when it is shown or its colors are read. */
@Composable
private fun DotSurfaceContent(
    scene: DotSurfaceScene,
    layer: GraphicsLayer?,
    isShown: Boolean,
    content: @Composable BoxScope.() -> Unit
) {
    val focus = LocalFocusManager.current
    var hasFocus by remember { mutableStateOf(false) }
    // Only focus held inside this surface is cleared. From Android 9, clearing focus outside touch mode
    // gives it to the first focusable node again, so hidden content also refuses focus below.
    LaunchedEffect(isShown, hasFocus) { if (!isShown && hasFocus) focus.clearFocus(force = true) }
    Layout(
        content = {
            Box(
                Modifier
                    .then(if (isShown) Modifier else Modifier.clearAndSetSemantics {})
                    .onFocusChanged { hasFocus = it.hasFocus }
                    .then(if (isShown) Modifier else Modifier.focusProperties { onEnter = { cancelFocusChange() } })
                    .focusGroup()
                    .drawWithContent { scene.drawContent(this, layer) },
                propagateMinConstraints = true,
                content = content
            )
        }
    ) { measurables, constraints ->
        val placeable = measurables.first().measure(constraints)
        layout(placeable.width, placeable.height) {
            if (scene.placesContent) placeable.place(0, 0)
        }
    }
}

/**
 * A small square of dots that moves while [status] is `Pending` and settles into a check or a cross
 * on `Success` or `Error`.
 *
 * It is decoration next to a visible label. Set [label] when no other text gives the status; it is
 * announced politely when it changes. Inside a button, use `LumenDotStatusTone.Inherit`.
 */
@Composable
fun LumenDotStatus(
    modifier: Modifier = Modifier,
    status: LumenDotStatusState = LumenDotStatusState.Pending,
    label: String? = null,
    pattern: LumenDotStatusPattern = LumenDotStatusPattern.Ripple,
    size: LumenDotStatusSize = LumenDotStatusSize.Md,
    tone: LumenDotStatusTone = LumenDotStatusTone.Semantic
) {
    val isSmall = size == LumenDotStatusSize.Sm
    val scene = remember { DotStatusScene(status, pattern, isSmall) }
    val colors = LocalLumenTheme.current.colors
    val color = when {
        tone == LumenDotStatusTone.Inherit -> LocalContentColor.current
        status == LumenDotStatusState.Success -> colors.success
        status == LumenDotStatusState.Error -> colors.danger
        else -> colors.brand
    }
    val name = label?.trim()?.takeIf { it.isNotEmpty() }
    SideEffect { scene.show(status, pattern, isSmall) }
    DotLayer(
        scene,
        remember(color) { DotColors(color.toArgb()) },
        modifier.size(size.dimension).clearAndSetSemantics {
            if (name != null) {
                contentDescription = name
                role = Role.Image
                liveRegion = LiveRegionMode.Polite
            }
        }
    )
}

/**
 * A short [text] drawn in dots with the bold display font of the theme. A new text sends the same
 * dots to the new letters.
 *
 * [fontSize] follows the font size setting of the device, and a text that is too wide for its
 * parent gets smaller until it fits. Assistive technology reads it as ordinary text. [count] sets the
 * exact number of dots, for example to show a number of people, between 40 and 5,000; null uses what
 * the size needs. With [interactive] a mouse or stylus pushes the dots apart.
 */
@Composable
fun LumenDotShape(
    text: String,
    modifier: Modifier = Modifier,
    fontSize: TextUnit = 64.sp,
    count: Int? = null,
    tone: LumenDotTone = LumenDotTone.Brand,
    interactive: Boolean = true
) {
    val density = LocalDensity.current
    val style = MaterialTheme.typography.displayLarge.copy(
        color = Color.Transparent,
        fontSize = fontSize,
        fontWeight = FontWeight.Bold,
        lineHeight = TextUnit.Unspecified
    )
    DotShapeBox(modifier, count, tone, interactive) { scene ->
        // The real text stays in place for assistive technology; only its color is missing.
        BasicText(
            text = text,
            style = style,
            maxLines = 1,
            softWrap = false,
            autoSize = TextAutoSize.StepBased(minFontSize = minOf(DotShapeMinFontSize.value, fontSize.value).sp, maxFontSize = fontSize),
            onTextLayout = { result ->
                val size = with(density) { result.layoutInput.style.fontSize.toDp() }.value.toDouble()
                scene.show(
                    DotDrawing(text, size) { canvas -> result.multiParagraph.paint(canvas, Color.Black) },
                    density.density
                )
            }
        )
    }
}

private val DotShapeMinFontSize = 12.sp

/**
 * One vector shape drawn in dots, such as `rememberVectorPainter(icon)` or a drawable from
 * `painterResource`. A new [painter] sends the same dots to the new shape. Everything that is not
 * transparent counts as the shape, so use a mark without a background.
 *
 * [label] names the shape for assistive technology; null makes it decoration. [height] sets its
 * size and keeps its proportions. The other parameters work as in the text version.
 */
@Composable
fun LumenDotShape(
    painter: Painter,
    label: String?,
    modifier: Modifier = Modifier,
    height: Dp = 64.dp,
    count: Int? = null,
    tone: LumenDotTone = LumenDotTone.Brand,
    interactive: Boolean = true
) {
    val density = LocalDensity.current
    val direction = LocalLayoutDirection.current
    val name = label?.trim()?.takeIf { it.isNotEmpty() }
    val ratio = painter.intrinsicSize.let {
        if (it.isSpecified && it.width > 0f && it.height > 0f) (it.width / it.height).takeIf(Float::isFinite) else null
    } ?: 1f
    DotShapeBox(
        modifier.clearAndSetSemantics {
            if (name != null) {
                contentDescription = name
                role = Role.Image
            }
        },
        count,
        tone,
        interactive
    ) { scene ->
        Layout(Modifier.height(height).aspectRatio(ratio, matchHeightConstraintsFirst = true)) { _, constraints ->
            val size = Size(constraints.minWidth.toFloat(), constraints.minHeight.toFloat())
            scene.show(
                DotDrawing(painter, (size.height / density.density).toDouble()) { canvas ->
                    CanvasDrawScope().draw(density, direction, canvas, size) { with(painter) { draw(size) } }
                },
                density.density
            )
            layout(constraints.minWidth, constraints.minHeight) {}
        }
    }
}

@Composable
private fun DotShapeBox(
    modifier: Modifier,
    count: Int?,
    tone: LumenDotTone,
    interactive: Boolean,
    content: @Composable BoxScope.(scene: DotShapeScene) -> Unit
) {
    val scene = remember { DotShapeScene() }
    SideEffect { scene.arrange(count?.takeIf { it > 0 }?.coerceIn(DotShapeCounts)) }
    // The inner box is exactly as large as the shape, so the dots land on it wherever it is aligned.
    Box(modifier) {
        Box(if (interactive) Modifier.dotPointer(scene) else Modifier) {
            content(scene)
            DotLayer(scene, lumenDotColors(tone), Modifier.matchParentSize())
        }
    }
}
