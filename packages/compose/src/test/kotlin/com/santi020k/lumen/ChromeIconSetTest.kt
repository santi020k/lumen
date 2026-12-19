package com.santi020k.lumen

import java.io.File
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

/**
 * The foundation draws its own controls from a small internal icon set, so an app that takes no
 * icon from lumen-compose-icons ships none of the catalog. Gradle runs unit tests from the module
 * directory.
 */
class ChromeIconSetTest {
    private val sources = File("src/main/kotlin")
    private val drawables = File("src/main/res/drawable")
    private val chromeSource = File(sources, "com/santi020k/lumen/LumenChromeIcons.generated.kt")
    private val drawableReference = Regex("""R\.drawable\.(\w+)""")

    @Test
    fun onlyTheChromeSetReferencesDrawables() {
        assertTrue("Run the unit tests from packages/compose", chromeSource.isFile)

        val outside = sources.walkTopDown()
            .filter { it.isFile && it.extension == "kt" && it != chromeSource }
            .filter { drawableReference.containsMatchIn(it.readText()) }
            .map { it.name }
            .toList()

        assertEquals("Draw foundation icons through LumenChromeIcons", emptyList<String>(), outside)
    }

    @Test
    fun theChromeSetShipsExactlyTheDrawablesItReferences() {
        val referenced = drawableReference.findAll(chromeSource.readText()).map { it.groupValues[1] }.toSet()
        val shipped = drawables.listFiles().orEmpty().map { it.nameWithoutExtension }.toSet()

        assertTrue(referenced.all { it.startsWith("lumen_chrome_") })
        assertEquals(referenced, shipped)
        assertTrue("The chrome set should stay small", referenced.size <= 48)
    }
}
