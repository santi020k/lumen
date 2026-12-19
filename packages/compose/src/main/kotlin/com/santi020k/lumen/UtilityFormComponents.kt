// cspell:words tnum Persistable
package com.santi020k.lumen

import android.content.ClipData
import android.os.Build
import android.os.PersistableBundle
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.focusable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.relocation.BringIntoViewRequester
import androidx.compose.foundation.relocation.bringIntoViewRequester
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusProperties
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.isAltPressed
import androidx.compose.ui.input.key.isCtrlPressed
import androidx.compose.ui.input.key.isMetaPressed
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.input.key.utf16CodePoint
import androidx.compose.ui.platform.ClipEntry
import androidx.compose.ui.platform.LocalClipboard
import androidx.compose.ui.platform.LocalLocale
import androidx.compose.ui.semantics.CollectionInfo
import androidx.compose.ui.semantics.CollectionItemInfo
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.collapse
import androidx.compose.ui.semantics.collectionInfo
import androidx.compose.ui.semantics.collectionItemInfo
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.expand
import androidx.compose.ui.semantics.isTraversalGroup
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.em
import androidx.compose.ui.unit.sp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LifecycleEventEffect
import androidx.lifecycle.compose.LocalLifecycleOwner
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Job
import kotlinx.coroutines.currentCoroutineContext
import kotlinx.coroutines.delay
import kotlinx.coroutines.ensureActive
import kotlinx.coroutines.launch

// Secret value -----------------------------------------------------------------------------------

/**
 * A read-only masked [value] named [label], with a Show and Hide toggle and a copy button.
 *
 * The value shows as a fixed mask ("•" × [maskLength], at most 64, or a non-blank [mask]) that
 * never reflects its length, and assistive technology hears [LumenSecretValueLabels.hidden] instead.
 * Revealed text isn't selectable: while revealed and [copy] is true, the copy button, named
 * "Copy {label}", is the only way out. It writes the value to the clipboard marked sensitive and
 * announces the copied or failed label. With a positive [autoHideAfterMillis], the value hides again
 * that long after every reveal and announces the hidden label. With [hidesWhenInactive], the value
 * hides silently when the activity pauses, so it never shows in the recent apps screen. Lumen never
 * logs the value. [onStateChange] reports each state after the first.
 *
 * A new [label] is a new secret: the state resets to hidden. A host that shows a different secret
 * under the same label wraps the call in `key(sourceId) { … }` so nothing carries over.
 */
@Composable
fun LumenSecretValue(
    label: String,
    value: String,
    modifier: Modifier = Modifier,
    autoHideAfterMillis: Long = 0L,
    copy: Boolean = true,
    labels: LumenSecretValueLabels = LumenSecretValueLabels(),
    mask: String? = null,
    maskLength: Int = LumenSecretValueDefaultMaskLength,
    hidesWhenInactive: Boolean = true,
    onStateChange: ((LumenSecretValueState) -> Unit)? = null
) {
    LumenSecretValueContent(
        label = label,
        value = value,
        loadValue = null,
        modifier = modifier,
        autoHideAfterMillis = autoHideAfterMillis,
        cacheOnHide = false,
        copy = copy,
        labels = labels,
        mask = mask,
        maskLength = maskLength,
        hidesWhenInactive = hidesWhenInactive,
        onLoadError = null,
        onStateChange = onStateChange
    )
}

/**
 * A read-only masked value named [label] that [loadValue] supplies on reveal, for a secret the app
 * fetches on demand. Works as the plain-value overload, plus:
 *
 * Revealing calls [loadValue] and announces [LumenSecretValueLabels.loading] while a spinner replaces
 * the reveal icon. A failure shows the error row with a Try again button, announced assertively, and
 * calls [onLoadError]; Lumen never logs the error. Any throwable counts as a failure, including a
 * cancellation the host raises itself, such as `withTimeout`'s; only the component's own
 * cancellation ends the load quietly. A load that finishes after the value was hidden or requested
 * again is dropped. Hiding drops the loaded value unless [cacheOnHide], and leaving the composition
 * or changing [label] always drops it, so the value never reaches saved instance state.
 *
 * With [hidesWhenInactive], pausing hides a revealed value but keeps a load running, because the load
 * may be the credential or biometric prompt that paused the activity. A load that finishes while
 * paused waits and reveals on resume, so the value never shows while the app is in the background.
 */
@Composable
fun LumenSecretValue(
    label: String,
    loadValue: suspend () -> String,
    modifier: Modifier = Modifier,
    autoHideAfterMillis: Long = 0L,
    cacheOnHide: Boolean = false,
    copy: Boolean = true,
    labels: LumenSecretValueLabels = LumenSecretValueLabels(),
    mask: String? = null,
    maskLength: Int = LumenSecretValueDefaultMaskLength,
    hidesWhenInactive: Boolean = true,
    onLoadError: ((Throwable) -> Unit)? = null,
    onStateChange: ((LumenSecretValueState) -> Unit)? = null
) {
    LumenSecretValueContent(
        label = label,
        value = null,
        loadValue = loadValue,
        modifier = modifier,
        autoHideAfterMillis = autoHideAfterMillis,
        cacheOnHide = cacheOnHide,
        copy = copy,
        labels = labels,
        mask = mask,
        maskLength = maskLength,
        hidesWhenInactive = hidesWhenInactive,
        onLoadError = onLoadError,
        onStateChange = onStateChange
    )
}

/**
 * Bookkeeping that must not recompose: the load operation, its job, a load that finished while the
 * app was paused, and copy focus.
 */
private class LumenSecretValueMemory {
    var operation = 0
    var job: Job? = null
    var pendingReveal = -1
    var copyFocused = false
}

/** The last state reported to `onStateChange`; it outlives a [label] reset so the reset reports Hidden. */
private class LumenSecretValueReport {
    var state = LumenSecretValueState.Hidden
}

private enum class LumenSecretCopyFeedback { Idle, Copied, Failed }

@Composable
private fun LumenSecretValueContent(
    label: String,
    value: String?,
    loadValue: (suspend () -> String)?,
    modifier: Modifier,
    autoHideAfterMillis: Long,
    cacheOnHide: Boolean,
    copy: Boolean,
    labels: LumenSecretValueLabels,
    mask: String?,
    maskLength: Int,
    hidesWhenInactive: Boolean,
    onLoadError: ((Throwable) -> Unit)?,
    onStateChange: ((LumenSecretValueState) -> Unit)?
) {
    val report = remember { LumenSecretValueReport() }
    // A new label is a new secret: every state, the pending load and any cached value reset with it.
    key(label) {
        LumenSecretValueBody(
            label, value, loadValue, modifier, autoHideAfterMillis, cacheOnHide, copy, labels, mask, maskLength,
            hidesWhenInactive, onLoadError, onStateChange, report
        )
    }
}

@Composable
private fun LumenSecretValueBody(
    label: String,
    value: String?,
    loadValue: (suspend () -> String)?,
    modifier: Modifier,
    autoHideAfterMillis: Long,
    cacheOnHide: Boolean,
    copy: Boolean,
    labels: LumenSecretValueLabels,
    mask: String?,
    maskLength: Int,
    hidesWhenInactive: Boolean,
    onLoadError: ((Throwable) -> Unit)?,
    onStateChange: ((LumenSecretValueState) -> Unit)?,
    report: LumenSecretValueReport
) {
    val colors = LocalLumenTheme.current.colors
    val words = remember(labels) { resolveLumenSecretValueLabels(labels) }
    val maskText = createLumenSecretValueMask(mask, maskLength)
    val autoHide = resolveLumenSecretValueAutoHide(autoHideAfterMillis)
    val memory = remember { LumenSecretValueMemory() }
    val scope = rememberCoroutineScope()
    val clipboard = LocalClipboard.current
    val toggleFocus = remember { FocusRequester() }
    val currentLoad by rememberUpdatedState(loadValue)
    val currentOnError by rememberUpdatedState(onLoadError)
    val currentOnState by rememberUpdatedState(onStateChange)
    val currentLifecycle by rememberUpdatedState(LocalLifecycleOwner.current.lifecycle)
    val currentHidesWhenInactive by rememberUpdatedState(hidesWhenInactive)

    var state by remember { mutableStateOf(LumenSecretValueState.Hidden) }
    // The loaded secret lives only in memory, never in saved state.
    var loaded by remember { mutableStateOf<String?>(null) }
    var reveals by remember { mutableIntStateOf(0) }
    var spoken by remember { mutableStateOf("") }
    var copyFeedback by remember { mutableStateOf(LumenSecretCopyFeedback.Idle) }
    var copyAttempt by remember { mutableIntStateOf(0) }

    fun announce(message: String) {
        spoken = lumenLiveRegionText(spoken, message)
    }

    fun moveTo(next: LumenSecretValueState) {
        state = next
        if (report.state != next) {
            report.state = next
            currentOnState?.invoke(next)
        }
    }

    fun showRevealed() {
        moveTo(LumenSecretValueState.Revealed)
        reveals += 1
    }

    fun hide(automatic: Boolean) {
        val refocus = memory.copyFocused
        memory.operation += 1
        memory.job?.cancel()
        memory.job = null
        memory.pendingReveal = -1
        if (!cacheOnHide) loaded = null
        copyFeedback = LumenSecretCopyFeedback.Idle
        moveTo(LumenSecretValueState.Hidden)
        if (automatic) announce(words.hidden)
        // The copy button leaves with the value; keep keyboard focus on the toggle.
        if (refocus) {
            memory.copyFocused = false
            toggleFocus.requestFocus()
        }
    }

    fun reveal() {
        memory.operation += 1
        memory.pendingReveal = -1
        val operation = memory.operation
        if (value != null || loaded != null) {
            showRevealed()
            return
        }
        val load = currentLoad ?: return
        moveTo(LumenSecretValueState.Loading)
        announce(words.loading)
        memory.job = scope.launch {
            try {
                val result = load()
                if (memory.operation == operation) {
                    loaded = result
                    // A credential or biometric prompt pauses the activity; reveal only once it resumes.
                    if (currentHidesWhenInactive && !currentLifecycle.currentState.isAtLeast(Lifecycle.State.RESUMED)) {
                        memory.pendingReveal = operation
                    } else {
                        showRevealed()
                    }
                }
            } catch (failure: Throwable) {
                // Rethrow only this component's own cancellation; a host timeout or any other failure,
                // including an Error such as NotImplementedError, is a failed load. Never log the
                // failure: it may describe the secret or its source.
                currentCoroutineContext().ensureActive()
                if (memory.operation == operation) {
                    moveTo(LumenSecretValueState.Error)
                    currentOnError?.invoke(failure)
                }
            }
        }
    }

    LaunchedEffect(Unit) {
        // A label change resets the secret; report Hidden if the previous one was showing.
        if (report.state != LumenSecretValueState.Hidden) {
            report.state = LumenSecretValueState.Hidden
            currentOnState?.invoke(LumenSecretValueState.Hidden)
        }
    }
    LaunchedEffect(reveals, autoHide) {
        val delayMillis = autoHide ?: return@LaunchedEffect
        if (state != LumenSecretValueState.Revealed) return@LaunchedEffect
        delay(delayMillis)
        if (state == LumenSecretValueState.Revealed) hide(automatic = true)
    }
    LaunchedEffect(copyAttempt) {
        if (copyFeedback == LumenSecretCopyFeedback.Idle) return@LaunchedEffect
        delay(LumenSecretValueCopyFeedbackMillis)
        copyFeedback = LumenSecretCopyFeedback.Idle
    }
    if (hidesWhenInactive) {
        LifecycleEventEffect(Lifecycle.Event.ON_PAUSE) {
            // A load keeps running: it may be the prompt that paused the activity.
            if (state == LumenSecretValueState.Revealed || state == LumenSecretValueState.Error) hide(automatic = false)
        }
        LifecycleEventEffect(Lifecycle.Event.ON_RESUME) {
            if (memory.pendingReveal == memory.operation && state == LumenSecretValueState.Loading) {
                memory.pendingReveal = -1
                showRevealed()
            }
        }
    }

    val revealed = state == LumenSecretValueState.Revealed
    val expanded = state != LumenSecretValueState.Hidden
    val secret = if (revealed) value ?: loaded else null
    val showCopy = copy && secret != null
    val borderWidth = lumenStructuralBorderWidth(LocalLumenNamedTheme.current, 1.dp)
    val frameShape = lumenScopedShape(LumenSurfaceRadius.Sm)

    // Naming this group would add a second focus stop that repeats the label, so the drawn label
    // and the toggle's "Show {label}" name carry it.
    Column(
        modifier.semantics { isTraversalGroup = true },
        verticalArrangement = Arrangement.spacedBy(6.dp)
    ) {
        Text(label, color = colors.ink, style = lumenTextStyle(14.sp, 650, 19.6.sp))
        Row(
            Modifier
                .fillMaxWidth()
                .clip(frameShape)
                .background(colors.surface)
                .border(borderWidth, colors.line, frameShape),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Box(
                Modifier
                    .weight(1f)
                    .heightIn(min = LumenSecretValueDisplayMinHeight)
                    .then(
                        if (secret == null) {
                            Modifier.clearAndSetSemantics {
                                contentDescription = if (state == LumenSecretValueState.Loading) words.loading else words.hidden
                            }
                        } else {
                            Modifier
                        }
                    )
                    .padding(horizontal = LumenSpacing.Md, vertical = LumenSpacing.Sm),
                contentAlignment = Alignment.CenterStart
            ) {
                if (secret != null) {
                    // Not selectable: the value leaves only through the copy button, so `copy = false`
                    // keeps it on screen.
                    Text(secret, color = colors.ink, style = lumenSecretValueTextStyle())
                } else {
                    Text(
                        maskText,
                        color = colors.inkMuted,
                        style = lumenSecretValueTextStyle().copy(letterSpacing = 0.12.em),
                        maxLines = 1,
                        softWrap = false
                    )
                }
            }
            Row(
                Modifier.padding(end = 6.dp),
                horizontalArrangement = Arrangement.spacedBy(2.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                val toggleName = lumenSecretValueToggleLabel(words, label, expanded)
                LumenSecretValueAction(
                    icon = if (expanded) LumenChromeIcons.EyeOff else LumenChromeIcons.Eye,
                    busy = state == LumenSecretValueState.Loading,
                    tint = null,
                    modifier = Modifier
                        .focusRequester(toggleFocus)
                        .semantics {
                            contentDescription = toggleName
                            if (expanded) {
                                collapse { hide(automatic = false); true }
                            } else {
                                expand { reveal(); true }
                            }
                        },
                    onClick = { if (expanded) hide(automatic = false) else reveal() }
                )
                if (showCopy) {
                    val copyName = getLumenSecretValueCopyLabel(words, label)
                    LumenSecretValueAction(
                        icon = when (copyFeedback) {
                            LumenSecretCopyFeedback.Copied -> LumenChromeIcons.Check
                            LumenSecretCopyFeedback.Failed -> LumenChromeIcons.X
                            LumenSecretCopyFeedback.Idle -> LumenChromeIcons.Copy
                        },
                        busy = false,
                        tint = when (copyFeedback) {
                            LumenSecretCopyFeedback.Copied -> colors.success
                            LumenSecretCopyFeedback.Failed -> colors.danger
                            LumenSecretCopyFeedback.Idle -> null
                        },
                        modifier = Modifier
                            .onFocusChanged { memory.copyFocused = it.isFocused }
                            .semantics { contentDescription = copyName },
                        onClick = {
                            val text = secret
                            scope.launch {
                                val copied = try {
                                    clipboard.setClipEntry(ClipEntry(lumenSensitiveClipData(label, text)))
                                    true
                                } catch (cancellation: CancellationException) {
                                    throw cancellation
                                } catch (_: RuntimeException) {
                                    false
                                }
                                copyFeedback = if (copied) LumenSecretCopyFeedback.Copied else LumenSecretCopyFeedback.Failed
                                copyAttempt += 1
                                announce(if (copied) words.copied else words.copyError)
                            }
                        }
                    )
                }
            }
        }
        if (state == LumenSecretValueState.Error) {
            FlowRow(
                horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Sm),
                verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm),
                itemVerticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    words.error,
                    Modifier.semantics { liveRegion = LiveRegionMode.Assertive },
                    color = lumenStatusTextColor(colors.danger),
                    style = lumenTextStyle(14.sp, lineHeight = 20.sp)
                )
                LumenButton(
                    onClick = {
                        toggleFocus.requestFocus()
                        reveal()
                    },
                    intent = LumenButtonIntent.Outline,
                    size = LumenControlSize.Sm
                ) { LumenText(words.retry) }
            }
        }
        LumenHiddenAnnouncer(spoken)
    }
}

/** The secret value display: at least the 40 dp control height, as the web field. */
internal val LumenSecretValueDisplayMinHeight: Dp = 40.dp

/** The in-field actions: 32 dp icon buttons that keep a 48 dp touch target. */
internal val LumenSecretValueActionSize: Dp = 32.dp

/** Monospaced 14 sp on 1.4 with tabular, slashed-zero figures, as the web display. */
@Composable
private fun lumenSecretValueTextStyle(): TextStyle =
    lumenTextStyle(14.sp, lineHeight = 19.6.sp).copy(fontFamily = FontFamily.Monospace, fontFeatureSettings = "tnum, zero")

/**
 * A plain-text clip of [value] marked sensitive, so the keyboard's clipboard preview and the system
 * copy confirmation hide it. Android 13 reads the flag; Android 7 to 12 keyboards read the same key.
 */
internal fun lumenSensitiveClipData(label: String, value: String): ClipData {
    val clip = ClipData.newPlainText(label, value)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
        clip.description.extras = PersistableBundle().apply { putBoolean(LumenClipSensitiveExtra, true) }
    }
    return clip
}

/**
 * The sensitive-content extra key. Android 13 published it as `ClipDescription.EXTRA_IS_SENSITIVE`
 * with this value; the literal also reaches the Android 7 to 12 keyboards that read it.
 */
internal const val LumenClipSensitiveExtra = "android.content.extra.IS_SENSITIVE"

/**
 * A 32 dp ghost icon action inside the secret value field: muted ink at rest, ink on surface muted
 * while touched or hovered, or the feedback [tint]. [busy] shows a spinner instead of the icon.
 * Compose extends its touch bounds to 48 dp.
 */
@Composable
private fun LumenSecretValueAction(
    icon: LumenIconResource,
    busy: Boolean,
    tint: Color?,
    modifier: Modifier,
    onClick: () -> Unit
) {
    val colors = LocalLumenTheme.current.colors
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val hovered by interaction.collectIsHoveredAsState()
    val focused by interaction.collectIsFocusedAsState()
    val shape = lumenScopedShape(LumenSurfaceRadius.Sm)
    val active = pressed || hovered

    Box(
        modifier
            .size(LumenSecretValueActionSize)
            .clip(shape)
            .background(if (active) colors.surfaceMuted else Color.Transparent)
            .lumenFocusRing(focused, colors.brand, shape)
            .clickable(interactionSource = interaction, indication = null, role = Role.Button, onClick = onClick),
        contentAlignment = Alignment.Center
    ) {
        if (busy) {
            // The display already names the loading state; keep the spinner out of the button's name.
            Box(Modifier.clearAndSetSemantics { }) { LumenSpinner(Modifier.size(16.dp)) }
        } else {
            LumenGlyph(icon, 16.dp, tint ?: if (active) colors.ink else colors.inkMuted)
        }
    }
}

// List box ---------------------------------------------------------------------------------------

/** The list box frame's inset, as the web's 0.25 rem. */
internal val LumenListBoxPadding: Dp = 4.dp

/** The tallest a list box grows before it scrolls, as the web's 18 rem. */
internal val LumenListBoxMaxHeight: Dp = 288.dp

/** Holds the type-ahead buffer without recomposing. */
private class LumenListBoxTypeahead {
    var query = ""
    var last = 0L
}

/**
 * An always-visible option list named [label] with single or [multiple] selection. [value] holds the
 * selected option values and [onValueChange] reports the next ones: single selection always selects
 * the pressed option and can't be cleared; multiple selection toggles it. A repeated option value
 * keeps its first option, and consecutive options with the same section group under one header.
 *
 * The list is framed like the web list box and scrolls inside [maxHeight]. With [showLabel] the
 * label is drawn above it. [loading] replaces the options with [loadingMessage], announced
 * politely; an empty list shows [emptyMessage]. Clearing [enabled], or loading, turns every option off.
 * [required] adds [requiredLabel] to the spoken name only.
 *
 * Single options are radio buttons and multiple options are checkboxes. Each section is its own
 * collection, so TalkBack reads an option's position within its section. With a hardware keyboard the list is one focus stop: Up and Down move the highlight (wrapping and
 * skipping disabled options), Home and End jump to the ends, Space and Enter choose, and typing
 * jumps to the next label that starts with the typed letters.
 */
@Composable
fun LumenListBox(
    label: String,
    options: List<LumenListBoxOption>,
    value: List<String>,
    onValueChange: (List<String>) -> Unit,
    modifier: Modifier = Modifier,
    multiple: Boolean = false,
    enabled: Boolean = true,
    loading: Boolean = false,
    required: Boolean = false,
    requiredLabel: String = "Required",
    showLabel: Boolean = true,
    emptyMessage: String = "No options available",
    loadingMessage: String = "Loading options",
    maxHeight: Dp = LumenListBoxMaxHeight
) {
    val disabled = !enabled
    val colors = LocalLumenTheme.current.colors
    val normalized = remember(options) { normalizeLumenListBoxOptions(options) }
    val groups = remember(normalized) { groupLumenListBoxOptions(normalized) }
    val selected = remember(value) { value.toHashSet() }
    val unavailable = disabled || loading
    val typeahead = remember { LumenListBoxTypeahead() }
    val currentValue by rememberUpdatedState(value)
    val currentOnChange by rememberUpdatedState(onValueChange)
    var focused by remember { mutableStateOf(false) }
    var active by remember { mutableIntStateOf(-1) }
    val style = lumenListSurfaceStyle()
    val name = if (required) "$label, $requiredLabel" else label
    // Type-ahead matching follows app-language casing rules, including Turkish I.
    val locale = LocalLocale.current.platformLocale

    fun choose(index: Int) {
        val option = normalized.getOrNull(index) ?: return
        if (option.disabled || unavailable) return
        active = index
        val next = lumenListBoxSelection(currentValue, option.value, multiple)
        if (next != currentValue) currentOnChange(next)
    }

    fun onKey(key: Key, codePoint: Int, time: Long): Boolean {
        if (unavailable || normalized.isEmpty()) return false
        when (key) {
            Key.DirectionDown -> active = moveLumenListBoxActive(normalized, active, 1)
            Key.DirectionUp -> active = moveLumenListBoxActive(normalized, active, -1)
            Key.MoveHome -> active = lumenListBoxEdge(normalized, first = true)
            Key.MoveEnd -> active = lumenListBoxEdge(normalized, first = false)
            Key.Enter, Key.NumPadEnter, Key.Spacebar -> if (active >= 0) choose(active) else return false
            else -> {
                if (codePoint <= 0 || !Character.isLetterOrDigit(codePoint)) return false
                if (time - typeahead.last > LumenListBoxTypeaheadMillis) typeahead.query = ""
                typeahead.last = time
                typeahead.query += String(Character.toChars(codePoint))
                val match = findLumenListBoxTypeahead(normalized, typeahead.query, active, locale)
                if (match >= 0) active = match
            }
        }
        return true
    }

    Column(modifier, verticalArrangement = Arrangement.spacedBy(6.dp)) {
        if (showLabel) {
            // The list carries the name, so the drawn label stays out of the accessibility tree.
            Text(label, Modifier.clearAndSetSemantics { }, color = colors.ink, style = lumenFieldLabelStyle())
        }
        Column(
            Modifier
                .fillMaxWidth()
                .lumenFocusOutline(focused, colors.brand, LumenRadius.Md, 2.dp)
                .lumenDepth(lumenScopedDepth(LumenShadowLevel.Sm), style.shape)
                .clip(style.shape)
                .background(style.fill)
                .border(style.lineWidth, style.line, style.shape)
                .onFocusChanged { change ->
                    focused = change.isFocused
                    if (change.isFocused && normalized.getOrNull(active)?.disabled != false) {
                        active = resolveLumenListBoxActive(normalized, currentValue)
                    }
                }
                .focusable(enabled = !unavailable)
                .onPreviewKeyEvent { event ->
                    if (event.type != KeyEventType.KeyDown || event.isCtrlPressed || event.isAltPressed || event.isMetaPressed) {
                        false
                    } else {
                        onKey(event.key, event.utf16CodePoint, event.nativeKeyEvent.eventTime)
                    }
                }
                .semantics {
                    contentDescription = name
                    isTraversalGroup = true
                }
                .heightIn(max = maxHeight)
                .verticalScroll(rememberScrollState())
                .padding(LumenListBoxPadding)
        ) {
            when {
                loading -> LumenListStatus(loadingMessage, announce = true)
                normalized.isEmpty() -> LumenListStatus(emptyMessage, announce = false)
                // Each section is its own collection, so TalkBack says "x of N" within it.
                else -> groups.forEach { group ->
                    Column(
                        Modifier
                            .selectableGroup()
                            .semantics {
                                isTraversalGroup = true
                                collectionInfo = CollectionInfo(rowCount = group.indices.size, columnCount = 1)
                            }
                    ) {
                        group.section?.let { LumenListSectionHeader(it) }
                        group.indices.forEachIndexed { position, index ->
                            val option = normalized[index]
                            key(option.value) {
                                val requester = remember { BringIntoViewRequester() }
                                val highlighted = focused && index == active
                                LaunchedEffect(highlighted) { if (highlighted) requester.bringIntoView() }
                                LumenListOption(
                                    label = option.label,
                                    onClick = { choose(index) },
                                    // Options are reached through the list's keyboard highlight, not focus.
                                    modifier = Modifier
                                        .bringIntoViewRequester(requester)
                                        .focusProperties { canFocus = false }
                                        .semantics { collectionItemInfo = CollectionItemInfo(position, 1, 0, 1) },
                                    description = option.description,
                                    selected = option.value in selected,
                                    highlighted = highlighted,
                                    enabled = !option.disabled && !unavailable,
                                    checkable = multiple,
                                    radio = !multiple
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}
