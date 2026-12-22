package com.santi020k.lumen

import androidx.compose.animation.core.Easing
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.compositionLocalWithComputedDefaultOf
import java.math.RoundingMode
import java.text.NumberFormat
import java.util.Locale
import kotlin.math.roundToInt

// Animated number --------------------------------------------------------------------------------

/** How a [LumenAnimatedNumber] moves: [Count] eases the number up; [Odometer] rolls each digit on a reel. */
enum class LumenAnimatedNumberVariant { Count, Odometer }

/** The shared motion durations: 120, 160, 300, 700, and 1000 ms, as the web motion tokens. */
enum class LumenMotionDuration(val millis: Int) {
    Fast(LumenMotion.FastDurationMillis),
    Standard(LumenMotion.StandardDurationMillis),
    Slow(LumenMotion.SlowDurationMillis),
    Entrance(LumenMotion.EntranceDurationMillis),
    Scene(LumenMotion.SceneDurationMillis)
}

/**
 * How much a composition moves, matching the web `data-ui-motion` intensity and
 * `lumenMotionIntensityModels` in `@santi020k/lumen-core`. Reduced motion still keeps every
 * intensity still. Provide it with [LocalLumenMotionIntensity].
 */
enum class LumenMotionIntensity(
    /** Multiplies every motion duration. */
    val durationScale: Float,
    /** The scale a pressed control settles at. */
    val pressScale: Float,
    /** Dp an interactive card rises under a pointer; zero keeps it still. */
    val hoverLiftDp: Float,
    /** The spring behind spatial movement such as toasts and interactive cards. */
    val moveSpring: LumenSpring,
    /** The spring behind press feedback and its release. */
    val pressSpring: LumenSpring
) {
    /** Shorter durations that settle without overshoot, for dense tools. */
    Calm(0.75f, 0.985f, 0f, LumenMotion.FastSpring, LumenMotion.FastSpring),

    /** The shared motion tokens as they are. */
    Standard(1f, 0.975f, 2f, LumenMotion.StandardSpring, LumenMotion.FastSpring),

    /** Longer durations, overshooting movement and deeper press feedback. */
    Expressive(1.2f, 0.95f, 4f, LumenMotion.BouncySpring, LumenMotion.BouncySpring);

    /** A duration token scaled for this intensity, in milliseconds. */
    fun millis(duration: LumenMotionDuration): Int = scaleMillis(duration.millis)

    /** Any duration in milliseconds scaled for this intensity. */
    fun scaleMillis(millis: Int): Int = (millis * durationScale).roundToInt()
}

internal fun lumenPresetMotionIntensity(theme: LumenNamedTheme?): LumenMotionIntensity =
    if (theme == null) LumenMotionIntensity.Standard else LumenNamedThemes.motionIntensity(theme)

/** Reads the nearest named theme unless a parent explicitly provided an intensity. */
val LocalLumenMotionIntensity = compositionLocalWithComputedDefaultOf {
    lumenPresetMotionIntensity(LocalLumenNamedTheme.currentValue)
}

/** The most fraction digits an animated number shows, as the web's clamp. */
internal const val LumenAnimatedNumberMaxDecimals = 20

/** Digits beyond this many render as text, so untrusted values cannot create unbounded reels. */
internal const val LumenOdometerMaxReels = 24

/** The delay between neighboring odometer reels as they start to roll. */
internal const val LumenOdometerStaggerMillis = 70L

/** An odometer reel holds two turns of the digits and rests on the second. */
internal const val LumenOdometerReelRows = 20

/** The count easing, ease-out cubic `1 - (1 - p)^3`, as the web count. */
internal val LumenCountEasing: Easing = Easing { fraction ->
    val rest = 1f - fraction
    1f - rest * rest * rest
}

/** Floors and clamps fraction digits to 0–20, as the web adapters do. */
internal fun resolveLumenAnimatedNumberDecimals(decimals: Int): Int = decimals.coerceIn(0, LumenAnimatedNumberMaxDecimals)

/** The default duration: slow for a count, scene for an odometer. */
internal fun resolveLumenAnimatedNumberDuration(duration: LumenMotionDuration?, variant: LumenAnimatedNumberVariant): LumenMotionDuration =
    duration ?: if (variant == LumenAnimatedNumberVariant.Odometer) LumenMotionDuration.Scene else LumenMotionDuration.Slow

/**
 * A number formatter with exactly [decimals] fraction digits, optional [grouping], and half-up
 * rounding, as `Intl.NumberFormat` with equal minimum and maximum fraction digits.
 */
internal fun lumenAnimatedNumberFormat(decimals: Int, grouping: Boolean, locale: Locale): NumberFormat =
    NumberFormat.getNumberInstance(locale).apply {
        val digits = resolveLumenAnimatedNumberDecimals(decimals)
        minimumFractionDigits = digits
        maximumFractionDigits = digits
        isGroupingUsed = grouping
        roundingMode = RoundingMode.HALF_UP
    }

/** `prefix + format(value) + suffix`. */
internal fun formatLumenAnimatedNumber(value: Double, format: NumberFormat, prefix: String, suffix: String): String =
    prefix + format.format(value) + suffix

/** One odometer part: an ASCII [Digit] on a reel, or a [Text] run such as a separator, sign, or affix. */
@Immutable
internal sealed interface LumenOdometerPart {
    @Immutable
    data class Digit(val digit: Int, val index: Int) : LumenOdometerPart

    @Immutable
    data class Text(val value: String) : LumenOdometerPart
}

/**
 * Splits a formatted number into reels and text runs with one linear scan, as the core
 * `splitLumenOdometer`: each ASCII digit becomes a reel up to [LumenOdometerMaxReels], and every
 * other character, including digits past the cap and non-ASCII digits, stays text.
 */
internal fun splitLumenOdometer(formatted: String): List<LumenOdometerPart> {
    val parts = ArrayList<LumenOdometerPart>()
    val text = StringBuilder()
    var index = 0
    for (character in formatted) {
        if (character in '0'..'9' && index < LumenOdometerMaxReels) {
            if (text.isNotEmpty()) {
                parts += LumenOdometerPart.Text(text.toString())
                text.setLength(0)
            }
            parts += LumenOdometerPart.Digit(character - '0', index)
            index += 1
        } else {
            text.append(character)
        }
    }
    if (text.isNotEmpty()) parts += LumenOdometerPart.Text(text.toString())
    return parts
}

/** The reel row an odometer digit rests on: the digit on the reel's second turn. */
internal fun lumenOdometerRestRow(digit: Int): Int = digit.coerceIn(0, 9) + 10

// Language toggle --------------------------------------------------------------------------------

/** One locale a [LumenLanguageToggle] cycles through: the visible [label] and the language tag [value]. */
@Immutable
data class LumenLocaleOption(val label: String, val value: String)

/** English and Español, as the core `lumenDefaultLocales`. */
internal val LumenDefaultLocales: List<LumenLocaleOption> = listOf(
    LumenLocaleOption("English", "en"),
    LumenLocaleOption("Español", "es")
)

internal const val LumenLanguageLabelTemplate = "Change language from {current} to {next}"

/**
 * Mirrors the core `normalizeLumenLocales`: labels and values are trimmed, blank entries and
 * repeated values are dropped keeping the first, and an empty result falls back to the defaults.
 */
internal fun normalizeLumenLocales(locales: List<LumenLocaleOption>): List<LumenLocaleOption> {
    val values = HashSet<String>()
    val normalized = ArrayList<LumenLocaleOption>()
    for (locale in locales) {
        val label = locale.label.trim()
        val value = locale.value.trim()
        if (label.isEmpty() || value.isEmpty() || !values.add(value)) continue
        normalized += LumenLocaleOption(label, value)
    }
    return normalized.ifEmpty { LumenDefaultLocales }
}

/** The current and next locales: an unknown value is the first locale, and next wraps around. */
internal fun getLumenLocalePair(locales: List<LumenLocaleOption>, value: String?): Pair<LumenLocaleOption, LumenLocaleOption> {
    val list = locales.ifEmpty { LumenDefaultLocales }
    val currentIndex = list.indexOfFirst { it.value == value }.coerceAtLeast(0)
    return list[currentIndex] to list[(currentIndex + 1) % list.size]
}

// Toolbar ----------------------------------------------------------------------------------------

// Secret value -----------------------------------------------------------------------------------

/** The state a [LumenSecretValue] reports to `onStateChange`. */
enum class LumenSecretValueState { Hidden, Loading, Revealed, Error }

/**
 * The words a [LumenSecretValue] shows and speaks, as the core `lumenSecretValueLabels`. Pass only
 * the ones to localize; a blank label falls back to its default. [copy] is joined with the field
 * label for the copy button's name, such as "Copy API key".
 */
@Immutable
data class LumenSecretValueLabels(
    val copy: String = "Copy",
    val copied: String = "Copied",
    val copyError: String = "Could not copy",
    val error: String = "Could not load the value.",
    val hidden: String = "Value hidden",
    val hide: String = "Hide",
    val loading: String = "Loading value",
    val retry: String = "Try again",
    val show: String = "Show"
)

internal const val LumenSecretValueDefaultMaskLength = 8
internal const val LumenSecretValueMaxMaskLength = 64

/** How long copy feedback stays before the copy button resets, as the web copy button. */
internal const val LumenSecretValueCopyFeedbackMillis = 2_000L

/**
 * Mirrors the core `createLumenSecretValueMask`: a non-blank [mask] wins; otherwise "•" repeats
 * [maskLength] times, at most 64, or 8 for anything below 1. It never reflects the secret's length.
 */
internal fun createLumenSecretValueMask(mask: String?, maskLength: Int): String {
    if (mask != null && mask.isNotBlank()) return mask
    val length = if (maskLength > 0) minOf(maskLength, LumenSecretValueMaxMaskLength) else LumenSecretValueDefaultMaskLength
    return "•".repeat(length)
}

/** A positive delay hides the value automatically; zero or less never does. */
internal fun resolveLumenSecretValueAutoHide(millis: Long): Long? = millis.takeIf { it > 0L }

/** Replaces every blank label with its default. */
internal fun resolveLumenSecretValueLabels(labels: LumenSecretValueLabels): LumenSecretValueLabels {
    val defaults = LumenSecretValueLabels()
    fun pick(value: String, fallback: String): String = if (value.isBlank()) fallback else value
    return LumenSecretValueLabels(
        copy = pick(labels.copy, defaults.copy),
        copied = pick(labels.copied, defaults.copied),
        copyError = pick(labels.copyError, defaults.copyError),
        error = pick(labels.error, defaults.error),
        hidden = pick(labels.hidden, defaults.hidden),
        hide = pick(labels.hide, defaults.hide),
        loading = pick(labels.loading, defaults.loading),
        retry = pick(labels.retry, defaults.retry),
        show = pick(labels.show, defaults.show)
    )
}

/** The copy button's name, such as "Copy API key", as the core `getLumenSecretValueCopyLabel`. */
internal fun getLumenSecretValueCopyLabel(labels: LumenSecretValueLabels, label: String): String = "${labels.copy} $label".trim()

/** The reveal toggle's name, such as "Show API key" or "Hide API key". */
internal fun lumenSecretValueToggleLabel(labels: LumenSecretValueLabels, label: String, expanded: Boolean): String =
    "${if (expanded) labels.hide else labels.show} $label".trim()

// Change summary ---------------------------------------------------------------------------------

/**
 * One [LumenChangeSummary] row: a field [label] with its [before] and [after] values. The host
 * decides whether the row [changed]; the summary does no diffing. [id] identifies the field.
 */
@Immutable
data class LumenChangeSummaryItem(
    val id: String,
    val label: String,
    val before: String,
    val after: String,
    val changed: Boolean
)

/** A row reads as one element: "{label}, {state}, {Before} {before}, {After} {after}". */
internal fun lumenChangeSummaryRowDescription(
    item: LumenChangeSummaryItem,
    changedLabel: String,
    unchangedLabel: String,
    beforeLabel: String,
    afterLabel: String
): String = "${item.label}, ${if (item.changed) changedLabel else unchangedLabel}, $beforeLabel ${item.before}, $afterLabel ${item.after}"

/** At this width and above a row lays its label, before, and after values in three columns. */
internal const val LumenChangeSummaryWideWidthDp = 768

// Toast viewport ---------------------------------------------------------------------------------

/** Where a [LumenToastViewport] stacks its toasts. Left and right are physical sides, as on the web. */
enum class LumenToastPlacement { TopLeft, TopCenter, TopRight, BottomLeft, BottomCenter, BottomRight }

/** How a toast is announced when it shows or changes: politely, assertively, or not at all. */
enum class LumenToastAnnouncement { Polite, Assertive, Off }

/** A toast's action button: pressing it runs [onClick], then dismisses the toast. */
@Immutable
class LumenToastAction(val label: String, val onClick: () -> Unit)

internal const val LumenToastDefaultDurationMillis = 5_000L
internal const val LumenToastDefaultTitle = "Notification"
internal const val LumenToastDefaultMaxCount = 3

/** A closing toast animates out for this long before it leaves the stack. */
internal const val LumenToastExitMillis = 240

/** Destructive toasts interrupt; every other variant waits its turn. */
internal fun lumenToastDefaultAnnouncement(variant: LumenBannerVariant): LumenToastAnnouncement =
    if (variant == LumenBannerVariant.Destructive) LumenToastAnnouncement.Assertive else LumenToastAnnouncement.Polite

/** A blank title reads "Notification". */
internal fun resolveLumenToastTitle(title: String): String = title.trim().ifEmpty { LumenToastDefaultTitle }

/** Zero or a negative duration keeps the toast until it is dismissed. */
internal fun resolveLumenToastDuration(durationMillis: Long): Long? = durationMillis.takeIf { it > 0L }

/** The oldest open toasts to close so at most [maxCount] (at least one) stay open. */
internal fun lumenToastOverflow(openIds: List<String>, maxCount: Int): List<String> {
    val limit = maxCount.coerceAtLeast(1)
    return if (openIds.size <= limit) emptyList() else openIds.take(openIds.size - limit)
}

/** Compact windows below this width stretch left and right toasts across the window. */
internal const val LumenToastCompactWidthDp = 600

/** The widest a toast grows, as the web's 24 rem. */
internal const val LumenToastMaxWidthDp = 384

// List box ---------------------------------------------------------------------------------------

/**
 * One [LumenListBox] option. [value] defaults to the label. Consecutive options with the same
 * [section] group under one header. A repeated value keeps its first option.
 */
@Immutable
data class LumenListBoxOption(
    val label: String,
    val value: String = label,
    val disabled: Boolean = false,
    val section: String? = null,
    val description: String? = null
)

/** One run of consecutive options that share a section, with each option's index in the list. */
@Immutable
internal data class LumenListBoxGroup(val section: String?, val indices: List<Int>)

/** The type-ahead buffer resets after this pause, as the web list box. */
internal const val LumenListBoxTypeaheadMillis = 700L

/** Drops options whose value repeats an earlier option's, keeping the first. */
internal fun normalizeLumenListBoxOptions(options: List<LumenListBoxOption>): List<LumenListBoxOption> {
    val values = HashSet<String>()
    return options.filter { values.add(it.value) }
}

/** Groups consecutive options that share a section. */
internal fun groupLumenListBoxOptions(options: List<LumenListBoxOption>): List<LumenListBoxGroup> {
    val groups = ArrayList<LumenListBoxGroup>()
    var section: String? = null
    var indices = ArrayList<Int>()
    options.forEachIndexed { index, option ->
        if (indices.isNotEmpty() && option.section != section) {
            groups += LumenListBoxGroup(section, indices)
            indices = ArrayList()
        }
        section = option.section
        indices += index
    }
    if (indices.isNotEmpty()) groups += LumenListBoxGroup(section, indices)
    return groups
}

/**
 * The values after choosing [value]: single selection always selects it and can't be cleared;
 * multiple selection toggles it, appending new values after the current ones.
 */
internal fun lumenListBoxSelection(values: List<String>, value: String, multiple: Boolean): List<String> = when {
    !multiple -> listOf(value)
    value in values -> values.filter { it != value }
    else -> values + value
}

/**
 * The option to highlight when keyboard focus arrives: the first enabled selected option, else the
 * first enabled option, or -1 when none is enabled.
 */
internal fun resolveLumenListBoxActive(options: List<LumenListBoxOption>, values: List<String>): Int {
    val selected = values.toHashSet()
    val firstSelected = options.indexOfFirst { !it.disabled && it.value in selected }
    return if (firstSelected >= 0) firstSelected else options.indexOfFirst { !it.disabled }
}

/** Moves the highlight by [step], wrapping around and skipping disabled options. */
internal fun moveLumenListBoxActive(options: List<LumenListBoxOption>, current: Int, step: Int): Int {
    if (options.none { !it.disabled }) return -1
    val size = options.size
    var index = if (current in options.indices) current else if (step > 0) -1 else size
    repeat(size) {
        index = ((index + step) % size + size) % size
        if (!options[index].disabled) return index
    }
    return -1
}

/** The first or last enabled option, for Home and End. */
internal fun lumenListBoxEdge(options: List<LumenListBoxOption>, first: Boolean): Int =
    if (first) options.indexOfFirst { !it.disabled } else options.indexOfLast { !it.disabled }

/**
 * The next enabled option, after [current] and wrapping, whose label starts with [query], ignoring
 * case. A one-character query starts after the current option, so repeated presses cycle matches.
 */
internal fun findLumenListBoxTypeahead(options: List<LumenListBoxOption>, query: String, current: Int, locale: Locale): Int {
    if (query.isEmpty() || options.isEmpty()) return -1
    val needle = query.lowercase(locale)
    val size = options.size
    val start = if (query.length == 1) current + 1 else maxOf(current, 0)
    for (offset in 0 until size) {
        val index = ((start + offset) % size + size) % size
        val option = options[index]
        if (!option.disabled && option.label.lowercase(locale).startsWith(needle)) return index
    }
    return -1
}
