import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test } from 'vitest'

import { addLumenRegistryItem } from './installer.js'
import { getLumenRegistryItem } from './registry.js'

const shellMarkers = {
  'dashboard-shell': [/Open navigation/u, /Nothing here yet/u, /aria-label="Workspace"/u],
  'docs-shell': [/Browse documentation/u, /On this page/u, /aria-label="Documentation"/u],
  'marketing-shell': [/Get started/u, /back-?to-?top/iu, /site-?footer/iu]
} as const

const shellNames = Object.keys(shellMarkers) as (keyof typeof shellMarkers)[]
const targets = ['astro', 'react', 'elements'] as const
const extensions = { astro: 'astro', elements: 'html', react: 'tsx' } as const

test.each(targets)('installs every application shell with its scoped stylesheet for %s', async target => {
  for (const name of shellNames) {
    const directory = await mkdtemp(join(tmpdir(), `lumen-${name}-${target}-`))

    try {
      const result = await addLumenRegistryItem(name, { cwd: directory, target })
      const sourcePath = `src/lumen/${name}.${extensions[target]}`
      const stylesheetPath = `src/lumen/${name}.css`

      expect(result.files).toContain(sourcePath)
      expect(result.files).toContain(stylesheetPath)
      // Shells carry their own stylesheet instead of the product-template stylesheet.
      expect(result.files).not.toContain('src/lumen/lumen-template.css')

      const source = await readFile(join(directory, sourcePath), 'utf8')
      const stylesheet = await readFile(join(directory, stylesheetPath), 'utf8')

      expect(source).toContain(`@santi020k/lumen-${target}`)
      expect(source).toContain('Skip to main content')
      expect(source).toContain('main-content')

      for (const marker of shellMarkers[name]) {
        expect(source).toMatch(marker)
      }

      expect(stylesheet).toContain(`.lumen-${name}`)
      expect(stylesheet).not.toMatch(/#[\da-f]{3,8}\b|\brgba?\(/iu)
    } finally {
      await rm(directory, { force: true, recursive: true })
    }
  }
})

test('declares Astro, React and Elements setup for every application shell', () => {
  for (const name of shellNames) {
    const entry = getLumenRegistryItem(name)
    // Only recipe entries carry install setup; components never do.
    const setup = entry && 'setup' in entry ? entry.setup : undefined

    expect(Object.keys(setup ?? {}).sort()).toEqual(['astro', 'elements', 'react'])
  }
})

test('keeps one installable entry per shell in the React starters', async () => {
  const exports = {
    'dashboard-shell': 'DashboardShell',
    'docs-shell': 'DocsShell',
    'marketing-shell': 'MarketingShell'
  } as const

  for (const name of shellNames) {
    const source = await readFile(new URL(`../templates/react/${name}/src/lumen/${name}.tsx`, import.meta.url), 'utf8')

    expect(source).toMatch(new RegExp(`export const ${exports[name]}\\b`, 'u'))
    expect(source).toMatch(new RegExp(`export interface ${exports[name]}Props\\b`, 'u'))
  }
})
