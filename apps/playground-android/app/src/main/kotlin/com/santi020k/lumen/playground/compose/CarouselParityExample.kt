package com.santi020k.lumen.playground.compose

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.santi020k.lumen.*

@Composable
internal fun CarouselParityExample() {
    var index by remember { mutableStateOf(0) }
    var spanish by remember { mutableStateOf(false) }
    var disabled by remember { mutableStateOf(false) }
    var empty by remember { mutableStateOf(false) }
    var status by remember { mutableStateOf(LumenCarouselStatus.Ready) }
    val slides = if (spanish) listOf(
        CarouselTemplate("dashboard", "Panel", "Métricas, filtros y vistas guardadas."),
        CarouselTemplate("portfolio", "Portafolio", "Casos de estudio con diseño editorial."),
        CarouselTemplate("storefront", "Tienda", "Catálogo, carrito y pago.")
    ) else listOf(
        CarouselTemplate("dashboard", "Dashboard", "Metrics, filters, and saved views."),
        CarouselTemplate("portfolio", "Portfolio", "Case studies with editorial layouts."),
        CarouselTemplate("storefront", "Storefront", "Product grids, cart, and checkout.")
    )
    Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
        LumenCarousel(if (spanish) "Plantillas destacadas" else "Featured templates",
            if (empty) emptyList() else slides.map { LumenCarouselSlide(it.id, it.title) },
            index, { index = it }, height = 132.dp, disabled = disabled, status = status,
            labels = if (spanish) LumenCarouselLabels("Plantilla anterior", "Plantilla siguiente", "Sin plantillas", "Índice inválido",
                "Cargando plantillas", "No se pudieron cargar las plantillas", { slide, page, count -> "${slide.label}, plantilla ${page + 1} de $count" })
            else LumenCarouselLabels("Previous template", "Next template")) { slide, _ ->
            val template = slides.firstOrNull { it.id == slide.id }
            LumenCard(Modifier.fillMaxSize(), padding = LumenSurfacePadding.Lg) {
                Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)) {
                    LumenText(slide.label, variant = LumenTextVariant.Label)
                    if (template != null) LumenText(template.description, variant = LumenTextVariant.Caption, tone = LumenTextTone.Soft)
                }
            }
        }
        PlaygroundTestControls(if (spanish) "Controles de prueba" else "Test controls") {
            LumenCheckbox("Español", spanish, { spanish = it })
            LumenCheckbox(if (spanish) "Deshabilitado" else "Disabled", disabled, { disabled = it })
            LumenCheckbox(if (spanish) "Vacío" else "Empty", empty, { empty = it })
            LumenCheckbox(if (spanish) "Cargando" else "Loading", status == LumenCarouselStatus.Loading,
                { status = if (it) LumenCarouselStatus.Loading else LumenCarouselStatus.Ready })
            LumenCheckbox("Error", status == LumenCarouselStatus.Error,
                { status = if (it) LumenCarouselStatus.Error else LumenCarouselStatus.Ready })
            PlaygroundQuietActions {
                PlaygroundQuietAction(if (spanish) "Índice inválido" else "Invalid index") { index = 99 }
                PlaygroundQuietAction(if (spanish) "Restaurar" else "Restore") { index = 0; empty = false; status = LumenCarouselStatus.Ready }
            }
            LumenText(if (spanish) "Índice: $index" else "Index: $index", variant = LumenTextVariant.Caption, tone = LumenTextTone.Muted)
        }
    }
}

private data class CarouselTemplate(val id: String, val title: String, val description: String)
