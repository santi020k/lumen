package com.santi020k.lumen

import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class SettingsTest {
    @Test
    fun workspaceRailStartsAtTheSameOuterWidthAcrossSpacingScales() {
        with(Density(1.3f)) {
            for (scale in listOf(0.5f, 1f, 1.5f)) {
                val inset = (LumenSurfacePadding.Sm.value * scale).roundToPx()
                val innerWidth = 896.dp.roundToPx() - 2 * inset
                assertFalse(lumenWorkspaceHasRailSpace(Constraints(maxWidth = innerWidth - 1), scale))
                assertTrue(lumenWorkspaceHasRailSpace(Constraints(maxWidth = innerWidth), scale))
            }
            assertFalse(lumenWorkspaceHasRailSpace(Constraints(), 1f))
        }
        with(Density(1f, fontScale = 1.5f)) {
            assertFalse(lumenWorkspaceHasRailSpace(Constraints(maxWidth = 1200), 1f))
        }
    }

    @Test
    fun onlyOpensWebLinksWithoutCredentials() {
        val url = "https://example.com/docs?lang=es#settings"
        assertEquals(url, settingsWebDestination(url))
        for (invalid in listOf("https://user@example.com", "javascript:bad", "/local", "http://", "https://bad host")) {
            assertNull(settingsWebDestination(invalid))
        }
    }
}
