import { readFile } from 'node:fs/promises'

import { major, valid } from 'semver'

const record = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)

const npmPackages = (manifest: unknown): Record<string, unknown> => {
  if (
    !record(manifest) ||
    !record(manifest.release) ||
    !record(manifest.release.npm) ||
    !record(manifest.release.npm.packages)
  )
    throw new Error('Invalid bundled npm release manifest.')

  return manifest.release.npm.packages
}

const releaseVersions = (packages: Record<string, unknown>): Readonly<Record<string, string>> => {
  const versions: Record<string, string> = {}

  for (const [name, entry] of Object.entries(packages)) {
    if (!record(entry) || typeof entry.version !== 'string' || !valid(entry.version)) {
      throw new Error('Invalid bundled npm package release version.')
    }

    versions[name] = entry.version
  }

  return versions
}

export const consumerPackageVersion = (
  name: string,
  targetVersion: string,
  versions?: Readonly<Record<string, string>>
): string => {
  if (!versions) return targetVersion

  const version = versions[name]

  if (!version || !valid(version)) throw new Error(`The bundled release manifest has no npm target for ${name}.`)

  return version
}

const bundledReleaseVersions = async (): Promise<Readonly<Record<string, string>>> => {
  const manifest: unknown = JSON.parse(await readFile(new URL('../release-manifest.json', import.meta.url), 'utf8'))

  return releaseVersions(npmPackages(manifest))
}

// The v6.0.0 and v7.0.0 release manifests list the same ten packages at the exact major version.
// Keep this list independent of later releases, which can add packages or version them separately.
const initialReleasePackages = [
  '@santi020k/lumen',
  '@santi020k/lumen-astro',
  '@santi020k/lumen-core',
  '@santi020k/lumen-elements',
  '@santi020k/lumen-icons-brand',
  '@santi020k/lumen-mcp',
  '@santi020k/lumen-react',
  '@santi020k/lumen-react-hook-form',
  '@santi020k/lumen-react-native',
  '@santi020k/lumen-tokens'
]

/** A release target identifies a release manifest, not a shared version for every npm package. */
export const consumerReleaseVersions = async (
  targetVersion: string
): Promise<Readonly<Record<string, string>> | undefined> => {
  if (!valid(targetVersion)) throw new Error('Consumer rollout requires an exact semantic target version.')

  if (major(targetVersion) < 5) return undefined

  if (major(targetVersion) === 5) {
    throw new Error(
      `Lumen 7 no longer bundles the Lumen 5 publication graph. Review or roll out ${targetVersion} with the Lumen 6 CLI: npx @santi020k/lumen@6 audit-consumer . --version ${targetVersion}`
    )
  }

  const versions = await bundledReleaseVersions()

  const bundledTarget = consumerPackageVersion('@santi020k/lumen', targetVersion, versions)

  if (bundledTarget !== targetVersion) {
    if ((targetVersion === '6.0.0' || targetVersion === '7.0.0') && major(bundledTarget) >= major(targetVersion)) {
      return Object.fromEntries(initialReleasePackages.map(name => [name, targetVersion]))
    }

    throw new Error(`The bundled release manifest does not describe requested target ${targetVersion}.`)
  }

  return versions
}

export const bundledReleaseTarget = async (): Promise<string> =>
  consumerPackageVersion('@santi020k/lumen', '', await bundledReleaseVersions())
