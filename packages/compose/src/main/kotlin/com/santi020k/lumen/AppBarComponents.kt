package com.santi020k.lumen

import androidx.compose.foundation.layout.RowScope
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.LargeTopAppBar
import androidx.compose.material3.LocalTextStyle
import androidx.compose.material3.MediumTopAppBar
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.material3.TopAppBarScrollBehavior
import androidx.compose.material3.Typography
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Stable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.input.nestedscroll.NestedScrollConnection
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/** Native scrolling policy. Attach the remembered behavior's connection to the screen container. */
enum class LumenTopAppBarScrollMode { Pinned, EnterAlways, ExitUntilCollapsed }
enum class LumenTopAppBarSize { Small, Medium, Large }

@Stable
@OptIn(ExperimentalMaterial3Api::class)
class LumenTopAppBarScrollBehavior internal constructor(internal val material: TopAppBarScrollBehavior) {
    val nestedScrollConnection: NestedScrollConnection get() = material.nestedScrollConnection
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun rememberLumenTopAppBarScrollBehavior(
    mode: LumenTopAppBarScrollMode = LumenTopAppBarScrollMode.Pinned
): LumenTopAppBarScrollBehavior {
    val material =
    when (mode) {
        LumenTopAppBarScrollMode.Pinned -> TopAppBarDefaults.pinnedScrollBehavior()
        LumenTopAppBarScrollMode.EnterAlways -> TopAppBarDefaults.enterAlwaysScrollBehavior()
        LumenTopAppBarScrollMode.ExitUntilCollapsed -> TopAppBarDefaults.exitUntilCollapsedScrollBehavior()
    }
    return remember(material) { LumenTopAppBarScrollBehavior(material) }
}

/** Material's own title family; named themes with serif headings replace only this default. */
private val MaterialTitleFamily = Typography().titleLarge.fontFamily

/** The collapsed height of every Lumen top app bar, as the web's 3.5 rem app header. */
internal val LumenTopAppBarHeight: Dp = 56.dp

/** A small app bar title: 18 sp semibold ink. Medium and large bars keep Material's expanded scale. */
internal val LumenTopAppBarTitleSize: TextUnit = LumenTypography.LgSize

/** Material treats content as beneath the bar once this share of it overlaps. */
internal const val LumenTopAppBarOverlapThreshold: Float = 0.01f

/**
 * The bar keeps one surface color and shows its bottom hairline when content scrolls beneath it.
 * A bar without a scroll behavior keeps the hairline, as the web app header does.
 */
internal fun lumenTopAppBarShowsHairline(hasScrollBehavior: Boolean, overlappedFraction: Float): Boolean =
    !hasScrollBehavior || overlappedFraction > LumenTopAppBarOverlapThreshold

/**
 * System-inset-aware app bar: a 56 dp surface with an 18 sp semibold ink title and soft-ink
 * actions. Scrolling never swaps its color; only the bottom hairline appears. The host owns
 * navigation, action labels, and the screen's content insets.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun LumenTopAppBar(
    title: String,
    modifier: Modifier = Modifier,
    size: LumenTopAppBarSize = LumenTopAppBarSize.Small,
    scrollBehavior: LumenTopAppBarScrollBehavior? = null,
    navigationIcon: @Composable () -> Unit = {},
    actions: @Composable RowScope.() -> Unit = {}
) {
    val palette = LocalLumenTheme.current.colors
    val colors = TopAppBarDefaults.topAppBarColors(
        containerColor = palette.surface,
        scrolledContainerColor = palette.surface,
        navigationIconContentColor = palette.ink,
        titleContentColor = palette.ink,
        actionIconContentColor = palette.inkSoft
    )
    val hairline = lumenSurfaceLine()
    val hairlineWidth = lumenStructuralBorderWidth(LocalLumenNamedTheme.current, 1.dp)
    val barModifier = modifier.drawWithContent {
        drawContent()
        val overlap = scrollBehavior?.material?.state?.overlappedFraction ?: 0f
        if (lumenTopAppBarShowsHairline(scrollBehavior != null, overlap)) {
            val stroke = hairlineWidth.toPx()
            val bounds = this.size
            val y = bounds.height - stroke / 2f
            drawLine(hairline, Offset(0f, y), Offset(bounds.width, y), stroke)
        }
    }
    val serifHeadings = LocalLumenNamedTheme.current?.serifHeadings == true
    val titleContent: @Composable () -> Unit = {
        // Medium and large bars scale the title between their expanded and collapsed rows.
        val base = LocalTextStyle.current
        Text(
            title,
            modifier = Modifier.semantics { heading() },
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
            style = base.copy(
                fontSize = if (size == LumenTopAppBarSize.Small) LumenTopAppBarTitleSize else base.fontSize,
                fontWeight = FontWeight(LumenTypography.SemiboldWeight),
                letterSpacing = 0.sp,
                fontFamily = if (serifHeadings && base.fontFamily == MaterialTitleFamily) FontFamily.Serif else base.fontFamily
            )
        )
    }
    when (size) {
        LumenTopAppBarSize.Small -> TopAppBar(title = titleContent, modifier = barModifier,
            navigationIcon = navigationIcon, actions = actions, expandedHeight = LumenTopAppBarHeight,
            colors = colors, scrollBehavior = scrollBehavior?.material)
        LumenTopAppBarSize.Medium -> MediumTopAppBar(title = titleContent, modifier = barModifier,
            navigationIcon = navigationIcon, actions = actions, collapsedHeight = LumenTopAppBarHeight,
            colors = colors, scrollBehavior = scrollBehavior?.material)
        LumenTopAppBarSize.Large -> LargeTopAppBar(title = titleContent, modifier = barModifier,
            navigationIcon = navigationIcon, actions = actions, collapsedHeight = LumenTopAppBarHeight,
            colors = colors, scrollBehavior = scrollBehavior?.material)
    }
}
