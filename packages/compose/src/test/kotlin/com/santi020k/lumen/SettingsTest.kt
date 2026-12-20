package com.santi020k.lumen

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class SettingsTest {
    @Test
    fun onlyOpensWebLinksWithoutCredentials() {
        val url = "https://example.com/docs?lang=es#settings"
        assertEquals(url, settingsWebDestination(url))
        for (invalid in listOf("https://user@example.com", "javascript:bad", "/local", "http://", "https://bad host")) {
            assertNull(settingsWebDestination(invalid))
        }
    }
}
