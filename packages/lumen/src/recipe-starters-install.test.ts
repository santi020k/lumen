import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test } from 'vitest'

import { addLumenRegistryItem } from './installer.js'
import { getLumenRegistryItem } from './registry.js'

// These recipes had registry entries but no starter files, so `lumen add` threw for every target.
const recipeMarkers = {
  'context-navigation': [/Environment variables/u, /Atlas Web/u, /aria-current/u],
  'data-visualization': [/Weekly throughput/u, /Completed by team/u],
  'error-handling': [/Could not load recent activity/u, /REQ-7F3A2C/u, /Billing sync is delayed/u, /Invite a teammate/u]
} as const

const recipeExports = {
  'context-navigation': 'WorkspaceNavigation',
  'data-visualization': 'MetricsOverview',
  'error-handling': 'ErrorHandling'
} as const

const recipeNames = Object.keys(recipeMarkers) as (keyof typeof recipeMarkers)[]
const targets = ['astro', 'react', 'elements'] as const
const extensions = { astro: 'astro', elements: 'html', react: 'tsx' } as const

test.each(targets)('installs the recipe starters with their scoped stylesheets for %s', async target => {
  for (const name of recipeNames) {
    const directory = await mkdtemp(join(tmpdir(), `lumen-${name}-${target}-`))

    try {
      const result = await addLumenRegistryItem(name, { cwd: directory, target })
      const sourcePath = `src/lumen/${name}.${extensions[target]}`
      const stylesheetPath = `src/lumen/${name}.css`

      expect(result.files).toContain(sourcePath)
      expect(result.files).toContain(stylesheetPath)
      expect(result.files).not.toContain('src/lumen/lumen-template.css')

      const source = await readFile(join(directory, sourcePath), 'utf8')
      const stylesheet = await readFile(join(directory, stylesheetPath), 'utf8')

      expect(source).toContain(`@santi020k/lumen-${target}`)
      expect(source).toContain(`lumen-${name}`)

      for (const marker of recipeMarkers[name]) {
        expect(source).toMatch(marker)
      }

      expect(stylesheet).toContain(`.lumen-${name}`)
      expect(stylesheet).not.toMatch(/#[\da-f]{3,8}\b|\brgba?\(/iu)
    } finally {
      await rm(directory, { force: true, recursive: true })
    }
  }
})

test('declares Astro, React and Elements setup for every recipe starter', () => {
  for (const name of recipeNames) {
    const entry = getLumenRegistryItem(name)
    // Only recipe entries carry install setup; components never do.
    const setup = entry && 'setup' in entry ? entry.setup : undefined

    expect(Object.keys(setup ?? {}).sort()).toEqual(['astro', 'elements', 'react'])
  }
})

test('exports one named component and its props from each React starter', async () => {
  for (const name of recipeNames) {
    const source = await readFile(new URL(`../templates/react/${name}/src/lumen/${name}.tsx`, import.meta.url), 'utf8')

    expect(source).toMatch(new RegExp(`export const ${recipeExports[name]}\\b`, 'u'))
    expect(source).toMatch(new RegExp(`export interface ${recipeExports[name]}Props\\b`, 'u'))
  }
})
