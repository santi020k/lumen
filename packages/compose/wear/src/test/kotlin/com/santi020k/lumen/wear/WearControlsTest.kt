package com.santi020k.lumen

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class WearControlsTest {
    @Test
    fun stepperClampsValuesNormalizesBoundsAndUsesPositiveSteps() {
        assertEquals(
            LumenWearValueStepperState(2, 8, 8, 1),
            LumenWearValueStepperState.resolve(20, 8..2, 0)
        )
        assertEquals(2, LumenWearValueStepperState.resolve(-1, 2..8, -3).value)
        assertEquals(1, LumenWearValueStepperState.resolve(0, 0..10, Int.MIN_VALUE).step)
    }

    @Test
    fun stepperReachesNonDivisibleBoundsWithoutCrossingThem() {
        val nearMinimum = LumenWearValueStepperState.resolve(2, 0..10, 3)
        val nearMaximum = LumenWearValueStepperState.resolve(9, 0..10, 3)
        assertEquals(0, nearMinimum.previousValue)
        assertEquals(5, nearMinimum.nextValue)
        assertEquals(6, nearMaximum.previousValue)
        assertEquals(10, nearMaximum.nextValue)
    }

    @Test
    fun stepperHandlesExtremeIntegersWithoutOverflow() {
        val maximum = LumenWearValueStepperState.resolve(Int.MAX_VALUE, Int.MIN_VALUE..Int.MAX_VALUE, Int.MAX_VALUE)
        val minimum = LumenWearValueStepperState.resolve(Int.MIN_VALUE, Int.MIN_VALUE..Int.MAX_VALUE, Int.MAX_VALUE)
        assertEquals(Int.MAX_VALUE, maximum.nextValue)
        assertEquals(0, maximum.previousValue)
        assertEquals(Int.MIN_VALUE, minimum.previousValue)
        assertEquals(-1, minimum.nextValue)
        assertEquals(Int.MAX_VALUE, maximum.progressValue(Float.MAX_VALUE))
        assertEquals(0, maximum.progressValue(-Float.MAX_VALUE))
    }

    @Test
    fun singleValueRangeHasNoAvailableAdjustments() {
        val state = LumenWearValueStepperState.resolve(50, 7..7, 2)
        assertEquals(7, state.value)
        assertEquals(7, state.previousValue)
        assertEquals(7, state.nextValue)
        assertEquals(7, state.progressValue(20f))
    }

    @Test
    fun accessibilityProgressHonorsStepsAndRejectsNonFiniteValues() {
        val state = LumenWearValueStepperState.resolve(5, 0..10, 2)
        assertEquals(7, state.progressValue(0.7f))
        assertEquals(3, state.progressValue(-100f))
        assertEquals(7, state.progressValue(100f))
        assertEquals(5, state.progressValue(state.progress))
        assertEquals(5, state.progressValue(Float.NaN))
        assertEquals(5, state.progressValue(Float.POSITIVE_INFINITY))
        assertEquals(5, state.progressValue(Float.NEGATIVE_INFINITY))
    }

    @Test
    fun talkBackRangeBasedRequestsAlwaysAdjustByOneConfiguredStep() {
        // Android's continuous-range forward/back actions request one twentieth of the range.
        for (state in listOf(
            LumenWearValueStepperState.resolve(5, 0..10, 2),
            LumenWearValueStepperState.resolve(50, 0..100, 1),
            LumenWearValueStepperState.resolve(9, 0..10, 3),
            LumenWearValueStepperState.resolve(1, 0..2, 10),
            LumenWearValueStepperState.resolve(Int.MAX_VALUE - 1, Int.MIN_VALUE..Int.MAX_VALUE, 1),
            LumenWearValueStepperState.resolve(Int.MAX_VALUE - 1, (Int.MAX_VALUE - 2)..Int.MAX_VALUE, 1)
        )) {
            assertTrue(state.progress > 0f && state.progress < 1f)
            assertEquals(state.nextValue, state.progressValue(state.progress + 0.05f))
            assertEquals(state.previousValue, state.progressValue(state.progress - 0.05f))
        }
    }
}
