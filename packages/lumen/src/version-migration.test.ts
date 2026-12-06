import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, test as it } from 'vitest'

import { bundledV5ReleaseVersions } from './consumer-release-versions.js'
import { assertLumenMigrationVersion, formatLumenVersionMigration, migrateLumenVersion } from './version-migration.js'

describe('v5 version migration', () => {
  it.each(['v2', 'v3', 'v4'])('points programmatic %s callers to the Lumen 5 CLI', version => {
    expect(() => {
      assertLumenMigrationVersion(version)
    }).toThrow(`npx @santi020k/lumen@5 migrate ${version} --dry-run`)
  })

  it('rejects a v6 migration with the doctor and audit path', () => {
    expect(() => {
      assertLumenMigrationVersion('v6')
    }).toThrow('lumen doctor and lumen audit-consumer . --version 6.0.0')
    expect(() => {
      assertLumenMigrationVersion('v5')
    }).not.toThrow()
  })

  it('inventories bundled v5 dependencies without mutating the project', async () => {
    const root = await mkdtemp(join(tmpdir(), 'lumen-version-dependencies-'))
    const manifest = JSON.stringify({
      name: 'migration-fixture',
      packageManager: 'pnpm@12.8.1',
      dependencies: { '@santi020k/lumen-react': '^4.0.0' }
    })

    try {
      await writeFile(join(root, 'package.json'), manifest)
      const report = await migrateLumenVersion({ cwd: root, dependencies: true, version: 'v5' })

      expect(report.dependencies?.mode).toBe('inventory')
      expect(report.dependencies?.targetVersion).toBe((await bundledV5ReleaseVersions())['@santi020k/lumen'])
      expect(report.dependencies?.repositories[0]?.references).toContainEqual(
        expect.objectContaining({ packageName: '@santi020k/lumen-react' })
      )
      expect(await readFile(join(root, 'package.json'), 'utf8')).toBe(manifest)
    } finally {
      await rm(root, { force: true, recursive: true })
    }
  })

  it('scans sources without rewriting them and ignores the retired v4 ledger', async () => {
    const root = await mkdtemp(join(tmpdir(), 'lumen-version-scan-'))
    const source = '<lumen-stack gap="md"><lumen-select size="sm"></lumen-select></lumen-stack>'

    try {
      await writeFile(join(root, 'page.html'), source)
      await mkdir(join(root, '.lumen'))
      await writeFile(join(root, '.lumen', 'migrations-v4.json'), '["invalid"]')
      const report = await migrateLumenVersion({ apply: true, cwd: root, version: 'v5' })

      expect(report).toMatchObject({ changedFiles: [], changes: [], filesScanned: 1, manualReview: [], version: 'v5' })
      expect(report.consumerAudit).toBeUndefined()
      expect(await readFile(join(root, 'page.html'), 'utf8')).toBe(source)
      expect(await readFile(join(root, '.lumen', 'migrations-v4.json'), 'utf8')).toBe('["invalid"]')

      const formatted = formatLumenVersionMigration(report)

      expect(formatted).toContain('Lumen v5 migration apply')
      expect(formatted).toContain('no automatic source rewrites')
      expect(formatted).not.toContain('--apply to write')
    } finally {
      await rm(root, { force: true, recursive: true })
    }
  })

  it('does not follow source symlinks outside the consumer directory', async () => {
    const root = await mkdtemp(join(tmpdir(), 'lumen-version-symlink-'))
    const external = await mkdtemp(join(tmpdir(), 'lumen-version-external-'))
    const source = '<lumen-stack gap="md"></lumen-stack>'

    try {
      await writeFile(join(external, 'external.html'), source)
      await symlink(external, join(root, 'linked'))
      expect((await migrateLumenVersion({ apply: true, cwd: root, version: 'v5' })).filesScanned).toBe(0)
      expect(await readFile(join(external, 'external.html'), 'utf8')).toBe(source)
    } finally {
      await rm(root, { force: true, recursive: true })
      await rm(external, { force: true, recursive: true })
    }
  })

  it('rejects a --cwd that is not a directory', async () => {
    const root = await mkdtemp(join(tmpdir(), 'lumen-version-file-'))

    try {
      await writeFile(join(root, 'file.txt'), 'x')
      await expect(migrateLumenVersion({ cwd: join(root, 'file.txt'), version: 'v5' })).rejects.toThrow(
        'project directory'
      )
    } finally {
      await rm(root, { force: true, recursive: true })
    }
  })
})
