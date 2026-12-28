package com.santi020k.lumen

import androidx.compose.animation.EnterTransition
import androidx.compose.animation.ExitTransition
import androidx.compose.animation.core.SnapSpec
import androidx.compose.animation.core.TweenSpec
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class ExpandableMotionTest {
    @Test
    fun chevronsTurnOnTheStandardEasingAndSnapWhenMotionIsReduced() {
        val fast = lumenChevronSpec(reducedMotion = false) as TweenSpec<Float>
        assertEquals(LumenMotion.FastDurationMillis, fast.durationMillis)
        assertEquals(LumenMotion.StandardEasing.toEasing().transform(0.5f), fast.easing.transform(0.5f), 0f)
        val standard = lumenChevronSpec(reducedMotion = false, LumenMotion.StandardDurationMillis) as TweenSpec<Float>
        assertEquals(LumenMotion.StandardDurationMillis, standard.durationMillis)
        assertTrue(lumenChevronSpec(reducedMotion = true) is SnapSpec<Float>)
        assertTrue(lumenChevronSpec(reducedMotion = true, LumenMotion.StandardDurationMillis) is SnapSpec<Float>)
    }

    @Test
    fun bodiesExpandAndFadeUnlessMotionIsReduced() {
        assertEquals(EnterTransition.None, lumenExpandEnter(reducedMotion = true, LumenMotion.FastDurationMillis))
        assertEquals(ExitTransition.None, lumenExpandExit(reducedMotion = true, LumenMotion.FastDurationMillis))
        assertNotEquals(EnterTransition.None, lumenExpandEnter(reducedMotion = false, LumenMotion.FastDurationMillis))
        assertNotEquals(ExitTransition.None, lumenExpandExit(reducedMotion = false, LumenMotion.FastDurationMillis))
    }

    @Test
    fun accordionIndicatorMorphsWithTheOpenProgress() {
        val closed = lumenAccordionIndicatorLook(0f)
        assertEquals(0f, closed.chevronRotation, 0f)
        assertEquals(90f, closed.plusRotation, 0f)
        assertEquals(1f, closed.plusAlpha, 0f)
        assertEquals(0f, closed.markerAlpha, 0f)

        val open = lumenAccordionIndicatorLook(1f)
        assertEquals(180f, open.chevronRotation, 0f)
        // The plus's vertical bar lies flat over the minus as it fades out.
        assertEquals(0f, open.plusRotation, 0f)
        assertEquals(0f, open.plusAlpha, 0f)
        assertEquals(1f, open.markerAlpha, 0f)

        val half = lumenAccordionIndicatorLook(0.5f)
        assertEquals(90f, half.chevronRotation, 0f)
        assertEquals(0.5f, half.plusAlpha, 0f)

        // Spring or easing overshoot never pushes the indicator past its end states.
        assertEquals(open, lumenAccordionIndicatorLook(1.2f))
        assertEquals(closed, lumenAccordionIndicatorLook(-0.2f))
    }

    @Test
    fun flushMarkerKeepsTheWebSize() {
        assertEquals(3f, LumenAccordionMarkerWidth.value, 0f)
        assertEquals(20f, LumenAccordionMarkerHeight.value, 0f)
    }
}
