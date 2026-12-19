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
import androidx.compose.ui.geometry.Size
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
import kotlin.math.round

/** Offline QR result; host state is never rewritten when encoding fails. */
sealed interface LumenQRCodeResult {
    data class Ready(val modules: List<List<Boolean>>) : LumenQRCodeResult
    enum class Error : LumenQRCodeResult { Empty, Capacity, Options }
}

enum class LumenQRCodeCorrection { Low, Medium, Quartile, High }

fun encodeLumenQRCode(value: String, correction: LumenQRCodeCorrection = LumenQRCodeCorrection.Medium,
                     quietZone: Int = 4): LumenQRCodeResult {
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
        val matrix = Encoder.encode(value, level, mapOf(EncodeHintType.CHARACTER_SET to "UTF-8")).matrix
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
) {
    val theme = LocalLumenTheme.current
    val result = remember(value, correction, quietZone) { encodeLumenQRCode(value, correction, quietZone) }
    val ready = (result as? LumenQRCodeResult.Ready)?.takeIf { size.value.isFinite() && size.value > 0 && size.value <= 4096 }
    val drawable = ready != null
    val tileWidth = size + LumenQRCodeFramePadding * 2
    Column(
        modifier,
        verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        if (ready != null) {
            // A framed white tile, as the web: modules stay dark on white in every theme so the
            // code scans, and the padding adds to the encoded quiet zone.
            Box(
                Modifier
                    .clip(RoundedCornerShape(LumenRadius.Md))
                    .background(Color.White)
                    .border(1.dp, theme.colors.line, RoundedCornerShape(LumenRadius.Md))
                    .padding(LumenQRCodeFramePadding)
            ) {
                Canvas(Modifier.size(size).semantics { role = Role.Image; contentDescription = "$label: $value" }) {
                    val side = ready.modules.size
                    val unit = this.size.width / side
                    // Module edges snap to whole pixels so neighbors meet without hairline seams.
                    fun edge(index: Int): Float = round(index * unit)
                    ready.modules.forEachIndexed { y, row -> row.forEachIndexed { x, dark ->
                        if (dark) drawRect(
                            Color.Black,
                            Offset(edge(x), edge(y)),
                            Size(edge(x + 1) - edge(x), edge(y + 1) - edge(y))
                        )
                    } }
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
