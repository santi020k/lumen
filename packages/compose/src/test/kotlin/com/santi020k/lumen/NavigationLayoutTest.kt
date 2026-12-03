package com.santi020k.lumen

import androidx.compose.material3.adaptive.navigationsuite.NavigationSuiteType
import org.junit.Assert.assertEquals
import org.junit.Test

class NavigationLayoutTest {
    @Test
    fun automaticKeepsTheMaterialWindowAndPostureDecision() {
        for (automatic in listOf(NavigationSuiteType.NavigationBar, NavigationSuiteType.NavigationRail)) {
            assertEquals(automatic, resolveLumenNavigationLayout(LumenNavigationLayout.Automatic, automatic))
        }
    }

    @Test
    fun explicitLayoutsOverrideTheAutomaticDecision() {
        assertEquals(
            NavigationSuiteType.NavigationRail,
            resolveLumenNavigationLayout(LumenNavigationLayout.Rail, NavigationSuiteType.NavigationBar)
        )
        assertEquals(
            NavigationSuiteType.NavigationBar,
            resolveLumenNavigationLayout(LumenNavigationLayout.Bar, NavigationSuiteType.NavigationRail)
        )
    }
}
