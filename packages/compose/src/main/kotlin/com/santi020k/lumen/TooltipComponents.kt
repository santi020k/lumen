package com.santi020k.lumen

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.PlainTooltip
import androidx.compose.material3.Text
import androidx.compose.material3.TooltipAnchorPosition
import androidx.compose.material3.TooltipBox
import androidx.compose.material3.TooltipDefaults
import androidx.compose.material3.TooltipState
import androidx.compose.material3.rememberTooltipState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/** Stable Lumen visibility controls backed by Material tooltip state. */
@OptIn(ExperimentalMaterial3Api::class)
class LumenTooltipState internal constructor(internal val nativeState: TooltipState) {
    val isVisible: Boolean get() = nativeState.isVisible
    suspend fun show() { nativeState.show() }
    fun dismiss() { nativeState.dismiss() }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun rememberLumenTooltipState(isPersistent: Boolean = false): LumenTooltipState {
    val nativeState = rememberTooltipState(isPersistent = isPersistent)
    return remember(nativeState) { LumenTooltipState(nativeState) }
}

/** The widest a tooltip grows before its text wraps, as the web's 16 rem. */
internal val LumenTooltipMaxWidth: Dp = 256.dp

/** Added to Material's vertical tooltip padding to reach the web's 6 dp. */
internal val LumenTooltipExtraVerticalPadding: Dp = 2.dp

/** The line height of 12 sp tooltip text, as the web's 1.35. */
internal val LumenTooltipLineHeight: TextUnit = 16.2.sp

/** A tooltip's fill and text colors. */
@Immutable
internal data class LumenTooltipStyle(val fill: Color, val text: Color)

/** Tooltips are inverted, as on the web: an ink fill with canvas text in either scheme. */
internal fun lumenTooltipStyle(colors: LumenColorPalette): LumenTooltipStyle =
    LumenTooltipStyle(fill = colors.ink, text = colors.canvas)

/** Localized help shared by a section's help action and a tooltip on another control. */
@Immutable
data class LumenHelpTopic(
    val label: String,
    val message: String,
    val expandedLabel: String = "Expanded",
    val collapsedLabel: String = "Collapsed"
) {
    init {
        require(label.isNotBlank() && message.isNotBlank())
        require(expandedLabel.isNotBlank() && collapsedLabel.isNotBlank())
    }
}

/** The anchor supplies its own accessible name. The tooltip displays the topic's explanation. */
@Composable
fun LumenTooltip(
    topic: LumenHelpTopic,
    modifier: Modifier = Modifier,
    state: LumenTooltipState = rememberLumenTooltipState(),
    enabled: Boolean = true,
    content: @Composable () -> Unit
) = LumenTooltip(topic.message, modifier, state, enabled, content)

/**
 * Native long-press, pointer, and focus help in a compact inverted bubble: 12 sp medium canvas
 * text on ink, the small radius, and at most [LumenTooltipMaxWidth] wide. The anchor still needs
 * its own accessible name.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun LumenTooltip(
    text: String,
    modifier: Modifier = Modifier,
    state: LumenTooltipState = rememberLumenTooltipState(),
    enabled: Boolean = true,
    content: @Composable () -> Unit
) {
    require(text.isNotBlank()) { "Tooltip text must not be blank." }
    LaunchedEffect(enabled) { if (!enabled) state.dismiss() }
    if (!enabled) {
        Box(modifier = modifier) { content() }
        return
    }
    val style = lumenTooltipStyle(LocalLumenTheme.current.colors)
    val shape = lumenScopedShape(LumenSurfaceRadius.Sm)
    val textStyle = lumenTextStyle(LumenTypography.XsSize, LumenTypography.MediumWeight, LumenTooltipLineHeight)
    TooltipBox(
        positionProvider = TooltipDefaults.rememberTooltipPositionProvider(TooltipAnchorPosition.Above),
        tooltip = {
            // The bubble leaves a toolbar's scope; the anchor [content] keeps it.
            LumenOverlayScope {
                PlainTooltip(
                    maxWidth = LumenTooltipMaxWidth,
                    shape = shape,
                    contentColor = style.text,
                    containerColor = style.fill,
                    tonalElevation = 0.dp,
                    shadowElevation = LumenElevation.Raised
                ) {
                    // Material pads the bubble 8 × 4 dp; the extra 2 dp makes the web's 6 × 8 dp inset.
                    Text(text, modifier = Modifier.padding(vertical = LumenTooltipExtraVerticalPadding), style = textStyle)
                }
            }
        },
        state = state.nativeState,
        modifier = modifier,
        focusable = true,
        enableUserInput = enabled,
        content = content
    )
}
