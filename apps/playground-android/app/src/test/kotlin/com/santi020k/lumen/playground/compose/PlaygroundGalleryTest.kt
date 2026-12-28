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
    fun savedViewsFallBackToTheList() {
        assertEquals(PlaygroundCatalogView.List, PlaygroundCatalogView.fromSaved("List"))
        assertEquals(PlaygroundCatalogView.Gallery, PlaygroundCatalogView.fromSaved("Gallery"))
        assertEquals(PlaygroundCatalogView.List, PlaygroundCatalogView.fromSaved(""))
    }
}
