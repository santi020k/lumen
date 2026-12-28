// cspell:words Galería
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
    fun savedViewsFallBackToTheList() {
        assertEquals(PlaygroundCatalogView.List, PlaygroundCatalogView.fromSaved("List"))
        assertEquals(PlaygroundCatalogView.Gallery, PlaygroundCatalogView.fromSaved("Gallery"))
        assertEquals(PlaygroundCatalogView.List, PlaygroundCatalogView.fromSaved(""))
    }
}
