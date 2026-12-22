package com.santi020k.lumen

import androidx.activity.ComponentActivity
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.platform.UriHandler
import androidx.compose.ui.test.assertHasNoClickAction
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

class SettingsInteractionTest {
    @get:Rule val compose = createAndroidComposeRule<ComponentActivity>()

    @Test
    fun settingsPresentVersionAndDelegateToTheHost() {
        val opened = mutableListOf<String>()
        val handler = object : UriHandler {
            override fun openUri(uri: String) { opened.add(uri) }
        }
        compose.setContent {
            CompositionLocalProvider(LocalUriHandler provides handler) {
                LumenScreen {
                    LumenAboutHeader(version = "Version 7 (42)") { LumenText("Example") }
                    LumenSettingsSection(
                        title = "Help",
                        footer = "Opens your browser",
                        rows = listOf(
                            { LumenSettingsLink("Docs", "https://example.com") },
                            { LumenSettingsLink("Unavailable", "javascript:bad") }
                        )
                    )
                }
            }
        }
        compose.onNodeWithText("Version 7 (42)").assertExists()
        compose.onNodeWithText("Opens your browser").assertExists()
        compose.onNodeWithText("Unavailable").assertHasNoClickAction()
        compose.onNodeWithText("Docs").performClick()
        compose.runOnIdle { assertEquals(listOf("https://example.com"), opened) }
    }
}
