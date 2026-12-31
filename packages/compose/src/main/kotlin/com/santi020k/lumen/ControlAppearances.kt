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
    Compact,

    /** A brand-solid box with softer, more rounded corners. */
    Rounded,

    /** A brand-solid circle, for opt-in lists that read as selection rather than confirmation. */
    Circular,

    /** A framed, selectable card; the checked card takes a brand-soft tint and a brand edge. */
    Card,

    /** A descriptive row: the label and description lead and the box sits at the row's end. */
    Descriptive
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
    Row,

    /** Framed tiles that wrap side by side; the ring sits at each tile's top end. */
    Tile,

    /** Framed tiles led by the option's icon; the label stays the accessible name. */
    Icon,

    /** Ring options laid out in one wrapping line instead of a column. */
    Horizontal
}

/** How [LumenTabs] draws its tab list. [Track] is the original look. */
enum class LumenTabsAppearance {
    /** Tabs on a muted track; the selected tab lifts on the surface color, the default. */
    Track,

    /** Tabs over a hairline; the selected tab takes a brand underline. */
    Underline,

    /** Separate rounded tabs; the selected one is a soft brand pill with a brand edge. */
    Pill
}

/**
 * What each tab shows beside the [LumenTabsAppearance]. [icons] and [badges] are keyed by option
 * value. With [iconOnly], a tab that has an icon hides its label, which stays its accessible name.
 * A [badges] entry adds a short count or status after the label and is read with it. [fullWidth]
 * shares the available width equally between the tabs instead of scrolling.
 */
@Immutable
data class LumenTabsStyle(
    val appearance: LumenTabsAppearance = LumenTabsAppearance.Track,
    val icons: Map<String, LumenIconResource> = emptyMap(),
    val iconOnly: Boolean = false,
    val badges: Map<String, String> = emptyMap(),
    val fullWidth: Boolean = false
)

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
        LumenCheckboxAppearance.Solid, LumenCheckboxAppearance.Compact, LumenCheckboxAppearance.Rounded,
        LumenCheckboxAppearance.Circular, LumenCheckboxAppearance.Card, LumenCheckboxAppearance.Descriptive ->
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

/**
 * Every appearance draws the enabled empty ring in soft ink, a step stronger than the muted ink of
 * empty checkboxes, so an unselected ring reads as a control rather than a divider.
 */
internal fun lumenRadioPaint(colors: LumenColorPalette, appearance: LumenRadioAppearance): LumenRadioPaint =
    when (appearance) {
        LumenRadioAppearance.Solid -> LumenRadioPaint(colors.brandSolid, colors.inkSoft, colors.onBrand)
        LumenRadioAppearance.Ring, LumenRadioAppearance.Trailing, LumenRadioAppearance.Row, LumenRadioAppearance.Tile,
        LumenRadioAppearance.Icon, LumenRadioAppearance.Horizontal ->
            LumenRadioPaint(colors.brandSolid, colors.inkSoft, colors.brandSolid)
    }

/** Whether [appearance] frames each option as a row, a tile or a card. */
internal fun lumenRadioIsFramed(appearance: LumenRadioAppearance): Boolean = when (appearance) {
    LumenRadioAppearance.Row, LumenRadioAppearance.Tile, LumenRadioAppearance.Icon -> true
    LumenRadioAppearance.Ring, LumenRadioAppearance.Solid, LumenRadioAppearance.Trailing, LumenRadioAppearance.Horizontal -> false
}

/** Whether [appearance] lays its options out side by side in a wrapping line. */
internal fun lumenRadioIsWrapping(appearance: LumenRadioAppearance): Boolean = when (appearance) {
    LumenRadioAppearance.Tile, LumenRadioAppearance.Icon, LumenRadioAppearance.Horizontal -> true
    LumenRadioAppearance.Ring, LumenRadioAppearance.Solid, LumenRadioAppearance.Trailing, LumenRadioAppearance.Row -> false
}

/** The narrowest a wrapping radio tile gets before the line wraps. */
internal val LumenRadioTileMinWidth: Dp = 136.dp

/** The fill and border of a framed radio option, and of a [LumenCheckboxAppearance.Card]. */
@Immutable
internal data class LumenRadioRowPaint(val fill: Color, val border: Color)

internal fun lumenRadioRowPaint(colors: LumenColorPalette, selected: Boolean): LumenRadioRowPaint =
    if (selected) {
        LumenRadioRowPaint(colors.brandSoft, colors.brand.copy(alpha = 0.28f))
    } else {
        LumenRadioRowPaint(Color.Transparent, colors.line)
    }

/** The corner shape family of a hand-drawn checkbox box; Material draws the other appearances. */
internal enum class LumenCheckboxShape { Square, Rounded, Circle }

internal fun lumenCheckboxShape(appearance: LumenCheckboxAppearance): LumenCheckboxShape = when (appearance) {
    LumenCheckboxAppearance.Rounded -> LumenCheckboxShape.Rounded
    LumenCheckboxAppearance.Circular -> LumenCheckboxShape.Circle
    LumenCheckboxAppearance.Solid, LumenCheckboxAppearance.Tinted, LumenCheckboxAppearance.Outlined,
    LumenCheckboxAppearance.Compact, LumenCheckboxAppearance.Card, LumenCheckboxAppearance.Descriptive -> LumenCheckboxShape.Square
}

/** The fill, label and indicator colors of one tab; [border] frames only the selected pill. */
@Immutable
internal data class LumenTabPaint(val fill: Color, val text: Color, val indicator: Color, val border: Color = Color.Transparent)

/** The alpha of the brand edge around a selected pill tab, as on selected radio rows. */
internal const val LumenTabPillBorderAlpha: Float = 0.28f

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
        // A soft pill keeps the selected tab calm beside the panel; brand on brand-soft is the selected list text.
        LumenTabsAppearance.Pill -> LumenTabPaint(
            fill = if (selected) colors.brandSoft else Color.Transparent,
            text = if (selected) colors.brand else restingText,
            indicator = Color.Transparent,
            border = if (selected) colors.brand.copy(alpha = LumenTabPillBorderAlpha) else Color.Transparent
        )
    }
}

/** Whether a tab shows its label: icon-only tabs hide it only when they have an icon to show. */
internal fun lumenTabShowsLabel(style: LumenTabsStyle, value: String): Boolean =
    !style.iconOnly || style.icons[value] == null

/** The tab list's spoken name for one tab: the label, then its badge when there is one. */
internal fun lumenTabAccessibleName(label: String, badge: String?): String =
    if (badge.isNullOrBlank()) label else "$label, $badge"

/** Which edges of a scrolling tab list fade, telling the reader that more tabs sit past them. */
@Immutable
internal data class LumenOverflowCue(val start: Boolean, val end: Boolean)

internal fun lumenOverflowCue(canScrollBackward: Boolean, canScrollForward: Boolean): LumenOverflowCue =
    LumenOverflowCue(start = canScrollBackward, end = canScrollForward)

/** The width of the fade at an overflowing tab list's edge. */
internal val LumenOverflowCueWidth: Dp = 24.dp

/** Whether [appearance] scores every mark up to the value, or only the chosen one. */
internal fun lumenRatingIsActive(appearance: LumenRatingAppearance, option: Int, score: Int): Boolean =
    when (appearance) {
        // A numbered scale names one value, so only the chosen number fills.
        LumenRatingAppearance.Numbers -> option == score
        LumenRatingAppearance.Stars, LumenRatingAppearance.Hearts -> option <= score
    }
