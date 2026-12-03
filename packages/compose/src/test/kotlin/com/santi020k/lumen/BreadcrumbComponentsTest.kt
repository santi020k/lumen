package com.santi020k.lumen

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class BreadcrumbComponentsTest {
    @Test fun stableIdsRejectAmbiguousPathsAndPermitRepeatedLabels() {
        val home = LumenBreadcrumbItem("home", "Home")
        assertTrue(lumenBreadcrumbHasValidIds(emptyList()))
        assertTrue(lumenBreadcrumbHasValidIds(listOf(home, LumenBreadcrumbItem("current", "Home"))))
        assertFalse(lumenBreadcrumbHasValidIds(listOf(home, home)))
        assertFalse(lumenBreadcrumbHasValidIds(listOf(LumenBreadcrumbItem(" \n", "Missing"))))
    }

    @Test fun longPathsPreserveHostIds() {
        val path = (0 until 200).map { LumenBreadcrumbItem("location-$it", "Location $it", enabled = it != 2) }
        assertTrue(lumenBreadcrumbHasValidIds(path))
    }

    private val widths = listOf(40, 60, 80, 100)

    @Test fun aTrailThatFitsShowsEveryCrumb() {
        val plan = lumenBreadcrumbPlan(widths, separator = 10, overflow = 48, available = 310)
        assertEquals(listOf(0, 1, 2, 3), plan.visible)
        assertTrue(plan.hidden.isEmpty())
        assertFalse(plan.truncateLast)
        assertEquals(-1, plan.overflowAfter)
    }

    @Test fun middleCrumbsCollapseAfterTheRootBeforeTheCurrentCrumbIsClipped() {
        // Root, "…" and the last two crumbs: 40 + 10 + 48 + 10 + 80 + 10 + 100.
        val twoTail = lumenBreadcrumbPlan(widths, 10, 48, available = 298)
        assertEquals(listOf(0, 2, 3), twoTail.visible)
        assertEquals(listOf(1), twoTail.hidden)
        assertEquals(0, twoTail.overflowAfter)
        assertFalse(twoTail.truncateLast)

        val oneTail = lumenBreadcrumbPlan(widths, 10, 48, available = 250)
        assertEquals(listOf(0, 3), oneTail.visible)
        assertEquals(listOf(1, 2), oneTail.hidden)
        assertFalse(oneTail.truncateLast)
    }

    @Test fun theRootCollapsesNextAndTruncationIsTheLastResort() {
        val noRoot = lumenBreadcrumbPlan(widths, 10, 48, available = 160)
        assertEquals(listOf(3), noRoot.visible)
        assertEquals(listOf(0, 1, 2), noRoot.hidden)
        assertEquals(-1, noRoot.overflowAfter)
        assertFalse(noRoot.truncateLast)

        val truncated = lumenBreadcrumbPlan(widths, 10, 48, available = 120)
        assertEquals(listOf(3), truncated.visible)
        assertTrue(truncated.truncateLast)

        val twoCrumbs = lumenBreadcrumbPlan(listOf(80, 120), 10, 48, available = 190)
        assertEquals(listOf(1), twoCrumbs.visible)
        assertEquals(listOf(0), twoCrumbs.hidden)
        assertFalse(twoCrumbs.truncateLast)

        assertTrue(lumenBreadcrumbPlan(listOf(300), 10, 48, available = 100).truncateLast)
        assertTrue(lumenBreadcrumbPlan(emptyList(), 10, 48, available = 100).visible.isEmpty())
    }

    @Test fun adversarialTrailsPlanInLinearTimeAndKeepTheCurrentCrumb() {
        val long = List(200_000) { 60 }
        val plan = lumenBreadcrumbPlan(long, 32, 48, available = 1_000)
        assertEquals(0, plan.visible.first())
        assertEquals(long.lastIndex, plan.visible.last())
        assertEquals(long.size, plan.visible.size + plan.hidden.size)
        assertFalse(plan.truncateLast)
        // Widths whose sum overflows an Int still collapse to the current crumb instead of wrapping.
        val huge = lumenBreadcrumbPlan(List(1_000) { Int.MAX_VALUE / 2 }, 32, 48, available = Int.MAX_VALUE)
        assertEquals(listOf(999), huge.visible)
        assertEquals(999, huge.hidden.size)
        assertFalse(huge.truncateLast)
    }
}
