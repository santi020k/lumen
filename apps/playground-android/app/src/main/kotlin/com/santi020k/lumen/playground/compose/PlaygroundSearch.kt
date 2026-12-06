package com.santi020k.lumen.playground.compose

internal fun normalizeComponentQuery(value: String): String =
    value.lowercase().filterNot { it.isWhitespace() || it == '-' || it == '_' }

internal fun matchesComponentQuery(name: String, query: String, exact: Boolean = false): Boolean {
    val needle = normalizeComponentQuery(query)
    val label = normalizeComponentQuery(name)
    return needle.isEmpty() || if (exact) label == needle else label.contains(needle)
}

internal const val ALL_CATEGORIES = "All"

/** Resolves a requested discovery category, falling back to the complete catalog. */
internal fun resolveCatalogCategory(category: String?): String {
    val requested = category?.trim().orEmpty()
    return playgroundSections.firstOrNull { it.title.equals(requested, ignoreCase = true) }?.title ?: ALL_CATEGORIES
}
