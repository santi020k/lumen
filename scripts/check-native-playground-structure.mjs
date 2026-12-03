import { readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const repositoryRoot = resolve(import.meta.dirname, '..')

const sourcePaths = {
  android: join(
    repositoryRoot,
    'apps/playground-android/app/src/main/kotlin/com/santi020k/lumen/playground/compose/ReferenceApplication.kt'
  ),
  appleExamples: join(
    repositoryRoot,
    'apps/playground-apple/Sources/LumenApplePlayground/PlaygroundExamplesView.swift'
  ),
  appleSettings: join(
    repositoryRoot,
    'apps/playground-apple/Sources/LumenApplePlayground/PlaygroundSettingsView.swift'
  ),
  androidWindowDark: join(repositoryRoot, 'apps/playground-android/app/src/main/res/values-night/colors.xml'),
  androidWindowLight: join(repositoryRoot, 'apps/playground-android/app/src/main/res/values/colors.xml'),
  appleShell: join(repositoryRoot, 'apps/playground-apple/Sources/LumenApplePlayground/PlaygroundShell.swift'),
  composeTokens: join(repositoryRoot, 'packages/compose/src/main/kotlin/com/santi020k/lumen/Tokens.generated.kt'),
  reactNative: join(repositoryRoot, 'apps/playground-react-native/src/App.tsx'),
  reactNativeModel: join(repositoryRoot, 'apps/playground-react-native/src/playground-model.ts')
}

const destinationLabels = ['Home', 'Examples', 'Components', 'Settings']
const examplePatternLabels = ['Release', 'Health', 'Profile']

const settingsSectionLabels = [
  'Appearance',
  'Accessibility',
  'Runtime localization',
  'App and platform',
  'Privacy and resources'
]

const assertIncludes = (source, value, platform, contract) => {
  if (!source.includes(value)) {
    throw new Error(`${platform} playground is missing ${contract} value ${JSON.stringify(value)}.`)
  }
}

const assertOrdered = (source, values, platform, contract) => {
  let previousIndex = -1

  for (const value of values) {
    const index = source.indexOf(value, previousIndex + 1)

    if (index < 0) {
      throw new Error(`${platform} playground is missing ${contract} value ${JSON.stringify(value)}.`)
    }

    previousIndex = index
  }
}

// The Android window paints before Compose draws, so its launch color must stay on the Lumen canvas.
const assertAndroidWindowCanvas = sources => {
  for (const [scheme, palette, resource] of [
    ['light', 'Light', sources.androidWindowLight],
    ['dark', 'Dark', sources.androidWindowDark]
  ]) {
    const token = new RegExp(
      `val ${palette} = LumenColorPalette\\(\\s*canvas = Color\\(0xFF([0-9A-F]{6})\\)`,
      'u'
    ).exec(sources.composeTokens)?.[1]

    const window = /<color name="lumen_canvas">#([0-9A-Fa-f]{6})<\/color>/u.exec(resource)?.[1]?.toUpperCase()

    if (!token) throw new Error(`Compose tokens are missing the ${scheme} canvas.`)

    if (window !== token) {
      throw new Error(
        `Android playground ${scheme} window canvas is ${window ? `#${window}` : 'missing'}; expected #${token}.`
      )
    }
  }
}

export const checkNativePlaygroundStructure = sources => {
  assertAndroidWindowCanvas(sources)

  assertOrdered(sources.reactNative, destinationLabels, 'React Native', 'destination')

  assertOrdered(
    sources.appleShell,
    destinationLabels.map(label => label.toLowerCase()),
    'Apple',
    'destination'
  )

  assertOrdered(sources.android, destinationLabels, 'Android', 'destination')

  assertOrdered(sources.reactNative, examplePatternLabels, 'React Native', 'example pattern')

  assertOrdered(
    sources.appleExamples,
    examplePatternLabels.map(label => label.toLowerCase()),
    'Apple',
    'example pattern'
  )

  assertOrdered(sources.android, examplePatternLabels, 'Android', 'example pattern')

  assertOrdered(sources.reactNative, settingsSectionLabels, 'React Native', 'settings section')

  assertOrdered(
    sources.appleSettings,
    ['appearanceSection', 'accessibilitySection', 'localizationSection', 'appSection', 'resourcesSection'],
    'Apple',
    'settings section'
  )

  for (const label of settingsSectionLabels) {
    assertIncludes(sources.appleSettings, label, 'Apple', 'settings section')
  }

  assertOrdered(sources.android, settingsSectionLabels, 'Android', 'settings section')

  assertIncludes(sources.reactNativeModel, './playground-catalog.generated', 'React Native', 'generated catalog import')

  return {
    destinations: destinationLabels.length,
    examplePatterns: examplePatternLabels.length,
    settingsSections: settingsSectionLabels.length
  }
}

const isMainModule = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href

if (isMainModule) {
  const sources = Object.fromEntries(
    await Promise.all(Object.entries(sourcePaths).map(async ([name, path]) => [name, await readFile(path, 'utf8')]))
  )

  const result = checkNativePlaygroundStructure(sources)

  process.stdout.write(
    `Native playground structure matches: ${result.destinations} destinations, ` +
      `${result.examplePatterns} example patterns, and ${result.settingsSections} settings sections.\n`
  )
}
