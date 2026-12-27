package com.santi020k.lumen.playground.compose

import com.santi020k.lumen.LumenDotDensity
import com.santi020k.lumen.LumenDotTone
import org.junit.Assert.assertEquals
import org.junit.Test

class PlaygroundStudioSeedTest {
    @Test
    fun recipeRoundTripAndEndpoints() {
        for (curve in 0..2) {
            val seed = "ripple|62|3|27|$curve|71|58"
            val recipe = StudioRecipe.parse(seed)
            assertEquals(seed, recipe.seed)
            assertEquals(0f, recipe.progress(0f), 0f)
            assertEquals(1f, recipe.progress(1f), 0f)
        }
        assertEquals("particles|0|3|100|2|45|35", StudioRecipe.parse("unknown|-10|6|200|9").seed)
    }

    @Test
    fun joinsFieldsWithPipesAndOmitsTrailingEmptyFields() {
        assertEquals("ripple|40|2", studioSeed("ripple", 40, 2))
        assertEquals("confetti", studioSeed("confetti"))
        assertEquals("|55", studioSeed(amount = 55))
        assertEquals("||3", studioSeed(tone = 3))
        assertEquals("", studioSeed())
    }

    @Test
    fun clampsValuesAndDropsUnknownEffects() {
        assertEquals("parallax|100|3", studioSeed(" Parallax ", 140, 9))
        assertEquals("|0|0", studioSeed("glitter", -5, -1))
    }

    @Test
    fun mapsStudioSettingsToSeeds() {
        assertEquals("particles|90|0", dotsStudioSeed(LumenDotDensity.High, LumenDotTone.Brand))
        assertEquals("particles|60|1", dotsStudioSeed(LumenDotDensity.Medium, LumenDotTone.Accent))
        assertEquals("morph|78|1", motionStudioSeed(78f, reduced = false))
        assertEquals("morph|78|0", motionStudioSeed(78f, reduced = true))
        assertEquals("liquid|63|2", photosStudioSeed(saturation = 1.25f, warmth = 0.3f))
        assertEquals("liquid|0|0", photosStudioSeed(saturation = 0f, warmth = -1f))
        assertEquals("spectrum|64|0", dataStudioSeed(64f))
        assertEquals("spectrum|90|2", dataStudioSeed(90f))
    }
}
