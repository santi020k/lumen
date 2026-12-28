package com.santi020k.lumen

import android.content.ContentResolver
import android.provider.Settings
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.EnterExitState
import androidx.compose.animation.EnterTransition
import androidx.compose.animation.ExitTransition
import androidx.compose.animation.core.AnimationSpec
import androidx.compose.animation.core.snap
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.foundation.layout.Box
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.MotionDurationScale
import androidx.compose.ui.focus.focusProperties
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.unit.IntSize

/**
 * A chevron or marker turn at a motion token duration on the standard easing, or a snap when the
 * user removed animations.
 */
internal fun lumenChevronSpec(
    reducedMotion: Boolean,
    durationMillis: Int = LumenMotion.FastDurationMillis
): AnimationSpec<Float> = if (reducedMotion) snap() else lumenTween(durationMillis)

/** An inline body grows down from its header and fades in, or appears at once with reduced motion. */
internal fun lumenExpandEnter(reducedMotion: Boolean, durationMillis: Int): EnterTransition =
    if (reducedMotion) {
        EnterTransition.None
    } else {
        expandVertically(lumenTween<IntSize>(durationMillis), expandFrom = Alignment.Top) +
            fadeIn(lumenTween(durationMillis))
    }

/** An inline body shrinks up into its header and fades out, or leaves at once with reduced motion. */
internal fun lumenExpandExit(reducedMotion: Boolean, durationMillis: Int): ExitTransition =
    if (reducedMotion) {
        ExitTransition.None
    } else {
        shrinkVertically(lumenTween<IntSize>(durationMillis), shrinkTowards = Alignment.Top) +
            fadeOut(lumenTween(durationMillis))
    }

/**
 * The body of an inline disclosure. It follows [expanded] without owning any state, so controlled
 * callers keep the only source of truth. Collapsed, it takes no space and leaves the composition;
 * while it shrinks away it ignores touches and drops out of the accessibility tree. Put the body's
 * own padding inside [content] so a collapsed body leaves no gap. [durationMillis] should match
 * the header's chevron turn.
 */
@Composable
internal fun LumenExpandableBody(
    expanded: Boolean,
    modifier: Modifier = Modifier,
    durationMillis: Int = LumenMotion.FastDurationMillis,
    label: String = "Lumen expandable body",
    content: @Composable () -> Unit
) {
    val reducedMotion = lumenReducedMotion()
    AnimatedVisibility(
        visible = expanded,
        modifier = modifier,
        enter = lumenExpandEnter(reducedMotion, durationMillis),
        exit = lumenExpandExit(reducedMotion, durationMillis),
        label = label
    ) {
        val exiting = transition.targetState != EnterExitState.Visible
        val blocking by rememberUpdatedState(exiting)
        Box(
            Modifier
                .pointerInput(Unit) {
                    awaitPointerEventScope {
                        while (true) {
                            val event = awaitPointerEvent(PointerEventPass.Initial)
                            if (blocking) event.changes.forEach { it.consume() }
                        }
                    }
                }
                .then(if (exiting) Modifier.focusProperties { canFocus = false }.clearAndSetSemantics {} else Modifier)
        ) {
            content()
        }
    }
}

/**
 * True when the user turned animations off. Android's Remove animations setting sets the animator
 * duration scale to zero; any other scale keeps motion.
 */
internal fun lumenReducedMotion(animatorDurationScale: Float): Boolean = animatorDurationScale == 0f

internal fun lumenReadReducedMotion(resolver: ContentResolver): Boolean =
    lumenReducedMotion(Settings.Global.getFloat(resolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f))

/** Compose observes changes to the window's animation scale. Fall back for hosts without a scale. */
@Composable
internal fun lumenReducedMotion(): Boolean {
    val scale = rememberCoroutineScope().coroutineContext[MotionDurationScale]?.scaleFactor
    if (scale != null) return lumenReducedMotion(scale)
    val resolver = LocalContext.current.contentResolver
    return remember(resolver) { lumenReadReducedMotion(resolver) }
}
