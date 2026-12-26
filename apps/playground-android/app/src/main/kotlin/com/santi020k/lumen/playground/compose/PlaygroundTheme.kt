package com.santi020k.lumen.playground.compose

import com.santi020k.lumen.LumenColorScheme
import com.santi020k.lumen.LumenNamedTheme
import com.santi020k.lumen.LumenNamedThemes
import com.santi020k.lumen.LumenThemePreset
import java.util.Locale

internal typealias PlaygroundScheme = LumenColorScheme

/** Explicit schemes first, then the system default. */
internal val schemePickerOrder = listOf(PlaygroundScheme.Light, PlaygroundScheme.Dark, PlaygroundScheme.System)

/**
 * The Lumen appearance catalog exposed by the playground, in display order.
 *
 * [id] is the stable lowercase value accepted by the `theme` launch extra. The shared presets
 * change appearance dimensions; named themes bring their own palettes, radii and typography.
 */
internal enum class PlaygroundThemePreset(
    val id: String,
    val label: String,
    val description: String,
    val shared: LumenThemePreset = LumenThemePreset.Default,
    private val resolveNamed: (() -> LumenNamedTheme)? = null
) {
    Lumen("lumen", "Lumen", "Cool neutrals, graphite actions, violet focus, Inter"),
    Classic(
        "classic",
        "Classic",
        "Lumen 5 look: warm paper, teal actions, Montserrat",
        resolveNamed = { LumenNamedThemes.Classic }
    ),
    Glass(
        "glass",
        "Glass",
        "Lumen colors with generous corners and glass material",
        shared = LumenThemePreset.Glass
    ),
    Paper("paper", "Paper", "Warm ivory, burgundy actions, serif headings", resolveNamed = { LumenNamedThemes.Paper }),
    Luminous(
        "luminous",
        "Luminous",
        "Cyan-teal actions, Manrope, pill buttons, soft shadows",
        resolveNamed = { LumenNamedThemes.Luminous }
    ),
    Voltage(
        "voltage",
        "Voltage",
        "Dense graphite UI, electric indigo, ring outlines",
        resolveNamed = { LumenNamedThemes.Voltage }
    ),
    Signal(
        "signal",
        "Signal",
        "Vermilion actions, Bricolage Grotesque, offset shadows",
        resolveNamed = { LumenNamedThemes.Signal }
    ),
    Studio(
        "studio",
        "Studio",
        "Dense pro-tool grays, ink actions, blue focus, flat surfaces",
        resolveNamed = { LumenNamedThemes.Studio }
    ),
    Aura(
        "aura",
        "Aura",
        "Geist, violet-to-blue gradient actions, glow elevation",
        resolveNamed = { LumenNamedThemes.Aura }
    ),
    Dots(
        "dots",
        "Dots",
        "Porcelain or near-black surfaces, orange actions, pill controls",
        resolveNamed = { LumenNamedThemes.Dots }
    ),
    Santi020k(
        "santi020k",
        "santi020k",
        "Website palette: ink actions, violet emphasis",
        resolveNamed = { LumenNamedThemes.Santi020k }
    );

    // Defer the named palettes until the user opens a preset or the theme picker.
    val named: LumenNamedTheme? get() = resolveNamed?.invoke()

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
