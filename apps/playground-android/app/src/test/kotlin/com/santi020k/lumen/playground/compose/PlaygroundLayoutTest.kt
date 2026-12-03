package com.santi020k.lumen.playground.compose

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class PlaygroundLayoutTest {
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
