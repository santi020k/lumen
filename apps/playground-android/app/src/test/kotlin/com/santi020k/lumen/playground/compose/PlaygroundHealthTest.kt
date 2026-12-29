// cspell:words sobre promedio
package com.santi020k.lumen.playground.compose

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class PlaygroundHealthTest {
    private val catalog = listOf(
        CatalogCategorySummary("Forms", 40),
        CatalogCategorySummary("Data", 30),
        CatalogCategorySummary("AI", 10)
    )

    @Test
    fun summarizesTheCatalog() {
        val summary = catalogHealthSummary(catalog)
        assertEquals(80, summary.total)
        assertEquals(3, summary.categories)
        assertEquals("Forms", summary.largest?.name)
        assertEquals(80.0 / 3, summary.average, 0.0001)
    }

    @Test
    fun comparesTheSelectedCategory() {
        val data = requireNotNull(compareCatalogCategory(catalog, "Data"))
        assertEquals(30, data.count)
        assertEquals(38, data.sharePercent)
        assertEquals(2, data.rank)
        assertEquals(3, data.categories)
        assertEquals(40, data.largestCount)
        assertEquals(30 - 80.0 / 3, data.differenceFromAverage, 0.0001)
        assertNull(compareCatalogCategory(catalog, "Missing"))
        assertNull(compareCatalogCategory(catalog, null))
    }

    @Test
    fun describesTheAverageDifference() {
        assertEquals("3.3 components above average", catalogAverageDifferenceLabel(3.333))
        assertEquals("16.7 components below average", catalogAverageDifferenceLabel(-16.67))
        assertEquals("1.0 component above average", catalogAverageDifferenceLabel(1.0))
        assertEquals("Matches the average", catalogAverageDifferenceLabel(0.01))
        assertEquals("3,3 componentes sobre el promedio", catalogAverageDifferenceLabel(3.333, spanish = true))
    }

    @Test
    fun ranksDescendingAndSharesPlacesForTies() {
        val tied = listOf(
            CatalogCategorySummary("Data", 30),
            CatalogCategorySummary("AI", 10),
            CatalogCategorySummary("Forms", 40),
            CatalogCategorySummary("Actions", 30)
        )
        assertEquals(listOf("Forms", "Actions", "Data", "AI"), catalogRankedCategories(tied).map { it.name })
        assertEquals(listOf(1, 2, 2, 4), catalogRankedCategories(tied).map { catalogCategoryRank(tied, it.componentCount) })
        assertEquals(2, compareCatalogCategory(tied, "Data")?.rank)
        assertEquals(2, compareCatalogCategory(tied, "Actions")?.rank)
        assertEquals(4, compareCatalogCategory(tied, "AI")?.rank)
    }

    @Test
    fun comparesSharesWithOneDecimal() {
        val data = requireNotNull(compareCatalogCategory(catalog, "Data"))
        assertEquals(37.5, data.share, 0.0001)
        assertEquals("37.5%", catalogShareLabel(data.share))
        assertEquals("37,5 %", catalogShareLabel(data.share, spanish = true))
        assertEquals("26.7", catalogDecimal(80.0 / 3))
        assertEquals("26,7", catalogDecimal(80.0 / 3, spanish = true))
        assertEquals(0.0, catalogSharePercent(4, 0), 0.0)
    }

    @Test
    fun handlesAnEmptyCatalog() {
        val summary = catalogHealthSummary(emptyList())
        assertEquals(0, summary.total)
        assertNull(summary.largest)
        assertEquals(0.0, summary.average, 0.0)
    }

    @Test
    fun usesTheLiveCatalog() {
        val live = playgroundSections.map { CatalogCategorySummary(it.title, it.names.size) }
        assertEquals(playgroundSections.sumOf { it.names.size }, catalogHealthSummary(live).total)
        for (section in playgroundSections) {
            assertEquals(section.names.size, compareCatalogCategory(live, section.title)?.count)
        }
    }
}
