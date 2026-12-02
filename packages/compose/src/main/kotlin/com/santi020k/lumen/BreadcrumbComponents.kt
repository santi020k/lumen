package com.santi020k.lumen

import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.sizeIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

@Immutable
data class LumenBreadcrumbItem(val id: String, val label: String, val enabled: Boolean = true)

internal fun lumenBreadcrumbHasValidIds(items: List<LumenBreadcrumbItem>): Boolean {
    val ids = mutableSetOf<String>()
    return items.all { it.id.isNotBlank() && ids.add(it.id) }
}

/** Web breadcrumb separator: a 10 dp chevron at 70 % of the muted ink with 11 dp on each side. */
internal val LumenBreadcrumbSeparatorSize: Dp = 10.dp
internal val LumenBreadcrumbSeparatorMargin: Dp = 11.dp
internal const val LumenBreadcrumbSeparatorOpacity: Float = 0.7f

@Composable
fun LumenBreadcrumb(
    label: String,
    items: List<LumenBreadcrumbItem>,
    onNavigate: (String) -> Unit,
    modifier: Modifier = Modifier,
    currentLabel: String = "Current",
    enabled: Boolean = true
) {
    val colors = LocalLumenTheme.current.colors
    val mirrored = lumenIsRtl()
    Row(
        modifier.horizontalScroll(rememberScrollState()).semantics { contentDescription = label },
        verticalAlignment = Alignment.CenterVertically
    ) {
        (if (lumenBreadcrumbHasValidIds(items)) items else emptyList()).forEachIndexed { index, item ->
            key(item.id) {
                if (index > 0) {
                    LumenGlyph(
                        name = LumenIconName.ChevronRight,
                        size = LumenBreadcrumbSeparatorSize,
                        tint = colors.inkMuted,
                        modifier = Modifier
                            .padding(horizontal = LumenBreadcrumbSeparatorMargin)
                            .alpha(LumenBreadcrumbSeparatorOpacity)
                            .clearAndSetSemantics {},
                        mirrored = mirrored
                    )
                }
                if (index == items.lastIndex) {
                    Text(
                        item.label,
                        color = colors.ink,
                        style = lumenTextStyle(14.sp, LumenTypography.SemiboldWeight),
                        modifier = Modifier.semantics {
                            selected = true
                            stateDescription = currentLabel
                        }
                    )
                } else {
                    val active = enabled && item.enabled
                    val interaction = remember { MutableInteractionSource() }
                    val pressed by interaction.collectIsPressedAsState()
                    val focused by interaction.collectIsFocusedAsState()
                    val shape = lumenScopedShape(LumenSurfaceRadius.Sm)
                    // The link keeps a 48 dp hit slot around text that sits flush with its separators.
                    Box(
                        Modifier
                            .sizeIn(minWidth = LumenMinTouchTarget, minHeight = LumenMinTouchTarget)
                            .clickable(
                                interactionSource = interaction,
                                indication = null,
                                enabled = active,
                                role = Role.Button
                            ) {
                                if (active) onNavigate(item.id)
                            },
                        contentAlignment = Alignment.Center
                    ) {
                        Text(
                            item.label,
                            color = if (pressed && active) colors.brand else colors.inkSoft,
                            style = lumenTextStyle(14.sp, LumenTypography.MediumWeight).copy(
                                textDecoration = if (pressed && active) TextDecoration.Underline else null
                            ),
                            modifier = Modifier.lumenFocusRing(focused, colors.brand, shape)
                        )
                    }
                }
            }
        }
    }
}
