// cspell:words tnum
package com.santi020k.lumen

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/** The width of the leading hour column. */
internal val LumenScheduleTimeColumnWidth: Dp = 56.dp

/** The inline-start tone bar of a schedule event, as the web's 3 px border. */
internal val LumenScheduleEventBarWidth: Dp = 3.dp

/** The share of brand mixed into an event's brand-soft fill while it is pressed. */
internal const val LumenScheduleEventPressedMix: Float = 0.12f

/** The fill, tone bar, text colors, and opacity of one schedule event. */
@Immutable
internal data class LumenScheduleEventChrome(
    val fill: Color,
    val bar: Color,
    val title: Color,
    val time: Color,
    val alpha: Float
)

/**
 * Events are flat brand-soft blocks with a brand tone bar, an ink title, and soft-ink time, as on
 * the web. A pressed event mixes a little brand into its fill; a [dimmed] event (disabled, or in a
 * disabled schedule) fades to [LumenControlMetrics.DisabledOpacity]. Read-only events keep full color.
 */
internal fun lumenScheduleEventChrome(colors: LumenColorPalette, pressed: Boolean, dimmed: Boolean): LumenScheduleEventChrome =
    LumenScheduleEventChrome(
        fill = if (pressed && !dimmed) {
            lumenColorMix(colors.brand, colors.brandSoft, LumenScheduleEventPressedMix)
        } else {
            colors.brandSoft
        },
        bar = colors.brand,
        title = colors.ink,
        time = colors.inkSoft,
        alpha = if (dimmed) LumenControlMetrics.DisabledOpacity else 1f
    )

/** The frame of an agenda or schedule panel. */
@Immutable
internal class LumenPlanningPanelStyle(
    val shape: Shape,
    val depth: LumenDepth,
    val fill: Color,
    val line: Color,
    val lineWidth: Dp,
    val padding: Dp
)

/**
 * The agenda and schedule panel: the small token shadow, a surface fill, a mixed hairline, and
 * the large radius, padded 16 dp, as the web's one visible boundary for both components.
 */
@Composable
internal fun lumenPlanningPanelStyle(): LumenPlanningPanelStyle {
    val theme = LocalLumenTheme.current
    return LumenPlanningPanelStyle(
        shape = lumenScopedShape(LumenSurfaceRadius.Lg),
        depth = lumenScopedDepth(LumenShadowLevel.Sm),
        fill = theme.colors.surface,
        line = lumenSurfaceLine(),
        lineWidth = lumenStructuralBorderWidth(LocalLumenNamedTheme.current, theme.appearance.borderWidth.dp),
        padding = LumenSpacing.Lg * theme.appearance.spacingScale
    )
}

/** Draws a planning panel frame around the content. */
internal fun Modifier.lumenPlanningPanel(style: LumenPlanningPanelStyle): Modifier =
    lumenDepth(style.depth, style.shape)
        .clip(style.shape)
        .background(style.fill)
        .border(style.lineWidth, style.line, style.shape)
        .padding(style.padding)

/** The heading of an agenda or schedule panel: 15 sp semibold ink. */
@Composable
internal fun LumenPlanningTitle(text: String) {
    Text(
        text,
        modifier = Modifier.semantics { heading() },
        color = LocalLumenTheme.current.colors.ink,
        style = lumenTextStyle(15.sp, LumenTypography.SemiboldWeight, 21.sp)
    )
}

/** A status line inside an agenda or schedule panel, in 14 sp muted ink. */
@Composable
internal fun LumenPlanningStatus(text: String) {
    Text(text, color = LocalLumenTheme.current.colors.inkMuted, style = lumenTextStyle(LumenTypography.SmSize, lineHeight = 20.sp))
}

/** Draws a [width] vertical rule of [color] on the inline-start edge, as the web's day-column rules. */
private fun Modifier.lumenStartRule(color: Color, width: Dp): Modifier = drawBehind {
    val stroke = width.toPx()
    val x = if (layoutDirection == LayoutDirection.Rtl) size.width - stroke / 2f else stroke / 2f
    drawLine(color, Offset(x, 0f), Offset(x, size.height), stroke)
}

/**
 * A controlled day-column schedule in a framed panel. Day columns divide with hairline rules,
 * hours read in a narrow muted column, and events are brand-soft blocks with a brand tone bar.
 */
@Composable
fun LumenSchedule(label: String, selectedDay: LumenCalendarDay, onSelectedDayChange: (LumenCalendarDay) -> Unit,
    events: List<LumenAgendaEvent>, modifier: Modifier = Modifier, dayCount: Int = 7, startHour: Int = 8, endHour: Int = 18,
    onEventPress: ((LumenAgendaEvent, LumenCalendarDay) -> Unit)? = null, onEventMove: ((LumenAgendaEvent, LumenCalendarDay) -> Unit)? = null,
    enabled: Boolean = true, readOnly: Boolean = false, loading: Boolean = false, error: String? = null,
    loadingLabel: String = "Loading", emptyLabel: String = "No events in this time range", invalidLabel: String = "Invalid schedule",
    previousLabel: String = "Previous range", nextLabel: String = "Next range", previousDayLabel: String = "Move to previous day", nextDayLabel: String = "Move to next day", allDayLabel: String = "All day",
    formatDay: (LumenCalendarDay) -> String = { it.key }, formatTime: (Int) -> String = ::formatLumenAgendaMinute
) = LumenSchedule(
    label = label,
    selectedDay = selectedDay,
    onSelectedDayChange = onSelectedDayChange,
    events = events,
    modifier = modifier,
    dayCount = dayCount,
    startHour = startHour,
    endHour = endHour,
    onEventPress = onEventPress,
    onEventMove = onEventMove,
    enabled = enabled,
    readOnly = readOnly,
    loading = loading,
    error = error,
    loadingLabel = loadingLabel,
    emptyLabel = emptyLabel,
    invalidLabel = invalidLabel,
    previousLabel = previousLabel,
    nextLabel = nextLabel,
    previousDayLabel = previousDayLabel,
    nextDayLabel = nextDayLabel,
    allDayLabel = allDayLabel,
    formatDay = formatDay,
    formatTime = formatTime,
    now = null
)

/** A schedule with an optional caller-supplied current-time marker. */
@Composable
fun LumenSchedule(label: String, selectedDay: LumenCalendarDay, onSelectedDayChange: (LumenCalendarDay) -> Unit,
    events: List<LumenAgendaEvent>, modifier: Modifier = Modifier, dayCount: Int = 7, startHour: Int = 8, endHour: Int = 18,
    onEventPress: ((LumenAgendaEvent, LumenCalendarDay) -> Unit)? = null, onEventMove: ((LumenAgendaEvent, LumenCalendarDay) -> Unit)? = null,
    enabled: Boolean = true, readOnly: Boolean = false, loading: Boolean = false, error: String? = null,
    loadingLabel: String = "Loading", emptyLabel: String = "No events in this time range", invalidLabel: String = "Invalid schedule",
    previousLabel: String = "Previous range", nextLabel: String = "Next range", previousDayLabel: String = "Move to previous day", nextDayLabel: String = "Move to next day", allDayLabel: String = "All day",
    formatDay: (LumenCalendarDay) -> String = { it.key }, formatTime: (Int) -> String = ::formatLumenAgendaMinute,
    now: LumenScheduleNow?
) {
    val colors = LocalLumenTheme.current.colors
    val panel = lumenPlanningPanelStyle()
    val rule = panel.line
    val ruleWidth = lumenStructuralBorderWidth(LocalLumenNamedTheme.current, 1.dp)
    val hourStyle = lumenTextStyle(LumenTypography.XsSize, lineHeight = 16.sp).copy(fontFeatureSettings = "tnum")
    val dayStyle = lumenTextStyle(13.sp, LumenTypography.SemiboldWeight, 18.sp)
    val days = lumenScheduleLayout(events, selectedDay, dayCount, startHour, endHour)
    val status = error ?: if (loading) loadingLabel else if (days.isEmpty()) invalidLabel else null
    val locked = !enabled || readOnly || status != null
    var focusedID by remember { mutableStateOf<String?>(null) }
    var focusedDay by remember { mutableStateOf<LumenCalendarDay?>(null) }
    fun destination(direction: Int): LumenCalendarDay? {
        if (dayCount !in 1..7) return null
        val day = selectedDay.addingDays(direction * dayCount) ?: return null
        return if (day.addingDays(dayCount - 1) == null) null else day
    }
    fun focus(event: LumenAgendaEvent, day: LumenCalendarDay) {
        if (!locked && !event.event.disabled) { focusedID = event.event.id; focusedDay = day; onEventPress?.invoke(event, day) }
    }
    Column(modifier.semantics { contentDescription = label }.lumenPlanningPanel(panel), verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
        LumenPlanningTitle(label)
        if (status != null) LumenPlanningStatus(status) else {
            Row(verticalAlignment = Alignment.CenterVertically) {
                LumenButton(onClick = { if (!locked) destination(-1)?.let(onSelectedDayChange) }, intent = LumenButtonIntent.Quiet, size = LumenControlSize.Sm,
                    enabled = !locked && destination(-1) != null) { Text(previousLabel) }
                Spacer(Modifier.weight(1f))
                LumenButton(onClick = { if (!locked) destination(1)?.let(onSelectedDayChange) }, intent = LumenButtonIntent.Quiet, size = LumenControlSize.Sm,
                    enabled = !locked && destination(1) != null) { Text(nextLabel) }
            }
            if (days.all { it.allDay.isEmpty() && it.placements.isEmpty() }) LumenPlanningStatus(emptyLabel)
            val allDayHeight = maxOf(1, days.maxOfOrNull { it.allDay.size } ?: 0) * 48
            Row(Modifier.horizontalScroll(rememberScrollState())) {
                Row(Modifier.height(480.dp).verticalScroll(rememberScrollState())) {
                    Column(Modifier.width(LumenScheduleTimeColumnWidth)) {
                        Box(Modifier.height((44 + allDayHeight).dp), contentAlignment = Alignment.BottomStart) {
                            Text(allDayLabel, modifier = Modifier.padding(bottom = LumenSpacing.Xs), color = colors.inkMuted, style = hourStyle)
                        }
                        Box(Modifier.height(((endHour - startHour) * 60).dp)) {
                            (startHour..endHour).forEach { hour ->
                                Text(formatTime(hour * 60), modifier = Modifier.offset(y = minOf((hour - startHour) * 60, (endHour - startHour) * 60 - 20).dp),
                                    color = colors.inkMuted, style = hourStyle)
                            }
                        }
                    }
                    days.forEach { day ->
                        val width = maxOf(200, (day.placements.maxOfOrNull { it.laneCount } ?: 1) * 100)
                        Column(Modifier.width(width.dp).lumenStartRule(rule, ruleWidth)) {
                            Box(Modifier.height(44.dp).fillMaxWidth().padding(horizontal = LumenSpacing.Sm), contentAlignment = Alignment.CenterStart) {
                                Text(formatDay(day.day), modifier = Modifier.semantics { heading() }, color = colors.inkSoft, style = dayStyle,
                                    maxLines = 1, overflow = TextOverflow.Ellipsis)
                            }
                            Column(Modifier.height(allDayHeight.dp).padding(horizontal = LumenSpacing.Xs)) {
                                day.allDay.forEach { segment ->
                                    ScheduleEvent(segment, day.day, Modifier.fillMaxWidth().height(48.dp),
                                        locked || segment.event.event.disabled || (onEventPress == null && onEventMove == null),
                                        !enabled || segment.event.event.disabled, allDayLabel, formatDay, formatTime, ::focus)
                                }
                            }
                            Box(Modifier.height(((endHour - startHour) * 60).dp).fillMaxWidth()) {
                                (startHour until endHour).forEach { hour ->
                                    Box(Modifier.offset(y = ((hour - startHour) * 60).dp).fillMaxWidth().height(ruleWidth).background(rule))
                                }
                                day.placements.forEach { item ->
                                    ScheduleEvent(item.segment, day.day,
                                        Modifier.offset(x = (item.lane * width.toFloat() / item.laneCount + 2).dp, y = item.top.dp)
                                            .width((width.toFloat() / item.laneCount - 4).dp).height(item.height.dp),
                                        locked || item.segment.event.event.disabled || (onEventPress == null && onEventMove == null),
                                        !enabled || item.segment.event.event.disabled, allDayLabel, formatDay, formatTime, ::focus)
                                }
                                lumenScheduleNowOffset(now, day.day, startHour, endHour)?.let { offset ->
                                    Box(Modifier.offset(y = offset.dp).fillMaxWidth().height(2.dp)
                                        .background(colors.danger)
                                        .drawBehind {
                                            val radius = 3.dp.toPx()
                                            val x = if (layoutDirection == LayoutDirection.Rtl) size.width - radius else radius
                                            drawCircle(colors.danger, radius, Offset(x, size.height / 2))
                                        }
                                        .semantics { contentDescription = now?.label.orEmpty() })
                                }
                            }
                        }
                    }
                }
            }
            val focused = focusedDay
            val group = days.firstOrNull { it.day == focused }
            val segment = group?.let { (it.allDay + it.placements.map { item -> item.segment }).firstOrNull { item -> item.event.event.id == focusedID } }
            if (onEventMove != null && focused != null && segment != null) {
                Text(segment.event.event.label, color = colors.ink, style = lumenTextStyle(LumenTypography.SmSize, LumenTypography.MediumWeight, 20.sp))
                Row(horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
                    listOf(-1, 1).forEach { direction ->
                        val target = focused.addingDays(direction)
                        LumenButton(onClick = { if (!locked && !segment.event.event.disabled && target != null) onEventMove(segment.event, target) },
                            intent = LumenButtonIntent.Quiet, size = LumenControlSize.Sm,
                            enabled = !locked && !segment.event.event.disabled && target != null) { Text(if (direction < 0) previousDayLabel else nextDayLabel) }
                    }
                }
            }
        }
    }
}

@Composable
private fun ScheduleEvent(segment: LumenAgendaSegment, day: LumenCalendarDay, modifier: Modifier, disabled: Boolean, dimmed: Boolean,
    allDayLabel: String, formatDay: (LumenCalendarDay) -> String, formatTime: (Int) -> String, onPress: (LumenAgendaEvent, LumenCalendarDay) -> Unit) {
    val time = segment.startMinute?.let { formatTime(it) + " – " + formatTime(segment.endMinute ?: 1440) } ?: allDayLabel
    val name = listOfNotNull(formatDay(day), time, segment.event.event.label, segment.event.event.detail).joinToString(", ")
    val theme = LocalLumenTheme.current
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val focused by interaction.collectIsFocusedAsState()
    val chrome = lumenScheduleEventChrome(theme.colors, pressed = pressed && !disabled, dimmed = dimmed)
    // The web rounds events at half the small radius.
    val shape = RoundedCornerShape(LumenSurfaceRadius.Sm.scoped(theme.appearance.radiusScale) / 2)
    Column(
        modifier
            .clickable(interactionSource = interaction, indication = null, enabled = !disabled, role = Role.Button) { if (!disabled) onPress(segment.event, day) }
            .semantics { contentDescription = name }
            .alpha(chrome.alpha)
            .clip(shape)
            .background(chrome.fill)
            .drawBehind {
                val bar = LumenScheduleEventBarWidth.toPx()
                val x = if (layoutDirection == LayoutDirection.Rtl) size.width - bar else 0f
                drawRect(chrome.bar, topLeft = Offset(x, 0f), size = Size(bar, size.height))
            }
            .lumenFocusRing(focused, theme.colors.brand, shape)
            .clipToBounds()
            .padding(start = LumenScheduleEventBarWidth + LumenSpacing.Sm, end = LumenSpacing.Sm, top = 6.dp, bottom = 6.dp)
    ) {
        Text(segment.event.event.label, color = chrome.title, style = lumenTextStyle(13.sp, LumenTypography.MediumWeight, 17.5.sp),
            maxLines = 2, overflow = TextOverflow.Ellipsis)
        Text(time, color = chrome.time, style = lumenTextStyle(LumenTypography.XsSize, lineHeight = 16.sp).copy(fontFeatureSettings = "tnum"),
            maxLines = 1, overflow = TextOverflow.Ellipsis)
    }
}
