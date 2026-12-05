import { lstat, readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import { bundledV5ReleaseVersions, consumerPackageVersion } from './consumer-release-versions.js'
import { formatConsumerRollout, inspectLumenConsumer } from './consumer-rollout.js'
import {
  formatLumenConsumerUpgradeAudit,
  inspectLumenConsumerUpgrade,
  type LumenConsumerUpgradeAudit
} from './consumer-upgrade-audit.js'
import { discoverSourceFiles } from './source-parsing.js'
import {
  applyLumenVersionMigrationDependencies,
  type LumenMigrationDependencyOptions
} from './version-migration-dependencies.js'

/** Earlier source migrations (v2, v3 and v4) ship only with the Lumen 5 CLI. */
export type LumenMigrationVersion = 'v5'
export interface LumenVersionMigrationFinding {
  column: number
  file: string
  kind: 'component-review' | 'native-review'
  line: number
  message: string
}
export interface LumenVersionSourceMigration {
  changes: LumenVersionMigrationFinding[]
  manualReview: LumenVersionMigrationFinding[]
  source: string
}
export interface LumenVersionMigrationOptions extends LumenMigrationDependencyOptions {
  cwd?: string
  version: LumenMigrationVersion
}
export interface LumenVersionMigrationReport extends Omit<LumenVersionSourceMigration, 'source'> {
  consumerAudit?: LumenConsumerUpgradeAudit
  applied: boolean
  changedFiles: string[]
  dependencies?: Awaited<ReturnType<typeof applyLumenVersionMigrationDependencies>>
  dependencyVersion: string
  packageVersions?: Record<string, string>
  filesScanned: number
  root: string
  version: LumenMigrationVersion
}

const extensions = new Set([
  '.astro',
  '.htm',
  '.html',
  '.js',
  '.jsx',
  '.mjs',
  '.ts',
  '.tsx',
  '.swift',
  '.kt',
  '.kts',
  '.gradle',
  '.css'
])

const createReport = async (
  options: LumenVersionMigrationOptions,
  root: string,
  filesScanned: number
): Promise<LumenVersionMigrationReport> => {
  const packageVersions = await bundledV5ReleaseVersions()

  return {
    applied: options.apply === true,
    changedFiles: [],
    changes: [],
    filesScanned,
    manualReview: [],
    root,
    version: options.version,
    dependencyVersion: consumerPackageVersion('@santi020k/lumen', '', packageVersions),
    packageVersions: { ...packageVersions }
  }
}

const refreshDependencyReport = async (report: LumenVersionMigrationReport): Promise<void> => {
  if (report.dependencies && report.applied) {
    for (const repository of report.dependencies.repositories) {
      const current = await inspectLumenConsumer(repository.repository, report.dependencyVersion)

      current.warnings = current.warnings.filter(warning => !warning.startsWith('Repository has uncommitted changes'))

      current.valid = current.warnings.length === 0 && current.integration.healthy

      Object.assign(repository, current)
    }
  }
}

const optionalConsumerAudit = async (root: string, version: string): Promise<LumenConsumerUpgradeAudit | undefined> => {
  try {
    await readFile(resolve(root, 'package.json'), 'utf8')
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return undefined

    throw error
  }

  return inspectLumenConsumerUpgrade(root, version)
}

/** Rejects migrations the Lumen 6 CLI no longer ships; JavaScript callers bypass the narrowed type. */
export function assertLumenMigrationVersion(version: string): asserts version is LumenMigrationVersion {
  if (version === 'v5') return

  if (version === 'v2' || version === 'v3' || version === 'v4') {
    throw new Error(
      `The ${version} migration was removed in Lumen 6. Run it with the Lumen 5 CLI first: npx @santi020k/lumen@5 migrate ${version} --dry-run`
    )
  }

  throw new Error(
    `Unsupported Lumen migration ${version}. Lumen 6 supports v5 only; upgrade to Lumen 6, then run lumen doctor and lumen audit-consumer . --version 6.0.0.`
  )
}

export const migrateLumenVersion = async (
  options: LumenVersionMigrationOptions
): Promise<LumenVersionMigrationReport> => {
  assertLumenMigrationVersion(options.version)

  const root = resolve(options.cwd ?? process.cwd())

  if (!(await lstat(root)).isDirectory()) throw new Error('Migration --cwd must be a project directory.')

  const files = await discoverSourceFiles(root, extensions)
  const report = await createReport(options, root, files.length)

  if (options.dependencies) {
    report.dependencies = await applyLumenVersionMigrationDependencies(root, report.dependencyVersion, options)

    if (report.dependencies.repositories.some(repository => repository.commands.some(command => !command.ok))) {
      report.applied = false

      return report
    }
  }

  await refreshDependencyReport(report)

  const consumerAudit = await optionalConsumerAudit(root, report.dependencyVersion)

  if (consumerAudit) report.consumerAudit = consumerAudit

  return report
}

export const formatLumenVersionMigration = (report: LumenVersionMigrationReport): string =>
  [
    `Lumen ${report.version} migration ${report.applied ? 'apply' : 'dry run'}: ${report.root}`,
    `Scanned ${report.filesScanned} source files.`,
    ...(report.dependencies ? [formatConsumerRollout(report.dependencies)] : []),
    ...(report.consumerAudit ? [formatLumenConsumerUpgradeAudit(report.consumerAudit)] : []),
    'V5 performs no automatic source rewrites. Review async Astro readiness and separately installed CLI; delivery and recipes are optional adoption. The approved contract does not establish registry availability.',
    'Use --dependencies to inventory or upgrade npm packages to the Lumen 5.0.0 package versions recorded in the v5 contract through the existing pnpm rollout. Projects already on Lumen 5 skip this step: upgrade to Lumen 6, then run lumen doctor and lumen audit-consumer . --version 6.0.0. Native Swift/Maven pins remain application-owned.'
  ].join('\n')
