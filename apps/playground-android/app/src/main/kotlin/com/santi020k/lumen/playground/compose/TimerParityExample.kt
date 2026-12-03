package com.santi020k.lumen.playground.compose

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import com.santi020k.lumen.*
import java.util.Locale

@Composable
internal fun TimerParityExample() {
    var deadline by remember { mutableStateOf(System.currentTimeMillis() + 65_000L) }
    val start = remember { System.currentTimeMillis() - 3_665_000L }
    var completed by remember { mutableStateOf(false) }
    Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
        LumenTimer("Time remaining", to = deadline,
            units = listOf(LumenTimerUnit.Minutes, LumenTimerUnit.Seconds),
            announce = LumenTimerAnnounce.Complete, completeLabel = "Countdown finished",
            onComplete = { completed = true })
        LumenText(if (completed) "Countdown finished" else "Absolute time continues in the background.")
        LumenButton(onClick = {
            completed = false
            deadline = System.currentTimeMillis() + 5_000L
        }) { LumenText("Restart five-second countdown") }
        LumenTimer("Elapsed time", mode = LumenTimerMode.Elapsed, from = start,
            format = LumenTimerFormat.Units, locale = Locale.forLanguageTag("es-CO"))
        LumenTimer("Waiting for a deadline")
    }
}
