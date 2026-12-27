package com.santi020k.lumen

import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.ScrollState
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.SheetValue
import androidx.compose.material3.Text
import androidx.compose.material3.rememberBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalResources
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.DialogWindowProvider

// Capture these in the caller's composition. A dialog window installs its own Android
// locals, including resources that may use the device language. Keep its view and insets.
@Composable
internal fun lumenLocalizedOverlayContent(content: @Composable () -> Unit): @Composable () -> Unit {
    val context = LocalContext.current
    val configuration = LocalConfiguration.current
    val resources = LocalResources.current
    val density = LocalDensity.current
    return {
        CompositionLocalProvider(
            LocalContext provides context,
            LocalConfiguration provides configuration,
            LocalResources provides resources,
            LocalDensity provides density,
            content = content
        )
    }
}

/** The light-scheme scrim tint: the web backdrop's hsl(240 16% 8%), an ink-tinted near black. */
internal val LumenScrimInk: Color = Color(0xFF111118)

/** The opacity of the light-scheme scrim, as on the web. */
internal const val LumenLightScrimOpacity: Float = 0.48f

/** The opacity of the black dark-scheme scrim, so the layer still separates from a dark page. */
internal const val LumenDarkScrimOpacity: Float = 0.6f

/** The one scrim every sheet and dialog of this adapter draws behind itself. */
internal fun lumenScrimColor(isDark: Boolean): Color =
    if (isDark) Color.Black.copy(alpha = LumenDarkScrimOpacity) else LumenScrimInk.copy(alpha = LumenLightScrimOpacity)

/**
 * A dialog window dims with black, so it takes the scrim's opacity; the light scrim's ink tint is
 * within a few levels of black.
 */
internal fun lumenScrimDimAmount(isDark: Boolean): Float =
    if (isDark) LumenDarkScrimOpacity else LumenLightScrimOpacity

/**
 * Sets the enclosing dialog window's dim to the Lumen scrim. Call it from inside a dialog's
 * content; outside a dialog window it does nothing.
 */
@Composable
internal fun LumenDialogScrim() {
    val dimAmount = lumenScrimDimAmount(LocalLumenTheme.current.isDark)
    val window = (LocalView.current.parent as? DialogWindowProvider)?.window
    SideEffect { window?.setDimAmount(dimAmount) }
}

/** The title of a dialog or sheet: 18 sp semibold ink, as the web overlay heading. */
@Composable
internal fun lumenOverlayTitleStyle(): TextStyle =
    lumenTextStyle(LumenTypography.LgSize, LumenTypography.SemiboldWeight, 25.2.sp)

/** The description under an overlay title: 14 sp soft ink. */
@Composable
internal fun lumenOverlayDescriptionStyle(): TextStyle = lumenTextStyle(LumenTypography.SmSize, lineHeight = 21.7.sp)

/** The gap between an overlay title and its description. */
internal val LumenOverlayTitleGap: Dp = 6.dp

/** Which scroll-edge dividers a scrolling overlay body shows. */
@Immutable
internal data class LumenScrollEdges(val top: Boolean, val bottom: Boolean)

/**
 * Header and footer hairlines appear only while the body scrolls beneath them, as on the web
 * dialog: the top one once content has scrolled under a header, the bottom one while more
 * content remains below.
 */
internal fun lumenScrollEdges(hasHeader: Boolean, canScrollBackward: Boolean, canScrollForward: Boolean): LumenScrollEdges =
    LumenScrollEdges(top = hasHeader && canScrollBackward, bottom = canScrollForward)

/**
 * Draws [lumenScrollEdges] hairlines of [color] across a scrolling region, [offset] outside its
 * top and bottom edges and extended [bleed] past each side so they run edge to edge.
 */
internal fun Modifier.lumenScrollEdgeDividers(
    state: ScrollState,
    hasHeader: Boolean,
    color: Color,
    width: Dp,
    bleed: Dp,
    offset: Dp
): Modifier = drawWithContent {
    drawContent()
    val edges = lumenScrollEdges(hasHeader, state.canScrollBackward, state.canScrollForward)
    val stroke = width.toPx()
    val start = -bleed.toPx()
    val end = size.width + bleed.toPx()
    if (edges.top) {
        val y = -offset.toPx()
        drawLine(color, Offset(start, y), Offset(end, y), stroke)
    }
    if (edges.bottom) {
        val y = size.height + offset.toPx()
        drawLine(color, Offset(start, y), Offset(end, y), stroke)
    }
}

/**
 * A controlled native confirmation dialog with explicit cancel and confirm actions. It draws a
 * surface panel with the large radius, an 18 sp semibold title, and a soft 14 sp description
 * over the shared Lumen scrim. A [closeLabel] adds a localized close control beside the title.
 */
@Composable
fun LumenAlertDialog(
    visible: Boolean,
    title: String,
    confirmLabel: String,
    onConfirm: () -> Unit,
    onDismiss: () -> Unit,
    modifier: Modifier = Modifier,
    description: String? = null,
    cancelLabel: String = "Cancel",
    destructive: Boolean = false,
    confirmEnabled: Boolean = true,
    confirmLoading: Boolean = false,
    confirmLoadingLabel: String = "Loading",
    closeLabel: String? = null
) {
    if (!visible) return

    val colors = LocalLumenTheme.current.colors
    val titleStyle = lumenOverlayTitleStyle()
    val descriptionStyle = lumenOverlayDescriptionStyle()

    LumenOverlayScope {
        AlertDialog(
            onDismissRequest = onDismiss,
            modifier = modifier,
            title = lumenLocalizedOverlayContent {
                LumenDialogScrim()
                Row(verticalAlignment = Alignment.Top) {
                    Text(title, modifier = Modifier.weight(1f), style = titleStyle)
                    closeLabel?.let { LumenDismissButton(it, onDismiss) }
                }
            },
            text = description?.let { value -> lumenLocalizedOverlayContent { Text(value, style = descriptionStyle) } },
            confirmButton = lumenLocalizedOverlayContent {
                LumenButton(
                    onClick = onConfirm,
                    intent = if (destructive) LumenButtonIntent.Danger else LumenButtonIntent.Primary,
                    loading = confirmLoading,
                    loadingLabel = confirmLoadingLabel,
                    enabled = confirmEnabled
                ) {
                    Text(confirmLabel)
                }
            },
            dismissButton = lumenLocalizedOverlayContent {
                LumenButton(onClick = onDismiss, intent = LumenButtonIntent.Quiet) {
                    Text(cancelLabel)
                }
            },
            shape = lumenScopedShape(LumenSurfaceRadius.Lg),
            // Material's dialog container is surfaceContainerHigh, which maps to surfaceStrong, and its
            // tonal elevation would tint the surface with brand.
            containerColor = colors.surface,
            titleContentColor = colors.ink,
            textContentColor = colors.inkSoft,
            tonalElevation = 0.dp
        )
    }
}

/**
 * A controlled Material bottom sheet with a shared heading, description, and action layout. The
 * sheet is a surface with large top corners over the shared Lumen scrim; while its body scrolls,
 * hairlines separate it from the heading and the actions. A [closeLabel] adds a localized close
 * control to a dismissible sheet's heading.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun LumenSheet(
    visible: Boolean,
    onDismiss: () -> Unit,
    modifier: Modifier = Modifier,
    title: String? = null,
    description: String? = null,
    dismissible: Boolean = true,
    scrollable: Boolean = true,
    closeLabel: String? = null,
    actions: @Composable () -> Unit = {},
    content: @Composable () -> Unit
) {
    var mounted by remember { mutableStateOf(visible) }
    val currentVisible = rememberUpdatedState(visible)
    val currentDismissible = rememberUpdatedState(dismissible)
    val sheetState = rememberBottomSheetState(
        initialValue = SheetValue.Hidden,
        enabledValues = setOf(SheetValue.Hidden, SheetValue.Expanded),
        confirmValueChange = {
            target -> !currentVisible.value || currentDismissible.value || target != SheetValue.Hidden
        }
    )
    // Changing the controlled value cancels the previous effect, including an unfinished hide.
    LaunchedEffect(visible, sheetState.hasExpandedState) {
        if (visible) {
            mounted = true
            if (sheetState.hasExpandedState) sheetState.show()
        } else if (mounted) {
            sheetState.hide()
            mounted = false
        }
    }
    if (!mounted) return

    val dismiss = { if (currentVisible.value && currentDismissible.value) onDismiss() }
    val theme = LocalLumenTheme.current
    val colors = theme.colors
    val corner = LumenSurfaceRadius.Lg.scoped(theme.appearance.radiusScale)
    val titleStyle = lumenOverlayTitleStyle()
    val descriptionStyle = lumenOverlayDescriptionStyle()
    val divider = lumenSurfaceLine()
    val dividerWidth = lumenStructuralBorderWidth(LocalLumenNamedTheme.current, 1.dp)
    val sectionGap = LumenSpacing.Lg
    val showClose = closeLabel != null && dismissible
    val hasHeader = title != null || description != null || showClose
    val largeText = lumenUsesLargeText()

    LumenOverlayScope {
        val localizedContent = lumenLocalizedOverlayContent(content)
        val localizedActions = lumenLocalizedOverlayContent(actions)
        ModalBottomSheet(
            onDismissRequest = dismiss,
            modifier = modifier,
            sheetState = sheetState,
            shape = RoundedCornerShape(topStart = corner, topEnd = corner),
            containerColor = colors.surface,
            contentColor = colors.ink,
            tonalElevation = 0.dp,
            scrimColor = lumenScrimColor(theme.isDark)
        ) {
            BoxWithConstraints(modifier = Modifier.fillMaxWidth().imePadding()) {
                val scrollAll = scrollable && (largeText || maxHeight < 480.dp)
                val contentScrollState = rememberScrollState()
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .then(if (scrollAll) Modifier.verticalScroll(contentScrollState) else Modifier)
                        .padding(horizontal = LumenSpacing.Xl)
                        .padding(bottom = LumenSpacing.Xl),
                    verticalArrangement = Arrangement.spacedBy(sectionGap)
                ) {
                    if (hasHeader) {
                        Row(verticalAlignment = Alignment.Top) {
                            Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(LumenOverlayTitleGap)) {
                                title?.let {
                                    Text(it, modifier = Modifier.semantics { heading() }, color = colors.ink, style = titleStyle)
                                }
                                description?.let { Text(it, color = colors.inkSoft, style = descriptionStyle) }
                            }
                            if (showClose) LumenDismissButton(closeLabel, dismiss)
                        }
                    }

                    if (scrollable && !scrollAll) {
                        Column(
                            modifier = Modifier
                                .weight(1f, fill = false)
                                .lumenScrollEdgeDividers(
                                    state = contentScrollState,
                                    hasHeader = hasHeader,
                                    color = divider,
                                    width = dividerWidth,
                                    bleed = LumenSpacing.Xl,
                                    offset = sectionGap / 2
                                )
                                .verticalScroll(contentScrollState)
                        ) { localizedContent() }
                    } else {
                        localizedContent()
                    }

                    FlowRow(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm, Alignment.End)
                    ) {
                        localizedActions()
                    }
                }
            }
        }
    }
}

/**
 * One menu action. [leadingIconName] shows a Lumen icon before the label; when
 * [leadingIcon] is also set, the vector wins.
 */
class LumenMenuItem(
    val label: String,
    val enabled: Boolean = true,
    val destructive: Boolean = false,
    val leadingIcon: ImageVector? = null,
    val leadingIconName: LumenIconResource? = null,
    val onClick: () -> Unit
)

/** The inset between a menu panel's edge and its rows. */
internal val LumenMenuInset: Dp = LumenSpacing.Xs

/** The padding of a menu row inside its rounded visual, as the web's 0.375rem 0.5rem. */
internal val LumenMenuItemPadding: PaddingValues = PaddingValues(horizontal = LumenSpacing.Sm, vertical = 6.dp)

/** A menu panel never narrows below the web's 10 rem. */
internal val LumenMenuMinWidth: Dp = 160.dp

/** The opacity of a disabled menu row, as on the web. */
internal const val LumenMenuDisabledOpacity: Float = 0.62f

/** The text and icon colors and the opacity of one menu row. */
@Immutable
internal data class LumenMenuItemStyle(
    val text: Color,
    val icon: Color,
    val alpha: Float
)

/**
 * Menu rows use 14 sp ink with soft-ink icons. Destructive rows mix danger toward ink, like field
 * error text, unless a named theme supplies [statusText]; disabled rows use muted ink and fade.
 */
internal fun lumenMenuItemStyle(
    colors: LumenColorPalette,
    destructive: Boolean,
    enabled: Boolean,
    statusText: Color? = null
): LumenMenuItemStyle {
    if (!enabled) return LumenMenuItemStyle(colors.inkMuted, colors.inkMuted, LumenMenuDisabledOpacity)
    if (!destructive) return LumenMenuItemStyle(colors.ink, colors.inkSoft, 1f)
    val danger = statusText ?: lumenFieldErrorTextColor(colors)
    return LumenMenuItemStyle(danger, danger, 1f)
}

/**
 * A separator sets destructive actions apart: one runs above the first destructive row that
 * follows a non-destructive row. Rows are otherwise stacked without dividers, as on the web.
 */
internal fun lumenMenuSeparatorBefore(destructive: List<Boolean>, index: Int): Boolean =
    index in 1..destructive.lastIndex && destructive[index] && !destructive[index - 1]

/**
 * A controlled native anchored menu with labeled disabled and destructive action states. The
 * panel is a surface with a hairline, the medium radius, and a shadow; rows are 14 sp ink in
 * small-radius quiet rows that fill surface muted while pressed.
 */
@Composable
fun LumenMenu(
    expanded: Boolean,
    onDismissRequest: () -> Unit,
    items: List<LumenMenuItem>,
    modifier: Modifier = Modifier
) {
    val theme = LocalLumenTheme.current
    val colors = theme.colors
    val named = LocalLumenNamedTheme.current
    val statusText = if (theme.isDark) named?.darkStatusText else named?.lightStatusText
    val panel = lumenListSurfaceStyle()
    val destructive = items.map { it.destructive }

    LumenOverlayScope {
        DropdownMenu(
            expanded = expanded,
            onDismissRequest = onDismissRequest,
            modifier = modifier.widthIn(min = LumenMenuMinWidth),
            // A popup window clips drawing at its edge, so the panel uses a Material shadow instead of
            // the token drop shadow, as the option list menu does.
            shape = panel.shape,
            containerColor = panel.fill,
            tonalElevation = 0.dp,
            shadowElevation = LumenElevation.Raised,
            border = BorderStroke(panel.lineWidth, panel.line)
        ) {
            items.forEachIndexed { index, item ->
                if (lumenMenuSeparatorBefore(destructive, index)) {
                    Box(
                        Modifier
                            .fillMaxWidth()
                            .padding(vertical = LumenSpacing.Xs)
                            .height(panel.lineWidth)
                            .background(colors.line)
                    )
                }
                val style = lumenMenuItemStyle(colors, item.destructive, item.enabled, statusText)
                LumenQuietRow(
                    onClick = {
                        onDismissRequest()
                        item.onClick()
                    },
                    modifier = Modifier.padding(horizontal = LumenMenuInset).alpha(style.alpha),
                    enabled = item.enabled,
                    visualMinHeight = LumenMinTouchTarget,
                    contentPadding = LumenMenuItemPadding,
                    horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)
                ) {
                    val leadingIcon = item.leadingIcon
                    val leadingIconName = item.leadingIconName
                    if (leadingIcon != null) {
                        LumenIcon(imageVector = leadingIcon, size = LumenIconSize.Sm, tint = style.icon)
                    } else if (leadingIconName != null) {
                        LumenIcon(name = leadingIconName, size = LumenIconSize.Sm, tint = style.icon)
                    }
                    Text(
                        text = item.label,
                        modifier = Modifier.weight(1f),
                        color = style.text,
                        style = lumenTextStyle(LumenTypography.SmSize, lineHeight = 20.sp)
                    )
                }
            }
        }
    }
}

@Immutable
data class LumenSharePayload(
    val text: String? = null,
    val uri: Uri? = null,
    val subject: String? = null,
    val mimeType: String = "text/plain"
) {
    val hasContent: Boolean
        get() = !text.isNullOrBlank() || uri != null
}

/** An outline Lumen button with a share icon that opens Android's native share sheet for text or a content URI. */
@Composable
fun LumenShareButton(
    payload: LumenSharePayload,
    chooserTitle: String,
    modifier: Modifier = Modifier,
    label: String = "Share",
    enabled: Boolean = true,
    onFailure: (ActivityNotFoundException) -> Unit = {}
) {
    val context = LocalContext.current

    LumenButton(
        onClick = {
            val sendIntent = Intent(Intent.ACTION_SEND).apply {
                type = payload.mimeType
                payload.subject?.let { putExtra(Intent.EXTRA_SUBJECT, it) }
                payload.text?.let { putExtra(Intent.EXTRA_TEXT, it) }
                payload.uri?.let {
                    putExtra(Intent.EXTRA_STREAM, it)
                    addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                }
            }
            val chooser = Intent.createChooser(sendIntent, chooserTitle)

            if (context !is Activity) chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)

            try {
                context.startActivity(chooser)
            } catch (error: ActivityNotFoundException) {
                onFailure(error)
            }
        },
        modifier = modifier,
        intent = LumenButtonIntent.Outline,
        enabled = enabled && payload.hasContent
    ) {
        // An outline action with a leading share glyph, as the web share button.
        LumenIcon(LumenChromeIcons.Share2, contentDescription = null, size = LumenIconSize.Sm)
        Spacer(Modifier.width(LumenSpacing.Sm))
        Text(label)
    }
}
