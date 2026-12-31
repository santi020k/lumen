// cspell:words Amortiguación Ampliar Arrastra Centrar Confeti Copiado Copiar Curva Efectos Espectro Formas Intensidad
// cspell:words Líquido Menta Ondas Partículas Pausar Profundidad Quitar Repetir Reproducir Requiere Resorte Seguir
// cspell:words Tiempo Velocidad centro curva inclinación
package com.santi020k.lumen.playground.compose

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import androidx.compose.foundation.border
import androidx.compose.foundation.horizontalScroll
import androidx.compose.ui.semantics.selected
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.gestures.drag
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.santi020k.lumen.LocalLumenTheme
import com.santi020k.lumen.LumenButton
import com.santi020k.lumen.LumenButtonIntent
import com.santi020k.lumen.LumenCard
import com.santi020k.lumen.LumenSegmentedControl
import com.santi020k.lumen.LumenSelectionOption
import com.santi020k.lumen.LumenSlider
import com.santi020k.lumen.LumenSpacing
import com.santi020k.lumen.LumenSurfacePadding
import com.santi020k.lumen.LumenText
import com.santi020k.lumen.LumenTextVariant
import com.santi020k.lumen.LumenToggle
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.exp
import kotlin.math.pow
import kotlin.math.roundToInt
import kotlin.math.sin
import kotlin.math.sqrt

@Composable
internal fun effectName(effect: String) = when (effect) {
    "liquid" -> tr("Liquid", "Líquido")
    "morph" -> tr("Morph", "Formas")
    "ripple" -> tr("Ripple", "Ondas")
    "spectrum" -> tr("Spectrum", "Espectro")
    "parallax" -> tr("Parallax", "Profundidad")
    "confetti" -> tr("Confetti", "Confeti")
    else -> tr("Particles", "Partículas")
}

internal data class StudioRecipe(
    val effect: String,
    val amount: Int,
    val tone: Int,
    val speed: Int,
    val curve: Int,
    val tension: Int,
    val damping: Int
) {
    val seed get() = listOf(effect, amount, tone, speed, curve, tension, damping).joinToString("|")

    fun progress(t: Float): Float = when (curve) {
        1 -> {
            val power = 1f + tension / 20f
            if (t <= 0.5f) (2 * t).pow(power) / 2 else 1 - (2 - 2 * t).pow(power) / 2
        }
        2 -> 1 - (1 - t) * exp(-(2 + damping / 12f) * t) * cos((6 + tension * 0.21f) * t)
        else -> t
    }

    companion object {
        fun parse(seed: String): StudioRecipe {
            val fields = seed.split('|', limit = 8)
            fun field(i: Int, fallback: Int, max: Int = 100) =
                fields.getOrNull(i)?.toIntOrNull()?.coerceIn(0, max) ?: fallback
            return StudioRecipe(
                fields.first().takeIf { it in studioSeedEffects } ?: "particles",
                field(1, 65), field(2, 0, 3), field(3, 50), field(4, 0, 2), field(5, 45), field(6, 35)
            )
        }
    }
}

private fun DrawScope.renderEffect(recipe: StudioRecipe, phase: Float, focus: Offset, colors: List<Color>) {
    val w = size.width
    val h = size.height
    val unit = size.minDimension
    if (unit <= 0f) return
    val angle = phase * 2 * PI.toFloat()
    val strength = recipe.amount / 100f
    val origin = Offset(focus.x * w, focus.y * h)
    fun glow(at: Offset, color: Color, radius: Float) {
        drawRect(Brush.radialGradient(listOf(color, color.copy(alpha = 0f)), at, radius))
    }
    drawRect(Color(0xFF0C0A1B))
    glow(origin, colors[0].copy(alpha = 0.35f), unit * 0.85f)
    when (recipe.effect) {
        "liquid" -> repeat(7) { i ->
            val a = angle + i * 2.4f
            val point = origin + Offset(cos(a) * w * 0.36f, sin(2 * a) * h * 0.32f)
            glow(point, colors[i % 3].copy(alpha = 0.86f), unit * (0.34f + strength * 0.53f))
        }
        "ripple" -> repeat(12) { i ->
            val t = (phase + i / 12f) % 1
            drawCircle(
                colors[i % 3].copy(alpha = 1 - t), t * size.maxDimension, origin,
                style = androidx.compose.ui.graphics.drawscope.Stroke((1 + strength * 5 * (1 - t)) * density)
            )
        }
        "spectrum" -> repeat(45) { i ->
            val x = (i + 0.5f) / 45
            val wave = sin(x * 19 + angle) * cos(x * 7 - angle)
            val length = h * (0.04f + abs(wave) * 0.43f * strength) / (1 + abs(x - focus.x) * 2)
            drawRoundRect(colors[i / 15], Offset(x * w - w / 140, origin.y - length),
                Size(w / 70, length * 2), CornerRadius(8.dp.toPx()))
        }
        else -> {
            val count = 120 + (strength * 480).toInt()
            repeat(count) { i ->
                val f = i.toFloat()
                val t = f / count
                val a = f * 2.39996f
                val color = colors[i % 3].copy(alpha = 0.55f + 0.45f * sin(f * 37))
                val r = unit * (0.002f + 0.005f * (1 + sin(f * 17)) / 2)
                when (recipe.effect) {
                    "particles" -> {
                        val turn = a + angle + sin(angle + 6 * t) * strength
                        val radius = sqrt(t) * unit * (0.38f + 0.09f * cos(5 * turn + angle))
                        val pull = (if (strength < 0.5f) -1f else 1f) * (0.6f + abs(strength - 0.5f)) * (1 - t)
                        drawCircle(color, r, center + Offset(cos(turn), sin(turn)) * radius + (origin - center) * pull)
                    }
                    "morph" -> {
                        val v = t * 2 * PI.toFloat()
                        val mix = (1 - cos(angle)) / 2
                        val star = 0.33f + 0.12f * cos(5 * v)
                        val x = star * sin(v) * (1 - mix) + mix * 0.42f * sin(v).pow(3)
                        val heart = 13 * cos(v) - 5 * cos(2 * v) - 2 * cos(3 * v) - cos(4 * v)
                        val y = -star * cos(v) * (1 - mix) - mix * heart / 42
                        drawCircle(color, r, origin + Offset(x, y) * unit)
                    }
                    "parallax" -> {
                        val depth = (1 + i % 4) / 4f
                        val base = Offset(f * 0.618f % 1 * w, f * 0.453f % 1 * h)
                        val drift = Offset(sin(angle), cos(angle)) * 24.dp.toPx()
                        drawCircle(color, r * depth * 2, base + (origin - center + drift) * depth)
                    }
                    "confetti" -> {
                        val time = (phase + t * 0.22f) % 1
                        val x = origin.x + w * time * cos(a) * 0.95f
                        val y = origin.y + h * time * (1.9f * time - 1.4f + sin(a) * 0.65f)
                        drawRect(color, Offset(x, y), Size((2 + 5 * abs(sin(angle + f))) * density, 9.dp.toPx()))
                    }
                }
            }
        }
    }
}

@Composable
private fun EffectCanvas(recipe: StudioRecipe, phase: () -> Float, focus: Offset, modifier: Modifier) {
    val brand = LocalLumenTheme.current.colors.brandSolid
    val colors = remember(brand, recipe.tone) {
        when (recipe.tone) {
            1 -> listOf(Color(0xFFFF4079), Color(0xFFFF9635), Color.Yellow)
            2 -> listOf(Color(0xFF00AAAD), Color(0xFF67FFD0), Color.Cyan)
            3 -> listOf(Color(0xFF8573FF), Color(0xFFCF58FF), Color(0xFFFF5898))
            else -> listOf(brand, Color.Cyan, Color(0xFFB488FF))
        }
    }
    Canvas(modifier.clipToBounds()) { renderEffect(recipe, phase(), focus, colors) }
}

@Composable
internal fun StudioPreview(seed: String, modifier: Modifier) {
    val recipe = remember(seed) { StudioRecipe.parse(seed) }
    val reduced = LocalPlaygroundReducedMotion.current
    var t by remember { mutableFloatStateOf(0.35f) }
    LaunchedEffect(reduced) {
        if (!reduced) {
            while (true) {
                withFrameNanos { t = (it % 6_000_000_000L) / 6_000_000_000f }
                kotlinx.coroutines.delay(32)
            }
        }
    }
    EffectCanvas(recipe, { recipe.progress(t) }, Offset(0.5f, 0.5f), modifier)
}

@Composable
private fun studioPrefs() = LocalContext.current.getSharedPreferences("studio.creator", Context.MODE_PRIVATE)

@Composable
internal fun latestStudioSeed(): String {
    val prefs = studioPrefs()
    fun latest() = prefs.getString("last", null) ?: "particles"
    var seed by remember { mutableStateOf(latest()) }
    DisposableEffect(prefs) {
        val listener = android.content.SharedPreferences.OnSharedPreferenceChangeListener { _, key ->
            if (key == "last") seed = latest()
        }
        prefs.registerOnSharedPreferenceChangeListener(listener)
        onDispose { prefs.unregisterOnSharedPreferenceChangeListener(listener) }
    }
    return seed
}
@Composable
private fun CreatorAction(title: String, active: Boolean = false, action: () -> Unit) {
    LumenButton(onClick = action, intent = if (active) LumenButtonIntent.Primary else LumenButtonIntent.Secondary) {
        Text(title)
    }
}

@Composable
private fun CreatorSlider(title: String, value: Int, onChange: (Int) -> Unit) {
    LumenSlider(
        label = title, value = value.toFloat(), onValueChange = { onChange(it.roundToInt()) },
        valueRange = 0f..100f, valueLabel = "$value%"
    )
}

@Composable
internal fun StudioCreator(seed: String) {
    val context = LocalContext.current
    val prefs = studioPrefs()
    val reduced = LocalPlaygroundReducedMotion.current
    val haptics = LocalHapticFeedback.current
    var encoded by rememberSaveable(seed) { mutableStateOf(seed) }
    val recipe = remember(encoded) { StudioRecipe.parse(encoded) }
    var shelf by remember { mutableStateOf(prefs.getString("saved", null).orEmpty().split(';').filter { it.isNotEmpty() }) }
    var playing by rememberSaveable { mutableStateOf(true) }
    var loop by rememberSaveable { mutableStateOf(true) }
    var compare by rememberSaveable { mutableStateOf(false) }
    var expanded by rememberSaveable { mutableStateOf(false) }
    var inspect by rememberSaveable { mutableStateOf(false) }
    var copied by remember(encoded) { mutableStateOf(false) }
    var focus by remember { mutableStateOf(Offset(0.5f, 0.5f)) }
    var tilt by remember { mutableStateOf(false) }
    val sensors = remember(context) { context.getSystemService(SensorManager::class.java) }
    val gravity = remember(sensors) { sensors?.getDefaultSensor(Sensor.TYPE_GRAVITY) }
    if (tilt && !reduced && recipe.effect == "parallax" && sensors != null && gravity != null) {
        val lifecycle = LocalLifecycleOwner.current.lifecycle
        DisposableEffect(lifecycle, sensors, gravity) {
            var baseline: Offset? = null
            val listener = object : SensorEventListener {
                override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) = Unit

                override fun onSensorChanged(event: SensorEvent) {
                    val point = Offset(-event.values[0], event.values[1]) / SensorManager.GRAVITY_EARTH
                    val start = baseline ?: point.also { baseline = it }
                    focus = Offset((0.5f + point.x - start.x).coerceIn(0f, 1f), (0.5f + point.y - start.y).coerceIn(0f, 1f))
                }
            }
            val observer = LifecycleEventObserver { _, event ->
                if (event == Lifecycle.Event.ON_RESUME) {
                    baseline = null
                    sensors.registerListener(listener, gravity, SensorManager.SENSOR_DELAY_GAME)
                } else if (event == Lifecycle.Event.ON_PAUSE) {
                    sensors.unregisterListener(listener)
                }
            }
            lifecycle.addObserver(observer)
            onDispose {
                lifecycle.removeObserver(observer)
                sensors.unregisterListener(listener)
            }
        }
    }
    var position by rememberSaveable { mutableFloatStateOf(0.25f) }
    val code = "StudioCreator(seed = \"${recipe.seed}\")"
    LaunchedEffect(recipe) {
        prefs.edit().putString("last", recipe.seed).apply()
    }
    LaunchedEffect(playing, reduced, recipe.speed, loop) {
        if (!playing || reduced) return@LaunchedEffect
        var last = withFrameNanos { it }
        while (playing) {
            withFrameNanos { now ->
                position += ((now - last) / 1_000_000_000f).coerceAtMost(0.1f) * (0.05f + recipe.speed * 0.0045f)
                last = now
                if (position >= 1f) {
                    position = if (loop) 0f else 1f
                    if (!loop) playing = false
                }
            }
        }
    }
    val title = effectName(recipe.effect)
    val canvas: @Composable (Modifier) -> Unit = { modifier ->
        Row(
            modifier.semantics { contentDescription = title }.pointerInput(compare) {
                fun move(point: Offset) {
                    var x = (point.x / size.width).coerceIn(0f, 1f)
                    if (compare) x = if (x < 0.5f) x * 2 else (x - 0.5f) * 2
                    focus = Offset(x, (point.y / size.height).coerceIn(0f, 1f))
                }
                awaitEachGesture {
                    val down = awaitFirstDown()
                    move(down.position)
                    drag(down.id) { move(it.position); it.consume() }
                }
            },
            horizontalArrangement = Arrangement.spacedBy(2.dp)
        ) {
            val panel = Modifier.weight(1f).fillMaxSize()
            if (compare) EffectCanvas(recipe, { position }, focus, panel)
            EffectCanvas(recipe, { recipe.progress(position) }, focus, panel)
        }
    }
    if (expanded) {
        Dialog(onDismissRequest = { expanded = false }, properties = DialogProperties(usePlatformDefaultWidth = false)) {
            androidx.compose.foundation.layout.Box(Modifier.fillMaxSize()) {
                canvas(Modifier.fillMaxSize())
                CreatorAction(tr("Close", "Cerrar")) { expanded = false }
            }
        }
    }

    val stage: @Composable (Modifier) -> Unit = { modifier ->
        Column(modifier, verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
            LumenText(title, variant = LumenTextVariant.Title)
            canvas(Modifier.fillMaxWidth().height(300.dp).clip(RoundedCornerShape(20.dp)))
            LumenText(
                if (compare) tr("Linear · Your curve", "Lineal · Tu curva")
                else tr("Drag to move the center.", "Arrastra para mover el centro."),
                variant = LumenTextVariant.Caption
            )
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                if (!reduced) {
                    CreatorAction(if (playing) tr("Pause", "Pausar") else tr("Play", "Reproducir"), true) {
                        if (position >= 1) position = 0f
                        playing = !playing
                    }
                }
                CreatorAction(tr("Expand", "Ampliar")) { expanded = true }
                CreatorAction(tr("Center", "Centrar")) { focus = Offset(0.5f, 0.5f) }
                CreatorAction(tr("Compare", "Comparar"), compare) {
                    if (!compare && recipe.curve == 0) encoded = recipe.copy(curve = 1).seed
                    compare = !compare
                }
            }
            Timeline({ position }) { playing = false; position = it }
            LumenText(tr("Effects", "Efectos"), variant = LumenTextVariant.Title)
            val today = remember { (System.currentTimeMillis() / 86_400_000L % studioSeedEffects.size).toInt() }
            val brand = LocalLumenTheme.current.colors.brandSolid
            Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                repeat(studioSeedEffects.size) { index ->
                    val effect = studioSeedEffects[(today + index) % studioSeedEffects.size]
                    val active = effect == recipe.effect
                    LumenCard(
                        modifier = Modifier.width(104.dp).semantics { selected = active }
                            .then(if (active) Modifier.border(2.dp, brand, RoundedCornerShape(16.dp)) else Modifier),
                        padding = LumenSurfacePadding.None,
                        onClick = {
                            encoded = recipe.copy(effect = effect).seed
                            position = if (reduced) 0.35f else 0f
                            playing = true
                            tilt = false
                            haptics.performHapticFeedback(HapticFeedbackType.Confirm)
                        }
                    ) {
                        Column {
                            EffectCanvas(remember(effect) { StudioRecipe.parse(effect) }, { 0.36f }, Offset(0.5f, 0.5f),
                                Modifier.fillMaxWidth().height(64.dp))
                            LumenText(effectName(effect), modifier = Modifier.padding(8.dp), variant = LumenTextVariant.Caption)
                        }
                    }
                }
            }
            if (recipe.effect == "parallax" && gravity != null && !reduced) {
                LumenToggle(tr("Follow device tilt", "Seguir inclinación"), tilt, { tilt = it })
            }
        }
    }

    val inspector: @Composable (Modifier) -> Unit = { modifier ->
        Column(modifier, verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
            LumenCard(modifier = Modifier.fillMaxWidth(), padding = LumenSurfacePadding.Lg) {
                Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
                    LumenText("Inspector", variant = LumenTextVariant.Title)
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        listOf("Lumen", "Solar", tr("Mint", "Menta"), "Iris").forEachIndexed { i, name ->
                            CreatorAction(name, i == recipe.tone) { encoded = recipe.copy(tone = i).seed }
                        }
                    }
                    CreatorSlider(tr("Intensity", "Intensidad"), recipe.amount) { encoded = recipe.copy(amount = it).seed }
                    CreatorSlider(tr("Speed", "Velocidad"), recipe.speed) { encoded = recipe.copy(speed = it).seed }
                    LumenToggle(tr("Loop", "Repetir"), loop, { loop = it })
                    LumenSegmentedControl(
                        label = tr("Curve", "Curva"),
                        options = listOf(
                            LumenSelectionOption("0", tr("Linear", "Lineal")),
                            LumenSelectionOption("1", tr("Ease", "Suave")),
                            LumenSelectionOption("2", tr("Spring", "Resorte"))
                        ),
                        value = recipe.curve.toString(),
                        onValueChange = { encoded = recipe.copy(curve = it.toInt()).seed }
                    )
                    val brand = LocalLumenTheme.current.colors.brandSolid
                    Canvas(Modifier.fillMaxWidth().height(72.dp)) {
                        val path = Path()
                        for (i in 0..100) {
                            val t = i / 100f
                            val y = size.height * (0.95f - recipe.progress(t) * 0.65f)
                            if (i == 0) path.moveTo(0f, y) else path.lineTo(t * size.width, y)
                        }
                        drawPath(path, brand, style = androidx.compose.ui.graphics.drawscope.Stroke(2.dp.toPx()))
                    }
                    if (recipe.curve > 0) {
                        CreatorSlider(tr("Tension", "Tensión"), recipe.tension) { encoded = recipe.copy(tension = it).seed }
                    }
                    if (recipe.curve == 2) {
                        CreatorSlider(tr("Damping", "Amortiguación"), recipe.damping) { encoded = recipe.copy(damping = it).seed }
                    }
                }
            }
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                val exists = recipe.seed in shelf
                CreatorAction(if (exists) tr("Remove saved", "Quitar de guardados") else tr("Save", "Guardar"), !exists) {
                    shelf = if (exists) shelf - recipe.seed else listOf(recipe.seed) + shelf
                    prefs.edit().putString("saved", shelf.joinToString(";")).apply()
                }
                CreatorAction(tr("Compose code", "Código Compose"), inspect) { inspect = !inspect }
            }
            if (inspect) {
                LumenText(tr("Requires StudioCreator from the playground.", "Requiere StudioCreator del playground."))
                LumenText(code)
                CreatorAction(if (copied) tr("Copied", "Copiado") else tr("Copy", "Copiar")) {
                    context.getSystemService(ClipboardManager::class.java)?.setPrimaryClip(ClipData.newPlainText("Compose", code))
                    copied = true
                }
            }
            if (shelf.isNotEmpty()) {
                LumenText(tr("Saved", "Guardados"), variant = LumenTextVariant.Title)
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    shelf.forEach { item ->
                        val stored = StudioRecipe.parse(item)
                        CreatorAction(effectName(stored.effect) + " · " + stored.amount, item == recipe.seed) { encoded = item }
                    }
                }
            }
        }
    }
    BoxWithConstraints(Modifier.fillMaxSize().padding(horizontal = LumenSpacing.Lg)) {
        val scroll = Modifier.verticalScroll(rememberScrollState()).padding(vertical = LumenSpacing.Lg)
        if (maxWidth >= 800.dp) {
            Row(horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Lg)) {
                stage(Modifier.weight(1f).then(scroll))
                inspector(Modifier.width(320.dp).verticalScroll(rememberScrollState()).padding(vertical = LumenSpacing.Lg))
            }
        } else {
            Column(scroll, verticalArrangement = Arrangement.spacedBy(LumenSpacing.Lg)) {
                stage(Modifier.fillMaxWidth())
                inspector(Modifier.fillMaxWidth())
            }
        }
    }
}

@Composable
private fun Timeline(position: () -> Float, seek: (Float) -> Unit) {
    CreatorSlider(tr("Timeline", "Tiempo"), (position() * 100).roundToInt()) { seek(it / 100f) }
}
