// cspell:words Abre atenuada Lanzar Activada pasada últimos siete Activado
// cspell:words Ajustes vista previa Texto grande Espaciado compacto Comparar estados Estilo Restablecer Ampliar Reducir
// cspell:words Abrir demostración Lista Galería Iconos Icono texto Insignia Ancho completo vivo Modo Predeterminado
// cspell:words Seleccionado Mixto Desactivado Apagado Encendido Solo lectura Relleno Pestaña desactivada componentes
// cspell:words Explorar Sincronización conexión Contraste revisado Revisado Frecuencia Diario Semanal Cada mañana Lunes
// cspell:words Rango Semana Día actualizaciones Puntuación ejemplo Nombre proyecto Formato Negrita Cursiva Volumen
// cspell:words Progreso subida Avanzar Reiniciar Estado cortos Activo Borrador Sincronización falló restaurada Mostrar
// cspell:words fallo Resolver Cargando ejemplo Obteniendo datos locales Sesiones semanales última Meta diaria Restablecer
// cspell:words meta Añadir Notas versión tarjetas guardan propio estado mientras navegas Iconos acciones etiquetadas
// cspell:words área táctil Tipografía tema todos tonos Intenciones tamaños carga Filtros seleccionables Varias opciones
// cspell:words Acciones relacionadas fila ajuste nombrado Confirmaciones independientes opción entre pocas Elige
// cspell:words Cambia contenido Puntúa muestra Escribe nombre valor dentro rango determinado Etiquetas estado breves
// cspell:words Resultados línea indeterminada métrica contexto hacia objetivo tendencia compacta Detalle expandible
// cspell:words Enviar correo dirección completa Guardando cambios Guardar Bandeja Archivo Publicar Publicando Detener
// cspell:words Aprobado Cambios solicitados Aprobar Solicitar Completado completar Marcado Título Cuerpo texto tono suave
// cspell:words Leyenda apagado Marcar Sólido Tintado Contorno Compacto Redondeado Tarjeta Descriptivo Anillo Fila
// cspell:words Mosaico Pista Subrayado Píldora Estándar Repartido Conectado Separado Continuo pasos etiqueta
// cspell:words Estrellas Corazones Números Mínimo
package com.santi020k.lumen.playground.compose

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.Saver
import androidx.compose.runtime.saveable.listSaver
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.Placeable
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.layout.positionInRoot
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import com.santi020k.lumen.LumenAlert
import com.santi020k.lumen.LumenAlertVariant
import com.santi020k.lumen.LumenBadge
import com.santi020k.lumen.LumenBadgeTone
import com.santi020k.lumen.LumenButton
import com.santi020k.lumen.LumenButtonGroup
import com.santi020k.lumen.LumenButtonIntent
import com.santi020k.lumen.LumenCard
import com.santi020k.lumen.LumenCardVariant
import com.santi020k.lumen.LumenCheckbox
import com.santi020k.lumen.LumenCheckboxAppearance
import com.santi020k.lumen.LumenChip
import com.santi020k.lumen.LumenControlSize
import com.santi020k.lumen.LumenDisclosure
import com.santi020k.lumen.LumenDisclosureVariant
import com.santi020k.lumen.LumenGauge
import com.santi020k.lumen.LumenIcon
import com.santi020k.lumen.LumenIconButton
import com.santi020k.lumen.LumenIconResource
import com.santi020k.lumen.LumenIconSize
import com.santi020k.lumen.LumenIcons
import com.santi020k.lumen.LumenMetricTone
import com.santi020k.lumen.LumenPicker
import com.santi020k.lumen.LumenPickerOption
import com.santi020k.lumen.LumenProgress
import com.santi020k.lumen.LumenRadioAppearance
import com.santi020k.lumen.LumenRadioGroup
import com.santi020k.lumen.LumenRating
import com.santi020k.lumen.LumenRatingAppearance
import com.santi020k.lumen.LumenSectionHeader
import com.santi020k.lumen.LumenSegmentedControl
import com.santi020k.lumen.LumenSegmentedControlAppearance
import com.santi020k.lumen.LumenSelectionOption
import com.santi020k.lumen.LumenSlider
import com.santi020k.lumen.LumenSliderAppearance
import com.santi020k.lumen.LumenSpacing
import com.santi020k.lumen.LumenSparkline
import com.santi020k.lumen.LumenSpinner
import com.santi020k.lumen.LumenStat
import com.santi020k.lumen.LumenStatDensity
import com.santi020k.lumen.LumenSurfacePadding
import com.santi020k.lumen.LumenTabs
import com.santi020k.lumen.LumenTabsAppearance
import com.santi020k.lumen.LumenTabsStyle
import com.santi020k.lumen.LumenText
import com.santi020k.lumen.LumenTextField
import com.santi020k.lumen.LumenTextFieldAppearance
import com.santi020k.lumen.LumenTextTone
import com.santi020k.lumen.LumenTextVariant
import com.santi020k.lumen.LumenToggle
import com.santi020k.lumen.LumenToggleAppearance
import com.santi020k.lumen.LumenToggleGroup
import com.santi020k.lumen.LumenToggleGroupAppearance
import com.santi020k.lumen.LumenToggleOption

/** How the Library browses the catalog: live examples first, or every component as a list. */
internal enum class PlaygroundCatalogView(val label: String, val spanishLabel: String) {
    List("List", "Lista"),
    Gallery("Gallery", "Galería");

    companion object {
        fun fromSaved(value: String): PlaygroundCatalogView = entries.firstOrNull { it.name == value } ?: List
    }
}

/** One live, interactive gallery card for a catalog component. Names stay the public component names. */
internal data class PlaygroundGalleryEntry(val name: String, val summary: String, val spanishSummary: String = summary)

/**
 * Curated live examples by category. Each name must exist in the generated catalog; the
 * gallery skips any that do not, so a catalog change never shows a stale card.
 * The editable project name belongs to the card and never changes the Library search.
 */
private val galleryCuration: Map<String, List<PlaygroundGalleryEntry>> = mapOf(
    "Foundations" to listOf(
        PlaygroundGalleryEntry("Icon button", "Labeled icon actions with a touch target", "Acciones con icono etiquetadas y área táctil"),
        PlaygroundGalleryEntry("Text", "Theme typography in every tone", "Tipografía del tema en todos los tonos")
    ),
    "Actions" to listOf(
        PlaygroundGalleryEntry("Button", "Intents, sizes and loading", "Intenciones, tamaños y carga"),
        PlaygroundGalleryEntry("Chip", "Selectable filters", "Filtros seleccionables"),
        PlaygroundGalleryEntry("Toggle group", "Multiple choices", "Varias opciones"),
        PlaygroundGalleryEntry("Button group", "Related actions in one row", "Acciones relacionadas en una fila")
    ),
    "Forms" to listOf(
        PlaygroundGalleryEntry("Toggle", "A named on or off setting", "Un ajuste nombrado de encendido o apagado"),
        PlaygroundGalleryEntry("Checkbox", "Independent confirmations", "Confirmaciones independientes"),
        PlaygroundGalleryEntry("Segmented control", "One choice from a few", "Una opción entre pocas"),
        PlaygroundGalleryEntry("Radio group", "Choose one option", "Elige una opción"),
        PlaygroundGalleryEntry("Tabs", "Switch content", "Cambia el contenido"),
        PlaygroundGalleryEntry("Rating", "Score a sample", "Puntúa una muestra"),
        PlaygroundGalleryEntry("Text field", "Enter a name", "Escribe un nombre"),
        PlaygroundGalleryEntry("Slider", "A value within a range", "Un valor dentro de un rango")
    ),
    "Feedback" to listOf(
        PlaygroundGalleryEntry("Progress", "Determinate progress", "Progreso determinado"),
        PlaygroundGalleryEntry("Badge", "Short status labels", "Etiquetas de estado breves"),
        PlaygroundGalleryEntry("Alert", "Inline outcomes", "Resultados en línea"),
        PlaygroundGalleryEntry("Spinner", "Indeterminate loading", "Carga indeterminada")
    ),
    "Data" to listOf(
        PlaygroundGalleryEntry("Stat", "A metric with context", "Una métrica con contexto"),
        PlaygroundGalleryEntry("Gauge", "A value toward a goal", "Un valor hacia un objetivo"),
        PlaygroundGalleryEntry("Sparkline", "A compact trend", "Una tendencia compacta"),
        PlaygroundGalleryEntry("Disclosure", "Expandable detail", "Detalle expandible")
    )
)

/** Gallery cards for one catalog [category], limited to components the live catalog contains. */
internal fun playgroundGalleryEntries(category: String): List<PlaygroundGalleryEntry> {
    val names = playgroundSections.firstOrNull { it.title == category }?.names ?: return emptyList()
    return galleryCuration[category].orEmpty().filter { it.name in names }
}

/** Catalog components in [category] that have no gallery card yet; the full list holds them. */
internal fun playgroundGalleryRemaining(category: String): Int {
    val total = playgroundSections.firstOrNull { it.title == category }?.names?.size ?: return 0
    return total - playgroundGalleryEntries(category).size
}

/**
 * The gallery grid's lines as card indices, in reading order: [expanded] takes a line of its own
 * and the rest fill lines of [columns]. Cards keep their composition order, so expanding one never
 * moves another card's state.
 */
internal fun galleryRows(count: Int, columns: Int, expanded: Int?): List<List<Int>> {
    val perRow = columns.coerceAtLeast(1)
    val rows = mutableListOf<List<Int>>()
    var current = mutableListOf<Int>()
    for (index in 0 until count.coerceAtLeast(0)) {
        if (index == expanded) {
            if (current.isNotEmpty()) rows += current
            rows += listOf(index)
            current = mutableListOf()
            continue
        }
        current += index
        if (current.size == perRow) {
            rows += current
            current = mutableListOf()
        }
    }
    if (current.isNotEmpty()) rows += current
    return rows
}

/**
 * How far to scroll so a card header that moved from [before] to [after] (root y, px) stays put.
 * Sub-pixel moves are ignored so a settled layout never nudges the list.
 */
internal fun galleryAnchorShift(before: Float, after: Float): Float {
    val shift = after - before
    return if (kotlin.math.abs(shift) < 1f) 0f else shift
}

/** A card header waiting to be held in place after its card expands or collapses. */
private data class GalleryAnchor(val name: String, val top: Float)

/**
 * A category's gallery: live cards in [columns], then a link to the category's full list.
 * Expanding or collapsing a card can collapse another card above it, so the toggled card's header
 * is held where the reader tapped it: [onAnchorShift] receives the pixels the list must scroll.
 */
@Composable
internal fun PlaygroundGallerySection(
    section: PlaygroundSection,
    columns: Int,
    showHeading: Boolean,
    compact: Boolean,
    largeText: Boolean,
    onOpenComponent: (String) -> Unit,
    onBrowseCategory: () -> Unit,
    modifier: Modifier = Modifier,
    onAnchorShift: (Float) -> Unit = {}
) {
    val entries = playgroundGalleryEntries(section.title)
    val remaining = playgroundGalleryRemaining(section.title)
    var expandedName by rememberSaveable(section.title) { mutableStateOf<String?>(null) }
    val expandedIndex = entries.indexOfFirst { it.name == expandedName }.takeIf { it >= 0 }
    val headerTops = remember(section.title) { mutableMapOf<String, Float>() }
    var anchor by remember(section.title) { mutableStateOf<GalleryAnchor?>(null) }
    // The toggled header reports its new place in the frame that applies the change; drop a stale
    // anchor after that so a later scroll is never mistaken for a layout jump.
    LaunchedEffect(anchor) {
        if (anchor != null) {
            withFrameNanos {}
            anchor = null
        }
    }
    Column(modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
        if (showHeading) LumenSectionHeader(title = section.title, count = section.names.size.toString())
        Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
            GalleryGrid(columns = columns, expanded = expandedIndex) {
                entries.forEach { entry ->
                    key(entry.name) {
                        PlaygroundGalleryCard(
                            entry = entry,
                            compact = compact,
                            largeText = largeText,
                            expanded = entry.name == expandedName,
                            onExpandedChange = {
                                headerTops[entry.name]?.let { top -> anchor = GalleryAnchor(entry.name, top) }
                                expandedName = if (it) entry.name else null
                            },
                            onHeaderTop = { top ->
                                headerTops[entry.name] = top
                                val pending = anchor
                                if (pending != null && pending.name == entry.name) {
                                    anchor = null
                                    val shift = galleryAnchorShift(pending.top, top)
                                    if (shift != 0f) onAnchorShift(shift)
                                }
                            },
                            onOpen = { onOpenComponent(entry.name) }
                        )
                    }
                }
            }
            if (remaining > 0) {
                PlaygroundGroup {
                    PlaygroundLinkRow(
                        title = if (entries.isEmpty()) {
                            tr("Browse ${section.names.size} ${section.title} components", "Explorar ${section.names.size} componentes de ${catalogCategoryLabel(section.title)}")
                        } else {
                            tr("$remaining more in ${section.title}", "$remaining más en ${catalogCategoryLabel(section.title)}")
                        },
                        description = tr("Open the full list with a demo for each", "Abre la lista completa con una demostración de cada uno"),
                        icon = catalogCategoryIcon(section.title),
                        onClick = onBrowseCategory
                    )
                }
            }
        }
    }
}

/** Lays the cards out with [galleryRows]: equal columns, and a full-width line for the expanded card. */
@Composable
private fun GalleryGrid(columns: Int, expanded: Int?, content: @Composable () -> Unit) {
    Layout(content = content, modifier = Modifier.fillMaxWidth()) { childrenToMeasure, constraints ->
        val width = constraints.maxWidth
        val gap = LumenSpacing.Md.roundToPx()
        val placed = mutableListOf<Triple<Placeable, Int, Int>>()
        var y = 0
        galleryRows(childrenToMeasure.size, columns, expanded).forEachIndexed { line, row ->
            val span = if (row.singleOrNull() == expanded && expanded != null) 1 else columns.coerceAtLeast(1)
            val cell = ((width - gap * (span - 1)) / span).coerceAtLeast(0)
            if (line > 0) y += gap
            val placeables = row.map { childrenToMeasure[it].measure(Constraints.fixedWidth(cell)) }
            placeables.forEachIndexed { column, placeable -> placed += Triple(placeable, column * (cell + gap), y) }
            y += placeables.maxOfOrNull { it.height } ?: 0
        }
        layout(width, y) { placed.forEach { (placeable, x, top) -> placeable.placeRelative(x, top) } }
    }
}

/** Library-wide preview settings. Comparing states stacks on phones and sits side by side when wide. */
@Composable
internal fun GallerySettings(large: Boolean, compact: Boolean, onLarge: (Boolean) -> Unit, onCompact: (Boolean) -> Unit) {
    var expanded by rememberSaveable { mutableStateOf(false) }
    var compare by rememberSaveable { mutableStateOf(false) }
    LumenDisclosure(
        title = tr("Preview settings", "Ajustes de vista previa"), expanded = expanded,
        onExpandedChange = { expanded = it }, variant = LumenDisclosureVariant.Unframed
    ) {
        Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
            LumenToggle(label = tr("Larger text", "Texto grande"), checked = large, onCheckedChange = onLarge)
            LumenToggle(label = tr("Compact spacing", "Espaciado compacto"), checked = compact, onCheckedChange = onCompact)
            LumenToggle(label = tr("Compare states", "Comparar estados"), checked = compare, onCheckedChange = { compare = it })
            if (compare) {
                GalleryAdaptiveGrid(galleryStates("Checkbox")) { state ->
                    GalleryStateCell(galleryStateLabel(state)) { PlaygroundGalleryState("Checkbox", LumenCheckboxAppearance.Solid.name, state) }
                }
                LumenTextField(
                    "demo", {}, label = tr("Email", "Correo"),
                    modifier = Modifier.fillMaxWidth(),
                    errorMessage = tr("Enter a complete email address.", "Escribe una dirección de correo completa.")
                )
                LumenButton(onClick = {}, loading = true, loadingLabel = tr("Saving changes", "Guardando cambios")) {
                    LumenText(tr("Save", "Guardar"))
                }
            }
        }
    }
}

/** The style ids a card can switch between, in picker order. The first is each component's default. */
internal fun galleryLooks(name: String): List<String> = when (name) {
    "Checkbox" -> LumenCheckboxAppearance.entries.map { it.name }
    "Toggle" -> LumenToggleAppearance.entries.map { it.name }
    "Radio group" -> LumenRadioAppearance.entries.map { it.name }
    "Toggle group" -> LumenToggleGroupAppearance.entries.map { it.name }
    "Slider" -> LumenSliderAppearance.entries.map { it.name }
    "Tabs" -> LumenTabsAppearance.entries.map { it.name } + galleryTabsContentLooks
    "Segmented control" -> LumenSegmentedControlAppearance.entries.map { it.name }
    "Rating" -> LumenRatingAppearance.entries.map { it.name }
    "Text field" -> LumenTextFieldAppearance.entries.map { it.name }
    else -> emptyList()
}

/** Tabs styles beyond the drawn appearances: what each tab shows. */
private val galleryTabsContentLooks = listOf("IconLabel", "IconOnly", "Badge", "FullWidth")

/** The [LumenTabsStyle] a Tabs gallery style id selects, with [icons] and [badges] for the sample tabs. */
internal fun galleryTabsStyle(
    look: String,
    icons: Map<String, LumenIconResource> = emptyMap(),
    badges: Map<String, String> = emptyMap()
): LumenTabsStyle = when (look) {
    "IconLabel" -> LumenTabsStyle(icons = icons)
    "IconOnly" -> LumenTabsStyle(icons = icons, iconOnly = true)
    "Badge" -> LumenTabsStyle(appearance = LumenTabsAppearance.Underline, badges = badges)
    "FullWidth" -> LumenTabsStyle(fullWidth = true)
    else -> LumenTabsStyle(appearance = LumenTabsAppearance.entries.firstOrNull { it.name == look } ?: LumenTabsAppearance.Track)
}

/** The states a card's States view compares, as ids; components without looks have none. */
internal fun galleryStates(name: String): List<String> = when (name) {
    "Checkbox" -> listOf("Default", "Selected", "Mixed", "Disabled")
    "Toggle" -> listOf("Off", "On", "Disabled")
    "Radio group", "Toggle group" -> listOf("Default", "Selected", "Disabled")
    "Slider", "Tabs", "Segmented control" -> listOf("Default", "Disabled")
    "Rating" -> listOf("Default", "ReadOnly", "Disabled")
    "Text field" -> listOf("Default", "Filled", "Error", "Disabled")
    else -> emptyList()
}

/** The three ways an expanded card previews its component. */
// Recompute on a style change, even before the next drag. Keep the continuous draft intact.
internal fun galleryVolume(value: Float, continuous: Boolean): Float =
    if (continuous) value else kotlin.math.round(value / 10f) * 10f

internal enum class GalleryPreviewMode { Live, Compare, States }

/** The 1-based position of [look] among [looks], clamped so a stale saved index still reads sensibly. */
internal fun galleryLookPosition(looks: List<String>, index: Int): Int =
    if (looks.isEmpty()) 0 else index.coerceIn(0, looks.lastIndex) + 1

/** English and Spanish names for every gallery style id; ids shared by components read the same. */
internal val galleryLookLabels: Map<String, Pair<String, String>> = mapOf(
    "Solid" to ("Solid" to "Sólido"),
    "Tinted" to ("Tinted" to "Tintado"),
    "Outlined" to ("Outlined" to "Contorno"),
    "Compact" to ("Compact" to "Compacto"),
    "Rounded" to ("Rounded" to "Redondeado"),
    "Circular" to ("Circular" to "Circular"),
    "Card" to ("Card" to "Tarjeta"),
    "Descriptive" to ("Descriptive" to "Descriptivo"),
    "Ring" to ("Ring" to "Anillo"),
    "Trailing" to ("Trailing" to "Al final"),
    "Row" to ("Row" to "Fila"),
    "Tile" to ("Tile" to "Mosaico"),
    "Icon" to ("Icon" to "Icono"),
    "Icons" to ("Icons" to "Iconos"),
    "Horizontal" to ("Horizontal" to "Horizontal"),
    "Track" to ("Track" to "Pista"),
    "Underline" to ("Underline" to "Subrayado"),
    "Pill" to ("Pill" to "Píldora"),
    "IconLabel" to ("Icon + label" to "Icono y texto"),
    "IconOnly" to ("Icon only" to "Solo icono"),
    "Badge" to ("Badge" to "Insignia"),
    "FullWidth" to ("Full width" to "Ancho completo"),
    "Standard" to ("Standard" to "Estándar"),
    "Fill" to ("Fill" to "Repartido"),
    "Connected" to ("Connected" to "Conectado"),
    "Separated" to ("Separated" to "Separado"),
    "Continuous" to ("Continuous" to "Continuo"),
    "Stepped" to ("Stepped" to "Por pasos"),
    "Labeled" to ("Labeled" to "Con etiqueta"),
    "Stars" to ("Stars" to "Estrellas"),
    "Hearts" to ("Hearts" to "Corazones"),
    "Numbers" to ("Numbers" to "Números"),
    "Filled" to ("Filled" to "Relleno"),
    "Minimal" to ("Minimal" to "Mínimo")
)

/** The reader-facing name of a style id; an id without a label shows as itself. */
internal fun galleryLookName(look: String, spanish: Boolean): String =
    galleryLookLabels[look]?.let { if (spanish) it.second else it.first } ?: look

@Composable
private fun galleryLookLabel(look: String): String =
    galleryLookName(look, LocalPlaygroundLanguage.current == PlaygroundLanguage.Spanish)

/** Whether a card's "Style n of m" count fits beside its picker at [widthDp] and [fontScale]. */
internal fun galleryStyleCountBeside(widthDp: Float, fontScale: Float): Boolean =
    widthDp >= 280f * fontScale.coerceAtLeast(1f)

/**
 * Whether the Library header moves its view control to a second line: it does when the title,
 * the control's [controlMin] width and the [trailing] action don't fit in [available] with [gap]s.
 * All values share one unit.
 */
internal fun libraryHeaderStacks(available: Float, title: Float, controlMin: Float, trailing: Float, gap: Float): Boolean =
    title + controlMin + trailing + gap * 2 > available

/** An estimate, in dp, of the narrowest a segmented control with [labels] reads without clipping. */
internal fun librarySegmentMinWidth(labels: List<String>, fontScale: Float): Float {
    val longest = labels.maxOfOrNull { it.length } ?: 0
    return labels.size * (longest * 8.5f * fontScale.coerceAtLeast(1f) + 40f)
}

/**
 * Everything a reader can change in a card's live example, held by the card so Compare cells start
 * from, and share, the live values. The defaults are the pristine example; the checkbox pair starts
 * checked and unchecked so every style shows both states.
 */
internal data class GallerySample(
    val liked: Boolean = false,
    val loading: Boolean = false,
    val chip: String = "design",
    val decision: String = "",
    val sync: Boolean = true,
    val reviewed: Boolean = true,
    val layoutReviewed: Boolean = false,
    val frequency: String = "day",
    val range: String = "day",
    val score: Int = 4,
    val text: String = "",
    val formats: List<String> = listOf("bold"),
    val view: String = "week",
    val volume: Float = 60f,
    val progress: Int = 40,
    val resolved: Boolean = false,
    val goal: Int = 70,
    val notesOpen: Boolean = false,
    val digest: Boolean = false
)

/** [sample] as bundle-safe values, in a fixed order that [gallerySampleFromSaved] reads back. */
internal fun gallerySampleToSaved(sample: GallerySample): List<Any> = with(sample) {
    listOf(
        liked, loading, chip, decision, sync, reviewed, layoutReviewed, frequency, range, score, text,
        ArrayList(formats), view, volume, progress, resolved, goal, notesOpen, digest
    )
}

/** The sample saved by [gallerySampleToSaved]; a missing or mistyped value keeps its default. */
internal fun gallerySampleFromSaved(values: List<Any?>): GallerySample {
    val d = GallerySample()
    fun flag(i: Int, fallback: Boolean) = values.getOrNull(i) as? Boolean ?: fallback
    fun text(i: Int, fallback: String) = values.getOrNull(i) as? String ?: fallback
    fun whole(i: Int, fallback: Int) = values.getOrNull(i) as? Int ?: fallback
    fun real(i: Int, fallback: Float) = values.getOrNull(i) as? Float ?: fallback
    fun texts(i: Int, fallback: List<String>) = (values.getOrNull(i) as? List<*>)?.filterIsInstance<String>() ?: fallback
    return GallerySample(
        liked = flag(0, d.liked), loading = flag(1, d.loading), chip = text(2, d.chip), decision = text(3, d.decision),
        sync = flag(4, d.sync), reviewed = flag(5, d.reviewed), layoutReviewed = flag(6, d.layoutReviewed),
        frequency = text(7, d.frequency), range = text(8, d.range), score = whole(9, d.score), text = text(10, d.text),
        formats = texts(11, d.formats), view = text(12, d.view), volume = real(13, d.volume),
        progress = whole(14, d.progress), resolved = flag(15, d.resolved), goal = whole(16, d.goal),
        notesOpen = flag(17, d.notesOpen), digest = flag(18, d.digest)
    )
}

private val GallerySampleSaver: Saver<GallerySample, Any> = listSaver<GallerySample, Any>(
    save = { gallerySampleToSaved(it) },
    restore = { gallerySampleFromSaved(it) }
)

/** Whether a card shows its first style and untouched example, so Reset has nothing to undo. */
internal fun galleryPristine(index: Int, sample: GallerySample): Boolean = index == 0 && sample == GallerySample()

@Composable
private fun galleryStateLabel(state: String): String = when (state) {
    "Default" -> tr("Default", "Predeterminado")
    "Selected" -> tr("Selected", "Seleccionado")
    "Mixed" -> tr("Mixed", "Mixto")
    "Disabled" -> tr("Disabled", "Desactivado")
    "Off" -> tr("Off", "Apagado")
    "On" -> tr("On", "Encendido")
    "ReadOnly" -> tr("Read only", "Solo lectura")
    "Filled" -> tr("Filled", "Relleno")
    "Error" -> tr("Error", "Error")
    else -> state
}

@Composable
private fun galleryModeLabel(mode: GalleryPreviewMode): String = when (mode) {
    GalleryPreviewMode.Live -> tr("Live", "En vivo")
    GalleryPreviewMode.Compare -> tr("Compare", "Comparar")
    GalleryPreviewMode.States -> tr("States", "Estados")
}

/** Components whose example keeps state a reader can change, so a reset means something. */
private val galleryInteractive = setOf(
    "Icon button", "Button", "Chip", "Toggle group", "Button group", "Toggle", "Checkbox", "Segmented control",
    "Radio group", "Tabs", "Rating", "Text field", "Slider", "Progress", "Alert", "Gauge", "Disclosure"
)

/**
 * One card. Its style, mode and example values are saved per card, so they survive scrolling,
 * expanding and recreation. Compare cells read and change the same values as the live example.
 * Reset returns the card to its first style and pristine values but keeps the preview mode; it is
 * disabled while there is nothing to undo.
 */
@Composable
private fun PlaygroundGalleryCard(
    entry: PlaygroundGalleryEntry,
    compact: Boolean,
    largeText: Boolean,
    expanded: Boolean,
    onExpandedChange: (Boolean) -> Unit,
    onHeaderTop: (Float) -> Unit,
    onOpen: () -> Unit
) {
    val looks = remember(entry.name) { galleryLooks(entry.name) }
    var index by rememberSaveable(entry.name) { mutableIntStateOf(0) }
    var sample by rememberSaveable(entry.name, stateSaver = GallerySampleSaver) { mutableStateOf(GallerySample()) }
    var mode by rememberSaveable(entry.name) { mutableStateOf(GalleryPreviewMode.Live.name) }
    val position = galleryLookPosition(looks, index)
    val look = looks.getOrNull(position - 1).orEmpty()
    val previewMode = GalleryPreviewMode.entries.firstOrNull { it.name == mode } ?: GalleryPreviewMode.Live
    val density = LocalDensity.current
    val spanish = LocalPlaygroundLanguage.current == PlaygroundLanguage.Spanish
    val summary = if (spanish) entry.spanishSummary else entry.summary
    val onSampleChange: (GallerySample) -> Unit = { sample = it }

    LumenCard(modifier = Modifier.fillMaxWidth(), padding = if (compact) LumenSurfacePadding.Sm else LumenSurfacePadding.Md) {
        Column(verticalArrangement = Arrangement.spacedBy(if (compact) LumenSpacing.Xs else LumenSpacing.Sm)) {
            // Every card shares this header, so titles and actions line up across a row.
            Row(
                modifier = Modifier.fillMaxWidth().onGloballyPositioned { onHeaderTop(it.positionInRoot().y) },
                horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Xs),
                verticalAlignment = Alignment.Top
            ) {
                Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                    LumenText(entry.name, modifier = Modifier.semantics { heading() }, variant = LumenTextVariant.Label)
                    LumenText(summary, variant = LumenTextVariant.Caption, tone = LumenTextTone.Muted)
                }
                if (entry.name in galleryInteractive) {
                    LumenIconButton(
                        name = LumenIcons.RotateCcw,
                        contentDescription = tr("Reset ${entry.name} example", "Restablecer ejemplo de ${entry.name}"),
                        onClick = {
                            index = 0
                            sample = GallerySample()
                        },
                        enabled = !galleryPristine(index, sample)
                    )
                }
                LumenIconButton(
                    name = if (expanded) LumenIcons.Minimize2 else LumenIcons.Maximize2,
                    contentDescription = if (expanded) {
                        tr("Collapse ${entry.name} preview", "Reducir vista previa de ${entry.name}")
                    } else {
                        tr("Expand ${entry.name} preview", "Ampliar vista previa de ${entry.name}")
                    },
                    onClick = { onExpandedChange(!expanded) }
                )
                LumenIconButton(
                    name = LumenIcons.ArrowRight,
                    contentDescription = tr("Open ${entry.name} demo", "Abrir demostración de ${entry.name}"),
                    onClick = onOpen
                )
            }
            if (looks.isNotEmpty() && !(expanded && previewMode == GalleryPreviewMode.Compare)) {
                val count = tr("Style $position of ${looks.size}", "Estilo $position de ${looks.size}")
                val options = looks.map { LumenPickerOption(it, galleryLookLabel(it)) }
                val pickerLabel = tr("${entry.name} style, $position of ${looks.size}", "Estilo de ${entry.name}, $position de ${looks.size}")
                val picker: @Composable (Modifier) -> Unit = { pickerModifier ->
                    LumenPicker(
                        label = pickerLabel,
                        value = look,
                        options = options,
                        onValueChange = { picked -> index = looks.indexOf(picked).coerceAtLeast(0) },
                        modifier = pickerModifier
                    )
                }
                // The count sits beside the picker when the card has room and above it otherwise.
                BoxWithConstraints(Modifier.fillMaxWidth()) {
                    if (galleryStyleCountBeside(maxWidth.value, density.fontScale)) {
                        Row(horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm), verticalAlignment = Alignment.CenterVertically) {
                            picker(Modifier.weight(1f))
                            LumenText(count, variant = LumenTextVariant.Caption, tone = LumenTextTone.Muted)
                        }
                    } else {
                        Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)) {
                            LumenText(count, variant = LumenTextVariant.Caption, tone = LumenTextTone.Muted)
                            picker(Modifier.fillMaxWidth())
                        }
                    }
                }
            }
            if (expanded && looks.isNotEmpty()) {
                LumenSegmentedControl(
                    label = tr("Preview mode", "Modo de vista previa"),
                    options = GalleryPreviewMode.entries.map { LumenSelectionOption(it.name, galleryModeLabel(it)) },
                    value = previewMode.name,
                    onValueChange = { mode = it },
                    showLabel = false,
                    appearance = LumenSegmentedControlAppearance.Fill
                )
            }
            Column(Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
                CompositionLocalProvider(LocalDensity provides if (largeText) Density(density.density, maxOf(1.4f, density.fontScale)) else density) {
                    when {
                        !expanded || looks.isEmpty() || previewMode == GalleryPreviewMode.Live ->
                            PlaygroundGalleryExample(entry.name, look, sample, onSampleChange)
                        previewMode == GalleryPreviewMode.Compare ->
                            GalleryAdaptiveGrid(looks) { cellLook ->
                                GalleryStateCell(galleryLookLabel(cellLook), selected = cellLook == look) {
                                    PlaygroundGalleryExample(entry.name, cellLook, sample, onSampleChange)
                                }
                            }
                        else -> GalleryAdaptiveGrid(galleryStates(entry.name)) { state ->
                            GalleryStateCell(galleryStateLabel(state)) { PlaygroundGalleryState(entry.name, look, state) }
                        }
                    }
                }
            }
        }
    }
}

/**
 * Cells side by side when there is room and stacked on phones: three columns from 720 dp, two from
 * 440 dp and one below that, so a comparison never squeezes a control.
 */
@Composable
private fun <T> GalleryAdaptiveGrid(items: List<T>, cell: @Composable (T) -> Unit) {
    BoxWithConstraints(Modifier.fillMaxWidth()) {
        val columns = galleryCompareColumns(maxWidth.value)
        Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
            items.chunked(columns).forEach { row ->
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
                    row.forEach { item ->
                        Column(Modifier.weight(1f)) { key(item) { cell(item) } }
                    }
                    repeat(columns - row.size) { Spacer(Modifier.weight(1f)) }
                }
            }
        }
    }
}

/** Comparison columns for a width in dp: one on phones, two from 440 dp, three from 720 dp. */
internal fun galleryCompareColumns(widthDp: Float): Int = when {
    widthDp >= 720f -> 3
    widthDp >= 440f -> 2
    else -> 1
}

/** A labeled comparison cell; the current style is marked in its caption. */
@Composable
private fun GalleryStateCell(label: String, selected: Boolean = false, content: @Composable () -> Unit) {
    LumenCard(modifier = Modifier.fillMaxWidth(), variant = LumenCardVariant.Muted, padding = LumenSurfacePadding.Sm) {
        Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)) {
            Row(horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Xs), verticalAlignment = Alignment.CenterVertically) {
                LumenText(label, modifier = Modifier.semantics { heading() }, variant = LumenTextVariant.Caption,
                    tone = if (selected) LumenTextTone.Default else LumenTextTone.Muted)
                if (selected) LumenBadge(tr("Current", "Actual"), tone = LumenBadgeTone.Accent)
            }
            content()
        }
    }
}

/** A fixed, non-interactive rendering of one [state] of [name] in [look], for side-by-side review. */
@Composable
private fun PlaygroundGalleryState(name: String, look: String, state: String) {
    val disabled = state == "Disabled"
    when (name) {
        "Checkbox" -> LumenCheckbox(
            label = tr("Contrast reviewed", "Contraste revisado"),
            checked = state == "Selected",
            onCheckedChange = {},
            enabled = !disabled,
            indeterminate = state == "Mixed",
            appearance = enumOr(look, LumenCheckboxAppearance.Solid)
        )
        "Toggle" -> LumenToggle(
            label = tr("Offline sync", "Sincronización sin conexión"),
            checked = state == "On",
            onCheckedChange = {},
            enabled = !disabled,
            appearance = enumOr(look, LumenToggleAppearance.Standard)
        )
        "Radio group" -> LumenRadioGroup(
            label = tr("Frequency", "Frecuencia"),
            options = galleryFrequencyOptions().map { it.copy(enabled = !disabled) },
            value = if (state == "Default") "" else "day",
            onValueChange = {},
            icons = galleryFrequencyIcons,
            appearance = enumOr(look, LumenRadioAppearance.Ring)
        )
        "Toggle group" -> LumenToggleGroup(
            tr("Formatting", "Formato"), galleryFormatOptions(),
            if (state == "Default") emptySet() else setOf("bold"), {},
            enabled = !disabled, appearance = enumOr(look, LumenToggleGroupAppearance.Connected)
        )
        "Slider" -> LumenSlider(
            label = tr("Volume", "Volumen"), value = 60f, onValueChange = {}, valueRange = 0f..100f,
            steps = if (look == LumenSliderAppearance.Continuous.name) 0 else 9, valueLabel = "60%",
            enabled = !disabled, appearance = enumOr(look, LumenSliderAppearance.Continuous)
        )
        "Tabs" -> LumenTabs(
            label = tr("Range", "Rango"),
            options = galleryRangeOptions().map { if (disabled && it.value == "month") it.copy(enabled = false) else it },
            value = "day", onValueChange = {},
            style = galleryTabsStyle(look, galleryRangeIcons, mapOf("week" to "12"))
        ) { LumenText(tr("3 updates today", "3 actualizaciones hoy")) }
        "Segmented control" -> LumenSegmentedControl(
            label = tr("Range", "Rango"),
            options = galleryRangeOptions().map { if (disabled && it.value == "month") it.copy(enabled = false) else it },
            value = "week", onValueChange = {}, showLabel = false,
            appearance = enumOr(look, LumenSegmentedControlAppearance.Standard), icons = galleryRangeIcons
        )
        "Rating" -> LumenRating(
            tr("Sample rating", "Puntuación de ejemplo"), 3, {},
            enabled = !disabled, readOnly = state == "ReadOnly", appearance = enumOr(look, LumenRatingAppearance.Stars)
        )
        "Text field" -> LumenTextField(
            value = if (state == "Default") "" else tr("Weekend project", "Proyecto de fin de semana"),
            onValueChange = {},
            label = tr("Project name", "Nombre del proyecto"),
            modifier = Modifier.fillMaxWidth(),
            enabled = !disabled,
            errorMessage = if (state == "Error") tr("Use 40 characters or fewer.", "Usa 40 caracteres o menos.") else null,
            appearance = enumOr(look, LumenTextFieldAppearance.Outlined)
        )
        else -> Unit
    }
}

/** The enum entry named [name], or [fallback] for a stale or unknown saved style. */
private inline fun <reified T : Enum<T>> enumOr(name: String, fallback: T): T =
    enumValues<T>().firstOrNull { it.name == name } ?: fallback

private val galleryFrequencyIcons = mapOf("day" to LumenIcons.Sun, "week" to LumenIcons.Calendar)
private val galleryRangeIcons = mapOf("day" to LumenIcons.Sun, "week" to LumenIcons.Calendar, "month" to LumenIcons.CalendarDays)

@Composable
private fun galleryFrequencyOptions(): List<LumenSelectionOption> = listOf(
    LumenSelectionOption("day", tr("Daily", "Diario"), tr("Every morning", "Cada mañana")),
    LumenSelectionOption("week", tr("Weekly", "Semanal"), tr("On Mondays", "Los lunes"))
)

@Composable
private fun galleryRangeOptions(): List<LumenSelectionOption> = listOf(
    LumenSelectionOption("day", tr("Day", "Día")),
    LumenSelectionOption("week", tr("Week", "Semana")),
    LumenSelectionOption("month", tr("Month", "Mes"))
)

@Composable
private fun galleryFormatOptions(): List<LumenToggleOption> = listOf(
    LumenToggleOption("bold", tr("Bold", "Negrita")),
    LumenToggleOption("italic", tr("Italic", "Cursiva"))
)

/**
 * A small, live example of [name] in [look]. Its values come from [sample], which the card saves,
 * so they survive scrolling and recreation and every Compare cell shows the same values.
 */
@Composable
private fun PlaygroundGalleryExample(name: String, look: String, sample: GallerySample, onSampleChange: (GallerySample) -> Unit) {
    when (name) {
        "Icon button" -> {
            val liked = sample.liked
            Row(horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm), verticalAlignment = Alignment.CenterVertically) {
                LumenIconButton(
                    name = if (liked) LumenIcons.CircleCheck else LumenIcons.Check,
                    contentDescription = if (liked) tr("Marked complete", "Marcado como completado") else tr("Mark complete", "Marcar como completado"),
                    onClick = { onSampleChange(sample.copy(liked = !liked)) },
                    intent = if (liked) LumenButtonIntent.Primary else LumenButtonIntent.Secondary
                )
                LumenText(if (liked) tr("Complete", "Completado") else tr("Not complete", "Sin completar"), tone = LumenTextTone.Soft)
            }
        }
        "Text" -> Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)) {
            LumenText(tr("Heading", "Título"), variant = LumenTextVariant.Title)
            LumenText(tr("Body copy reads in the soft tone.", "El cuerpo de texto usa el tono suave."), tone = LumenTextTone.Soft)
            LumenText(tr("Caption · muted", "Leyenda · atenuada"), variant = LumenTextVariant.Caption, tone = LumenTextTone.Muted)
        }
        "Button" -> {
            val loading = sample.loading
            FlowRow(horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm), verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
                LumenButton(
                    onClick = { onSampleChange(sample.copy(loading = !loading)) }, loading = loading,
                    loadingLabel = tr("Publishing", "Publicando"), size = LumenControlSize.Sm
                ) {
                    LumenText(tr("Publish", "Publicar"))
                }
                if (loading) {
                    LumenButton(onClick = { onSampleChange(sample.copy(loading = false)) }, intent = LumenButtonIntent.Secondary, size = LumenControlSize.Sm) {
                        LumenText(tr("Stop", "Detener"))
                    }
                }
            }
        }
        "Chip" -> {
            FlowRow(horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm), verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
                for ((value, label) in listOf("design" to tr("Design", "Diseño"), "review" to tr("Review", "Revisión"), "ship" to tr("Ship", "Lanzar"))) {
                    LumenChip(label = label, selected = value == sample.chip, onClick = { onSampleChange(sample.copy(chip = value)) })
                }
            }
        }
        "Button group" -> {
            val choice = sample.decision
            LumenButtonGroup {
                LumenButton(onClick = { onSampleChange(sample.copy(decision = "approved")) }, size = LumenControlSize.Sm) {
                    LumenText(tr("Approve", "Aprobar"))
                }
                LumenButton(onClick = { onSampleChange(sample.copy(decision = "changes")) }, intent = LumenButtonIntent.Secondary, size = LumenControlSize.Sm) {
                    LumenText(tr("Request changes", "Solicitar cambios"))
                }
            }
            if (choice.isNotEmpty()) {
                LumenText(
                    if (choice == "approved") tr("Approved", "Aprobado") else tr("Changes requested", "Cambios solicitados"),
                    variant = LumenTextVariant.Caption,
                    tone = LumenTextTone.Muted
                )
            }
        }
        "Toggle" -> Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)) {
            val appearance = enumOr(look, LumenToggleAppearance.Standard)
            LumenToggle(
                appearance = appearance,
                label = tr("Offline sync", "Sincronización sin conexión"),
                checked = sample.sync,
                onCheckedChange = { onSampleChange(sample.copy(sync = it)) },
                onLabel = tr("On", "Activada"),
                offLabel = tr("Off", "Desactivada")
            )
            LumenToggle(
                appearance = appearance,
                label = tr("Weekly digest", "Resumen semanal"),
                checked = sample.digest,
                onCheckedChange = { onSampleChange(sample.copy(digest = it)) },
                onLabel = tr("On", "Activado"),
                offLabel = tr("Off", "Desactivado")
            )
        }
        "Checkbox" -> {
            val appearance = enumOr(look, LumenCheckboxAppearance.Solid)
            val described = appearance == LumenCheckboxAppearance.Card || appearance == LumenCheckboxAppearance.Descriptive
            Column(verticalArrangement = Arrangement.spacedBy(if (appearance == LumenCheckboxAppearance.Compact) 0.dp else LumenSpacing.Sm)) {
                LumenCheckbox(
                    appearance = appearance,
                    label = tr("Contrast reviewed", "Contraste revisado"),
                    description = if (described) tr("Text and controls", "Texto y controles") else null,
                    checked = sample.reviewed,
                    onCheckedChange = { onSampleChange(sample.copy(reviewed = it)) }
                )
                LumenCheckbox(
                    appearance = appearance,
                    label = tr("Layout reviewed", "Diseño revisado"),
                    description = if (described) tr("Spacing at larger sizes", "Espaciado con texto grande") else null,
                    checked = sample.layoutReviewed,
                    onCheckedChange = { onSampleChange(sample.copy(layoutReviewed = it)) }
                )
            }
        }
        "Radio group" -> LumenRadioGroup(
            label = tr("Frequency", "Frecuencia"),
            options = galleryFrequencyOptions(),
            value = sample.frequency,
            onValueChange = { onSampleChange(sample.copy(frequency = it)) },
            icons = galleryFrequencyIcons,
            appearance = enumOr(look, LumenRadioAppearance.Ring)
        )
        "Tabs" -> {
            LumenTabs(
                label = tr("Range", "Rango"),
                options = galleryRangeOptions(),
                value = sample.range,
                onValueChange = { onSampleChange(sample.copy(range = it)) },
                style = galleryTabsStyle(look, galleryRangeIcons, mapOf("week" to "12"))
            ) {
                LumenText(
                    when (it) {
                        "day" -> tr("3 updates today", "3 actualizaciones hoy")
                        "week" -> tr("12 updates this week", "12 actualizaciones esta semana")
                        else -> tr("41 updates this month", "41 actualizaciones este mes")
                    }
                )
            }
        }
        "Rating" -> {
            val spanish = LocalPlaygroundLanguage.current == PlaygroundLanguage.Spanish
            LumenRating(
                tr("Sample rating", "Puntuación de ejemplo"), sample.score, { onSampleChange(sample.copy(score = it)) },
                appearance = enumOr(look, LumenRatingAppearance.Stars),
                formatOption = { rating, total -> if (spanish) "$rating de $total" else "$rating of $total" }
            )
        }
        "Text field" -> LumenTextField(
            sample.text, { onSampleChange(sample.copy(text = it)) },
            label = tr("Project name", "Nombre del proyecto"),
            modifier = Modifier.fillMaxWidth(),
            appearance = enumOr(look, LumenTextFieldAppearance.Outlined)
        )
        "Toggle group" -> LumenToggleGroup(
            tr("Formatting", "Formato"), galleryFormatOptions(),
            sample.formats.toSet(), { onSampleChange(sample.copy(formats = it.toList())) },
            appearance = enumOr(look, LumenToggleGroupAppearance.Connected)
        )
        "Segmented control" -> LumenSegmentedControl(
            appearance = enumOr(look, LumenSegmentedControlAppearance.Standard),
            icons = galleryRangeIcons,
            label = tr("Range", "Rango"),
            options = galleryRangeOptions(),
            value = sample.view,
            onValueChange = { onSampleChange(sample.copy(view = it)) },
            showLabel = false
        )
        "Slider" -> {
            val continuous = look == LumenSliderAppearance.Continuous.name
            val shown = galleryVolume(sample.volume, continuous)
            LumenSlider(
                label = tr("Volume", "Volumen"),
                value = shown,
                onValueChange = { onSampleChange(sample.copy(volume = it)) },
                valueRange = 0f..100f,
                appearance = enumOr(look, LumenSliderAppearance.Continuous),
                steps = if (continuous) 0 else 9,
                valueLabel = "${kotlin.math.round(shown).toInt()}%"
            )
        }
        "Progress" -> {
            val value = sample.progress
            LumenProgress(value = value.toFloat(), label = tr("Upload progress", "Progreso de subida"))
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                LumenText("$value%", modifier = Modifier.weight(1f), variant = LumenTextVariant.Caption, tone = LumenTextTone.Muted)
                LumenButton(
                    onClick = { onSampleChange(sample.copy(progress = if (value >= 100) 0 else value + 20)) },
                    intent = LumenButtonIntent.Quiet,
                    size = LumenControlSize.Sm
                ) { LumenText(if (value >= 100) tr("Restart", "Reiniciar") else tr("Advance", "Avanzar")) }
            }
        }
        "Badge" -> FlowRow(horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm), verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
            LumenBadge(tr("Live", "Activo"), tone = LumenBadgeTone.Success)
            LumenBadge("Beta", tone = LumenBadgeTone.Accent)
            LumenBadge(tr("Draft", "Borrador"), tone = LumenBadgeTone.Neutral)
        }
        "Alert" -> {
            val resolved = sample.resolved
            LumenAlert(
                modifier = Modifier.fillMaxWidth(),
                variant = if (resolved) LumenAlertVariant.Success else LumenAlertVariant.Destructive
            ) {
                LumenText(if (resolved) tr("Sync restored", "Sincronización restaurada") else tr("Sync failed", "La sincronización falló"), tone = LumenTextTone.Soft)
            }
            LumenButton(onClick = { onSampleChange(sample.copy(resolved = !resolved)) }, intent = LumenButtonIntent.Quiet, size = LumenControlSize.Sm) {
                LumenText(if (resolved) tr("Show failure", "Mostrar fallo") else tr("Resolve", "Resolver"))
            }
        }
        "Spinner" -> Row(horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm), verticalAlignment = Alignment.CenterVertically) {
            LumenSpinner(label = tr("Loading example", "Cargando ejemplo"))
            LumenText(tr("Fetching local data", "Obteniendo datos locales"), tone = LumenTextTone.Soft)
        }
        "Stat" -> LumenStat(
            label = tr("Weekly sessions", "Sesiones semanales"),
            value = "18",
            modifier = Modifier.fillMaxWidth(),
            detail = tr("4 more than last week", "4 más que la semana pasada"),
            density = LumenStatDensity.Compact,
            tone = LumenMetricTone.Success
        )
        "Gauge" -> {
            val goal = sample.goal
            Row(horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Md), verticalAlignment = Alignment.CenterVertically) {
                LumenGauge(label = tr("Daily goal", "Meta diaria"), value = goal.toFloat(), valueLabel = "$goal%")
                LumenButton(
                    onClick = { onSampleChange(sample.copy(goal = if (goal >= 100) 10 else goal + 10)) },
                    intent = LumenButtonIntent.Secondary,
                    size = LumenControlSize.Sm
                ) { LumenText(if (goal >= 100) tr("Reset goal", "Restablecer meta") else tr("Add 10%", "Añadir 10 %")) }
            }
        }
        "Sparkline" -> LumenSparkline(
            values = listOf(4.0, 6.0, 5.0, 8.0, 7.0, 10.0, 9.0),
            label = tr("Sessions over the last seven days", "Sesiones de los últimos siete días"),
            modifier = Modifier.fillMaxWidth().height(48.dp),
            area = true
        )
        "Disclosure" -> {
            LumenDisclosure(
                title = tr("Release notes", "Notas de la versión"),
                expanded = sample.notesOpen,
                onExpandedChange = { onSampleChange(sample.copy(notesOpen = it)) },
                variant = LumenDisclosureVariant.Unframed
            ) {
                LumenText(
                    tr("Gallery cards keep their own state while you browse.", "Las tarjetas de la galería guardan su propio estado mientras navegas."),
                    tone = LumenTextTone.Soft
                )
            }
        }
        else -> LumenIcon(catalogCategoryIcon(name), contentDescription = null, size = LumenIconSize.Lg)
    }
}
