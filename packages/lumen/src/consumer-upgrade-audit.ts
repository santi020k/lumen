import { readFile } from 'node:fs/promises'
import { basename, extname, relative, resolve, sep } from 'node:path'

import { major, satisfies, valid } from 'semver'

import { loadConsumerRelease } from './consumer-release.js'
import { bundledReleaseTarget, consumerPackageVersion, consumerReleaseVersions } from './consumer-release-versions.js'
import { type ConsumerInventory, inspectLumenConsumer } from './consumer-rollout.js'
import type { LumenDiagnosticFinding } from './integration-diagnostics.js'
import { discoverSourceFiles } from './source-parsing.js'
import { terminalLine } from './terminal-output.js'
import { findLumen6BehaviorReviews } from './v6-consumer-review.js'

interface LumenConsumerUpgradeFinding extends LumenDiagnosticFinding {
  classification: 'compatibility-failure' | 'compatibility-review' | 'adoption-opportunity'
}

export interface LumenConsumerUpgradeAudit {
  nativeTargets?: { composeVersion: string; swiftTag: string }
  findings: LumenConsumerUpgradeFinding[]
  repository: string
  targetVersion: string
}

const review = (
  file: string,
  rule: string,
  message: string,
  remediation: string,
  classification: LumenConsumerUpgradeFinding['classification'] = 'compatibility-review'
): LumenConsumerUpgradeFinding => ({ file, rule, message, remediation, severity: 'advisory', classification })

const resolutionFile = (inventory: ConsumerInventory): string =>
  inventory.references.find(item => item.source === 'lockfile')?.file ?? 'pnpm-lock.yaml'

const resolutionAdvice = (npm: boolean, umbrella: boolean, version: string): string => {
  const verify = npm ? 'npm ci' : 'pnpm install --frozen-lockfile'

  if (!umbrella) return `Update the affected dependency and verify the resulting lockfile with ${verify}.`

  const inspect = npm ? 'npm explain @santi020k/lumen' : 'pnpm why @santi020k/lumen'
  const update = npm ? 'npm update @santi020k/lumen --package-lock-only' : 'pnpm update --recursive @santi020k/lumen'

  return [
    'Refresh the transitive umbrella even if the adapters already match.',
    `Inspect the parent ranges with ${inspect}. If compatible, try ${update}.`,
    `Preserve peer and release-age policies, confirm only ${version} resolves and run ${verify}.`
  ].join(' ')
}

const resolutionFindings = (
  inventory: ConsumerInventory,
  targetVersion: string,
  packageVersions?: Readonly<Record<string, string>>
): LumenConsumerUpgradeFinding[] => {
  const findings: LumenConsumerUpgradeFinding[] = []
  const declared = new Set(
    inventory.references.filter(item => item.source !== 'lockfile').map(item => item.packageName)
  )

  const file = resolutionFile(inventory)

  for (const [name, versions] of Object.entries(inventory.resolvedVersions)) {
    const expectedVersion = consumerPackageVersion(name, targetVersion, packageVersions)

    if (versions.some(version => version !== expectedVersion)) {
      findings.push(
        review(
          file,
          'consumer-resolved-version',
          `${name} resolves ${versions.join(', ')}; target is ${expectedVersion}.`,
          resolutionAdvice(
            file === 'package-lock.json',
            name === '@santi020k/lumen' && !declared.has(name),
            expectedVersion
          ),
          'compatibility-failure'
        )
      )
    }
  }

  return findings
}

const versionFindings = (
  inventory: ConsumerInventory,
  targetVersion: string,
  packageVersions?: Readonly<Record<string, string>>
): LumenConsumerUpgradeFinding[] => {
  const findings: LumenConsumerUpgradeFinding[] = []

  for (const reference of inventory.references) {
    if (
      reference.source === 'lockfile' ||
      reference.version.startsWith('workspace:') ||
      reference.version.startsWith('catalog:')
    )
      continue

    const expectedVersion = consumerPackageVersion(reference.packageName, targetVersion, packageVersions)

    if (!satisfies(expectedVersion, reference.version)) {
      const migrations: Readonly<Partial<Record<number, string>>> = {
        4: 'npx @santi020k/lumen@5 migrate v4 --dependencies',
        5: 'npx @santi020k/lumen@6 migrate v5 --dependencies'
      }

      const migration = migrations[major(targetVersion)] ?? 'the package-manager upgrade'

      findings.push(
        review(
          reference.file,
          'consumer-package-version',
          `${reference.packageName} ${reference.version} does not include target ${expectedVersion}.`,
          `Preview ${migration}, align the adapter and companion packages, then validate the consumer.`,
          'compatibility-failure'
        )
      )
    }
  }

  findings.push(...resolutionFindings(inventory, targetVersion, packageVersions))

  for (const warning of inventory.warnings.filter(item => item.includes('has no verified resolution'))) {
    const npm = warning.includes('package-lock.json')

    findings.push(
      review(
        npm ? 'package-lock.json' : 'pnpm-lock.yaml',
        'consumer-resolution-unverified',
        warning,
        `Generate the lockfile with ${npm ? 'npm' : 'pnpm'} and rerun the audit.`,
        'compatibility-review'
      )
    )
  }

  for (const finding of inventory.integration.findings.filter(
    item => item.rule === 'framework-critical-style-coverage'
  )) {
    findings.push({ ...finding, classification: 'compatibility-review' })
  }

  // The v5 migration API still exists in Lumen 6. Only report its retirement for v7 and later.
  const upgradeRules = [
    ...(major(targetVersion) >= 6 ? ['removed-'] : []),
    ...(major(targetVersion) >= 7 ? ['moved-', 'retired-'] : [])
  ]

  if (upgradeRules.length) {
    for (const finding of inventory.integration.findings.filter(item =>
      upgradeRules.some(prefix => item.rule.startsWith(prefix))
    )) {
      findings.push({
        ...finding,
        classification: finding.severity === 'error' ? 'compatibility-failure' : 'compatibility-review'
      })
    }
  }

  return findings
}

const stylesheetExtensions = new Set(['.css', '.less', '.scss'])
const markupAndScripts = [
  '.astro',
  '.cjs',
  '.cts',
  '.htm',
  '.html',
  '.js',
  '.jsx',
  '.mdx',
  '.mjs',
  '.mts',
  '.svelte',
  '.ts',
  '.tsx',
  '.vue'
]

// Keep hand-authored public styles in scope. Only skip recognizable generated assets and Lumen copies.
const isBundledSource = (file: string, source: string): boolean => {
  const ext = extname(file)
  const name = basename(file)
  const parts = file.split(sep)

  if (
    ext === '.css' &&
    (source.startsWith('/* Generated by scripts/generate-component-css.mjs') ||
      source.startsWith('/* Generated by scripts/generate-critical-web-css.mjs') ||
      source.startsWith('/* Lumen UI\n * Standalone component CSS') ||
      source.startsWith('/*\n * Compatibility stylesheet entry for existing Astro consumers.'))
  )
    return true

  if (!['.css', '.js', '.cjs', '.mjs'].includes(ext)) return false
  if (parts.includes('_astro') || parts.includes('.open-next')) return true
  if (!parts.includes('public')) return false

  return (
    name.endsWith(`.min${ext}`) ||
    name.endsWith(`.bundle${ext}`) ||
    (['lumen.js', 'lumen.mjs', 'lumen.css'].includes(name) &&
      (source.includes('@layer lumen.components') ||
        (source.includes('data-ui-') && source.includes('ui:theme-change'))))
  )
}

const sourceFindings = (file: string, source: string, targetVersion: string): LumenConsumerUpgradeFinding[] => {
  const findings: LumenConsumerUpgradeFinding[] = []

  if (file.endsWith('.patch') && (file.includes('lumen') || source.includes('@santi020k/lumen'))) {
    // The old React package lacked this CSS export. Never remove a patch automatically:
    // it may also contain other changes the application still needs.
    const workspacePanel =
      major(targetVersion) >= 7 &&
      source.split('\n').some(line => line.startsWith('+') && line.includes('"./styles/workspace-panel.css"'))

    findings.push(
      review(
        file,
        'consumer-package-patch',
        'A local Lumen package patch needs migration review.',
        workspacePanel
          ? 'Lumen React 7 exports styles/workspace-panel.css. Review the remaining hunks and try the unpatched package at narrow and wide rail widths.'
          : 'Compare each patch with the target implementation. Chart padding/axis fixes may already be upstream; remove only after equivalent behavior and mobile/desktop visuals pass.'
      )
    )
  }

  if (
    (file.endsWith('.yaml') || file.endsWith('.json')) &&
    source.includes('patchedDependencies') &&
    source.includes('@santi020k/lumen')
  ) {
    findings.push(
      review(
        file,
        'consumer-patch-configuration',
        'Lumen dependencies and package patch configuration coexist in this file.',
        'Inspect the exact patched dependency keys and patch paths before upgrading; this signal alone does not establish that every Lumen dependency is patched.'
      )
    )
  }

  if (stylesheetExtensions.has(extname(file)) && source.includes('.ui-')) {
    findings.push(
      review(
        file,
        'consumer-css-review',
        'CSS references Lumen component classes.',
        'Check selectors against the public styling contract. Keep supported customization; review chart axes, hidden states, button children, record layouts and overlay offsets against target behavior.'
      )
    )
  }

  return findings
}

const webAdapters = new Set(['@santi020k/lumen-astro', '@santi020k/lumen-react', '@santi020k/lumen-elements'])

/** The lowest installed web adapter major, or Infinity when the lockfile names none. */
const installedWebMajor = (inventory: ConsumerInventory): number => {
  let minimum = Number.POSITIVE_INFINITY

  for (const reference of inventory.references) {
    if (reference.source === 'lockfile' && webAdapters.has(reference.packageName) && valid(reference.version)) {
      minimum = Math.min(minimum, major(reference.version))
    }
  }

  return minimum
}

const migrationHistoryFindings = (
  inventory: ConsumerInventory,
  targetVersion: string
): LumenConsumerUpgradeFinding[] => {
  const reviews: LumenConsumerUpgradeFinding[] = []
  const fromMajor = installedWebMajor(inventory)

  // Every guide remains; the automated v2 to v4 migrations need the Lumen 5 CLI and v5 the Lumen 6 CLI.
  for (const nextMajor of [2, 3, 4, 5, 6, 7]) {
    if (fromMajor >= nextMajor || nextMajor > major(targetVersion)) continue

    reviews.push(
      review(
        resolutionFile(inventory),
        'migration-history-review',
        `Review the v${nextMajor - 1} to v${nextMajor} contract when upgrading this consumer.`,
        `https://github.com/santi020k/lumen/blob/main/docs/migrating-v${nextMajor - 1}-to-v${nextMajor}.md`,
        'compatibility-review'
      )
    )
  }

  return reviews
}

const inspectConsumerSource = async (
  root: string,
  reviewV6: boolean,
  targetVersion: string
): Promise<LumenConsumerUpgradeFinding[]> => {
  const findings: LumenConsumerUpgradeFinding[] = []

  const files = await discoverSourceFiles(
    root,
    new Set([...stylesheetExtensions, '.patch', '.yaml', '.json', ...(reviewV6 ? markupAndScripts : [])])
  )

  for (const path of files) {
    const file = relative(root, path)
    const source = await readFile(path, 'utf8')

    if (isBundledSource(file, source)) continue

    findings.push(...sourceFindings(file, source, targetVersion))

    if (reviewV6 && !['.patch', '.yaml', '.json'].includes(extname(file))) {
      findings.push(
        ...findLumen6BehaviorReviews(source, file).map(finding => ({
          ...finding,
          classification: 'compatibility-review' as const
        }))
      )
    }
  }

  return findings
}

/** The audit with the inventory and package targets it used, for previews built on the same scan. */
export interface LumenConsumerUpgradeDetails {
  audit: LumenConsumerUpgradeAudit
  inventory: ConsumerInventory
  packageVersions?: Readonly<Record<string, string>>
}

/** Advisory inventory only: patches and product CSS are never deleted or rewritten. */
export const inspectLumenConsumerUpgrade = async (
  repository: string,
  requestedVersion?: string,
  manifestPath?: string
): Promise<LumenConsumerUpgradeAudit> =>
  (await inspectLumenConsumerUpgradeDetails(repository, requestedVersion, manifestPath)).audit

export const inspectLumenConsumerUpgradeDetails = async (
  repository: string,
  requestedVersion?: string,
  manifestPath?: string
): Promise<LumenConsumerUpgradeDetails> => {
  const release = await loadConsumerRelease(requestedVersion, manifestPath)
  const targetVersion = requestedVersion ?? release?.version ?? (await bundledReleaseTarget())

  if (!valid(targetVersion)) throw new Error('Consumer audit requires an exact semantic target version.')

  const root = resolve(repository)
  const inventory = await inspectLumenConsumer(root, targetVersion, release)
  const versions = inventory.packageTargets ?? (await consumerReleaseVersions(targetVersion))
  const findings = versionFindings(inventory, targetVersion, versions)
  // Lumen 6 behavior reviews apply to any upgrade that crosses into Lumen 6.
  const reviewV6 = major(targetVersion) === 6 || (major(targetVersion) > 6 && installedWebMajor(inventory) < 6)

  findings.push(...migrationHistoryFindings(inventory, targetVersion))

  findings.push(...(await inspectConsumerSource(root, reviewV6, targetVersion)))

  return {
    audit: {
      findings,
      ...(release ? { nativeTargets: { composeVersion: release.composeVersion, swiftTag: release.swiftTag } } : {}),
      repository: root,
      targetVersion
    },
    inventory,
    ...(versions ? { packageVersions: versions } : {})
  }
}

const auditSummary = (report: LumenConsumerUpgradeAudit): string => {
  if (report.findings.length) return 'These are review signals, not permission to remove consumer code.'

  if (major(report.targetVersion) >= 6) {
    return 'No package-version, patch, CSS or supported component review signals found. Dynamic values and application behavior still need manual review.'
  }

  return 'No package-version, patch or CSS review signals found.'
}

export const formatLumenConsumerUpgradeAudit = (report: LumenConsumerUpgradeAudit): string =>
  [
    `Consumer upgrade review for ${report.targetVersion}: ${terminalLine(report.repository)}`,
    ...(report.nativeTargets
      ? [`Native targets: Swift ${report.nativeTargets.swiftTag}, Compose ${report.nativeTargets.composeVersion}`]
      : []),
    ...report.findings.map(
      item =>
        `${terminalLine(item.file)} [${item.classification}: ${item.rule}] ${terminalLine(item.message)}\n  ${terminalLine(item.remediation)}`
    ),
    auditSummary(report)
  ].join('\n')
