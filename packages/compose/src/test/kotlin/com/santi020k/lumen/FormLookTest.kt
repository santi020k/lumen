package com.santi020k.lumen

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.luminance
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class FormLookTest {
    private val light = LumenColors.Light
    private val filled = LumenFieldLook(LumenFieldVariant.Filled)
    private val underline = LumenFieldLook(LumenFieldVariant.Underline)
    private val quiet = LumenFieldLook(LumenFieldVariant.Quiet)
    private val soft = LumenFieldLook(LumenFieldVariant.Soft)
    private val inset = LumenFieldLook(LumenFieldVariant.Inset)

    private fun chrome(
        look: LumenFieldLook,
        enabled: Boolean = true,
        readOnly: Boolean = false,
        invalid: Boolean = false,
        focused: Boolean = false
    ): LumenFieldChrome = lumenFieldChrome(light, enabled, readOnly, invalid, focused, look = look)

    @Test
    fun theDefaultLookKeepsTheOutlineBoxInEveryState() {
        for (enabled in listOf(true, false)) for (readOnly in listOf(true, false)) for (invalid in listOf(true, false)) for (focused in listOf(true, false)) {
            assertEquals(
                lumenFieldChrome(light, enabled, readOnly, invalid, focused),
                chrome(LumenFieldLook(placement = LumenLabelPlacement.Inside), enabled, readOnly, invalid, focused)
            )
        }
        assertEquals(0.dp, chrome(LumenFieldLook()).lineWidth)
        assertFalse(LumenFieldLook().changesFrame)
    }

    @Test
    fun filledFieldsRestOnATintWithABottomLine() {
        val rest = chrome(filled)
        // color-mix(in srgb, surface-strong 62%, surface-muted) and color-mix(in srgb, ink-muted 70%, line).
        assertEquals(Color(0xFFE8E8ED), rest.container)
        assertEquals(Color(0xFF83838E), rest.line)
        assertEquals(1.5.dp, rest.lineWidth)
        assertEquals(Color.Transparent, rest.border)
        assertFalse(rest.raised)
    }

    @Test
    fun theRestingEdgeOfEveryLookStandsOut() {
        for (colors in listOf(LumenColors.Light, LumenColors.Dark)) {
            val edge = lumenFieldEdgeColor(colors)
            assertTrue(contrast(edge, colors.surface) >= 3f)
            assertTrue(contrast(edge, lumenFieldFillColor(colors)) >= 3f)
        }
    }

    @Test
    fun focusAndErrorsAlwaysShow() {
        val outline = chrome(LumenFieldLook(), focused = true)
        for (look in listOf(filled, quiet, soft, inset)) {
            val focused = chrome(look, focused = true)
            assertEquals(outline.border, focused.border)
            assertEquals(outline.borderWidth, focused.borderWidth)
            assertEquals(outline.halo, focused.halo)
            assertEquals(chrome(LumenFieldLook(), invalid = true).border, chrome(look, invalid = true).border)
            assertEquals(light.danger, chrome(look, invalid = true, focused = true).border)
        }

        assertEquals(light.brand, chrome(underline, focused = true).line)
        assertEquals(3.dp, chrome(underline, focused = true).lineWidth)
        assertEquals(light.danger, chrome(underline, invalid = true, focused = true).line)
        assertEquals(chrome(LumenFieldLook(), invalid = true).border, chrome(underline, invalid = true).line)
    }

    @Test
    fun underlinedFieldsDrawOnlyTheirBottomLine() {
        val rest = chrome(underline)
        assertEquals(Color.Transparent, rest.container)
        assertEquals(Color.Transparent, rest.border)
        assertEquals(lumenFieldEdgeColor(light), rest.line)
        assertEquals(1.5.dp, rest.lineWidth)
        assertEquals(Color.Transparent, chrome(underline, focused = true).halo)
    }

    @Test
    fun quietFieldsKeepAMutedFillWithoutHover() {
        val rest = chrome(quiet)
        assertEquals(light.surfaceMuted, rest.container)
        assertEquals(Color.Transparent, rest.border)
        assertEquals(0.dp, rest.lineWidth)
    }

    @Test
    fun softFieldsRestOnABrandTintWithRounderCornersAndNoEdge() {
        val rest = chrome(soft)
        assertEquals(lumenColorMix(light.brandSoft, light.surfaceMuted, 0.45f), rest.container)
        assertEquals(Color.Transparent, rest.border)
        assertEquals(0.dp, rest.lineWidth)
        assertFalse(rest.raised)
        assertFalse(rest.well)
        assertEquals(LumenSurfaceRadius.Md, lumenFieldRadius(soft))
        assertEquals(LumenSurfaceRadius.None, lumenFieldRadius(soft.copy(cell = true)))
        // The tint stays apart from the surface it sits on, and the text stays readable on it.
        for (colors in listOf(LumenColors.Light, LumenColors.Dark)) {
            val tint = lumenFieldSoftColor(colors)
            assertNotEquals(colors.surface, tint)
            assertTrue(contrast(colors.ink, tint) >= 4.5f)
            assertTrue(contrast(colors.inkMuted, tint) >= 3f)
        }
    }

    @Test
    fun insetFieldsKeepTheirEdgeAndAWellInsideIt() {
        val rest = chrome(inset)
        assertEquals(lumenColorMix(light.surfaceMuted, light.canvas, 0.7f), rest.container)
        assertEquals(lumenFieldEdgeColor(light), rest.border)
        assertTrue(rest.well)
        assertFalse(rest.raised)
        assertEquals(0.dp, rest.lineWidth)
        assertEquals(LumenSurfaceRadius.Sm, lumenFieldRadius(inset))
        // The well stays under the focus ring and the error edge.
        val focused = chrome(inset, focused = true)
        assertTrue(focused.well)
        assertEquals(light.brand, focused.border)
        assertTrue(chrome(inset, invalid = true).well)
        // Muted fields drop it with the rest of their depth.
        assertFalse(chrome(inset, enabled = false).well)
        assertFalse(chrome(inset, readOnly = true).well)
        for (colors in listOf(LumenColors.Light, LumenColors.Dark)) {
            assertTrue(contrast(lumenFieldEdgeColor(colors), lumenFieldInsetColor(colors)) >= 3f)
            assertTrue(contrast(colors.ink, lumenFieldInsetColor(colors)) >= 4.5f)
        }
    }

    @Test
    fun fieldSetsFollowTheTintedLooks() {
        assertEquals(light.surface, lumenFieldSetFill(light, LumenFieldVariant.Outline))
        assertEquals(light.surface, lumenFieldSetFill(light, LumenFieldVariant.Underline))
        assertEquals(light.surface, lumenFieldSetFill(light, LumenFieldVariant.Quiet))
        assertEquals(lumenFieldFillColor(light), lumenFieldSetFill(light, LumenFieldVariant.Filled))
        assertEquals(lumenFieldSoftColor(light), lumenFieldSetFill(light, LumenFieldVariant.Soft))
        assertEquals(lumenFieldInsetColor(light), lumenFieldSetFill(light, LumenFieldVariant.Inset))
    }

    @Test
    fun disabledAndReadOnlyFieldsKeepTheMutedFill() {
        for (look in listOf(filled, underline, quiet, soft, inset)) {
            assertEquals(light.surfaceMuted, chrome(look, enabled = false).container)
            assertEquals(light.surfaceMuted, chrome(look, readOnly = true).container)
            assertEquals(light.inkMuted, chrome(look, enabled = false).text)
        }
        assertEquals(0.dp, chrome(filled, enabled = false).lineWidth)
    }

    @Test
    fun increasedContrastDrawsTheFullBorderOfFilledQuietAndSoftFields() {
        for (look in listOf(filled, quiet, soft)) {
            assertEquals(lumenFieldEdgeColor(light), chrome(look.copy(increasedContrast = true)).border)
        }
        assertTrue(lumenFieldVariantUsesContrast(LumenFieldVariant.Filled))
        assertTrue(lumenFieldVariantUsesContrast(LumenFieldVariant.Quiet))
        assertTrue(lumenFieldVariantUsesContrast(LumenFieldVariant.Soft))
        assertFalse(lumenFieldVariantUsesContrast(LumenFieldVariant.Outline))
        assertFalse(lumenFieldVariantUsesContrast(LumenFieldVariant.Underline))
        // An inset field already rests on its full edge.
        assertFalse(lumenFieldVariantUsesContrast(LumenFieldVariant.Inset))
    }

    @Test
    fun aCellLeavesItsFrameToTheSet() {
        for (variant in LumenFieldVariant.entries) {
            val cell = chrome(LumenFieldLook(variant, cell = true), invalid = true, focused = true)
            assertEquals(Color.Transparent, cell.container)
            assertEquals(Color.Transparent, cell.border)
            assertEquals(Color.Transparent, cell.halo)
            assertEquals(0.dp, cell.lineWidth)
            assertFalse(cell.raised)
            assertFalse(cell.well)
        }
    }

    @Test
    fun theNearestContainerWinsAndNullInherits() {
        val outer = LumenFieldLook().adjusted(LumenFieldVariant.Filled, LumenLabelPlacement.Inside)
        assertEquals(LumenLabelPlacement.Inside, outer.adjusted(LumenFieldVariant.Outline, null).placement)
        assertEquals(LumenFieldVariant.Outline, outer.adjusted(LumenFieldVariant.Outline, null).variant)
        assertEquals(LumenFieldVariant.Filled, outer.adjusted(null, LumenLabelPlacement.Top).variant)
        assertEquals(outer, outer.adjusted(null, null))
    }

    @Test
    fun labelsFallBackToTheTopWhereTheyCannotMove() {
        val inside = LumenFieldLook(placement = LumenLabelPlacement.Inside)
        val start = LumenFieldLook(placement = LumenLabelPlacement.Start)
        assertEquals(LumenLabelPlacement.Inside, inside.forField(largeText = true).placement)
        assertEquals(LumenLabelPlacement.Top, inside.forField(largeText = false, framed = false).placement)
        assertEquals(LumenLabelPlacement.Top, inside.forField(largeText = false, labelled = false).placement)
        assertEquals(LumenLabelPlacement.Start, start.forField(largeText = false).placement)
        assertEquals(LumenLabelPlacement.Top, start.forField(largeText = true).placement)
        assertEquals(LumenLabelPlacement.Inside, start.copy(cell = true).forField(largeText = true).placement)
        assertEquals(LumenLabelPlacement.Top, start.copy(cell = true).forField(largeText = false, framed = false).placement)

        assertFalse(lumenLabelFitsBeside(399.dp))
        assertTrue(lumenLabelFitsBeside(400.dp))
    }

    @Test
    fun eachLookSetsItsTextInset() {
        assertEquals(12.dp, LumenFieldLook().horizontalPadding)
        assertEquals(12.dp, filled.horizontalPadding)
        assertEquals(0.dp, underline.horizontalPadding)
        assertEquals(8.dp, quiet.horizontalPadding)
        assertEquals(12.dp, soft.horizontalPadding)
        assertEquals(12.dp, inset.horizontalPadding)
        assertEquals(12.dp, underline.copy(cell = true).horizontalPadding)
        // Text beside an add-on keeps clear of its divider in every look.
        assertEquals(12.dp, lumenInputGroupInset(underline, besideAddon = true))
        assertEquals(0.dp, lumenInputGroupInset(underline, besideAddon = false))
        assertEquals(12.dp, lumenInputGroupInset(LumenFieldLook(), besideAddon = false))
    }

    @Test
    fun theValueStartsBelowAnInsideLabelAtAnyFontScale() {
        assertEquals(24.dp, Density(1f, 1f).lumenInsideValueTop(singleLine = true))
        assertEquals(28.dp, Density(1f, 1f).lumenInsideValueTop(singleLine = false))
        assertTrue(Density(1f, 1.3f).lumenInsideValueTop(singleLine = true) > 24.dp)
        assertEquals(56.dp, LumenInsideFieldMinHeight)
    }

    @Test
    fun codeCellsKeepAVisibleMarkInEveryLook() {
        for (variant in LumenFieldVariant.entries) for (active in listOf(true, false)) {
            val cell = lumenOtpCellChrome(light, active = active, invalid = false, variant = variant)
            val edge = if (variant == LumenFieldVariant.Underline) cell.line else cell.border
            // A resting soft cell is marked by its tint instead of an edge.
            if (variant == LumenFieldVariant.Soft && !active) {
                assertEquals(Color.Transparent, edge)
                assertEquals(lumenFieldSoftColor(light), cell.fill)
            } else {
                assertNotEquals(Color.Transparent, edge)
            }
        }
        assertNull(lumenOtpCellChrome(light, active = false, invalid = false).fill)
    }

    @Test
    fun softAndInsetCodeCellsFollowTheirFields() {
        fun cell(variant: LumenFieldVariant, active: Boolean = false, invalid: Boolean = false, contrast: Boolean = false) =
            lumenOtpCellChrome(light, active = active, invalid = invalid, variant = variant, increasedContrast = contrast)

        assertEquals(light.brand, cell(LumenFieldVariant.Soft, active = true).border)
        assertNotEquals(Color.Transparent, cell(LumenFieldVariant.Soft, active = true).halo)
        assertEquals(
            lumenOtpCellChrome(light, active = false, invalid = true).border,
            cell(LumenFieldVariant.Soft, invalid = true).border
        )
        assertEquals(lumenFieldEdgeColor(light), cell(LumenFieldVariant.Soft, contrast = true).border)

        val inset = cell(LumenFieldVariant.Inset)
        assertTrue(inset.well)
        assertFalse(inset.raised)
        assertEquals(lumenFieldEdgeColor(light), inset.border)
        assertEquals(lumenFieldInsetColor(light), inset.fill)
        assertEquals(light.brand, cell(LumenFieldVariant.Inset, active = true).border)
        assertFalse(cell(LumenFieldVariant.Filled).well)
    }

    @Test
    fun aClaimedLabelBelongsToOneControl() {
        val slot = LumenFieldSlot(labelled = true)
        val first = Any()
        val second = Any()
        assertTrue(slot.claim(first))
        assertTrue(slot.claim(first))
        assertFalse(slot.claim(second))
        slot.release(second)
        assertTrue(slot.claimed)
        slot.release(first)
        assertFalse(slot.claimed)
    }

    @Test
    fun setCellsShareRowsAndFillTheFrame() {
        val third = LumenFieldSpan.Third
        val half = LumenFieldSpan.Half
        val cells = lumenJoinedCells(listOf(LumenFieldSpan.Full, third, third, third, half, half), width = 302, divider = 1, stacked = false)
        assertEquals(LumenJoinedCell(0, 0, 302), cells[0])
        assertEquals(listOf(1, 1, 1, 2, 2), cells.drop(1).map { it.row })
        // A row's cells and dividers add up to the frame, so no gap opens at the trailing edge.
        for (row in 1..2) {
            val inRow = cells.filter { it.row == row }
            assertEquals(302, inRow.sumOf { it.width } + inRow.size - 1)
            inRow.zipWithNext().forEach { (before, after) -> assertEquals(before.start + before.width + 1, after.start) }
        }
    }

    @Test
    fun aLoneCellGrowsAndNarrowSetsStack() {
        val spans = listOf(LumenFieldSpan.Half, LumenFieldSpan.Full, LumenFieldSpan.Third)
        assertEquals(listOf(300, 300, 300), lumenJoinedCells(spans, 300, 1, stacked = false).map { it.width })
        assertEquals(listOf(0, 1), lumenJoinedCells(listOf(LumenFieldSpan.Half, LumenFieldSpan.Half), 200, 1, stacked = true).map { it.row })
        assertTrue(lumenJoinedCells(emptyList(), 300, 1, stacked = false).isEmpty())
        assertTrue(lumenFieldSetStacks(279.dp, largeText = false))
        assertFalse(lumenFieldSetStacks(280.dp, largeText = false))
        assertTrue(lumenFieldSetStacks(800.dp, largeText = true))
    }

    @Test
    fun setRingsFollowTheFieldState() {
        assertNull(lumenFieldSetRing(light, focused = false, invalid = false))
        assertEquals(light.brand to 2.dp, lumenFieldSetRing(light, focused = true, invalid = false))
        assertEquals(light.danger to 1.5.dp, lumenFieldSetRing(light, focused = false, invalid = true))
        assertEquals(light.danger to 2.dp, lumenFieldSetRing(light, focused = true, invalid = true))
    }

    @Test
    fun sectionsAndActionsStackWhenTheyRunOutOfRoom() {
        assertFalse(lumenFormSectionSplits(639.dp, largeText = false))
        assertTrue(lumenFormSectionSplits(640.dp, largeText = false))
        assertFalse(lumenFormSectionSplits(900.dp, largeText = true))
        assertTrue(lumenFormStatusFitsBeside(width = 300, status = 92, actions = 200, gap = 8))
        assertFalse(lumenFormStatusFitsBeside(width = 300, status = 93, actions = 200, gap = 8))
        assertFalse(lumenFormStatusFitsBeside(width = 300, status = Int.MAX_VALUE, actions = 200, gap = 8))
    }

    @Test
    fun tilesTakeEqualColumnsThatFit() {
        assertEquals(1, lumenTileColumns(140.dp, count = 3, largeText = false))
        assertEquals(2, lumenTileColumns(292.dp, count = 3, largeText = false))
        assertEquals(3, lumenTileColumns(1000.dp, count = 3, largeText = false))
        assertEquals(1, lumenTileColumns(1000.dp, count = 3, largeText = true))
        assertEquals(1, lumenTileColumns(40.dp, count = 3, largeText = false))
    }

    @Test
    fun chipsFillWhenSelectedAndRowsLeaveTheirEdgeToTheList() {
        val chip = lumenSelectionCardChrome(light, LumenSelectionCardVariant.Chip, selected = true, disabled = false, invalid = false)
        assertEquals(light.brandSolid, chip.fill)
        assertTrue(contrast(chip.content, chip.fill) >= 4.5f)
        val invalid = lumenSelectionCardChrome(light, LumenSelectionCardVariant.Chip, selected = true, disabled = false, invalid = true)
        assertEquals(light.danger, invalid.edge)
        assertEquals(light.brandSoft, invalid.fill)
        assertEquals(light.ink, invalid.content)

        for (variant in LumenSelectionCardVariant.entries) {
            val row = lumenSelectionCardChrome(light, variant, selected = true, disabled = false, invalid = true, row = true)
            assertEquals(Color.Transparent, row.edge)
            assertEquals(light.brandSoft, row.fill)
        }
    }

    @Test
    fun existingCardVariantsKeepTheirChrome() {
        assertEquals(
            LumenSelectionCardChrome(light.surface, light.line, 1.dp, light.ink),
            lumenSelectionCardChrome(light, LumenSelectionCardVariant.Outline, selected = false, disabled = false, invalid = false)
        )
        assertEquals(
            LumenSelectionCardChrome(light.surfaceMuted, light.line, 1.dp, light.ink),
            lumenSelectionCardChrome(light, LumenSelectionCardVariant.Soft, selected = false, disabled = false, invalid = false)
        )
        assertEquals(
            LumenSelectionCardChrome(light.brandSoft, light.brand, 2.dp, light.ink),
            lumenSelectionCardChrome(light, LumenSelectionCardVariant.Outline, selected = true, disabled = false, invalid = false)
        )
    }

    private fun contrast(first: Color, second: Color): Float {
        val (light, dark) = listOf(first.luminance(), second.luminance()).sortedDescending()
        return (light + 0.05f) / (dark + 0.05f)
    }
}
