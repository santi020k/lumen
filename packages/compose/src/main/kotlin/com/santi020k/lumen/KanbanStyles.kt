package com.santi020k.lumen

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/** The column and card chrome shared by the kanban board and column. */
@Immutable
internal data class LumenKanbanChrome(
    val columnFill: Color,
    val columnPadding: Dp,
    val columnGap: Dp,
    val cardFill: Color,
    val cardBorder: Color,
    val cardShadow: LumenShadowLevel,
    val cardHorizontalPadding: Dp,
    val cardVerticalPadding: Dp
)

/**
 * Kanban columns are a quiet surface-muted fill with no frame, so cards are the only bordered
 * layer: a surface with the card hairline, the small token shadow, and 12 × 14 dp padding, as on
 * the web. Named themes with their own elevation keep the full line color for the card edge.
 */
internal fun lumenKanbanChrome(colors: LumenColorPalette, elevation: LumenThemeElevation? = null, flatCards: Boolean = false): LumenKanbanChrome {
    val card = lumenCardPalette(colors, LumenCardVariant.Default, elevation, flatCards)
    return LumenKanbanChrome(
        columnFill = colors.surfaceMuted,
        columnPadding = LumenSpacing.Md,
        columnGap = LumenSpacing.Sm,
        cardFill = card.background,
        cardBorder = card.border,
        cardShadow = LumenShadowLevel.Sm,
        cardHorizontalPadding = 14.dp,
        cardVerticalPadding = LumenSpacing.Md
    )
}

/** The size of a kanban column heading. */
internal val LumenKanbanTitleSize: TextUnit = 13.sp

/** The visual size of a kanban move control inside its 48 dp hit slot. */
internal val LumenKanbanMoveVisualSize: Dp = 32.dp

/** The glyph size of a kanban move control. */
internal val LumenKanbanMoveIconSize: Dp = 16.dp

/**
 * The glyph of a move control: a chevron toward the start or end for another column (mirrored in
 * right-to-left layouts), and an arrow up or down within the same column.
 */
internal fun lumenKanbanMoveIcon(fromColumn: Int, toColumn: Int, fromIndex: Int, toIndex: Int): LumenIconResource = when {
    toColumn < fromColumn -> LumenChromeIcons.ChevronLeft
    toColumn > fromColumn -> LumenChromeIcons.ChevronRight
    toIndex < fromIndex -> LumenChromeIcons.ArrowUp
    else -> LumenChromeIcons.ArrowDown
}

/** A kanban column's resolved shape, fill, and inset. */
@Immutable
internal class LumenKanbanColumnFrame(
    val shape: Shape,
    val fill: Color,
    val padding: Dp
)

@Composable
internal fun lumenKanbanColumnFrame(): LumenKanbanColumnFrame {
    val theme = LocalLumenTheme.current
    val chrome = lumenKanbanChrome(theme.colors, LocalLumenNamedTheme.current?.elevation, LocalLumenNamedTheme.current?.flatCards == true)
    return LumenKanbanColumnFrame(
        shape = lumenScopedShape(LumenSurfaceRadius.Lg),
        fill = chrome.columnFill,
        padding = chrome.columnPadding * theme.appearance.spacingScale
    )
}

/** Draws a kanban column's quiet fill and insets its content. */
internal fun Modifier.lumenKanbanColumn(frame: LumenKanbanColumnFrame): Modifier =
    clip(frame.shape).background(frame.fill).padding(frame.padding)

/** A kanban column heading: 13 sp semibold ink, as the web's column heading. */
@Composable
internal fun LumenKanbanColumnTitle(text: String, modifier: Modifier = Modifier) {
    Text(
        text,
        modifier = modifier.semantics { heading() },
        color = LocalLumenTheme.current.colors.ink,
        style = lumenTextStyle(LumenKanbanTitleSize, LumenTypography.SemiboldWeight, 20.sp)
    )
}

/** A status or empty line inside a kanban column, in 13 sp muted ink. */
@Composable
internal fun LumenKanbanNote(text: String, modifier: Modifier = Modifier) {
    Text(
        text,
        modifier = modifier.padding(horizontal = LumenSpacing.Xs),
        color = LocalLumenTheme.current.colors.inkMuted,
        style = lumenTextStyle(13.sp, lineHeight = 19.sp)
    )
}

/** The grip glyph a draggable card shows at its top end, as the web's drag handle. */
internal val LumenKanbanGripSize: Dp = 16.dp

/**
 * One kanban card surface around [content]. A [draggable] card shows a muted grip-vertical glyph
 * at its top end; [footer] holds the card's move controls along its bottom edge.
 */
@Composable
internal fun LumenKanbanCardSurface(
    modifier: Modifier = Modifier,
    draggable: Boolean = false,
    footer: (@Composable () -> Unit)? = null,
    content: @Composable () -> Unit
) {
    val theme = LocalLumenTheme.current
    val named = LocalLumenNamedTheme.current
    val chrome = lumenKanbanChrome(theme.colors, named?.elevation, named?.flatCards == true)
    val shape = lumenScopedShape(LumenSurfaceRadius.Lg)
    val scale = theme.appearance.spacingScale
    Column(
        modifier
            .fillMaxWidth()
            .lumenDepth(lumenScopedDepth(chrome.cardShadow), shape)
            .clip(shape)
            .background(chrome.cardFill)
            .border(lumenStructuralBorderWidth(named, theme.appearance.borderWidth.dp), chrome.cardBorder, shape)
            .padding(horizontal = chrome.cardHorizontalPadding * scale, vertical = chrome.cardVerticalPadding * scale)
    ) {
        CompositionLocalProvider(LocalContentColor provides theme.colors.ink) {
            Row(verticalAlignment = Alignment.Top, horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
                Box(Modifier.weight(1f)) { content() }
                if (draggable) LumenGlyph(LumenChromeIcons.GripVertical, LumenKanbanGripSize, theme.colors.inkMuted,
                    modifier = Modifier.padding(top = 2.dp).clearAndSetSemantics {})
            }
            if (footer != null) footer()
        }
    }
}

/** The default kanban card body: the card label in 14 sp medium ink. */
@Composable
internal fun LumenKanbanCardLabel(card: LumenKanbanCard) {
    Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)) {
        Text(
            card.label,
            color = LocalLumenTheme.current.colors.ink,
            style = lumenTextStyle(LumenTypography.SmSize, LumenTypography.MediumWeight, 20.sp)
        )
        card.meta?.let {
            Text(it, color = LocalLumenTheme.current.colors.inkMuted,
                style = lumenTextStyle(LumenTypography.XsSize, lineHeight = 16.sp))
        }
        // A blank tag shows nothing, so a host can clear it without a stray empty pill.
        lumenKanbanCardTag(card)?.let { LumenBadge(it) }
    }
}

/** The tag badge text a card shows under its title, or null when the card has no visible tag. */
internal fun lumenKanbanCardTag(card: LumenKanbanCard): String? = card.tag?.takeIf { it.isNotBlank() }

/**
 * A column heading row: the title, which wraps rather than truncating, and a count pill beside it.
 * The pill shows [count] and reads as [countDescription] when one is given.
 */
@Composable
internal fun LumenKanbanColumnHeader(title: String, count: String?, modifier: Modifier = Modifier, countDescription: String? = null) {
    Row(modifier.padding(horizontal = LumenSpacing.Xs), horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm),
        verticalAlignment = Alignment.CenterVertically) {
        LumenKanbanColumnTitle(title, Modifier.weight(1f, fill = false))
        if (count != null) LumenCountPill(count, if (countDescription == null) Modifier else Modifier.clearAndSetSemantics {
            contentDescription = countDescription
        })
    }
}
