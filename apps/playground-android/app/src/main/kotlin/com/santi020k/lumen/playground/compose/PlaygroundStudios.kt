// cspell:words Compacto Estándar Accesibilidad Ajustar Ancho Animatable Cada Compara Desactivado Detiene Esquema Foto Fotos Indicadores
// cspell:words Objetivo Patrones Repite Resultado Temas activadas ajustan ancho animados aparecen aplica aumento
// cspell:words cada cambiar completa completan componente conservan cortarse cuando decorativo descenso doce edita
// cspell:words elegido enviar espera esquemas estados formas foto generados gráficos historial inmediato instante
// cspell:words lecturas luego lugar mientras mismos muestra nueva pantalla recientes reducido rellenos respeta
// cspell:words suben sueltos tamaños tonos táctil veces viajan visto
// cspell:words Movimiento Apariencia Estudios Volver inicio Quitar favoritos Añadir catálogo Densidad Baja Media Alta Tono Marca Acento Neutro Calma alrededor contenido Responder toque Patrón Estado Pendiente Listo Correcto Superficie Forma Texto Estrella Corazón Toca ondas puntos Pase estudio Añadiendo añadido pudo añadir Subiendo archivos subidos subida detuvo Reducir movimiento animaciones Android están desactivadas ya reduce Entrada Repetir Indicador Transiciones Expandir guardar hojas Exposición Saturación Calidez Restablecer exposición saturación calidez Editada Comparar edición Lago Costa Revelar Lado Antes Después Deshacer Restablecer ediciones edición Toque doble control restablecerlo Arrastra divisor comparar Almacenamiento usado Cargando Segmentos Vivo Solicitudes minuto Última lectura Tema Claro Oscuro Sistema Vista previa Tamaño texto estrecho Idioma Publicar Borrador Notificaciones Progreso lanzamiento Hecho
package com.santi020k.lumen.playground.compose

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.ColorMatrix
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.painter.Painter
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import com.santi020k.lumen.LocalLumenTheme
import com.santi020k.lumen.LumenBadge
import com.santi020k.lumen.LumenBadgeTone
import com.santi020k.lumen.LumenButton
import com.santi020k.lumen.LumenButtonGroup
import com.santi020k.lumen.LumenButtonIntent
import com.santi020k.lumen.LumenCard
import com.santi020k.lumen.LumenCardVariant
import com.santi020k.lumen.LumenChartDatum
import com.santi020k.lumen.LumenChartSeries
import com.santi020k.lumen.LumenChartTone
import com.santi020k.lumen.LumenChartX
import com.santi020k.lumen.LumenCheckbox
import com.santi020k.lumen.LumenControlSize
import com.santi020k.lumen.LumenDotDensity
import com.santi020k.lumen.LumenDotField
import com.santi020k.lumen.LumenDotShape
import com.santi020k.lumen.LumenDotStatus
import com.santi020k.lumen.LumenDotStatusPattern
import com.santi020k.lumen.LumenDotStatusSize
import com.santi020k.lumen.LumenDotStatusState
import com.santi020k.lumen.LumenDotSurface
import com.santi020k.lumen.LumenDotSurfaceStatus
import com.santi020k.lumen.LumenDotTone
import com.santi020k.lumen.LumenGauge
import com.santi020k.lumen.LumenGaugeSize
import com.santi020k.lumen.LumenIcon
import com.santi020k.lumen.LumenIconButton
import com.santi020k.lumen.LumenIconResource
import com.santi020k.lumen.LumenIcons
import com.santi020k.lumen.LumenImage
import com.santi020k.lumen.LumenImageComparison
import com.santi020k.lumen.LumenImageComparisonHandle
import com.santi020k.lumen.LumenImageComparisonLabelPlacement
import com.santi020k.lumen.LumenImageComparisonMode
import com.santi020k.lumen.LumenImageComparisonStage
import com.santi020k.lumen.LumenImageRadius
import com.santi020k.lumen.LumenLineChart
import com.santi020k.lumen.LumenMetricTone
import com.santi020k.lumen.LumenMotion
import com.santi020k.lumen.LumenProgress
import com.santi020k.lumen.LumenSegmentedControl
import com.santi020k.lumen.LumenSelectionOption
import com.santi020k.lumen.LumenSlider
import com.santi020k.lumen.LumenSliderPrecision
import com.santi020k.lumen.LumenSpacing
import com.santi020k.lumen.LumenSparkline
import com.santi020k.lumen.LumenStat
import com.santi020k.lumen.LumenStatDensity
import com.santi020k.lumen.LumenSurface
import com.santi020k.lumen.LumenSurfacePadding
import com.santi020k.lumen.LumenSurfaceRadius
import com.santi020k.lumen.LumenSurfaceTone
import com.santi020k.lumen.LumenText
import com.santi020k.lumen.LumenTextField
import com.santi020k.lumen.LumenTextTone
import com.santi020k.lumen.LumenTextVariant
import com.santi020k.lumen.LumenThemeScope
import com.santi020k.lumen.LumenToggle
import java.text.NumberFormat
import kotlin.math.pow
import kotlin.math.roundToInt
import kotlin.math.sin
import kotlinx.coroutines.delay

/** The release the curated Home section and hero mark describe. */
internal const val PlaygroundReleaseMark = "7.2"

/** Interactive pages opened from Home. Each one keeps its own back navigation. */
internal enum class PlaygroundStudio {
    Dots,
    Motion,
    Photos,
    Data,
    Appearance;

    val icon: LumenIconResource
        get() = when (this) {
            Dots -> LumenIcons.Grid3x3
            Motion -> LumenIcons.Sparkles
            Photos -> LumenIcons.Images
            Data -> LumenIcons.Gauge
            Appearance -> LumenIcons.Palette
        }

    /** The catalog category with the components this studio uses. */
    val catalogCategory: String
        get() = when (this) {
            Dots, Appearance -> "Foundations"
            Motion -> "Feedback"
            Photos, Data -> "Data"
        }
}

@Composable
internal fun PlaygroundStudio.title(): String = when (this) {
    PlaygroundStudio.Dots -> tr("Dots", "Puntos")
    PlaygroundStudio.Motion -> tr("Motion", "Movimiento")
    PlaygroundStudio.Photos -> tr("Photos", "Fotos")
    PlaygroundStudio.Data -> tr("Data", "Datos")
    PlaygroundStudio.Appearance -> tr("Appearance", "Apariencia")
}

@Composable
internal fun PlaygroundStudio.summary(): String = when (this) {
    PlaygroundStudio.Dots -> tr("Fields, status, surfaces and shapes", "Campos, estados, superficies y formas")
    PlaygroundStudio.Motion -> tr("Replay transitions, respect reduced motion", "Repite transiciones y respeta el movimiento reducido")
    PlaygroundStudio.Photos -> tr("Compare and edit with precision sliders", "Compara y edita con controles de precisión")
    PlaygroundStudio.Data -> tr("Live gauges and charts", "Indicadores y gráficos en vivo")
    PlaygroundStudio.Appearance -> tr("Themes, schemes, text size and language", "Temas, esquemas, tamaño de texto e idioma")
}

/** The app-level appearance state a studio may change. */
internal data class StudioAppearance(
    val themePreset: PlaygroundThemePreset,
    val onThemePresetChange: (PlaygroundThemePreset) -> Unit,
    val scheme: PlaygroundScheme,
    val onSchemeChange: (PlaygroundScheme) -> Unit,
    val reduceMotion: Boolean,
    val onReduceMotionChange: (Boolean) -> Unit,
    val language: PlaygroundLanguage,
    val onLanguageChange: (PlaygroundLanguage) -> Unit
)

@Composable
internal fun StudioScreen(
    studio: PlaygroundStudio,
    favorite: Boolean,
    onToggleFavorite: () -> Unit,
    onBack: () -> Unit,
    onOpenCatalog: (category: String) -> Unit,
    appearance: StudioAppearance,
    onOpenCreate: (seed: String) -> Unit = {}
) {
    PlaygroundPage { layout ->
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm),
                verticalAlignment = Alignment.CenterVertically
            ) {
                LumenButton(onClick = onBack, intent = LumenButtonIntent.Quiet) {
                    LumenIcon(LumenIcons.ArrowLeft, contentDescription = null)
                    Spacer(Modifier.width(LumenSpacing.Sm))
                    Text(tr("Back to Home", "Volver al inicio"))
                }
                Spacer(Modifier.weight(1f))
                LumenIconButton(
                    name = LumenIcons.Star,
                    contentDescription = if (favorite) {
                        tr("Remove ${studio.title()} from favorites", "Quitar ${studio.title()} de favoritos")
                    } else {
                        tr("Add ${studio.title()} to favorites", "Añadir ${studio.title()} a favoritos")
                    },
                    onClick = onToggleFavorite,
                    intent = if (favorite) LumenButtonIntent.Primary else LumenButtonIntent.Secondary
                )
            }
        }
        item {
            Row(
                horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Md),
                verticalAlignment = Alignment.CenterVertically
            ) {
                PlaygroundIconTile(studio.icon, size = 48.dp)
                Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)) {
                    PlaygroundDisplayTitle(studio.title())
                    LumenText(studio.summary(), tone = LumenTextTone.Soft)
                }
            }
        }
        when (studio) {
            PlaygroundStudio.Dots -> item { DotsStudio(layout.wide, onOpenCreate) }
            PlaygroundStudio.Motion -> item { MotionStudio(layout.wide, appearance, onOpenCreate) }
            PlaygroundStudio.Photos -> item { PhotosStudio(layout.wide, onOpenCreate) }
            PlaygroundStudio.Data -> item { DataStudio(layout.wide, onOpenCreate) }
            PlaygroundStudio.Appearance -> item { AppearanceStudio(layout.wide, appearance) }
        }
        item {
            PlaygroundGroup {
                PlaygroundLinkRow(
                    title = tr("Open ${studio.catalogCategory} in the catalog", "Abrir ${studio.catalogCategory} en el catálogo"),
                    description = tr("Every component with its states", "Cada componente con sus estados"),
                    icon = catalogCategoryIcon(studio.catalogCategory),
                    onClick = { onOpenCatalog(studio.catalogCategory) }
                )
            }
        }
    }
}

/** Two studio panels side by side on wide windows and stacked on phones or large text. */
@Composable
private fun StudioColumns(wide: Boolean, vararg panels: @Composable () -> Unit) {
    if (wide) {
        Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xl)) {
            panels.toList().chunked(2).forEach { pair ->
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Xl)) {
                    pair.forEach { panel -> Box(Modifier.weight(1f)) { panel() } }
                    if (pair.size == 1) Spacer(Modifier.weight(1f))
                }
            }
        }
    } else {
        Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xl)) { panels.forEach { it() } }
    }
}

/** A titled studio card. */
@Composable
private fun StudioPanel(title: String, caption: String? = null, content: @Composable () -> Unit) {
    LumenCard(modifier = Modifier.fillMaxWidth(), padding = LumenSurfacePadding.Lg) {
        Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
            Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                LumenText(title, modifier = Modifier.semantics { heading() }, variant = LumenTextVariant.Label)
                if (caption != null) LumenText(caption, variant = LumenTextVariant.Caption, tone = LumenTextTone.Muted)
            }
            content()
        }
    }
}

// Dots

@Composable
private fun DotsStudio(wide: Boolean, onOpenCreate: (String) -> Unit) {
    val reduced = LocalPlaygroundReducedMotion.current
    var density by rememberSaveable { mutableStateOf(LumenDotDensity.Medium) }
    var tone by rememberSaveable { mutableStateOf(LumenDotTone.Accent) }
    var calm by rememberSaveable { mutableStateOf(true) }
    var touch by rememberSaveable { mutableStateOf(true) }
    var pattern by rememberSaveable { mutableStateOf(LumenDotStatusPattern.Ripple) }
    var status by rememberSaveable { mutableStateOf(LumenDotStatusState.Pending) }
    var surface by rememberSaveable { mutableStateOf(LumenDotSurfaceStatus.Pending) }
    var shapeKind by rememberSaveable { mutableStateOf("text") }
    var shapeText by rememberSaveable { mutableStateOf("7.2") }

    StudioColumns(
        wide,
        {
            StudioPanel(tr("Field", "Campo"), tr("Tap the field to send a ripple.", "Toca el campo para enviar ondas.")) {
                LumenSurface(
                    modifier = Modifier.fillMaxWidth(),
                    tone = LumenSurfaceTone.Muted,
                    padding = LumenSurfacePadding.None,
                    radius = LumenSurfaceRadius.Md
                ) {
                    LumenDotField(
                        modifier = Modifier.fillMaxWidth().height(220.dp),
                        density = density,
                        tone = tone,
                        calm = calm,
                        interactive = touch && !reduced
                    ) {
                        LumenText("Lumen", variant = LumenTextVariant.Title)
                    }
                }
                LumenSegmentedControl(
                    label = tr("Density", "Densidad"),
                    options = listOf(
                        LumenSelectionOption(LumenDotDensity.Low.name, tr("Low", "Baja")),
                        LumenSelectionOption(LumenDotDensity.Medium.name, tr("Medium", "Media")),
                        LumenSelectionOption(LumenDotDensity.High.name, tr("High", "Alta"))
                    ),
                    value = density.name,
                    onValueChange = { density = LumenDotDensity.valueOf(it) }
                )
                LumenSegmentedControl(
                    label = tr("Tone", "Tono"),
                    options = listOf(
                        LumenSelectionOption(LumenDotTone.Brand.name, tr("Brand", "Marca")),
                        LumenSelectionOption(LumenDotTone.Accent.name, tr("Accent", "Acento")),
                        LumenSelectionOption(LumenDotTone.Neutral.name, tr("Neutral", "Neutro"))
                    ),
                    value = tone.name,
                    onValueChange = { tone = LumenDotTone.valueOf(it) }
                )
                LumenToggle(tr("Calm around content", "Calma alrededor del contenido"), calm, { calm = it })
                LumenToggle(
                    label = tr("Respond to touch", "Responder al toque"),
                    checked = touch && !reduced,
                    onCheckedChange = { touch = it },
                    enabled = !reduced,
                    description = if (reduced) tr("Off while motion is reduced.", "Desactivado mientras el movimiento está reducido.") else null
                )
            }
        },
        {
            StudioPanel(tr("Status", "Estado"), tr("Patterns while pending, then a check or a cross.", "Patrones mientras espera y luego un visto o una cruz.")) {
                val statusLabel = when (status) {
                    LumenDotStatusState.Pending -> tr("Uploading three files", "Subiendo tres archivos")
                    LumenDotStatusState.Success -> tr("Three files uploaded", "Tres archivos subidos")
                    LumenDotStatusState.Error -> tr("The upload stopped", "La subida se detuvo")
                }
                Column(Modifier.fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
                    LumenDotStatus(status = status, pattern = pattern, size = LumenDotStatusSize.Lg)
                    LumenText(statusLabel, textAlign = TextAlign.Center)
                }
                LumenSegmentedControl(
                    label = tr("Pattern", "Patrón"),
                    options = LumenDotStatusPattern.entries.map { LumenSelectionOption(it.name, it.name) },
                    value = pattern.name,
                    onValueChange = { pattern = LumenDotStatusPattern.valueOf(it) }
                )
                LumenSegmentedControl(
                    label = tr("State", "Estado"),
                    options = listOf(
                        LumenSelectionOption(LumenDotStatusState.Pending.name, tr("Pending", "Pendiente")),
                        LumenSelectionOption(LumenDotStatusState.Success.name, tr("Success", "Correcto")),
                        LumenSelectionOption(LumenDotStatusState.Error.name, "Error")
                    ),
                    value = status.name,
                    onValueChange = { status = LumenDotStatusState.valueOf(it) }
                )
            }
        },
        {
            StudioPanel(tr("Surface", "Superficie"), tr("Loose dots settle into the content once it is ready.", "Los puntos sueltos forman el contenido cuando está listo.")) {
                val label = when (surface) {
                    LumenDotSurfaceStatus.Pending -> tr("Adding your studio pass", "Añadiendo tu pase de estudio")
                    LumenDotSurfaceStatus.Ready -> tr("Studio pass added", "Pase de estudio añadido")
                    LumenDotSurfaceStatus.Error -> tr("The pass could not be added", "No se pudo añadir el pase")
                }
                LumenDotSurface(Modifier.fillMaxWidth(), status = surface, label = label) {
                    LumenCard(variant = LumenCardVariant.Accent, padding = LumenSurfacePadding.Lg) {
                        Column(Modifier.fillMaxWidth().heightIn(min = 120.dp), verticalArrangement = Arrangement.SpaceBetween) {
                            LumenText(tr("Studio pass", "Pase de estudio"), variant = LumenTextVariant.Title)
                            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                LumenText("Lumen $PlaygroundReleaseMark", tone = LumenTextTone.Soft)
                                LumenText("No. 0072", tone = LumenTextTone.Soft)
                            }
                        }
                    }
                }
                LumenText(label, Modifier.fillMaxWidth(), textAlign = TextAlign.Center, tone = LumenTextTone.Soft)
                LumenSegmentedControl(
                    label = tr("Request result", "Resultado de la solicitud"),
                    options = listOf(
                        LumenSelectionOption(LumenDotSurfaceStatus.Pending.name, tr("Pending", "Pendiente")),
                        LumenSelectionOption(LumenDotSurfaceStatus.Ready.name, tr("Ready", "Listo")),
                        LumenSelectionOption(LumenDotSurfaceStatus.Error.name, "Error")
                    ),
                    value = surface.name,
                    onValueChange = { surface = LumenDotSurfaceStatus.valueOf(it) }
                )
            }
        },
        {
            StudioPanel(tr("Shape", "Forma"), tr("The same dots travel to each new shape.", "Los mismos puntos viajan a cada forma nueva.")) {
                Box(Modifier.fillMaxWidth().heightIn(min = 120.dp), contentAlignment = Alignment.Center) {
                    when (shapeKind) {
                        "star" -> LumenDotShape(painterResource(LumenIcons.Star.id), label = tr("Star", "Estrella"), height = 120.dp, tone = tone, interactive = !reduced)
                        "heart" -> LumenDotShape(painterResource(LumenIcons.Heart.id), label = tr("Heart", "Corazón"), height = 120.dp, tone = tone, interactive = !reduced)
                        else -> LumenDotShape(shapeText.ifBlank { "Lumen" }, tone = tone, interactive = !reduced)
                    }
                }
                LumenSegmentedControl(
                    label = tr("Shape", "Forma"),
                    options = listOf(
                        LumenSelectionOption("text", tr("Text", "Texto")),
                        LumenSelectionOption("star", tr("Star", "Estrella")),
                        LumenSelectionOption("heart", tr("Heart", "Corazón"))
                    ),
                    value = shapeKind,
                    onValueChange = { shapeKind = it }
                )
                if (shapeKind == "text") {
                    LumenTextField(
                        value = shapeText,
                        onValueChange = { shapeText = it.take(MaxDotShapeLength) },
                        label = tr("Shape text", "Texto de la forma"),
                        description = tr("Up to $MaxDotShapeLength characters.", "Hasta $MaxDotShapeLength caracteres."),
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            }
        },
        { StudioCreateLink(dotsStudioSeed(density, tone), onOpenCreate) }
    )
}

private const val MaxDotShapeLength = 6
private const val ReplayResetMillis = 160L

// Motion

@Composable
private fun MotionStudio(wide: Boolean, appearance: StudioAppearance, onOpenCreate: (String) -> Unit) {
    val reduced = LocalPlaygroundReducedMotion.current
    val systemReduced = rememberSystemReducedMotion()
    var replay by rememberSaveable { mutableIntStateOf(0) }
    var gaugeTarget by rememberSaveable { mutableFloatStateOf(78f) }
    // A replay empties the gauge briefly so it fills again; slider moves follow the target directly.
    var emptied by remember { mutableStateOf(false) }
    LaunchedEffect(replay) {
        if (replay > 0 && !reduced) {
            emptied = true
            delay(ReplayResetMillis)
            emptied = false
        }
    }
    val gaugeValue = if (emptied) 0f else gaugeTarget

    Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xl)) {
        PlaygroundGroup {
            PlaygroundGroupRow(
                tr("Reduce motion", "Reducir movimiento"),
                if (systemReduced) {
                    tr("Android animations are off, so motion is already reduced.", "Las animaciones de Android están desactivadas, así que el movimiento ya se reduce.")
                } else {
                    tr("Applies to every studio in this app", "Se aplica a todos los estudios de la aplicación")
                },
                LumenIcons.ZapOff
            ) {
                LumenToggle(
                    label = tr("Reduce motion", "Reducir movimiento"),
                    checked = appearance.reduceMotion || systemReduced,
                    onCheckedChange = appearance.onReduceMotionChange,
                    showLabel = false,
                    enabled = !systemReduced
                )
            }
        }
        LumenButton(onClick = { replay += 1 }) {
            LumenIcon(LumenIcons.RotateCcw, contentDescription = null)
            Spacer(Modifier.width(LumenSpacing.Sm))
            Text(tr("Replay all", "Repetir todo"))
        }
        StudioColumns(
            wide,
            {
                StudioPanel(tr("Entrance", "Entrada"), if (reduced) tr("Shown at once while motion is reduced.", "Se muestra de inmediato con el movimiento reducido.") else tr("Rows fade and rise in order.", "Las filas aparecen y suben en orden.")) {
                    listOf(
                        tr("Draft saved", "Borrador guardado") to LumenIcons.Check,
                        tr("Notifications on", "Notificaciones activadas") to LumenIcons.Bell,
                        tr("Release ready", "Lanzamiento listo") to LumenIcons.Rocket
                    ).forEachIndexed { index, (label, icon) ->
                        StaggeredEntrance(index, replay, reduced) {
                            LumenSurface(Modifier.fillMaxWidth(), tone = LumenSurfaceTone.Muted, padding = LumenSurfacePadding.Md) {
                                Row(horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Md), verticalAlignment = Alignment.CenterVertically) {
                                    LumenIcon(icon, contentDescription = null)
                                    LumenText(label, variant = LumenTextVariant.Label)
                                }
                            }
                        }
                    }
                }
            },
            {
                StudioPanel(tr("Gauge", "Indicador"), tr("Animated fills settle instantly when motion is reduced.", "Los rellenos animados se completan al instante con el movimiento reducido.")) {
                    Box(Modifier.fillMaxWidth(), contentAlignment = Alignment.Center) {
                        LumenGauge(
                            label = tr("Release progress", "Progreso del lanzamiento"),
                            value = gaugeValue,
                            size = LumenGaugeSize.Large,
                            animated = !reduced,
                            valueLabel = percent(gaugeValue)
                        )
                    }
                    LumenSlider(
                        label = tr("Target", "Objetivo"),
                        value = gaugeTarget,
                        onValueChange = { gaugeTarget = it },
                        valueRange = 0f..100f,
                        valueLabel = percent(gaugeTarget)
                    )
                }
            },
            {
                StudioPanel(tr("Expand, save and sheets", "Expandir, guardar y hojas")) { MotionExample() }
            }
        )
        StudioCreateLink(motionStudioSeed(gaugeTarget, reduced), onOpenCreate)
    }
}

/** Fades and lifts [content] after a stagger each time [replay] changes; reduced motion shows it at once. */
@Composable
private fun StaggeredEntrance(index: Int, replay: Int, reduced: Boolean, content: @Composable () -> Unit) {
    val progress = remember { Animatable(if (reduced) 1f else 0f) }
    val lift = with(LocalDensity.current) { 16.dp.toPx() }
    LaunchedEffect(replay, reduced) {
        if (reduced) {
            progress.snapTo(1f)
            return@LaunchedEffect
        }
        progress.snapTo(0f)
        delay(index * 90L)
        progress.animateTo(1f, tween(LumenMotion.StandardDurationMillis))
    }
    Box(Modifier.graphicsLayer {
        alpha = progress.value
        translationY = (1f - progress.value) * lift
    }) { content() }
}

// Photos

private enum class PhotoControl { Exposure, Saturation, Warmth, Divider }

private data class PhotoEdit(val control: PhotoControl, val before: Float)

/** Draws [source] through [filter], so the comparison shows a live edit of the same art. */
private class FilteredPainter(private val source: Painter, private val filter: ColorFilter?) : Painter() {
    override val intrinsicSize: Size get() = source.intrinsicSize
    override fun DrawScope.onDraw() {
        with(source) { draw(size, colorFilter = filter) }
    }
}

/** Saturation, then exposure in stops, then warmth as a red and blue offset. */
internal fun photoEditMatrix(exposure: Float, saturation: Float, warmth: Float): ColorMatrix {
    val gain = 2f.pow(exposure)
    val shift = warmth * 28f
    val matrix = ColorMatrix(
        floatArrayOf(
            gain, 0f, 0f, 0f, shift,
            0f, gain, 0f, 0f, 0f,
            0f, 0f, gain, 0f, -shift,
            0f, 0f, 0f, 1f, 0f
        )
    )
    // `a *= b` stores a · b, which applies b to a color first; saturation must run before the tone.
    matrix *= ColorMatrix().apply { setToSaturation(saturation) }
    return matrix
}

@Composable
private fun PhotosStudio(wide: Boolean, onOpenCreate: (String) -> Unit) {
    val language = LocalPlaygroundLanguage.current
    var photo by rememberSaveable { mutableStateOf("lake") }
    var exposure by rememberSaveable { mutableFloatStateOf(0.2f) }
    var saturation by rememberSaveable { mutableFloatStateOf(1.25f) }
    var warmth by rememberSaveable { mutableFloatStateOf(0.3f) }
    var divider by rememberSaveable { mutableFloatStateOf(0.5f) }
    var mode by rememberSaveable { mutableStateOf(LumenImageComparisonMode.Reveal) }
    val history = remember { mutableStateListOf<PhotoEdit>() }
    val source = if (photo == "coast") rememberCoastLandscape() else rememberBrandLandscape()
    val edited = remember(source, exposure, saturation, warmth) {
        FilteredPainter(source, ColorFilter.colorMatrix(photoEditMatrix(exposure, saturation, warmth)))
    }
    fun record(control: PhotoControl): (Float, Float) -> Unit = { before, _ -> history.add(PhotoEdit(control, before)) }
    fun undo() {
        val edit = history.removeLastOrNull() ?: return
        when (edit.control) {
            PhotoControl.Exposure -> exposure = edit.before
            PhotoControl.Saturation -> saturation = edit.before
            PhotoControl.Warmth -> warmth = edit.before
            PhotoControl.Divider -> divider = edit.before
        }
    }

    StudioColumns(
        wide,
        {
            StudioPanel(tr("Compare", "Comparar"), tr("Drag the photo divider to compare.", "Arrastra el divisor de la foto para comparar.")) {
                Box(Modifier.fillMaxWidth().clip(MaterialTheme.shapes.large)) {
                    LumenImageComparison(
                        label = tr("Compare the photo edit", "Comparar la edición de la foto"),
                        before = source,
                        after = edited,
                        value = divider,
                        onValueChange = { divider = it },
                        stage = LumenImageComparisonStage.FullBleed,
                        beforeLabel = tr("Original", "Original"),
                        afterLabel = tr("Edited", "Editada"),
                        aspectRatio = 1.5f,
                        locale = language.locale,
                        mode = mode,
                        labelPlacement = LumenImageComparisonLabelPlacement.Overlay,
                        handle = LumenImageComparisonHandle.Interactive,
                        onEditingCompleted = record(PhotoControl.Divider)
                    )
                }
                LumenSegmentedControl(
                    label = tr("View", "Vista"),
                    options = listOf(
                        LumenSelectionOption(LumenImageComparisonMode.Reveal.name, tr("Reveal", "Revelar")),
                        LumenSelectionOption(LumenImageComparisonMode.SideBySide.name, tr("Side by side", "Lado a lado")),
                        LumenSelectionOption(LumenImageComparisonMode.Before.name, tr("Before", "Antes")),
                        LumenSelectionOption(LumenImageComparisonMode.After.name, tr("After", "Después"))
                    ),
                    value = mode.name,
                    onValueChange = { mode = LumenImageComparisonMode.valueOf(it) }
                )
                LumenSegmentedControl(
                    label = tr("Photo", "Foto"),
                    options = listOf(
                        LumenSelectionOption("lake", tr("Lake", "Lago")),
                        LumenSelectionOption("coast", tr("Coast", "Costa"))
                    ),
                    value = photo,
                    onValueChange = { photo = it }
                )
            }
        },
        {
            StudioPanel(tr("Adjust", "Ajustar"), tr("Double-tap a slider to reset it.", "Toca dos veces un control para restablecerlo.")) {
                LumenSlider(
                    label = tr("Exposure", "Exposición"),
                    value = exposure,
                    onValueChange = { exposure = it },
                    precision = LumenSliderPrecision(neutralValue = 0f, resettable = true, resetLabel = tr("Reset exposure", "Restablecer exposición"), hapticDetents = emptyList()),
                    valueRange = -1f..1f,
                    valueLabel = signed(exposure, language),
                    onEditingCompleted = record(PhotoControl.Exposure)
                )
                LumenSlider(
                    label = tr("Saturation", "Saturación"),
                    value = saturation,
                    onValueChange = { saturation = it },
                    precision = LumenSliderPrecision(neutralValue = 1f, resettable = true, resetLabel = tr("Reset saturation", "Restablecer saturación"), hapticDetents = emptyList()),
                    valueRange = 0f..2f,
                    valueLabel = percent(saturation * 100f),
                    onEditingCompleted = record(PhotoControl.Saturation)
                )
                LumenSlider(
                    label = tr("Warmth", "Calidez"),
                    value = warmth,
                    onValueChange = { warmth = it },
                    precision = LumenSliderPrecision(neutralValue = 0f, resettable = true, resetLabel = tr("Reset warmth", "Restablecer calidez"), hapticDetents = listOf(-0.5f, 0f, 0.5f)),
                    valueRange = -1f..1f,
                    valueLabel = signed(warmth, language),
                    onEditingCompleted = record(PhotoControl.Warmth)
                )
                LumenText(
                    tr(
                        if (history.size == 1) "1 edit in history" else "${history.size} edits in history",
                        if (history.size == 1) "1 edición en el historial" else "${history.size} ediciones en el historial"
                    ),
                    variant = LumenTextVariant.Caption,
                    tone = LumenTextTone.Muted
                )
                LumenButtonGroup {
                    LumenButton(onClick = ::undo, enabled = history.isNotEmpty(), intent = LumenButtonIntent.Secondary) {
                        LumenIcon(LumenIcons.Undo2, contentDescription = null)
                        Spacer(Modifier.width(LumenSpacing.Sm))
                        Text(tr("Undo", "Deshacer"))
                    }
                    LumenButton(
                        onClick = {
                            exposure = 0f
                            saturation = 1f
                            warmth = 0f
                            history.clear()
                        },
                        // A reset with nothing to reset would only discard the undo history.
                        enabled = exposure != 0f || saturation != 1f || warmth != 0f,
                        intent = LumenButtonIntent.Quiet
                    ) { Text(tr("Reset edits", "Restablecer ediciones")) }
                }
            }
        },
        { StudioCreateLink(photosStudioSeed(saturation, warmth), onOpenCreate) }
    )
}

// Data

private fun liveSample(tick: Int): Double = 52.0 + 18.0 * sin(tick * 0.55) + 9.0 * sin(tick * 1.7)

@Composable
private fun DataStudio(wide: Boolean, onOpenCreate: (String) -> Unit) {
    val language = LocalPlaygroundLanguage.current
    var value by rememberSaveable { mutableFloatStateOf(64f) }
    var gaugeSize by rememberSaveable { mutableStateOf(LumenGaugeSize.Standard) }
    var segmented by rememberSaveable { mutableStateOf(false) }
    var loading by rememberSaveable { mutableStateOf(false) }
    var live by rememberSaveable { mutableStateOf(true) }
    var tick by rememberSaveable { mutableIntStateOf(12) }
    val reduced = LocalPlaygroundReducedMotion.current
    LaunchedEffect(live) {
        while (live) {
            delay(LiveIntervalMillis)
            tick += 1
        }
    }
    val window = (tick - LiveWindow + 1..tick).toList()
    val samples = window.map(::liveSample)
    val tone = when {
        value >= 85f -> LumenMetricTone.Danger
        value >= 65f -> LumenMetricTone.Warning
        else -> LumenMetricTone.Success
    }
    val gaugeLabel = tr("Storage used", "Almacenamiento usado")

    StudioColumns(
        wide,
        {
            StudioPanel(tr("Gauge", "Indicador")) {
                Box(Modifier.fillMaxWidth(), contentAlignment = Alignment.Center) {
                    LumenGauge(
                        label = gaugeLabel,
                        value = value,
                        size = gaugeSize,
                        loadingLabel = if (loading) tr("Loading", "Cargando") else null,
                        animated = !reduced,
                        valueLabel = percent(value),
                        tone = tone,
                        segments = if (segmented) 10 else null
                    )
                }
                LumenSegmentedControl(
                    label = tr("Size", "Tamaño"),
                    options = listOf(
                        LumenSelectionOption(LumenGaugeSize.Compact.name, tr("Compact", "Compacto")),
                        LumenSelectionOption(LumenGaugeSize.Standard.name, tr("Standard", "Estándar")),
                        LumenSelectionOption(LumenGaugeSize.Large.name, tr("Large", "Grande"))
                    ),
                    value = gaugeSize.name,
                    onValueChange = { gaugeSize = LumenGaugeSize.valueOf(it) }
                )
                LumenSlider(
                    label = gaugeLabel,
                    value = value,
                    onValueChange = { value = it },
                    valueRange = 0f..100f,
                    valueLabel = percent(value),
                    tone = tone
                )
                LumenToggle(tr("Segments", "Segmentos"), segmented, { segmented = it })
                LumenToggle(tr("Loading", "Cargando"), loading, { loading = it })
            }
        },
        {
            StudioPanel(tr("Live chart", "Gráfico en vivo"), tr("Synthetic data generated on this device.", "Datos sintéticos generados en este dispositivo.")) {
                val latest = samples.last()
                val previous = samples[samples.lastIndex - 1]
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Md), verticalAlignment = Alignment.CenterVertically) {
                    LumenStat(
                        label = tr("Requests per minute", "Solicitudes por minuto"),
                        value = NumberFormat.getIntegerInstance(language.locale).format(latest.roundToInt()),
                        modifier = Modifier.weight(1f),
                        detail = if (latest >= previous) tr("Rising", "En aumento") else tr("Falling", "En descenso"),
                        density = LumenStatDensity.Compact,
                        tone = if (latest >= previous) LumenMetricTone.Success else LumenMetricTone.Warning
                    )
                    LumenSparkline(samples, tr("Recent requests", "Solicitudes recientes"), Modifier.width(96.dp).height(40.dp), tone = LumenChartTone.Accent)
                }
                LumenLineChart(
                    series = listOf(
                        LumenChartSeries(
                            id = "requests",
                            label = tr("Requests", "Solicitudes"),
                            tone = LumenChartTone.Accent,
                            data = window.zip(samples) { index, sample ->
                                LumenChartDatum("t$index", LumenChartX.Number(index.toDouble()), sample)
                            }
                        )
                    ),
                    label = tr("Requests per minute over the last twelve readings", "Solicitudes por minuto en las últimas doce lecturas"),
                    area = true,
                    showData = false
                )
                LumenToggle(tr("Live updates", "Actualizaciones en vivo"), live, { live = it })
            }
        },
        { StudioCreateLink(dataStudioSeed(value), onOpenCreate) }
    )
}

private const val LiveWindow = 12
private const val LiveIntervalMillis = 1_400L

// Appearance

@Composable
private fun AppearanceStudio(wide: Boolean, appearance: StudioAppearance) {
    var textScale by rememberSaveable { mutableStateOf("1.0") }
    var narrow by rememberSaveable { mutableStateOf(false) }
    val preset = appearance.themePreset

    StudioColumns(
        wide,
        {
            StudioPanel(tr("Theme", "Tema"), "${preset.label} · ${preset.description}") {
                ThemeSwatchGrid(appearance.themePreset, appearance.onThemePresetChange, maxColumns = 4)
                LumenSegmentedControl(
                    label = tr("Color scheme", "Esquema de color"),
                    options = schemePickerOrder.map { scheme ->
                        LumenSelectionOption(
                            scheme.name,
                            when (scheme) {
                                PlaygroundScheme.Light -> tr("Light", "Claro")
                                PlaygroundScheme.Dark -> tr("Dark", "Oscuro")
                                else -> tr("System", "Sistema")
                            }
                        )
                    },
                    value = appearance.scheme.name,
                    onValueChange = { appearance.onSchemeChange(PlaygroundScheme.valueOf(it)) }
                )
            }
        },
        {
            StudioPanel(tr("Light and dark", "Claro y oscuro"), tr("The selected theme in both schemes.", "El tema elegido en ambos esquemas.")) {
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
                    listOf(false, true).forEach { dark ->
                        Box(Modifier.weight(1f)) {
                            LumenThemeScope(preset.named, darkTheme = dark, preset = preset.shared) {
                                LumenSurface(Modifier.fillMaxWidth(), tone = LumenSurfaceTone.Canvas, padding = LumenSurfacePadding.Md) {
                                    Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
                                        LumenText(if (dark) tr("Dark", "Oscuro") else tr("Light", "Claro"), variant = LumenTextVariant.Label)
                                        LumenBadge("Lumen $PlaygroundReleaseMark", tone = LumenBadgeTone.Accent)
                                        LumenButton(onClick = {}, size = LumenControlSize.Sm) { Text(tr("Publish", "Publicar")) }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        },
        {
            StudioPanel(tr("Text size and width", "Tamaño de texto y ancho"), tr("Preview without changing Android settings.", "Vista previa sin cambiar los ajustes de Android.")) {
                LumenSegmentedControl(
                    label = tr("Text size", "Tamaño de texto"),
                    options = listOf("1.0" to "100%", "1.3" to "130%", "2.0" to "200%").map { LumenSelectionOption(it.first, it.second) },
                    value = textScale,
                    onValueChange = { textScale = it }
                )
                LumenToggle(tr("Narrow width", "Ancho estrecho"), narrow, { narrow = it })
                val density = LocalDensity.current
                CompositionLocalProvider(LocalDensity provides Density(density.density, fontScale = textScale.toFloat())) {
                    AccessibilitySample(Modifier.then(if (narrow) Modifier.widthIn(max = 280.dp) else Modifier.fillMaxWidth()))
                }
            }
        },
        {
            StudioPanel(tr("Accessibility and language", "Accesibilidad e idioma")) {
                LumenToggle(
                    label = tr("Reduce motion", "Reducir movimiento"),
                    checked = appearance.reduceMotion,
                    onCheckedChange = appearance.onReduceMotionChange,
                    description = tr("Stops decorative motion across the studios.", "Detiene el movimiento decorativo en los estudios.")
                )
                LumenSegmentedControl(
                    label = tr("Language", "Idioma"),
                    options = PlaygroundLanguage.entries.map { LumenSelectionOption(it.name, it.label) },
                    value = appearance.language.name,
                    onValueChange = { appearance.onLanguageChange(PlaygroundLanguage.valueOf(it)) }
                )
            }
        }
    )
}

@Composable
private fun AccessibilitySample(modifier: Modifier) {
    var checked by remember { mutableStateOf(true) }
    LumenSurface(modifier, tone = LumenSurfaceTone.Muted, padding = LumenSurfacePadding.Md) {
        Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
            LumenText(tr("Weekly review", "Revisión semanal"), variant = LumenTextVariant.Title)
            LumenText(
                tr("Labels wrap instead of clipping, and controls keep their touch targets.", "Las etiquetas se ajustan en lugar de cortarse y los controles conservan su área táctil."),
                tone = LumenTextTone.Soft
            )
            LumenCheckbox(
                label = tr("Screen reader pass complete", "Revisión con lector de pantalla completa"),
                checked = checked,
                onCheckedChange = { checked = it }
            )
            LumenProgress(value = 3f, max = 4f, label = tr("Review progress", "Progreso de la revisión"))
        }
    }
}

// Formatting

@Composable
private fun percent(value: Float): String =
    NumberFormat.getPercentInstance(LocalPlaygroundLanguage.current.locale).format((value / 100f).toDouble())

private fun signed(value: Float, language: PlaygroundLanguage): String {
    val rounded = (value * 100f).roundToInt() / 100f
    val number = NumberFormat.getNumberInstance(language.locale).apply {
        minimumFractionDigits = 2
        maximumFractionDigits = 2
    }.format(rounded.toDouble())
    return if (rounded > 0f) "+$number" else number
}

/** A live glimpse of each studio for the Home cards. Previews never take touches from the card. */
@Composable
internal fun StudioPreview(studio: PlaygroundStudio, modifier: Modifier = Modifier) {
    val colors = LocalLumenTheme.current.colors
    Box(modifier.fillMaxWidth().height(StudioPreviewHeight), contentAlignment = Alignment.Center) {
        when (studio) {
            PlaygroundStudio.Dots -> LumenDotField(
                Modifier.fillMaxWidth().height(StudioPreviewHeight),
                density = LumenDotDensity.High,
                tone = LumenDotTone.Accent,
                interactive = false
            )
            PlaygroundStudio.Motion -> LumenDotStatus(pattern = LumenDotStatusPattern.Orbit, size = LumenDotStatusSize.Md)
            PlaygroundStudio.Photos -> LumenImage(
                rememberBrandLandscape(),
                label = null,
                modifier = Modifier.fillMaxWidth().height(StudioPreviewHeight),
                radius = LumenImageRadius.Md
            )
            PlaygroundStudio.Data -> LumenGauge(
                label = tr("Storage used", "Almacenamiento usado"),
                value = 64f,
                size = LumenGaugeSize.Compact,
                valueLabel = percent(64f),
                tone = LumenMetricTone.Accent
            )
            PlaygroundStudio.Appearance -> Row(horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm), verticalAlignment = Alignment.CenterVertically) {
                LumenText("Aa", variant = LumenTextVariant.Title)
                listOf(colors.brandSolid, colors.accent, colors.success).forEach { color ->
                    Box(Modifier.padding(2.dp).size(20.dp).background(color, CircleShape))
                }
            }
        }
    }
}

private val StudioPreviewHeight = 96.dp
