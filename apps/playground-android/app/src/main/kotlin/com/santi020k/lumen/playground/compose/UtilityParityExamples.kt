// cspell:words whsec
package com.santi020k.lumen.playground.compose

import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.Orientation
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableDoubleStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.santi020k.lumen.*
import kotlinx.coroutines.delay

internal val utilityExampleNames = setOf(
    "Animated number", "Change summary", "Toolbar", "Theme toggle", "Language toggle", "Secret value", "List box", "Toast viewport"
)

/** The playground's own appearance, so the theme toggle demo drives the real scheme. */
internal class PlaygroundSchemeControl(val darkTheme: Boolean, val onToggle: () -> Unit)

internal val LocalPlaygroundScheme = compositionLocalOf<PlaygroundSchemeControl?> { null }

@Composable
internal fun UtilityParityExample(name: String) {
    Column(Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(LumenSpacing.Lg)) {
        when (name) {
            "Animated number" -> AnimatedNumberExample()
            "Change summary" -> ChangeSummaryExample()
            "Toolbar" -> ToolbarExample()
            "Theme toggle" -> ThemeToggleExample()
            "Language toggle" -> LanguageToggleExample()
            "Secret value" -> SecretValueExample()
            "List box" -> ListBoxExample()
            "Toast viewport" -> ToastViewportExample()
        }
    }
}

private val utilityFigureStyle = TextStyle(fontSize = 32.sp, lineHeight = 38.sp, fontWeight = FontWeight.SemiBold)

@Composable
private fun AnimatedNumberExample() {
    var revenue by remember { mutableDoubleStateOf(12_840.0) }
    var requests by remember { mutableDoubleStateOf(1_284_093.0) }
    var uptime by remember { mutableDoubleStateOf(99.98) }
    Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)) {
        LumenText("Monthly revenue", variant = LumenTextVariant.Caption, tone = LumenTextTone.Muted)
        LumenAnimatedNumber(revenue, prefix = "$", style = utilityFigureStyle)
    }
    Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)) {
        LumenText("API requests", variant = LumenTextVariant.Caption, tone = LumenTextTone.Muted)
        LumenAnimatedNumber(requests, variant = LumenAnimatedNumberVariant.Odometer, style = utilityFigureStyle)
    }
    Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)) {
        LumenText("Uptime", variant = LumenTextVariant.Caption, tone = LumenTextTone.Muted)
        LumenAnimatedNumber(uptime, from = 90.0, decimals = 2, suffix = "%", style = utilityFigureStyle)
    }
    LumenButton(
        onClick = {
            revenue += 1_250.0
            requests += 4_821.0
            uptime = if (uptime > 99.9) 99.95 else 99.98
        },
        intent = LumenButtonIntent.Outline,
        size = LumenControlSize.Sm
    ) { LumenText("Record activity") }
}

@Composable
private fun ChangeSummaryExample() {
    var confirmed by remember { mutableStateOf(false) }
    LumenChangeSummary(
        items = listOf(
            LumenChangeSummaryItem("plan", "Plan", "Starter", "Team", changed = true),
            LumenChangeSummaryItem("seats", "Seats", "5", "12", changed = true),
            LumenChangeSummaryItem("sync", "Sync schedule", "Hourly", "Hourly", changed = false),
            LumenChangeSummaryItem("region", "Data region", "EU West", "EU West", changed = false)
        ),
        label = "Review changes",
        summary = "2 of 4 fields changed"
    ) {
        Row(horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
            LumenButton(onClick = { confirmed = true }, size = LumenControlSize.Sm) {
                LumenText(if (confirmed) "Changes confirmed" else "Confirm changes")
            }
            LumenButton(onClick = { confirmed = false }, intent = LumenButtonIntent.Quiet, size = LumenControlSize.Sm) {
                LumenText("Edit")
            }
        }
    }
}

@Composable
private fun ToolbarExample() {
    var italic by remember { mutableStateOf(true) }
    var underline by remember { mutableStateOf(false) }
    var strike by remember { mutableStateOf(false) }
    var lists by remember { mutableStateOf(setOf("bullets")) }
    var last by remember { mutableStateOf("None") }

    LumenToolbar(label = "Text formatting") {
        LumenToggleButton("Italic", italic, { italic = it }, icon = LumenIcons.Italic, iconOnly = true)
        LumenToggleButton("Underline", underline, { underline = it }, icon = LumenIcons.Underline, iconOnly = true)
        LumenToggleButton("Strikethrough", strike, { strike = it }, icon = LumenIcons.Strikethrough, iconOnly = true)
        LumenDivider()
        LumenToggleGroup(
            label = "Lists",
            items = listOf(
                LumenToggleOption("bullets", "Bullets", LumenIcons.List),
                LumenToggleOption("numbers", "Numbers", LumenIcons.ListOrdered)
            ),
            pressed = lists,
            onPressedChange = { lists = it }
        )
    }
    LumenToolbar(label = "Draft") {
        LumenIconButton(LumenIcons.Undo2, "Undo", onClick = { last = "Undo" })
        LumenIconButton(LumenIcons.Redo2, "Redo", onClick = { last = "Redo" })
        LumenDivider()
        LumenButton(onClick = { last = "Save draft" }, intent = LumenButtonIntent.Quiet) { LumenText("Save draft") }
        LumenButton(onClick = { last = "Publish" }) { LumenText("Publish") }
    }
    Row(horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Lg), verticalAlignment = Alignment.Top) {
        LumenToolbar(label = "Review", orientation = Orientation.Vertical) {
            LumenIconButton(LumenIcons.MessageSquare, "Comment", onClick = { last = "Comment" })
            LumenIconButton(LumenIcons.Link, "Copy link", onClick = { last = "Copy link" })
            LumenDivider()
            LumenIconButton(LumenIcons.Share2, "Share", onClick = { last = "Share" })
        }
        Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)) {
            LumenText("Vertical toolbars stack controls and separate groups with a horizontal rule.", tone = LumenTextTone.Soft)
            LumenText("Last action: $last", variant = LumenTextVariant.Caption, tone = LumenTextTone.Muted)
        }
    }
}

@Composable
private fun ThemeToggleExample() {
    val scheme = LocalPlaygroundScheme.current
    var localDark by remember { mutableStateOf(false) }
    val dark = scheme?.darkTheme ?: localDark
    Row(horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Md), verticalAlignment = Alignment.CenterVertically) {
        LumenThemeToggle(darkTheme = dark, onDarkThemeChange = { next -> if (scheme != null) scheme.onToggle() else localDark = next })
        Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
            LumenText(if (dark) "Dark appearance" else "Light appearance", variant = LumenTextVariant.Label)
            LumenText("Switches this playground's color theme.", variant = LumenTextVariant.Caption, tone = LumenTextTone.Muted)
        }
    }
    Row(horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Md), verticalAlignment = Alignment.CenterVertically) {
        LumenThemeToggle(darkTheme = dark, onDarkThemeChange = {}, enabled = false)
        LumenText("Disabled", variant = LumenTextVariant.Caption, tone = LumenTextTone.Muted)
    }
}

private val playgroundLocales = listOf(
    LumenLocaleOption("English", "en"),
    LumenLocaleOption("Español", "es"),
    LumenLocaleOption("Français", "fr")
)

@Composable
private fun LanguageToggleExample() {
    var language by remember { mutableStateOf("en") }
    var regional by remember { mutableStateOf("es") }
    Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
        LumenLanguageToggle(language, { language = it })
        LumenText("Two languages: each press switches between English and Español.", variant = LumenTextVariant.Caption, tone = LumenTextTone.Muted)
    }
    Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
        LumenLanguageToggle(regional, { regional = it }, locales = playgroundLocales)
        LumenText("Three languages cycle in order and wrap.", variant = LumenTextVariant.Caption, tone = LumenTextTone.Muted)
    }
    LumenLanguageToggle("en", {}, enabled = false)
}

@Composable
private fun SecretValueExample() {
    var state by remember { mutableStateOf(LumenSecretValueState.Hidden) }
    LumenSecretValue(
        label = "API key",
        value = "lmn_test_4f9c2a7e81b3d605",
        autoHideAfterMillis = 30_000L,
        onStateChange = { state = it }
    )
    LumenSecretValue(
        label = "Webhook signing secret",
        loadValue = {
            delay(900)
            "whsec_8d1f0b52c7e94a63"
        },
        maskLength = 12
    )
    LumenText("API key: ${state.name.lowercase()}. Revealed values hide again after 30 seconds.", variant = LumenTextVariant.Caption, tone = LumenTextTone.Muted)
}

private val notificationChannels = listOf(
    LumenListBoxOption("Email", "email", section = "Messaging", description = "Daily digest at 9:00"),
    LumenListBoxOption("Push notification", "push", section = "Messaging"),
    LumenListBoxOption("SMS", "sms", disabled = true, section = "Messaging", description = "Needs a verified number"),
    LumenListBoxOption("Slack", "slack", section = "Integrations"),
    LumenListBoxOption("Microsoft Teams", "teams", section = "Integrations")
)

@Composable
private fun ListBoxExample() {
    var channel by remember { mutableStateOf(listOf("push")) }
    var labels by remember { mutableStateOf(listOf("bug", "docs")) }
    // A taller limit than the 288 dp default keeps every demo option in view.
    LumenListBox(label = "Notification channel", options = notificationChannels, value = channel, onValueChange = { channel = it }, maxHeight = 360.dp)
    LumenListBox(
        label = "Labels",
        options = listOf(LumenListBoxOption("Bug", "bug"), LumenListBoxOption("Feature", "feature"), LumenListBoxOption("Docs", "docs")),
        value = labels,
        onValueChange = { labels = it },
        multiple = true
    )
}

@Composable
private fun ToastViewportExample() {
    val toasts = rememberLumenToastViewportState()
    var shown by remember { mutableIntStateOf(0) }
    // Persistent toasts so the demo and its catalog capture show a settled stack.
    LaunchedEffect(toasts) {
        toasts.show("Changes saved", "All shared native catalogs were updated.", LumenBannerVariant.Success, durationMillis = 0L, id = "saved")
        toasts.show("Storage almost full", "Archive old screenshots to free space.", LumenBannerVariant.Warning, durationMillis = 0L, id = "storage")
        toasts.show(
            "Upload failed",
            "The capture could not be sent.",
            LumenBannerVariant.Destructive,
            durationMillis = 0L,
            action = LumenToastAction("Retry") { toasts.show("Upload restarted", id = "retry") },
            id = "upload"
        )
    }
    val colors = LocalLumenTheme.current.colors
    Box(
        Modifier
            .fillMaxWidth()
            .height(460.dp)
            .clip(RoundedCornerShape(LumenRadius.Md))
            .background(colors.surfaceMuted)
    ) {
        Column(Modifier.padding(LumenSpacing.Lg), verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
            LumenText("Workspace activity", variant = LumenTextVariant.Label)
            LumenButton(
                onClick = {
                    shown += 1
                    toasts.show("Report exported", "Report $shown is ready to download.")
                },
                intent = LumenButtonIntent.Outline,
                size = LumenControlSize.Sm
            ) { LumenText("Show a toast") }
        }
        LumenToastViewport(toasts, windowInsets = WindowInsets(0))
    }
}
