package com.santi020k.lumen.playground.wear

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import com.santi020k.lumen.LocalLumenTheme
import com.santi020k.lumen.LumenIcon
import com.santi020k.lumen.LumenIconName
import com.santi020k.lumen.LumenIconSize
import com.santi020k.lumen.LumenWearActionRow
import com.santi020k.lumen.LumenWearStatus
import com.santi020k.lumen.LumenWearToggle
import com.santi020k.lumen.LumenWearTone
import com.santi020k.lumen.LumenWearValueStepper

@Composable
internal fun WearActionRowExample() {
    var running by rememberSaveable { mutableStateOf(false) }
    val colors = LocalLumenTheme.current.colors
    LumenWearActionRow(
        label = if (running) "Pause focus session" else "Start focus session",
        detail = "Ten minutes of quiet time",
        onClick = { running = !running },
        leading = {
            LumenIcon(if (running) LumenIconName.Pause else LumenIconName.Play,
                contentDescription = null, size = LumenIconSize.Sm, tint = colors.ink)
        }
    )
    LumenWearStatus(if (running) "Running" else "Ready", tone = LumenWearTone.Success)
}

@Composable
internal fun WearToggleExample() {
    var reminders by rememberSaveable { mutableStateOf(true) }
    LumenWearToggle(
        "Reminders",
        reminders,
        { reminders = it },
        detail = "Before each session",
        onLabel = "On",
        offLabel = "Off"
    )
    LumenWearToggle(
        "Sync reminders",
        false,
        {},
        detail = "Connect your phone",
        enabled = false,
        onLabel = "On",
        offLabel = "Off"
    )
}

@Composable
internal fun WearValueStepperExample() {
    var minutes by rememberSaveable { mutableIntStateOf(10) }
    LumenWearValueStepper(
        label = "Focus duration",
        value = minutes,
        onValueChange = { minutes = it },
        valueRange = 5..30,
        step = 5,
        formatValue = { "$it min" }
    )
}
