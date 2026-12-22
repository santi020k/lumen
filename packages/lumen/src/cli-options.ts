import { resolveConsumerRolloutTargets } from './consumer-rollout.js'
import type { LumenCreateConfig } from './create.js'

const valueOptions = new Set([
  '--accent-hue',
  '--config',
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
  allowDirty: boolean
  apply: boolean
  command: string
  conflict: 'error' | 'merge' | 'skip'
  create: { configPath?: string; choices: Partial<Record<keyof LumenCreateConfig, string>> }
  cwd?: string
  dryRun: boolean
  excludeValues: string[]
  force: boolean
  frameworkValue?: string
  json: boolean
  manifestPath?: string
  name?: string
  /** Every positional argument after the command, such as the recipes passed to `lumen add`. */
  names: string[]
  noVerify: boolean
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
    allowDirty: args.includes('--allow-dirty'),
    apply,
    command,
    conflict: resolveConflictMode(args),
    create: { ...optionalEntry('configPath', createConfigOption.values[0]), choices: createChoices },
    ...optionalEntry('cwd', cwdOption.values[0]),
    dryRun,
    excludeValues: excludeOption.values,
    force: args.includes('--force'),
    ...optionalEntry('frameworkValue', frameworkOption.values[0]),
    json: args.includes('--json'),
    ...optionalEntry('manifestPath', manifestOption.values[0]),
    ...optionalEntry('name', positionals[0]),
    names: positionals,
    noVerify: args.includes('--no-verify'),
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
