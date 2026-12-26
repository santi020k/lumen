package com.santi020k.lumen

import android.graphics.Paint
import androidx.compose.animation.core.withInfiniteAnimationFrameNanos
import androidx.compose.foundation.layout.Spacer
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.drawIntoCanvas
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.nativeCanvas
import androidx.compose.ui.input.pointer.PointerEvent
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.PointerEventType
import androidx.compose.ui.input.pointer.PointerType
import androidx.compose.ui.layout.onVisibilityChanged
import androidx.compose.ui.node.CompositionLocalConsumerModifierNode
import androidx.compose.ui.node.ModifierNodeElement
import androidx.compose.ui.node.PointerInputModifierNode
import androidx.compose.ui.node.currentValueOf
import androidx.compose.ui.node.requireDensity
import androidx.compose.ui.platform.InspectorInfo
import androidx.compose.ui.platform.LocalInspectionMode
import androidx.compose.ui.platform.LocalViewConfiguration
import androidx.compose.ui.unit.IntSize
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.repeatOnLifecycle
import kotlin.math.roundToInt
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

/** How soon a scene needs its next frame. Only [Move] comes to an end by itself. */
internal enum class DotPace {
    /** Nothing moves, so the loop ends. */
    Rest,

    /** A slow, endless movement at about 30 frames a second. */
    Drift,

    /** An endless movement at the full rate. */
    Loop,

    /** A movement with an end, at the full rate. */
    Move
}

/** Theme colors of a scene, as ARGB integers. */
internal data class DotColors(val tone: Int, val second: Int = tone, val spark: Int = tone, val quiet: Int = tone, val danger: Int = tone)

private const val DotAlphaSteps = 20
private const val DotAlphaBits = 5
private const val DotSizeBits = 10
private const val DotIndexBits = 13

/**
 * Draws dots of the same color, opacity and size in one call. Each dot is a number that holds all
 * three and its place in the list, so sorting the numbers groups the dots without allocating.
 */
internal class DotBatch {
    private val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeCap = Paint.Cap.ROUND
    }
    private var keys = LongArray(0)
    private var x = FloatArray(0)
    private var y = FloatArray(0)
    private var points = FloatArray(0)
    private var count = 0
    private var density = 1f

    fun begin(capacity: Int, density: Float) {
        count = 0
        this.density = density
        if (capacity <= keys.size) return
        keys = LongArray(capacity)
        x = FloatArray(capacity)
        y = FloatArray(capacity)
        points = FloatArray(capacity * 2)
    }

    /** Adds one dot. Lengths are in density-independent pixels; dots too small or faint to see are left out. */
    fun add(color: Int, alpha: Double, atX: Double, atY: Double, radius: Double) {
        val step = (dotClamp(alpha) * DotAlphaSteps).roundToInt()
        if (radius < 0.15 || step == 0 || count == keys.size) return
        // Half a pixel is finer than the eye can follow and still groups most dots.
        val size = (radius * density * 4).roundToInt().coerceIn(1, (1 shl DotSizeBits) - 1)
        x[count] = (atX * density).toFloat()
        y[count] = (atY * density).toFloat()
        val look = (((color.toUInt().toLong() shl DotAlphaBits) or step.toLong()) shl DotSizeBits) or size.toLong()
        keys[count] = (look shl DotIndexBits) or count.toLong()
        count += 1
    }

    fun paint(canvas: android.graphics.Canvas, opacity: Double) {
        if (count == 0 || opacity <= 0) return
        keys.sort(0, count)
        var start = 0
        while (start < count) {
            val group = keys[start] shr DotIndexBits
            var end = start
            while (end < count && keys[end] shr DotIndexBits == group) {
                val index = (keys[end] and ((1L shl DotIndexBits) - 1)).toInt()
                points[end * 2] = x[index]
                points[end * 2 + 1] = y[index]
                end += 1
            }
            val color = (group shr (DotAlphaBits + DotSizeBits)).toInt()
            val step = (group shr DotSizeBits).toInt() and ((1 shl DotAlphaBits) - 1)
            paint.color = color
            paint.alpha = ((color ushr 24) * opacity * step / DotAlphaSteps).roundToInt()
            paint.strokeWidth = (group.toInt() and ((1 shl DotSizeBits) - 1)) / 2f
            canvas.drawPoints(points, start * 2, (end - start) * 2, paint)
            start = end
        }
    }
}

/** The pause before a drifting frame. The next display frame after it lands about 33 ms after the last. */
private const val DotDriftPauseMillis = 26L

/** The longest step a frame may take, so a stutter doesn't make the dots jump. */
private const val DotLongestStep = 0.05

/**
 * Places dots and moves them. The scene owns its clock and runs only while it is on screen, its
 * window is at least started and something moves. With reduced motion it draws one settled frame
 * for each change. Drawing reads the frame number, so a new frame never recomposes.
 */
internal abstract class DotScene {
    private val batch by lazy(LazyThreadSafetyMode.NONE) { DotBatch() }
    private val requests = Channel<Unit>(Channel.CONFLATED)
    private var frame by mutableIntStateOf(0)
    private var drawnFrames = 0
    private var canSee = false
    private var lastNanos = 0L
    private var pace = DotPace.Rest
    private var width = 0.0
    private var height = 0.0
    private var hasLayout = false
    private val onFrame: (Long) -> Unit = ::advanceTo

    /** Whether any of the scene is on screen, for the effect that runs it. */
    var isVisible by mutableStateOf(false)
        private set
    var isStill = false
        private set
    protected var time = DotStillTime
        private set

    /** The most dots [place] adds. */
    protected abstract val capacity: Int

    /** Opacity of the whole scene, over the opacity of each dot. */
    protected open val opacity: Double get() = 1.0

    /** Places the lattice for a new size. */
    abstract fun layout(width: Double, height: Double)

    /** Moves everything by [elapsed] seconds. */
    abstract fun advance(elapsed: Double): DotPace

    /** Reaches the end of every movement at once. */
    abstract fun finish()

    /** Adds the dots of the current moment. Calling it twice in a frame draws the same picture. */
    abstract fun place(batch: DotBatch, colors: DotColors)

    /** Runs instead of a frame while nobody can see the scene. */
    protected open fun leave() = Unit

    /** Follows a mouse or stylus; not a number once it leaves. */
    open fun pointTo(x: Double, y: Double) = Unit

    /** Reacts to a tap or click. */
    open fun press(x: Double, y: Double) = Unit

    /** Draws the next frame after an input changed. */
    fun wake() {
        when {
            isStill -> {
                finish()
                redraw()
            }
            canSee -> requests.trySend(Unit)
            else -> leave()
        }
    }

    fun reduceMotion(reduced: Boolean) {
        isStill = reduced
        time = DotStillTime
        wake()
    }

    fun changeVisibility(visible: Boolean) {
        canSee = visible
        isVisible = visible
        if (!visible && !isStill) leave()
    }

    // Text reports its layout while it is measured. Counting outside the state keeps that from observing it.
    protected fun redraw() {
        drawnFrames += 1
        frame = drawnFrames
    }

    /** Places the lattice again before the next drawing. */
    protected fun refresh() {
        hasLayout = false
        redraw()
    }

    /** Runs frames until the caller is cancelled. It waits without a loop while the scene rests. */
    suspend fun run() = coroutineScope {
        requests.trySend(Unit)
        for (request in requests) {
            // Compose tests cancel endless animations; a child keeps later changes working there.
            launch { animate() }.join()
        }
    }

    private suspend fun animate() {
        lastNanos = 0
        pace = DotPace.Move
        while (pace != DotPace.Rest) {
            if (pace == DotPace.Drift) delay(DotDriftPauseMillis)
            if (pace == DotPace.Move) withFrameNanos(onFrame) else withInfiniteAnimationFrameNanos(onFrame)
        }
    }

    private fun advanceTo(nanos: Long) {
        val elapsed = if (lastNanos == 0L) 0.0 else dotClamp((nanos - lastNanos) / 1e9, maximum = DotLongestStep)
        lastNanos = nanos
        time += elapsed
        pace = advance(elapsed)
        redraw()
    }

    fun draw(scope: DrawScope, colors: DotColors) {
        // Read first, so every new frame draws again even when this one has nothing to show.
        if (frame < 0) return
        val nextWidth = scope.size.width.toDouble() / scope.density
        val nextHeight = scope.size.height.toDouble() / scope.density
        if (nextWidth <= 0 || nextHeight <= 0) return
        if (!hasLayout || nextWidth != width || nextHeight != height) {
            width = nextWidth
            height = nextHeight
            hasLayout = true
            layout(nextWidth, nextHeight)
            if (isStill) finish()
        }
        batch.begin(capacity, scope.density)
        place(batch, colors)
        scope.drawIntoCanvas { batch.paint(it.nativeCanvas, opacity) }
    }
}

/**
 * Draws a scene in a layer of its own, so its frames don't draw anything else again, and runs it
 * while it may move.
 */
@Composable
internal fun DotLayer(scene: DotScene, colors: DotColors, modifier: Modifier = Modifier) {
    val still = lumenReducedMotion() || LocalInspectionMode.current
    val lifecycle = LocalLifecycleOwner.current.lifecycle
    DisposableEffect(scene, still) {
        scene.reduceMotion(still)
        onDispose {}
    }
    LaunchedEffect(scene, still, lifecycle, scene.isVisible) {
        if (!still && scene.isVisible) lifecycle.repeatOnLifecycle(Lifecycle.State.STARTED) { scene.run() }
    }
    Spacer(
        modifier
            .onVisibilityChanged(minFractionVisible = 0f) { scene.changeVisibility(it) }
            .graphicsLayer()
            .drawBehind { scene.draw(this, colors) }
    )
}

/** Tells a scene about the pointer. It never consumes an event, so taps and scrolling stay with their owners. */
internal fun Modifier.dotPointer(scene: DotScene): Modifier = this then DotPointerElement(scene)

private data class DotPointerElement(private val scene: DotScene) : ModifierNodeElement<DotPointerNode>() {
    override fun create() = DotPointerNode(scene)

    override fun update(node: DotPointerNode) {
        node.scene = scene
    }

    override fun InspectorInfo.inspectableProperties() {
        name = "dotPointer"
    }
}

private class DotPointerNode(var scene: DotScene) :
    Modifier.Node(), PointerInputModifierNode, CompositionLocalConsumerModifierNode {
    private var pressed: Offset? = null

    override fun sharePointerInputWithSiblings(): Boolean = true

    // The first pass comes before children and parents can consume the event.
    override fun onPointerEvent(pointerEvent: PointerEvent, pass: PointerEventPass, bounds: IntSize) {
        if (pass != PointerEventPass.Initial) return
        val change = pointerEvent.changes.firstOrNull() ?: return
        val isTouch = change.type == PointerType.Touch
        when (pointerEvent.type) {
            PointerEventType.Press -> pressed = change.position.takeIf { pointerEvent.changes.size == 1 }
            PointerEventType.Move -> {
                val slop = currentValueOf(LocalViewConfiguration).touchSlop
                pressed = pressed?.takeIf { (change.position - it).getDistance() <= slop }
                if (!isTouch) hover(change.position)
            }
            PointerEventType.Enter -> if (!isTouch) hover(change.position)
            PointerEventType.Exit -> leave()
            PointerEventType.Release -> {
                pressed?.let {
                    val density = requireDensity().density.toDouble()
                    scene.press(it.x / density, it.y / density)
                }
                pressed = null
                // A stylus that is lifted may leave without another event.
                if (change.type != PointerType.Mouse) leave()
            }
        }
    }

    override fun onCancelPointerInput() {
        pressed = null
        leave()
    }

    override fun onDetach() {
        onCancelPointerInput()
    }

    private fun hover(position: Offset) {
        val density = requireDensity().density.toDouble()
        scene.pointTo(position.x / density, position.y / density)
    }

    private fun leave() {
        scene.pointTo(Double.NaN, Double.NaN)
    }
}
