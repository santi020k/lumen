package com.santi020k.lumen.playground.compose

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import com.santi020k.lumen.LumenCheckbox
import com.santi020k.lumen.LumenQRCode
import com.santi020k.lumen.LumenSegmentedControl
import com.santi020k.lumen.LumenSelectionOption
import com.santi020k.lumen.LumenSpacing

private const val QR_SAMPLE_URL = "https://lumen.santi020k.com"

@Composable
internal fun QRCodeParityExample() {
    var sample by remember { mutableStateOf("url") }
    var spanish by remember { mutableStateOf(false) }
    val value = when (sample) {
        "unicode" -> "$QR_SAMPLE_URL/日本語?name=Molina🌞"
        "empty" -> ""
        "oversize" -> "A".repeat(10000)
        else -> QR_SAMPLE_URL
    }
    Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Lg)) {
        LumenQRCode(
            value,
            if (spanish) "Código QR de ejemplo" else "Example QR code",
            modifier = Modifier.align(Alignment.CenterHorizontally),
            errorLabel = if (spanish) "No se pudo generar el código QR" else "Unable to generate QR code",
            showValue = value.length < 200
        )
        // Quiet state controls: the encoded sample and the label language.
        LumenSegmentedControl(
            label = if (spanish) "Valor de ejemplo" else "Sample value",
            options = listOf(
                LumenSelectionOption("url", "URL"),
                LumenSelectionOption("unicode", "Unicode"),
                LumenSelectionOption("empty", if (spanish) "Vacío" else "Empty"),
                LumenSelectionOption("oversize", if (spanish) "Exceso" else "Oversize")
            ),
            value = sample,
            onValueChange = { sample = it },
            modifier = Modifier.fillMaxWidth()
        )
        LumenCheckbox(label = "Español", checked = spanish, onCheckedChange = { spanish = it })
    }
}
