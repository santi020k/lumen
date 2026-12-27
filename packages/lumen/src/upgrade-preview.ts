import { readFile } from 'node:fs/promises'
import { resolve, sep } from 'node:path'

import { satisfies, validRange } from 'semver'

import { consumerPackageVersion } from './consumer-release-versions.js'
import type { ConsumerReference } from './consumer-rollout.js'
import { inspectLumenConsumerUpgradeDetails, type LumenConsumerUpgradeAudit } from './consumer-upgrade-audit.js'
import { terminalLine } from './terminal-output.js'

export interface LumenUpgradePackageChange {
  file: string
  packageName: string
  from: string
  to: string
  /** One-based line in the file, when the declaration was found on a single line. */
  line?: number
  before?: string
  after?: string
}

export interface LumenUpgradeSourceStep {
  file: string
  rule: string
  message: string
  remediation: string
  blocking: boolean
}

export interface LumenUpgradePreview {
  repository: string
  targetVersion: string
  packages: LumenUpgradePackageChange[]
  source: LumenUpgradeSourceStep[]
  reviews: LumenUpgradeSourceStep[]
  /** Commands to run after reading the preview. The preview itself never writes files. */
  next: string[]
}

/** Keeps the author's range style: ^, ~, >= or an exact pin. */
export const nextRange = (current: string, version: string): string => {
  const trimmed = current.trim()

  for (const prefix of ['>=', '^', '~']) {
    if (trimmed.startsWith(prefix)) return `${prefix}${version}`
  }

  return version
}

const isInside = (root: string, path: string): boolean => path === root || path.startsWith(`${root}${sep}`)

const locate = async (
  root: string,
  reference: ConsumerReference,
  to: string
): Promise<Pick<LumenUpgradePackageChange, 'after' | 'before' | 'line'>> => {
  const path = resolve(root, reference.file)

  if (!isInside(root, path)) return {}

  let source: string

  try {
    source = await readFile(path, 'utf8')
  } catch {
    return {}
  }

  const lines = source.split(/\r?\n/u)

  for (const [index, line] of lines.entries()) {
    const nameAt = line.indexOf(reference.packageName)

    if (nameAt < 0) continue

    const versionAt = line.indexOf(reference.version, nameAt + reference.packageName.length)

    if (versionAt < 0) continue

    return {
      after: `${line.slice(0, versionAt)}${to}${line.slice(versionAt + reference.version.length)}`,
      before: line,
      line: index + 1
    }
  }

  return {}
}

const needsChange = (range: string, version: string): boolean => {
  if (range.startsWith('workspace:') || range.startsWith('catalog:')) return false

  // Leave Git, file and tag references alone; the audit lists them for review.
  if (!validRange(range)) return false

  return !satisfies(version, range)
}

const sourceRules = ['moved-', 'removed-', 'retired-']

const toStep = (item: LumenConsumerUpgradeAudit['findings'][number]): LumenUpgradeSourceStep => ({
  blocking: item.classification === 'compatibility-failure',
  file: item.file,
  message: item.message,
  remediation: item.remediation,
  rule: item.rule
})

/**
 * Previews an upgrade without writing: the exact dependency lines that change, the source imports and
 * markup that the target moves or removes, and the commands that apply and verify the upgrade.
 */
export const previewLumenUpgrade = async (
  repository: string,
  requestedVersion?: string,
  manifestPath?: string
): Promise<LumenUpgradePreview> => {
  const { audit, inventory, packageVersions } = await inspectLumenConsumerUpgradeDetails(
    repository,
    requestedVersion,
    manifestPath
  )

  const root = audit.repository
  const packages: LumenUpgradePackageChange[] = []

  for (const reference of inventory.references) {
    if (reference.source === 'lockfile') continue

    const expected = consumerPackageVersion(reference.packageName, audit.targetVersion, packageVersions)

    if (!needsChange(reference.version, expected)) continue

    const to = nextRange(reference.version, expected)

    packages.push({
      file: reference.file,
      from: reference.version,
      packageName: reference.packageName,
      to,
      ...(await locate(root, reference, to))
    })
  }

  const source = audit.findings.filter(item => sourceRules.some(prefix => item.rule.startsWith(prefix))).map(toStep)

  const reviews = audit.findings
    .filter(item => !sourceRules.some(prefix => item.rule.startsWith(prefix)))
    .filter(item => item.rule !== 'consumer-package-version')
    .map(toStep)

  const target = audit.targetVersion

  return {
    next: [
      ...(packages.length ? [`lumen rollout ${target} ${root} --apply`] : []),
      'lumen doctor --fix --dry-run',
      `lumen audit-consumer --version ${target}`
    ],
    packages,
    repository: root,
    reviews,
    source,
    targetVersion: target
  }
}

export const formatLumenUpgradePreview = (preview: LumenUpgradePreview): string => {
  const packageLines = preview.packages.flatMap(change =>
    change.line === undefined || change.before === undefined || change.after === undefined
      ? [`${change.file}: ${change.packageName} ${change.from} -> ${change.to}`]
      : [
          `--- ${change.file}`,
          `+++ ${change.file}`,
          `@@ line ${change.line} @@`,
          `-${change.before}`,
          `+${change.after}`
        ]
  )

  const stepLines = (steps: readonly LumenUpgradeSourceStep[]) =>
    steps.flatMap(step => [
      `${step.blocking ? '[required]' : '[review]'} ${step.file} ${step.rule}: ${step.message}`,
      `  ${step.remediation}`
    ])

  return [
    `Upgrade preview to ${preview.targetVersion} for ${preview.repository}. No files were changed.`,
    '',
    'Dependencies:',
    ...(packageLines.length ? packageLines : ['  Every declared Lumen range already includes the target.']),
    '',
    'Source changes:',
    ...(preview.source.length ? stepLines(preview.source) : ['  No moved, removed or retired APIs found.']),
    ...(preview.reviews.length ? ['', 'Reviews:', ...stepLines(preview.reviews)] : []),
    '',
    'Next:',
    ...preview.next.map((command, index) => `  ${index + 1}. ${command}`)
  ]
    .map(terminalLine)
    .join('\n')
}
