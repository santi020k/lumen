package com.santi020k.lumen.playground.compose

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyListScope
import androidx.compose.foundation.lazy.LazyListState
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.layout.layout
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.res.colorResource
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.LinkAnnotation
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.TextLinkStyles
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.withLink
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.santi020k.lumen.LocalLumenTheme
import com.santi020k.lumen.LumenCard
import com.santi020k.lumen.LumenDisclosure
import com.santi020k.lumen.LumenIcon
import com.santi020k.lumen.LumenIconResource
import com.santi020k.lumen.LumenIcons
import com.santi020k.lumen.LumenIconSize
import com.santi020k.lumen.LumenSectionHeader
import com.santi020k.lumen.LumenSettingsRow
import com.santi020k.lumen.LumenStat
import com.santi020k.lumen.LumenStatDensity
import com.santi020k.lumen.LumenSpacing
import com.santi020k.lumen.LumenSurface
import com.santi020k.lumen.LumenSurfacePadding
import com.santi020k.lumen.LumenSurfaceRadius
import com.santi020k.lumen.LumenSurfaceTone
import com.santi020k.lumen.LumenText
import com.santi020k.lumen.LumenTextTone
import com.santi020k.lumen.LumenTextVariant
import com.santi020k.lumen.LumenThemeScope

private val PlaygroundMaxContentWidth = 1080.dp
private val PlaygroundSectionGap = 24.dp

/** How a destination is laid out: paired columns when [wide], and the horizontal page gutter. */
internal data class PlaygroundLayout(val wide: Boolean, val gutter: Dp)

/**
 * A scrolling destination on the canvas. Phone layouts use one column; wide windows receive
 * larger gutters and a bounded reading width so paired sections do not stretch.
 */
@Composable
internal fun PlaygroundPage(
    listState: LazyListState = rememberLazyListState(),
    content: LazyListScope.(layout: PlaygroundLayout) -> Unit
) {
    BoxWithConstraints(modifier = Modifier.fillMaxSize()) {
        val minimumGutter = if (maxWidth >= 600.dp) 32.dp else 20.dp
        val gutter = maxOf(minimumGutter, (maxWidth - PlaygroundMaxContentWidth) / 2)
        val wide = playgroundUsesPairedPanes((maxWidth - gutter * 2).value, LocalDensity.current.fontScale)
        val layout = PlaygroundLayout(wide, gutter)
        LumenSurface(
            modifier = Modifier.fillMaxSize(),
            tone = LumenSurfaceTone.Canvas,
            padding = LumenSurfacePadding.None,
            radius = LumenSurfaceRadius.None
        ) {
            LazyColumn(
                state = listState,
                modifier = Modifier.fillMaxSize().statusBarsPadding(),
                contentPadding = PaddingValues(start = gutter, end = gutter, top = 16.dp, bottom = 40.dp),
                verticalArrangement = Arrangement.spacedBy(PlaygroundSectionGap)
            ) { content(layout) }
        }
    }
}

/**
 * A destination title. LumenText's Title variant keeps each theme's heading font, weight and
 * serif treatment; the surrounding typography only enlarges the headline step it reads.
 */
@Composable
internal fun PlaygroundDisplayTitle(text: String, modifier: Modifier = Modifier, hero: Boolean = false) {
    val typography = MaterialTheme.typography
    val display = if (hero) typography.headlineLarge else typography.headlineMedium
    MaterialTheme(typography = typography.copy(headlineSmall = display)) {
        LumenText(text, modifier = modifier.semantics { heading() }, variant = LumenTextVariant.Title)
    }
}

/** A destination title with one supporting sentence and optional quiet metadata. */
@Composable
internal fun PlaygroundPageHeader(
    title: String,
    description: String,
    modifier: Modifier = Modifier,
    meta: String? = null,
    trailing: (@Composable () -> Unit)? = null
) {
    Row(
        modifier = modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Md),
        verticalAlignment = Alignment.Top
    ) {
        Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            PlaygroundDisplayTitle(title)
            LumenText(description, tone = LumenTextTone.Soft)
            if (meta != null) {
                LumenText(meta, variant = LumenTextVariant.Caption, tone = LumenTextTone.Muted)
            }
        }
        trailing?.invoke()
    }
}

/** An open section: a heading above its content, without an enclosing card. */
@Composable
internal fun PlaygroundOpenSection(
    title: String,
    modifier: Modifier = Modifier,
    subtitle: String? = null,
    count: String? = null,
    actions: (@Composable () -> Unit)? = null,
    content: @Composable () -> Unit
) {
    Column(modifier = modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(14.dp)) {
        LumenSectionHeader(title = title, subtitle = subtitle, count = count, actions = actions)
        content()
    }
}

/**
 * The shipped launcher mark: the adaptive icon foreground on its own background color. Pass a
 * [label] only when no adjacent text already names the app.
 */
@Composable
internal fun PlaygroundMark(size: Dp = 36.dp, label: String? = null) {
    val labelModifier = if (label == null) Modifier else Modifier.semantics { contentDescription = label }
    Box(
        modifier = Modifier
            .size(size)
            .clip(RoundedCornerShape(size * 0.22f))
            .background(colorResource(R.color.app_icon_background))
            .then(labelModifier),
        contentAlignment = Alignment.Center
    ) {
        // The 108-unit adaptive foreground maps the 64-unit mark onto its central 72 units, so a 1.5x
        // image fills the tile like apps/docs/public/icon.svg (corner radius 14/64).
        Image(
            painter = painterResource(R.drawable.app_icon_foreground),
            contentDescription = null,
            modifier = Modifier.requiredSize(size * 1.5f)
        )
    }
}

internal data class PlaygroundMetric(val label: String, val value: String, val detail: String? = null)

/**
 * Summary values as compact Lumen stats that share one row and one height. Very large text stacks
 * them so each value keeps its full width.
 */
@Composable
internal fun PlaygroundMetricStrip(metrics: List<PlaygroundMetric>, modifier: Modifier = Modifier) {
    val stat: @Composable (PlaygroundMetric, Modifier) -> Unit = { metric, statModifier ->
        LumenStat(metric.label, metric.value, statModifier, detail = metric.detail, density = LumenStatDensity.Compact)
    }
    if (LocalDensity.current.fontScale >= 1.5f) {
        Column(modifier = modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
            metrics.forEach { stat(it, Modifier.fillMaxWidth()) }
        }
    } else {
        Row(
            modifier = modifier.fillMaxWidth().height(IntrinsicSize.Min),
            horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)
        ) {
            metrics.forEach { stat(it, Modifier.weight(1f).fillMaxHeight()) }
        }
    }
}

/**
 * Demo-only switches, such as simulated loading or language, in one collapsible disclosure so the
 * example itself leads. Every example uses this control, so the affordance reads the same everywhere.
 */
@Composable
internal fun PlaygroundDemoControls(
    expanded: Boolean,
    onExpandedChange: (Boolean) -> Unit,
    modifier: Modifier = Modifier,
    title: String = "Demo controls",
    description: String? = "Simulate states for this local example",
    content: @Composable () -> Unit
) {
    LumenDisclosure(
        title = title,
        expanded = expanded,
        onExpandedChange = onExpandedChange,
        modifier = modifier.fillMaxWidth(),
        description = description,
        graphic = { LumenIcon(LumenIcons.SlidersHorizontal, contentDescription = null, size = LumenIconSize.Md) }
    ) {
        Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) { content() }
    }
}

/** One contained group of divided rows, the platform's inset-list idiom. */
@Composable
internal fun PlaygroundGroup(modifier: Modifier = Modifier, content: @Composable () -> Unit) {
    LumenCard(
        modifier = modifier.fillMaxWidth(),
        padding = LumenSurfacePadding.None,
        radius = LumenSurfaceRadius.Lg
    ) {
        Column(modifier = Modifier.fillMaxWidth()) { content() }
    }
}

/** A padded block inside [PlaygroundGroup] for content that is not a single row. */
@Composable
internal fun PlaygroundGroupBlock(content: @Composable () -> Unit) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .padding(LumenSpacing.Lg),
        verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)
    ) { content() }
}

/** A settings row inside [PlaygroundGroup]. */
@Composable
internal fun PlaygroundGroupRow(
    title: String,
    description: String? = null,
    icon: LumenIconResource? = null,
    control: @Composable () -> Unit
) {
    LumenSettingsRow(
        title = title,
        description = description,
        modifier = Modifier.padding(horizontal = LumenSpacing.Lg),
        graphic = if (icon != null) {
            { PlaygroundIconTile(icon) }
        } else {
            null
        },
        control = control
    )
}

/**
 * A row that opens another destination, as a Lumen navigation row with its own chevron, or an
 * external resource, which keeps an external-link icon and a browser action label.
 */
@Composable
internal fun PlaygroundLinkRow(
    title: String,
    description: String?,
    icon: LumenIconResource,
    onClick: () -> Unit,
    external: Boolean = false
) {
    if (!external) {
        LumenSettingsRow(
            title = title,
            description = description,
            modifier = Modifier.padding(horizontal = LumenSpacing.Lg),
            graphic = { PlaygroundIconTile(icon) },
            onClick = onClick
        )
        return
    }
    LumenSettingsRow(
        title = title,
        description = description,
        modifier = Modifier
            .clickable(onClickLabel = "Open in browser", role = Role.Button, onClick = onClick)
            .padding(horizontal = LumenSpacing.Lg),
        graphic = { PlaygroundIconTile(icon) },
        control = {
            LumenIcon(
                LumenIcons.ExternalLink,
                contentDescription = null,
                size = LumenIconSize.Md,
                tint = LocalLumenTheme.current.colors.inkMuted
            )
        }
    )
}

@Composable
internal fun PlaygroundIconTile(icon: LumenIconResource, size: Dp = 36.dp) {
    LumenSurface(
        modifier = Modifier.size(size),
        tone = LumenSurfaceTone.Muted,
        padding = LumenSurfacePadding.None,
        radius = LumenSurfaceRadius.Sm
    ) {
        Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
            LumenIcon(icon, contentDescription = null, size = LumenIconSize.Md, tint = LocalLumenTheme.current.colors.ink)
        }
    }
}

/** Credits line with an accessible inline link to the author's site. */
@Composable
internal fun PlaygroundFooter(modifier: Modifier = Modifier) {
    val colors = LocalLumenTheme.current.colors
    val linkStyles = TextLinkStyles(
        style = SpanStyle(color = colors.brand, fontWeight = FontWeight.SemiBold, textDecoration = TextDecoration.Underline),
        focusedStyle = SpanStyle(background = colors.brandSoft)
    )
    val credits = buildAnnotatedString {
        append("Built with lumen-compose by ")
        withLink(LinkAnnotation.Url("https://santi020k.com", linkStyles)) { append("santi020k") }
    }
    LumenText(credits, modifier = modifier, variant = LumenTextVariant.Caption, tone = LumenTextTone.Muted)
}

/** Horizontal scrolling swatches that bleed to the screen edges while aligning with content. */
@Composable
internal fun ThemeSwatchRow(
    selected: PlaygroundThemePreset,
    onSelect: (PlaygroundThemePreset) -> Unit,
    gutter: Dp,
    modifier: Modifier = Modifier
) {
    val listState = rememberLazyListState(
        initialFirstVisibleItemIndex = (PlaygroundThemePreset.entries.indexOf(selected) - 1).coerceAtLeast(0)
    )
    LazyRow(
        state = listState,
        modifier = modifier
            .horizontalBleed(gutter)
            .selectableGroup()
            .semantics { contentDescription = "Theme" },
        contentPadding = PaddingValues(horizontal = gutter),
        horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)
    ) {
        items(PlaygroundThemePreset.entries, key = { it.id }) { theme ->
            ThemeSwatch(
                theme = theme,
                selected = theme == selected,
                onSelect = { onSelect(theme) },
                modifier = Modifier.width((112f * LocalDensity.current.fontScale.coerceAtLeast(1f)).dp)
            )
        }
    }
}

/** A wrapping grid of swatches sized to the available width. */
@Composable
internal fun ThemeSwatchGrid(
    selected: PlaygroundThemePreset,
    onSelect: (PlaygroundThemePreset) -> Unit,
    modifier: Modifier = Modifier,
    maxColumns: Int = 6
) {
    BoxWithConstraints(modifier = modifier.fillMaxWidth()) {
        val gap = LumenSpacing.Sm
        val columns = playgroundThemeColumns(maxWidth.value, LocalDensity.current.fontScale, maxColumns)
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .selectableGroup()
                .semantics { contentDescription = "Theme" },
            verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)
        ) {
            PlaygroundThemePreset.entries.chunked(columns).forEach { row ->
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(gap)) {
                    row.forEach { theme ->
                        ThemeSwatch(
                            theme = theme,
                            selected = theme == selected,
                            onSelect = { onSelect(theme) },
                            modifier = Modifier.weight(1f)
                        )
                    }
                    repeat(columns - row.size) { Spacer(modifier = Modifier.weight(1f)) }
                }
            }
        }
    }
}

/**
 * A selectable miniature of one theme: its canvas, heading face, primary action fill, link color
 * and accent, rendered through the theme's own scope so fonts and radii are real.
 */
@Composable
internal fun ThemeSwatch(
    theme: PlaygroundThemePreset,
    selected: Boolean,
    onSelect: () -> Unit,
    modifier: Modifier = Modifier
) {
    val app = LocalLumenTheme.current.colors
    // The frame follows the app theme's medium radius, so square themes keep square swatches.
    val shape = MaterialTheme.shapes.medium
    var focused by remember { mutableStateOf(false) }
    val borderColor = when {
        selected -> app.brand
        focused -> app.ink
        else -> app.line
    }

    Column(
        modifier = modifier
            .onFocusChanged { focused = it.isFocused }
            .clip(shape)
            .selectable(selected = selected, role = Role.RadioButton, onClick = onSelect)
            .semantics(mergeDescendants = true) { contentDescription = theme.accessibilityLabel }
            .padding(bottom = LumenSpacing.Xs),
        verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)
    ) {
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .border(if (selected || focused) 2.dp else 1.dp, borderColor, shape)
                .padding(if (selected || focused) 2.dp else 1.dp)
                .clip(shape)
                .clearAndSetSemantics {}
        ) {
            LumenThemeScope(theme.named, preset = theme.shared) {
                val colors = LocalLumenTheme.current.colors
                // The miniature stacks the theme's canvas, a raised surface with its heading face
                // and body text, and its action, link, accent and status colors.
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(colors.canvas)
                        .padding(horizontal = LumenSpacing.Sm, vertical = LumenSpacing.Sm),
                    verticalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    val cardShape = MaterialTheme.shapes.small
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(cardShape)
                            .background(colors.surface)
                            .border(1.dp, colors.line, cardShape)
                            .padding(horizontal = LumenSpacing.Sm, vertical = 6.dp),
                        verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)
                    ) {
                        LumenText("Aa", variant = LumenTextVariant.Title)
                        Box(
                            modifier = Modifier
                                .fillMaxWidth(0.8f)
                                .height(4.dp)
                                .background(colors.inkSoft.copy(alpha = 0.55f), CircleShape)
                        )
                        Box(
                            modifier = Modifier
                                .fillMaxWidth(0.5f)
                                .height(4.dp)
                                .background(colors.inkMuted.copy(alpha = 0.4f), CircleShape)
                        )
                    }
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Xs),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Box(
                            modifier = Modifier
                                .size(width = 30.dp, height = 12.dp)
                                .background(colors.brandSolid, CircleShape)
                        )
                        Box(modifier = Modifier.size(12.dp).background(colors.brand, CircleShape))
                        Box(modifier = Modifier.size(12.dp).background(colors.accent, CircleShape))
                        Box(modifier = Modifier.size(12.dp).background(colors.success, CircleShape))
                    }
                }
            }
            if (selected) {
                Box(
                    modifier = Modifier
                        .align(Alignment.TopEnd)
                        .padding(6.dp)
                        .size(20.dp)
                        .background(app.brand, CircleShape),
                    contentAlignment = Alignment.Center
                ) {
                    LumenIcon(LumenIcons.Check, contentDescription = null, size = LumenIconSize.Sm, tint = app.onBrand)
                }
            }
        }
        LumenText(
            theme.label,
            modifier = Modifier.padding(horizontal = 2.dp),
            variant = LumenTextVariant.Label,
            tone = if (selected) LumenTextTone.Default else LumenTextTone.Soft
        )
    }
}

/** Lets a child extend [amount] past each horizontal edge of its bounded parent. */
private fun Modifier.horizontalBleed(amount: Dp): Modifier = layout { measurable, constraints ->
    val extra = amount.roundToPx()
    val width = constraints.maxWidth + extra * 2
    val placeable = measurable.measure(constraints.copy(minWidth = width, maxWidth = width))
    layout(constraints.maxWidth, placeable.height) { placeable.place(-extra, 0) }
}
