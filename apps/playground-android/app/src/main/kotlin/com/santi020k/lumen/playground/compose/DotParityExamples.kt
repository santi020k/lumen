package com.santi020k.lumen.playground.compose

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.santi020k.lumen.*

internal val dotExampleNames = setOf("Dot field", "Dot shape", "Dot surface", "Dot status")

@Composable
internal fun DotParityExample(name: String) {
    Column(Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(LumenSpacing.Lg)) {
        when (name) {
            "Dot field" -> DotFieldExample()
            "Dot shape" -> DotShapeExample()
            "Dot surface" -> DotSurfaceExample()
            "Dot status" -> DotStatusExample()
        }
    }
}

@Composable
private fun DotFieldExample() {
    var density by remember { mutableStateOf(LumenDotDensity.Medium) }
    LumenDotField(Modifier.fillMaxWidth().height(360.dp), density = density) {
        Column(
            Modifier.padding(LumenSpacing.Md),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)
        ) {
            LumenText("Where I have been", variant = LumenTextVariant.Title)
            LumenText("Tap anywhere to send a ripple.", tone = LumenTextTone.Soft)
            LumenButton(onClick = { density = LumenDotDensity.entries[(density.ordinal + 1) % LumenDotDensity.entries.size] }) {
                LumenText("Density: ${density.name}")
            }
        }
    }
    LumenDotField(
        Modifier.fillMaxWidth(),
        density = LumenDotDensity.High,
        tone = LumenDotTone.Accent,
        interactive = false
    )
}

@Composable
private fun DotSurfaceExample() {
    var status by remember { mutableStateOf(LumenDotSurfaceStatus.Pending) }
    val label = when (status) {
        LumenDotSurfaceStatus.Pending -> "Adding your card"
        LumenDotSurfaceStatus.Ready -> "Card added"
        LumenDotSurfaceStatus.Error -> "The card could not be added"
    }
    LumenDotSurface(Modifier.fillMaxWidth().padding(vertical = LumenSpacing.Lg), status = status, label = label) {
        val colors = LocalLumenTheme.current.colors
        Column(
            Modifier
                .background(colors.brand, RoundedCornerShape(LumenRadius.Lg))
                .height(200.dp)
                .padding(LumenSpacing.Xl),
            verticalArrangement = Arrangement.SpaceBetween
        ) {
            Text("Travel card", color = colors.surface, style = MaterialTheme.typography.titleLarge)
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                Text("Ending in 4242", color = colors.surface)
                Text("09/30", color = colors.surface)
            }
        }
    }
    LumenText(label, Modifier.fillMaxWidth(), textAlign = TextAlign.Center)
    LumenSegmentedControl(
        label = "Result of the request",
        options = listOf(
            LumenSelectionOption("Pending", "Pending"),
            LumenSelectionOption("Ready", "Ready"),
            LumenSelectionOption("Error", "Error")
        ),
        value = status.name,
        onValueChange = { status = LumenDotSurfaceStatus.valueOf(it) }
    )
}

@Composable
private fun DotStatusExample() {
    var status by remember { mutableStateOf(LumenDotStatusState.Pending) }
    Row(Modifier.fillMaxWidth(), Arrangement.SpaceEvenly, Alignment.CenterVertically) {
        for (pattern in LumenDotStatusPattern.entries) {
            Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
                LumenDotStatus(status = status, pattern = pattern, size = LumenDotStatusSize.Lg)
                LumenText(pattern.name, tone = LumenTextTone.Soft)
            }
        }
    }
    Row(horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Md), verticalAlignment = Alignment.CenterVertically) {
        LumenDotStatus(status = status, size = LumenDotStatusSize.Md, label = "Upload: ${status.name}")
        LumenDotStatus(status = status, size = LumenDotStatusSize.Sm)
        LumenText(
            when (status) {
                LumenDotStatusState.Pending -> "Uploading three files"
                LumenDotStatusState.Success -> "Three files uploaded"
                LumenDotStatusState.Error -> "The upload stopped"
            }
        )
    }
    LumenButton(onClick = { status = LumenDotStatusState.entries[(status.ordinal + 1) % LumenDotStatusState.entries.size] }) {
        LumenDotStatus(status = status, size = LumenDotStatusSize.Sm, tone = LumenDotStatusTone.Inherit)
        LumenText("Next status")
    }
}

@Composable
private fun DotShapeExample() {
    var value by remember { mutableIntStateOf(320) }
    var isStarred by remember { mutableStateOf(true) }
    LumenDotShape("$value")
    LumenDotShape(
        painter = painterResource(if (isStarred) LumenIcons.Star.id else LumenIcons.Heart.id),
        label = if (isStarred) "Star" else "Heart",
        height = 160.dp,
        tone = LumenDotTone.Accent
    )
    LumenButton(onClick = {
        value += 85
        isStarred = !isStarred
    }) { LumenText("Next shape") }
}
