package com.santi020k.lumen

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.constrainHeight
import androidx.compose.ui.unit.constrainWidth
import androidx.compose.ui.unit.dp

private val workspacePadding = LumenSurfacePadding.Sm

internal fun Density.lumenWorkspaceHasRailSpace(constraints: Constraints, spacingScale: Float): Boolean {
    if (!constraints.hasBoundedWidth || fontScale >= 1.5f) return false
    // LumenCard rounds each inset to pixels before passing the remaining width to the layout.
    val inset = (workspacePadding.value * spacingScale).roundToPx()
    return constraints.maxWidth + 2L * inset >= 896.dp.roundToPx()
}

/** A static group with independent heading actions. A requested rail stacks in a narrow container. */
@Composable
fun LumenWorkspacePanel(
    title: String,
    modifier: Modifier = Modifier,
    description: String? = null,
    rail: Boolean = false,
    padded: Boolean = true,
    actions: (@Composable () -> Unit)? = null,
    content: @Composable ColumnScope.() -> Unit
) {
    val theme = LocalLumenTheme.current
    val colors = theme.colors
    val shape = lumenScopedShape(LumenSurfaceRadius.Md)
    LumenCard(modifier.fillMaxWidth(), variant = LumenCardVariant.Muted, padding = workspacePadding) {
        // Keep the same subtrees mounted when a split view resizes or font scale changes.
        Layout(content = {
            Column(Modifier.fillMaxWidth().background(colors.surface, shape).padding(LumenSpacing.Lg),
                verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
                LumenSectionHeader(title, subtitle = description)
                actions?.invoke()
            }
            Column(Modifier.fillMaxWidth().background(colors.canvas, shape)
                .padding(if (padded) LumenSpacing.Lg else 0.dp),
                verticalArrangement = Arrangement.spacedBy(LumenSpacing.Lg), content = content)
        }) { children, constraints ->
            val gap = LumenSpacing.Sm.roundToPx()
            val wide = rail && lumenWorkspaceHasRailSpace(constraints, theme.appearance.spacingScale)
            val loose = constraints.copy(minWidth = 0, minHeight = 0)
            val header = children[0].measure(if (wide) loose.copy(maxWidth = 248.dp.roundToPx()) else loose)
            val x = if (wide) header.width + gap else 0
            val y = if (wide) 0 else header.height + gap
            val body = children[1].measure(loose.copy(
                maxWidth = (loose.maxWidth - x).coerceAtLeast(0),
                maxHeight = if (loose.hasBoundedHeight) (loose.maxHeight - y).coerceAtLeast(0) else loose.maxHeight
            ))
            val width = constraints.constrainWidth(maxOf(header.width, x + body.width))
            val height = constraints.constrainHeight(maxOf(header.height, y + body.height))
            layout(width, height) {
                header.placeRelative(0, 0)
                body.placeRelative(x, y)
            }
        }
    }
}

/** A scrollable screen with a centered reading column. The host owns scaffold insets and navigation. */
@Composable
fun LumenScreen(
    modifier: Modifier = Modifier,
    maxWidth: Dp = 720.dp,
    content: @Composable ColumnScope.() -> Unit
) {
    val width = if (maxWidth.value.isFinite() && maxWidth > 0.dp) maxWidth else 720.dp
    Box(modifier.fillMaxWidth().verticalScroll(rememberScrollState()).padding(LumenSpacing.Lg),
        contentAlignment = Alignment.TopCenter) {
        Column(Modifier.widthIn(max = width).fillMaxWidth(),
            verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xl), content = content)
    }
}

/** A heading, optional help, grouped rows and a wrapping footer. */
@Composable
fun LumenSettingsSection(
    title: String,
    rows: List<@Composable () -> Unit>,
    modifier: Modifier = Modifier,
    description: String? = null,
    footer: String? = null
) {
    Column(modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
        LumenSectionHeader(title, subtitle = description)
        LumenSettingsGroup(rows)
        if (!footer.isNullOrBlank()) LumenText(footer, variant = LumenTextVariant.Caption, tone = LumenTextTone.Muted)
    }
}

/** A single settings action that opens a web destination with the host's URI handler. */
@Composable
fun LumenSettingsLink(
    title: String,
    destination: String,
    modifier: Modifier = Modifier,
    description: String? = null,
    graphic: (@Composable () -> Unit)? = null
) {
    val handler = LocalUriHandler.current
    val uri = remember(destination) { settingsWebDestination(destination) }
    LumenSettingsRow(title, modifier, description, graphic, onClick = uri?.let { url ->
        { handler.openUri(url) }
    })
}

internal fun settingsWebDestination(destination: String): String? {
    val uri = runCatching { java.net.URI(destination) }.getOrNull() ?: return null
    return destination.takeIf {
        (uri.scheme.equals("https", true) || uri.scheme.equals("http", true)) &&
            !uri.host.isNullOrBlank() && uri.userInfo == null
    }
}

/** App identity, story and localized version/build text supplied by the application. */
@Composable
fun LumenAboutHeader(
    modifier: Modifier = Modifier,
    story: String? = null,
    version: String? = null,
    brand: @Composable () -> Unit
) {
    Column(
        modifier = modifier.fillMaxWidth(),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)
    ) {
        brand()
        if (!story.isNullOrBlank()) LumenText(story, tone = LumenTextTone.Soft)
        if (!version.isNullOrBlank()) {
            LumenText(version, variant = LumenTextVariant.Caption, tone = LumenTextTone.Muted)
        }
    }
}
