package com.santi020k.lumen

import android.app.UiModeManager
import android.content.Context
import android.database.ContentObserver
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.view.accessibility.AccessibilityManager
import androidx.annotation.RequiresApi
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalInspectionMode

/**
 * Whether Android asks for more contrast in this scope. [LumenThemeScope] follows the system
 * settings only for a theme with a brand gradient or the Dots treatments; [lumenBrandBrush] and the
 * Dots theme's card halftone and default skeleton pattern read the result.
 */
internal val LocalLumenIncreasedContrast = staticCompositionLocalOf { false }

/**
 * The secure setting behind Android's High contrast text. Android 16 reports it through
 * `AccessibilityManager`; earlier releases expose only this key, which React Native reads too.
 */
private const val LumenHighTextContrastSetting = "high_text_contrast_enabled"

/**
 * Whether Android asks for more contrast: a system contrast level above the standard 0, which
 * Android 14 and later offer, or High contrast text. Either one turns brand gradients back into
 * their solid fill. A reduced contrast level keeps the gradient.
 */
internal fun lumenIncreasedContrast(contrastLevel: Float, highContrastText: Boolean): Boolean =
    highContrastText || contrastLevel > 0f

/**
 * Reads Android's contrast settings and follows their changes while the caller stays composed.
 * The listeners are released when it leaves the composition or the context changes. Previews
 * report standard contrast, because their renderer doesn't provide these system services.
 */
@Composable
internal fun rememberLumenIncreasedContrast(): Boolean {
    if (LocalInspectionMode.current) return false
    val context = LocalContext.current
    val state = remember(context) { mutableStateOf(lumenReadIncreasedContrast(context)) }
    DisposableEffect(context) {
        val update = { state.value = lumenReadIncreasedContrast(context) }
        val release = lumenObserveContrastSettings(context, update)
        // Read again once the listeners are in place, so a change made in between isn't lost.
        update()
        onDispose { release() }
    }
    return state.value
}

/** The current answer of [lumenIncreasedContrast] for this device. */
internal fun lumenReadIncreasedContrast(context: Context): Boolean =
    lumenIncreasedContrast(lumenSystemContrastLevel(context), lumenHighContrastText(context))

/** The system contrast level, from -1 to 1. Releases before Android 14 have no such setting. */
private fun lumenSystemContrastLevel(context: Context): Float =
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
        context.getSystemService(UiModeManager::class.java)?.contrast ?: 0f
    } else {
        0f
    }

private fun lumenHighContrastText(context: Context): Boolean =
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.BAKLAVA) {
        context.getSystemService(AccessibilityManager::class.java)?.isHighContrastTextEnabled == true
    } else {
        try {
            Settings.Secure.getInt(context.contentResolver, LumenHighTextContrastSetting, 0) != 0
        } catch (exception: SecurityException) {
            // A release that hides the key keeps the gradient, which already meets text contrast.
            false
        }
    }

/** Calls [notify] on the main thread when either setting changes, until the returned call runs. */
private fun lumenObserveContrastSettings(context: Context, notify: () -> Unit): () -> Unit {
    val releases = buildList<() -> Unit> {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            add(lumenObserveContrastLevel(context, notify))
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.BAKLAVA) {
            add(lumenObserveHighContrastText(context, notify))
        } else {
            add(lumenObserveHighTextContrastSetting(context, notify))
        }
    }
    return { releases.forEach { release -> release() } }
}

@RequiresApi(Build.VERSION_CODES.UPSIDE_DOWN_CAKE)
private fun lumenObserveContrastLevel(context: Context, notify: () -> Unit): () -> Unit {
    val manager = context.getSystemService(UiModeManager::class.java) ?: return {}
    val listener = UiModeManager.ContrastChangeListener { notify() }
    manager.addContrastChangeListener(context.mainExecutor, listener)
    return { manager.removeContrastChangeListener(listener) }
}

@RequiresApi(Build.VERSION_CODES.BAKLAVA)
private fun lumenObserveHighContrastText(context: Context, notify: () -> Unit): () -> Unit {
    val manager = context.getSystemService(AccessibilityManager::class.java) ?: return {}
    val listener = AccessibilityManager.HighContrastTextStateChangeListener { notify() }
    manager.addHighContrastTextStateChangeListener(context.mainExecutor, listener)
    return { manager.removeHighContrastTextStateChangeListener(listener) }
}

private fun lumenObserveHighTextContrastSetting(context: Context, notify: () -> Unit): () -> Unit {
    val resolver = context.contentResolver
    val observer = object : ContentObserver(Handler(Looper.getMainLooper())) {
        override fun onChange(selfChange: Boolean) {
            notify()
        }
    }
    resolver.registerContentObserver(Settings.Secure.getUriFor(LumenHighTextContrastSetting), false, observer)
    return { resolver.unregisterContentObserver(observer) }
}
