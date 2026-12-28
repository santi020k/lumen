import {
  lumenSettingsDigestOptions as digestOptions,
  lumenSettingsLiteral as literal,
  lumenSettingsMessages as messages,
  lumenSettingsPreferenceFixture as preferences,
  lumenSettingsProfileFixture as profile,
  lumenSettingsRules as rules
} from './create-native-settings-shared.js'
import type { LumenRegistryFile } from './registry-types.js'

export interface LumenSettingsComposeTheme {
  /** Theme import lines, one per line. */
  imports: string
  /** The theme call that wraps the app, without its trailing lambda. */
  wrapper: string
}

const packageLine = 'package com.example.lumen.starter'

const profileSource = `${packageLine}

import android.content.Context
import kotlinx.coroutines.delay

/** The profile the settings form edits. The first launch opens the local fixture. */
data class Profile(val displayName: String, val email: String, val bio: String) {
    /** The saved form: surrounding spaces removed. */
    fun trimmed(): Profile = Profile(displayName.trim(), email.trim(), bio.trim())

    companion object {
        val Fixture = Profile(
            displayName = ${literal(profile.displayName)},
            email = ${literal(profile.email)},
            bio = ${literal(profile.bio)}
        )
    }
}

enum class ProfileField { DisplayName, Email, Bio }

object ProfileRules {
    const val DISPLAY_NAME_MIN = ${rules.displayNameMin}
    const val DISPLAY_NAME_MAX = ${rules.displayNameMax}
    const val BIO_MAX = ${rules.bioMax}
}

enum class Digest(val label: String) {
${digestOptions.map(option => `    ${option.value.charAt(0).toUpperCase()}${option.value.slice(1)}(${literal(option.label)})`).join(',\n')}
}

data class Preferences(
    val productUpdates: Boolean = ${preferences.productUpdates},
    val securityAlerts: Boolean = ${preferences.securityAlerts},
    val digest: Digest = Digest.${preferences.digest.charAt(0).toUpperCase()}${preferences.digest.slice(1)},
    val shareUsage: Boolean = ${preferences.shareUsage},
    /** Makes profile saves fail, so you can try the recovery path. */
    val simulateOffline: Boolean = ${preferences.simulateOffline}
)

/** Returns one message for each invalid field. */
fun validateProfile(profile: Profile): Map<ProfileField, String> = buildMap<ProfileField, String> {
    val displayName = profile.displayName.trim()
    val email = profile.email.trim()

    when {
        displayName.isEmpty() -> put(ProfileField.DisplayName, ${literal(messages.displayNameMissing)})
        displayName.length < ProfileRules.DISPLAY_NAME_MIN -> put(ProfileField.DisplayName, ${literal(messages.displayNameShort)})
        displayName.length > ProfileRules.DISPLAY_NAME_MAX -> put(ProfileField.DisplayName, ${literal(messages.displayNameLong)})
    }

    when {
        email.isEmpty() -> put(ProfileField.Email, ${literal(messages.emailMissing)})
        !isEmailAddress(email) -> put(ProfileField.Email, ${literal(messages.emailInvalid)})
    }

    if (profile.bio.length > ProfileRules.BIO_MAX) put(ProfileField.Bio, ${literal(messages.bioLong)})
}

/** A linear check without a regular expression: one "@", no spaces, and a dot inside the domain. */
fun isEmailAddress(value: String): Boolean {
    val at = value.indexOf('@')
    if (at <= 0 || at != value.lastIndexOf('@') || value.contains(' ')) return false
    val domain = value.substring(at + 1)
    val dot = domain.lastIndexOf('.')
    return dot > 0 && dot < domain.length - 1
}

class ProfileSaveException : Exception(${literal(messages.offline)})

/**
 * Saves to SharedPreferences after a short delay, so the pending and failure states are visible.
 * Replace it with your repository; the screens only need these functions.
 */
class SettingsStore(context: Context) {
    private val prefs = context.applicationContext.getSharedPreferences("lumen_settings", Context.MODE_PRIVATE)

    fun loadProfile(): Profile = Profile(
        displayName = prefs.getString("displayName", null) ?: Profile.Fixture.displayName,
        email = prefs.getString("email", null) ?: Profile.Fixture.email,
        bio = prefs.getString("bio", null) ?: Profile.Fixture.bio
    )

    suspend fun saveProfile(profile: Profile, offline: Boolean): Profile {
        delay(${rules.saveDelayMs})
        if (offline) throw ProfileSaveException()
        val next = profile.trimmed()
        prefs.edit()
            .putString("displayName", next.displayName)
            .putString("email", next.email)
            .putString("bio", next.bio)
            .apply()
        return next
    }

    fun loadPreferences(): Preferences {
        val defaults = Preferences()
        return Preferences(
            productUpdates = prefs.getBoolean("productUpdates", defaults.productUpdates),
            securityAlerts = prefs.getBoolean("securityAlerts", defaults.securityAlerts),
            digest = Digest.entries.firstOrNull { it.name == prefs.getString("digest", null) } ?: defaults.digest,
            shareUsage = prefs.getBoolean("shareUsage", defaults.shareUsage),
            simulateOffline = prefs.getBoolean("simulateOffline", defaults.simulateOffline)
        )
    }

    fun savePreferences(preferences: Preferences) {
        prefs.edit()
            .putBoolean("productUpdates", preferences.productUpdates)
            .putBoolean("securityAlerts", preferences.securityAlerts)
            .putString("digest", preferences.digest.name)
            .putBoolean("shareUsage", preferences.shareUsage)
            .putBoolean("simulateOffline", preferences.simulateOffline)
            .apply()
    }
}
`

const profileFormSource = `${packageLine}

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.Saver
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.santi020k.lumen.LumenAlert
import com.santi020k.lumen.LumenAlertVariant
import com.santi020k.lumen.LumenButton
import com.santi020k.lumen.LumenButtonIntent
import com.santi020k.lumen.LumenErrorSummary
import com.santi020k.lumen.LumenFieldError
import com.santi020k.lumen.LumenFormActions
import com.santi020k.lumen.LumenFormSection
import com.santi020k.lumen.LumenScreen
import com.santi020k.lumen.LumenText
import com.santi020k.lumen.LumenTextField
import com.santi020k.lumen.LumenTextTone
import com.santi020k.lumen.LumenTextVariant
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.launch

sealed interface SaveState {
    data object Idle : SaveState
    data object Saving : SaveState
    data object Saved : SaveState
    data class Failed(val message: String) : SaveState
}

/**
 * The form's draft and save state. Create it with [rememberProfileFormState] in a composable that
 * stays on screen, such as the app shell, so unsaved edits and a pending save survive section changes.
 */
@Stable
class ProfileFormState(private val store: SettingsStore, private val scope: CoroutineScope) {
    var saved by mutableStateOf(store.loadProfile())
        private set
    var draft by mutableStateOf(saved)
        private set
    var errors by mutableStateOf(emptyMap<ProfileField, String>())
        private set
    var state by mutableStateOf<SaveState>(SaveState.Idle)
        private set
    private var submitted by mutableStateOf(false)

    val saving: Boolean get() = state == SaveState.Saving
    val failed: Boolean get() = state is SaveState.Failed
    val dirty: Boolean get() = draft != saved

    fun update(next: Profile) {
        draft = next
        // After the first submit, errors follow each edit so a fixed field clears at once.
        if (submitted) errors = validateProfile(next)
        if (state == SaveState.Saved) state = SaveState.Idle
    }

    fun submit(offline: Boolean) {
        if (saving) return
        submitted = true
        errors = validateProfile(draft)
        if (errors.isNotEmpty()) return
        state = SaveState.Saving
        val pending = draft
        scope.launch {
            state = try {
                val next = store.saveProfile(pending, offline)
                saved = next
                if (draft == pending) {
                    draft = next
                    SaveState.Saved
                } else {
                    // An edit arrived during the save: it stays as the dirty draft for the next save.
                    SaveState.Idle
                }
            } catch (error: CancellationException) {
                throw error
            } catch (error: Exception) {
                // The draft stays as typed, so trying again sends the same edits.
                SaveState.Failed(error.message ?: ${literal(messages.offline)})
            }
        }
    }

    fun discard() {
        draft = saved
        errors = emptyMap()
        submitted = false
        state = SaveState.Idle
    }

    /** Only unsaved edits, and the profile they started from, go into saved instance state. */
    private fun savedDraft(): ArrayList<Any>? {
        if (!dirty) return null
        val fields = listOf(saved.displayName, saved.email, saved.bio, draft.displayName, draft.email, draft.bio)
        if (fields.sumOf { it.length } > MAX_SAVED_DRAFT_CHARS) return null
        return ArrayList<Any>(fields).apply { add(submitted) }
    }

    private fun restoreDraft(value: Any) {
        val items = value as? List<*> ?: return
        if (items.size != 7) return
        val text = items.take(6).map { it as? String ?: return }
        val wasSubmitted = items[6] as? Boolean ?: return
        // A save that finished before the activity returned wins over the older draft.
        if (Profile(text[0], text[1], text[2]) != saved) return
        submitted = wasSubmitted
        update(Profile(text[3], text[4], text[5]))
    }

    companion object {
        /** Saved instance state shares a small Binder buffer, so larger drafts are dropped. */
        private const val MAX_SAVED_DRAFT_CHARS = 4_000

        /**
         * Restore edits without writing them to SharedPreferences. After activity recreation
         * the form is idle, so an interrupted request waits for an explicit save.
         */
        fun saver(store: SettingsStore, scope: CoroutineScope): Saver<ProfileFormState, Any> = Saver(
            save = { form -> form.savedDraft() },
            restore = { value -> ProfileFormState(store, scope).apply { restoreDraft(value) } }
        )
    }
}

/**
 * Keeps the form state, and the scope that runs its saves, for as long as the caller stays composed.
 * Unsaved edits also survive activity recreation through saved instance state.
 */
@Composable
fun rememberProfileFormState(store: SettingsStore): ProfileFormState {
    val scope = rememberCoroutineScope()
    return rememberSaveable(store, scope, saver = ProfileFormState.saver(store, scope)) {
        ProfileFormState(store, scope)
    }
}

@Composable
fun ProfileForm(form: ProfileFormState, offline: Boolean, modifier: Modifier = Modifier) {
    val focus = remember { ProfileField.entries.associateWith { FocusRequester() } }
    val draft = form.draft
    val errors = form.errors
    val state = form.state
    val saving = form.saving
    val failed = form.failed
    val dirty = form.dirty

    // Read the latest draft so autofill can update several fields in one frame.
    fun edit(change: Profile.() -> Profile) = form.update(form.draft.change())

    val status = when {
        saving -> ${literal(messages.saving)}
        state == SaveState.Saved -> ${literal(messages.saved)}
        dirty -> ${literal(messages.unsaved)}
        else -> null
    }

    LumenScreen(modifier) {
        LumenErrorSummary(
            errors = ProfileField.entries.mapNotNull { field ->
                errors[field]?.let { LumenFieldError(field.name, it) }
            },
            onSelectError = { error ->
                ProfileField.entries.firstOrNull { it.name == error.name }?.let { focus.getValue(it).requestFocus() }
            }
        )

        (state as? SaveState.Failed)?.let { failure ->
            LumenAlert(variant = LumenAlertVariant.Destructive) {
                Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    LumenText(${literal(messages.saveFailedTitle)}, variant = LumenTextVariant.Label)
                    LumenText(failure.message, tone = LumenTextTone.Soft)
                }
            }
        }

        Column {
            LumenFormSection("Public profile", description = "People you work with see these details.") {
                LumenTextField(
                    value = draft.displayName,
                    onValueChange = { value -> edit { copy(displayName = value) } },
                    label = "Display name",
                    modifier = Modifier.focusRequester(focus.getValue(ProfileField.DisplayName)),
                    error = errors.containsKey(ProfileField.DisplayName),
                    errorMessage = errors[ProfileField.DisplayName],
                    enabled = !saving,
                    keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Words, imeAction = ImeAction.Next),
                    keyboardActions = KeyboardActions(onNext = { focus.getValue(ProfileField.Email).requestFocus() })
                )
                LumenTextField(
                    value = draft.email,
                    onValueChange = { value -> edit { copy(email = value) } },
                    label = "Email",
                    modifier = Modifier.focusRequester(focus.getValue(ProfileField.Email)),
                    error = errors.containsKey(ProfileField.Email),
                    errorMessage = errors[ProfileField.Email],
                    enabled = !saving,
                    keyboardOptions = KeyboardOptions(
                        keyboardType = KeyboardType.Email,
                        autoCorrectEnabled = false,
                        imeAction = ImeAction.Next
                    ),
                    keyboardActions = KeyboardActions(onNext = { focus.getValue(ProfileField.Bio).requestFocus() })
                )
            }
            LumenFormSection("About you", showDivider = false) {
                LumenTextField(
                    value = draft.bio,
                    onValueChange = { value -> edit { copy(bio = value) } },
                    label = "Bio",
                    modifier = Modifier.focusRequester(focus.getValue(ProfileField.Bio)),
                    error = errors.containsKey(ProfileField.Bio),
                    errorMessage = errors[ProfileField.Bio],
                    description = "\${draft.bio.length} of \${ProfileRules.BIO_MAX} characters",
                    enabled = !saving
                )
            }
        }

        LumenFormActions(status = status) {
            LumenButton(
                onClick = form::discard,
                intent = LumenButtonIntent.Secondary,
                enabled = dirty && !saving
            ) { LumenText("Discard") }
            LumenButton(onClick = { form.submit(offline) }, loading = saving, enabled = dirty || failed) {
                LumenText(if (failed) "Try again" else "Save profile")
            }
        }
    }
}
`

const settingsScreensSource = `${packageLine}

import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import com.santi020k.lumen.LumenScreen
import com.santi020k.lumen.LumenSegmentedControl
import com.santi020k.lumen.LumenSelectionOption
import com.santi020k.lumen.LumenSettingsRow
import com.santi020k.lumen.LumenSettingsSection
import com.santi020k.lumen.LumenToggle

/** The row title is the visible label; the switch keeps it as its accessible name. */
@Composable
private fun ToggleRow(title: String, description: String, checked: Boolean, onCheckedChange: (Boolean) -> Unit) {
    LumenSettingsRow(title, description = description) {
        LumenToggle(label = title, checked = checked, onCheckedChange = onCheckedChange, showLabel = false)
    }
}

@Composable
fun NotificationSettings(preferences: Preferences, onChange: (Preferences) -> Unit, modifier: Modifier = Modifier) {
    LumenScreen(modifier) {
        LumenSettingsSection(
            "Email",
            description = "Choose what reaches your inbox.",
            rows = listOf(
                {
                    ToggleRow("Product updates", "New features and improvements.", preferences.productUpdates) {
                        onChange(preferences.copy(productUpdates = it))
                    }
                },
                {
                    ToggleRow("Security alerts", "Sign-ins from new devices.", preferences.securityAlerts) {
                        onChange(preferences.copy(securityAlerts = it))
                    }
                }
            )
        )
        LumenSegmentedControl(
            label = "Activity digest",
            options = Digest.entries.map { LumenSelectionOption(it.name, it.label) },
            value = preferences.digest.name,
            onValueChange = { value ->
                Digest.entries.firstOrNull { it.name == value }?.let { onChange(preferences.copy(digest = it)) }
            }
        )
    }
}

@Composable
fun PrivacySettings(preferences: Preferences, onChange: (Preferences) -> Unit, modifier: Modifier = Modifier) {
    LumenScreen(modifier) {
        LumenSettingsSection(
            "Data",
            rows = listOf(
                {
                    ToggleRow("Share usage data", "Anonymous usage helps prioritize fixes.", preferences.shareUsage) {
                        onChange(preferences.copy(shareUsage = it))
                    }
                }
            )
        )
        LumenSettingsSection(
            "Testing",
            description = "Try the error and recovery path locally.",
            rows = listOf(
                {
                    ToggleRow(
                        "Simulate offline saves",
                        "Profile saves fail until you turn this off.",
                        preferences.simulateOffline
                    ) { onChange(preferences.copy(simulateOffline = it)) }
                }
            )
        )
    }
}
`

const starterSource = (theme: LumenSettingsComposeTheme): string => `${packageLine}

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.platform.LocalContext
import com.santi020k.lumen.LumenAdaptiveNavigationScaffold
import com.santi020k.lumen.LumenIcons
import com.santi020k.lumen.lumenNavigationItem
${theme.imports}

enum class SettingsSection { Profile, Notifications, Privacy }

/**
 * The settings app entry. Material adaptive navigation shows a bottom bar on phones and a rail on
 * larger windows. State that must outlive a destination, such as the profile draft, lives here.
 */
@Composable
fun LumenStarter() {
    val context = LocalContext.current
    val store = remember(context) { SettingsStore(context) }
    var section by rememberSaveable { mutableStateOf(SettingsSection.Profile) }
    var preferences by remember { mutableStateOf(store.loadPreferences()) }
    // The shell owns the profile form, so unsaved edits and a pending save survive section changes.
    val profileForm = rememberProfileFormState(store)
    val changePreferences: (Preferences) -> Unit = { next ->
        preferences = next
        store.savePreferences(next)
    }

    ${theme.wrapper} {
        LumenAdaptiveNavigationScaffold(
            items = listOf(
                lumenNavigationItem(SettingsSection.Profile, "Profile", LumenIcons.User),
                lumenNavigationItem(SettingsSection.Notifications, "Notifications", LumenIcons.Bell),
                lumenNavigationItem(SettingsSection.Privacy, "Privacy", LumenIcons.Shield)
            ),
            selectedValue = section,
            onValueChange = { section = it }
        ) {
            when (section) {
                SettingsSection.Profile -> ProfileForm(profileForm, offline = preferences.simulateOffline)
                SettingsSection.Notifications -> NotificationSettings(preferences, changePreferences)
                SettingsSection.Privacy -> PrivacySettings(preferences, changePreferences)
            }
        }
    }
}
`

const dependencySource = (
  composeVersion: string
): string => `// Add these dependencies to the existing Compose application's dependencies block.
dependencies {
    implementation("com.santi020k:lumen-compose:${composeVersion}")
    // The settings navigation draws catalog icons.
    implementation("com.santi020k:lumen-compose-icons:${composeVersion}")
}
// Keep mavenCentral() in the application's dependencyResolutionManagement repositories.
`

/** The Compose settings app sources and the dependency snippet it needs. */
export const createSettingsComposeFiles = (
  theme: LumenSettingsComposeTheme,
  composeVersion: string
): LumenRegistryFile[] => [
  { path: 'LumenStarter.kt', source: starterSource(theme) },
  { path: 'ProfileForm.kt', source: profileFormSource },
  { path: 'SettingsScreens.kt', source: settingsScreensSource },
  { path: 'SettingsModel.kt', source: profileSource },
  { path: 'lumen-dependency.gradle.kts', source: dependencySource(composeVersion) }
]
