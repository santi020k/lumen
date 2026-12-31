package com.santi020k.lumen.playground.compose

import org.junit.Assert.assertEquals
import org.junit.Test

class PlaygroundLaunchTest {
    @Test
    fun parsesDestinationsCaseInsensitively() {
        assertEquals(PlaygroundDestination.Home, PlaygroundDestination.fromLaunchValue("home"))
        assertEquals(PlaygroundDestination.Examples, PlaygroundDestination.fromLaunchValue("EXAMPLES"))
        assertEquals(PlaygroundDestination.Components, PlaygroundDestination.fromLaunchValue(" components "))
        assertEquals(PlaygroundDestination.Settings, PlaygroundDestination.fromLaunchValue("Settings"))
        assertEquals(PlaygroundDestination.Create, PlaygroundDestination.fromLaunchValue("create"))
    }

    @Test
    fun acceptsTheVisibleExploreAndLibraryLabels() {
        assertEquals(PlaygroundDestination.Examples, PlaygroundDestination.fromLaunchValue(" Explore "))
        assertEquals(PlaygroundDestination.Components, PlaygroundDestination.fromLaunchValue("LIBRARY"))
    }

    @Test
    fun fallsBackToHomeForMissingOrUnknownDestinations() {
        assertEquals(PlaygroundDestination.Home, PlaygroundDestination.fromLaunchValue(""))
        assertEquals(PlaygroundDestination.Home, PlaygroundDestination.fromLaunchValue("profile"))
    }

    @Test
    fun keepsTheDestinationAndExampleContract() {
        assertEquals(
            listOf("Home", "Examples", "Create", "Components", "Settings"),
            PlaygroundDestination.entries.map { it.name }
        )
        assertEquals(
            listOf("Release", "Health", "Profile"),
            ExamplePattern.entries.take(3).map { it.label }
        )
    }

    @Test
    fun resolvesHomeCategoryShortcutsToCatalogSections() {
        for (section in playgroundSections) {
            assertEquals(section.title, resolveCatalogCategory(section.title))
            assertEquals(section.title, resolveCatalogCategory(" ${section.title.uppercase()} "))
        }
        assertEquals(ALL_CATEGORIES, resolveCatalogCategory(null))
        assertEquals(ALL_CATEGORIES, resolveCatalogCategory(""))
        assertEquals(ALL_CATEGORIES, resolveCatalogCategory("Unknown"))
    }

    @Test
    fun mapsEveryCatalogCategoryToADedicatedIcon() {
        val icons = playgroundSections.map { catalogCategoryIcon(it.title) }
        assertEquals(icons.size, icons.toSet().size)
    }
}
