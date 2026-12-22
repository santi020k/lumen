import type * as FileSystem from 'node:fs/promises'
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { major } from 'semver'
import { describe, expect, test as it, vi } from 'vitest'

import { bundledReleaseTarget } from './consumer-release-versions.js'
import { runConsumerRollout } from './consumer-rollout.js'
import { formatLumenConsumerUpgradeAudit, inspectLumenConsumerUpgrade } from './consumer-upgrade-audit.js'

// Stands in for the bundled release manifest, so a test can target a release this checkout hasn't
// published yet.
const bundledManifest = vi.hoisted(() => ({ source: undefined as string | undefined }))

vi.mock('node:fs/promises', async original => {
  const actual = await original<typeof FileSystem>()

  return {
    ...actual,
    readFile: (...args: Parameters<typeof FileSystem.readFile>) => {
      if (
        args[0] instanceof URL &&
        args[0].pathname.endsWith('/lumen/release-manifest.json') &&
        bundledManifest.source !== undefined
      )
        return Promise.resolve(bundledManifest.source)

      return actual.readFile(...args)
    }
  }
})

describe('consumer upgrade review signals', () => {
  it('treats retired migration bindings as failures only when targeting v7 or later', async () => {
    const root = await mkdtemp(join(tmpdir(), 'lumen-retired-migrations-'))
    const source = [
      "import { formatLumenVersionMigration as format } from '@santi020k/lumen'",
      "export type { LumenVersionSourceMigration } from '@santi020k/lumen'"
    ].join('\n')

    try {
      await writeFile(join(root, 'package.json'), JSON.stringify({ dependencies: { '@santi020k/lumen': '6.1.0' } }))
      await writeFile(join(root, 'legacy.ts'), source)
      const v6 = await inspectLumenConsumerUpgrade(root, '6.0.0')
      const current = await inspectLumenConsumerUpgrade(root)

      expect(v6.findings.some(item => item.rule === 'retired-migration-export')).toBe(false)
      const retired = current.findings.filter(item => item.rule === 'retired-migration-export')

      expect(retired).toHaveLength(2)
      for (const item of retired) {
        expect(item).toMatchObject({ classification: 'compatibility-failure', file: 'legacy.ts', severity: 'error' })
      }
      expect(await readFile(join(root, 'legacy.ts'), 'utf8')).toBe(source)
    } finally {
      await rm(root, { force: true, recursive: true })
    }
  })

  it('identifies the old workspace panel export patch only for v7 and keeps it intact', async () => {
    const root = await mkdtemp(join(tmpdir(), 'lumen-workspace-panel-'))
    const patch = '+    "./styles/workspace-panel.css": "./styles/workspace-panel.css",'
    try {
      await writeFile(
        join(root, 'package.json'),
        JSON.stringify({ dependencies: { '@santi020k/lumen-react': '6.1.0' } })
      )
      await writeFile(join(root, 'lumen-react.patch'), patch)
      for (const target of ['6.0.0', '7.0.0']) {
        const report = await inspectLumenConsumerUpgrade(root, target)
        const finding = report.findings.find(item => item.rule === 'consumer-package-patch')
        expect(finding?.remediation.includes('styles/workspace-panel.css')).toBe(target === '7.0.0')
      }
      expect(await readFile(join(root, 'lumen-react.patch'), 'utf8')).toBe(patch)
    } finally {
      await rm(root, { force: true, recursive: true })
    }
  })

  it('includes v6 behavior guidance and removal diagnostics without changing files or historical reviews', async () => {
    const root = await mkdtemp(join(tmpdir(), 'lumen-v6-upgrade-audit-'))
    const manifest = JSON.stringify({ dependencies: { '@santi020k/lumen-react': '^5.4.0' } })
    const source = [
      'import { Select as Choice, DataTable, Popconfirm, Stat } from "@santi020k/lumen-react"',
      'import "@santi020k/lumen-react/styles/themes/field.css"',
      'export const View = () => <main data-lumen-preset="field"><Choice options={[]} /></main>'
    ].join('\n')
    const stylesheet = '@import "@santi020k/lumen-react/styles/themes/clay.css";\n.ui-toggle--pressed { color: red }'

    try {
      await writeFile(join(root, 'package.json'), manifest)
      await writeFile(join(root, 'view.tsx'), source)
      await writeFile(join(root, 'theme.css'), stylesheet)

      const report = await inspectLumenConsumerUpgrade(root, '6.0.0')
      const rules = report.findings.map(finding => finding.rule)

      expect(rules).toEqual(
        expect.arrayContaining([
          'v6-select-submission-review',
          'v6-datatable-selection-review',
          'v6-popconfirm-callback-review',
          'v6-chart-tone-review',
          'removed-theme-import',
          'removed-theme-preset',
          'v6-removed-toggle-pressed-class'
        ])
      )
      expect(report.findings.find(finding => finding.rule === 'v6-removed-toggle-pressed-class')).toMatchObject({
        classification: 'compatibility-review',
        file: 'theme.css'
      })
      expect(report.findings.find(finding => finding.rule === 'removed-theme-import')).toMatchObject({
        classification: 'compatibility-failure',
        severity: 'error'
      })
      expect(report.findings.find(finding => finding.rule === 'v6-select-submission-review')).toMatchObject({
        classification: 'compatibility-review',
        severity: 'advisory',
        file: 'view.tsx'
      })
      expect(formatLumenConsumerUpgradeAudit(report)).toContain('Verify: Submit without a selection')
      expect(JSON.stringify(report)).toContain('lumenPaletteStarters.field.seeds')

      const historical = await inspectLumenConsumerUpgrade(root, '4.0.0')

      expect(
        historical.findings.some(finding => finding.rule.startsWith('v6-') || finding.rule.startsWith('removed-'))
      ).toBe(false)
      expect(await readFile(join(root, 'package.json'), 'utf8')).toBe(manifest)
      expect(await readFile(join(root, 'view.tsx'), 'utf8')).toBe(source)
      expect(await readFile(join(root, 'theme.css'), 'utf8')).toBe(stylesheet)
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  })

  it('reports installed versions, patches and selectors without modifying consumer files', async () => {
    const root = await mkdtemp(join(tmpdir(), 'lumen-upgrade-audit-'))

    try {
      await mkdir(join(root, 'patches'))
      await mkdir(join(root, 'node_modules'))

      const manifest = JSON.stringify({
        packageManager: 'pnpm@12.8.1',
        dependencies: { '@santi020k/lumen-react': '^2.1.0', '@santi020k/lumen-core': 'catalog:' }
      })

      await writeFile(join(root, 'package.json'), manifest)
      await writeFile(join(root, 'pnpm-lock.yaml'), "packages:\n  '@santi020k/lumen-react@2.1.0': {}")
      await writeFile(
        join(root, 'pnpm-workspace.yaml'),
        'catalog:\n  "@santi020k/lumen-core": 3.0.0\npatchedDependencies:\n  "@santi020k/lumen-react@2.1.0": patches/lumen.patch\n'
      )
      await writeFile(join(root, 'patches/lumen.patch'), 'diff --git a/dist/chart.js b/dist/chart.js')
      await writeFile(join(root, 'styles.css'), '.ui-line-chart { padding: 0 }')
      await writeFile(join(root, 'node_modules/ignored.css'), '.ui-button { color: red }')
      await symlink(join(root, 'styles.css'), join(root, 'linked.css'))

      const report = await inspectLumenConsumerUpgrade(root)
      const bundledTarget = await bundledReleaseTarget()

      expect(report.targetVersion).toBe(bundledTarget)
      expect(
        report.findings.filter(item => item.rule === 'migration-history-review').map(item => item.remediation)
      ).toEqual(
        [3, 4, 5, 6, 7]
          .filter(nextMajor => nextMajor <= major(bundledTarget))
          .map(
            nextMajor =>
              `https://github.com/santi020k/lumen/blob/main/docs/migrating-v${nextMajor - 1}-to-v${nextMajor}.md`
          )
      )
      const historical = await inspectLumenConsumerUpgrade(root, '4.0.0')

      expect(
        historical.findings.filter(item => item.rule === 'migration-history-review').map(item => item.remediation)
      ).toEqual([
        'https://github.com/santi020k/lumen/blob/main/docs/migrating-v2-to-v3.md',
        'https://github.com/santi020k/lumen/blob/main/docs/migrating-v3-to-v4.md'
      ])
      expect(report.findings.map(item => item.rule)).toContain('consumer-package-version')
      expect(report.findings.map(item => item.rule)).toContain('consumer-resolved-version')
      expect(report.findings.map(item => item.rule)).toContain('consumer-patch-configuration')
      expect(report.findings.filter(item => item.rule === 'consumer-package-patch')).toHaveLength(1)
      expect(report.findings.filter(item => item.rule === 'consumer-css-review')).toHaveLength(1)
      expect(await readFile(join(root, 'package.json'), 'utf8')).toBe(manifest)
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  })

  it('reports moved Lumen 7 phone imports and reviews Lumen 6 behavior only for consumers below 6', async () => {
    const root = await mkdtemp(join(tmpdir(), 'lumen-v7-upgrade-audit-'))
    const packages = {
      '@santi020k/lumen': { version: '7.0.0' },
      '@santi020k/lumen-core': { version: '7.0.0' },
      '@santi020k/lumen-react': { version: '7.0.0' }
    }

    // External manifests serve only targets before v5, so 7.0.0 comes from the bundled manifest.
    bundledManifest.source = JSON.stringify({
      release: {
        compose: { version: '7.0.0' },
        npm: { packages },
        swift: { tag: 'v7.0.0' },
        version: '7.0.0'
      }
    })

    try {
      await writeFile(
        join(root, 'package.json'),
        JSON.stringify({ dependencies: { '@santi020k/lumen-react': '^6.2.0' }, packageManager: 'pnpm@12.8.1' })
      )
      await writeFile(join(root, 'pnpm-lock.yaml'), "packages:\n  '@santi020k/lumen-react@6.2.0': {}\n")
      await writeFile(
        join(root, 'view.tsx'),
        [
          "import { formatLumenPhoneNumber } from '@santi020k/lumen-core'",
          "import { Select } from '@santi020k/lumen-react'",
          'export const View = () => <Select options={[]} />'
        ].join('\n')
      )

      const report = await inspectLumenConsumerUpgrade(root, '7.0.0')

      expect(report.findings.find(finding => finding.rule === 'moved-phone-export')).toMatchObject({
        classification: 'compatibility-failure',
        file: 'view.tsx'
      })
      expect(
        report.findings.filter(item => item.rule === 'migration-history-review').map(item => item.remediation)
      ).toEqual(['https://github.com/santi020k/lumen/blob/main/docs/migrating-v6-to-v7.md'])
      expect(report.findings.some(finding => finding.rule.startsWith('v6-'))).toBe(false)

      await writeFile(join(root, 'pnpm-lock.yaml'), "packages:\n  '@santi020k/lumen-react@5.4.0': {}\n")

      const fromV5 = await inspectLumenConsumerUpgrade(root, '7.0.0')

      expect(fromV5.findings.map(finding => finding.rule)).toContain('v6-select-submission-review')
      expect(
        fromV5.findings.filter(item => item.rule === 'migration-history-review').map(item => item.remediation)
      ).toEqual([
        'https://github.com/santi020k/lumen/blob/main/docs/migrating-v5-to-v6.md',
        'https://github.com/santi020k/lumen/blob/main/docs/migrating-v6-to-v7.md'
      ])
    } finally {
      bundledManifest.source = undefined

      await rm(root, { recursive: true, force: true })
    }
  })

  it('checks authored styles, markup and scripts without treating generated bundles as overrides', async () => {
    const root = await mkdtemp(join(tmpdir(), 'lumen-audit-source-'))

    try {
      await mkdir(join(root, 'public'))
      await writeFile(join(root, 'package.json'), '{}')
      const styles = [join('public', 'local.css'), 'app.less', 'theme.scss']
      const scripts = ['guide.mdx', 'item.vue', 'field.svelte', 'setup.cjs', 'entry.mts', 'app.cts']

      for (const file of styles) await writeFile(join(root, file), '/* "theme-change" */ .ui-toggle--pressed {}')
      for (const file of scripts) await writeFile(join(root, file), '<lumen-theme-toggle></lumen-theme-toggle>')

      await writeFile(join(root, 'public', 'app.bundle.js'), 'button.classList.contains("ui-button--disabled")')
      await writeFile(join(root, 'public', 'lumen.css'), '@layer lumen.components { .ui-toggle--pressed {} }')
      await writeFile(
        join(root, 'critical.css'),
        '/* Generated by scripts/generate-critical-web-css.mjs. */\n.ui-toggle--pressed {}'
      )

      const report = await inspectLumenConsumerUpgrade(root, '6.0.0')
      const files = (rule: string) => report.findings.filter(item => item.rule === rule).map(item => item.file)

      expect(files('consumer-css-review')).toEqual(styles.sort())
      expect(files('v6-removed-toggle-pressed-class')).toEqual(files('consumer-css-review'))
      expect(files('v6-theme-toggle-storage-review')).toEqual(scripts.sort())
      expect(files('v6-button-disabled-class-review')).toEqual([])
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  })

  it('reports a second, stale npm umbrella without touching the lockfile or adding a dependency', async () => {
    const root = await mkdtemp(join(tmpdir(), 'lumen-npm-audit-'))

    try {
      const metadata = JSON.stringify({
        dependencies: { '@santi020k/lumen-react': '6.0.0' },
        packageManager: 'npm@11.0.0'
      })
      const lock = JSON.stringify({
        lockfileVersion: 3,
        packages: {
          'node_modules/@santi020k/lumen-react': { version: '6.0.0' },
          'node_modules/@santi020k/lumen': { version: '6.0.0' },
          'node_modules/other/node_modules/@santi020k/lumen': { version: '5.2.0' },
          'node_modules/@santi020k/lumen-core': { link: true, resolved: 'packages/core' }
        }
      })

      await writeFile(join(root, 'package.json'), metadata)
      await writeFile(join(root, 'package-lock.json'), lock)
      await writeFile(join(root, 'pnpm-lock.yaml'), "packages:\n  '@santi020k/lumen@4.0.0': {}\n")
      const report = await inspectLumenConsumerUpgrade(root, '6.0.0')

      const resolved = report.findings.filter(item => item.rule === 'consumer-resolved-version')
      expect(resolved).toHaveLength(1)
      expect(resolved[0]?.file).toBe('package-lock.json')
      expect(resolved[0]?.message).toContain('5.2.0, 6.0.0')
      expect(resolved[0]?.remediation).toContain('npm update @santi020k/lumen --package-lock-only')
      expect(await readFile(join(root, 'package-lock.json'), 'utf8')).toBe(lock)
      expect(await readFile(join(root, 'package.json'), 'utf8')).toBe(metadata)
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  })

  it('uses independent targets and detects a stale shared umbrella in a pnpm graph', async () => {
    const root = await mkdtemp(join(tmpdir(), 'lumen-release-audit-'))

    try {
      const manifestPath = join(root, 'release-manifest.json')
      const packages = {
        '@santi020k/lumen': { version: '4.2.0' },
        '@santi020k/lumen-astro': { version: '4.1.0' },
        '@santi020k/lumen-core': { version: '4.1.0' },
        '@santi020k/lumen-react': { version: '4.1.0' },
        '@santi020k/lumen-react-native': { version: '4.0.1' }
      }

      await writeFile(
        manifestPath,
        JSON.stringify({
          release: {
            compose: { version: '4.0.0' },
            npm: { packages },
            swift: { tag: 'v4.2.0' },
            version: '4.2.0'
          }
        })
      )
      await expect(inspectLumenConsumerUpgrade(root, '5.0.0', manifestPath)).rejects.toThrow('before v5')
      await expect(runConsumerRollout({ manifestPath, repositories: [root], targetVersion: '5.0.0' })).rejects.toThrow(
        'before v5'
      )
      await expect(inspectLumenConsumerUpgrade(root, '4.3.0', manifestPath)).rejects.toThrow('must match')
      const consumerManifest = JSON.stringify({
        dependencies: {
          '@santi020k/lumen-astro': 'catalog:web',
          '@santi020k/lumen-react': '^4.1.0',
          '@santi020k/lumen-react-native': '4.0.1'
        },
        packageManager: 'pnpm@12.8.1'
      })

      await writeFile(join(root, 'package.json'), consumerManifest)
      await writeFile(join(root, 'pnpm-workspace.yaml'), 'catalogs:\n  web:\n    "@santi020k/lumen-astro": ^4.1.0\n')
      const lockPath = join(root, 'pnpm-lock.yaml')
      const lock = `lockfileVersion: '9.0'\npackages:\n${Object.entries(packages)
        .map(([name, { version }]) => `  '${name}@${version}': {}\n`)
        .join('')}`

      await writeFile(lockPath, lock.replace('lumen@4.2.0', 'lumen@4.1.0'))
      const stale = await inspectLumenConsumerUpgrade(root, '4.2.0', manifestPath)

      expect(stale.findings).toEqual([
        expect.objectContaining({
          rule: 'consumer-resolved-version'
        })
      ])

      expect(stale.findings[0]?.remediation).toContain('Refresh the transitive umbrella')
      expect(stale.findings[0]?.remediation).toContain('pnpm update --recursive @santi020k/lumen')
      expect(stale.findings[0]?.remediation).toContain('pnpm install --frozen-lockfile')

      await writeFile(lockPath, lock)
      const report = await runConsumerRollout({ manifestPath, repositories: [root], targetVersion: '4.2.0' })

      expect(report.repositories[0]?.warnings).toEqual([])
      expect(report.nativeTargets).toEqual({ composeVersion: '4.0.0', swiftTag: 'v4.2.0' })
      expect((await inspectLumenConsumerUpgrade(root, '4.2.0', manifestPath)).findings).toEqual([])

      await writeFile(lockPath, lock.replace('lumen@4.2.0', 'lumen@4.3.0'))
      await expect(
        runConsumerRollout({ apply: true, manifestPath, repositories: [root], targetVersion: '4.2.0' })
      ).rejects.toThrow('would downgrade @santi020k/lumen')
      expect(await readFile(join(root, 'package.json'), 'utf8')).toBe(consumerManifest)
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  })

  it('accepts target-compatible ranges and rejects an invalid target', async () => {
    const root = await mkdtemp(join(tmpdir(), 'lumen-upgrade-audit-'))

    try {
      await writeFile(
        join(root, 'package.json'),
        JSON.stringify({ dependencies: { '@santi020k/lumen-react': '^4.0.0' } })
      )

      expect((await inspectLumenConsumerUpgrade(root, '4.0.0')).findings).toEqual([])
      expect((await inspectLumenConsumerUpgrade(root)).targetVersion).toBe(await bundledReleaseTarget())

      await expect(inspectLumenConsumerUpgrade(root, 'latest')).rejects.toThrow('exact semantic')
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  })
})
