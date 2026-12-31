import { resolveConsumerRolloutTargets } from './consumer-rollout.js'
import type { LumenCreateConfig } from './create.js'

const valueOptions = new Set([
  '--accent-hue',
  '--after',
  '--before',
  '--build-dir',
  '--build-report',
  '--config',
  '--out',
  '--cwd',
  '--hue',
  '--scheme',
  '--template',
  '--theme',
  '--exclude',
  '--framework',
  '--manifest',
  '--registry',
  '--registry-token',
  '--report',
  '--target',
  '--version'
])

const readOptionValues = (
  args: readonly string[],
  flag: string,
  message: string
): { present: boolean; values: string[] } => {
  const values: string[] = []
  let present = false

  for (let index = 0; index < args.length; index += 1) {
    if (args[index] !== flag) continue

    present = true

    const value = args[index + 1]

    if (!value || value.startsWith('--')) throw new Error(message)

    values.push(value)

    index += 1
  }

  return { present, values }
}

const getPositionals = (args: readonly string[]): string[] => {
  const values: string[] = []

  for (let index = 1; index < args.length; index += 1) {
    const value = args[index]

    if (!value) continue

    if (valueOptions.has(value)) {
      index += 1

      continue
    }

    if (!value.startsWith('--')) values.push(value)
  }

  return values
}

export interface ParsedCliOptions {
  /** upgrade --preview: the after screenshot for the optional visual comparison. */
  afterPath?: string
  allowDirty: boolean
  apply: boolean
  /** upgrade --preview: the before screenshot for the optional visual comparison. */
  beforePath?: string
  /** audit-unused: the build output directory that holds the report's assets. */
  buildDir?: string
  /** audit-unused: a Lumen build report from lumenBuildReport(). */
  buildReportPath?: string
  command: string
  conflict: 'error' | 'merge' | 'skip'
  create: { configPath?: string; choices: Partial<Record<keyof LumenCreateConfig, string>> }
  cwd?: string
  dryRun: boolean
  excludeValues: string[]
  /** doctor: apply safe fixes, or preview them with --dry-run. */
  fix: boolean
  force: boolean
  frameworkValue?: string
  json: boolean
  manifestPath?: string
  name?: string
  /** Every positional argument after the command, such as the recipes passed to `lumen add`. */
  names: string[]
  noVerify: boolean
  /** theme import: the stylesheet to write; upgrade --preview: the new comparison report. */
  outPath?: string
  /** upgrade: print the migration diff without changing files. */
  preview: boolean
  registrySource?: string
  registryToken?: string
  reportPath?: string
  rollout: { repositories: string[]; targetVersion?: string }
  tailwind: boolean
  targetProvided: boolean
  targetValue?: string
  versionValue?: string
}

export const resolveAuditRenderedCwd = (args: readonly string[]): string | undefined => {
  const cwdOption = readOptionValues(args, '--cwd', 'Provide a path after --cwd.')

  return cwdOption.values[0]
}

const resolveConflictMode = (args: readonly string[]): 'error' | 'merge' | 'skip' => {
  if (args.includes('--fail-on-conflict')) return 'error'

  if (args.includes('--merge')) return 'merge'

  return 'skip'
}

const upgradeComparisonUsage =
  'Usage: lumen upgrade --preview --before <screenshot> --after <screenshot> --out <report.html>. All three are required together.'

type OptionValues = ReturnType<typeof readOptionValues>

/** The comparison is opt-in: the screenshots and the output path come together, once each, or not at all. */
const validateUpgradeComparison = (
  args: readonly string[],
  before: OptionValues,
  after: OptionValues,
  out: OptionValues
): void => {
  const options = [before, after, out]

  if (!options.some(option => option.present)) return

  if (options.some(option => option.values.length !== 1)) throw new Error(upgradeComparisonUsage)

  if (!args.includes('--preview')) throw new Error(upgradeComparisonUsage)

  if (before.values[0] === after.values[0])
    throw new Error('Provide two different screenshots for --before and --after.')

  if (out.values[0] === before.values[0] || out.values[0] === after.values[0])
    throw new Error('The comparison --out path must differ from both screenshots.')
}

const optionalEntry = <K extends string>(key: K, value: string | undefined): Partial<Record<K, string>> =>
  value ? ({ [key]: value } as Partial<Record<K, string>>) : {}

export const parseCliOptions = (
  args: readonly string[],
  envToken = process.env.LUMEN_REGISTRY_TOKEN
): ParsedCliOptions => {
  const command = args[0] ?? 'help'
  const cwdOption = readOptionValues(args, '--cwd', 'Provide a path after --cwd.')
  const registryOption = readOptionValues(args, '--registry', 'Provide a path or URL after --registry.')
  const registryTokenOption = readOptionValues(args, '--registry-token', 'Provide a token after --registry-token.')
  const targetOption = readOptionValues(args, '--target', 'Missing Lumen add target. Use astro, react, or elements.')
  const reportOption = readOptionValues(args, '--report', 'Provide a path after --report.')
  const manifestOption = readOptionValues(args, '--manifest', 'Provide a path after --manifest.')

  const frameworkOption = readOptionValues(
    args,
    '--framework',
    'Missing or invalid framework. Use --framework astro, react, or elements.'
  )

  const versionOption = readOptionValues(
    args,
    '--version',
    'audit-consumer --version requires an exact semantic version.'
  )

  const createConfigOption = readOptionValues(args, '--config', 'Provide a path after --config.')
  const outOption = readOptionValues(args, '--out', 'Provide a path after --out.')
  const buildReportOption = readOptionValues(args, '--build-report', 'Provide a path after --build-report.')
  const buildDirOption = readOptionValues(args, '--build-dir', 'Provide a path after --build-dir.')
  const beforeOption = readOptionValues(args, '--before', 'Provide a screenshot path after --before.')
  const afterOption = readOptionValues(args, '--after', 'Provide a screenshot path after --after.')

  const createChoices: Partial<Record<keyof LumenCreateConfig, string>> = {
    ...optionalEntry('framework', frameworkOption.values[0])
  }

  for (const [flag, key] of [
    ['--theme', 'theme'],
    ['--template', 'template'],
    ['--scheme', 'scheme'],
    ['--hue', 'hue'],
    ['--accent-hue', 'accentHue']
  ] as const) {
    const value = readOptionValues(args, flag, `Missing value for ${flag}.`).values[0]

    if (value !== undefined) createChoices[key] = value
  }

  const excludeOption = readOptionValues(args, '--exclude', 'Provide a path after --exclude.')
  const positionals = getPositionals(args)
  const registryToken = registryTokenOption.present ? registryTokenOption.values[0] : envToken
  const apply = args.includes('--apply')
  const dryRun = args.includes('--dry-run')

  if ((command === 'codemod' || command === 'rollout') && apply && dryRun)
    throw new Error('Choose either --dry-run or --apply.')

  if (command === 'upgrade' && apply)
    throw new Error('lumen upgrade only previews. Apply the upgrade with lumen rollout <version> --apply.')

  if (command === 'doctor' && apply) throw new Error('Use lumen doctor --fix, with --dry-run to preview.')

  if (command === 'upgrade') validateUpgradeComparison(args, beforeOption, afterOption, outOption)

  if (command === 'codemod') {
    const flags = new Set(['--cwd', '--json', '--apply', '--dry-run'])

    if (
      positionals.length !== 1 ||
      positionals[0] !== 'react-native-icons' ||
      cwdOption.values.length > 1 ||
      args.some(arg => arg.startsWith('--') && !flags.has(arg))
    )
      throw new Error('Usage: lumen codemod react-native-icons [--cwd <path>] [--dry-run | --apply] [--json]')
  }

  return {
    ...optionalEntry('afterPath', afterOption.values[0]),
    allowDirty: args.includes('--allow-dirty'),
    apply,
    ...optionalEntry('beforePath', beforeOption.values[0]),
    ...optionalEntry('buildDir', buildDirOption.values[0]),
    ...optionalEntry('buildReportPath', buildReportOption.values[0]),
    command,
    conflict: resolveConflictMode(args),
    create: { ...optionalEntry('configPath', createConfigOption.values[0]), choices: createChoices },
    ...optionalEntry('cwd', cwdOption.values[0]),
    dryRun,
    excludeValues: excludeOption.values,
    fix: args.includes('--fix'),
    force: args.includes('--force'),
    ...optionalEntry('frameworkValue', frameworkOption.values[0]),
    json: args.includes('--json'),
    ...optionalEntry('manifestPath', manifestOption.values[0]),
    ...optionalEntry('name', positionals[0]),
    names: positionals,
    noVerify: args.includes('--no-verify'),
    ...optionalEntry('outPath', outOption.values[0]),
    preview: args.includes('--preview'),
    ...optionalEntry('registrySource', registryOption.values[0]),
    ...optionalEntry('registryToken', registryToken),
    ...optionalEntry('reportPath', reportOption.values[0]),
    rollout: resolveConsumerRolloutTargets(positionals),
    tailwind: args.includes('--tailwind'),
    targetProvided: targetOption.present,
    ...optionalEntry('targetValue', targetOption.values[0]),
    ...optionalEntry('versionValue', versionOption.values[0])
  }
}
