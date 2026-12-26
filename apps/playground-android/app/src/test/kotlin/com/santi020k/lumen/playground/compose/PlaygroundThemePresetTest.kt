package com.santi020k.lumen.playground.compose

import com.santi020k.lumen.LumenNamedThemes
import com.santi020k.lumen.LumenThemePreset
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class PlaygroundThemePresetTest {
    @Test
    fun exposesTheLumen6CatalogInDisplayOrder() {
        assertEquals(
            listOf(
                "lumen", "classic", "glass", "paper", "luminous", "voltage", "signal", "studio", "aura", "dots",
                "santi020k"
            ),
            PlaygroundThemePreset.entries.map { it.id }
        )
        assertEquals(
            listOf(
                "Lumen", "Classic", "Glass", "Paper", "Luminous", "Voltage", "Signal", "Studio", "Aura", "Dots",
                "santi020k"
            ),
            PlaygroundThemePreset.entries.map { it.label }
        )
    }

    @Test
    fun idsAreUniqueLowercaseAndDescribed() {
        val ids = PlaygroundThemePreset.entries.map { it.id }
        assertEquals(ids.size, ids.toSet().size)
        for (theme in PlaygroundThemePreset.entries) {
            assertEquals(theme.id.lowercase(), theme.id)
            assertTrue("${theme.label} needs a description", theme.description.isNotBlank())
            assertFalse("${theme.label} description should be one line", theme.description.contains('\n'))
            assertTrue(theme.accessibilityLabel.startsWith(theme.label))
            assertTrue(theme.accessibilityLabel.endsWith(theme.description))
        }
    }

    @Test
    fun mapsEachThemeToItsAdapterDefinition() {
        assertNull(PlaygroundThemePreset.Lumen.named)
        assertEquals(LumenThemePreset.Default, PlaygroundThemePreset.Lumen.shared)
        assertEquals(LumenThemePreset.Glass, PlaygroundThemePreset.Glass.shared)
        assertEquals(LumenNamedThemes.Classic, PlaygroundThemePreset.Classic.named)
        assertEquals(LumenNamedThemes.Paper, PlaygroundThemePreset.Paper.named)
        assertEquals(LumenNamedThemes.Luminous, PlaygroundThemePreset.Luminous.named)
        assertEquals(LumenNamedThemes.Voltage, PlaygroundThemePreset.Voltage.named)
        assertEquals(LumenNamedThemes.Signal, PlaygroundThemePreset.Signal.named)
        assertEquals(LumenNamedThemes.Studio, PlaygroundThemePreset.Studio.named)
        assertEquals(LumenNamedThemes.Aura, PlaygroundThemePreset.Aura.named)
        assertEquals(LumenNamedThemes.Dots, PlaygroundThemePreset.Dots.named)
        assertEquals(LumenNamedThemes.Santi020k, PlaygroundThemePreset.Santi020k.named)
    }

    @Test
    fun parsesEveryLaunchId() {
        for (theme in PlaygroundThemePreset.entries) {
            assertEquals(theme, PlaygroundThemePreset.fromId(theme.id))
            assertEquals(theme, PlaygroundThemePreset.fromId(theme.id.uppercase()))
            assertEquals(theme, PlaygroundThemePreset.fromId("  ${theme.id}\n"))
            assertEquals(theme, PlaygroundThemePreset.fromId(theme.name))
        }
    }

    @Test
    fun keepsExistingIdsStable() {
        assertEquals(PlaygroundThemePreset.Lumen, PlaygroundThemePreset.fromId("lumen"))
        assertEquals(PlaygroundThemePreset.Studio, PlaygroundThemePreset.fromId("studio"))
        assertEquals(PlaygroundThemePreset.Aura, PlaygroundThemePreset.fromId("aura"))
        assertEquals(PlaygroundThemePreset.Glass, PlaygroundThemePreset.fromId("glass"))
        assertEquals(PlaygroundThemePreset.Santi020k, PlaygroundThemePreset.fromId("santi020k"))
        assertEquals(PlaygroundThemePreset.Paper, PlaygroundThemePreset.fromId("paper"))
        assertEquals(PlaygroundThemePreset.Lumen, PlaygroundThemePreset.fromId("field"))
    }

    @Test
    fun fallsBackToLumenForMissingOrUnknownIds() {
        assertEquals(PlaygroundThemePreset.Lumen, PlaygroundThemePreset.fromId(null))
        assertEquals(PlaygroundThemePreset.Lumen, PlaygroundThemePreset.fromId(""))
        assertEquals(PlaygroundThemePreset.Lumen, PlaygroundThemePreset.fromId("   "))
        assertEquals(PlaygroundThemePreset.Lumen, PlaygroundThemePreset.fromId("retired"))
        assertEquals(PlaygroundThemePreset.Lumen, PlaygroundThemePreset.fromId("normal"))
        assertEquals(PlaygroundThemePreset.Lumen, PlaygroundThemePreset.fromId("santi020k-dark"))
        assertEquals(PlaygroundThemePreset.Lumen, PlaygroundThemePreset.fromId("x".repeat(10_000)))
    }

    @Test
    fun ordersSchemePickerExplicitSchemesFirst() {
        assertEquals(
            listOf(PlaygroundScheme.Light, PlaygroundScheme.Dark, PlaygroundScheme.System),
            schemePickerOrder
        )
        assertEquals(PlaygroundScheme.entries.toSet(), schemePickerOrder.toSet())
    }
}
