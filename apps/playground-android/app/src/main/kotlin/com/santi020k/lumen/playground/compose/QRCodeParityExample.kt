package com.santi020k.lumen.playground.compose

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import com.santi020k.lumen.LumenButton
import com.santi020k.lumen.LumenButtonIntent
import com.santi020k.lumen.LumenCheckbox
import com.santi020k.lumen.LumenControlSize
import com.santi020k.lumen.LumenMenu
import com.santi020k.lumen.LumenMenuItem
import com.santi020k.lumen.LumenQRCode
import com.santi020k.lumen.LumenQRCodeStyle
import com.santi020k.lumen.LumenSegmentedControl
import com.santi020k.lumen.LumenSelectionOption
import com.santi020k.lumen.LumenSpacing
import com.santi020k.lumen.LumenText

private const val QR_SAMPLE_URL = "https://lumen.santi020k.com"

private class QRChoice(val value: String, val en: String, val es: String)

// Mirrors the React Native playground: "auto" lets the module shape pick the marker corners.
private val qrShapes = listOf(
    QRChoice("square", "Square", "Cuadrado"),
    QRChoice("rounded", "Rounded", "Redondeado"),
    QRChoice("dots", "Dots", "Puntos"),
    QRChoice("fluid", "Fluid", "Fluido"),
    QRChoice("bars", "Bars", "Barras"),
    QRChoice("leaf", "Leaf", "Hoja")
)

private val qrCorners = listOf(
    QRChoice("auto", "Match the shape", "Según la forma"),
    QRChoice("square", "Square", "Cuadradas"),
    QRChoice("rounded", "Rounded", "Redondeadas"),
    QRChoice("circle", "Circle", "Círculo"),
    QRChoice("leaf", "Leaf", "Hoja")
)

private val qrColors = listOf(
    QRChoice("default", "Black on white", "Negro sobre blanco"),
    QRChoice("blue", "Blue", "Azul"),
    QRChoice("linear", "Linear gradient", "Degradado lineal"),
    QRChoice("radial", "Radial gradient", "Degradado radial"),
    QRChoice("corners", "Accent corners", "Esquinas de acento")
)

private fun qrStyle(shape: String, corner: String, color: String): LumenQRCodeStyle {
    val corners = corner.takeIf { it != "auto" }
    return when (color) {
        "blue" -> LumenQRCodeStyle(shape, corners, color = "#1d4ed8")
        "corners" -> LumenQRCodeStyle(shape, corners, color = "#1f2937", cornerColor = "#b91c1c")
        "linear" -> LumenQRCodeStyle(shape, corners, color = "#1d4ed8", gradientColor = "#7c3aed", gradient = "linear")
        "radial" -> LumenQRCodeStyle(shape, corners, color = "#7c3aed", gradientColor = "#1d4ed8", gradient = "radial")
        else -> LumenQRCodeStyle(shape, corners)
    }
}

@Composable
internal fun QRCodeParityExample() {
    var sample by remember { mutableStateOf("url") }
    var spanish by remember { mutableStateOf(false) }
    var shape by remember { mutableStateOf("square") }
    var corner by remember { mutableStateOf("auto") }
    var color by remember { mutableStateOf("default") }
    // The drawing caches by style identity, so rebuild the style only when a choice changes.
    val style = remember(shape, corner, color) { qrStyle(shape, corner, color) }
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
            style,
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
        // Design menus stay one row each, so narrow widths keep the code and labels readable.
        QRChoiceMenu(if (spanish) "Forma de los módulos" else "Module shape", qrShapes, shape, spanish) { shape = it }
        QRChoiceMenu(if (spanish) "Esquinas" else "Corners", qrCorners, corner, spanish) { corner = it }
        QRChoiceMenu(if (spanish) "Colores" else "Colors", qrColors, color, spanish) { color = it }
        LumenCheckbox(label = "Español", checked = spanish, onCheckedChange = { spanish = it })
    }
}

@Composable
private fun QRChoiceMenu(
    title: String,
    choices: List<QRChoice>,
    value: String,
    spanish: Boolean,
    onValueChange: (String) -> Unit
) {
    var expanded by remember { mutableStateOf(false) }
    fun label(choice: QRChoice) = if (spanish) choice.es else choice.en
    val current = choices.firstOrNull { it.value == value }?.let(::label).orEmpty()
    Box {
        // The button text names the setting and its current choice for sighted and screen reader users.
        LumenButton(
            onClick = { expanded = true },
            modifier = Modifier.fillMaxWidth(),
            intent = LumenButtonIntent.Outline,
            size = LumenControlSize.Sm
        ) { LumenText("$title: $current") }
        LumenMenu(
            expanded = expanded,
            onDismissRequest = { expanded = false },
            items = choices.map { choice ->
                LumenMenuItem(label(choice)) {
                    onValueChange(choice.value)
                    expanded = false
                }
            }
        )
    }
}
