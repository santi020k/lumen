package com.santi020k.lumen.playground.compose

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class PlaygroundLayoutTest {
    @Test
    fun pairedPanesUseTheSpaceRemainingAfterRailAndGutters() {
        assertFalse(playgroundUsesPairedPanes(600f - 80f - 40f, 1f))
        assertFalse(playgroundUsesPairedPanes(800f - 80f - 64f, 1f))
        assertTrue(playgroundUsesPairedPanes(1080f, 1f))
        assertFalse(playgroundUsesPairedPanes(751f, 1f))
        assertTrue(playgroundUsesPairedPanes(752f, 1f))
    }

    @Test
    fun enlargedTextKeepsEachPairedPaneReadable() {
        assertTrue(playgroundUsesPairedPanes(1080f, 1.3f))
        assertFalse(playgroundUsesPairedPanes(1080f, 1.6f))
        assertTrue(playgroundUsesPairedPanes(752f, 0.8f))
    }

    @Test
    fun nestedPhoneSettingsDoNotForceThreeSwatches() {
        assertEquals(2, playgroundThemeColumns(248f, 1f, 4))
        assertEquals(1, playgroundThemeColumns(180f, 1f, 4))
        assertEquals(3, playgroundThemeColumns(304f, 1f, 4))
    }

    @Test
    fun enlargedTextGetsFewerWiderSwatches() {
        assertEquals(1, playgroundThemeColumns(248f, 2f, 4))
        assertEquals(2, playgroundThemeColumns(440f, 2f, 4))
        assertEquals(4, playgroundThemeColumns(1000f, 2f, 4))
    }

    @Test
    fun columnsRespectContentWidthAndCallerLimit() {
        for (width in listOf(96f, 248f, 304f, 440f, 720f, 1000f)) {
            for (scale in listOf(1f, 1.3f, 2f)) {
                val columns = playgroundThemeColumns(width, scale, 4)
                assertTrue(columns in 1..4)
                if (columns > 1) assertTrue(columns * 96f * scale + (columns - 1) * 8f <= width)
            }
        }
        assertEquals(1, playgroundThemeColumns(0f, 1f, 4))
        assertEquals(1, playgroundThemeColumns(400f, 1f, 1))
        assertEquals(4, playgroundThemeColumns(408f, 0.8f, 4))
    }
}
