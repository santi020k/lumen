package com.santi020k.lumen

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.luminance
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntRect
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.LayoutDirection
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class EverydayModelsTest {
    @Test fun accordionSupportsIndependentAndExclusiveExpansionIncludingCollapse() {
        assertEquals(setOf("a", "b"), lumenAccordionSelection(setOf("a"), "b", LumenAccordionType.Multiple))
        assertEquals(setOf("b"), lumenAccordionSelection(setOf("a"), "b", LumenAccordionType.Single))
        assertEquals(emptySet<String>(), lumenAccordionSelection(setOf("b"), "b", LumenAccordionType.Single))
        assertEquals(setOf("a"), lumenToggleSelection(setOf("a", "b"), "b"))
    }

    @Test fun switchingAccordionToSingleKeepsDeclaredFirstItemAndTogglesOnlyEffectiveExpansion() {
        val items = listOf(LumenAccordionItem("a", "Alpha"), LumenAccordionItem("b", "Beta"))
        val expanded = linkedSetOf("missing", "b", "a")
        assertEquals(expanded, lumenAccordionExpansion(items, expanded, LumenAccordionType.Multiple))
        val effective = lumenAccordionExpansion(items, expanded, LumenAccordionType.Single)
        assertEquals(setOf("a"), effective)
        assertEquals(emptySet<String>(), lumenAccordionSelection(effective, "a", LumenAccordionType.Single))
        assertEquals(setOf("b"), lumenAccordionSelection(effective, "b", LumenAccordionType.Single))
        assertEquals(emptySet<String>(), lumenAccordionExpansion(items, setOf("missing"), LumenAccordionType.Single))
    }

    @Test fun removedTagFocusUsesNextThenPreviousThenGroup() {
        assertEquals("c", lumenTagFocusAfterRemoval(listOf("a", "b", "c"), listOf("a", "c"), "b"))
        assertEquals("b", lumenTagFocusAfterRemoval(listOf("a", "b", "c"), listOf("a", "b"), "c"))
        assertNull(lumenTagFocusAfterRemoval(listOf("a"), emptyList(), "a"))
        assertNull(lumenTagFocusAfterRemoval(listOf("a", "b"), listOf("a", "b"), "a"))
    }

    @Test fun batchedTagRemovalsUsePreviousNeighborIdsRatherThanShiftedIndices() {
        val previous = listOf("a", "b", "c", "d")
        assertEquals("c", lumenTagFocusAfterRemoval(previous, listOf("c", "d"), "b"))
        assertEquals("c", lumenTagFocusAfterRemoval(previous, listOf("new", "d", "c"), "b"))
        assertEquals("b", lumenTagFocusAfterRemoval(previous, listOf("a", "b"), "c"))
        assertEquals("a", lumenTagFocusAfterRemoval(previous, listOf("a"), "c"))
        assertNull(lumenTagFocusAfterRemoval(previous, emptyList(), "b"))
        assertNull(lumenTagFocusAfterRemoval(previous, listOf("new-first", "new-second"), "b"))
    }

    @Test fun popoverUsesTriggerOffsetAndSizeInsideWiderPaddedContainer() {
        val container = IntRect(20, 30, 780, 150)
        val trigger = IntRect(60, 50, 340, 100)
        val anchor = lumenPopoverAnchorBounds(trigger, container, IntRect(120, 230, 880, 350))
        assertEquals(IntRect(160, 250, 440, 300), anchor)
        assertEquals(IntOffset(200, 306), lumenPopoverPosition(anchor, IntSize(1000, 800), IntSize(240, 100),
            LumenPopoverPlacement.BottomEnd, LayoutDirection.Ltr, 6, 8))
    }

    @Test fun popoverFlipsAndResolvesLogicalAlignment() {
        val anchor = IntRect(100, 250, 180, 280)
        val window = IntSize(400, 320)
        val panel = IntSize(120, 100)
        assertEquals(IntOffset(100, 144), lumenPopoverPosition(anchor, window, panel, LumenPopoverPlacement.BottomStart, LayoutDirection.Ltr, 6, 8))
        assertEquals(IntOffset(60, 144), lumenPopoverPosition(anchor, window, panel, LumenPopoverPlacement.BottomStart, LayoutDirection.Rtl, 6, 8))
        assertEquals(IntOffset(100, 144), lumenPopoverPosition(anchor, window, panel, LumenPopoverPlacement.TopEnd, LayoutDirection.Rtl, 6, 8))
    }

    @Test fun selectionCardMarksTakeTheBrandAccentWithAReadableCheckmark() {
        for (colors in listOf(LumenColors.Light, LumenColors.Dark)) {
            val marks = lumenSelectionCardMarkColors(colors)
            assertEquals(colors.brand, marks.selected)
            assertNotEquals(colors.brandSolid, marks.selected)
            assertEquals(colors.line, marks.unselected)
            assertTrue(contrast(marks.checkmark, marks.selected) >= 4.5f)
        }
    }

    @Test fun popoverClampsOversizedAndOffscreenAnchorsWithoutInvalidRanges() {
        assertEquals(IntOffset(8, 8), lumenPopoverPosition(IntRect(-40, -20, -5, 0), IntSize(100, 60), IntSize(150, 90),
            LumenPopoverPlacement.TopEnd, LayoutDirection.Ltr, 6, 8))
        assertEquals(IntOffset(272, 76), lumenPopoverPosition(IntRect(380, 40, 410, 70), IntSize(400, 300), IntSize(120, 100),
            LumenPopoverPlacement.BottomStart, LayoutDirection.Ltr, 6, 8))
    }

    private fun contrast(first: Color, second: Color): Float {
        val (light, dark) = listOf(first.luminance(), second.luminance()).sortedDescending()
        return (light + 0.05f) / (dark + 0.05f)
    }
}
