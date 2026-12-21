import { type LumenData, type LumenMigrationContract, loadLumenData } from './data.js'
import type { LumenToolResult } from './tools.js'

export const lumenMigrationTargets = ['6.0.0', '7.0.0'] as const

export type LumenMigrationTarget = (typeof lumenMigrationTargets)[number]

const latestMigrationTarget: LumenMigrationTarget = '7.0.0'

export const lumen7DoctorGuidance =
  'The doctor reports phone, flag and icon imports that moved to @santi020k/lumen-core subpaths, plus moved Elements constructors and React Native exports. It flags retired v5 migration imports as retired-migration-export.'

export const reactNativeIconMigration =
  'For React Native apps, install the Lumen 7 adapter and CLI, then run lumen codemod react-native-icons --dry-run. Review the static icon changes before using --apply. Handle dynamic names manually with @santi020k/lumen-react-native/icons.'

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
  if (targetVersion === '6.0.0') {
    return {
      contract: data.migrationV6,
      contractSource: 'registry/lumen-6-contract.json',
      guidance:
        'Lumen 6 has no source migration. Bring projects older than Lumen 5 to Lumen 5 first, in order from their version: run v2, v3 and v4 with the Lumen 5 CLI (npx @santi020k/lumen@5 migrate v2, then v3 and v4), then v5 with the Lumen 6 CLI (npx @santi020k/lumen@6 migrate v5), each with --dry-run before --apply. Then upgrade every Lumen package together and run lumen doctor and lumen audit-consumer . --version 6.0.0 in the consumer: the doctor reports removed imports, props and themes, and the audit flags behavior to review. Review application-specific behavior and dependency versions before applying changes.'
    }
  }

  return {
    contract: data.migrationV7,
    contractSource: 'registry/lumen-7-contract.json',
    guidance: `Lumen 7 has no general source migration. Bring projects older than Lumen 6 to Lumen 6 first by following the targetVersion "6.0.0" guidance. Then upgrade every Lumen package together and run lumen doctor and lumen audit-consumer . --version 7.0.0 in the consumer. ${lumen7DoctorGuidance} The audit flags behavior to review. Review application-specific behavior and dependency versions before applying changes.`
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
      ...(targetVersion === '7.0.0' && (!args.packageName || args.packageName === '@santi020k/lumen-react-native')
        ? [reactNativeIconMigration]
        : []),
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
