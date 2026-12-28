package com.santi020k.lumen.playground.compose

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class PlaygroundGalleryTest {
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
        assertEquals(listOf("Solid", "Tinted", "Outlined", "Compact"), galleryLooks("Checkbox"))
        assertEquals(listOf("Track", "Underline", "Pill"), galleryLooks("Tabs"))
    }

    @Test
    fun savedViewsFallBackToTheList() {
        assertEquals(PlaygroundCatalogView.List, PlaygroundCatalogView.fromSaved("List"))
        assertEquals(PlaygroundCatalogView.Gallery, PlaygroundCatalogView.fromSaved("Gallery"))
        assertEquals(PlaygroundCatalogView.List, PlaygroundCatalogView.fromSaved(""))
    }
}
