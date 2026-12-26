package com.santi020k.lumen

import android.os.Build
import androidx.annotation.ChecksSdkIntAtLeast
import androidx.annotation.RequiresApi
import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Canvas
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.Paint
import androidx.compose.ui.graphics.drawscope.ContentDrawScope
import androidx.compose.ui.graphics.drawscope.drawIntoCanvas
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.layer.GraphicsLayer
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import kotlin.math.abs
import kotlin.math.ceil
import kotlin.math.exp
import kotlin.math.floor
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt
import kotlin.math.sqrt
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.coroutines.withTimeoutOrNull

/** The lattice behind a dot field: a slow wave, ripples and a pointer that pushes dots away. */
internal class DotFieldScene : DotScene() {
    private val ripples = DotRipples()
    private var baseGap = LumenDotDensity.Medium.gap
    private var isCalm = true
    private var content: DotRect? = null
    private var lattice = DotFieldLattice.Empty
    private var pointerX = Double.NaN
    private var pointerY = Double.NaN

    override val capacity: Int get() = lattice.count

    fun arrange(gap: Double, isCalm: Boolean) {
        if (gap == baseGap && isCalm == this.isCalm) return
        baseGap = gap
        this.isCalm = isCalm
        refresh()
    }

    /** Takes the area of the content, or null without any. A calm field keeps clear of it. */
    fun placeContent(area: DotRect?) {
        if (area == content) return
        content = area
        refresh()
    }

    override fun layout(width: Double, height: Double) {
        lattice = dotFieldLattice(width, height, baseGap, content.takeIf { isCalm })
    }

    override fun pointTo(x: Double, y: Double) {
        if (isStill || (x.isNaN() && pointerX.isNaN())) return
        pointerX = x
        pointerY = y
        wake()
    }

    override fun press(x: Double, y: Double) {
        if (isStill) return
        ripples.add(x, y)
        wake()
    }

    override fun finish() {
        ripples.clear()
        pointerX = Double.NaN
        lattice.pushX.fill(0f)
        lattice.pushY.fill(0f)
    }

    override fun advance(elapsed: Double): DotPace {
        ripples.advance(elapsed)
        val settle = 1 - exp(-elapsed * DotFieldMotion.PushRate)
        val isHovering = !pointerX.isNaN()
        var isMoving = false
        for (index in 0 until lattice.count) {
            var towardX = 0.0
            var towardY = 0.0
            if (isHovering) {
                val awayX = lattice.x[index] - pointerX
                val awayY = lattice.y[index] - pointerY
                val distance = dotDistance(awayX, awayY)
                val push = dotFieldNear(distance) * DotFieldMotion.PushDistance / distance
                towardX = awayX * push
                towardY = awayY * push
            }
            val leftX = towardX - lattice.pushX[index]
            val leftY = towardY - lattice.pushY[index]
            if (abs(leftX) + abs(leftY) > 0.2) isMoving = true
            lattice.pushX[index] += (leftX * settle).toFloat()
            lattice.pushY[index] += (leftY * settle).toFloat()
        }
        return if (isMoving || ripples.count > 0) DotPace.Move else DotPace.Drift
    }

    override fun place(batch: DotBatch, colors: DotColors) {
        for (index in 0 until lattice.count) {
            val x = lattice.x[index].toDouble()
            val y = lattice.y[index].toDouble()
            var lift = dotFieldLift(x, y, time, ripples)
            if (!pointerX.isNaN()) lift += dotFieldNear(hypot(x - pointerX, y - pointerY)) * 0.7
            batch.add(
                if (lift > DotFieldMotion.LitLift) colors.tone else colors.quiet,
                dotFieldAlpha(lift),
                x + lattice.pushX[index],
                y + lattice.pushY[index],
                dotFieldRadius(lattice.presence[index].toDouble(), lattice.gap, lift)
            )
        }
    }
}

/** A distance that is safe to divide by. */
private fun dotDistance(x: Double, y: Double): Double = hypot(x, y).let { if (it == 0.0) 1.0 else it }

/** How scattered the lattice rests in each status; an error keeps a slightly loose edge. */
private val LumenDotSurfaceStatus.scatter: Double
    get() = when (this) {
        LumenDotSurfaceStatus.Pending -> 1.0
        LumenDotSurfaceStatus.Ready -> 0.0
        LumenDotSurfaceStatus.Error -> 0.14
    }

/** How long the finished content takes to fade in. */
private const val DotContentFadeSeconds = 0.35

/** CSS `ease`, which fades the content in on the web. */
private val DotContentFadeEasing = CubicBezierEasing(0.25f, 0.1f, 0.25f, 1f)

/** Reading the content's colors must never hold up a finished surface for longer than this. */
private const val DotReadMillis = 300L

/** The longest side of the bitmap that content colors are read from. */
private const val DotReadLimit = 320f

/** Whether this Android release can turn drawn content into a bitmap without an extra window surface. */
@get:ChecksSdkIntAtLeast(api = Build.VERSION_CODES.P)
internal val DotCanReadContent: Boolean
    get() = Build.VERSION.SDK_INT >= Build.VERSION_CODES.P

/** Colors read from a small picture of the content. */
internal class DotPicture(private val pixels: IntArray, private val width: Int, private val height: Int, private val scale: Double) {
    /** The color under a point, or 0 where the content shows nothing. */
    fun colorAt(x: Double, y: Double): Int {
        val column = (x * scale).toInt().coerceIn(0, width - 1)
        val row = (y * scale).toInt().coerceIn(0, height - 1)
        return dotContentColor(pixels[row * width + column])
    }
}

/** Rounds the channels of a color, which keeps the number of separate drawing calls small. */
internal fun dotContentColor(color: Int): Int {
    if (color ushr 24 < 128) return 0
    fun channel(shift: Int): Int = min(255, ((color ushr shift and 0xff) / 12f).roundToInt() * 12) shl shift
    return (0xff shl 24) or channel(16) or channel(8) or channel(0)
}

/** A surface that is dots while it is pending and its content once it is ready. */
internal class DotSurfaceScene(private var status: LumenDotSurfaceStatus) : DotScene() {
    private val placed = DotSurfacePlacement()
    private var lattice = DotSurfaceLattice.Empty
    private var radius = 0.0
    private var scatter = status.scatter
    private var failure = if (status == LumenDotSurfaceStatus.Error) 1.0 else 0.0

    // Leaving `Ready` starts from the content's own colors; an error never had them.
    private var showsContent = status == LumenDotSurfaceStatus.Ready
    private var picture: DotPicture? = null
    private var ownColors = IntArray(0)
    private var fade = 1.0
    private var reading by mutableStateOf<CompletableDeferred<Unit>?>(null)
    private var contentAlpha by mutableFloatStateOf(1f)

    /** Whether the content may be seen, touched and read by assistive technology. */
    var isRevealed by mutableStateOf(status == LumenDotSurfaceStatus.Ready)
        private set

    /** Hidden content keeps its size, but it is only placed while its colors are read. */
    val placesContent: Boolean get() = isRevealed || reading != null

    override val capacity: Int get() = lattice.count
    override val opacity: Double get() = if (status == LumenDotSurfaceStatus.Ready) dotClamp(scatter * 6) else 1.0

    fun arrange(radius: Double) {
        if (radius == this.radius) return
        this.radius = radius
        refresh()
    }

    /** Moves to another status. With a [layer], the dots first take the colors the content draws there. */
    suspend fun show(next: LumenDotSurfaceStatus, layer: GraphicsLayer?) {
        if (next == status) return
        val hasContent = next == LumenDotSurfaceStatus.Ready || status == LumenDotSurfaceStatus.Ready
        if (hasContent && layer != null && isVisible && !isStill && DotCanReadContent) read(layer)
        status = next
        showsContent = next == LumenDotSurfaceStatus.Ready || (showsContent && next == LumenDotSurfaceStatus.Pending)
        reveal(false)
        wake()
    }

    override fun layout(width: Double, height: Double) {
        lattice = dotSurfaceLattice(width, height, radius)
        val picture = picture
        ownColors = if (picture == null) {
            IntArray(lattice.count)
        } else {
            IntArray(lattice.count) { picture.colorAt(lattice.x[it].toDouble(), lattice.y[it].toDouble()) }
        }
    }

    override fun finish() {
        scatter = status.scatter
        failure = if (status == LumenDotSurfaceStatus.Error) 1.0 else 0.0
        reveal(status == LumenDotSurfaceStatus.Ready)
        finishFade()
    }

    // Finished content must not wait for someone to scroll to it: a screen reader can read it from here.
    override fun leave() {
        if (status == LumenDotSurfaceStatus.Ready) finish()
    }

    override fun advance(elapsed: Double): DotPace {
        val target = status.scatter
        val isPending = status == LumenDotSurfaceStatus.Pending
        val isError = status == LumenDotSurfaceStatus.Error
        val failureTarget = if (isError) 1.0 else 0.0
        val rate = if (isPending) DotSurfaceMotion.LooseRate else DotSurfaceMotion.SettleRate
        scatter = dotFollow(scatter, target, elapsed, rate)
        failure = dotFollow(failure, failureTarget, elapsed, DotSurfaceMotion.FailureRate)
        // The content fades in as the last dots reach their places.
        reveal(status == LumenDotSurfaceStatus.Ready && scatter < DotSurfaceMotion.SettledScatter)
        if (isRevealed && fade < 1) {
            fade = min(1.0, fade + elapsed / DotContentFadeSeconds)
            contentAlpha = DotContentFadeEasing.transform(fade.toFloat())
        }
        if (isPending) {
            if (scatter > 0.9) showsContent = false
            return if (scatter > 0.98) DotPace.Drift else DotPace.Move
        }
        val isSettled = scatter == target && failure == failureTarget && (isError || fade == 1.0)
        return if (isSettled) DotPace.Rest else DotPace.Move
    }

    override fun place(batch: DotBatch, colors: DotColors) {
        if (status == LumenDotSurfaceStatus.Ready && scatter == 0.0) return
        val shake = if (isStill) 0.0 else dotSurfaceShake(failure, time)
        for (index in 0 until lattice.count) {
            lattice.place(index, scatter, time, placed)
            val hue = lattice.hue[index]
            val own = ownColors[index]
            var color = if (hue >= 0.78f) colors.spark else if (hue >= 0.5f) colors.second else colors.tone
            var alpha = placed.alpha
            if (failure > 0.5) {
                color = colors.danger
                alpha = 0.85
            } else if (showsContent && picture != null && placed.loose < 0.45) {
                // Where the content shows nothing, its dots fade away instead of settling.
                if (own != 0) color = own
                alpha = if (own != 0) 1.0 else placed.loose
            }
            // A round dot with the area of the tumbling ellipse, because points are drawn round.
            batch.add(color, alpha, placed.x + shake, placed.y, placed.radius * sqrt(placed.flatness))
        }
    }

    /** Draws the content for the screen, for the reading of its colors, or not at all. */
    fun drawContent(scope: ContentDrawScope, layer: GraphicsLayer?) = with(scope) {
        val request = reading
        if (request != null && layer != null) {
            recordContent(this, layer)
            request.complete(Unit)
        }
        when {
            !isRevealed || contentAlpha <= 0f -> Unit
            contentAlpha >= 1f -> drawContent()
            else -> drawIntoCanvas { canvas ->
                // Room for shadows outside the content.
                val bounds = Rect(Offset.Zero, size).inflate(48.dp.toPx())
                canvas.saveLayer(bounds, Paint().apply { alpha = contentAlpha })
                drawContent()
                canvas.restore()
            }
        }
    }

    private fun reveal(shown: Boolean) {
        if (shown == isRevealed) return
        isRevealed = shown
        fade = 0.0
        contentAlpha = 0f
    }

    private fun finishFade() {
        fade = 1.0
        contentAlpha = 1f
    }

    private fun recordContent(scope: ContentDrawScope, layer: GraphicsLayer) = with(scope) {
        val shrink = dotReadScale(size.width, size.height, density)
        val room = IntSize(max(1, ceil(size.width * shrink).toInt()), max(1, ceil(size.height * shrink).toInt()))
        layer.record(size = room) {
            scale(shrink, Offset.Zero) { this@with.drawContent() }
        }
    }

    @RequiresApi(Build.VERSION_CODES.P)
    private suspend fun read(layer: GraphicsLayer) {
        val recorded = CompletableDeferred<Unit>()
        reading = recorded
        picture = try {
            withTimeoutOrNull(DotReadMillis) {
                recorded.await()
                readPicture(layer)
            }
        } catch (exception: CancellationException) {
            throw exception
        } catch (exception: RuntimeException) {
            // Some content can't be drawn twice; the dots then settle in the tone.
            null
        } finally {
            // A newer status may already read again while this reading is being cancelled.
            if (reading === recorded) reading = null
        }
        refresh()
    }

    private suspend fun readPicture(layer: GraphicsLayer): DotPicture {
        val image = layer.toImageBitmap()
        val scale = image.width / lattice.width
        return withContext(Dispatchers.Default) {
            val pixels = IntArray(image.width * image.height)
            image.readPixels(pixels)
            DotPicture(pixels, image.width, image.height, scale)
        }
    }
}

/** The scale that draws content at no more than one pixel for each density-independent pixel. */
internal fun dotReadScale(width: Float, height: Float, density: Float): Float =
    min(1f / density, DotReadLimit / max(1f, max(width, height)))

/** Something a dot shape can take the outline of. */
internal class DotDrawing(
    /** Tells a new shape, which the dots fly to, from the same one in another size. */
    val key: Any,
    /** Text size or shape height, in density-independent pixels. */
    val size: Double,
    /** Draws the shape in black. The canvas has one unit for each pixel of the component. */
    val draw: (canvas: Canvas) -> Unit
)

/** The most pixels a shape is read from. */
private const val DotMaskLimit = 1_000_000.0

/** Seconds until the last dot of a change has landed. */
private const val DotShapeLandedSeconds = DotShapeMotion.FlightSeconds + DotShapeMotion.LongestDelay

/** Dots that gather into text or a drawing and fly on to the next one. */
internal class DotShapeScene : DotScene() {
    private val random = DotRandom(11)
    private var drawing: DotDrawing? = null
    private var count: Int? = null
    private var density = 1f
    private var shownKey: Any? = null
    private var age = 0.0
    private var gap = 6.0
    private var radius = 0.0
    private var pointerX = Double.NaN
    private var pointerY = Double.NaN

    var dots = DotShapeDots(0)
        private set

    override val capacity: Int get() = dots.count

    fun arrange(count: Int?) {
        if (count == this.count) return
        this.count = count
        refresh()
        wake()
    }

    fun show(drawing: DotDrawing, density: Float) {
        this.drawing = drawing
        this.density = density
        refresh()
        wake()
    }

    override fun layout(width: Double, height: Double) {
        val drawing = drawing ?: return
        gather(drawing, dotMask(drawing, width, height), width, height)
    }

    /** Sends the dots to the shape that [mask] covers. */
    fun gather(drawing: DotDrawing, mask: DotMask, width: Double, height: Double) {
        val lattice = dotShapeLattice(mask, width, height, count, dotShapeGap(drawing.size))
        // A resize keeps landed dots in place. A new shape gathers them from where they are now, and
        // so does one that is laid out again in flight, as text is when its font arrives.
        age = if (drawing.key != shownKey || age < DotShapeLandedSeconds) 0.0 else Double.POSITIVE_INFINITY
        shownKey = drawing.key
        gap = lattice.gap
        if (radius == 0.0) radius = gap * DotShapeMotion.Radius
        dots = dotShapeGather(lattice.points, dots, width, height, random)
        moveDots()
    }

    /** Puts every dot where it belongs at the current age. */
    fun moveDots() {
        for (index in 0 until dots.count) dots.move(index, age)
    }

    override fun pointTo(x: Double, y: Double) {
        if (isStill || (x.isNaN() && pointerX.isNaN())) return
        pointerX = x
        pointerY = y
        wake()
    }

    override fun finish() {
        age = Double.POSITIVE_INFINITY
        radius = gap * DotShapeMotion.Radius
        pointerX = Double.NaN
        dots.pushX.fill(0f)
        dots.pushY.fill(0f)
    }

    override fun advance(elapsed: Double): DotPace {
        age += elapsed
        val radiusLeft = gap * DotShapeMotion.Radius - radius
        radius += if (abs(radiusLeft) < 0.01) radiusLeft else radiusLeft * (1 - exp(-elapsed * DotShapeMotion.ResizeRate))
        val settle = 1 - exp(-elapsed * DotShapeMotion.PushRate)
        val isHovering = !pointerX.isNaN()
        var isMoving = age < DotShapeLandedSeconds || radiusLeft != 0.0
        for (index in 0 until dots.count) {
            var towardX = 0.0
            var towardY = 0.0
            if (isHovering) {
                val awayX = dots.homeX[index] - pointerX
                val awayY = dots.homeY[index] - pointerY
                val distance = dotDistance(awayX, awayY)
                val push = dotShapePush(distance) / distance
                towardX = awayX * push
                towardY = awayY * push
            }
            val leftX = towardX - dots.pushX[index]
            val leftY = towardY - dots.pushY[index]
            if (abs(leftX) + abs(leftY) > 0.1) isMoving = true
            dots.pushX[index] += (leftX * settle).toFloat()
            dots.pushY[index] += (leftY * settle).toFloat()
        }
        return if (isMoving) DotPace.Move else DotPace.Rest
    }

    override fun place(batch: DotBatch, colors: DotColors) {
        moveDots()
        for (index in 0 until dots.count) {
            batch.add(
                colors.tone,
                dots.opacity[index].toDouble(),
                dots.x[index].toDouble() + dots.pushX[index],
                dots.y[index].toDouble() + dots.pushY[index],
                radius
            )
        }
    }

    /** Draws the shape once, with one pixel for each density-independent pixel, and reads what it covers. */
    private fun dotMask(drawing: DotDrawing, width: Double, height: Double): DotMask {
        val shrink = min(1.0, sqrt(DotMaskLimit / (width * height)))
        val columns = max(1, ceil(width * shrink).toInt())
        val rows = max(1, ceil(height * shrink).toInt())
        val image = ImageBitmap(columns, rows)
        val canvas = Canvas(image)
        canvas.scale((shrink / density).toFloat())
        drawing.draw(canvas)
        val pixels = IntArray(columns * rows)
        image.readPixels(pixels)
        return DotMask { x, y ->
            val column = floor(x * shrink).toInt()
            val row = floor(y * shrink).toInt()
            column < columns && row < rows && pixels[row * columns + column] ushr 24 > 127
        }
    }
}

/** The web's overshoot when a dot joins a result. */
private val DotSettleEasing = CubicBezierEasing(0.34f, 1.56f, 0.64f, 1f)

/** How long the opacity of a status dot takes to change. */
private const val DotStatusFadeSeconds = 0.3

/** A loading pattern whose dots become a check or a cross. */
internal class DotStatusScene(
    private var status: LumenDotStatusState,
    private var pattern: LumenDotStatusPattern,
    private var isSmall: Boolean
) : DotScene() {
    private var lattice = dotStatusLattice(pattern, isSmall)
    private var startDiameters = FloatArray(lattice.step.size)
    private var startOpacities = FloatArray(lattice.step.size)
    private var age = Double.POSITIVE_INFINITY
    private var cell = 1.0

    override val capacity: Int get() = lattice.step.size

    fun show(nextStatus: LumenDotStatusState, nextPattern: LumenDotStatusPattern, small: Boolean) {
        val hasNewLattice = nextPattern != pattern || small != isSmall
        if (nextStatus == status && !hasNewLattice) return
        if (hasNewLattice) {
            pattern = nextPattern
            isSmall = small
            lattice = dotStatusLattice(nextPattern, small)
            startDiameters = FloatArray(lattice.step.size)
            startOpacities = FloatArray(lattice.step.size)
            age = Double.POSITIVE_INFINITY
        } else {
            // Each dot leaves from the size it has now, so a change never jumps.
            for (index in lattice.step.indices) {
                val diameter = diameter(index)
                val opacity = opacity(index)
                startDiameters[index] = diameter.toFloat()
                startOpacities[index] = opacity.toFloat()
            }
            age = 0.0
        }
        status = nextStatus
        refresh()
        wake()
    }

    override fun layout(width: Double, height: Double) {
        cell = min(width, height) / lattice.grid
    }

    override fun finish() {
        age = Double.POSITIVE_INFINITY
    }

    override fun advance(elapsed: Double): DotPace {
        age += elapsed
        return when {
            status == LumenDotStatusState.Pending -> DotPace.Loop
            age < DotStatusMotion.SettleSeconds + lattice.steps * DotStatusMotion.StepDelay -> DotPace.Move
            else -> DotPace.Rest
        }
    }

    override fun place(batch: DotBatch, colors: DotColors) {
        for (index in lattice.step.indices) {
            batch.add(
                colors.tone,
                opacity(index),
                (index % lattice.grid + 0.5) * cell,
                (index / lattice.grid + 0.5) * cell,
                diameter(index) * cell / 2
            )
        }
    }

    private fun isMark(index: Int): Boolean = when (status) {
        LumenDotStatusState.Pending -> false
        LumenDotStatusState.Success -> lattice.check[index]
        LumenDotStatusState.Error -> lattice.cross[index]
    }

    /** Progress of one dot since the last change; later steps follow a little behind. */
    private fun progress(index: Int, seconds: Double): Float =
        dotClamp((age - max(0, lattice.step[index]) * DotStatusMotion.StepDelay) / seconds).toFloat()

    private fun diameter(index: Int): Double {
        val step = lattice.step[index]
        val target = when {
            status != LumenDotStatusState.Pending ->
                if (isMark(index)) DotStatusMotion.MarkDiameter else DotStatusMotion.RestDiameter
            isStill -> dotStatusStill(step, lattice.steps)
            else -> dotStatusPulse(step, lattice.steps, time)
        }
        val progress = progress(index, DotStatusMotion.SettleSeconds)
        if (progress >= 1f) return target
        val start = startDiameters[index]
        return max(0.0, start + (target - start) * DotSettleEasing.transform(progress))
    }

    private fun opacity(index: Int): Double {
        val target = if (status == LumenDotStatusState.Pending || isMark(index)) 1.0 else DotStatusMotion.RestOpacity
        val progress = progress(index, DotStatusFadeSeconds)
        if (progress >= 1f) return target
        val start = startOpacities[index]
        return start + (target - start) * DotContentFadeEasing.transform(progress)
    }
}
