package com.santi020k.lumen

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.addPathNodes
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

@Immutable
data class LumenRatingModel(val maximum: Int = 5) {
    val resolvedMaximum: Int get() = maximum.coerceIn(1, 100)
    fun resolved(value: Int): Int = value.coerceIn(0, resolvedMaximum)
}

/** The web rating star: 24 dp and solid, centered in its own hit slot without extra spacing. */
internal val LumenRatingStarSize: Dp = 24.dp

/** The catalog star outline, filled and stroked like the web's solid rating stars. */
private const val LumenStarPathData: String =
    "M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 " +
        ".294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428" +
        "a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611" +
        "-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"

/** A solid star built once from the shared catalog path; the icon tint colors both fill and stroke. */
internal val LumenSolidStar: ImageVector by lazy {
    ImageVector.Builder(
        name = "LumenSolidStar",
        defaultWidth = LumenRatingStarSize,
        defaultHeight = LumenRatingStarSize,
        viewportWidth = 24f,
        viewportHeight = 24f
    ).addPath(
        pathData = addPathNodes(LumenStarPathData),
        fill = SolidColor(Color.Black),
        stroke = SolidColor(Color.Black),
        strokeLineWidth = 2f,
        strokeLineCap = StrokeCap.Round,
        strokeLineJoin = StrokeJoin.Round
    ).build()
}

/** Scored stars take the warning hue; the rest of the scale is a quiet line-colored fill. */
internal fun lumenRatingStarColor(colors: LumenColorPalette, active: Boolean): Color =
    if (active) colors.warning else colors.line

/** The numbered chip: 32 dp, centered in its 48 dp hit slot. */
internal val LumenRatingNumberSize: Dp = 32.dp

/** A solid heart drawn for Lumen: two rounded lobes meeting in a point. */
private const val LumenHeartPathData: String =
    "M12 20.5C11.6 20.5 3 15.2 3 9.1A4.6 4.6 0 0 1 12 6.9A4.6 4.6 0 0 1 21 9.1C21 15.2 12.4 20.5 12 20.5Z"

/** A solid heart built once; like [LumenSolidStar], the icon tint colors both fill and stroke. */
internal val LumenSolidHeart: ImageVector by lazy {
    ImageVector.Builder(
        name = "LumenSolidHeart",
        defaultWidth = LumenRatingStarSize,
        defaultHeight = LumenRatingStarSize,
        viewportWidth = 24f,
        viewportHeight = 24f
    ).addPath(
        pathData = addPathNodes(LumenHeartPathData),
        fill = SolidColor(Color.Black),
        stroke = SolidColor(Color.Black),
        strokeLineWidth = 2f,
        strokeLineCap = StrokeCap.Round,
        strokeLineJoin = StrokeJoin.Round
    ).build()
}

/** Stars keep the warning hue, hearts take danger and numbers brand solid; inactive marks stay line-colored. */
internal fun lumenRatingMarkColor(colors: LumenColorPalette, appearance: LumenRatingAppearance, active: Boolean): Color =
    when (appearance) {
        LumenRatingAppearance.Stars -> lumenRatingStarColor(colors, active)
        LumenRatingAppearance.Hearts -> if (active) colors.danger else colors.line
        LumenRatingAppearance.Numbers -> if (active) colors.brandSolid else colors.line
    }

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun LumenRating(
    label: String,
    value: Int,
    onValueChange: (Int) -> Unit,
    modifier: Modifier = Modifier,
    maximum: Int = 5,
    enabled: Boolean = true,
    readOnly: Boolean = false,
    appearance: LumenRatingAppearance = LumenRatingAppearance.Stars,
    formatOption: (Int, Int) -> String = { rating, total -> "$rating / $total" }
) {
    val model = LumenRatingModel(maximum)
    val colors = LocalLumenTheme.current.colors
    val score = model.resolved(value)
    Column(modifier, verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)) {
        LumenFieldLabel(label)
        FlowRow(
            modifier = Modifier.selectableGroup().semantics { contentDescription = label },
            horizontalArrangement = Arrangement.spacedBy(0.dp)
        ) {
            for (option in 1..model.resolvedMaximum) {
                Box(
                    modifier = Modifier.size(LumenMinTouchTarget)
                        .selectable(selected = option == score,
                            enabled = enabled && !readOnly, role = Role.RadioButton,
                            onClick = { if (enabled && !readOnly) onValueChange(option) })
                        .semantics { contentDescription = formatOption(option, model.resolvedMaximum) },
                    contentAlignment = Alignment.Center
                ) {
                    val active = lumenRatingIsActive(appearance, option, score)
                    val mark = lumenRatingMarkColor(colors, appearance, active)
                    if (appearance == LumenRatingAppearance.Numbers) {
                        Box(
                            modifier = Modifier
                                .size(LumenRatingNumberSize)
                                .background(if (active) mark else colors.surface, CircleShape)
                                .border(1.dp, mark, CircleShape),
                            contentAlignment = Alignment.Center
                        ) {
                            Text(
                                text = option.toString(),
                                color = if (active) colors.onBrand else colors.ink,
                                style = lumenTextStyle(14.sp, LumenTypography.SemiboldWeight, 20.sp)
                                    .copy(fontFeatureSettings = "tnum")
                            )
                        }
                    } else {
                        Icon(
                            imageVector = if (appearance == LumenRatingAppearance.Hearts) LumenSolidHeart else LumenSolidStar,
                            contentDescription = null,
                            modifier = Modifier.size(LumenRatingStarSize),
                            tint = mark
                        )
                    }
                }
            }
        }
    }
}
