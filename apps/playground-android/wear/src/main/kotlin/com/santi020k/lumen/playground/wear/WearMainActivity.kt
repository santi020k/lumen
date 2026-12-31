package com.santi020k.lumen.playground.wear

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.focusable
import androidx.compose.foundation.gestures.scrollBy
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.input.rotary.onRotaryScrollEvent
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import com.santi020k.lumen.LocalLumenTheme
import com.santi020k.lumen.LumenIcon
import com.santi020k.lumen.LumenIcons
import com.santi020k.lumen.LumenIconSize
import com.santi020k.lumen.LumenNamedTheme
import com.santi020k.lumen.LumenNamedThemes
import com.santi020k.lumen.LumenSpacing
import com.santi020k.lumen.LumenText
import com.santi020k.lumen.LumenTextTone
import com.santi020k.lumen.LumenTextVariant
import com.santi020k.lumen.LumenWearActionButton
import com.santi020k.lumen.LumenWearActionRow
import com.santi020k.lumen.LumenWearListRow
import com.santi020k.lumen.LumenWearMetric
import com.santi020k.lumen.LumenWearProgressRing
import com.santi020k.lumen.LumenWearStatus
import com.santi020k.lumen.LumenWearTheme
import com.santi020k.lumen.LumenWearTone
import kotlinx.coroutines.launch

class WearMainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            LumenWearGallery(
                initialComponent = intent.getStringExtra("component").orEmpty(),
                initialDark = intent.getBooleanExtra("darkTheme", true),
                initialTheme = intent.getStringExtra("theme").orEmpty()
            )
        }
    }
}

private data class WearThemeOption(val name: String, val theme: LumenNamedTheme?)

private val wearThemes = listOf(
    WearThemeOption("Lumen", null),
    WearThemeOption("Classic", LumenNamedThemes.Classic),
    WearThemeOption("Studio", LumenNamedThemes.Studio),
    WearThemeOption("Paper", LumenNamedThemes.Paper),
    WearThemeOption("Luminous", LumenNamedThemes.Luminous),
    WearThemeOption("Voltage", LumenNamedThemes.Voltage),
    WearThemeOption("Signal", LumenNamedThemes.Signal),
    WearThemeOption("Aura", LumenNamedThemes.Aura),
    WearThemeOption("Dots", LumenNamedThemes.Dots)
)

private val wearComponents = listOf(
    "Action button", "Progress ring", "Status", "Metric", "List row",
    "Action row", "Toggle", "Value stepper", "Theme"
)

@Composable
private fun LumenWearGallery(initialComponent: String, initialDark: Boolean, initialTheme: String) {
    var destination by rememberSaveable { mutableStateOf(initialComponent.takeIf { it in wearComponents } ?: "Home") }
    var dark by rememberSaveable { mutableStateOf(initialDark) }
    var themeIndex by rememberSaveable {
        mutableIntStateOf(wearThemes.indexOfFirst { it.name.equals(initialTheme, ignoreCase = true) }.coerceAtLeast(0))
    }
    // This is a local interaction example, not a background timer or health measurement.
    var minutes by rememberSaveable { mutableIntStateOf(15) }
    var running by rememberSaveable { mutableStateOf(false) }
    var started by rememberSaveable { mutableStateOf(false) }
    val theme = wearThemes[themeIndex]

    BackHandler(enabled = destination != "Home") { destination = "Home" }

    LumenWearTheme(darkTheme = dark, theme = theme.theme) {
        val colors = LocalLumenTheme.current.colors
        val configuration = LocalConfiguration.current
        val horizontalInset = if (configuration.screenWidthDp < 190) 20.dp else 24.dp
        key(destination) {
            val scroll = rememberScrollState()
            val scope = rememberCoroutineScope()
            val rotaryFocus = remember { FocusRequester() }
            LaunchedEffect(destination) { rotaryFocus.requestFocus() }
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .background(colors.canvas)
                    .verticalScroll(scroll)
                    .onRotaryScrollEvent { event ->
                        scope.launch { scroll.scrollBy(event.verticalScrollPixels) }
                        true
                    }
                    .focusRequester(rotaryFocus)
                    .focusable()
                    .padding(horizontal = horizontalInset, vertical = 28.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)
            ) {
                LumenText(
                    when (destination) {
                        "Home" -> "Lumen Wear"
                        "Action button" -> "Actions"
                        "Progress ring" -> "Progress"
                        "List row" -> "Lists"
                        "Theme" -> "Appearance"
                        else -> destination
                    },
                    modifier = Modifier.semantics { heading() },
                    variant = if (destination == "Home") LumenTextVariant.Label else LumenTextVariant.Title
                )
                when (destination) {
                    "Home" -> {
                        WearSessionExample(
                            minutes = minutes,
                            running = running,
                            started = started,
                            onRunningChange = {
                                running = it
                                if (it) started = true
                            },
                            onAdvance = {
                                if (running && minutes < 60) {
                                    minutes = (minutes + 5).coerceAtMost(60)
                                    if (minutes == 60) running = false
                                }
                            },
                            onReset = {
                                minutes = 0
                                running = false
                                started = false
                            }
                        )
                        WearGlanceMetrics(minutes)
                        WearSectionTitle("Explore components")
                        for (component in wearComponents) {
                            WearNavigationRow(component, onClick = { destination = component })
                        }
                    }
                    "Action button" -> WearActionExample()
                    "Progress ring" -> WearProgressExample()
                    "Status" -> WearStatusExample()
                    "Metric" -> WearMetricExample()
                    "List row" -> WearListRowExample()
                    "Action row" -> WearActionRowExample()
                    "Toggle" -> WearToggleExample()
                    "Value stepper" -> WearValueStepperExample()
                    "Theme" -> LumenWearMetric("Theme", theme.name, detail = if (dark) "Dark appearance" else "Light appearance")
                }
                WearSectionTitle("Appearance")
                WearNavigationRow(
                    title = if (dark) "Dark mode" else "Light mode",
                    detail = "Tap to switch",
                    onClick = { dark = !dark }
                )
                WearNavigationRow(
                    title = theme.name,
                    detail = "Next theme",
                    onClick = { themeIndex = (themeIndex + 1) % wearThemes.size }
                )
                if (destination != "Home") {
                    WearNavigationRow("Back to overview", onClick = { destination = "Home" })
                }
                LumenText("By santi020k", variant = LumenTextVariant.Caption, tone = LumenTextTone.Soft)
            }
        }
    }
}

@Composable
private fun WearSectionTitle(title: String) {
    LumenText(
        title,
        modifier = Modifier.fillMaxWidth().semantics { heading() },
        variant = LumenTextVariant.Label,
        tone = LumenTextTone.Soft
    )
}

@Composable
private fun WearNavigationRow(
    title: String,
    detail: String? = null,
    enabled: Boolean = true,
    selected: Boolean? = null,
    onClick: () -> Unit
) {
    if (selected == null) {
        LumenWearActionRow(
            label = title,
            onClick = onClick,
            detail = detail,
            enabled = enabled,
            leading = {
                LumenIcon(LumenIcons.ChevronRight, contentDescription = null, size = LumenIconSize.Sm)
            }
        )
        return
    }
    LumenWearListRow(
        modifier = Modifier.selectable(selected = selected, enabled = enabled, role = Role.RadioButton, onClick = onClick),
        trailing = {
            LumenIcon(
                if (selected == true) LumenIcons.CircleCheck else LumenIcons.ChevronRight,
                contentDescription = null,
                size = LumenIconSize.Sm
            )
        }
    ) {
        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
            LumenText(title, variant = LumenTextVariant.Label, tone = if (enabled) LumenTextTone.Default else LumenTextTone.Soft)
            if (detail != null) {
                LumenText(detail, variant = LumenTextVariant.Caption, tone = LumenTextTone.Soft)
            }
        }
    }
}

@Composable
private fun WearSessionExample(
    minutes: Int,
    running: Boolean,
    started: Boolean,
    onRunningChange: (Boolean) -> Unit,
    onAdvance: () -> Unit,
    onReset: () -> Unit
) {
    val complete = minutes == 60
    LumenWearProgressRing(
        value = minutes.toFloat(),
        modifier = Modifier.semantics { contentDescription = "Session progress" },
        maximum = 60f,
        tone = LumenWearTone.Accent,
        lineWidth = 6.dp
    ) {
        Box(Modifier.size(112.dp), contentAlignment = Alignment.Center) {
            LumenWearActionButton(
                accessibilityLabel = when {
                    complete -> "Session complete"
                    running -> "Pause session"
                    started -> "Resume session"
                    else -> "Start session"
                },
                dimension = 64.dp,
                enabled = !complete,
                onClick = { onRunningChange(!running) }
            ) {
                LumenIcon(
                    when {
                        complete -> LumenIcons.CircleCheck
                        running -> LumenIcons.Pause
                        else -> LumenIcons.Play
                    },
                    contentDescription = null,
                    size = LumenIconSize.Md
                )
            }
        }
    }
    LumenText("$minutes / 60 min", variant = LumenTextVariant.Label)
    LumenWearStatus(
        when {
            complete -> "Goal complete"
            running -> "In progress"
            started -> "Paused"
            else -> "Ready"
        },
        tone = if (complete) LumenWearTone.Success else LumenWearTone.Neutral
    )
    LumenText("Session demo", variant = LumenTextVariant.Label)
    LumenText("Start, then advance progress to try each state.", variant = LumenTextVariant.Caption, tone = LumenTextTone.Soft)
    WearNavigationRow("Add 5 minutes", enabled = running && !complete, onClick = onAdvance)
    WearNavigationRow("Reset session", onClick = onReset)
}

/** Glance values for the demo session's goal; local sample data only. */
internal data class WearGlance(val goalPercent: Int, val remainingMinutes: Int)

internal fun wearGlance(minutes: Int, goalMinutes: Int = 60): WearGlance {
    val clamped = minutes.coerceIn(0, goalMinutes)
    return WearGlance(
        goalPercent = if (goalMinutes <= 0) 0 else clamped * 100 / goalMinutes,
        remainingMinutes = goalMinutes - clamped
    )
}

/**
 * Two at-a-glance metrics derived from the session above: goal share first, then the time left.
 * Each value keeps its meaning in text, so color only reinforces it.
 */
@Composable
private fun WearGlanceMetrics(minutes: Int) {
    val glance = wearGlance(minutes)
    WearSectionTitle("At a glance")
    LumenWearMetric(
        "Goal",
        "${glance.goalPercent}%",
        modifier = Modifier.fillMaxWidth(),
        detail = "of today's 60 min",
        tone = if (glance.remainingMinutes == 0) LumenWearTone.Success else LumenWearTone.Accent
    )
    LumenWearMetric(
        "Time left",
        "${glance.remainingMinutes} min",
        modifier = Modifier.fillMaxWidth(),
        detail = if (glance.remainingMinutes == 0) "Goal reached" else "Until the goal"
    )
}

@Composable
private fun WearActionExample() {
    var active by rememberSaveable { mutableStateOf(false) }
    var state by rememberSaveable { mutableIntStateOf(0) }
    LumenWearActionButton(
        accessibilityLabel = if (active) "Pause session" else "Start session",
        loading = state == 1,
        loadingLabel = "Saving session",
        enabled = state != 2,
        dimension = 96.dp,
        onClick = { active = !active }
    ) {
        LumenIcon(
            if (active) LumenIcons.Pause else LumenIcons.Play,
            contentDescription = null,
            size = LumenIconSize.Lg
        )
    }
    LumenText(if (active) "Session running" else "Ready to start", variant = LumenTextVariant.Label)
    WearNavigationRow(
        title = listOf("Ready", "Loading", "Disabled")[state],
        detail = "Try the next state",
        onClick = { state = (state + 1) % 3 }
    )
}

@Composable
private fun WearProgressExample() {
    var progress by rememberSaveable { mutableIntStateOf(42) }
    LumenWearProgressRing(
        value = progress.toFloat(),
        modifier = Modifier.semantics { contentDescription = "Example progress" },
        maximum = 60f,
        tone = LumenWearTone.Accent,
        lineWidth = 6.dp
    ) {
        Column(
            Modifier.size(112.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center
        ) {
            LumenText("$progress", variant = LumenTextVariant.Title)
            LumenText("of 60 min", variant = LumenTextVariant.Caption, tone = LumenTextTone.Soft)
        }
    }
    WearNavigationRow("Add 5 minutes", enabled = progress < 60, onClick = { progress = (progress + 5).coerceAtMost(60) })
    WearNavigationRow("Reset progress", onClick = { progress = 0 })
}

@Composable
private fun WearStatusExample() {
    LumenWearStatus("Ready to go", tone = LumenWearTone.Success, leading = {
        LumenIcon(LumenIcons.CircleCheck, contentDescription = null, size = LumenIconSize.Sm)
    })
    LumenWearStatus("Phone unavailable", tone = LumenWearTone.Warning)
    LumenWearStatus("Sync paused", tone = LumenWearTone.Neutral)
    LumenText("Use text and symbols alongside color.", variant = LumenTextVariant.Caption, tone = LumenTextTone.Soft)
}

@Composable
private fun WearMetricExample() {
    LumenWearMetric("Focus time", "42 min", modifier = Modifier.fillMaxWidth(), detail = "18 min to your goal")
    LumenWearMetric("Sessions", "3", modifier = Modifier.fillMaxWidth(), detail = "One more than yesterday", tone = LumenWearTone.Success)
}

@Composable
private fun WearListRowExample() {
    var selected by rememberSaveable { mutableStateOf("Morning focus") }
    LumenText("Choose a session", variant = LumenTextVariant.Caption, tone = LumenTextTone.Soft)
    Column(Modifier.selectableGroup(), verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
        for (title in listOf("Morning focus", "Afternoon reset", "Evening wind-down")) {
            WearNavigationRow(
                title,
                detail = if (title == selected) "Selected" else "Tap to select",
                selected = title == selected,
                onClick = { selected = title }
            )
        }
    }
}
