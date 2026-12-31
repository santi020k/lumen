import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, test as it } from 'vitest'

import { formatLumenUpgradePreview, nextRange, previewLumenUpgrade } from './upgrade-preview.js'

describe('nextRange', () => {
  it.each([
    ['^6.2.0', '7.0.0', '^7.0.0'],
    ['~6.2.0', '7.0.0', '~7.0.0'],
    ['>=6.0.0', '7.0.0', '>=7.0.0'],
    ['6.2.0', '7.0.0', '7.0.0'],
    [' ^6.2.0 ', '7.0.0', '^7.0.0']
  ])('keeps the range style of %s', (current, version, expected) => {
    expect(nextRange(current, version)).toBe(expected)
  })
})

describe('lumen upgrade --preview', () => {
  it('shows the exact dependency line and the moved imports without writing', async () => {
    const root = await mkdtemp(join(tmpdir(), 'lumen-upgrade-preview-'))
    const manifest = `${JSON.stringify(
      { name: 'consumer', private: true, dependencies: { '@santi020k/lumen': '^6.1.0' } },
      undefined,
      2
    )}\n`
    const source =
      "import { formatLumenVersionMigration } from '@santi020k/lumen'\nexport { formatLumenVersionMigration }\n"

    try {
      await writeFile(join(root, 'package.json'), manifest)
      await writeFile(join(root, 'legacy.ts'), source)

      const preview = await previewLumenUpgrade(root, '7.0.0')

      expect(preview.targetVersion).toBe('7.0.0')
      expect(preview.packages).toHaveLength(1)
      expect(preview.packages[0]).toMatchObject({
        before: '    "@santi020k/lumen": "^6.1.0"',
        file: 'package.json',
        from: '^6.1.0',
        line: 5,
        packageName: '@santi020k/lumen'
      })
      expect(preview.packages[0]?.after).toMatch(/"@santi020k\/lumen": "\^7\./u)
      expect(preview.source).toEqual(
        expect.arrayContaining([expect.objectContaining({ blocking: true, rule: 'retired-migration-export' })])
      )
      expect(preview.next).toContain('lumen doctor --fix --dry-run')
      expect(preview.next[0]).toMatch(/^lumen rollout 7\.0\.0 .+ --apply$/u)

      const text = formatLumenUpgradePreview(preview)

      expect(text).toContain('No files were changed.')
      expect(text).toContain('-    "@santi020k/lumen": "^6.1.0"')
      expect(await readFile(join(root, 'package.json'), 'utf8')).toBe(manifest)
      expect(await readFile(join(root, 'legacy.ts'), 'utf8')).toBe(source)
    } finally {
      await rm(root, { force: true, recursive: true })
    }
  }, 30_000)
})
