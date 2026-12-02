// cspell:words tnum
package com.santi020k.lumen

import androidx.compose.foundation.layout.*
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/** The padding of an agenda row: the web's 10 dp block padding, inset 8 dp for the pressed fill. */
internal val LumenAgendaRowPadding: PaddingValues = PaddingValues(horizontal = LumenSpacing.Sm, vertical = 10.dp)

/**
 * A controlled agenda in a framed panel: day headings in 13 sp semibold muted ink, then rows with
 * the title start-aligned and the tabular time end-aligned, divided by hairlines. With
 * [onEventPress], rows are pressable quiet rows rather than buttons.
 */
@Composable
fun LumenAgenda(label: String, selectedDay: LumenCalendarDay, onSelectedDayChange: (LumenCalendarDay) -> Unit,
    events: List<LumenAgendaEvent>, modifier: Modifier = Modifier, dayCount: Int = 7,
    onEventPress: ((LumenAgendaEvent, LumenCalendarDay) -> Unit)? = null,
    enabled: Boolean = true, readOnly: Boolean = false, loading: Boolean = false, error: String? = null,
    loadingLabel: String = "Loading", emptyLabel: String = "No events", invalidLabel: String = "Invalid agenda",
    previousLabel: String = "Previous days", nextLabel: String = "Next days", allDayLabel: String = "All day",
    formatDay: (LumenCalendarDay) -> String = { it.key }, formatTime: (Int) -> String = ::formatLumenAgendaMinute
) {
    val colors = LocalLumenTheme.current.colors
    val panel = lumenPlanningPanelStyle()
    val hairlineWidth = lumenStructuralBorderWidth(LocalLumenNamedTheme.current, 1.dp)
    val groups = lumenAgendaGroups(events, selectedDay, dayCount)
    val status = error ?: if (loading) loadingLabel else if (groups.isEmpty()) invalidLabel else null
    fun destination(direction: Int): LumenCalendarDay? {
        if (dayCount !in 1..31) return null
        val day = selectedDay.addingDays(direction * dayCount) ?: return null
        return if (day.addingDays(dayCount - 1) == null) null else day
    }
    Column(modifier.semantics { contentDescription = label }.lumenPlanningPanel(panel), verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
        LumenPlanningTitle(label)
        if (status != null) LumenPlanningStatus(status) else {
            Row(verticalAlignment = Alignment.CenterVertically) {
                LumenButton(onClick = { if (enabled && !readOnly) destination(-1)?.let(onSelectedDayChange) }, intent = LumenButtonIntent.Quiet, size = LumenControlSize.Sm,
                    enabled = enabled && !readOnly && destination(-1) != null) { Text(previousLabel) }
                Spacer(Modifier.weight(1f))
                LumenButton(onClick = { if (enabled && !readOnly) destination(1)?.let(onSelectedDayChange) }, intent = LumenButtonIntent.Quiet, size = LumenControlSize.Sm,
                    enabled = enabled && !readOnly && destination(1) != null) { Text(nextLabel) }
            }
            groups.forEach { group ->
                Column(Modifier.fillMaxWidth()) {
                    Text(formatDay(group.day), modifier = Modifier.padding(horizontal = LumenSpacing.Sm, vertical = LumenSpacing.Xs).semantics { heading() },
                        color = colors.inkMuted, style = lumenTextStyle(13.sp, LumenTypography.SemiboldWeight, 18.sp))
                    if (group.segments.isEmpty()) {
                        Text(emptyLabel, modifier = Modifier.padding(LumenAgendaRowPadding), color = colors.inkMuted, style = lumenTextStyle(13.sp, lineHeight = 19.sp))
                    }
                    group.segments.forEachIndexed { index, segment ->
                        val time = segment.startMinute?.let { formatTime(it) + " – " + formatTime(segment.endMinute ?: 1440) } ?: allDayLabel
                        val name = listOfNotNull(formatDay(group.day), time, segment.event.event.label, segment.event.event.detail).joinToString(", ")
                        val divided = if (index > 0) Modifier.lumenEdgeHairline(panel.line, hairlineWidth, top = true) else Modifier
                        val dimmed = !enabled || segment.event.event.disabled
                        if (onEventPress != null) {
                            val interactive = enabled && !readOnly && !segment.event.event.disabled
                            LumenQuietRow(
                                onClick = { if (interactive) onEventPress(segment.event, group.day) },
                                modifier = divided.alpha(if (dimmed) LumenControlMetrics.DisabledOpacity else 1f).semantics { contentDescription = name },
                                enabled = interactive,
                                visualMinHeight = LumenMinTouchTarget,
                                contentPadding = LumenAgendaRowPadding,
                                horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Lg)
                            ) { AgendaRowContent(segment, time) }
                        } else {
                            Row(
                                Modifier.fillMaxWidth().then(divided).alpha(if (dimmed) LumenControlMetrics.DisabledOpacity else 1f)
                                    .semantics(mergeDescendants = true) { contentDescription = name }.padding(LumenAgendaRowPadding),
                                horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Lg),
                                verticalAlignment = Alignment.CenterVertically
                            ) { AgendaRowContent(segment, time) }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun RowScope.AgendaRowContent(segment: LumenAgendaSegment, time: String) {
    val colors = LocalLumenTheme.current.colors
    Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
        Text(segment.event.event.label, color = colors.ink, style = lumenTextStyle(LumenTypography.SmSize, LumenTypography.MediumWeight, 20.sp))
        segment.event.event.detail?.let { Text(it, color = colors.inkMuted, style = lumenTextStyle(13.sp, lineHeight = 19.sp)) }
    }
    Text(time, color = colors.inkMuted, textAlign = TextAlign.End,
        style = lumenTextStyle(13.sp, lineHeight = 19.sp).copy(fontFeatureSettings = "tnum"))
}
