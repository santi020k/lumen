package com.santi020k.lumen.playground.compose

import androidx.compose.foundation.layout.*
import androidx.compose.runtime.*
import com.santi020k.lumen.*

@Composable
fun RatingParityExample() {
    var value by remember { mutableStateOf(3) }
    var maximum by remember { mutableStateOf(5) }
    var readOnly by remember { mutableStateOf(false) }
    var disabled by remember { mutableStateOf(false) }
    var invalid by remember { mutableStateOf(false) }
    var spanish by remember { mutableStateOf(false) }
    val model = LumenRatingModel(if (invalid) 0 else maximum)
    Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
        LumenRating(if (spanish) "Calificación del ejemplo" else "Example rating", if (invalid) -3 else value, { invalid = false; value = it },
            maximum = if (invalid) 0 else maximum, enabled = !disabled, readOnly = readOnly,
            formatOption = { rating, total -> if (spanish) "Calificar $rating de $total" else "Rate $rating of $total" })
        LumenText(if (spanish) "Calificación: ${model.resolved(if (invalid) -3 else value)} de ${model.resolvedMaximum}" else "Rating: ${model.resolved(if (invalid) -3 else value)} of ${model.resolvedMaximum}",
            variant = LumenTextVariant.Caption, tone = LumenTextTone.Muted)
        PlaygroundTestControls(if (spanish) "Controles de prueba" else "Test controls") {
            LumenCheckbox("Español", spanish, { spanish = it })
            LumenCheckbox(if (spanish) "Solo lectura" else "Read only", readOnly, { readOnly = it })
            LumenCheckbox(if (spanish) "Deshabilitado" else "Disabled", disabled, { disabled = it })
            LumenCheckbox(if (spanish) "Valores inválidos" else "Invalid values", invalid, { invalid = it })
            LumenSegmentedControl(
                label = if (spanish) "Máximo" else "Maximum",
                options = listOf(1, 5, 10).map { LumenSelectionOption(it.toString(), it.toString()) },
                value = maximum.toString(),
                onValueChange = { invalid = false; maximum = it.toInt() }
            )
            PlaygroundQuietActions {
                PlaygroundQuietAction(if (spanish) "Sin calificar" else "Clear rating") { invalid = false; value = 0 }
                PlaygroundQuietAction(if (spanish) "Calificación máxima" else "Set maximum rating") { invalid = false; value = maximum }
            }
        }
    }
}
