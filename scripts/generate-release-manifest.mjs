import { readdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { formatGenerated } from './format-generated.mjs'
import { readCrateVersion } from './sync-dioxus-version.mjs'
import { readCrateVersion as readGpuiCrateVersion } from './sync-gpui-version.mjs'

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')

const outputPaths = [
  join(repositoryRoot, 'registry', 'release-manifest.json'),
  join(repositoryRoot, 'packages', 'lumen', 'release-manifest.json')
]

const check = process.argv.includes('--check')
const readJson = async path => JSON.parse(await readFile(path, 'utf8'))
const packageDirectories = await readdir(join(repositoryRoot, 'packages'), { withFileTypes: true })
const packages = {}

for (const entry of packageDirectories.sort((left, right) => left.name.localeCompare(right.name))) {
  if (!entry.isDirectory()) continue

  const manifestPath = join(repositoryRoot, 'packages', entry.name, 'package.json')
  let manifest

  try {
    manifest = await readJson(manifestPath)
  } catch (error) {
    if (error?.code === 'ENOENT') continue

    throw error
  }

  if (manifest.private || !manifest.name || !manifest.version) continue

  packages[manifest.name] = {
    peerDependencies: manifest.peerDependencies ?? {},
    version: manifest.version
  }
}

const umbrellaVersion = packages['@santi020k/lumen']?.version

if (!umbrellaVersion) throw new Error('Unable to resolve the @santi020k/lumen release version.')

const swift = await readJson(join(repositoryRoot, 'packages', 'swift', 'release.json'))

if (typeof swift.version !== 'string' || !/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/u.test(swift.version)) {
  throw new Error('packages/swift/release.json must contain the Swift package version.')
}

// The release contract for the umbrella major lists the public exports it removes, as module#name.
const releaseContract = await readJson(
  join(repositoryRoot, 'registry', `lumen-${umbrellaVersion.split('.')[0]}-contract.json`)
).catch(error => {
  if (error?.code === 'ENOENT') return {}

  throw error
})

const removedExports = Array.isArray(releaseContract.removedExports)
  ? releaseContract.removedExports.filter(name => typeof name === 'string').sort()
  : []

const migration = {
  codemod: null,
  removedExports,
  runtime: {
    astro: 'Mount UIPrimitives once when an imported component declares the ui-primitives runtime.',
    elements: 'Call defineLumenElements once before rendering lumen-* elements.',
    react: 'Use the public React behavior hooks for behavior-heavy primitives.'
  }
}

const gradleProperties = await readFile(join(repositoryRoot, 'packages', 'compose', 'gradle.properties'), 'utf8')
const composeVersion = /^lumenComposeVersion=(.+)$/m.exec(gradleProperties)?.[1]

if (!composeVersion) throw new Error('Unable to resolve lumenComposeVersion from Gradle properties.')

const dioxusVersion = readCrateVersion(await readFile(join(repositoryRoot, 'packages', 'dioxus', 'Cargo.toml'), 'utf8'))
const gpuiVersion = readGpuiCrateVersion(
  await readFile(join(repositoryRoot, 'packages', 'gpui', 'Cargo.toml'), 'utf8'),
  'packages/gpui/Cargo.toml'
)

const gpuiCeVersion = readGpuiCrateVersion(
  await readFile(join(repositoryRoot, 'packages', 'gpui-ce', 'Cargo.toml'), 'utf8'),
  'packages/gpui-ce/Cargo.toml'
)

const gpuiFontsVersion = readGpuiCrateVersion(
  await readFile(join(repositoryRoot, 'packages', 'gpui-fonts', 'Cargo.toml'), 'utf8'),
  'packages/gpui-fonts/Cargo.toml'
)

const gpuiThemeVersion = readGpuiCrateVersion(
  await readFile(join(repositoryRoot, 'packages', 'gpui-theme', 'Cargo.toml'), 'utf8'),
  'packages/gpui-theme/Cargo.toml'
)

const manifest = {
  schemaVersion: 1,
  release: {
    compose: {
      artifacts: [
        'com.santi020k:lumen-compose',
        'com.santi020k:lumen-compose-fonts',
        'com.santi020k:lumen-compose-icons',
        'com.santi020k:lumen-compose-phone',
        'com.santi020k:lumen-compose-qr',
        'com.santi020k:lumen-compose-wear'
      ],
      version: composeVersion
    },
    dioxus: {
      crate: 'lumen-dioxus',
      version: dioxusVersion
    },
    gpui: {
      crate: 'lumen-gpui',
      version: gpuiVersion
    },
    gpuiCe: {
      crate: 'lumen-gpui-ce',
      version: gpuiCeVersion
    },
    gpuiFonts: {
      crate: 'lumen-gpui-fonts',
      version: gpuiFontsVersion
    },
    gpuiTheme: {
      crate: 'lumen-gpui-theme',
      version: gpuiThemeVersion
    },
    npm: {
      packages
    },
    swift: {
      package: 'https://github.com/santi020k/lumen-swift.git',
      revision: null,
      tag: `v${swift.version}`
    },
    version: umbrellaVersion
  },
  migration: {
    codemod: migration.codemod,
    css: {
      astro: '@santi020k/lumen-astro/styles.css',
      elements: '@santi020k/lumen-elements/styles.css',
      react: '@santi020k/lumen-react/styles.css'
    },
    removedExports: migration.removedExports,
    runtime: migration.runtime
  }
}

const desired = `${JSON.stringify(manifest, undefined, 2)}\n`

if (check) {
  for (const outputPath of outputPaths) {
    const current = await readFile(outputPath, 'utf8').catch(() => '')

    if (current !== formatGenerated(outputPath, desired)) {
      throw new Error(`${relative(repositoryRoot, outputPath)} is stale. Run pnpm run generate:release-manifest.`)
    }
  }
} else {
  await Promise.all(outputPaths.map(outputPath => writeFile(outputPath, formatGenerated(outputPath, desired))))
}
