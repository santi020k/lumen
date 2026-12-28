package com.santi020k.lumen.playground.compose

import java.util.Locale
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class PlaygroundShortcutsTest {
    private val dots = PlaygroundShortcut.Studio(PlaygroundStudio.Dots)
    private val photos = PlaygroundShortcut.Studio(PlaygroundStudio.Photos)
    private val forms = PlaygroundShortcut.Category("Forms")

    @Test
    fun keepsTheNamedStudioPagesInOrder() {
        assertEquals(
            listOf("Dots", "Motion", "Photos", "Data", "Appearance"),
            PlaygroundStudio.entries.map { it.name }
        )
        for (studio in PlaygroundStudio.entries) {
            assertTrue(playgroundSections.any { it.title == studio.catalogCategory })
        }
    }

    @Test
    fun togglesFavoritesWithoutDuplicates() {
        val once = PlaygroundShortcuts.toggle("", dots)
        assertEquals(listOf(dots), PlaygroundShortcuts.decode(once))
        assertTrue(PlaygroundShortcuts.contains(once, dots))
        val twice = PlaygroundShortcuts.toggle(once, forms)
        assertEquals(listOf(dots, forms), PlaygroundShortcuts.decode(twice))
        val removed = PlaygroundShortcuts.toggle(twice, dots)
        assertEquals(listOf(forms), PlaygroundShortcuts.decode(removed))
        assertFalse(PlaygroundShortcuts.contains(removed, dots))
    }

    @Test
    fun movesRecentShortcutsToTheFrontAndKeepsTheLimit() {
        var saved = ""
        for (shortcut in listOf(dots, forms, photos, dots)) saved = PlaygroundShortcuts.pushRecent(saved, shortcut)
        assertEquals(listOf(dots, photos, forms), PlaygroundShortcuts.decode(saved))
        for (studio in PlaygroundStudio.entries) {
            saved = PlaygroundShortcuts.pushRecent(saved, PlaygroundShortcut.Studio(studio))
        }
        assertEquals(PlaygroundShortcuts.RECENT_LIMIT, PlaygroundShortcuts.decode(saved).size)
        assertEquals(PlaygroundShortcut.Studio(PlaygroundStudio.Appearance), PlaygroundShortcuts.decode(saved).first())
    }

    @Test
    fun ignoresUnknownOrMalformedSavedIds() {
        val saved = "studio:Dots|studio:Unknown|category:Nope|garbage||category:Forms|studio:Dots"
        assertEquals(listOf(dots, forms), PlaygroundShortcuts.decode(saved))
        assertEquals(emptyList<PlaygroundShortcut>(), PlaygroundShortcuts.decode(""))
        // A long hostile value decodes in linear time and yields nothing usable.
        assertEquals(emptyList<PlaygroundShortcut>(), PlaygroundShortcuts.decode("|".repeat(20_000) + "x".repeat(20_000)))
    }

    @Test
    fun startsInSpanishOnlyOnSpanishDevices() {
        assertEquals(PlaygroundLanguage.Spanish, PlaygroundLanguage.fromLocale(Locale.forLanguageTag("es-CO")))
        assertEquals(PlaygroundLanguage.English, PlaygroundLanguage.fromLocale(Locale.forLanguageTag("pt-BR")))
        assertEquals(PlaygroundLanguage.English, PlaygroundLanguage.fromLocale(Locale.ENGLISH))
    }

    @Test
    fun neutralPhotoEditsLeaveTheImageUnchanged() {
        val identity = floatArrayOf(1f, 0f, 0f, 0f, 0f, 0f, 1f, 0f, 0f, 0f, 0f, 0f, 1f, 0f, 0f, 0f, 0f, 0f, 1f, 0f)
        val values = photoEditMatrix(exposure = 0f, saturation = 1f, warmth = 0f).values
        identity.forEachIndexed { index, expected -> assertEquals(expected, values[index], 1e-4f) }
        val warm = photoEditMatrix(exposure = 0f, saturation = 1f, warmth = 1f).values
        assertTrue(warm[4] > 0f && warm[14] < 0f)
    }

    @Test
    fun warmthSurvivesAFullyDesaturatedPhoto() {
        // Saturation runs first, so a grey image still gets the full red and blue warmth offsets.
        val values = photoEditMatrix(exposure = 0f, saturation = 0f, warmth = 1f).values
        assertEquals(28f, values[4], 1e-3f)
        assertEquals(0f, values[9], 1e-3f)
        assertEquals(-28f, values[14], 1e-3f)
        // Every color row keeps the same luminance weights: the result is grey plus the tint.
        for (column in 0 until 3) {
            assertEquals(values[column], values[5 + column], 1e-4f)
            assertEquals(values[column], values[10 + column], 1e-4f)
        }
    }
}
