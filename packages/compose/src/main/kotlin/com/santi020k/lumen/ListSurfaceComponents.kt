package com.santi020k.lumen

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.platform.LocalLocale
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.text
import androidx.compose.ui.semantics.toggleableState
import androidx.compose.ui.state.ToggleableState
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.DpOffset
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.em
import androidx.compose.ui.unit.isSpecified
import androidx.compose.ui.unit.sp

/** The inset between an option list's frame and its rows, as the web list box. */
internal val LumenListSurfacePadding: Dp = 6.dp

/** The padding of an option row inside its rounded visual. */
internal val LumenListOptionPadding: PaddingValues = PaddingValues(horizontal = LumenSpacing.Md, vertical = 10.dp)

/** The tallest an option list grows before it scrolls. */
internal val LumenListMaxHeight: Dp = 280.dp

/** The gap between a trigger and the popup list it opens. */
internal val LumenListOffset: Dp = 6.dp

/** The size of the check that marks a selected option. */
internal val LumenListCheckSize: Dp = 16.dp

/** How one option row looks: its fill, text, weight, trailing check, and opacity. */
@Immutable
internal data class LumenListOptionStyle(
    val fill: Color,
    val text: Color,
    val weight: Int,
    val showsCheck: Boolean,
    val alpha: Float
)

/**
 * The web option states: a selected option fills brand soft with brand medium text and a trailing
 * check; a highlighted (active or pressed) option fills surface muted; a disabled option keeps its
 * check but loses the selected fill and fades to [LumenControlMetrics.DisabledOpacity].
 */
internal fun lumenListOptionStyle(
    colors: LumenColorPalette,
    selected: Boolean,
    highlighted: Boolean,
    enabled: Boolean
): LumenListOptionStyle = when {
    !enabled -> LumenListOptionStyle(
        Color.Transparent,
        colors.ink,
        LumenTypography.RegularWeight,
        showsCheck = selected,
        alpha = LumenControlMetrics.DisabledOpacity
    )
    selected -> LumenListOptionStyle(colors.brandSoft, colors.brand, LumenTypography.MediumWeight, showsCheck = true, alpha = 1f)
    highlighted -> LumenListOptionStyle(colors.surfaceMuted, colors.ink, LumenTypography.RegularWeight, showsCheck = false, alpha = 1f)
    else -> LumenListOptionStyle(Color.Transparent, colors.ink, LumenTypography.RegularWeight, showsCheck = false, alpha = 1f)
}

/**
 * The hairline of a framed surface: the line mixed toward the surface, as web cards and lists draw
 * it. Named themes with their own elevation keep the full line color.
 */
@Composable
internal fun lumenSurfaceLine(): Color = lumenCardPalette(
    LocalLumenTheme.current.colors,
    LumenCardVariant.Default,
    LocalLumenNamedTheme.current?.elevation,
    LocalLumenNamedTheme.current?.flatCards == true
).border

/** The option list frame: surface fill, mixed hairline, medium radius, and the medium token shadow. */
@Immutable
internal class LumenListSurfaceStyle(
    val shape: Shape,
    val line: Color,
    val lineWidth: Dp,
    val depth: LumenDepth,
    val fill: Color
)

@Composable
internal fun lumenListSurfaceStyle(): LumenListSurfaceStyle = LumenListSurfaceStyle(
    shape = lumenScopedShape(LumenSurfaceRadius.Md),
    line = lumenSurfaceLine(),
    lineWidth = lumenStructuralBorderWidth(LocalLumenNamedTheme.current, 1.dp),
    depth = lumenScopedDepth(LumenShadowLevel.Md),
    fill = LocalLumenTheme.current.colors.surface
)

/** An inline option list surface whose rows stack without dividers. */
@Composable
internal fun LumenListSurface(modifier: Modifier = Modifier, content: @Composable ColumnScope.() -> Unit) {
    val style = lumenListSurfaceStyle()
    Column(
        modifier
            .fillMaxWidth()
            .lumenDepth(style.depth, style.shape)
            .clip(style.shape)
            .background(style.fill)
            .border(style.lineWidth, style.line, style.shape)
            .padding(LumenListSurfacePadding),
        content = content
    )
}

/**
 * An anchored popup option list drawn as the list surface. A popup window clips drawing at its
 * edge, so the frame uses a Material shadow instead of the token drop shadow. [width] matches the
 * anchor when it is known.
 */
@Composable
internal fun LumenListMenu(
    expanded: Boolean,
    onDismissRequest: () -> Unit,
    modifier: Modifier = Modifier,
    width: Dp = Dp.Unspecified,
    content: @Composable ColumnScope.() -> Unit
) {
    val style = lumenListSurfaceStyle()
    LumenOverlayScope {
        DropdownMenu(
            expanded = expanded,
            onDismissRequest = onDismissRequest,
            modifier = modifier
                .then(if (width.isSpecified && width > 0.dp) Modifier.width(width) else Modifier)
                .heightIn(max = LumenListMaxHeight),
            offset = DpOffset(0.dp, LumenListOffset),
            shape = style.shape,
            containerColor = style.fill,
            tonalElevation = 0.dp,
            shadowElevation = LumenElevation.Raised,
            border = BorderStroke(style.lineWidth, style.line)
        ) {
            // The rows inset inside the frame, as the web list box padding.
            Column(Modifier.fillMaxWidth().padding(horizontal = LumenListSurfacePadding)) { content() }
        }
    }
}

/**
 * One option row: start-aligned 14 sp ink text in a radius sm row with 10 × 12 dp padding inside a
 * 48 dp target, surface muted while pressed or [highlighted], brand soft with brand medium text
 * and a trailing check when [selected], faded when disabled. [checkable] rows expose a checkbox
 * role, their checked state, and their label as the accessible name; other rows expose [selected],
 * as a radio button when [radio] is set.
 */
@Composable
internal fun LumenListOption(
    label: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    description: String? = null,
    selected: Boolean = false,
    highlighted: Boolean = false,
    enabled: Boolean = true,
    checkable: Boolean = false,
    radio: Boolean = false
) {
    val colors = LocalLumenTheme.current.colors
    val style = lumenListOptionStyle(colors, selected, highlighted, enabled)
    val semanticsModifier = if (checkable) {
        Modifier.semantics {
            contentDescription = listOfNotNull(label, description).joinToString(", ")
            toggleableState = ToggleableState(selected)
        }
    } else {
        Modifier.semantics { this.selected = selected }
    }

    LumenQuietRow(
        onClick = onClick,
        modifier = modifier.alpha(style.alpha).then(semanticsModifier),
        enabled = enabled,
        selected = selected && enabled,
        highlighted = highlighted,
        role = when {
            checkable -> Role.Checkbox
            radio -> Role.RadioButton
            else -> Role.Button
        },
        visualMinHeight = LumenMinTouchTarget,
        contentPadding = LumenListOptionPadding,
        horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)
    ) {
        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
            Text(
                text = label,
                color = style.text,
                style = lumenTextStyle(14.sp, style.weight, 20.sp),
                textAlign = TextAlign.Start
            )
            if (description != null) {
                Text(
                    text = description,
                    color = colors.inkMuted,
                    style = lumenTextStyle(13.sp, lineHeight = 18.sp),
                    textAlign = TextAlign.Start
                )
            }
        }
        if (style.showsCheck) LumenGlyph(LumenChromeIcons.Check, LumenListCheckSize, colors.brand)
    }
}

/** A section heading inside an option list: 12 sp semibold muted ink, uppercase with light tracking. */
@Composable
internal fun LumenListSectionHeader(text: String, modifier: Modifier = Modifier) {
    Text(
        text = text.uppercase(LocalLocale.current.platformLocale),
        modifier = modifier
            .fillMaxWidth()
            .padding(start = LumenSpacing.Md, end = LumenSpacing.Md, top = LumenSpacing.Sm, bottom = LumenSpacing.Xs)
            .clearAndSetSemantics {
                heading()
                this.text = AnnotatedString(text)
            },
        color = LocalLumenTheme.current.colors.inkMuted,
        style = lumenTextStyle(12.sp, LumenTypography.SemiboldWeight, 16.sp).copy(letterSpacing = 0.04.em)
    )
}

/** An empty or status row inside an option list, announced politely when [announce] is true. */
@Composable
internal fun LumenListStatus(text: String, modifier: Modifier = Modifier, announce: Boolean = true) {
    Text(
        text = text,
        modifier = modifier
            .fillMaxWidth()
            .padding(LumenListOptionPadding)
            .then(if (announce) Modifier.semantics { liveRegion = LiveRegionMode.Polite } else Modifier),
        color = LocalLumenTheme.current.colors.inkMuted,
        style = lumenTextStyle(14.sp, lineHeight = 20.sp)
    )
}
