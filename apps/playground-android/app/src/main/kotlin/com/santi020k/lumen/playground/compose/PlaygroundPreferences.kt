// cspell:words Español
package com.santi020k.lumen.playground.compose

import android.provider.Settings
import androidx.compose.runtime.Composable
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.platform.LocalContext
import java.util.Locale

/** The app-owned copy language. Lumen components keep their own localized defaults. */
internal enum class PlaygroundLanguage(val label: String, val locale: Locale) {
    English("English", Locale.ENGLISH),
    Spanish("Español", Locale.forLanguageTag("es"));

    companion object {
        /** Spanish devices start in Spanish; every other language starts in English. */
        fun fromLocale(locale: Locale): PlaygroundLanguage =
            if (locale.language.equals("es", ignoreCase = true)) Spanish else English
    }
}

internal val LocalPlaygroundLanguage = staticCompositionLocalOf { PlaygroundLanguage.English }

/** True when the user reduced motion in the app or turned animations off in Android settings. */
internal val LocalPlaygroundReducedMotion = compositionLocalOf { false }

/** Picks the copy for the current app language. */
@Composable
@ReadOnlyComposable
internal fun tr(english: String, spanish: String): String =
    if (LocalPlaygroundLanguage.current == PlaygroundLanguage.Spanish) spanish else english

/** Android's Remove animations setting sets the animator duration scale to zero. */
@Composable
internal fun rememberSystemReducedMotion(): Boolean {
    val resolver = LocalContext.current.contentResolver
    return remember(resolver) {
        Settings.Global.getFloat(resolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f) == 0f
    }
}

/** A Home shortcut: a studio page or a catalog category. */
internal sealed interface PlaygroundShortcut {
    val id: String

    data class Studio(val studio: PlaygroundStudio) : PlaygroundShortcut {
        override val id: String get() = "studio:${studio.name}"
    }

    data class Category(val name: String) : PlaygroundShortcut {
        override val id: String get() = "category:$name"
    }

    companion object {
        fun fromId(id: String): PlaygroundShortcut? {
            val value = id.substringAfter(':', missingDelimiterValue = "")
            return when (id.substringBefore(':')) {
                "studio" -> PlaygroundStudio.entries.firstOrNull { it.name == value }?.let { Studio(it) }
                "category" -> playgroundSections.firstOrNull { it.title == value }?.let { Category(it.title) }
                else -> null
            }
        }
    }
}

/**
 * Favorites and recent shortcuts are saved as one string of ids, so they survive configuration
 * changes and process death without a custom saver. Nothing leaves the device.
 */
internal object PlaygroundShortcuts {
    private const val SEPARATOR = '|'
    const val RECENT_LIMIT = 4

    fun decode(saved: String): List<PlaygroundShortcut> =
        saved.split(SEPARATOR).filter { it.isNotBlank() }.mapNotNull(PlaygroundShortcut::fromId).distinct()

    fun contains(saved: String, shortcut: PlaygroundShortcut): Boolean = decode(saved).contains(shortcut)

    fun toggle(saved: String, shortcut: PlaygroundShortcut): String {
        val current = decode(saved)
        val next = if (shortcut in current) current - shortcut else current + shortcut
        return encode(next)
    }

    /** Moves [shortcut] to the front and keeps the most recent [limit] entries. */
    fun pushRecent(saved: String, shortcut: PlaygroundShortcut, limit: Int = RECENT_LIMIT): String =
        encode((listOf(shortcut) + decode(saved).filterNot { it == shortcut }).take(limit))

    private fun encode(shortcuts: List<PlaygroundShortcut>): String = shortcuts.joinToString(SEPARATOR.toString()) { it.id }
}

// Translate display text only. Search, saved selections and deep links use catalog keys.
// cspell:words Todos Fundamentos Acciones Formularios Estados Datos Navegación
@Composable
internal fun catalogCategoryLabel(key: String): String = tr(key, when (key) {
    ALL_CATEGORIES -> "Todos"
    "Foundations" -> "Fundamentos"
    "Actions" -> "Acciones"
    "Forms" -> "Formularios"
    "Feedback" -> "Estados"
    "Data" -> "Datos"
    "AI" -> "IA"
    "Navigation" -> "Navegación"
    else -> key
})
