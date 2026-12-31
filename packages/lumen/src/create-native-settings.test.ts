import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, test as it } from 'vitest'

import type { LumenCreateConfig, LumenCreateTheme } from './create.js'
import { createNativeStarterFiles, type LumenStarterRelease } from './create-native.js'
import {
  lumenSettingsLiteral,
  lumenSettingsMessages,
  lumenSettingsProfileFixture,
  lumenSettingsRules
} from './create-native-settings-shared.js'
import type { LumenRegistryFile } from './registry-types.js'

const packagesRoot = fileURLToPath(new URL('../../', import.meta.url))

const release: LumenStarterRelease = {
  npm: { '@santi020k/lumen-react-native': '7.2.0' },
  swiftVersion: '7.2.0',
  composeVersion: '7.2.0'
}

const nativeFrameworks = ['react-native', 'swiftui', 'compose'] as const

type NativeFramework = (typeof nativeFrameworks)[number]

const configFor = (
  framework: NativeFramework,
  template: LumenCreateConfig['template'],
  theme: LumenCreateTheme = 'default'
): LumenCreateConfig => ({ framework, theme, template, scheme: 'light', hue: 264, accentHue: 54 })

const settingsFiles = (framework: NativeFramework, theme: LumenCreateTheme = 'default'): LumenRegistryFile[] =>
  createNativeStarterFiles(configFor(framework, 'settings', theme), release)

const source = (files: readonly LumenRegistryFile[], path: string): string => {
  const file = files.find(item => item.path === path)

  if (!file) throw new Error(`Missing ${path}`)

  return file.source
}

const allSource = (files: readonly LumenRegistryFile[]): string => files.map(file => file.source).join('\n')

const unique = (values: Iterable<string>): string[] => [...new Set(values)].sort()

const readTree = async (directory: string, extension: string): Promise<string> => {
  const entries = await readdir(directory, { recursive: true })
  const files = entries.filter(entry => entry.endsWith(extension))
  const sources = await Promise.all(files.map(file => readFile(join(directory, file), 'utf8')))

  return sources.join('\n')
}

describe('native settings starter', () => {
  it('keeps the blank native starters unchanged', () => {
    const expo = createNativeStarterFiles(configFor('react-native', 'blank'), release)
    const swift = createNativeStarterFiles(configFor('swiftui', 'blank'), release)
    const compose = createNativeStarterFiles(configFor('compose', 'blank'), release)

    expect(expo.map(file => file.path)).toEqual(['package.json', 'app.json', 'tsconfig.json', 'index.ts', 'App.tsx'])

    expect(source(expo, 'App.tsx')).toContain('<LumenButton onPress={() => setCount(value => value + 1)}>Take a step')

    expect(swift.map(file => file.path)).toEqual(['Package.swift', 'Sources/LumenStarter/StarterView.swift'])

    expect(source(swift, 'Sources/LumenStarter/StarterView.swift')).toContain('LumenButton("Take a step"')

    expect(compose.map(file => file.path)).toEqual(['LumenStarter.kt', 'lumen-dependency.gradle.kts'])

    expect(source(compose, 'lumen-dependency.gradle.kts')).not.toContain('lumen-compose-icons')

    expect(allSource([...expo, ...swift, ...compose])).not.toContain('Profile')
  })

  it.each([
    {
      framework: 'react-native',
      paths: [
        'package.json',
        'app.json',
        'tsconfig.json',
        'index.ts',
        'App.tsx',
        'src/settings/profile.ts',
        'src/settings/ProfileForm.tsx',
        'src/settings/SettingsScreens.tsx'
      ]
    },
    {
      framework: 'swiftui',
      paths: [
        'Package.swift',
        'Sources/LumenStarter/StarterView.swift',
        'Sources/LumenStarter/SettingsRootView.swift',
        'Sources/LumenStarter/ProfileFormView.swift',
        'Sources/LumenStarter/SettingsScreens.swift',
        'Sources/LumenStarter/Profile.swift'
      ]
    },
    {
      framework: 'compose',
      paths: [
        'LumenStarter.kt',
        'ProfileForm.kt',
        'SettingsScreens.kt',
        'SettingsModel.kt',
        'lumen-dependency.gradle.kts'
      ]
    }
  ] as const)('plans the $framework settings app with the blank entry point', ({ framework, paths }) => {
    const files = settingsFiles(framework)

    expect(files.map(file => file.path)).toEqual(paths)

    expect(new Set(files.map(file => file.path)).size).toBe(files.length)

    for (const file of files) expect(file.source.endsWith('\n')).toBe(true)
  })

  it('installs the Expo settings app with the blank manifests and no extra dependencies', () => {
    const blank = createNativeStarterFiles(configFor('react-native', 'blank'), release)
    const settings = settingsFiles('react-native')

    for (const path of ['package.json', 'app.json', 'tsconfig.json', 'index.ts']) {
      expect(source(settings, path)).toBe(source(blank, path))
    }
  })

  it('keeps the SwiftUI package manifest and the public StarterView entry', () => {
    const blank = createNativeStarterFiles(configFor('swiftui', 'blank'), release)
    const settings = settingsFiles('swiftui')

    expect(source(settings, 'Package.swift')).toBe(source(blank, 'Package.swift'))

    expect(source(settings, 'Sources/LumenStarter/StarterView.swift')).toContain('public struct StarterView: View')
  })

  it('adds the Compose icon artifact at the release version for navigation icons', () => {
    const gradle = source(settingsFiles('compose'), 'lumen-dependency.gradle.kts')

    expect(gradle).toContain('implementation("com.santi020k:lumen-compose:7.2.0")')

    expect(gradle).toContain('implementation("com.santi020k:lumen-compose-icons:7.2.0")')
  })

  it.each(nativeFrameworks)('opens %s with the shared local fixture, rules and messages', framework => {
    const code = allSource(settingsFiles(framework))

    for (const value of Object.values(lumenSettingsProfileFixture)) expect(code).toContain(lumenSettingsLiteral(value))

    for (const message of Object.values(lumenSettingsMessages)) expect(code).toContain(message)

    expect(code).toContain(String(lumenSettingsRules.bioMax))

    expect(code).toContain(String(lumenSettingsRules.saveDelayMs))
  })

  it.each(nativeFrameworks)('%s validates email with a linear scan instead of a regular expression', framework => {
    const code = allSource(settingsFiles(framework))

    expect(code).toMatch(/isEmailAddress/u)

    expect(code).not.toMatch(/RegExp|Regex|NSRegularExpression|\.toRegex|\.match\(/u)
  })

  it.each(nativeFrameworks)('%s keeps the draft on failure and offers a retry', framework => {
    const code = allSource(settingsFiles(framework))

    expect(code).toContain('Try again')

    expect(code).toContain('Discard')

    expect(code).toContain('The draft stays as typed, so trying again sends the same edits.')

    expect(code).toContain('Simulate offline saves')
  })

  it.each([
    { framework: 'react-native', navigation: 'LumenNavigationBar', compact: "'bar'", wide: "'rail'" },
    { framework: 'swiftui', navigation: 'NavigationSplitView', compact: 'List(', wide: 'detail:' },
    {
      framework: 'compose',
      navigation: 'LumenAdaptiveNavigationScaffold',
      compact: 'lumenNavigationItem',
      wide: 'when (section)'
    }
  ] as const)('uses adaptive navigation on $framework', ({ framework, navigation, compact, wide }) => {
    const code = allSource(settingsFiles(framework))

    for (const marker of [navigation, compact, wide]) expect(code).toContain(marker)
  })

  it('keeps the Expo profile draft and pending save in the app shell across section changes', () => {
    const files = settingsFiles('react-native')
    const app = source(files, 'App.tsx')
    const form = source(files, 'src/settings/ProfileForm.tsx')
    const view = form.slice(form.indexOf('export function ProfileForm('))

    expect(app).toContain("import { ProfileForm, useProfileForm } from './src/settings/ProfileForm'")

    expect(app).toContain('const profileForm = useProfileForm(profileStore.load().profile)')

    expect(app.indexOf('useProfileForm(')).toBeLessThan(app.indexOf("section === 'profile'"))

    expect(app).toContain('<ProfileForm form={profileForm} offline={preferences.simulateOffline} />')

    expect(form).toContain('export function useProfileForm(initial: Profile)')

    expect(view.length).toBeGreaterThan(0)

    expect(view).not.toContain('useState')

    expect(view).toContain('onPress={() => void submit(offline)}')
  })

  it('keeps the Compose profile draft and save scope in the starter across section changes', () => {
    const files = settingsFiles('compose')
    const starter = source(files, 'LumenStarter.kt')
    const form = source(files, 'ProfileForm.kt')
    const view = form.slice(form.indexOf('fun ProfileForm('))

    expect(starter).toContain('val profileForm = rememberProfileFormState(store)')

    expect(starter.indexOf('rememberProfileFormState(store)')).toBeLessThan(starter.indexOf('when (section)'))

    expect(starter).toContain(
      'SettingsSection.Profile -> ProfileForm(profileForm, offline = preferences.simulateOffline)'
    )

    expect(form).toContain(
      'class ProfileFormState(private val store: SettingsStore, private val scope: CoroutineScope)'
    )

    expect(form).toContain('return rememberSaveable(store, scope, saver = ProfileFormState.saver(store, scope)) {')

    expect(form).toContain('fun ProfileForm(form: ProfileFormState, offline: Boolean, modifier: Modifier = Modifier)')

    expect(view).not.toMatch(/mutableStateOf|rememberCoroutineScope|scope\.launch/u)

    expect(view).toContain('onClick = { form.submit(offline) }')
  })

  it('restores only a bounded dirty Compose draft after activity recreation', () => {
    const form = source(settingsFiles('compose'), 'ProfileForm.kt')
    const savedDraft = form.slice(form.indexOf('private fun savedDraft()'), form.indexOf('private fun restoreDraft('))
    const restoreDraft = form.slice(form.indexOf('private fun restoreDraft('), form.indexOf('companion object'))

    expect(form).toContain('import androidx.compose.runtime.saveable.rememberSaveable')

    expect(form).toContain('const val MAX_SAVED_DRAFT_CHARS = 4_000')

    // Clean forms and oversized drafts save nothing; only strings and the submitted flag are kept.
    expect(savedDraft).toContain('if (!dirty) return null')

    expect(savedDraft).toContain('if (fields.sumOf { it.length } > MAX_SAVED_DRAFT_CHARS) return null')

    expect(savedDraft).toContain('return ArrayList<Any>(fields).apply { add(submitted) }')

    // A newer committed profile wins, validation is reapplied, and no save is started or replayed.
    expect(restoreDraft).toContain('if (Profile(text[0], text[1], text[2]) != saved) return')

    expect(restoreDraft).toContain('submitted = wasSubmitted')
    expect(restoreDraft).toContain('update(Profile(text[3], text[4], text[5]))')
    expect(restoreDraft.indexOf('submitted = wasSubmitted')).toBeLessThan(restoreDraft.indexOf('update('))

    expect(restoreDraft).not.toMatch(/submit\(|saveProfile|state =/u)

    expect(form).toContain('restore = { value -> ProfileFormState(store, scope).apply { restoreDraft(value) } }')

    // The draft lives only in saved instance state, never in SharedPreferences.
    expect(source(settingsFiles('compose'), 'SettingsModel.kt')).not.toMatch(/draft/iu)
  })

  it('keeps Expo edits to two fields made before one render', () => {
    const form = source(settingsFiles('react-native'), 'src/settings/ProfileForm.tsx')
    const update = form.slice(form.indexOf('const update = '), form.indexOf('const submit = '))

    // The ref holds the latest draft instead of the render's copy.
    expect(update).toContain('latestDraft.current = { ...latestDraft.current, [field]: value }')

    expect(update).toContain('setDraft(latestDraft.current)')

    expect(update).toContain("setSave(current => (current.status === 'saved' ? { status: 'idle' } : current))")

    expect(update).not.toMatch(/\.\.\.draft|save\.status|submitted/u)

    // Errors derive from the latest draft, so they can't drift from it.
    expect(form).toContain('const errors: ProfileErrors = submitted ? validateProfile(draft) : {}')

    expect(form).not.toContain('setErrors')
  })

  it('guards pending Expo saves and keeps edits that arrive during one', () => {
    const form = source(settingsFiles('react-native'), 'src/settings/ProfileForm.tsx')
    const submit = form.slice(form.indexOf('const submit = '), form.indexOf('const discard = '))
    const discard = form.slice(form.indexOf('const discard = '), form.indexOf('return { dirty'))

    // A ref guards the request, so two presses before a render start one save.
    expect(submit).toContain('if (pending.current) return')
    expect(submit.indexOf('if (pending.current) return')).toBeLessThan(submit.indexOf('pending.current = true'))

    expect(submit.indexOf('pending.current = true')).toBeLessThan(submit.indexOf('saveProfile('))

    expect(submit).toMatch(/finally \{\s+pending\.current = false/u)

    // The latest draft is sent, even when the press comes in the same tick as an edit.
    expect(submit).toContain('const sent = latestDraft.current')

    expect(submit).toContain('profileStore.saveProfile(sent, { offline })')

    expect(submit).not.toMatch(/validateProfile\(draft\)|saveProfile\(draft/u)

    // The saved baseline moves, but a newer draft stays dirty and the form doesn't report saved.
    expect(submit).toContain('setSaved(next)')

    expect(submit).toContain('if (sameProfile(latestDraft.current, sent)) {')

    expect(submit).toContain("setSave({ status: 'saved' })")
    expect(submit.indexOf("setSave({ status: 'saved' })")).toBeLessThan(submit.indexOf('} else {'))

    expect(submit.slice(submit.indexOf('} else {'))).toContain("setSave({ status: 'idle' })")

    expect(discard).toContain('latestDraft.current = saved')
  })

  it.each([
    {
      framework: 'compose',
      file: 'ProfileForm.kt',
      start: 'fun submit(',
      end: 'fun discard(',
      markers: ['if (saving) return', 'store.saveProfile(pending, offline)', 'saved = next', 'if (draft == pending) {'],
      saved: 'SaveState.Saved',
      idle: 'SaveState.Idle'
    },
    {
      framework: 'swiftui',
      file: 'Sources/LumenStarter/ProfileFormView.swift',
      start: 'func submit(',
      end: 'func discard(',
      markers: [
        'guard !isSaving else { return }',
        'store.save(pending, offline: offline)',
        'saved = next',
        'if draft == pending {'
      ],
      saved: 'state = .saved',
      idle: 'state = .idle'
    }
  ] as const)(
    'keeps $framework edits that arrive during a save',
    ({ framework, file, start, end, markers, saved, idle }) => {
      const form = source(settingsFiles(framework), file)
      const submit = form.slice(form.indexOf(start), form.indexOf(end))
      const newer = submit.slice(submit.indexOf('} else {'))

      for (const marker of markers) expect(submit).toContain(marker)

      // Only the draft that was sent is replaced; a newer one stays dirty and isn't reported saved.
      expect(submit).toContain(saved)
      expect(submit.indexOf(saved)).toBeLessThan(submit.indexOf('} else {'))

      expect(newer).toContain(idle)

      expect(newer).not.toContain('draft = next')
    }
  )

  it('keeps Compose edits to two fields made in one frame', () => {
    const form = source(settingsFiles('compose'), 'ProfileForm.kt')
    const view = form.slice(form.indexOf('fun ProfileForm('))

    expect(view).toContain('fun edit(change: Profile.() -> Profile) = form.update(form.draft.change())')

    for (const field of ['displayName', 'email', 'bio']) {
      expect(view).toContain(`onValueChange = { value -> edit { copy(${field} = value) } },`)
    }

    expect(view).not.toContain('draft.copy(')
  })

  it('restores only a dirty SwiftUI draft after the system ends the scene', () => {
    const files = settingsFiles('swiftui')
    const root = source(files, 'Sources/LumenStarter/SettingsRootView.swift')
    const form = source(files, 'Sources/LumenStarter/ProfileFormView.swift')
    const restoration = form.slice(form.indexOf('var restoration: DraftRestoration?'), form.indexOf('func restore('))
    const restore = form.slice(form.indexOf('func restore('), form.indexOf('struct ProfileFormView'))

    expect(root).toContain('@SceneStorage("lumen.settings.profileDraft") private var profileDraft: Data?')

    expect(root).toContain('profile.restore(from: profileDraft)')

    expect(root).toContain('.onChange(of: profile.restoration)')
    expect(root).toContain('profileDraft = snapshot.flatMap { try? JSONEncoder().encode($0) }')
    expect(restoration).toContain('$1.utf16.count }) <= 4_000 else { return nil }')

    // Clean forms store nothing, which also clears the scene's copy after a save or discard.
    expect(restoration).toContain('guard isDirty else { return nil }')

    // A newer saved profile wins, validation is reapplied, and no save is started or replayed.
    expect(restore).toContain('value.saved == saved else { return }')

    expect(restore).toContain('if submitted { errors = validateProfile(draft) }')

    expect(restore).not.toMatch(/submit\(|store\.save|state =/u)

    // The draft lives only in scene storage, never in UserDefaults.
    expect(source(files, 'Sources/LumenStarter/Profile.swift')).not.toMatch(/draft/iu)
  })

  it('keeps the SwiftUI profile model in the root view across section changes', () => {
    const files = settingsFiles('swiftui')
    const root = source(files, 'Sources/LumenStarter/SettingsRootView.swift')
    const form = source(files, 'Sources/LumenStarter/ProfileFormView.swift')

    expect(root).toContain('@StateObject private var profile = ProfileFormModel(store: ProfileStore())')

    expect(root).toContain('case .profile: ProfileFormView(model: profile)')

    expect(form).toContain('@ObservedObject var model: ProfileFormModel')

    expect(form).not.toMatch(/@StateObject|@State\b/u)

    expect(form).toContain('Task { await model.submit(offline: simulateOffline) }')

    expect(form).toContain('.textInputAutocapitalization(.never)')
  })

  it('names every React Native toggle and field for assistive technologies', () => {
    const files = settingsFiles('react-native')
    const screens = source(files, 'src/settings/SettingsScreens.tsx')
    const form = source(files, 'src/settings/ProfileForm.tsx')

    expect(screens).toContain('<LumenToggle label={title}')

    expect(form.match(/<LumenFieldGroup/gu)?.length).toBe(3)

    expect(form).toContain('<LumenErrorSummary')

    expect(form).toContain('refs[error.name].current?.focus()')

    expect(source(files, 'App.tsx')).toContain('accessibilityLabel="Settings sections"')
  })

  it('applies the selected theme to every platform', () => {
    expect(source(settingsFiles('react-native', 'paper'), 'App.tsx')).toContain(
      "import { paperTheme } from '@santi020k/lumen-react-native/themes/paper'"
    )

    expect(source(settingsFiles('react-native', 'glass'), 'App.tsx')).toContain('preset="glass"')

    expect(source(settingsFiles('swiftui', 'santi020k'), 'Sources/LumenStarter/StarterView.swift')).toContain(
      '.lumenThemeScope(.santi020k, scheme: .light)'
    )

    const compose = source(settingsFiles('compose', 'paper'), 'LumenStarter.kt')

    expect(compose).toContain('LumenThemeScope(LumenNamedThemes.Paper, darkTheme = false) {')

    expect(compose).toContain('import com.santi020k.lumen.LumenNamedThemes')
  })

  it('imports only public React Native components and existing icon subpaths', async () => {
    const index = await readFile(join(packagesRoot, 'react-native/src/index.ts'), 'utf8')
    const code = allSource(settingsFiles('react-native'))
    const rootImports = [...code.matchAll(/import \{([^}]*)\} from '@santi020k\/lumen-react-native'/gu)]
      .flatMap(match => (match[1] ?? '').split(','))
      .map(name => name.trim())
      .filter(Boolean)

    const exported = new Set(index.match(/\b\w+\b/gu))

    expect(rootImports.length).toBeGreaterThan(10)

    for (const name of unique(rootImports)) expect(exported).toContain(name)

    const icons = unique(
      [...code.matchAll(/'@santi020k\/lumen-react-native\/icons\/([a-z-]+)'/gu)].map(match => match[1] ?? '')
    )

    expect(icons).toEqual(['bell', 'shield', 'user'])

    await Promise.all(
      icons.map(icon => readFile(join(packagesRoot, `react-native/src/static-icons/${icon}.generated.tsx`), 'utf8'))
    )
  })

  it('types React Native field refs the way LumenTextField accepts them', async () => {
    const refTypes = await readFile(join(packagesRoot, 'react-native/src/native-ref-types.ts'), 'utf8')
    const form = source(settingsFiles('react-native'), 'src/settings/ProfileForm.tsx')

    // React Native exports TextInput as a component value, not a class, so it can't name the instance type.
    expect(refTypes).toContain('LumenTextInputRef = Ref<ComponentRef<typeof TextInput>>')

    expect(form).toContain("import { type ComponentRef, useRef, useState } from 'react'")

    expect(form.match(/useRef<ComponentRef<typeof TextInput>>\(null\)/gu)?.length).toBe(3)

    expect(form).not.toMatch(/useRef<TextInput>/u)
  })

  it('uses only public SwiftUI Lumen types', async () => {
    const library = await readTree(join(packagesRoot, 'swift/Sources/LumenUI'), '.swift')
    const declared = new Set(
      [...library.matchAll(/public (?:struct|enum|final class|class|protocol) (\w+)/gu)].map(match => match[1])
    )
    const names = unique(
      [...allSource(settingsFiles('swiftui')).matchAll(/\bLumen[A-Z][A-Za-z]*/gu)]
        .map(match => match[0])
        .filter(name => name !== 'LumenUI' && name !== 'LumenStarter')
    )

    expect(names).toContain('LumenSettingsSection')

    for (const name of names) expect(declared).toContain(name)
  })

  it('imports only public Compose declarations', async () => {
    const library = [
      await readTree(join(packagesRoot, 'compose/src/main/kotlin'), '.kt'),
      await readTree(join(packagesRoot, 'compose/icons/src/main/kotlin'), '.kt')
    ].join('\n')
    // Top-level declarations start their line; private and internal ones carry a modifier first.
    const declared = new Set(
      [...library.matchAll(/^(?:data |enum |sealed )?(?:fun (?:<[^>\n]+> )?|class |object |interface )(\w+)/gmu)].map(
        match => match[1]
      )
    )
    const names = unique(
      [...allSource(settingsFiles('compose', 'paper')).matchAll(/^import com\.santi020k\.lumen\.(\w+)$/gmu)].map(
        match => match[1] ?? ''
      )
    )

    expect(names).toContain('LumenAdaptiveNavigationScaffold')

    for (const name of names) expect(declared).toContain(name)
  })
})

describe('settings literal', () => {
  it('escapes quotes and backslashes for TypeScript, Swift and Kotlin', () => {
    expect(lumenSettingsLiteral('Say "hi" \\ bye')).toBe('"Say \\"hi\\" \\\\ bye"')
  })

  it.each(['Costs $5', 'line\nbreak', 'tab\tstop', 'bell\u0007', 'delete\u007f'])(
    'rejects %j instead of guessing an escape',
    value => {
      expect(() => lumenSettingsLiteral(value)).toThrow('cannot contain')
    }
  )

  it('handles adversarial-length text in one pass', () => {
    const value = 'a"'.repeat(50_000)

    expect(lumenSettingsLiteral(value)).toHaveLength(value.length + 50_000 + 2)
  })
})
