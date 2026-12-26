package com.santi020k.lumen

import kotlin.math.hypot
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

/** Runs the scenes without a display: what they show, when they rest and what reduced motion skips. */
class DotSceneTest {
    /** Moves a scene at 60 frames a second and returns the seconds until it needs no full-rate frame. */
    private fun DotScene.runToEnd(limit: Double = 10.0): Double {
        var seconds = 0.0
        while (seconds < limit) {
            val pace = advance(1 / 60.0)
            seconds += 1 / 60.0
            if (pace != DotPace.Move) return seconds
        }
        return seconds
    }

    private fun surface(status: LumenDotSurfaceStatus, reduced: Boolean = false) = DotSurfaceScene(status).apply {
        reduceMotion(reduced)
        changeVisibility(true)
        arrange(16.0)
        layout(340.0, 200.0)
    }

    private fun DotSurfaceScene.showNow(status: LumenDotSurfaceStatus) = runBlocking { show(status, null) }

    @Test fun pendingContentIsNeitherShownNorPlaced() {
        val scene = surface(LumenDotSurfaceStatus.Pending)
        assertFalse(scene.isRevealed)
        assertFalse(scene.placesContent)
        assertEquals(DotPace.Drift, scene.advance(0.016))
        assertTrue(surface(LumenDotSurfaceStatus.Ready).isRevealed)
    }

    @Test fun readyContentShowsWhileTheLastDotsSettle() {
        val scene = surface(LumenDotSurfaceStatus.Pending)
        scene.showNow(LumenDotSurfaceStatus.Ready)
        assertFalse(scene.isRevealed)
        var seconds = 0.0
        while (!scene.isRevealed && seconds < 5) {
            assertEquals(DotPace.Move, scene.advance(1 / 60.0))
            seconds += 1 / 60.0
        }
        // The scatter falls below 0.2 after ln(5) / 2.2 seconds.
        assertEquals(0.73, seconds, 0.03)
        assertTrue(scene.placesContent)
        assertTrue(scene.runToEnd() < 4)
        assertEquals(DotPace.Rest, scene.advance(1 / 60.0))
    }

    @Test fun leavingReadyHidesTheContentAtOnce() {
        val scene = surface(LumenDotSurfaceStatus.Ready)
        scene.showNow(LumenDotSurfaceStatus.Pending)
        assertFalse(scene.isRevealed)
        assertFalse(scene.placesContent)
        scene.runToEnd()
        assertEquals(DotPace.Drift, scene.advance(1 / 60.0))
    }

    @Test fun anErrorRestsWithoutItsContent() {
        val scene = surface(LumenDotSurfaceStatus.Pending)
        scene.showNow(LumenDotSurfaceStatus.Error)
        assertTrue(scene.runToEnd() < 5)
        assertEquals(DotPace.Rest, scene.advance(1 / 60.0))
        assertFalse(scene.isRevealed)
    }

    @Test fun reducedMotionAndHiddenSurfacesSkipTheSettling() {
        val still = surface(LumenDotSurfaceStatus.Pending, reduced = true)
        still.showNow(LumenDotSurfaceStatus.Ready)
        assertTrue(still.isRevealed)

        val hidden = surface(LumenDotSurfaceStatus.Pending)
        hidden.changeVisibility(false)
        hidden.showNow(LumenDotSurfaceStatus.Ready)
        assertTrue(hidden.isRevealed)
    }

    @Test fun aRippleRunsAtTheFullRateAndThenTheFieldDrifts() {
        val scene = DotFieldScene()
        scene.changeVisibility(true)
        scene.layout(390.0, 320.0)
        assertEquals(DotPace.Drift, scene.advance(1 / 60.0))
        scene.press(100.0, 100.0)
        assertEquals(DotFieldMotion.RippleSeconds, scene.runToEnd(), 0.05)
        scene.pointTo(100.0, 100.0)
        assertEquals(DotPace.Move, scene.advance(1 / 60.0))
        // A pointer that stays where it is needs no full rate once the dots made room.
        assertTrue(scene.runToEnd() < 1.5)
    }

    private val disc = DotMask { x, y -> hypot(x - 100, y - 50) <= 40 }

    private fun DotShapeScene.gatherDisc(key: String = "disc") = gather(DotDrawing(key, 64.0) {}, disc, 200.0, 100.0)

    /** The longest way a dot still has to its place in the shape. */
    private fun DotShapeScene.farthest(): Double = (0 until dots.count).maxOf {
        hypot((dots.x[it] - dots.homeX[it]).toDouble(), (dots.y[it] - dots.homeY[it]).toDouble())
    }

    /** Runs frames and places the dots after each one, as drawing does. */
    private fun DotShapeScene.play(frames: Int) = repeat(frames) {
        advance(1 / 60.0)
        moveDots()
    }

    @Test fun aRepeatedLayoutBeforeTheFirstFrameKeepsTheFlight() {
        val scene = DotShapeScene()
        scene.gatherDisc()
        val starts = scene.dots.x.toList()
        assertTrue(scene.farthest() > 40)

        scene.gatherDisc()
        assertEquals(starts, scene.dots.x.toList())
        assertTrue(scene.farthest() > 40)
        assertEquals(DotPace.Move, scene.advance(1 / 60.0))
        assertEquals(1.75, scene.runToEnd(), 0.1)
    }

    @Test fun aRepeatedLayoutInFlightContinuesFromWhereTheDotsAre() {
        val scene = DotShapeScene()
        scene.gatherDisc()
        scene.play(54)
        val places = scene.dots.x.toList()
        scene.gatherDisc()
        assertEquals(places, scene.dots.x.toList())
        assertTrue(scene.farthest() > 1)
        assertEquals(DotPace.Move, scene.advance(1 / 60.0))
    }

    @Test fun aLayoutAfterLandingPlacesTheDotsAtOnceUnlessTheShapeIsNew() {
        val scene = DotShapeScene()
        scene.gatherDisc()
        scene.runToEnd()
        scene.gatherDisc()
        assertEquals(0.0, scene.farthest(), 0.001)
        assertEquals(DotPace.Rest, scene.advance(1 / 60.0))

        scene.gather(DotDrawing("other", 64.0) {}, { x, _ -> x < 60 }, 200.0, 100.0)
        assertTrue(scene.farthest() > 40)
        assertEquals(DotPace.Move, scene.advance(1 / 60.0))
    }

    @Test fun newDotsFadeInAsTheySetOff() {
        val scene = DotShapeScene()
        // Frames before the drawing arrives don't use up the fade.
        scene.play(180)
        scene.gatherDisc()
        assertTrue(scene.dots.opacity.all { it == 0f })

        scene.play(30)
        assertTrue(scene.dots.opacity.any { it == 0f })
        assertTrue(scene.dots.opacity.any { it > 0f && it < 1f })
        assertTrue(scene.dots.opacity.any { it == 1f })

        scene.play(90)
        assertTrue(scene.dots.opacity.all { it == 1f })
        scene.gather(DotDrawing("other", 64.0) {}, { x, _ -> x < 60 }, 200.0, 100.0)
        assertTrue(scene.farthest() > 40)
        assertTrue(scene.dots.opacity.all { it == 1f })
    }

    @Test fun aRepeatedLayoutInFlightNeverLowersAnOpacity() {
        val scene = DotShapeScene()
        scene.gatherDisc()
        scene.play(30)
        var before = scene.dots.opacity.toList()
        scene.gatherDisc()
        assertEquals(before, scene.dots.opacity.toList())
        repeat(110) {
            scene.play(1)
            val now = scene.dots.opacity.toList()
            assertTrue(now.indices.all { index -> now[index] >= before[index] })
            before = now
        }
        assertTrue(before.all { it == 1f })
    }

    @Test fun reducedMotionShowsTheShapeAtOnce() {
        val scene = DotShapeScene()
        scene.reduceMotion(true)
        scene.gatherDisc()
        scene.finish()
        scene.moveDots()
        assertTrue(scene.dots.opacity.all { it == 1f })
        assertEquals(0.0, scene.farthest(), 0.001)
        assertEquals(DotPace.Rest, scene.advance(0.0))
    }

    @Test fun aStatusLoopsWhilePendingAndRestsAfterItSettles() {
        for (pattern in LumenDotStatusPattern.entries) {
            val scene = DotStatusScene(LumenDotStatusState.Pending, pattern, isSmall = false)
            scene.changeVisibility(true)
            assertEquals(DotPace.Loop, scene.advance(1 / 60.0))
            scene.show(LumenDotStatusState.Success, pattern, small = false)
            val seconds = scene.runToEnd()
            assertTrue("$pattern settled after $seconds seconds", seconds in 0.45..0.8)
            assertEquals(DotPace.Rest, scene.advance(1 / 60.0))
        }
    }

    @Test fun contentColorsAreOpaqueAndRounded() {
        assertEquals(0, dotContentColor(0x7f102030))
        assertEquals(0xff0c2430.toInt(), dotContentColor(0xff102233.toInt()))
        assertEquals(0xfffcfc00.toInt(), dotContentColor(0xffffff05.toInt()))
        val picture = DotPicture(intArrayOf(0, -1), 2, 1, 0.5)
        assertEquals(0, picture.colorAt(1.0, 0.0))
        assertEquals(0xfffcfcfc.toInt(), picture.colorAt(50.0, 50.0))
    }

    @Test fun contentIsReadAtASmallSize() {
        assertEquals(1 / 3f, dotReadScale(600f, 300f, 3f), 0.0001f)
        assertEquals(0.1f, dotReadScale(3_200f, 1_000f, 3f), 0.0001f)
        assertEquals(1f, dotReadScale(0f, 0f, 1f), 0f)
    }
}
