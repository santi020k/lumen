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

/** V5 input is already v4: the v5 migration never rewrites source, so every file is returned unchanged. */
export const migrateLumenVersionSource = (
  source: string,
  _file: string,
  _version: LumenMigrationVersion
): LumenVersionSourceMigration => ({ changes: [], manualReview: [], source })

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

export const migrateLumenVersion = async (
  options: LumenVersionMigrationOptions
): Promise<LumenVersionMigrationReport> => {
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
    'V5 performs no automatic source rewrites. Review async Astro readiness and separately installed CLI; delivery and recipes are optional adoption. The candidate contract does not establish publication availability.',
    'Use --dependencies to inventory or upgrade npm packages to their individual bundled release-manifest versions through the existing pnpm rollout. Native Swift/Maven pins remain application-owned.'
  ].join('\n')
