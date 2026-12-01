import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test } from 'vitest'

import { addLumenRegistryItem } from './installer.js'
import { createLumenShadcnRegistryItem } from './shadcn-registry.js'

for (const recipe of ['records-workbench', 'ai-workbench', 'collection-movement', 'adaptive-overlay']) {
  test(`${recipe} installs a complete editable React recipe and exports the same registry source`, async () => {
    const cwd = await mkdtemp(join(tmpdir(), 'lumen-competitive-recipe-'))
    try {
      const preview = await addLumenRegistryItem(recipe, { cwd, target: 'react', dryRun: true })
      const result = await addLumenRegistryItem(recipe, { cwd, target: 'react' })
      expect(result.files).toEqual(preview.files)
      const source = await readFile(join(cwd, `src/lumen/${recipe}.tsx`), 'utf8')
      expect(source).toContain('@santi020k/lumen-react')
      const bridge = await createLumenShadcnRegistryItem(recipe)
      expect(bridge.files.find(file => file.target === `src/lumen/${recipe}.tsx`)?.content).toBe(source)
      const repeat = await addLumenRegistryItem(recipe, { cwd, target: 'react' })
      expect(repeat.added).toEqual([])
    } finally {
      await rm(cwd, { recursive: true, force: true })
    }
  })
}
