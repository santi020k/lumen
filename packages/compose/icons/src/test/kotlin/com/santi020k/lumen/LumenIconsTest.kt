package com.santi020k.lumen

import com.santi020k.lumen.icons.R
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

@OptIn(LumenIconCatalogApi::class)
class LumenIconsTest {
    @Test
    fun sharedIconCatalogHasStableUniqueNames() {
        val names = LumenIconCatalog.names

        assertEquals(2_723, names.size)
        assertEquals(names.size, names.toSet().size)
        assertEquals(names.sorted(), names)
        assertEquals(572, names.count { it.startsWith("brand:") })
        assertTrue(names.containsAll(listOf("square-bookmark", "trash", "bangladeshi-taka", "layout-grid-circles")))
        assertTrue(names.containsAll(listOf("letters", "printer-3d", "search", "settings", "brand:github")))
        assertTrue(names.none { it in setOf("album", "trash-2", "triangle-alert", "brand:x") })
    }

    @Test
    fun directReferencesPointAtTheirCatalogDrawables() {
        assertEquals(R.drawable.lumen_icon_search, LumenIcons.Search.id)
        assertEquals(R.drawable.lumen_icon_brand_github, LumenIcons.BrandGithub.id)
        assertEquals(LumenIconResource(R.drawable.lumen_icon_printer_3d), LumenIcons.Printer3d)
    }

    @Test
    fun catalogLookupResolvesEveryNameAndNothingElse() {
        val resources = LumenIconCatalog.names.map { name ->
            requireNotNull(LumenIconCatalog.resource(name)) { "$name has no drawable" }
        }

        assertEquals(resources.size, resources.toSet().size)
        assertEquals(LumenIcons.Search, LumenIconCatalog.resource("search"))
        assertEquals(LumenIcons.BrandGithub, LumenIconCatalog.resource("brand:github"))
        assertNull(LumenIconCatalog.resource("trash-2"))
        assertNull(LumenIconCatalog.resource(""))
        assertNull(LumenIconCatalog.resource("search".repeat(10_000)))
    }
}
