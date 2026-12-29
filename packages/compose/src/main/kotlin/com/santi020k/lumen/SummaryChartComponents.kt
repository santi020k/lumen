// cspell:words tnum
package com.santi020k.lumen

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalWindowInfo
import androidx.compose.ui.semantics.CollectionInfo
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.collectionInfo
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.progressBarRangeInfo
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.drawText
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlin.math.cos
import kotlin.math.max
import kotlin.math.sin

@Composable
private fun lumenSummaryValueStyle(): TextStyle =
    lumenTextStyle(LumenTypography.SmSize, LumenTypography.SemiboldWeight).copy(fontFeatureSettings = "tnum")

/** The visible title, optional description and body shared by every summary chart. */
@Composable
private fun LumenSummaryFigure(
    label: String,
    description: String?,
    modifier: Modifier,
    content: @Composable () -> Unit
) {
    val colors = LocalLumenTheme.current.colors
    Column(modifier, verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
        Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)) {
            Text(
                label,
                color = colors.ink,
                style = lumenTextStyle(LumenTypography.MdSize, LumenTypography.SemiboldWeight),
                modifier = Modifier.semantics { heading() }
            )
            if (description != null) Text(description, color = colors.inkMuted, style = lumenTextStyle(LumenTypography.SmSize))
        }
        content()
    }
}

/** The empty or invalid message, announced politely like the web `role="status"`. */
@Composable
private fun LumenSummaryStatus(text: String) {
    val colors = LocalLumenTheme.current.colors
    val shape = lumenScopedShape(LumenSurfaceRadius.Sm)
    Text(
        text,
        color = colors.inkMuted,
        style = lumenTextStyle(LumenTypography.SmSize),
        textAlign = TextAlign.Center,
        modifier = Modifier
            .fillMaxWidth()
            .border(1.dp, colors.line, shape)
            .padding(LumenSpacing.Lg)
            .semantics { liveRegion = LiveRegionMode.Polite }
    )
}

/** Plot and legend side by side from [breakpoint], stacked below it. */
@Composable
private fun LumenSummarySplit(
    breakpoint: Dp,
    firstWeight: Float,
    secondWeight: Float,
    first: @Composable () -> Unit,
    second: (@Composable () -> Unit)?
) {
    BoxWithConstraints(Modifier.fillMaxWidth()) {
        if (second != null && maxWidth >= breakpoint) {
            Row(horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Lg), verticalAlignment = Alignment.CenterVertically) {
                Box(Modifier.weight(firstWeight)) { first() }
                Box(Modifier.weight(secondWeight)) { second() }
            }
        } else {
            Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Lg)) {
                first()
                second?.invoke()
            }
        }
    }
}

/** Equal columns at least [minItemWidth] wide, like the web `auto-fill` grids. */
@Composable
private fun <T> LumenSummaryGrid(items: List<T>, minItemWidth: Dp, item: @Composable (T) -> Unit) {
    BoxWithConstraints(Modifier.fillMaxWidth()) {
        val gap = LumenSpacing.Md
        val columns = max(1, ((maxWidth + gap) / (minItemWidth + gap)).toInt())
        Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)) {
            items.chunked(columns).forEach { row ->
                Row(horizontalArrangement = Arrangement.spacedBy(gap)) {
                    row.forEach { entry -> Box(Modifier.weight(1f)) { item(entry) } }
                    repeat(columns - row.size) { Spacer(Modifier.weight(1f)) }
                }
            }
        }
    }
}

/** A row followed by the hairline the web value lists draw under each entry. */
@Composable
private fun LumenSummaryRuledRow(content: @Composable () -> Unit) {
    val colors = LocalLumenTheme.current.colors
    Column(Modifier.fillMaxWidth().semantics(mergeDescendants = true) {}) {
        Box(Modifier.padding(vertical = LumenSpacing.Xs)) { content() }
        Box(Modifier.fillMaxWidth().height(1.dp).background(colors.line))
    }
}

/** The legend swatch: a 12 dp tone square, or an outlined muted square for a remainder. */
@Composable
private fun LumenSummarySwatch(color: Color?) {
    val colors = LocalLumenTheme.current.colors
    val shape = RoundedCornerShape(3.dp)
    Box(
        Modifier
            .size(12.dp)
            .background(color ?: colors.surfaceMuted, shape)
            .then(if (color == null) Modifier.border(1.dp, colors.line, shape) else Modifier)
    )
}

/**
 * A list of labeled values with color swatches. Entries need a visible label; values show their
 * text, a formatted finite number, or `labels.notAvailable`. Renders nothing without entries.
 */
@Composable
fun LumenDataLegend(
    label: String,
    items: List<LumenDataLegendItem>,
    modifier: Modifier = Modifier,
    orientation: LumenDataLegendOrientation = LumenDataLegendOrientation.Vertical,
    labels: LumenChartLabels = LumenChartLabels()
) {
    val theme = LocalLumenTheme.current
    val visible = items.filter { it.label.isNotBlank() }
    if (visible.isEmpty()) return
    val listModifier = modifier.semantics {
        contentDescription = label
        collectionInfo = CollectionInfo(rowCount = visible.size, columnCount = 1)
    }
    val entry: @Composable (Int, LumenDataLegendItem, Boolean) -> Unit = { index, item, fill ->
        Row(
            Modifier.semantics(mergeDescendants = true) {},
            horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm),
            verticalAlignment = Alignment.CenterVertically
        ) {
            LumenSummarySwatch(if (item.muted) null else theme.chartColor(resolvedLumenChartTone(item.tone, index)))
            Text(
                item.label,
                color = theme.colors.inkSoft,
                style = lumenTextStyle(LumenTypography.SmSize),
                modifier = if (fill) Modifier.weight(1f, fill = true) else Modifier
            )
            Text(lumenDataLegendText(item, labels.formatValue, labels.notAvailable), color = theme.colors.ink, style = lumenSummaryValueStyle())
        }
    }
    if (orientation == LumenDataLegendOrientation.Horizontal) {
        FlowRow(listModifier, horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Lg), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            visible.forEachIndexed { index, item -> entry(index, item, false) }
        }
    } else {
        Column(listModifier, verticalArrangement = Arrangement.spacedBy(6.dp)) {
            visible.forEachIndexed { index, item -> entry(index, item, true) }
        }
    }
}

/**
 * Parts of a whole as 100 cells. Each part gets whole cells by the largest remainder method, so the
 * cells always add up to the filled share. A [total] above the sum leaves an unfilled remainder.
 */
@Composable
fun LumenWaffleChart(
    label: String,
    data: List<LumenSummaryDatum>,
    modifier: Modifier = Modifier,
    total: Double? = null,
    description: String? = null,
    remainderLabel: String = "Remaining",
    legendLabel: String = "Legend",
    showLegend: Boolean = true,
    labels: LumenChartLabels = LumenChartLabels()
) {
    val theme = LocalLumenTheme.current
    val model = lumenWaffleModel(data, total)
    LumenSummaryFigure(label, description, modifier) {
        if (!model.valid || model.empty) {
            LumenSummaryStatus(if (model.valid) labels.empty else labels.invalidData)
            return@LumenSummaryFigure
        }
        val describe = { value: Double, share: Double -> "${labels.formatValue(value)} (${lumenSummaryPercent(share)})" }
        val legend = model.rows.map { LumenDataLegendItem(it.label, text = describe(it.value, it.share), tone = it.tone) } +
            listOfNotNull(model.remainder.takeIf { it > 0 }?.let {
                LumenDataLegendItem(remainderLabel, text = describe(it, it / model.total), muted = true)
            })
        val summary = legend.joinToString("; ") { "${it.label}: ${it.text}" }
        val cellColors = model.rows.flatMap { row -> List(row.cells) { theme.chartColor(row.tone) } }
        LumenSummarySplit(
            448.dp, 1f, 1f,
            first = {
                Canvas(
                    Modifier
                        .widthIn(max = 256.dp)
                        .fillMaxWidth()
                        .aspectRatio(1f)
                        .clearAndSetSemantics { contentDescription = "$label. $summary" }
                ) {
                    val gap = 3.dp.toPx()
                    val cell = (size.width - gap * 9) / 10
                    val radius = CornerRadius(2.dp.toPx())
                    val stroke = 1.dp.toPx()
                    repeat(LumenWaffleCellCount) { index ->
                        val topLeft = Offset((index % 10) * (cell + gap), (index / 10) * (cell + gap))
                        val color = cellColors.getOrNull(index)
                        if (color != null) {
                            drawRoundRect(color, topLeft, Size(cell, cell), radius)
                        } else {
                            drawRoundRect(theme.colors.surfaceMuted, topLeft, Size(cell, cell), radius)
                            drawRoundRect(
                                theme.colors.line,
                                Offset(topLeft.x + stroke / 2, topLeft.y + stroke / 2),
                                Size(cell - stroke, cell - stroke),
                                radius,
                                style = Stroke(stroke)
                            )
                        }
                    }
                }
            },
            second = if (showLegend) ({ LumenDataLegend("$label: $legendLabel", legend, labels = labels) }) else null
        )
    }
}

/**
 * Before and after values joined by one line per row on a shared domain, so slopes compare
 * honestly. A null endpoint is unavailable: its dot and line are omitted and the legend says so.
 */
@Composable
fun LumenSlopeChart(
    label: String,
    data: List<LumenSlopeDatum>,
    modifier: Modifier = Modifier,
    domain: ClosedFloatingPointRange<Double>? = null,
    description: String? = null,
    beforeLabel: String = "Before",
    afterLabel: String = "After",
    legendLabel: String = "Legend",
    showLegend: Boolean = true,
    labels: LumenChartLabels = LumenChartLabels()
) {
    val theme = LocalLumenTheme.current
    val model = lumenSlopeModel(data, domain?.start, domain?.endInclusive)
    val measurer = rememberTextMeasurer()
    LumenSummaryFigure(label, description, modifier) {
        if (!model.valid || model.empty) {
            LumenSummaryStatus(if (model.valid) labels.empty else labels.invalidData)
            return@LumenSummaryFigure
        }
        val format = { value: Double? -> value?.let(labels.formatValue) ?: labels.notAvailable }
        val legend = model.rows.map { LumenDataLegendItem(it.label, text = "${format(it.before)} → ${format(it.after)}", tone = it.tone) }
        val summary = model.rows.joinToString("; ") { "${it.label}: $beforeLabel ${format(it.before)}, $afterLabel ${format(it.after)}" }
        val tickStyle = lumenTextStyle(LumenTypography.XsSize, lineHeight = LumenTypography.XsSize).copy(
            color = theme.colors.inkMuted,
            fontFeatureSettings = "tnum",
            textAlign = TextAlign.End
        )
        val gutter = 48.dp
        LumenSummarySplit(
            512.dp, 1f, 1f,
            first = {
                Column(Modifier.widthIn(max = 320.dp).fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
                    Row(
                        Modifier.fillMaxWidth().padding(start = gutter).clearAndSetSemantics {},
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        val headingStyle = lumenTextStyle(LumenTypography.XsSize, LumenTypography.SemiboldWeight)
                        Text(beforeLabel, color = theme.colors.inkSoft, style = headingStyle)
                        Text(afterLabel, color = theme.colors.inkSoft, style = headingStyle)
                    }
                    Canvas(
                        Modifier
                            .fillMaxWidth()
                            .height(200.dp)
                            .clearAndSetSemantics { contentDescription = "$label. $summary" }
                    ) {
                        val inset = LumenSpacing.Sm.toPx()
                        val left = gutter.toPx() + inset
                        val right = size.width - inset
                        val top = inset
                        val bottom = size.height - inset
                        val y = { position: Float -> top + position * (bottom - top) }
                        val tickWidth = max(0, (gutter - LumenSpacing.Sm).roundToPx())
                        listOf(model.maximum to top, model.minimum to bottom).forEach { (value, center) ->
                            val text = measurer.measure(
                                labels.formatValue(value),
                                tickStyle,
                                overflow = TextOverflow.Ellipsis,
                                maxLines = 1,
                                constraints = Constraints(minWidth = tickWidth, maxWidth = tickWidth)
                            )
                            drawText(text, topLeft = Offset(0f, center - text.size.height / 2f))
                        }
                        val axis = 1.dp.toPx()
                        drawLine(theme.colors.line, Offset(left, top), Offset(left, bottom), axis)
                        drawLine(theme.colors.line, Offset(right, top), Offset(right, bottom), axis)
                        model.rows.forEach { row ->
                            val before = row.beforePosition
                            val after = row.afterPosition
                            if (before != null && after != null) {
                                drawLine(theme.chartColor(row.tone), Offset(left, y(before)), Offset(right, y(after)), 2.dp.toPx(), StrokeCap.Round)
                            }
                        }
                        model.rows.forEach { row ->
                            row.beforePosition?.let { drawSummaryDot(Offset(left, y(it)), theme.chartColor(row.tone), theme.colors.surface) }
                            row.afterPosition?.let { drawSummaryDot(Offset(right, y(it)), theme.chartColor(row.tone), theme.colors.surface) }
                        }
                    }
                }
            },
            second = if (showLegend) ({ LumenDataLegend("$label: $legendLabel", legend, labels = labels) }) else null
        )
    }
}

/** A 10 dp tone dot with a 2 dp surface ring that separates crossing lines. */
private fun DrawScope.drawSummaryDot(center: Offset, color: Color, ring: Color) {
    val radius = 5.dp.toPx()
    drawCircle(color, radius + 1.dp.toPx(), center)
    drawCircle(ring, radius, center)
    drawCircle(color, radius - 2.dp.toPx(), center)
}

private val radarSplitWidth = 496.dp

// On portrait phones the square plot sits above the legend. Reserve room for the
// value rows without narrowing them or scaling their text.
internal fun lumenRadarPlotLimit(width: Dp, height: Dp): Dp =
    if (width < radarSplitWidth && height > width) (height * 0.22f).coerceIn(160.dp, 384.dp)
    else 384.dp

/**
 * One spoke per value around a shared scale from zero to [max] (default 100); values are clamped to
 * it. Needs three or more labeled finite values. Numbered spokes match a visible value list.
 */
@Composable
fun LumenRadarChart(
    label: String,
    data: List<LumenSummaryDatum>,
    modifier: Modifier = Modifier,
    max: Double? = null,
    description: String? = null,
    tone: LumenChartTone = LumenChartTone.Series1,
    labels: LumenChartLabels = LumenChartLabels()
) {
    val theme = LocalLumenTheme.current
    val model = lumenRadarModel(data, max)
    val measurer = rememberTextMeasurer()
    LumenSummaryFigure(label, description, modifier) {
        if (!model.valid) {
            LumenSummaryStatus(if (data.isEmpty()) labels.empty else labels.invalidData)
            return@LumenSummaryFigure
        }
        val color = theme.chartColor(tone)
        val tickStyle = lumenTextStyle(11.sp, lineHeight = 11.sp).copy(color = theme.colors.inkSoft, fontFeatureSettings = "tnum")
        LumenSummarySplit(
            radarSplitWidth, 3f, 2f,
            first = {
                val window = LocalWindowInfo.current.containerSize
                val plotMax = with(LocalDensity.current) {
                    lumenRadarPlotLimit(window.width.toDp(), window.height.toDp())
                }
                Box(Modifier.fillMaxWidth(), contentAlignment = Alignment.Center) {
                    Canvas(Modifier.widthIn(max = plotMax).fillMaxWidth().aspectRatio(1f).clearAndSetSemantics {}) {
                        val scale = size.minDimension / 200f
                        val center = Offset(size.width / 2, size.height / 2)
                        val point = { angle: Double, radius: Float ->
                            Offset(center.x + cos(angle).toFloat() * radius, center.y + sin(angle).toFloat() * radius)
                        }
                        val polygon = { radius: (LumenRadarAxis) -> Float ->
                            Path().apply {
                                model.axes.forEachIndexed { index, axis ->
                                    val at = point(axis.angle, radius(axis))
                                    if (index == 0) moveTo(at.x, at.y) else lineTo(at.x, at.y)
                                }
                                close()
                            }
                        }
                        val outer = 68f * scale
                        val hairline = Stroke(0.75f * scale)
                        listOf(0.25f, 0.5f, 0.75f, 1f).forEach { ring -> drawPath(polygon { outer * ring }, theme.colors.line, style = hairline) }
                        model.axes.forEach { axis -> drawLine(theme.colors.line, center, point(axis.angle, outer), 0.75f * scale) }
                        val area = polygon { outer * it.ratio }
                        drawPath(area, color.copy(alpha = 0.22f))
                        drawPath(area, color, style = Stroke(1.5f * scale, join = StrokeJoin.Round))
                        model.axes.forEachIndexed { index, axis ->
                            val at = point(axis.angle, outer * axis.ratio)
                            drawCircle(theme.colors.surface, 3.5f * scale, at)
                            drawCircle(color, 2.5f * scale, at)
                            val text = measurer.measure("${index + 1}", tickStyle)
                            val anchor = point(axis.angle, 84f * scale)
                            val x = when (axis.anchor) {
                                1 -> anchor.x
                                -1 -> anchor.x - text.size.width
                                else -> anchor.x - text.size.width / 2f
                            }
                            drawText(text, topLeft = Offset(x, anchor.y - text.size.height / 2f))
                        }
                    }
                }
            },
            second = {
                LumenSummaryGrid(model.axes.withIndex().toList(), 192.dp) { (index, axis) ->
                    LumenSummaryRuledRow {
                        Row(horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
                            Text("${index + 1}. ${axis.label}", color = theme.colors.inkSoft, style = lumenTextStyle(LumenTypography.SmSize), modifier = Modifier.weight(1f))
                            Text(
                                buildAnnotatedString {
                                    withStyle(SpanStyle(color = theme.colors.ink, fontWeight = FontWeight(LumenTypography.SemiboldWeight))) {
                                        append(labels.formatValue(axis.value))
                                    }
                                    withStyle(SpanStyle(color = theme.colors.inkMuted)) { append(" / ${labels.formatValue(model.max)}") }
                                },
                                style = lumenTextStyle(LumenTypography.SmSize).copy(fontFeatureSettings = "tnum"),
                                maxLines = 1
                            )
                        }
                    }
                }
            }
        )
    }
}

/** The numbered key shared by a treemap tile and its legend entry. */
@Composable
private fun LumenTreemapKey(key: Int, tone: Color) {
    val colors = LocalLumenTheme.current.colors
    val shape = RoundedCornerShape(4.dp)
    Box(
        Modifier
            .heightIn(min = 20.dp)
            .widthIn(min = 20.dp)
            .background(colors.surface, shape)
            .border(1.5.dp, tone, shape)
            .padding(horizontal = LumenSpacing.Xs),
        contentAlignment = Alignment.Center
    ) {
        Text("$key", color = colors.ink, style = lumenTextStyle(11.sp, LumenTypography.SemiboldWeight, 14.sp).copy(fontFeatureSettings = "tnum"))
    }
}

/** A tile's fill: its tone mixed 24% into the surface, as on the web. */
internal fun lumenTreemapTileColor(theme: LumenThemeValues, tone: LumenChartTone): Color =
    lumenColorMix(theme.chartColor(tone), theme.colors.surface, 0.24f)

/**
 * Positive values as rectangles whose areas match their shares. Every tile carries a numbered key
 * that matches the visible legend, which lists each value and share. Zero values are left out.
 */
@Composable
fun LumenTreemap(
    label: String,
    data: List<LumenSummaryDatum>,
    modifier: Modifier = Modifier,
    description: String? = null,
    labels: LumenChartLabels = LumenChartLabels()
) {
    val theme = LocalLumenTheme.current
    val layout = lumenTreemapLayout(data)
    LumenSummaryFigure(label, description, modifier) {
        if (!layout.valid || layout.tiles.isEmpty()) {
            LumenSummaryStatus(if (layout.valid) labels.empty else labels.invalidData)
            return@LumenSummaryFigure
        }
        BoxWithConstraints(
            Modifier
                .fillMaxWidth()
                .aspectRatio(LumenTreemapAspect.toFloat())
                .clip(lumenScopedShape(LumenSurfaceRadius.Sm))
                .background(theme.colors.surfaceMuted)
                .clearAndSetSemantics {}
        ) {
            val plotWidth = maxWidth
            val plotHeight = maxHeight
            layout.tiles.forEach { tile ->
                val tone = theme.chartColor(tile.tone)
                val width = plotWidth * tile.width
                val height = plotHeight * tile.height
                Box(
                    Modifier
                        .offset(plotWidth * tile.x, plotHeight * tile.y)
                        .size(width, height)
                        .background(lumenTreemapTileColor(theme, tile.tone))
                        .border(1.dp, theme.colors.surface)
                        .drawBehind { drawRect(tone, size = Size(size.width, 3.dp.toPx())) }
                ) {
                    if (width >= 24.dp && height >= 20.dp) {
                        Column(Modifier.padding(horizontal = LumenSpacing.Sm, vertical = LumenSpacing.Xs), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                            LumenTreemapKey(tile.key, tone)
                            if (width >= 88.dp && height >= 52.dp) {
                                val style = lumenTextStyle(LumenTypography.XsSize, lineHeight = 16.sp)
                                Text(tile.label, color = theme.colors.ink, style = style, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                Text(labels.formatValue(tile.value), color = theme.colors.ink, style = style.copy(fontWeight = FontWeight(LumenTypography.SemiboldWeight), fontFeatureSettings = "tnum"), maxLines = 1, overflow = TextOverflow.Ellipsis)
                            }
                        }
                    }
                }
            }
        }
        LumenSummaryGrid(layout.tiles, 192.dp) { tile ->
            LumenSummaryRuledRow {
                Row(horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm), verticalAlignment = Alignment.CenterVertically) {
                    LumenTreemapKey(tile.key, theme.chartColor(tile.tone))
                    Text(tile.label, color = theme.colors.inkSoft, style = lumenTextStyle(LumenTypography.SmSize), modifier = Modifier.weight(1f))
                    Text(
                        buildAnnotatedString {
                            withStyle(SpanStyle(color = theme.colors.ink, fontWeight = FontWeight(LumenTypography.SemiboldWeight))) {
                                append(labels.formatValue(tile.value))
                            }
                            withStyle(SpanStyle(color = theme.colors.inkMuted)) { append(" (${lumenSummaryPercent(tile.share)})") }
                        },
                        style = lumenTextStyle(LumenTypography.SmSize).copy(fontFeatureSettings = "tnum"),
                        maxLines = 1
                    )
                }
            }
        }
    }
}

/**
 * A left-to-right gradient through two or more evenly spaced stops, each named below the bar.
 * Stops use a theme [LumenChartTone] or an explicit color; blank labels or unspecified colors are invalid.
 */
@Composable
fun LumenColorScale(
    label: String,
    stops: List<LumenColorScaleStop>,
    modifier: Modifier = Modifier,
    description: String? = null,
    labels: LumenChartLabels = LumenChartLabels()
) {
    val theme = LocalLumenTheme.current
    val colors = lumenColorScaleColors(stops, theme)
    LumenSummaryFigure(label, description, modifier) {
        if (colors == null) {
            LumenSummaryStatus(if (stops.isEmpty()) labels.empty else labels.invalidData)
            return@LumenSummaryFigure
        }
        val shape = RoundedCornerShape(4.dp)
        Box(
            Modifier
                .fillMaxWidth()
                .height(12.dp)
                .background(Brush.horizontalGradient(colors), shape)
                .border(1.dp, theme.colors.line, shape)
                .clearAndSetSemantics {}
        )
        val stop: @Composable (Int, Modifier, Arrangement.Horizontal) -> Unit = { index, itemModifier, arrangement ->
            Row(
                itemModifier.semantics(mergeDescendants = true) {},
                horizontalArrangement = arrangement,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Box(Modifier.size(10.dp).background(colors[index], CircleShape).border(1.dp, theme.colors.line, CircleShape))
                Spacer(Modifier.width(LumenSpacing.Xs))
                Text(stops[index].label, color = theme.colors.inkSoft, style = lumenTextStyle(LumenTypography.XsSize, lineHeight = 16.sp))
            }
        }
        BoxWithConstraints(Modifier.fillMaxWidth()) {
            if (maxWidth >= 96.dp * stops.size) {
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
                    stops.indices.forEach { index ->
                        val arrangement = when (index) {
                            0 -> Arrangement.Start
                            stops.lastIndex -> Arrangement.End
                            else -> Arrangement.Center
                        }
                        stop(index, Modifier.weight(1f), arrangement)
                    }
                }
            } else {
                LumenSummaryGrid(stops.indices.toList(), 96.dp) { index -> stop(index, Modifier, Arrangement.Start) }
            }
        }
    }
}

@Composable
private fun LumenRadialDial(
    label: String,
    value: Double?,
    min: Double,
    max: Double,
    tone: LumenChartTone,
    formatValue: ((Double) -> String)?,
    gauge: Boolean,
    modifier: Modifier,
    labels: LumenChartLabels
) {
    val theme = LocalLumenTheme.current
    val reading = lumenRadialReading(value, min, max, formatValue)
    val text = reading?.text ?: labels.notAvailable
    Column(modifier, horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(10.dp)) {
        Box(
            Modifier
                .widthIn(max = if (gauge) 240.dp else 144.dp)
                .fillMaxWidth()
                .aspectRatio(if (gauge) 108f / 60f else 1f)
                .clearAndSetSemantics {
                    contentDescription = label
                    stateDescription = text
                    if (reading != null) progressBarRangeInfo = ProgressBarRangeInfo(reading.fraction, 0f..1f)
                },
            contentAlignment = if (gauge) Alignment.BottomCenter else Alignment.Center
        ) {
            Canvas(Modifier.matchParentSize()) {
                val scale = size.width / 108f
                val stroke = Stroke(9f * scale, cap = StrokeCap.Round)
                val topLeft = Offset(8f * scale, 8f * scale)
                val arc = Size(92f * scale, 92f * scale)
                val start = if (gauge) 180f else -90f
                val sweep = if (gauge) 180f else 360f
                drawArc(theme.colors.surfaceStrong, start, sweep, false, topLeft, arc, style = stroke)
                if (reading != null && reading.fraction > 0f) {
                    drawArc(theme.chartColor(tone), start, sweep * reading.fraction, false, topLeft, arc, style = stroke)
                }
            }
            Text(
                reading?.text ?: "—",
                color = theme.colors.ink,
                style = lumenTextStyle(if (gauge) 26.sp else 22.sp, LumenTypography.BoldWeight, if (gauge) 28.sp else 24.sp).copy(fontFeatureSettings = "tnum"),
                textAlign = TextAlign.Center,
                maxLines = 2,
                overflow = TextOverflow.Ellipsis,
                modifier = Modifier.padding(horizontal = if (gauge) 48.dp else 24.dp)
            )
        }
        Text(label, color = theme.colors.inkSoft, style = lumenTextStyle(LumenTypography.SmSize), textAlign = TextAlign.Center, modifier = Modifier.clearAndSetSemantics {})
    }
}

/**
 * A half-circle meter for [value] in `min..max` (default 0–100). Values are clamped; the dial shows
 * the percentage of the range unless [formatValue] gives a short reading in the original units.
 */
@Composable
fun LumenGaugeChart(
    label: String,
    value: Double?,
    modifier: Modifier = Modifier,
    min: Double = 0.0,
    max: Double = 100.0,
    tone: LumenChartTone = LumenChartTone.Series1,
    formatValue: ((Double) -> String)? = null,
    labels: LumenChartLabels = LumenChartLabels()
) = LumenRadialDial(label, value, min, max, tone, formatValue, gauge = true, modifier = modifier, labels = labels)

/**
 * A full ring for progress toward [max] (default 0–100). Values are clamped; the ring shows the
 * percentage of the range unless [formatValue] gives a short reading in the original units.
 */
@Composable
fun LumenProgressRing(
    label: String,
    value: Double?,
    modifier: Modifier = Modifier,
    min: Double = 0.0,
    max: Double = 100.0,
    tone: LumenChartTone = LumenChartTone.Series1,
    formatValue: ((Double) -> String)? = null,
    labels: LumenChartLabels = LumenChartLabels()
) = LumenRadialDial(label, value, min, max, tone, formatValue, gauge = false, modifier = modifier, labels = labels)

/**
 * A [LumenStat] with the signed difference from [previous]. [improvement] colors the difference as
 * success or danger; the default stays neutral. Missing or non-finite values read `labels.notAvailable`.
 */
@Composable
fun LumenMetricComparisonCard(
    label: String,
    value: Double?,
    previous: Double?,
    previousLabel: String,
    modifier: Modifier = Modifier,
    improvement: LumenMetricImprovement = LumenMetricImprovement.Neutral,
    unchangedLabel: String = "No change",
    labels: LumenChartLabels = LumenChartLabels()
) {
    val comparison = lumenMetricComparison(value, previous, improvement, labels.formatValue, labels.notAvailable)
    val change = comparison.change
    val trend = comparison.changeText?.takeIf { change != null && change != 0.0 }?.let { text ->
        LumenStatTrend(text, if (change != null && change > 0) LumenStatTrendDirection.Up else LumenStatTrendDirection.Down, comparison.tone)
    }
    val previousText = "$previousLabel ${comparison.previousText}"
    LumenStat(
        label = label,
        value = comparison.valueText,
        modifier = modifier,
        detail = if (change == 0.0) "$unchangedLabel · $previousText" else previousText,
        trend = trend
    )
}
