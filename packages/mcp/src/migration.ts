import { type LumenData, type LumenMigrationContract, loadLumenData } from './data.js'
import type { LumenToolResult } from './tools.js'

export const lumenMigrationTargets = ['5.0.0', '6.0.0'] as const

export type LumenMigrationTarget = (typeof lumenMigrationTargets)[number]

const latestMigrationTarget: LumenMigrationTarget = '6.0.0'

const isMigrationTarget = (value: string): value is LumenMigrationTarget => {
  const targets: readonly string[] = lumenMigrationTargets

  return targets.includes(value)
}

const supportedMigrationTarget = (targetVersion: string): LumenMigrationTarget => {
  if (!isMigrationTarget(targetVersion)) {
    const available = lumenMigrationTargets.join(' and ')

    throw new Error(`Unsupported migration target ${targetVersion}; available contracts are ${available}.`)
  }

  return targetVersion
}

interface MigrationSource {
  contract: LumenMigrationContract
  contractSource: string
  guidance: string
}

const migrationSource = (targetVersion: LumenMigrationTarget, data: LumenData): MigrationSource => {
  if (targetVersion === '5.0.0') {
    return {
      contract: data.migrationV5,
      contractSource: 'registry/lumen-5-contract.json',
      guidance:
        'Preview lumen migrate v5 --dry-run --json in the consumer; it reports review findings and rewrites no source. Projects older than Lumen 4 first run the earlier migrations with the Lumen 5 CLI (npx @santi020k/lumen@5 migrate v2, v3 and v4). Review application-specific behavior and dependency versions before applying changes.'
    }
  }

  return {
    contract: data.migrationV6,
    contractSource: 'registry/lumen-6-contract.json',
    guidance:
      'Lumen 6 has no source migration. Bring projects older than Lumen 5 to Lumen 5 first with the Lumen 5 CLI migrations, in order from their version (npx @santi020k/lumen@5 migrate v2, then v3, v4, and v5, each with --dry-run before --apply). Then upgrade every Lumen package together and run lumen doctor and lumen audit-consumer . --version 6.0.0 in the consumer: the doctor reports removed imports, props and themes, and the audit flags behavior to review. Review application-specific behavior and dependency versions before applying changes.'
  }
}

export const getMigration = (
  args: { packageName?: string | undefined; targetVersion?: LumenMigrationTarget | undefined } = {},
  data: LumenData = loadLumenData()
): LumenToolResult<{
  changes: (LumenMigrationContract['changes'][number] & {
    classification: 'compatibility-review' | 'adoption-opportunity'
  })[]
  contractSource: string
  publication?: string
  status: string
  targetVersion: string
}> => {
  const targetVersion = supportedMigrationTarget(args.targetVersion ?? latestMigrationTarget)
  const { contract, contractSource, guidance } = migrationSource(targetVersion, data)

  const changes = contract.changes
    .filter(change => !args.packageName || change.packages.includes(args.packageName))
    .map(({ currentContract, docs, id, kind, migration, packages, replacement }) => ({
      classification: kind === 'adoption' ? ('adoption-opportunity' as const) : ('compatibility-review' as const),
      currentContract,
      docs,
      id,
      migration,
      packages,
      replacement
    }))

  return {
    data: {
      changes,
      contractSource,
      status: contract.status,
      targetVersion: contract.targetVersion,
      ...(contract.publication ? { publication: contract.publication } : {})
    },
    text: [
      `Lumen ${contract.targetVersion} migration (${contract.status}).`,
      guidance,
      ...(contract.publication
        ? [
            `Publication: ${contract.publication}. Bundled contract evidence does not establish registry availability or consumer compatibility.`
          ]
        : []),
      ...changes.map(
        change =>
          `## ${change.id} (${change.classification})\n${change.currentContract}\nReplacement: ${change.replacement}\nMigration: ${change.migration}\nReferences: ${change.docs.join(', ')}`
      )
    ].join('\n\n')
  }
}
