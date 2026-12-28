// cspell:words Animatable
// cspell:words Crear Remezclar Empieza estos ajustes
package com.santi020k.lumen.playground.compose

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.tween
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.unit.dp
import com.santi020k.lumen.LumenDotDensity
import com.santi020k.lumen.LumenDotTone
import com.santi020k.lumen.LumenIcons
import com.santi020k.lumen.LumenMotion
import kotlin.math.roundToInt

/** The effects a Create seed may name, in the order the creator documents them. */
internal val studioSeedEffects = listOf("particles", "liquid", "morph", "ripple", "spectrum", "parallax", "confetti")

/**
 * Builds a Create seed `effect|amount|tone`. Unknown effects are dropped, amount is clamped to
 * 0..100 and tone to 0..3. Trailing empty fields are omitted, so every field stays optional.
 */
internal fun studioSeed(effect: String? = null, amount: Int? = null, tone: Int? = null): String {
    val fields = listOf(
        effect?.trim()?.lowercase()?.takeIf { it in studioSeedEffects }.orEmpty(),
        amount?.coerceIn(0, 100)?.toString().orEmpty(),
        tone?.coerceIn(0, 3)?.toString().orEmpty()
    )
    return fields.joinToString("|").trimEnd('|')
}

/** Dots: particles, density as amount and the dot tone as tone. */
internal fun dotsStudioSeed(density: LumenDotDensity, tone: LumenDotTone): String = studioSeed(
    effect = "particles",
    amount = when (density) {
        LumenDotDensity.Low -> 30
        LumenDotDensity.High -> 90
        LumenDotDensity.Medium -> 60
    },
    tone = when (tone) {
        LumenDotTone.Brand -> 0
        LumenDotTone.Accent -> 1
        LumenDotTone.Neutral -> 2
    }
)

/** Motion: morph, the gauge target (0..100) as amount; reduced motion asks for the calmest tone. */
internal fun motionStudioSeed(target: Float, reduced: Boolean): String =
    studioSeed("morph", target.roundToInt(), if (reduced) 0 else 1)

/** Photos: liquid, saturation (0..2) as amount and warmth (-1..1) in four steps as tone. */
internal fun photosStudioSeed(saturation: Float, warmth: Float): String = studioSeed(
    effect = "liquid",
    amount = (saturation * 50f).roundToInt(),
    tone = when {
        warmth < -0.5f -> 0
        warmth < 0f -> 1
        warmth < 0.5f -> 2
        else -> 3
    }
)

/** Data: spectrum, the gauge value (0..100) as amount and its success, warning or danger band as tone. */
internal fun dataStudioSeed(value: Float): String = studioSeed(
    effect = "spectrum",
    amount = value.roundToInt(),
    tone = when {
        value >= 85f -> 2
        value >= 65f -> 1
        else -> 0
    }
)

/**
 * The Create destination. A cross-link passes its [seed]; a normal entry passes the latest
 * experiment. The creator fades in and slides into place, instant under reduced motion.
 */
@Composable
internal fun CreateScreen(seed: String) {
    val reduced = LocalPlaygroundReducedMotion.current
    val progress = remember { Animatable(if (reduced) 1f else 0f) }
    val lift = with(LocalDensity.current) { 12.dp.toPx() }
    LaunchedEffect(reduced) {
        if (reduced) progress.snapTo(1f) else progress.animateTo(1f, tween(LumenMotion.StandardDurationMillis))
    }
    Box(
        Modifier
            .fillMaxSize()
            .statusBarsPadding()
            .graphicsLayer {
                alpha = progress.value
                translationY = (1f - progress.value) * lift
            }
    ) {
        // Keep the starting point stable when saving edits updates the live Home preview.
        StudioCreator(rememberSaveable { seed })
    }
}

/** A studio row that opens Create with the studio's current settings, confirmed with a haptic tick. */
@Composable
internal fun StudioCreateLink(seed: String, onOpenCreate: (String) -> Unit) {
    val haptics = LocalHapticFeedback.current
    PlaygroundGroup {
        PlaygroundLinkRow(
            title = tr("Remix in Create", "Remezclar en Crear"),
            description = tr("Starts from these settings", "Empieza con estos ajustes"),
            icon = LumenIcons.Sparkles,
            onClick = {
                haptics.performHapticFeedback(HapticFeedbackType.Confirm)
                onOpenCreate(seed)
            }
        )
    }
}
