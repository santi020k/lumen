import { readFile, stat } from 'node:fs/promises'

import { valid } from 'semver'

import { createLumenConfig, isApplicationTemplate, isLumenCreateWeb, type LumenCreateConfig } from './create.js'
import { createNativeStarterFiles, type LumenStarterRelease } from './create-native.js'
import { createWebStarterFiles } from './create-web.js'
import { addLumenRegistryItem, getFilesForItem, type LumenAddResult } from './installer.js'
import { getLumenRegistryItem, type LumenRegistryFile } from './registry.js'

export interface LumenCreatePlan {
  config: LumenCreateConfig
  files: readonly LumenRegistryFile[]
  instructions: readonly string[]
  kind: 'application' | 'swift-package' | 'compose-screen'
}

export interface LumenCreateOptions {
  config: LumenCreateConfig
  cwd?: string
  dryRun?: boolean
}

const record = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)

const version = (value: unknown): string => {
  if (typeof value !== 'string' || valid(value) !== value) throw new Error('Invalid starter release version.')

  return value
}

export const readLumenCreateConfig = async (path: string): Promise<LumenCreateConfig> => {
  const info = await stat(path)

  if (!info.isFile() || info.size > 32 * 1024)
    throw new Error('A Create configuration must be a JSON file smaller than 32 KiB.')

  const source: unknown = JSON.parse(await readFile(path, 'utf8'))

  if (!record(source) || source.schemaVersion !== 1)
    throw new Error('Unsupported Create configuration. Expected schemaVersion 1.')

  return createLumenConfig(source)
}

const npmVersions = (source: unknown): Readonly<Record<string, string>> => {
  if (!record(source) || !record(source.packages)) throw new Error('Invalid starter npm manifest.')

  const npm: Record<string, string> = {}

  for (const [name, metadata] of Object.entries(source.packages)) {
    if (!record(metadata)) throw new Error('Invalid starter npm package.')

    npm[name] = version(metadata.version)
  }

  for (const framework of ['astro', 'react', 'elements', 'react-native']) {
    version(npm[`@santi020k/lumen-${framework}`])
  }

  return npm
}

const readStarterRelease = async (): Promise<LumenStarterRelease> => {
  const source: unknown = JSON.parse(await readFile(new URL('../release-manifest.json', import.meta.url), 'utf8'))

  if (!record(source) || !record(source.release)) throw new Error('Invalid starter release manifest.')

  const { release } = source

  if (!record(release.swift) || !record(release.compose)) throw new Error('Incomplete starter release manifest.')

  const tag = release.swift.tag

  if (typeof tag !== 'string' || !tag.startsWith('v')) throw new Error('Invalid starter Swift tag.')

  return {
    npm: npmVersions(release.npm),
    swiftVersion: version(tag.slice(1)),
    composeVersion: version(release.compose.version)
  }
}

const starterInstructions = (config: LumenCreateConfig): string[] => {
  if (config.framework === 'swiftui')
    return [
      'Run swift build to resolve the exact Lumen package and compile StarterView.',
      'Add this local Swift package to an existing Xcode app and render StarterView() in its WindowGroup.',
      'Keep application identifiers, signing, navigation, and persistence in the host app.',
      'Commit Package.resolved after reviewing its exact revision. Run lumen doctor-native in the host app.'
    ]

  if (config.framework === 'compose')
    return [
      'Open an existing Compose application using Android compile SDK 37.1 or newer.',
      config.template === 'settings'
        ? 'Move LumenStarter.kt, ProfileForm.kt, SettingsScreens.kt and SettingsModel.kt into the app source set. Use the same package name in all four files.'
        : 'Move LumenStarter.kt into the app source set and choose the application package name.',
      config.template === 'settings'
        ? 'Add both dependencies from lumen-dependency.gradle.kts, including lumen-compose-icons. Configure Maven Central.'
        : 'Add the dependency from lumen-dependency.gradle.kts and ensure Maven Central is configured.',
      'Render LumenStarter() from the app content. Run lumen doctor-native, then ./gradlew assembleDebug.',
      'The output is an editable screen, not a generated Android application or Gradle wrapper.'
    ]

  if (config.framework === 'react-native')
    return [
      'Run pnpm install, then pnpm exec expo install --check and pnpm run typecheck.',
      'Run pnpm run dev to open the Expo development server.',
      'Run pnpm run ios or pnpm run android for a native development build after installing the platform toolchain.',
      'Choose your own application identifiers before native distribution. Test keyboard, safe areas, and accessibility on target devices.'
    ]

  return [
    'Run pnpm install, then pnpm run dev.',
    'Run pnpm run build before shipping.',
    'Run pnpm dlx @santi020k/lumen doctor --json after integrating your application logic.'
  ]
}

export const planLumenProject = async (input: LumenCreateConfig): Promise<LumenCreatePlan> => {
  const config = createLumenConfig(input)
  const release = await readStarterRelease()
  const recipeFiles: LumenRegistryFile[] = []

  if (isApplicationTemplate(config.template)) {
    const path = `src/lumen/${config.template}.tsx`
    const root = new URL(`../templates/starters/${config.template}/`, import.meta.url)

    recipeFiles.push({ path, source: await readFile(new URL(path, root), 'utf8') })

    recipeFiles.push({
      path: 'src/application.css',
      source: await readFile(new URL('../application.css', root), 'utf8')
    })

    if (config.template === 'desktop') {
      for (const name of ['Cargo.toml', 'build.rs', 'icons.mjs', 'tauri.conf.json', 'src/main.rs']) {
        const desktopPath = `src-tauri/${name}`

        recipeFiles.push({ path: desktopPath, source: await readFile(new URL(desktopPath, root), 'utf8') })
      }
    }
  } else if (isLumenCreateWeb(config.framework) && config.template !== 'blank') {
    const item = getLumenRegistryItem(config.template)

    if (!item) throw new Error('The selected starter recipe is missing from the bundled registry.')

    recipeFiles.push(...(await getFilesForItem(item, config.framework)))
  }

  const templateMarkup =
    config.framework === 'elements'
      ? (recipeFiles.find(file => file.path === `src/lumen/${config.template}.html`)?.source ?? '')
      : ''

  // Bundled recipe scripts must reach Vite's HTML pipeline so initialization runs.
  const markup = templateMarkup.replaceAll('href="./lumen-template.css"', 'href="/src/lumen/lumen-template.css"')

  const files = isLumenCreateWeb(config.framework)
    ? createWebStarterFiles(config, release, markup)
    : createNativeStarterFiles(config, release)

  // Elements HTML becomes the editable Vite entry, not an unused duplicate fragment.
  files.push(
    ...recipeFiles.filter(file => config.framework !== 'elements' || file.path !== `src/lumen/${config.template}.html`)
  )

  const instructions = starterInstructions(config)

  if (config.template === 'desktop') {
    instructions.push(
      'With Tauri 2 prerequisites installed, run cargo run --manifest-path src-tauri/Cargo.toml after pnpm run build. Change the example application identifier before distribution.'
    )
  }

  if (config.template === 'settings') {
    if (config.framework === 'compose')
      instructions.push('Saved profiles and preferences stay on this device in SharedPreferences. Use sample data.')
    if (config.framework === 'swiftui')
      instructions.push(
        'Saved profiles and preferences stay on this device in UserDefaults. SceneStorage may restore small unsaved drafts. Use sample data.'
      )
    if (config.framework === 'react-native')
      instructions.push('Profiles and preferences stay in memory and reset when the app restarts.')
  }

  if (isApplicationTemplate(config.template) || config.template === 'settings') {
    instructions.push(
      'These examples use local sample data. Connect your own services and authorization before collecting personal information or processing payments.'
    )
  }

  let kind: LumenCreatePlan['kind'] = 'application'

  if (config.framework === 'swiftui') kind = 'swift-package'

  if (config.framework === 'compose') kind = 'compose-screen'

  files.push(
    { path: 'lumen-create.json', source: `${JSON.stringify({ schemaVersion: 1, ...config }, null, 2)}\n` },
    {
      path: '.gitignore',
      source: `node_modules/\ndist/\n.astro/\n.expo/\n.build/\n.gradle/\nbuild/\n${config.template === 'desktop' ? 'src-tauri/target/\nsrc-tauri/gen/schemas/\n' : ''}.env*\n!.env.example\n`
    },
    {
      path: 'README.md',
      source: `# My Lumen starter\n\nFramework: ${config.framework}. Theme: ${config.theme} (${config.scheme}). Template: ${config.template}.\n\n${instructions.map((line, index) => `${index + 1}. ${line}`).join('\n')}\n\nNo packages were installed and no builds, network calls, signing, or publication were performed by Lumen Create.\nThe web templates use the complete stylesheet as an explicit convenience. Follow the selective installation guide when optimizing your app.\n\n[Setup documentation](https://lumen.santi020k.com/create) · [Lumen UI](https://lumen.santi020k.com) · [Santiago Molina](https://santi020k.com)\n`
    }
  )

  return { config, files, instructions, kind }
}

/** Install through the registry's path, symlink, hard link and conflict protections. */
export const createLumenProject = async (
  options: LumenCreateOptions
): Promise<LumenAddResult & { plan: LumenCreatePlan }> => {
  const plan = await planLumenProject(options.config)

  const result = await addLumenRegistryItem('lumen-create-project', {
    ...(options.cwd ? { cwd: options.cwd } : {}),
    dryRun: options.dryRun ?? false,
    conflict: 'error',
    registry: {
      name: 'Lumen Create',
      description: 'Reviewed local starter files.',
      version: 1,
      packages: [],
      items: [{ name: 'lumen-create-project', type: 'recipe', files: plan.files }]
    }
  })

  return { ...result, plan }
}
