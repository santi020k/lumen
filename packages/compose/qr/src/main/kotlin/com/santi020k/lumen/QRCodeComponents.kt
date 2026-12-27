package com.santi020k.lumen

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.PathFillType
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.graphics.vector.PathParser
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.google.zxing.EncodeHintType
import com.google.zxing.WriterException
import com.google.zxing.qrcode.decoder.ErrorCorrectionLevel
import com.google.zxing.qrcode.encoder.Encoder
import kotlin.math.roundToInt

/** Offline QR result; host state is never rewritten when encoding fails. */
sealed interface LumenQRCodeResult {
    data class Ready(val modules: List<List<Boolean>>) : LumenQRCodeResult
    enum class Error : LumenQRCodeResult { Empty, Capacity, Options }
}

enum class LumenQRCodeCorrection { Low, Medium, Quartile, High }

fun encodeLumenQRCode(value: String, correction: LumenQRCodeCorrection = LumenQRCodeCorrection.Medium,
                     quietZone: Int = 4): LumenQRCodeResult = encodeMatrix(value, correction, quietZone, false)

private fun encodeMatrix(value: String, correction: LumenQRCodeCorrection, quietZone: Int, logo: Boolean): LumenQRCodeResult {
    if (quietZone !in 4..32) return LumenQRCodeResult.Error.Options
    if (value.isEmpty()) return LumenQRCodeResult.Error.Empty
    if (value.length > 7089) return LumenQRCodeResult.Error.Capacity
    val level = when (correction) {
        LumenQRCodeCorrection.Low -> ErrorCorrectionLevel.L
        LumenQRCodeCorrection.Medium -> ErrorCorrectionLevel.M
        LumenQRCodeCorrection.Quartile -> ErrorCorrectionLevel.Q
        LumenQRCodeCorrection.High -> ErrorCorrectionLevel.H
    }
    return try {
        val hints = mutableMapOf<EncodeHintType, Any>(EncodeHintType.CHARACTER_SET to "UTF-8")
        var matrix = Encoder.encode(value, level, hints).matrix
        if (logo && matrix.width < 29) {
            hints[EncodeHintType.QR_VERSION] = 3
            matrix = Encoder.encode(value, level, hints).matrix
        }
        val side = matrix.width + 2 * quietZone
        LumenQRCodeResult.Ready(List(side) { y -> List(side) { x ->
            x in quietZone until side - quietZone && y in quietZone until side - quietZone &&
                matrix.get(x - quietZone, y - quietZone).toInt() == 1
        } })
    } catch (_: WriterException) { LumenQRCodeResult.Error.Capacity }
}

@Composable
fun LumenQRCode(
    value: String,
    label: String,
    modifier: Modifier = Modifier,
    size: Dp = 160.dp,
    correction: LumenQRCodeCorrection = LumenQRCodeCorrection.Medium,
    quietZone: Int = 4,
    errorLabel: String = "Unable to generate QR code",
    showValue: Boolean = true
) = LumenQRCode(value, label, defaultQRStyle, modifier, size, correction, quietZone, errorLabel, showValue)

private val defaultQRStyle = LumenQRCodeStyle()

internal fun qrOrigin(width: Float, height: Float): Offset {
    val side = minOf(width, height)
    return Offset((width - side) / 2, (height - side) / 2)
}

private fun qrColor(rgb: Int) = Color(rgb or (0xff shl 24))

private fun qrPath(data: String) = PathParser().parsePathString(data).toPath().apply {
    fillType = PathFillType.EvenOdd
}

@Composable
fun LumenQRCode(
    value: String,
    label: String,
    style: LumenQRCodeStyle,
    modifier: Modifier = Modifier,
    size: Dp = 160.dp,
    correction: LumenQRCodeCorrection = LumenQRCodeCorrection.Medium,
    quietZone: Int = 4,
    errorLabel: String = "Unable to generate QR code",
    showValue: Boolean = true
) {
    val theme = LocalLumenTheme.current
    val logo = style.logo
    val level = if (logo == null) correction else LumenQRCodeCorrection.High
    val result = remember(value, level, quietZone, logo != null) {
        encodeMatrix(value, level, quietZone, logo != null)
    }
    val ready = (result as? LumenQRCodeResult.Ready)?.takeIf { size.value.isFinite() && size.value > 0 && size.value <= 4096 }
    val drawable = ready != null
    val tileWidth = size + LumenQRCodeFramePadding * 2
    Column(
        modifier,
        verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        if (ready != null) {
            val colors = remember(style) { QRColors(style) }
            val drawing = remember(ready, quietZone, style.shape, style.corners, logo?.let { style.logoSize }) {
                QRDrawing(ready.modules, quietZone, style.shape, style.corners, logo?.let { style.logoSize })
            }
            val modules = remember(drawing) { qrPath(drawing.modules) }
            val markers = remember(drawing) { qrPath(drawing.markers) }
            Box(
                Modifier
                    .clip(RoundedCornerShape(LumenRadius.Md))
                    .background(qrColor(colors.background))
                    .border(1.dp, theme.colors.line, RoundedCornerShape(LumenRadius.Md))
                    .padding(LumenQRCodeFramePadding)
            ) {
                Canvas(Modifier.size(size).semantics { role = Role.Image; contentDescription = "$label: $value" }) {
                    val side = drawing.side.toFloat()
                    val ink = qrColor(colors.ink)
                    val brush = colors.end?.let {
                        val stops = listOf(ink, qrColor(it))
                        if (style.gradient == "radial") {
                            Brush.radialGradient(stops, Offset(side / 2, side / 2), side / 2)
                        } else Brush.linearGradient(stops, Offset.Zero, Offset(side, side))
                    } ?: SolidColor(ink)
                    val unit = this.size.minDimension / side
                    val origin = qrOrigin(this.size.width, this.size.height)
                    translate(origin.x, origin.y) {
                        scale(unit, unit, Offset.Zero) {
                            drawPath(modules, brush)
                            drawPath(markers, colors.accent?.let { SolidColor(qrColor(it)) } ?: brush)
                        }
                    }
                    if (logo != null) {
                        val ratio = drawing.logo * unit / maxOf(logo.width, logo.height)
                        val w = (logo.width * ratio).roundToInt().coerceAtLeast(1)
                        val h = (logo.height * ratio).roundToInt().coerceAtLeast(1)
                        drawImage(logo, dstOffset = IntOffset(((this.size.width - w) / 2).roundToInt(),
                            ((this.size.height - h) / 2).roundToInt()), dstSize = IntSize(w, h))
                    }
                }
            }
        } else {
            LumenText(errorLabel, tone = LumenTextTone.Danger)
        }
        if (showValue && value.isNotEmpty()) {
            Text(
                value,
                modifier = if (drawable) Modifier.widthIn(max = tileWidth) else Modifier,
                color = theme.colors.inkMuted,
                style = lumenQRCodeValueStyle(),
                textAlign = TextAlign.Center,
                maxLines = 2,
                overflow = TextOverflow.Ellipsis
            )
        }
    }
}

/** The web frame's 0.75rem padding around the code. */
internal val LumenQRCodeFramePadding = 12.dp

/** The web's 13 px value caption: the theme font at regular weight, tabular figures, no tracking. */
@Composable
private fun lumenQRCodeValueStyle(): TextStyle = MaterialTheme.typography.bodyMedium.copy(
    fontSize = 13.sp,
    fontWeight = FontWeight(LumenTypography.RegularWeight),
    lineHeight = 13.sp * 1.5f,
    letterSpacing = 0.sp,
    fontFeatureSettings = "tnum"
)
