package com.santi020k.lumen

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
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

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
