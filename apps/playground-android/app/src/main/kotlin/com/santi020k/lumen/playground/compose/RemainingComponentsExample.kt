package com.santi020k.lumen.playground.compose

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.width
import androidx.compose.ui.unit.dp
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.painter.Painter
import com.santi020k.lumen.rememberLumenTooltipState
import com.santi020k.lumen.LocalLumenTheme
import com.santi020k.lumen.LumenControlSize
import com.santi020k.lumen.LumenButton
import com.santi020k.lumen.LumenButtonGroup
import com.santi020k.lumen.LumenButtonIntent
import com.santi020k.lumen.LumenMediaFilmstrip
import com.santi020k.lumen.LumenMediaThumbnail
import com.santi020k.lumen.LumenMediaThumbnailState
import com.santi020k.lumen.LumenTextTone
import com.santi020k.lumen.LumenTextVariant
import com.santi020k.lumen.LumenIconButton
import com.santi020k.lumen.LumenIconName
import com.santi020k.lumen.LumenImageComparison
import com.santi020k.lumen.LumenInputOTP
import com.santi020k.lumen.LumenPasswordField
import com.santi020k.lumen.LumenSegmentedControl
import com.santi020k.lumen.LumenSelectionOption
import com.santi020k.lumen.LumenSpacing
import com.santi020k.lumen.LumenText
import com.santi020k.lumen.LumenTooltip
import java.util.Locale
import kotlinx.coroutines.launch

internal val secureFormNames = setOf("Password field", "Input OTP")

/** Synthetic credentials are never persisted or sent anywhere. */
@Composable
internal fun SecureFormsExample(component: String = "") {
    var language by remember { mutableStateOf("en") }
    var password by remember { mutableStateOf("") }
    var code by remember { mutableStateOf("") }
    var complete by remember { mutableStateOf(false) }
    val spanish = language == "es"
    Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
        if (component.isEmpty() || component == "Password field") {
            LumenPasswordField(
                if (spanish) "Contraseña" else "Password", password, { password = it },
                modifier = Modifier.fillMaxWidth(),
                description = if (spanish) "Ejemplo local sin cuenta real" else "Local example without a real account",
                showLabel = if (spanish) "Mostrar contraseña" else "Show password",
                hideLabel = if (spanish) "Ocultar contraseña" else "Hide password", newPassword = true
            )
            LumenPasswordField(
                if (spanish) "Solo lectura" else "Read only", "sample-only", {}, modifier = Modifier.fillMaxWidth(), readOnly = true
            )
        }
        if (component.isEmpty() || component == "Input OTP") {
            LumenInputOTP(
                if (spanish) "Código" else "Code", code, { code = it; complete = false },
                modifier = Modifier.fillMaxWidth(), onComplete = { complete = true },
                description = if (spanish) "Introduce o pega seis dígitos" else "Enter or paste six digits"
            )
            LumenText(if (complete) (if (spanish) "Código completo" else "Code complete") else (if (spanish) "Esperando código" else "Waiting for code"),
                variant = LumenTextVariant.Caption, tone = LumenTextTone.Muted)
            LumenInputOTP(if (spanish) "Código oculto" else "Masked code", "123456", {}, modifier = Modifier.fillMaxWidth(), masked = true, readOnly = true)
        }
        PlaygroundTestControls(if (spanish) "Controles de prueba" else "Test controls") {
            LanguagePicker(language) { language = it }
        }
    }
}

@Composable
internal fun TooltipExample() {
    var language by remember { mutableStateOf("en") }
    val spanish = language == "es"
    val state = rememberLumenTooltipState(isPersistent = true)
    val scope = rememberCoroutineScope()
    Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
        LumenText(if (spanish) "Mantén pulsado el icono para mostrar ayuda" else "Long press the icon to show help",
            variant = LumenTextVariant.Caption, tone = LumenTextTone.Muted)
        LumenTooltip(if (spanish) "Guardar este proyecto" else "Save this project", state = state) {
            LumenIconButton(LumenIconName.Bookmark, if (spanish) "Guardar" else "Save", onClick = {}, size = LumenControlSize.Lg)
        }
        LumenButtonGroup {
            LumenButton(onClick = { scope.launch { state.show() } }, intent = LumenButtonIntent.Secondary, size = LumenControlSize.Sm) {
                Text(if (spanish) "Mostrar ayuda" else "Show help")
            }
            LumenButton(onClick = { state.dismiss() }, intent = LumenButtonIntent.Quiet, size = LumenControlSize.Sm) {
                Text(if (spanish) "Cerrar ayuda" else "Dismiss help")
            }
        }
        PlaygroundTestControls(if (spanish) "Controles de prueba" else "Test controls") {
            LanguagePicker(language) { language = it }
        }
    }
}

/**
 * Token-based landscape art: a sky that fades from [skyTop] to [skyBottom], a [sun], and two
 * layered hills in [far] and [near]. Demos pass theme colors, so the art follows light and dark.
 */
private class LandscapeArtPainter(
    private val skyTop: Color,
    private val skyBottom: Color,
    private val sun: Color,
    private val far: Color,
    private val near: Color
) : Painter() {
    override val intrinsicSize = Size(640f, 400f)
    override fun DrawScope.onDraw() {
        drawRect(Brush.verticalGradient(listOf(skyTop, skyBottom)))
        drawCircle(sun, radius = size.minDimension * 0.1f, center = Offset(size.width * 0.6f, size.height * 0.4f))
        val farHill = Path().apply {
            moveTo(0f, size.height * 0.62f)
            cubicTo(size.width * 0.25f, size.height * 0.42f, size.width * 0.5f, size.height * 0.7f, size.width, size.height * 0.5f)
            lineTo(size.width, size.height)
            lineTo(0f, size.height)
            close()
        }
        drawPath(farHill, far)
        val nearHill = Path().apply {
            moveTo(0f, size.height * 0.82f)
            cubicTo(size.width * 0.35f, size.height * 0.64f, size.width * 0.65f, size.height * 0.92f, size.width, size.height * 0.74f)
            lineTo(size.width, size.height)
            lineTo(0f, size.height)
            close()
        }
        drawPath(nearHill, near)
    }
}

/** The colored landscape: brand and accent tones over a soft brand sky. */
@Composable
private fun rememberBrandLandscape(): Painter {
    val colors = LocalLumenTheme.current.colors
    return remember(colors) { LandscapeArtPainter(colors.brandSoft, colors.surface, colors.accent, colors.brand.copy(alpha = 0.55f), colors.brand) }
}

/** The muted landscape: the same framing in neutral tones. */
@Composable
private fun rememberMutedLandscape(): Painter {
    val colors = LocalLumenTheme.current.colors
    return remember(colors) { LandscapeArtPainter(colors.surfaceStrong, colors.surfaceMuted, colors.inkMuted, colors.line, colors.inkSoft) }
}

/** A dawn coast in accent and success tones. */
@Composable
private fun rememberCoastLandscape(): Painter {
    val colors = LocalLumenTheme.current.colors
    return remember(colors) { LandscapeArtPainter(colors.surfaceMuted, colors.brandSoft, colors.warning, colors.accent.copy(alpha = 0.5f), colors.accent) }
}

/** A green highland in success tones. */
@Composable
private fun rememberHighlandLandscape(): Painter {
    val colors = LocalLumenTheme.current.colors
    return remember(colors) { LandscapeArtPainter(colors.brandSoft, colors.surfaceMuted, colors.surface, colors.success.copy(alpha = 0.45f), colors.success) }
}

@Composable
internal fun ImageComparisonExample() {
    var language by remember { mutableStateOf("en") }
    var value by remember { mutableFloatStateOf(0.5f) }
    val spanish = language == "es"
    Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
        LumenImageComparison(
            label = if (spanish) "Comparar el tratamiento del paisaje" else "Compare the landscape treatment",
            before = rememberMutedLandscape(),
            after = rememberBrandLandscape(),
            value = value, onValueChange = { value = it },
            beforeLabel = if (spanish) "Original" else "Original", afterLabel = if (spanish) "Color ajustado" else "Color adjusted",
            aspectRatio = 1.5f,
            locale = if (spanish) Locale.forLanguageTag("es") else Locale.ENGLISH
        )
        LumenText(
            if (spanish) "Tratamiento de color ilustrativo. Mueve el control para comparar el mismo encuadre."
            else "Illustrative color treatment. Move the control to compare the same framing.",
            variant = LumenTextVariant.Caption, tone = LumenTextTone.Muted
        )
        PlaygroundTestControls(if (spanish) "Controles de prueba" else "Test controls") {
            LanguagePicker(language) { language = it }
        }
    }
}

@Composable
private fun LanguagePicker(value: String, onValueChange: (String) -> Unit) {
    LumenSegmentedControl(label = "Language / Idioma", value = value, onValueChange = onValueChange,
        options = listOf(LumenSelectionOption("en", "English"), LumenSelectionOption("es", "Español")))
}

private data class FilmstripPhoto(val id: String, val label: String, val ready: Boolean = true)

@Composable
internal fun MediaWorkspaceExample(component: String) {
    var viewport by remember { mutableStateOf(com.santi020k.lumen.LumenMediaViewportValue()) }
    var photos by remember { mutableStateOf(listOf(
        FilmstripPhoto("lake", "Lake at dusk"), FilmstripPhoto("coast", "Coast at sunrise"),
        FilmstripPhoto("highland", "Highland path"), FilmstripPhoto("missing", "Unavailable photo", ready = false)
    )) }
    var selectedIds by remember { mutableStateOf(setOf("lake")) }
    val art = mapOf(
        "lake" to rememberBrandLandscape(), "coast" to rememberCoastLandscape(),
        "highland" to rememberHighlandLandscape(), "missing" to rememberMutedLandscape()
    )
    fun move(index: Int, offset: Int) {
        val target = index + offset
        if (target !in photos.indices) return
        photos = photos.toMutableList().also { list -> list.add(target, list.removeAt(index)) }
    }
    Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
        when (component) {
            "Media viewport" -> com.santi020k.lumen.LumenMediaViewport("Inspect landscape", value = viewport,
                onValueChange = { viewport = it }, aspectRatio = 1.6f) {
                androidx.compose.foundation.Image(painter = rememberBrandLandscape(), contentDescription = "Illustrative landscape",
                    modifier = Modifier.fillMaxSize(), contentScale = androidx.compose.ui.layout.ContentScale.FillBounds)
            }
            "Media thumbnail" -> FlowRow(horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Xs), verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)) {
                listOf(photos[0], photos[1], photos.last()).forEachIndexed { index, photo ->
                    LumenMediaThumbnail(photo.label, selected = photo.id in selectedIds, order = if (photo.ready) index + 1 else null,
                        onSelectionChange = { selected -> selectedIds = if (selected) selectedIds + photo.id else selectedIds - photo.id },
                        state = if (photo.ready) LumenMediaThumbnailState.Ready else LumenMediaThumbnailState.Error,
                        stateLabel = "Could not load preview") {
                        PhotoArt(art.getValue(photo.id))
                    }
                }
            }
            "Media filmstrip" -> LumenMediaFilmstrip("Sample image collection",
                if (selectedIds.size == 1) "1 image selected" else "${selectedIds.size} images selected") {
                photos.forEachIndexed { index, photo -> key(photo.id) {
                    Column(Modifier.width(144.dp), verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)) {
                        LumenMediaThumbnail(photo.label, selected = photo.id in selectedIds, order = index + 1,
                            onSelectionChange = { selected -> selectedIds = if (selected) selectedIds + photo.id else selectedIds - photo.id },
                            modifier = Modifier.fillMaxWidth(),
                            state = if (photo.ready) LumenMediaThumbnailState.Ready else LumenMediaThumbnailState.Error,
                            stateLabel = "Could not load preview") {
                            PhotoArt(art.getValue(photo.id))
                        }
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Xs, Alignment.CenterHorizontally)) {
                            LumenIconButton(LumenIconName.ChevronLeft, "Move ${photo.label} earlier", onClick = { move(index, -1) },
                                intent = LumenButtonIntent.Outline, size = LumenControlSize.Sm, enabled = index > 0)
                            LumenIconButton(LumenIconName.ChevronRight, "Move ${photo.label} later", onClick = { move(index, 1) },
                                intent = LumenButtonIntent.Outline, size = LumenControlSize.Sm, enabled = index < photos.lastIndex)
                        }
                    }
                } }
            }
        }
        if (component == "Media filmstrip") LumenText(
            "Selection and ordering belong to the application. Move buttons give an accessible reorder path.",
            variant = LumenTextVariant.Caption, tone = LumenTextTone.Muted
        )
    }
}

@Composable
private fun PhotoArt(painter: Painter) {
    androidx.compose.foundation.Image(painter = painter, contentDescription = null, modifier = Modifier.fillMaxSize(),
        contentScale = androidx.compose.ui.layout.ContentScale.Crop)
}
