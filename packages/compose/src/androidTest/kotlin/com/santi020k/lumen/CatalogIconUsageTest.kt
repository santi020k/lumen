package com.santi020k.lumen

import androidx.activity.ComponentActivity
import androidx.compose.material3.LocalContentColor
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.test.assertHasClickAction
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

class CatalogIconUsageTest {
    @get:Rule
    val rule = createAndroidComposeRule<ComponentActivity>()

    @Test
    fun catalogNavigationItemsRenderLabelsAndDispatchSelection() {
        val selected = mutableStateOf("home")
        var reselected = ""

        rule.setContent {
            LumenTheme {
                LumenNavigationBar(
                    items = listOf(
                        lumenNavigationItem("home", "Home", LumenChromeIcons.Globe),
                        lumenNavigationItem(
                            "updates",
                            "Updates",
                            LumenChromeIcons.Circle,
                            selectedIconName = LumenChromeIcons.CircleCheck,
                            badge = LumenNavigationBadge.count(3)
                        ),
                        lumenNavigationItem("settings", "Settings", LumenChromeIcons.Sun, enabled = false)
                    ),
                    selectedValue = selected.value,
                    onValueChange = { selected.value = it },
                    onReselect = { reselected = it }
                )
            }
        }

        rule.onNodeWithText("Updates").performClick()
        rule.runOnIdle { assertEquals("updates", selected.value) }
        rule.onNodeWithText("Updates").performClick()
        rule.runOnIdle { assertEquals("updates", reselected) }
        rule.onNodeWithText("Settings").performClick()
        rule.runOnIdle { assertEquals("updates", selected.value) }
        rule.onNodeWithContentDescription("3 new items", useUnmergedTree = true).assertExists()
    }

    @Test
    fun catalogNavigationItemKeepsTheModelValuesAndDefaultsTheSelectedIcon() {
        lateinit var item: LumenNavigationItem<String>
        lateinit var distinct: LumenNavigationItem<String>

        rule.setContent {
            LumenTheme {
                item = lumenNavigationItem("home", "Home", LumenChromeIcons.Globe)
                distinct = lumenNavigationItem("home", "Home", LumenChromeIcons.Globe, selectedIconName = LumenChromeIcons.Check)
            }
        }

        rule.runOnIdle {
            assertEquals("home", item.value)
            assertEquals("Home", item.label)
            assertEquals(item.icon, item.selectedIcon)
            assertEquals(null, item.badge)
            assertTrue(item.enabled)
            assertTrue(distinct.icon != distinct.selectedIcon)
        }
    }

    @Test
    fun catalogFloatingActionButtonIsANamedAction() {
        var clicks = 0

        rule.setContent {
            LumenTheme {
                LumenFloatingActionButton(
                    name = LumenChromeIcons.Plus,
                    contentDescription = "Create component",
                    onClick = { clicks += 1 },
                    size = LumenFloatingActionButtonSize.Small
                )
            }
        }

        rule.onNodeWithContentDescription("Create component").assertHasClickAction().performClick()
        rule.runOnIdle { assertEquals(1, clicks) }
    }

    @Test
    fun menuItemsShowCatalogIconsAndKeepTheirActions() {
        var action = ""

        rule.setContent {
            LumenTheme {
                LumenMenu(
                    expanded = true,
                    onDismissRequest = {},
                    items = listOf(
                        LumenMenuItem("Duplicate", leadingIconName = LumenChromeIcons.Copy) { action = "duplicate" },
                        LumenMenuItem("Delete", destructive = true, leadingIconName = LumenChromeIcons.X) {
                            action = "delete"
                        }
                    )
                )
            }
        }

        rule.onNodeWithText("Duplicate").performClick()
        rule.runOnIdle { assertEquals("duplicate", action) }
    }

    @Test
    fun catalogIconPainterHasTheCatalogIntrinsicSize() {
        var size = Size.Unspecified
        var expected = 0f

        rule.setContent {
            expected = with(LocalDensity.current) { LumenIconSize.Lg.dimension.toPx() }
            size = lumenIconPainter(LumenChromeIcons.Search).intrinsicSize
        }

        rule.runOnIdle {
            assertEquals(expected, size.width, 0.5f)
            assertEquals(expected, size.height, 0.5f)
        }
    }

    @Test
    fun customTimelineDotsLetLumenContentInheritTheBrandColor() {
        var inherits = false
        var contentColor = Color.Unspecified
        var brand = Color.Unspecified

        rule.setContent {
            LumenTheme {
                brand = LocalLumenTheme.current.colors.brand
                LumenTimeline("History") {
                    LumenTimelineItem(isLast = true, dot = {
                        inherits = LocalLumenControlInheritsContentColor.current
                        contentColor = LocalContentColor.current
                        LumenIcon(LumenChromeIcons.Check, size = LumenIconSize.Sm)
                    }) {
                        LumenText("Released")
                    }
                }
            }
        }

        rule.runOnIdle {
            assertTrue(inherits)
            assertEquals(brand, contentColor)
        }
    }

    @Test
    fun settingsRowGraphicsTakeSoftInkLikeTheWeb() {
        var inherits = false
        var contentColor = Color.Unspecified
        var inkSoft = Color.Unspecified

        rule.setContent {
            LumenTheme {
                inkSoft = LocalLumenTheme.current.colors.inkSoft
                LumenSettingsRow(title = "Reduce decorative motion", graphic = {
                    inherits = LocalLumenControlInheritsContentColor.current
                    contentColor = LocalContentColor.current
                    LumenIcon(LumenChromeIcons.EyeOff)
                }) {}
            }
        }

        rule.runOnIdle {
            assertTrue(inherits)
            assertEquals(inkSoft, contentColor)
        }
    }

    @Test
    fun selectedMediaThumbnailShowsTheLabelWithoutATextCheckMark() {
        rule.setContent {
            LumenTheme {
                LumenMediaThumbnail(label = "Harbor photo", selected = true, onSelectionChange = {}) {}
            }
        }

        rule.onNodeWithContentDescription("Harbor photo").assertExists()
        rule.onNodeWithText("✓ Harbor photo", useUnmergedTree = true).assertDoesNotExist()
        rule.onNodeWithText("Harbor photo", useUnmergedTree = true).assertExists()
    }
}
