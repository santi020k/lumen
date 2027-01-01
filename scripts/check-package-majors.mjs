// Checks that every published Lumen package shares the major version of @santi020k/lumen.
//
// The family is `@santi020k/eslint-plugin-lumen` and every public `@santi020k/lumen*` package under packages/, the Compose and Wear Maven
// artifacts, the lumen-dioxus, lumen-gpui-fonts, lumen-gpui-theme, lumen-gpui and lumen-gpui-ce crates, the Swift package tag,
// and the publicly distributed apps: the Lumen for Figma plugin, the Lumen UI Claude plugin and the store
// playground apps.
// Minor and patch versions may differ, but a major release publishes every member at `X.0.0`. A second check
// rejects pending Changesets that give only part of the npm family a major bump. See "Shared major versions" in
// CONTRIBUTING.md.
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

import { readCrateVersion } from './sync-dioxus-version.mjs'
import { readCrateVersion as readGpuiCrateVersion } from './sync-gpui-version.mjs'

/**
 * @typedef {'npm' | 'compose' | 'dioxus' | 'gpui' | 'gpui-ce' | 'gpui-fonts' | 'gpui-theme' | 'swift' | 'figma-plugin' | 'claude-plugin' | 'playground-apple' | 'playground-android'} FamilyMemberKind
 * @typedef {{ kind: FamilyMemberKind, name: string, version: string }} FamilyMember
 * @typedef {'major' | 'minor' | 'patch' | 'none'} BumpType
 * @typedef {{ name: string, type: BumpType }} ChangesetRelease
 * @typedef {{ fileName: string, source: string }} ChangesetSource
 */

export const umbrellaPackageName = '@santi020k/lumen'
export const composeMemberName = 'com.santi020k:lumen-compose artifacts'
export const dioxusMemberName = 'lumen-dioxus'
export const gpuiMemberName = 'lumen-gpui'
export const gpuiCeMemberName = 'lumen-gpui-ce'
export const gpuiFontsMemberName = 'lumen-gpui-fonts'
export const gpuiThemeMemberName = 'lumen-gpui-theme'
export const swiftMemberName = 'Swift package tag'
export const figmaPluginMemberName = 'Lumen for Figma plugin (apps/figma-plugin/package.json)'
export const claudePluginMemberName = 'Lumen UI Claude and Codex plugin (plugins/lumen-ui/plugin.json)'
export const applePlaygroundMemberName = 'Apple playground (apps/playground-apple/release.json)'
export const androidPlaygroundMemberName = 'Android playground (apps/playground-android/release.json)'

const familyNamePrefix = '@santi020k/lumen'
const composeVersionKey = 'lumenComposeVersion'
const maximumVersionLength = 256
const previewLength = 80

// Anchored with disjoint character classes, so a long input can't cause backtracking.
const semanticVersionPattern = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:[-+][0-9A-Za-z.+-]*)?$/u

/**
 * @param {unknown} value
 * @returns {value is Record<string, unknown>}
 */
const isRecord = value => typeof value === 'object' && value !== null && !Array.isArray(value)

/**
 * Shortens untrusted text for a message.
 *
 * @param {string} text
 * @returns {string}
 */
const preview = text => (text.length > previewLength ? `${text.slice(0, previewLength)}…` : text)

/**
 * @param {string} left
 * @param {string} right
 * @returns {number}
 */
const byName = (left, right) => left.localeCompare(right)

/**
 * @param {string} value
 * @returns {value is BumpType}
 */
const isBumpType = value => value === 'major' || value === 'minor' || value === 'patch' || value === 'none'

/**
 * Whether a parsed package.json is a published member of the Lumen npm family.
 *
 * @param {unknown} manifest
 * @returns {manifest is Record<string, unknown> & { name: string }}
 */
export const isNpmFamilyManifest = manifest =>
  isRecord(manifest) &&
  typeof manifest.name === 'string' &&
  (manifest.name.startsWith(familyNamePrefix) || manifest.name === '@santi020k/eslint-plugin-lumen') &&
  manifest.private !== true

/**
 * Reads the major of `x.y.z`, or undefined when the version is not a semantic version.
 *
 * @param {string} version
 * @returns {number | undefined}
 */
export const parseMajor = version => {
  if (version.length > maximumVersionLength) return

  const match = semanticVersionPattern.exec(version)

  return match ? Number(match[1]) : undefined
}

/**
 * The member's major. Swift tags are `v<version>`; any other tag shape has no major.
 *
 * @param {FamilyMember} member
 * @returns {number | undefined}
 */
export const memberMajor = member => {
  if (member.kind !== 'swift') return parseMajor(member.version)

  return member.version.startsWith('v') ? parseMajor(member.version.slice(1)) : undefined
}

/**
 * Reads `lumenComposeVersion` from gradle.properties with a line scan.
 *
 * @param {string} properties
 * @returns {string}
 */
export const readComposeVersion = properties => {
  for (const rawLine of properties.split('\n')) {
    const line = rawLine.trim()

    if (!line.startsWith(composeVersionKey)) continue

    const rest = line.slice(composeVersionKey.length).trimStart()

    if (!rest.startsWith('=') && !rest.startsWith(':')) continue

    const value = rest.slice(1).trim()

    if (value) return value
  }

  throw new Error(`packages/compose/gradle.properties must define ${composeVersionKey}.`)
}

/**
 * Reads `release.swift.tag` from the parsed release manifest.
 *
 * @param {unknown} releaseManifest
 * @returns {string}
 */
export const readSwiftTag = releaseManifest => {
  const release = isRecord(releaseManifest) ? releaseManifest.release : undefined
  const swift = isRecord(release) ? release.swift : undefined
  const tag = isRecord(swift) ? swift.tag : undefined

  if (typeof tag !== 'string' || !tag) {
    throw new Error('registry/release-manifest.json must define release.swift.tag.')
  }

  return tag
}

/**
 * Reads the `version` of a parsed JSON manifest that the policy covers.
 *
 * @param {unknown} manifest
 * @param {string} path Repository-relative path, for the error message.
 * @returns {string}
 */
export const readManifestVersion = (manifest, path) => {
  const version = isRecord(manifest) ? manifest.version : undefined

  if (typeof version !== 'string' || !version) throw new Error(`${path} must define a version.`)

  return version
}

/**
 * Lists every release member the shared-major policy covers. Private packages and packages outside
 * the `@santi020k/lumen` scope prefix are skipped.
 *
 * @param {{
 *   androidPlaygroundVersion: string,
 *   applePlaygroundVersion: string,
 *   claudePluginVersion: string,
 *   composeVersion: string,
 *   dioxusVersion: string,
 *   figmaPluginVersion: string,
 *   gpuiCeVersion: string,
 *   gpuiFontsVersion: string,
 *   gpuiThemeVersion: string,
 *   gpuiVersion: string,
 *   packageManifests: readonly unknown[],
 *   swiftTag: string
 * }} sources
 * @returns {FamilyMember[]}
 */
export const collectFamilyMembers = ({
  androidPlaygroundVersion,
  applePlaygroundVersion,
  claudePluginVersion,
  composeVersion,
  dioxusVersion,
  figmaPluginVersion,
  gpuiCeVersion,
  gpuiFontsVersion,
  gpuiThemeVersion,
  gpuiVersion,
  packageManifests,
  swiftTag
}) => {
  /** @type {FamilyMember[]} */
  const npmMembers = []

  for (const manifest of packageManifests) {
    if (!isNpmFamilyManifest(manifest)) continue

    if (typeof manifest.version !== 'string') throw new Error(`${manifest.name} must define a version.`)

    npmMembers.push({ kind: 'npm', name: manifest.name, version: manifest.version })
  }

  npmMembers.sort((left, right) => byName(left.name, right.name))

  return [
    ...npmMembers,
    { kind: 'compose', name: composeMemberName, version: composeVersion },
    { kind: 'dioxus', name: dioxusMemberName, version: dioxusVersion },
    { kind: 'gpui', name: gpuiMemberName, version: gpuiVersion },
    { kind: 'gpui-ce', name: gpuiCeMemberName, version: gpuiCeVersion },
    { kind: 'gpui-fonts', name: gpuiFontsMemberName, version: gpuiFontsVersion },
    { kind: 'gpui-theme', name: gpuiThemeMemberName, version: gpuiThemeVersion },
    { kind: 'swift', name: swiftMemberName, version: swiftTag },
    { kind: 'figma-plugin', name: figmaPluginMemberName, version: figmaPluginVersion },
    { kind: 'claude-plugin', name: claudePluginMemberName, version: claudePluginVersion },
    { kind: 'playground-apple', name: applePlaygroundMemberName, version: applePlaygroundVersion },
    { kind: 'playground-android', name: androidPlaygroundMemberName, version: androidPlaygroundVersion }
  ]
}

/**
 * Compares every member's major with the umbrella package's major.
 *
 * @param {readonly FamilyMember[]} members
 * @returns {{ expectedMajor: number, mismatches: FamilyMember[] }}
 */
export const findMajorMismatches = members => {
  const umbrella = members.find(member => member.kind === 'npm' && member.name === umbrellaPackageName)

  if (!umbrella) {
    throw new Error(`${umbrellaPackageName} (packages/lumen) sets the shared major and must be a published package.`)
  }

  const expectedMajor = memberMajor(umbrella)

  if (expectedMajor === undefined) {
    throw new Error(`${umbrellaPackageName} has an invalid version: ${preview(umbrella.version)}`)
  }

  return { expectedMajor, mismatches: members.filter(member => memberMajor(member) !== expectedMajor) }
}

/**
 * @param {FamilyMember} member
 * @param {number} expectedMajor
 * @returns {string}
 */
export const formatMismatch = (member, expectedMajor) =>
  `${member.name} ${preview(member.version)} (expected major ${expectedMajor})`

/**
 * Whether a file in .changeset/ is a changeset. config.json and the README are not.
 *
 * @param {string} fileName
 * @returns {boolean}
 */
export const isChangesetFileName = fileName => fileName.endsWith('.md') && fileName.toLowerCase() !== 'readme.md'

/**
 * Removes one pair of matching single or double quotes.
 *
 * @param {string} value
 * @returns {string}
 */
const unquote = value => {
  const quote = value[0]

  if (value.length >= 2 && (quote === '"' || quote === "'") && value.endsWith(quote)) return value.slice(1, -1)

  return value
}

/**
 * Splits a `"package": bump` frontmatter line. Package names can't contain a colon or a quote, so
 * each step is a single forward search.
 *
 * @param {string} line A trimmed, non-empty frontmatter line.
 * @returns {{ name: string, value: string } | undefined}
 */
const splitFrontmatterLine = line => {
  const quote = line[0]
  let name
  let rest

  if (quote === '"' || quote === "'") {
    const closing = line.indexOf(quote, 1)

    if (closing < 0) return

    name = line.slice(1, closing)
    rest = line.slice(closing + 1).trimStart()

    if (!rest.startsWith(':')) return

    rest = rest.slice(1)
  } else {
    const separator = line.indexOf(':')

    if (separator < 0) return

    name = line.slice(0, separator).trim()
    rest = line.slice(separator + 1)
  }

  const comment = rest.indexOf(' #')
  const value = unquote((comment < 0 ? rest : rest.slice(0, comment)).trim())

  return name ? { name, value } : undefined
}

/**
 * Reads the package bumps from a changeset's frontmatter with a line scan.
 *
 * @param {string} source The changeset's Markdown.
 * @param {string} fileName Used in error messages.
 * @returns {ChangesetRelease[]}
 */
export const parseChangesetFrontmatter = (source, fileName) => {
  /** @type {ChangesetRelease[]} */
  const releases = []
  let inFrontmatter = false

  for (const rawLine of source.split('\n')) {
    const line = rawLine.trim()

    if (!inFrontmatter) {
      if (!line) continue

      if (line !== '---') throw new Error(`${fileName}: a changeset must start with a --- frontmatter block.`)

      inFrontmatter = true

      continue
    }

    if (line === '---') return releases

    if (!line || line.startsWith('#')) continue

    const entry = splitFrontmatterLine(line)

    if (!entry || !isBumpType(entry.value)) {
      throw new Error(
        `${fileName}: expected "package-name": major, minor, patch or none in the frontmatter, found ${JSON.stringify(preview(line))}.`
      )
    }

    releases.push({ name: entry.name, type: entry.value })
  }

  throw new Error(
    inFrontmatter
      ? `${fileName}: the changeset frontmatter is not closed with ---.`
      : `${fileName}: a changeset must start with a --- frontmatter block.`
  )
}

/**
 * Finds npm family packages that a pending partial major release leaves behind. When any family
 * package receives a `major` bump, every family package must receive one.
 *
 * @param {{ changesets: readonly ChangesetSource[], npmFamilyNames: readonly string[] }} input
 * @returns {{ majorFamilyPackages: string[], missingMajorPackages: string[] }}
 */
export const analyzePendingChangesets = ({ changesets, npmFamilyNames }) => {
  /** @type {Set<string>} */
  const majorNames = new Set()

  for (const { fileName, source } of changesets) {
    for (const release of parseChangesetFrontmatter(source, fileName)) {
      if (release.type === 'major') majorNames.add(release.name)
    }
  }

  const majorFamilyPackages = npmFamilyNames.filter(name => majorNames.has(name)).sort(byName)

  const missingMajorPackages =
    majorFamilyPackages.length === 0 ? [] : npmFamilyNames.filter(name => !majorNames.has(name)).sort(byName)

  return { majorFamilyPackages, missingMajorPackages }
}

/**
 * Runs both checks on sources that are already read.
 *
 * @param {{
 *   androidPlaygroundVersion: string,
 *   applePlaygroundVersion: string,
 *   changesets: readonly ChangesetSource[],
 *   claudePluginVersion: string,
 *   composeVersion: string,
 *   dioxusVersion: string,
 *   figmaPluginVersion: string,
 *   gpuiCeVersion: string,
 *   gpuiFontsVersion: string,
 *   gpuiThemeVersion: string,
 *   gpuiVersion: string,
 *   packageManifests: readonly unknown[],
 *   swiftTag: string
 * }} sources
 * @returns {{ errors: string[], notes: string[], summary: string }}
 */
export const checkPackageMajors = ({ changesets, ...versionSources }) => {
  const members = collectFamilyMembers(versionSources)
  const { expectedMajor, mismatches } = findMajorMismatches(members)
  const npmFamilyNames = members.filter(member => member.kind === 'npm').map(member => member.name)
  const { majorFamilyPackages, missingMajorPackages } = analyzePendingChangesets({ changesets, npmFamilyNames })
  const nextMajor = `${expectedMajor + 1}.0.0`
  const nativeReminder =
    `Changesets don't version the native artifacts: bump ${composeVersionKey} in packages/compose/gradle.properties ` +
    'and the [package] version in packages/dioxus/Cargo.toml, packages/gpui-theme/Cargo.toml, packages/gpui-fonts/Cargo.toml, ' +
    `packages/gpui/Cargo.toml, and packages/gpui-ce/Cargo.toml to ${nextMajor} by hand, then run ` +
    '`pnpm run sync:compose-version`, `node scripts/sync-dioxus-version.mjs`, and `node scripts/sync-gpui-version.mjs`. ' +
    `Move packages/swift/release.json, the Figma and AI plugins and the store playground apps to ${nextMajor} as well.`

  /** @type {string[]} */
  const errors = []
  /** @type {string[]} */
  const notes = []

  if (mismatches.length > 0) {
    errors.push(
      [
        `These Lumen release members don't share major ${expectedMajor} with ${umbrellaPackageName}:`,
        ...mismatches.map(member => formatMismatch(member, expectedMajor)),
        'Release every published member at the same major. See "Shared major versions" in CONTRIBUTING.md.'
      ].join('\n')
    )
  }

  if (missingMajorPackages.length > 0) {
    errors.push(
      [
        `Pending Changesets give ${majorFamilyPackages.join(', ')} a major bump, so every npm family package needs one. Add a major changeset for:`,
        ...missingMajorPackages,
        nativeReminder
      ].join('\n')
    )
  } else if (majorFamilyPackages.length > 0) {
    notes.push(`Pending Changesets release every npm family package as ${nextMajor}. ${nativeReminder}`)
  }

  const changesetSummary =
    majorFamilyPackages.length > 0
      ? `pending Changesets move all ${npmFamilyNames.length} npm packages to ${nextMajor}`
      : 'no pending Changeset makes a major release'

  return {
    errors,
    notes,
    summary: `All ${members.length} Lumen release members share major ${expectedMajor}; ${changesetSummary}.`
  }
}

const repositoryRoot = fileURLToPath(new URL('../', import.meta.url))

/** @returns {Promise<unknown[]>} */
const readPackageManifests = async () => {
  const packagesDirectory = join(repositoryRoot, 'packages')
  const entries = await readdir(packagesDirectory, { withFileTypes: true })

  const manifests = await Promise.all(
    entries
      .filter(entry => entry.isDirectory())
      .map(async entry => {
        try {
          return JSON.parse(await readFile(join(packagesDirectory, entry.name, 'package.json'), 'utf8'))
        } catch (error) {
          if (isRecord(error) && error.code === 'ENOENT') return

          throw error
        }
      })
  )

  return manifests.filter(manifest => manifest !== undefined)
}

/** @returns {Promise<ChangesetSource[]>} */
const readChangesets = async () => {
  const changesetDirectory = join(repositoryRoot, '.changeset')
  const fileNames = (await readdir(changesetDirectory)).filter(isChangesetFileName).sort(byName)

  return Promise.all(
    fileNames.map(async fileName => ({ fileName, source: await readFile(join(changesetDirectory, fileName), 'utf8') }))
  )
}

const main = async () => {
  const [
    packageManifests,
    gradleProperties,
    dioxusManifest,
    gpuiManifest,
    gpuiCeManifest,
    gpuiFontsManifest,
    gpuiThemeManifest,
    releaseManifest,
    figmaPluginManifest,
    claudePluginManifest,
    applePlaygroundRelease,
    androidPlaygroundRelease,
    changesets
  ] = await Promise.all([
    readPackageManifests(),
    readFile(join(repositoryRoot, 'packages', 'compose', 'gradle.properties'), 'utf8'),
    readFile(join(repositoryRoot, 'packages', 'dioxus', 'Cargo.toml'), 'utf8'),
    readFile(join(repositoryRoot, 'packages', 'gpui', 'Cargo.toml'), 'utf8'),
    readFile(join(repositoryRoot, 'packages', 'gpui-ce', 'Cargo.toml'), 'utf8'),
    readFile(join(repositoryRoot, 'packages', 'gpui-fonts', 'Cargo.toml'), 'utf8'),
    readFile(join(repositoryRoot, 'packages', 'gpui-theme', 'Cargo.toml'), 'utf8'),
    readFile(join(repositoryRoot, 'registry', 'release-manifest.json'), 'utf8'),
    readFile(join(repositoryRoot, 'apps', 'figma-plugin', 'package.json'), 'utf8'),
    readFile(join(repositoryRoot, 'plugins', 'lumen-ui', 'plugin.json'), 'utf8'),
    readFile(join(repositoryRoot, 'apps', 'playground-apple', 'release.json'), 'utf8'),
    readFile(join(repositoryRoot, 'apps', 'playground-android', 'release.json'), 'utf8'),
    readChangesets()
  ])

  const { errors, notes, summary } = checkPackageMajors({
    androidPlaygroundVersion: readManifestVersion(
      JSON.parse(androidPlaygroundRelease),
      'apps/playground-android/release.json'
    ),
    applePlaygroundVersion: readManifestVersion(
      JSON.parse(applePlaygroundRelease),
      'apps/playground-apple/release.json'
    ),
    changesets,
    claudePluginVersion: readManifestVersion(JSON.parse(claudePluginManifest), 'plugins/lumen-ui/plugin.json'),
    composeVersion: readComposeVersion(gradleProperties),
    dioxusVersion: readCrateVersion(dioxusManifest),
    figmaPluginVersion: readManifestVersion(JSON.parse(figmaPluginManifest), 'apps/figma-plugin/package.json'),
    gpuiCeVersion: readGpuiCrateVersion(gpuiCeManifest, 'packages/gpui-ce/Cargo.toml'),
    gpuiFontsVersion: readGpuiCrateVersion(gpuiFontsManifest, 'packages/gpui-fonts/Cargo.toml'),
    gpuiThemeVersion: readGpuiCrateVersion(gpuiThemeManifest, 'packages/gpui-theme/Cargo.toml'),
    gpuiVersion: readGpuiCrateVersion(gpuiManifest, 'packages/gpui/Cargo.toml'),
    packageManifests,
    swiftTag: readSwiftTag(JSON.parse(releaseManifest))
  })

  if (errors.length > 0) {
    process.stderr.write(`${errors.join('\n\n')}\n`)

    process.exitCode = 1

    return
  }

  process.stdout.write(`${[summary, ...notes].join('\n')}\n`)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    await main()
  } catch (error) {
    process.stderr.write(`check-package-majors: ${error instanceof Error ? error.message : String(error)}\n`)

    process.exitCode = 1
  }
}
