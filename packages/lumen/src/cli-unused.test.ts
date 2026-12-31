import { mkdir, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

import { afterEach, beforeEach, describe, expect, test as it } from 'vitest'

import { attributeLumenBundle, auditLumenUnused, formatLumenUnusedAudit, readModuleSpecifiers } from './cli-unused.js'

let root = ''

const write = async (path: string, source: string) => {
  await mkdir(dirname(join(root, path)), { recursive: true })
  await writeFile(join(root, path), source)
}

const listFiles = async (directory = root, prefix = ''): Promise<string[]> =>
  (
    await Promise.all(
      (
        await readdir(directory, { withFileTypes: true })
      ).map(async entry =>
        entry.isDirectory()
          ? listFiles(join(directory, entry.name), `${prefix}${entry.name}/`)
          : [`${prefix}${entry.name}`]
      )
    )
  )
    .flat()
    .sort()

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'lumen-unused-'))
})

afterEach(async () => {
  await rm(root, { force: true, recursive: true })
})

describe('readModuleSpecifiers', () => {
  it('reads imports, re-exports, dynamic imports, require and CSS @import', () => {
    expect(
      readModuleSpecifiers(
        [
          "import { Button } from '@santi020k/lumen-react'",
          'export * from "./lumen/card"',
          "const Chart = await import('./chart')",
          "const legacy = require('legacy')",
          '@import url("@santi020k/lumen-react/styles.css");',
          "const label = 'not a module'"
        ].join('\n')
      )
    ).toEqual(['@santi020k/lumen-react', './lumen/card', './chart', 'legacy', '@santi020k/lumen-react/styles.css'])
  })

  it('stays linear for adversarial quotes and long lines', () => {
    const started = performance.now()

    readModuleSpecifiers(`${"'".repeat(200_000)}\n${'"a" '.repeat(100_000)}\n${"don't ".repeat(50_000)}`)

    expect(performance.now() - started).toBeLessThan(2000)
  })
})

describe('auditLumenUnused', () => {
  it('reports unused wrappers and packages and local copies of Lumen components, without writing', async () => {
    await write(
      'package.json',
      JSON.stringify({ dependencies: { '@santi020k/lumen-elements': '^7.0.0', '@santi020k/lumen-react': '^7.0.0' } })
    )
    await write('src/lumen/button.tsx', "import { Button as LumenButton } from '@santi020k/lumen-react'\n")
    await write('src/lumen/card.tsx', "import { Card as LumenCard } from '@santi020k/lumen-react'\n")
    await write('src/lumen/badge.tsx', "import { Badge as LumenBadge } from '@santi020k/lumen-react'\n")
    await write(
      'src/app.tsx',
      "import { Card } from './lumen/card'\nimport { Badge } from '@/lumen/badge'\nimport { Tabs } from '@santi020k/lumen-react'\nexport const App = () => <Card />\n"
    )
    await write('src/components/Modal.tsx', 'export const Modal = () => <div role="dialog" />\n')
    await write(
      'src/components/Button.tsx',
      "import { Button } from '@santi020k/lumen-react'\nexport default () => <Button />\n"
    )
    await write('src/components/Header.tsx', 'export const Header = () => <header />\n')

    const before = await listFiles()
    const report = await auditLumenUnused(root)

    expect(report.unusedWrappers).toEqual([{ component: 'Button', file: join('src', 'lumen', 'button.tsx') }])
    expect(report.unusedPackages).toEqual([{ file: 'package.json', packageName: '@santi020k/lumen-elements' }])
    expect(report.redundantComponents).toEqual([
      { component: 'Modal', file: join('src', 'components', 'Modal.tsx'), suggestion: 'Dialog' }
    ])
    expect(report.used.map(item => item.name)).toEqual(expect.arrayContaining(['Badge', 'Button', 'Card', 'Tabs']))
    expect(report.findings.map(item => item.rule).sort()).toEqual([
      'redundant-custom-component',
      'unused-package',
      'unused-wrapper'
    ])
    expect(report.findings.every(item => item.severity === 'advisory')).toBe(true)
    expect(report.bundle).toBeUndefined()
    expect(await listFiles()).toEqual(before)
    expect(formatLumenUnusedAudit(report)).toContain('lumen inspect Dialog')
  })

  it('attributes build report assets to components and splits shared assets', async () => {
    await write('package.json', '{}')
    await write(
      '.cache/lumen/build-report.json',
      JSON.stringify({
        schemaVersion: 1,
        assets: [
          {
            path: '/assets/index.js',
            imports: [
              ['./src/main.tsx', './src/app.tsx', '@santi020k/lumen-react/dist/components/button.js'],
              ['./src/main.tsx', '@santi020k/lumen-react/dist/components/dialog.js']
            ]
          },
          {
            path: '/assets/index.css',
            imports: [
              ['./src/main.tsx', '@santi020k/lumen-react/styles/components/button.css'],
              ['./src/main.tsx', '@santi020k/lumen-react/styles/foundation.css']
            ]
          },
          { path: '/../../outside.js', imports: [['@santi020k/lumen-react/dist/components/card.js']] }
        ]
      })
    )
    await write('dist/assets/index.js', 'x'.repeat(1000))
    await write('dist/assets/index.css', 'y'.repeat(300))

    const report = await auditLumenUnused(root)
    const button = report.bundle?.components.find(item => item.name === 'Button')

    expect(report.bundle?.report).toBe(join('.cache', 'lumen', 'build-report.json'))
    expect(button).toMatchObject({ estimatedBytes: 800, importers: ['./src/app.tsx', './src/main.tsx'] })
    expect(report.bundle?.components.find(item => item.name === 'Dialog')?.estimatedBytes).toBe(500)
    // An asset path that escapes the build directory is attributed without a size.
    expect(report.bundle?.components.find(item => item.name === 'Card')?.estimatedBytes).toBeUndefined()
    expect(report.bundle?.shared).toEqual(['@santi020k/lumen-react/styles/foundation.css'])
  })

  it('rejects a report with another schema', async () => {
    await write('report.json', JSON.stringify({ schemaVersion: 2, assets: [] }))

    await expect(attributeLumenBundle(root, 'report.json')).rejects.toThrow('schemaVersion 1')
  })
})
