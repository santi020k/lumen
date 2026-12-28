// cspell:words Galería Sólido Icono texto Lista
package com.santi020k.lumen.playground.compose

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class PlaygroundGalleryTest {
    @Test
    fun switchingStylesAlignsVolumeAndLabelBeforeDragging() {
        assertEquals(27f, galleryVolume(27f, continuous = true), 0f)
        assertEquals(30f, galleryVolume(27f, continuous = false), 0f)
        assertEquals(100f, galleryVolume(99f, continuous = false), 0f)
    }

    @Test
    fun galleryCardsComeOnlyFromTheLiveCatalog() {
        for (section in playgroundSections) {
            val entries = playgroundGalleryEntries(section.title)
            assertTrue(entries.all { it.name in section.names })
            assertEquals(entries.size, entries.map { it.name }.toSet().size)
            assertEquals(section.names.size - entries.size, playgroundGalleryRemaining(section.title))
        }
    }

    @Test
    fun summaryChartsAreAvailableInData() {
        val names = playgroundSections.single { it.title == "Data" }.names
        val previews = listOf(
            "Waffle chart", "Slope chart", "Data legend",
            "Radar chart", "Treemap", "Color scale",
            "Gauge chart", "Progress ring", "Metric comparison card"
        )
        assertTrue(names.containsAll(previews))
        assertTrue(chartExampleNames.containsAll(previews))
    }

    @Test
    fun everyCategoryReachesItsFullList() {
        val total = playgroundSections.sumOf { section ->
            playgroundGalleryEntries(section.title).size + playgroundGalleryRemaining(section.title)
        }
        assertEquals(playgroundSections.sumOf { it.names.size }, total)
        assertTrue(playgroundSections.any { playgroundGalleryEntries(it.title).isNotEmpty() })
    }

    @Test
    fun unknownCategoriesHaveNoCards() {
        assertTrue(playgroundGalleryEntries("Unknown").isEmpty())
        assertEquals(0, playgroundGalleryRemaining("Unknown"))
    }

    @Test
    fun appearanceExamplesAreReachableFromTheirCategories() {
        val entries = playgroundSections.flatMap { playgroundGalleryEntries(it.title) }
        val names = entries.map { it.name }.filter { galleryLooks(it).isNotEmpty() }.toSet()
        assertEquals(setOf("Checkbox", "Radio group", "Tabs", "Segmented control", "Toggle",
            "Toggle group", "Rating", "Slider", "Text field"), names)
        assertEquals(
            listOf("Solid", "Tinted", "Outlined", "Compact", "Rounded", "Circular", "Card", "Descriptive"),
            galleryLooks("Checkbox")
        )
        assertEquals(listOf("Ring", "Solid", "Trailing", "Row", "Tile", "Icon", "Horizontal"), galleryLooks("Radio group"))
        assertEquals(
            listOf("Track", "Underline", "Pill", "IconLabel", "IconOnly", "Badge", "FullWidth"),
            galleryLooks("Tabs")
        )
    }

    @Test
    fun everyStyleIsReachableAndTheFirstIsTheDefault() {
        for (name in listOf("Checkbox", "Radio group", "Tabs", "Segmented control", "Toggle", "Toggle group", "Rating", "Slider", "Text field")) {
            val looks = galleryLooks(name)
            assertEquals(looks.size, looks.toSet().size)
            assertTrue(galleryStates(name).isNotEmpty())
        }
        assertEquals("Solid", galleryLooks("Checkbox").first())
        assertEquals("Track", galleryLooks("Tabs").first())
        assertTrue(galleryStates("Text").isEmpty())
    }

    @Test
    fun tabStylesMapToTheLibraryOptions() {
        val icons = mapOf("day" to com.santi020k.lumen.LumenIconResource(1))
        val badges = mapOf("week" to "12")
        assertEquals(com.santi020k.lumen.LumenTabsStyle(), galleryTabsStyle("Track"))
        assertEquals(com.santi020k.lumen.LumenTabsAppearance.Pill, galleryTabsStyle("Pill").appearance)
        assertEquals(icons, galleryTabsStyle("IconLabel", icons).icons)
        assertFalse(galleryTabsStyle("IconLabel", icons).iconOnly)
        assertTrue(galleryTabsStyle("IconOnly", icons).iconOnly)
        assertEquals(badges, galleryTabsStyle("Badge", badges = badges).badges)
        assertTrue(galleryTabsStyle("FullWidth").fullWidth)
        // A stale saved style falls back to the default track.
        assertEquals(com.santi020k.lumen.LumenTabsStyle(), galleryTabsStyle("Removed"))
    }

    @Test
    fun stylePositionsAreOneBasedAndClamped() {
        val looks = listOf("A", "B", "C")
        assertEquals(1, galleryLookPosition(looks, 0))
        assertEquals(3, galleryLookPosition(looks, 2))
        assertEquals(3, galleryLookPosition(looks, 9))
        assertEquals(1, galleryLookPosition(looks, -4))
        assertEquals(0, galleryLookPosition(emptyList(), 0))
    }

    @Test
    fun expandedCardsTakeTheirOwnLineWithoutReorderingOthers() {
        assertEquals(listOf(listOf(0, 1), listOf(2, 3), listOf(4)), galleryRows(5, 2, null))
        assertEquals(listOf(listOf(0), listOf(1), listOf(2, 3), listOf(4)), galleryRows(5, 2, 1))
        assertEquals(listOf(listOf(0, 1), listOf(2), listOf(3, 4)), galleryRows(5, 2, 2))
        assertEquals(listOf(listOf(0), listOf(1), listOf(2)), galleryRows(3, 0, null))
        assertEquals(emptyList<List<Int>>(), galleryRows(0, 2, null))
        // Reading order is always the composition order.
        assertEquals((0 until 7).toList(), galleryRows(7, 3, 4).flatten())
    }

    @Test
    fun comparisonsStackOnPhonesAndSitSideBySideWhenWide() {
        assertEquals(1, galleryCompareColumns(360f))
        assertEquals(2, galleryCompareColumns(440f))
        assertEquals(2, galleryCompareColumns(600f))
        assertEquals(3, galleryCompareColumns(720f))
        assertEquals(3, GalleryPreviewMode.entries.size)
    }

    @Test
    fun galleryCopyHasSpanishSummaries() {
        val entries = playgroundSections.flatMap { playgroundGalleryEntries(it.title) }
        assertTrue(entries.isNotEmpty())
        assertTrue(entries.all { it.spanishSummary.isNotBlank() && it.spanishSummary != it.summary })
        assertEquals("Galería", PlaygroundCatalogView.Gallery.spanishLabel)
    }

    @Test
    fun everyStyleHasASpanishName() {
        for (name in listOf("Checkbox", "Radio group", "Tabs", "Segmented control", "Toggle", "Toggle group", "Rating", "Slider", "Text field")) {
            for (look in galleryLooks(name)) {
                val labels = galleryLookLabels[look]
                assertTrue("$name $look needs a label", labels != null && labels.first.isNotBlank() && labels.second.isNotBlank())
            }
        }
        assertEquals("Sólido", galleryLookName("Solid", spanish = true))
        assertEquals("Solid", galleryLookName("Solid", spanish = false))
        assertEquals("Icono y texto", galleryLookName("IconLabel", spanish = true))
        assertEquals("Icon + label", galleryLookName("IconLabel", spanish = false))
        // An id without a label still reads as itself.
        assertEquals("Removed", galleryLookName("Removed", spanish = true))
    }

    @Test
    fun toggledCardHeadersStayWhereTheReaderTapped() {
        // A collapsing Compare card above lifts the header; the list scrolls back by the same amount.
        assertEquals(-640f, galleryAnchorShift(before = 900f, after = 260f), 0f)
        assertEquals(180f, galleryAnchorShift(before = 300f, after = 480f), 0f)
        assertEquals(0f, galleryAnchorShift(before = 300f, after = 300.4f), 0f)
    }

    @Test
    fun theCheckboxPairStartsCheckedAndUnchecked() {
        val sample = GallerySample()
        assertTrue(sample.reviewed)
        assertFalse(sample.layoutReviewed)
        assertEquals(60f, sample.volume, 0f)
    }

    @Test
    fun sampleValuesSurviveSavingAndFallBackWhenMistyped() {
        val changed = GallerySample(reviewed = false, layoutReviewed = true, volume = 30f, formats = listOf("bold", "italic"),
            score = 2, text = "Notes", range = "month", notesOpen = true, digest = true)
        assertEquals(changed, gallerySampleFromSaved(gallerySampleToSaved(changed)))
        assertEquals(GallerySample(), gallerySampleFromSaved(emptyList()))
        val mistyped = gallerySampleToSaved(changed).toMutableList<Any?>().also { it[13] = "loud"; it[5] = null }
        val restored = gallerySampleFromSaved(mistyped)
        assertEquals(60f, restored.volume, 0f)
        assertTrue(restored.reviewed)
        assertEquals(changed.formats, restored.formats)
    }

    @Test
    fun resetHasNothingToUndoOnAPristineCard() {
        assertTrue(galleryPristine(0, GallerySample()))
        assertFalse(galleryPristine(1, GallerySample()))
        assertFalse(galleryPristine(0, GallerySample(volume = 30f)))
        assertFalse(galleryPristine(0, GallerySample(reviewed = false)))
    }

    @Test
    fun styleCountSitsBesideThePickerWhenThereIsRoom() {
        assertTrue(galleryStyleCountBeside(320f, 1f))
        assertFalse(galleryStyleCountBeside(240f, 1f))
        assertFalse(galleryStyleCountBeside(320f, 1.4f))
        // Small font scales never shrink the threshold below the default.
        assertEquals(galleryStyleCountBeside(279f, 1f), galleryStyleCountBeside(279f, 0.85f))
    }

    @Test
    fun libraryHeaderWrapsTheViewControlWhenShortOnWidth() {
        val spanish = librarySegmentMinWidth(listOf("Lista", "Galería"), 1f)
        val english = librarySegmentMinWidth(listOf("List", "Gallery"), 1f)
        assertTrue(spanish >= english)
        assertTrue(librarySegmentMinWidth(listOf("Lista", "Galería"), 1.5f) > spanish)
        // A 360 dp phone has 320 dp between the gutters: Biblioteca and its control need two lines.
        assertTrue(libraryHeaderStacks(available = 320f, title = 124f, controlMin = spanish, trailing = 48f, gap = 8f))
        // A tablet keeps them on one line.
        assertFalse(libraryHeaderStacks(available = 840f, title = 124f, controlMin = spanish, trailing = 48f, gap = 8f))
    }

    @Test
    fun savedViewsFallBackToTheList() {
        assertEquals(PlaygroundCatalogView.List, PlaygroundCatalogView.fromSaved("List"))
        assertEquals(PlaygroundCatalogView.Gallery, PlaygroundCatalogView.fromSaved("Gallery"))
        assertEquals(PlaygroundCatalogView.List, PlaygroundCatalogView.fromSaved(""))
    }
}
