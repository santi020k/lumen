package com.santi020k.lumen

import androidx.compose.ui.graphics.Color
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class MediaWorkspaceComponentsTest {
    @Test fun normalizesZoomAndPan() {
        assertEquals(LumenMediaViewportValue(), LumenMediaViewportValue(Float.NaN, Float.POSITIVE_INFINITY, Float.NEGATIVE_INFINITY).normalized())
        assertEquals(LumenMediaViewportValue(4f, 1f, -1f), LumenMediaViewportValue(100f, 2f, -2f).normalized())
        assertEquals(LumenMediaViewportValue(), LumenMediaViewportValue(2f).normalized(0f))
    }
    @Test fun supportsGestureAlternativesAndFit() {
        assertEquals(1.25f, LumenMediaViewportValue().applying(LumenMediaViewportAction.ZoomIn).zoom)
        assertEquals(-0.25f, LumenMediaViewportValue(2f).applying(LumenMediaViewportAction.Left).x)
        assertEquals(0.25f, LumenMediaViewportValue(2f).applying(LumenMediaViewportAction.Right).x)
        assertEquals(-0.25f, LumenMediaViewportValue(2f).applying(LumenMediaViewportAction.Up).y)
        assertEquals(0.25f, LumenMediaViewportValue(2f).applying(LumenMediaViewportAction.Down).y)
        assertEquals(LumenMediaViewportValue(), LumenMediaViewportValue(2f, -1f, 1f).applying(LumenMediaViewportAction.Fit))
    }
    @Test fun boundsPointerPanToTheAvailableExtent() {
        assertEquals(LumenMediaViewportValue(2f, 0.5f, -0.5f), LumenMediaViewportValue(2f).panning(25f, -50f, 100f, 200f))
        assertEquals(LumenMediaViewportValue(2f), LumenMediaViewportValue(2f).panning(25f, -50f, 0f, 200f))
    }
    @Test fun doubleTapTogglesAroundTheTappedPoint() {
        // A fitted view zooms in and keeps the tapped point in place; the center needs no pan.
        assertEquals(LumenMediaViewportValue(2f), LumenMediaViewportValue().togglingZoom(50f, 50f, 100f, 100f))
        assertEquals(LumenMediaViewportValue(2f, 1f, -1f), LumenMediaViewportValue().togglingZoom(0f, 100f, 100f, 100f))
        assertEquals(LumenMediaViewportValue(2f, 0.5f, -0.5f), LumenMediaViewportValue().togglingZoom(25f, 75f, 100f, 100f))
        // A zoomed view returns to fit wherever it is tapped.
        assertEquals(LumenMediaViewportValue(), LumenMediaViewportValue(1.25f, 0.4f).togglingZoom(10f, 10f, 100f, 100f))
        // The target respects maxZoom, and an unusable target or stage stays safe.
        assertEquals(3f, LumenMediaViewportValue().togglingZoom(50f, 50f, 100f, 100f, zoom = 10f, maxZoom = 3f).zoom, 0.00001f)
        assertEquals(LumenMediaViewportValue(), LumenMediaViewportValue().togglingZoom(50f, 50f, 100f, 100f, zoom = 1f))
        assertEquals(LumenMediaViewportValue(2f), LumenMediaViewportValue().togglingZoom(50f, 50f, 100f, 100f, zoom = Float.NaN))
        assertEquals(LumenMediaViewportValue(2f, 0f, 0.5f), LumenMediaViewportValue().togglingZoom(Float.POSITIVE_INFINITY, 25f, 0f, 100f))
    }
    @Test fun gridsPlaceGuidesInsideTheStage() {
        assertTrue(LumenMediaViewportGrid.None.fractions.isEmpty())
        assertEquals(listOf(1f / 3f, 2f / 3f), LumenMediaViewportGrid.Thirds.fractions)
        assertEquals(listOf(0.25f, 0.5f, 0.75f), LumenMediaViewportGrid.Quarters.fractions)
        val golden = LumenMediaViewportGrid.Golden.fractions
        assertEquals(0.381966f, golden[0], 0.00001f)
        assertEquals(0.618034f, golden[1], 0.00001f)
        assertTrue(LumenMediaViewportGrid.entries.all { grid -> grid.fractions.all { it > 0f && it < 1f } })
        // Guides scale to the stage side; values outside it are dropped.
        assertEquals(listOf(25f, 50f, 75f), lumenMediaGridOffsets(LumenMediaViewportGrid.Quarters.fractions, 100f))
        assertEquals(listOf(30f), lumenMediaGridOffsets(listOf(0f, 0.5f, 1f, Float.NaN, -0.2f), 60f))
    }
    @Test fun thumbnailDescriptionSpeaksTheScore() {
        assertEquals("Lake", lumenMediaThumbnailDescription("Lake", null))
        assertEquals("Lake, 4 stars", lumenMediaThumbnailDescription("Lake", LumenMediaThumbnailScore("★ 4", accessibilityLabel = "4 stars")))
        assertEquals("Lake, 92", lumenMediaThumbnailDescription("Lake", LumenMediaThumbnailScore("92")))
        assertEquals("Lake, 92", lumenMediaThumbnailDescription("Lake", LumenMediaThumbnailScore("92", accessibilityLabel = "")))
        assertEquals("Lake", lumenMediaThumbnailDescription("Lake", LumenMediaThumbnailScore("")))
        val score = LumenMediaThumbnailScore("92")
        assertEquals(LumenBadgeTone.Neutral, score.tone)
        assertEquals(LumenBadgeVariant.Soft, score.variant)
    }
    @Test fun thumbnailListsOnlyUsableActionsForTalkBack() {
        val actions = listOf(
            LumenMediaThumbnailAction("favorite", "Favorite") {},
            LumenMediaThumbnailAction("share", "Share", enabled = false) {},
            LumenMediaThumbnailAction("remove", "Remove", destructive = true) {}
        )
        assertEquals(listOf("favorite", "remove"), lumenMediaThumbnailAccessibleActions(actions, enabled = true).map { it.id })
        assertTrue(lumenMediaThumbnailAccessibleActions(actions, enabled = false).isEmpty())
        var removed = false
        LumenMediaThumbnailAction("remove", "Remove") { removed = true }.onClick()
        assertTrue(removed)
        // The trigger disc and its inset leave room for a score badge in the other corner.
        assertTrue(LumenMediaActionSize + LumenMediaBadgeInset * 2 < LumenMediaThumbnailSize / 2)
    }
    @Test fun toolPaletteSelectsOnlyEnabledKnownTools() {
        val icon = LumenIconResource(0)
        val tools = listOf(
            LumenToolPaletteItem("crop", "Crop", icon),
            LumenToolPaletteItem("light", "Light", icon, modified = true),
            LumenToolPaletteItem("color", "Color", icon, enabled = false)
        )
        assertEquals("light", lumenToolPaletteSelection("crop", "light", tools))
        assertEquals("crop", lumenToolPaletteSelection("crop", "color", tools))
        assertNull(lumenToolPaletteSelection(null, "missing", tools))
        assertEquals("light", lumenToolPaletteSelection("light", "light", tools))
        assertEquals("Light, Modified", lumenToolPaletteDescription("Light", modified = true, modifiedLabel = "Modified"))
        assertEquals("Crop", lumenToolPaletteDescription("Crop", modified = false, modifiedLabel = "Modified"))
        assertEquals("Light", lumenToolPaletteDescription("Light", modified = true, modifiedLabel = ""))
    }
    @Test fun toolPaletteChromeMarksSelectionAndDisabledTools() {
        val colors = LumenColors.Light
        val selected = lumenToolPaletteChrome(colors, selected = true, highlighted = false, disabled = false)
        assertEquals(colors.brandSoft, selected.fill)
        assertEquals(colors.brand.copy(alpha = LumenToolPaletteSelectedBorderAlpha), selected.border)
        assertEquals(colors.ink, selected.foreground)
        assertEquals(colors.brandSolid, selected.dot)
        assertEquals(1f, selected.alpha, 0.00001f)
        val resting = lumenToolPaletteChrome(colors, selected = false, highlighted = false, disabled = false)
        assertEquals(Color.Transparent, resting.fill)
        assertEquals(colors.inkSoft, resting.foreground)
        assertEquals(colors.surfaceMuted, lumenToolPaletteChrome(colors, selected = false, highlighted = true, disabled = false).fill)
        val disabled = lumenToolPaletteChrome(LumenColors.Dark, selected = false, highlighted = true, disabled = true)
        assertEquals(Color.Transparent, disabled.fill)
        assertEquals(LumenGhostDisabledOpacity, disabled.alpha)
    }
}
