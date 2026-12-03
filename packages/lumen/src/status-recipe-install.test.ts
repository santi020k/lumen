import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test } from 'vitest'

import { addLumenRegistryItem } from './installer.js'
import { getLumenRegistryItem } from './registry.js'

const recipes = ['notification-bell', 'changelog'] as const
const targets = ['astro', 'react', 'elements'] as const
const extensions = { astro: 'astro', react: 'tsx', elements: 'html' } as const
const additionalSources = {
  astro: { 'notification-bell': [], changelog: [] },
  react: { 'notification-bell': ['notification-bell-demo.tsx'], changelog: [] },
  elements: { 'notification-bell': ['notification-bell.ts'], changelog: ['changelog.ts'] }
} as const

test.each(targets)('installs complete status recipe source and setup for %s', async target => {
  const directory = await mkdtemp(join(tmpdir(), 'lumen-status-recipes-'))

  try {
    for (const name of recipes) {
      const result = await addLumenRegistryItem(name, { cwd: directory, target })
      const entry = getLumenRegistryItem(name)
      const setup = entry && 'setup' in entry ? entry.setup : undefined
      const sourcePath = `src/lumen/${name}.${extensions[target]}`

      expect(result.files).toEqual(
        expect.arrayContaining([
          sourcePath,
          `src/lumen/${name}.css`,
          `src/lumen/${name}-model.ts`,
          `src/lumen/${name}-events.ts`,
          ...additionalSources[target][name].map(file => `src/lumen/${file}`)
        ])
      )
      expect(setup?.[target]?.dependencies).toContain(`@santi020k/lumen-${target}`)
      expect(await readFile(join(directory, sourcePath), 'utf8')).toContain(`@santi020k/lumen-${target}`)

      // A second install must preserve the application's edited source.
      await writeFile(join(directory, sourcePath), 'Application-owned source\n')
      const second = await addLumenRegistryItem(name, { cwd: directory, target, conflict: 'skip' })

      expect(second.skipped).toContain(sourcePath)
      expect(await readFile(join(directory, sourcePath), 'utf8')).toBe('Application-owned source\n')
    }
  } finally {
    await rm(directory, { force: true, recursive: true })
  }
})
