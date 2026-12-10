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

/** Preserve the immutable v5 publication graph when the CLI advances to another major. */
export const bundledV5ReleaseVersions = async (): Promise<Readonly<Record<string, string>>> => {
  const versions = await bundledReleaseVersions()
  const bundledMajor = major(consumerPackageVersion('@santi020k/lumen', '', versions))

  if (bundledMajor === 5) return versions

  if (bundledMajor < 5) throw new Error('The bundled release manifest does not describe a v5 release.')

  const contract: unknown = JSON.parse(await readFile(new URL('../v5-migration.json', import.meta.url), 'utf8'))

  if (!record(contract) || contract.targetVersion !== '5.0.0' || !record(contract.npmPublicationVersions)) {
    throw new Error('Invalid bundled v5 publication contract.')
  }

  const historical = releaseVersions(
    Object.fromEntries(Object.entries(contract.npmPublicationVersions).map(([name, version]) => [name, { version }]))
  )

  if (consumerPackageVersion('@santi020k/lumen', '', historical) !== contract.targetVersion) {
    throw new Error('The bundled v5 publication graph must match its contract target.')
  }

  return historical
}

// The initial v6 publication predates independent minor releases of its adapters.
const initialV6Versions = {
  '@santi020k/lumen': '6.0.0',
  '@santi020k/lumen-astro': '6.0.0',
  '@santi020k/lumen-core': '6.0.0',
  '@santi020k/lumen-elements': '6.0.0',
  '@santi020k/lumen-icons-brand': '6.0.0',
  '@santi020k/lumen-mcp': '6.0.0',
  '@santi020k/lumen-react': '6.0.0',
  '@santi020k/lumen-react-hook-form': '6.0.0',
  '@santi020k/lumen-react-native': '6.0.0',
  '@santi020k/lumen-tokens': '6.0.0'
}

/** A release target identifies a release manifest, not a shared version for every npm package. */
export const consumerReleaseVersions = async (
  targetVersion: string
): Promise<Readonly<Record<string, string>> | undefined> => {
  if (!valid(targetVersion)) throw new Error('Consumer rollout requires an exact semantic target version.')

  if (major(targetVersion) < 5) return undefined

  const versions = major(targetVersion) === 5 ? await bundledV5ReleaseVersions() : await bundledReleaseVersions()

  const bundledTarget = consumerPackageVersion('@santi020k/lumen', targetVersion, versions)

  if (bundledTarget !== targetVersion) {
    if (targetVersion === '6.0.0' && major(bundledTarget) >= 6) return initialV6Versions

    throw new Error(`The bundled release manifest does not describe requested target ${targetVersion}.`)
  }

  return versions
}

export const bundledReleaseTarget = async (): Promise<string> =>
  consumerPackageVersion('@santi020k/lumen', '', await bundledReleaseVersions())
