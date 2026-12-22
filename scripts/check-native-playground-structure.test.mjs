import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

import { checkNativePlaygroundStructure } from './check-native-playground-structure.mjs'

const joined = values => values.join('\n')

const canvasResource = hex => `<resources>\n    <color name="lumen_canvas">${hex}</color>\n</resources>`

const validSources = {
  androidWindowDark: canvasResource('#101014'),
  androidWindowLight: canvasResource('#f9f9fb'),
  composeTokens: joined([
    'val Light = LumenColorPalette(',
    '    canvas = Color(0xFFF9F9FB),',
    'val Dark = LumenColorPalette(',
    '    canvas = Color(0xFF101014),'
  ]),
  android: joined([
    'Home',
    'Examples',
    'Components',
    'Settings',
    'Release',
    'Health',
    'Profile',
    'Appearance',
    'Accessibility',
    'Runtime localization',
    'App and platform',
    'Privacy and resources'
  ]),
  appleExamples: joined(['release', 'health', 'profile']),
  appleSettings: joined([
    'appearanceSection',
    'accessibilitySection',
    'localizationSection',
    'appSection',
    'resourcesSection',
    'Appearance',
    'Accessibility',
    'Runtime localization',
    'App and platform',
    'Privacy and resources'
  ]),
  appleShell: joined(['home', 'examples', 'components', 'settings']),
  reactNative: joined([
    'Home',
    'Examples',
    'Components',
    'Settings',
    'Release',
    'Health',
    'Profile',
    'Appearance',
    'Accessibility',
    'Runtime localization',
    'App and platform',
    'Privacy and resources'
  ]),
  reactNativeModel: './playground-catalog.generated'
}

test('accepts the shared native playground structure', () => {
  assert.deepEqual(checkNativePlaygroundStructure(validSources), {
    destinations: 4,
    examplePatterns: 3,
    settingsSections: 5
  })
})

test('rejects an Android launch window that drifts from the Lumen canvas', () => {
  assert.throws(
    () => checkNativePlaygroundStructure({ ...validSources, androidWindowDark: canvasResource('#0F172A') }),
    /Android playground dark window canvas is #0F172A; expected #101014\./u
  )

  assert.throws(
    () => checkNativePlaygroundStructure({ ...validSources, androidWindowLight: '<resources />' }),
    /Android playground light window canvas is missing; expected #F9F9FB\./u
  )
})

test('rejects a missing platform example pattern', () => {
  assert.throws(
    () =>
      checkNativePlaygroundStructure({
        ...validSources,
        reactNative: validSources.reactNative.replace('Profile', '')
      }),
    /React Native playground is missing example pattern value "Profile"/u
  )
})

test('rejects a missing settings section', () => {
  assert.throws(
    () =>
      checkNativePlaygroundStructure({
        ...validSources,
        android: validSources.android.replace('Runtime localization', '')
      }),
    /Android playground is missing settings section value "Runtime localization"/u
  )
})

test('rejects settings sections in a different order', () => {
  assert.throws(
    () =>
      checkNativePlaygroundStructure({
        ...validSources,
        android: validSources.android
          .replace('Runtime localization', 'Temporary section')
          .replace('App and platform', 'Runtime localization')
          .replace('Temporary section', 'App and platform')
      }),
    /Android playground is missing settings section value "App and platform"/u
  )
})

test('native playground headers display their adapter release coordinates', async () => {
  const { release } = JSON.parse(await readFile(new URL('../registry/release-manifest.json', import.meta.url), 'utf8'))

  const sources = [
    [
      '../apps/playground-apple/Sources/LumenApplePlayground/PlaygroundCatalog.generated.swift',
      release.swift.tag.slice(1)
    ],
    [
      '../apps/playground-react-native/src/playground-catalog.generated.ts',
      release.npm.packages['@santi020k/lumen-react-native'].version
    ],
    [
      '../apps/playground-android/app/src/main/kotlin/com/santi020k/lumen/playground/compose/PlaygroundCatalog.generated.kt',
      release.compose.version
    ]
  ]

  for (const [path, version] of sources) {
    const source = await readFile(new URL(path, import.meta.url), 'utf8')

    assert.match(
      source,
      new RegExp(`(?:lumenVersion|playgroundLumenVersion) = "${version.replaceAll('.', '\\.')}"`, 'u'),
      path
    )
  }
})

test('playground distribution manifests follow the current Lumen major', async () => {
  const readSource = path => readFile(new URL(path, import.meta.url), 'utf8')
  const { version } = JSON.parse(await readSource('../packages/lumen/package.json'))
  const major = version.split('.')[0]

  for (const platform of ['apple', 'android']) {
    const release = JSON.parse(await readSource(`../apps/playground-${platform}/release.json`))

    assert.equal(release.version.split('.')[0], major, platform)
  }

  const { expo } = JSON.parse(await readSource('../apps/playground-react-native/app.json'))

  assert.equal(expo.version.split('.')[0], major, 'Expo Go')

  for (const platform of ['arkui', 'harmony']) {
    const manifest = await readSource(`../apps/playground-${platform}/harmony/AppScope/app.json5`)
    const versionName = /"versionName"\s*:\s*"(\d+)\.\d+\.\d+"/u.exec(manifest)

    assert.equal(versionName?.[1], major, platform)
  }
})
