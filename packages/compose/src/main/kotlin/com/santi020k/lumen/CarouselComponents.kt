package com.santi020k.lumen

import androidx.compose.ui.res.stringResource
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.sizeIn
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.Alignment
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

enum class LumenCarouselStatus { Ready, Loading, Error }
data class LumenCarouselLabels(
    val previous: String = "Previous slide", val next: String = "Next slide", val empty: String = "No slides",
    val invalid: String = "Invalid carousel selection", val loading: String = "Loading slides", val error: String = "Unable to load slides",
    val position: (LumenCarouselSlide, Int, Int) -> String = { slide, index, count -> "${slide.label}, slide ${index + 1} of $count" }
)

@Composable
private fun localizedCarouselLabels(): LumenCarouselLabels {
    val position = stringResource(R.string.lumen_carousel_position)
    return LumenCarouselLabels(
        previous = stringResource(R.string.lumen_carousel_previous),
        next = stringResource(R.string.lumen_carousel_next),
        empty = stringResource(R.string.lumen_carousel_empty),
        invalid = stringResource(R.string.lumen_carousel_invalid),
        loading = stringResource(R.string.lumen_carousel_loading),
        error = stringResource(R.string.lumen_carousel_error),
        position = { slide, index, count ->
            val suffix = position.replace("{index}", (index + 1).toString()).replace("{count}", count.toString())
            "${slide.label}, $suffix"
        }
    )
}

/** The default width of the next slide that peeks in at the end edge, as the web carousel's partial card. */
internal val LumenCarouselPeek: Dp = 40.dp

/** The gap between neighboring slides. */
internal val LumenCarouselSlideGap: Dp = LumenSpacing.Md

/**
 * A controlled slide carousel. The next slide peeks in by [peek] at the end edge (0 dp shows one
 * full-width slide), and outline chevron buttons end-align below the slides as on the web.
 */
@Composable
fun LumenCarousel(
    label: String, slides: List<LumenCarouselSlide>, index: Int, onIndexChange: (Int) -> Unit,
    modifier: Modifier = Modifier, height: Dp = 200.dp, enabled: Boolean = true,
    status: LumenCarouselStatus = LumenCarouselStatus.Ready, labels: LumenCarouselLabels = localizedCarouselLabels(),
    peek: Dp = LumenCarouselPeek,
    content: @Composable (LumenCarouselSlide, Int) -> Unit
) {
    val disabled = !enabled
    val state = resolveLumenCarousel(slides, index)
    val announcement = when {
        status == LumenCarouselStatus.Loading -> labels.loading
        status == LumenCarouselStatus.Error -> labels.error
        !height.value.isFinite() || height.value <= 0 || height.value > 4096 -> labels.invalid
        state == LumenCarouselState.Empty -> labels.empty
        state == LumenCarouselState.Invalid -> labels.invalid
        else -> null
    }
    Column(modifier.semantics { contentDescription = label }, verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
        if (announcement != null) LumenText(announcement)
        else CarouselReady(slides, index, onIndexChange, height, disabled, labels, peek, content)
    }
}
@Composable
private fun CarouselReady(
    slides: List<LumenCarouselSlide>, index: Int, onIndexChange: (Int) -> Unit,
    height: Dp, disabled: Boolean, labels: LumenCarouselLabels, peek: Dp,
    content: @Composable (LumenCarouselSlide, Int) -> Unit
) {
    val theme = LocalLumenTheme.current
    val state = resolveLumenCarousel(slides, index)
    fun navigate(requested: Int) { if (!disabled) lumenCarouselTarget(state, requested)?.let(onIndexChange) }
    val pager = rememberPagerState(initialPage = index) { slides.size }
    var synchronizing by remember { mutableStateOf(false) }
    var synchronizedIndex by remember { mutableIntStateOf(index) }
    var settledAttempt by remember { mutableIntStateOf(0) }
    LaunchedEffect(index, slides.map { it.id }, settledAttempt) {
        synchronizing = true
        try { pager.scrollToPage(index) }
        finally { synchronizedIndex = index; synchronizing = false }
    }
    LaunchedEffect(pager.settledPage, pager.isScrollInProgress, synchronizing, synchronizedIndex, index) {
        if (!pager.isScrollInProgress && !synchronizing && synchronizedIndex == index && pager.settledPage != index) {
            navigate(pager.settledPage)
            settledAttempt++
        }
    }
    val shownPeek = if (slides.size > 1 && peek.value.isFinite() && peek > 0.dp) peek else 0.dp
    HorizontalPager(
        pager, Modifier.height(height), key = { slides[it].id }, userScrollEnabled = !disabled,
        contentPadding = PaddingValues(end = shownPeek),
        pageSpacing = if (shownPeek > 0.dp) LumenCarouselSlideGap else 0.dp
    ) { page ->
        Box(Modifier.semantics { contentDescription = labels.position(slides[page], page, slides.size) }) {
            content(slides[page], page)
        }
    }
    // Outline chevrons end-align like the web carousel footer and keep 44 dp hit slots.
    val rtl = lumenIsRtl()
    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm, Alignment.End)) {
        LumenIconButton(
            name = if (rtl) LumenChromeIcons.ChevronRight else LumenChromeIcons.ChevronLeft, contentDescription = labels.previous,
            onClick = { navigate(index - 1) }, enabled = !disabled && index > 0,
            intent = LumenButtonIntent.Outline, size = LumenControlSize.Sm
        )
        LumenIconButton(
            name = if (rtl) LumenChromeIcons.ChevronLeft else LumenChromeIcons.ChevronRight, contentDescription = labels.next,
            onClick = { navigate(index + 1) }, enabled = !disabled && index < slides.size - 1,
            intent = LumenButtonIntent.Outline, size = LumenControlSize.Sm
        )
    }
    Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)) {
        slides.forEachIndexed { offset, slide ->
            Box(Modifier.sizeIn(minWidth = 44.dp, minHeight = 44.dp)
                .background(if (offset == index) theme.colors.brandSoft else theme.colors.surface, RoundedCornerShape(LumenRadius.Sm))
                .selectable(offset == index, enabled = !disabled, role = Role.RadioButton) { navigate(offset) }
                .semantics { contentDescription = labels.position(slide, offset, slides.size) }, contentAlignment = Alignment.Center) {
                LumenText((offset + 1).toString())
            }
        }
    }
}
