package com.santi020k.lumen.playground.compose

import com.santi020k.lumen.LumenNamedTheme
import com.santi020k.lumen.LumenNamedThemes
import com.santi020k.lumen.LumenThemePreset
import java.util.Locale

internal enum class PlaygroundScheme(val label: String) {
    System("System"),
    Light("Light"),
    Dark("Dark");

    companion object {
        /** Segmented-control order: explicit schemes first, then the system default. */
        val pickerOrder: List<PlaygroundScheme> = listOf(Light, Dark, System)
    }
}

/**
 * The Lumen 6 appearance catalog exposed by the playground, in display order.
 *
 * [id] is the stable lowercase value accepted by the `theme` launch extra. The shared presets
 * change appearance dimensions; named themes bring their own palettes, radii and typography.
 */
internal enum class PlaygroundThemePreset(
    val id: String,
    val label: String,
    val description: String,
    val shared: LumenThemePreset = LumenThemePreset.Default,
    val named: LumenNamedTheme? = null
) {
    Lumen("lumen", "Lumen", "Cool neutrals, graphite actions, violet focus, Inter"),
    Classic(
        "classic",
        "Classic",
        "Lumen 5 look: warm paper, teal actions, Montserrat",
        named = LumenNamedThemes.Classic
    ),
    Glass(
        "glass",
        "Glass",
        "Lumen colors with generous corners and glass material",
        shared = LumenThemePreset.Glass
    ),
    Paper("paper", "Paper", "Warm ivory, burgundy actions, serif headings", named = LumenNamedThemes.Paper),
    Luminous(
        "luminous",
        "Luminous",
        "Cyan-teal actions, Manrope, pill buttons, soft shadows",
        named = LumenNamedThemes.Luminous
    ),
    Voltage(
        "voltage",
        "Voltage",
        "Dense graphite UI, electric indigo, ring outlines",
        named = LumenNamedThemes.Voltage
    ),
    Signal(
        "signal",
        "Signal",
        "Vermilion actions, Bricolage Grotesque, offset shadows",
        named = LumenNamedThemes.Signal
    ),
    Studio(
        "studio",
        "Studio",
        "Dense pro-tool grays, ink actions, blue focus, flat surfaces",
        named = LumenNamedThemes.Studio
    ),
    Aura(
        "aura",
        "Aura",
        "Geist, violet-to-blue gradient actions, glow elevation",
        named = LumenNamedThemes.Aura
    ),
    Santi020k(
        "santi020k",
        "santi020k",
        "Website palette: ink actions, violet emphasis",
        named = LumenNamedThemes.Santi020k
    );

    /** The accessible name of this theme's swatch: its name followed by its description. */
    val accessibilityLabel: String get() = "$label theme. $description"

    companion object {
        /** Resolves a launch or saved theme id, ignoring case and whitespace. Unknown ids use Lumen. */
        fun fromId(id: String?): PlaygroundThemePreset {
            val normalized = id?.trim()?.lowercase(Locale.ROOT).orEmpty()
            if (normalized.isEmpty()) return Lumen
            return entries.firstOrNull { it.id == normalized || it.name.lowercase(Locale.ROOT) == normalized }
                ?: Lumen
        }
    }
}
