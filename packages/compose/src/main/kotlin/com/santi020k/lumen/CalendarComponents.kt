// cspell:words tnum
package com.santi020k.lumen

import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectable
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalLocale
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/** The visual size of a day, as on the web calendar; the hit cell around it stays larger. */
internal val LumenCalendarDaySize: Dp = 36.dp

/** The today and event dot diameter, and its inset above the bottom of the day visual. */
internal val LumenCalendarDotSize: Dp = 4.dp
internal val LumenCalendarDotInset: Dp = 3.dp

/** Days outside the selectable range fade like the web's `aria-disabled` cells. */
internal const val LumenCalendarDisabledOpacity: Float = 0.42f

/** The minimum width of the day grid: seven columns at a 44 dp hit width. */
private val LumenCalendarMinGridWidth: Dp = 308.dp

/** How one day cell draws: its fill, numeral color and weight, optional dots, and opacity. */
@Immutable
internal data class LumenCalendarDayStyle(
    val fill: Color,
    val text: Color,
    val weight: Int,
    val todayDot: Color?,
    val eventDot: Color?,
    val alpha: Float
)

/**
 * Resolves a day cell like the web calendar. Selection wins over the pressed fill; today keeps ink
 * and a semibold numeral even outside the month; a selected day turns its dots on-brand; and a
 * disabled day fades without losing its other state.
 */
internal fun lumenCalendarDayStyle(
    colors: LumenColorPalette,
    selected: Boolean,
    today: Boolean,
    outside: Boolean,
    disabled: Boolean,
    pressed: Boolean,
    hasEvents: Boolean
): LumenCalendarDayStyle = LumenCalendarDayStyle(
    fill = when {
        selected -> colors.brandSolid
        pressed && !disabled -> colors.surfaceMuted
        else -> Color.Transparent
    },
    text = when {
        selected -> colors.onBrand
        outside && !today -> colors.inkMuted
        else -> colors.ink
    },
    weight = if (selected || today) LumenTypography.SemiboldWeight else LumenTypography.RegularWeight,
    todayDot = if (today) (if (selected) colors.onBrand else colors.brand) else null,
    eventDot = if (hasEvents) (if (selected) colors.onBrand else colors.inkMuted) else null,
    alpha = if (disabled) LumenCalendarDisabledOpacity else 1f
)

@Composable
fun LumenCalendar(
    label: String, visibleMonth: LumenCalendarDay, onVisibleMonthChange: (LumenCalendarDay) -> Unit,
    selectedDay: LumenCalendarDay?, onSelectedDayChange: (LumenCalendarDay) -> Unit,
    modifier: Modifier = Modifier, events: List<LumenCalendarEvent> = emptyList(),
    min: LumenCalendarDay? = null, max: LumenCalendarDay? = null, today: LumenCalendarDay? = null,
    firstWeekday: Int = 1, enabled: Boolean = true, readOnly: Boolean = false,
    loading: Boolean = false, error: String? = null, empty: Boolean = false,
    loadingLabel: String = "Loading", emptyLabel: String = "No dates", invalidLabel: String = "Invalid calendar",
    previousMonthLabel: String = "Previous month", nextMonthLabel: String = "Next month", todayLabel: String = "Today",
    weekdayLabels: List<String> = listOf("Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"),
    formatDay: (LumenCalendarDay) -> String = { it.key }, formatMonth: (LumenCalendarDay) -> String =
        LocalLocale.current.platformLocale.let { locale -> { day: LumenCalendarDay -> lumenCalendarMonthLabel(day, locale) } }
) {
    val colors = LocalLumenTheme.current.colors
    val named = LocalLumenNamedTheme.current
    val status = error ?: when {
        loading -> loadingLabel
        empty -> emptyLabel
        firstWeekday !in 0..6 || weekdayLabels.size != 7 || (min != null && max != null && min > max) -> invalidLabel
        else -> null
    }
    fun destination(amount: Int): LumenCalendarDay? {
        val next = visibleMonth.monthStart.addingMonths(amount) ?: return null
        if (max != null && next > max) return null
        val last = next.addingMonths(1)?.addingDays(-1)
        if (min != null && last != null && last < min) return null
        return next
    }
    // The 36 dp ghost visual sits in a 48 dp hit slot; trim the slot inset so the visual keeps the web's 16 dp edge.
    val headerPadding: Dp = LumenSpacing.Lg - (LumenMinTouchTarget - LumenControlMetrics.SmHeight) / 2
    Column(modifier.semantics { contentDescription = label }, verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
        LumenText(label, variant = LumenTextVariant.Label)
        if (status != null) LumenText(status) else {
            Column(
                Modifier
                    .fillMaxWidth()
                    .lumenFramedSurface(
                        colors = colors,
                        shape = lumenScopedShape(LumenSurfaceRadius.Lg),
                        depth = lumenScopedDepth(LumenShadowLevel.Sm),
                        borderWidth = lumenStructuralBorderWidth(named, 1.dp)
                    )
                    .padding(vertical = LumenSpacing.Lg)
            ) {
                Row(Modifier.fillMaxWidth().padding(horizontal = headerPadding), verticalAlignment = Alignment.CenterVertically) {
                    LumenGhostIconButton(
                        name = LumenChromeIcons.ChevronLeft, contentDescription = previousMonthLabel,
                        onClick = { destination(-1)?.let(onVisibleMonthChange) },
                        enabled = enabled && !readOnly && destination(-1) != null, autoMirror = true
                    )
                    Text(
                        text = formatMonth(visibleMonth),
                        modifier = Modifier.weight(1f),
                        color = colors.ink,
                        textAlign = TextAlign.Center,
                        style = lumenTextStyle(15.sp, LumenTypography.SemiboldWeight)
                    )
                    LumenGhostIconButton(
                        name = LumenChromeIcons.ChevronRight, contentDescription = nextMonthLabel,
                        onClick = { destination(1)?.let(onVisibleMonthChange) },
                        enabled = enabled && !readOnly && destination(1) != null, autoMirror = true
                    )
                }
                Spacer(Modifier.height(LumenSpacing.Sm))
                // The grid reaches into half of the frame padding so each day column keeps a 44 dp or wider hit area.
                BoxWithConstraints(Modifier.fillMaxWidth().padding(horizontal = LumenSpacing.Sm)) {
                    // Scrolling content is measured unbounded; weighted rows need a finite grid width.
                    val gridWidth = maxWidth.coerceAtLeast(LumenCalendarMinGridWidth)
                    Column(Modifier.horizontalScroll(rememberScrollState()).width(gridWidth)) {
                        Row(Modifier.fillMaxWidth().height(32.dp), verticalAlignment = Alignment.CenterVertically) {
                            repeat(7) { index ->
                                Box(Modifier.weight(1f), contentAlignment = Alignment.Center) {
                                    Text(
                                        text = weekdayLabels[(firstWeekday + index) % 7],
                                        color = colors.inkMuted,
                                        style = lumenTextStyle(12.sp, LumenTypography.MediumWeight)
                                    )
                                }
                            }
                        }
                        visibleMonth.grid(firstWeekday).chunked(7).forEach { week ->
                            Row(Modifier.fillMaxWidth()) {
                                week.forEach { day ->
                                    if (day == null) Spacer(Modifier.weight(1f).height(LumenMinTouchTarget)) else {
                                        val indicators = events.filter { it.contains(day) }
                                        val interactive = enabled && !readOnly && day.isSelectable(min, max)
                                        LumenCalendarDayCell(
                                            day = day,
                                            selected = day == selectedDay,
                                            today = day == today,
                                            outside = day.year != visibleMonth.year || day.month != visibleMonth.month,
                                            disabled = !enabled || !day.isSelectable(min, max),
                                            interactive = interactive,
                                            hasEvents = indicators.isNotEmpty(),
                                            description = (listOf(formatDay(day)) + (if (day == today) listOf(todayLabel) else emptyList()) +
                                                indicators.map { it.label }).joinToString(", "),
                                            onClick = { if (interactive) onSelectedDayChange(day) }
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

/** One day: a weighted 48 dp hit cell around the 36 dp visual. */
@Composable
private fun RowScope.LumenCalendarDayCell(
    day: LumenCalendarDay,
    selected: Boolean,
    today: Boolean,
    outside: Boolean,
    disabled: Boolean,
    interactive: Boolean,
    hasEvents: Boolean,
    description: String,
    onClick: () -> Unit
) {
    val colors = LocalLumenTheme.current.colors
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val focused by interaction.collectIsFocusedAsState()
    val shape = lumenScopedShape(LumenSurfaceRadius.Sm)
    val style = lumenCalendarDayStyle(colors, selected, today, outside, disabled, pressed && interactive, hasEvents)
    // The day's alpha layer below fades a disabled day's gradient exactly as it fades a solid fill.
    val brush = lumenBrandBrush(lumenCalendarDayBrandGradient(LocalLumenNamedTheme.current, selected))

    Box(
        Modifier
            .weight(1f)
            .height(LumenMinTouchTarget)
            .selectable(
                selected = selected,
                interactionSource = interaction,
                indication = null,
                enabled = interactive,
                role = Role.Button,
                onClick = onClick
            )
            .semantics { contentDescription = description },
        contentAlignment = Alignment.Center
    ) {
        Box(
            Modifier
                .size(LumenCalendarDaySize)
                .alpha(style.alpha)
                .lumenFill(style.fill, brush, shape)
                .lumenFocusRing(focused, colors.brand, shape)
                .drawBehind {
                    val dots = listOfNotNull(style.todayDot, style.eventDot)
                    if (dots.isEmpty()) return@drawBehind
                    val radius = LumenCalendarDotSize.toPx() / 2
                    val gap = 2.dp.toPx()
                    val y = size.height - LumenCalendarDotInset.toPx() - radius
                    val span = dots.size * radius * 2 + (dots.size - 1) * gap
                    dots.forEachIndexed { index, color ->
                        val x = (size.width - span) / 2 + radius + index * (radius * 2 + gap)
                        drawCircle(color = color, radius = radius, center = Offset(x, y))
                    }
                },
            contentAlignment = Alignment.Center
        ) {
            Text(
                text = day.day.toString(),
                color = style.text,
                style = lumenTextStyle(14.sp, style.weight, lineHeight = 20.sp).copy(fontFeatureSettings = "tnum")
            )
        }
    }
}
