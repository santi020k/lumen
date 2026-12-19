// cspell:words Animatable
package com.santi020k.lumen

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.tween
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshots.SnapshotStateList
import androidx.compose.runtime.withFrameMillis
import androidx.compose.ui.AbsoluteAlignment
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.PointerEventType
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalAccessibilityManager
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.isTraversalGroup
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

/**
 * One toast in a [LumenToastViewportState] queue. Updates bump [version] to restart its timer and
 * re-announce. [requestedAnnounce] is the host's choice; without one, [announce] follows [variant].
 */
@Stable
internal class LumenToastEntry(
    val id: String,
    title: String,
    description: String?,
    variant: LumenBannerVariant,
    durationMillis: Long,
    action: LumenToastAction?,
    requestedAnnounce: LumenToastAnnouncement?
) {
    var title: String by mutableStateOf(title)
    var description: String? by mutableStateOf(description)
    var variant: LumenBannerVariant by mutableStateOf(variant)
    var durationMillis: Long by mutableLongStateOf(durationMillis)
    var action: LumenToastAction? by mutableStateOf(action)
    var requestedAnnounce: LumenToastAnnouncement? by mutableStateOf(requestedAnnounce)
    var open: Boolean by mutableStateOf(true)
    var version: Int by mutableIntStateOf(0)

    /** The last [version] announced, so a viewport that re-enters composition stays quiet. */
    var announcedVersion: Int = -1

    val announce: LumenToastAnnouncement get() = requestedAnnounce ?: lumenToastDefaultAnnouncement(variant)
}

/**
 * The toast queue a [LumenToastViewport] renders. Create it with [rememberLumenToastViewportState],
 * call [show] from event handlers, and place one viewport over the screen content.
 */
@Stable
class LumenToastViewportState {
    internal val entries: SnapshotStateList<LumenToastEntry> = mutableStateListOf()
    private var counter = 0L

    /**
     * Shows a toast and returns its id. A blank [title] reads "Notification". The toast closes
     * after [durationMillis], or stays until dismissed when it is zero or less; Android may extend
     * the time for users who asked for longer timeouts. Pressing [action] runs it, then dismisses
     * the toast. A null [announce] is assertive for destructive toasts and polite otherwise.
     * Showing an existing [id] again updates that toast, moves it to the newest place, reopens it,
     * and announces it again, even with the same text.
     */
    fun show(
        title: String,
        description: String? = null,
        variant: LumenBannerVariant = LumenBannerVariant.Default,
        durationMillis: Long = LumenToastDefaultDurationMillis,
        action: LumenToastAction? = null,
        announce: LumenToastAnnouncement? = null,
        id: String? = null
    ): String {
        val existing = id?.let { requested -> entries.firstOrNull { it.id == requested } }
        if (existing != null) {
            existing.title = title
            existing.description = description
            existing.variant = variant
            existing.durationMillis = durationMillis
            existing.action = action
            existing.requestedAnnounce = announce
            reopen(existing, moveToNewest = true)
            return existing.id
        }
        val entry = LumenToastEntry(
            id = id ?: nextGeneratedId(),
            title = title,
            description = description,
            variant = variant,
            durationMillis = durationMillis,
            action = action,
            requestedAnnounce = announce
        )
        entries.add(entry)
        return entry.id
    }

    /**
     * Changes the toast [id], restarts its timer, and announces it again; a null argument keeps that
     * field. A toast shown without an explicit announcement follows a new [variant], so a change to
     * destructive turns assertive. An open toast keeps its place; updating a closing toast reopens it
     * as the newest. Returns false when no toast has that id.
     */
    fun update(
        id: String,
        title: String? = null,
        description: String? = null,
        variant: LumenBannerVariant? = null,
        durationMillis: Long? = null,
        action: LumenToastAction? = null,
        announce: LumenToastAnnouncement? = null
    ): Boolean {
        val entry = entries.firstOrNull { it.id == id } ?: return false
        title?.let { entry.title = it }
        description?.let { entry.description = it }
        variant?.let { entry.variant = it }
        durationMillis?.let { entry.durationMillis = it }
        action?.let { entry.action = it }
        announce?.let { entry.requestedAnnounce = it }
        reopen(entry, moveToNewest = false)
        return true
    }

    /** Closes the toast [id]; it animates out, then leaves the queue. Unknown ids are ignored. */
    fun dismiss(id: String) {
        entries.firstOrNull { it.id == id }?.open = false
    }

    /** Closes every toast. */
    fun dismissAll() {
        entries.forEach { it.open = false }
    }

    /** The ids of the open toasts, oldest first. */
    internal val openIds: List<String> get() = entries.filter { it.open }.map { it.id }

    /** Drops a closed toast once its exit has finished. */
    internal fun remove(id: String) {
        entries.removeAll { it.id == id && !it.open }
    }

    /** A generated id that no toast in the queue uses, including a host id that looks generated. */
    private fun nextGeneratedId(): String {
        var candidate: String
        do {
            counter += 1
            candidate = "lumen-toast-$counter"
        } while (entries.any { it.id == candidate })
        return candidate
    }

    /** Opens [entry] again and bumps its version. A closing toast always counts as the newest. */
    private fun reopen(entry: LumenToastEntry, moveToNewest: Boolean) {
        if ((moveToNewest || !entry.open) && entries.lastOrNull() !== entry) {
            entries.remove(entry)
            entries.add(entry)
        }
        entry.open = true
        entry.version += 1
    }
}

/** Remembers a [LumenToastViewportState] for a [LumenToastViewport]. */
@Composable
fun rememberLumenToastViewportState(): LumenToastViewportState = remember { LumenToastViewportState() }

/**
 * Renders the toasts in [state] as a stack at [placement], inset 16 dp inside [windowInsets]. Place
 * it last in a [Box] that fills the screen, like a snackbar host; touches outside the toasts reach
 * the content below.
 *
 * Toasts are at most 384 dp wide and stretch across compact windows, 8 dp apart, with the newest
 * nearest the edge. At most [maxCount] stay open; showing more closes the oldest first. Each toast
 * keeps the [LumenToast] look with the large shadow, rises in when it opens, and fades out when it
 * closes (instantly with reduced motion). Its timer pauses while it is touched, hovered, or holds
 * keyboard focus, and resumes with the remaining time; Android's accessibility timeout preference
 * stretches it, counting the dismiss button as a control. Each toast announces its title and
 * description by its own setting when it shows or changes, through polite and assertive live
 * regions the viewport keeps in place; the stack is named [label]. Every toast has a dismiss
 * button, and Escape closes the focused toast.
 */
@Composable
fun LumenToastViewport(
    state: LumenToastViewportState,
    modifier: Modifier = Modifier,
    placement: LumenToastPlacement = LumenToastPlacement.BottomCenter,
    maxCount: Int = LumenToastDefaultMaxCount,
    label: String = "Notifications",
    windowInsets: WindowInsets = WindowInsets.safeDrawing
) {
    val openIds = state.openIds
    LaunchedEffect(openIds, maxCount) {
        lumenToastOverflow(openIds, maxCount).forEach(state::dismiss)
    }
    val top = placement.isTop
    val reduced = lumenReducedMotion()
    val announcer = remember { LumenToastAnnouncer() }

    BoxWithConstraints(modifier.fillMaxSize()) {
        val compact = maxWidth < LumenToastCompactWidthDp.dp
        Box(
            Modifier
                .fillMaxSize()
                .windowInsetsPadding(windowInsets)
                .padding(LumenSpacing.Lg)
        ) {
            if (state.entries.isNotEmpty()) {
                val ordered = if (top) state.entries.asReversed() else state.entries
                Column(
                    Modifier
                        .align(placement.alignment)
                        .then(if (compact) Modifier else Modifier.widthIn(max = LumenToastMaxWidthDp.dp))
                        .fillMaxWidth()
                        .semantics {
                            contentDescription = label
                            isTraversalGroup = true
                        },
                    verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)
                ) {
                    ordered.forEach { entry ->
                        key(entry.id) { LumenToastViewportItem(state, entry, top, reduced, announcer) }
                    }
                }
            }
        }
        // Always in the tree, so a message is spoken even when its toast appears in the same frame.
        LumenHiddenAnnouncer(announcer.polite)
        LumenHiddenAnnouncer(announcer.assertive, LiveRegionMode.Assertive)
    }
}

/**
 * The viewport's two live regions. A repeated message still changes the text, and messages that
 * arrive within [LumenToastAnnounceMergeMillis] share one update so neither is lost.
 */
@Stable
private class LumenToastAnnouncer {
    var polite: String by mutableStateOf("")
    var assertive: String by mutableStateOf("")
    private var lastMode: LumenToastAnnouncement? = null
    private var lastAt = 0L

    /** Announces [message] at frame time [now], in milliseconds. */
    fun announce(mode: LumenToastAnnouncement, message: String, now: Long) {
        val merge = mode == lastMode && now - lastAt < LumenToastAnnounceMergeMillis
        lastMode = mode
        lastAt = now
        when (mode) {
            LumenToastAnnouncement.Polite -> polite = lumenToastAnnouncerText(polite, message, merge)
            LumenToastAnnouncement.Assertive -> assertive = lumenToastAnnouncerText(assertive, message, merge)
            LumenToastAnnouncement.Off -> Unit
        }
    }
}

private val LumenToastPlacement.isTop: Boolean
    get() = this == LumenToastPlacement.TopLeft || this == LumenToastPlacement.TopCenter || this == LumenToastPlacement.TopRight

private val LumenToastPlacement.alignment: Alignment
    get() = when (this) {
        LumenToastPlacement.TopLeft -> AbsoluteAlignment.TopLeft
        LumenToastPlacement.TopCenter -> Alignment.TopCenter
        LumenToastPlacement.TopRight -> AbsoluteAlignment.TopRight
        LumenToastPlacement.BottomLeft -> AbsoluteAlignment.BottomLeft
        LumenToastPlacement.BottomCenter -> Alignment.BottomCenter
        LumenToastPlacement.BottomRight -> AbsoluteAlignment.BottomRight
    }

/**
 * Compose sends accessibility changes about every 100 ms, so two toasts shown closer together than
 * this join one announcement.
 */
internal const val LumenToastAnnounceMergeMillis = 150L

/** What a toast says: its resolved title, then its description on a new line. */
internal fun lumenToastAnnouncement(title: String, description: String?): String {
    val resolved = resolveLumenToastTitle(title)
    val detail = description?.trim().orEmpty()
    return if (detail.isEmpty()) resolved else "$resolved\n$detail"
}

/**
 * The announcer's next text: [message] appended to [current] when [merge], else [message] alone.
 * It always differs from [current], so a repeated message is spoken again.
 */
internal fun lumenToastAnnouncerText(current: String, message: String, merge: Boolean): String {
    val next = if (merge && current.isNotBlank()) "${current.trimEnd()}\n$message" else message
    return lumenLiveRegionText(current, next)
}

/** The time a toast's timer has left; it survives pauses but not updates. */
private class LumenToastTimer(var remainingMillis: Long)

/** A toast timer counts down in steps this long; a pause forgets at most one partial step. */
private const val LumenToastTimerStepMillis = 100L

@Composable
private fun LumenToastViewportItem(
    state: LumenToastViewportState,
    entry: LumenToastEntry,
    top: Boolean,
    reduced: Boolean,
    announcer: LumenToastAnnouncer
) {
    val density = LocalDensity.current
    val accessibility = LocalAccessibilityManager.current
    val enterOffset = if (top) -12f else 12f
    val exitOffset = if (top) -8f else 8f
    val motionIntensity = LocalLumenMotionIntensity.current
    val alpha = remember { Animatable(if (reduced) 1f else 0f) }
    val offset = remember { Animatable(if (reduced) 0f else enterOffset) }
    val scale = remember { Animatable(1f) }
    var touched by remember { mutableStateOf(false) }
    var hovered by remember { mutableStateOf(false) }
    var focused by remember { mutableStateOf(false) }

    val action = entry.action
    val duration = resolveLumenToastDuration(entry.durationMillis)
    val timeout = duration?.let {
        accessibility?.calculateRecommendedTimeoutMillis(
            originalTimeoutMillis = it,
            containsIcons = true,
            containsText = true,
            // The dismiss button is always there.
            containsControls = true
        ) ?: it
    }
    val timer = remember(entry.version, timeout) { LumenToastTimer(timeout ?: 0L) }

    LaunchedEffect(entry.version) {
        if (entry.open && entry.announcedVersion != entry.version) {
            // Frame time keeps the merge window on the same clock as the rest of the UI.
            val now = withFrameMillis { it }
            entry.announcedVersion = entry.version
            announcer.announce(entry.announce, lumenToastAnnouncement(entry.title, entry.description), now)
        }
    }
    LaunchedEffect(entry.open) {
        if (entry.open) {
            if (reduced) {
                alpha.snapTo(1f)
                offset.snapTo(0f)
                scale.snapTo(1f)
            } else {
                val fade = motionIntensity.millis(LumenMotionDuration.Standard)
                launch { alpha.animateTo(1f, tween(fade, easing = LumenMotion.StandardEasing.toEasing())) }
                launch { offset.animateTo(0f, motionIntensity.moveSpring.spec()) }
                launch { scale.animateTo(1f, motionIntensity.moveSpring.spec()) }
            }
        } else {
            if (!reduced) {
                coroutineScope {
                    val easing = LumenMotion.StandardEasing.toEasing()
                    val exit = motionIntensity.scaleMillis(LumenToastExitMillis)
                    launch { alpha.animateTo(0f, tween(exit, easing = easing)) }
                    launch { offset.animateTo(exitOffset, tween(exit, easing = easing)) }
                    launch { scale.animateTo(0.98f, tween(exit, easing = easing)) }
                }
            }
            state.remove(entry.id)
        }
    }
    LaunchedEffect(timer, entry.open, touched, hovered, focused) {
        if (timeout == null || !entry.open || touched || hovered || focused) return@LaunchedEffect
        // Count down in short steps on the coroutine clock, so a pause keeps the remaining time
        // (give or take one step) and tests can drive the timer with a virtual clock.
        while (timer.remainingMillis > 0L) {
            val step = minOf(timer.remainingMillis, LumenToastTimerStepMillis)
            delay(step)
            timer.remainingMillis -= step
        }
        state.dismiss(entry.id)
    }

    LumenToastSurface(
        title = resolveLumenToastTitle(entry.title),
        modifier = Modifier
            .fillMaxWidth()
            .graphicsLayer {
                this.alpha = alpha.value
                translationY = offset.value * density.density
                scaleX = scale.value
                scaleY = scale.value
            }
            .pointerInput(Unit) {
                awaitPointerEventScope {
                    while (true) {
                        val event = awaitPointerEvent(PointerEventPass.Initial)
                        touched = event.changes.any { it.pressed }
                        when (event.type) {
                            PointerEventType.Enter -> hovered = true
                            PointerEventType.Exit -> hovered = false
                        }
                    }
                }
            }
            .onFocusChanged { focused = it.hasFocus }
            .onKeyEvent { event ->
                if (event.type == KeyEventType.KeyDown && event.key == Key.Escape) {
                    state.dismiss(entry.id)
                    true
                } else {
                    false
                }
            },
        description = entry.description,
        variant = entry.variant,
        dismissLabel = LumenToastDismissLabel,
        onDismiss = { state.dismiss(entry.id) },
        // The viewport's announcers speak the toast, so the surface is not a live region.
        liveRegion = null,
        action = action?.let { current ->
            {
                LumenButton(
                    onClick = {
                        current.onClick()
                        state.dismiss(entry.id)
                    },
                    intent = LumenButtonIntent.Outline,
                    size = LumenControlSize.Sm
                ) { LumenText(current.label) }
            }
        }
    )
}

/** The accessible name of each toast's dismiss button. */
internal const val LumenToastDismissLabel = "Dismiss notification"
