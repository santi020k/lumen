package com.santi020k.lumen

import androidx.compose.runtime.Immutable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/**
 * How [LumenCheckbox] draws its box. [Solid] is the default. Every appearance gives the enabled
 * empty box a muted-ink edge to distinguish it from divider lines.
 */
enum class LumenCheckboxAppearance {
    /** A brand-solid box with an on-brand check, the default. */
    Solid,

    /** A brand-soft box with a brand edge and check. */
    Tinted,

    /** A clear box with a brand-solid edge and check. */
    Outlined,

    /** The solid box in a tighter row with a regular-weight label. */
    Compact
}

/** How [LumenRadioGroup] draws each option. [Ring] is the original look. */
enum class LumenRadioAppearance {
    /** A leading brand ring with a dot, the default. */
    Ring,

    /** A leading brand-solid disc with an on-brand dot. */
    Solid,

    /** The ring after the label, at the row's end. */
    Trailing,

    /** A framed row for each option; the selected row takes a brand-soft tint. */
    Row
}

/** How [LumenTabs] draws its tab list. [Track] is the original look. */
enum class LumenTabsAppearance {
    /** Tabs on a muted track; the selected tab lifts on the surface color, the default. */
    Track,

    /** Tabs over a hairline; the selected tab takes a brand underline. */
    Underline,

    /** Separate rounded tabs; the selected one is a brand-solid pill. */
    Pill
}

/** How [LumenSegmentedControl] draws its track. [Standard] is the original look. */
enum class LumenSegmentedControlAppearance {
    /** A track that hugs its segments unless given a fixed width, the default. */
    Standard,

    /** A shorter track with tighter segments and 13 sp labels; hit slots stay 48 dp. */
    Compact,

    /** A track whose segments always share the available width equally. */
    Fill,

    /** Segments that show the option's icon; the label stays the accessible name. */
    Icons
}

/** How [LumenToggle] draws its switch. [Standard] is the original look. */
enum class LumenToggleAppearance {
    /** Material's full-size switch beside a semibold label, the default. */
    Standard,

    /** A three-quarter switch beside a regular-weight label; the row stays 48 dp tall. */
    Compact,

    /** The full-size switch with a check or x on its thumb. */
    Icon
}

/** How [LumenToggleGroup] draws its buttons. [Connected] is the original look. */
enum class LumenToggleGroupAppearance {
    /** Buttons framed together in one surface box, the default. */
    Connected,

    /** Unframed buttons, each with its own hairline edge. */
    Separated,

    /** Unframed, fully rounded buttons, each with its own hairline edge. */
    Pill
}

/** How [LumenSlider] draws its track. [Continuous] is the original look. */
enum class LumenSliderAppearance {
    /** A plain track; ticks show for ten or fewer step intervals, the default. */
    Continuous,

    /** Larger dots mark each step, for up to twenty intervals. */
    Stepped,

    /** The value label rides in a bubble above the thumb instead of beside the heading. */
    Labeled
}

/** How [LumenRating] draws its scale. [Stars] is the original look. */
enum class LumenRatingAppearance {
    /** Solid stars in the warning hue, the default. */
    Stars,

    /** Solid hearts in the danger hue. */
    Hearts,

    /** Numbered chips; scored chips fill brand solid. */
    Numbers
}

/**
 * How [LumenTextField] draws its field, through the shared [LumenFieldVariant] looks. Focused and
 * invalid fields still show their full frame.
 */
enum class LumenTextFieldAppearance {
    /** The framed field, or the enclosing [LumenFormAppearance] look, the default. */
    Outlined,

    /** [LumenFieldVariant.Filled]: a tint with a bottom line. */
    Filled,

    /** [LumenFieldVariant.Underline]: only a bottom line. */
    Minimal
}

/** A toggle button's edge: pressed buttons take a brand edge, and unframed buttons keep a hairline at rest. */
internal fun lumenToggleButtonBorder(colors: LumenColorPalette, appearance: LumenToggleGroupAppearance, active: Boolean): Color =
    when {
        active -> colors.brand.copy(alpha = 0.28f)
        appearance == LumenToggleGroupAppearance.Connected -> Color.Transparent
        else -> colors.line
    }

/** The segment measurements for one appearance. */
@Immutable
internal data class LumenSegmentedMetrics(
    val hitInset: Dp,
    val horizontalPadding: Dp,
    val verticalPadding: Dp,
    val fontSize: TextUnit,
    val lineHeight: TextUnit
)

internal val LumenSegmentedIconSize: Dp = 18.dp

internal fun lumenSegmentedMetrics(appearance: LumenSegmentedControlAppearance): LumenSegmentedMetrics =
    when (appearance) {
        LumenSegmentedControlAppearance.Compact ->
            LumenSegmentedMetrics(LumenSpacing.Sm, 10.dp, 2.dp, 13.sp, 18.sp)
        LumenSegmentedControlAppearance.Icons ->
            LumenSegmentedMetrics(LumenSpacing.Xs, LumenSpacing.Md, 6.dp, 14.sp, 21.sp)
        LumenSegmentedControlAppearance.Standard, LumenSegmentedControlAppearance.Fill ->
            LumenSegmentedMetrics(LumenSpacing.Xs, 14.dp, 6.dp, 14.sp, 21.sp)
    }

/** The colors of a checkbox box for one appearance; disabled colors fade these. */
@Immutable
internal data class LumenCheckboxPaint(
    val checkedBox: Color,
    val checkedBorder: Color,
    val checkmark: Color,
    val uncheckedBorder: Color
)

internal fun lumenCheckboxPaint(colors: LumenColorPalette, appearance: LumenCheckboxAppearance): LumenCheckboxPaint =
    when (appearance) {
        LumenCheckboxAppearance.Solid ->
            LumenCheckboxPaint(colors.brandSolid, colors.brandSolid, colors.onBrand, colors.inkMuted)
        LumenCheckboxAppearance.Compact ->
            LumenCheckboxPaint(colors.brandSolid, colors.brandSolid, colors.onBrand, colors.inkMuted)
        LumenCheckboxAppearance.Tinted ->
            LumenCheckboxPaint(colors.brandSoft, colors.brand, colors.brand, colors.inkMuted)
        LumenCheckboxAppearance.Outlined ->
            LumenCheckboxPaint(Color.Transparent, colors.brandSolid, colors.brandSolid, colors.inkMuted)
    }

/** The opacity a disabled checkbox or radio mark keeps. */
internal const val LumenSelectionMarkDisabledAlpha: Float = 0.52f

/** The colors of a radio mark for one appearance. */
@Immutable
internal data class LumenRadioPaint(val selected: Color, val unselected: Color, val dot: Color)

/** Every appearance draws the enabled empty ring in muted ink, so it stands out at 3:1 or more. */
internal fun lumenRadioPaint(colors: LumenColorPalette, appearance: LumenRadioAppearance): LumenRadioPaint =
    when (appearance) {
        LumenRadioAppearance.Ring -> LumenRadioPaint(colors.brandSolid, colors.inkMuted, colors.brandSolid)
        LumenRadioAppearance.Solid -> LumenRadioPaint(colors.brandSolid, colors.inkMuted, colors.onBrand)
        LumenRadioAppearance.Trailing, LumenRadioAppearance.Row ->
            LumenRadioPaint(colors.brandSolid, colors.inkMuted, colors.brandSolid)
    }

/** The fill and border of a [LumenRadioAppearance.Row] option. */
@Immutable
internal data class LumenRadioRowPaint(val fill: Color, val border: Color)

internal fun lumenRadioRowPaint(colors: LumenColorPalette, selected: Boolean): LumenRadioRowPaint =
    if (selected) {
        LumenRadioRowPaint(colors.brandSoft, colors.brand.copy(alpha = 0.28f))
    } else {
        LumenRadioRowPaint(Color.Transparent, colors.line)
    }

/** The fill, label and indicator colors of one tab. */
@Immutable
internal data class LumenTabPaint(val fill: Color, val text: Color, val indicator: Color)

internal fun lumenTabPaint(
    colors: LumenColorPalette,
    appearance: LumenTabsAppearance,
    selected: Boolean,
    pressed: Boolean = false
): LumenTabPaint {
    val restingText = if (pressed) colors.ink else colors.inkSoft
    return when (appearance) {
        LumenTabsAppearance.Track -> LumenTabPaint(
            fill = if (selected) colors.surface else Color.Transparent,
            text = if (selected) colors.ink else restingText,
            indicator = Color.Transparent
        )
        LumenTabsAppearance.Underline -> LumenTabPaint(
            fill = Color.Transparent,
            text = if (selected) colors.ink else restingText,
            indicator = if (selected) colors.brand else Color.Transparent
        )
        LumenTabsAppearance.Pill -> LumenTabPaint(
            fill = if (selected) colors.brandSolid else Color.Transparent,
            text = if (selected) colors.onBrand else restingText,
            indicator = Color.Transparent
        )
    }
}
