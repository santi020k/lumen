// cspell:words tnum
package com.santi020k.lumen

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.platform.LocalLocale
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.findViewTreeLifecycleOwner
import java.util.Locale
import kotlinx.coroutines.delay

/**
 * Live absolute-clock countdown or elapsed time. Lifecycle inactivity stops ticks, not elapsed time.
 * No animation is used. Localize [completeLabel] and [formatUnit] for spoken and short duration units.
 */
@Composable
fun LumenTimer(
    label: String,
    modifier: Modifier = Modifier,
    mode: LumenTimerMode = LumenTimerMode.Countdown,
    to: Long? = null,
    from: Long? = null,
    format: LumenTimerFormat = LumenTimerFormat.Clock,
    units: List<LumenTimerUnit> = emptyList(),
    announce: LumenTimerAnnounce = LumenTimerAnnounce.Off,
    completeLabel: String = "Timer complete",
    locale: Locale = LocalLocale.current.platformLocale,
    formatUnit: (Long, LumenTimerUnit, Boolean) -> String = { value, unit, spoken -> lumenTimerLocalizedUnitText(value, unit, spoken, locale) },
    onComplete: (() -> Unit)? = null
) {
    val config = LumenTimerConfiguration(mode, to, from, format, units, announce, completeLabel)
    val view = LocalView.current
    val lifecycle = view.findViewTreeLifecycleOwner()?.lifecycle
    var active by remember(lifecycle) { mutableStateOf(lifecycle?.currentState?.isAtLeast(Lifecycle.State.STARTED) ?: true) }
    val session = remember { LumenTimerSession() }
    var now by remember { mutableLongStateOf(System.currentTimeMillis()) }
    var announcement by remember(mode, config.instant) { mutableStateOf("") }
    val currentComplete by rememberUpdatedState(onComplete)
    val currentUnitFormatter by rememberUpdatedState(formatUnit)
    val snapshot = config.snapshot(now, locale, formatUnit)
    val colors = LocalLumenTheme.current.colors
    val foreground = if (snapshot.state != LumenTimerState.Running) colors.inkMuted
        else if (LocalLumenControlInheritsContentColor.current) LocalContentColor.current else colors.ink

    DisposableEffect(lifecycle) {
        val observer = LifecycleEventObserver { _, _ -> active = lifecycle?.currentState?.isAtLeast(Lifecycle.State.STARTED) ?: true }
        lifecycle?.addObserver(observer)
        onDispose { lifecycle?.removeObserver(observer) }
    }
    LaunchedEffect(config, locale, active) {
        // Retargets use a fresh clock; the first mount keeps its rendered expiry boundary.
        session.seed(config, now, System.currentTimeMillis(), locale, currentUnitFormatter)?.let { now = it }
        if (!active) return@LaunchedEffect
        while (true) {
            val current = System.currentTimeMillis()
            val (next, message, completed) = session.update(config, current, locale, currentUnitFormatter)
            now = current
            if (message != null) announcement = message
            if (completed) currentComplete?.invoke()
            if (next.state != LumenTimerState.Running) break
            delay(config.tickDelayMillis(System.currentTimeMillis()))
        }
    }
    Box(modifier) {
        Text(
            snapshot.text,
            modifier = Modifier.clearAndSetSemantics {
                contentDescription = label
                stateDescription = snapshot.text
            },
            color = foreground,
            style = MaterialTheme.typography.bodyLarge.copy(fontFeatureSettings = "tnum"),
            maxLines = 1,
            softWrap = false,
            overflow = TextOverflow.Ellipsis
        )
        // Only minute/completion messages are live; ticking digits never become live-region updates.
        Text(announcement, modifier = Modifier.size(1.dp).alpha(0f).semantics { liveRegion = LiveRegionMode.Polite })
    }
}
