package com.santi020k.lumen.playground.compose

import org.junit.Assert.assertEquals
import org.junit.Test

class PlaygroundComponentSectionTest {
    @Test
    fun acceptsSectionNamesAndFallsBackToAppUi() {
        assertEquals(PlaygroundComponentSection.Wearables, PlaygroundComponentSection.fromLaunchValue(" Wearables "))
        assertEquals(PlaygroundComponentSection.Wearables, PlaygroundComponentSection.fromLaunchValue("WEARABLES"))
        assertEquals(PlaygroundComponentSection.AppUI, PlaygroundComponentSection.fromLaunchValue("App UI"))
        assertEquals(PlaygroundComponentSection.AppUI, PlaygroundComponentSection.fromLaunchValue("app-ui"))
        assertEquals(PlaygroundComponentSection.AppUI, PlaygroundComponentSection.fromLaunchValue(""))
        assertEquals(PlaygroundComponentSection.AppUI, PlaygroundComponentSection.fromLaunchValue("unknown"))
    }
}
