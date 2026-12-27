import { describe, expect, test as it } from 'vitest'

import { formatLumenRecipeList, listLumenRecipes } from './recipe-catalog.js'
import { lumenRegistry } from './registry.js'
import type { LumenRegistry } from './registry-types.js'

describe('recipe listing', () => {
  it('lists every React recipe with a description and its components', async () => {
    const recipes = await listLumenRecipes(lumenRegistry, 'react')
    const names = recipes.map(recipe => recipe.name)

    expect(names).toEqual(
      expect.arrayContaining([
        'dashboard-shell',
        'records-workbench',
        'workspace-panels',
        'operational-records',
        'recoverable-form',
        'form-dialog',
        'content-flow-settings',
        'metric-card'
      ])
    )
    // Astro-only families have no React starter.
    expect(names).not.toContain('editorial')
    expect(names).not.toContain('feedback-board')
    expect(recipes.every(recipe => recipe.targets.includes('react'))).toBe(true)

    expect(
      recipes.filter(recipe => !/^[A-Z].{30,98}[^.]$/u.test(recipe.description ?? '')).map(recipe => recipe.name)
    ).toEqual([])

    const dashboard = recipes.find(recipe => recipe.name === 'dashboard-shell')

    expect(dashboard?.components).toEqual(expect.arrayContaining(['AppHeader', 'Sidebar', 'SidebarTrigger']))
    expect(dashboard?.description).toContain('sidebar navigation')
    expect(dashboard?.targets).toEqual(['astro', 'react', 'elements'])
  })

  it('describes every bundled recipe and lists all of them without a target', async () => {
    const all = await listLumenRecipes()

    expect(all.map(recipe => recipe.name)).toEqual(
      lumenRegistry.items.filter(item => item.type === 'recipe').map(item => item.name)
    )
    expect(all.filter(recipe => !recipe.description).map(recipe => recipe.name)).toEqual([])
    expect(all.find(recipe => recipe.name === 'editorial')?.targets).toEqual(['astro'])
  })

  it('lists recipes from another registry with and without a description', async () => {
    const registry: LumenRegistry = {
      description: 'Test registry',
      items: [
        { components: ['Button'], files: [{ path: 'src/lumen/a.tsx', source: '' }], name: 'custom', type: 'recipe' },
        {
          description: 'Two-column settings page',
          files: [{ path: 'src/lumen/b.tsx', source: '' }],
          name: 'described',
          type: 'recipe'
        },
        { files: ['docs/guide.md'], name: 'guide', type: 'documentation' }
      ],
      name: 'test',
      packages: ['@santi020k/lumen-react'],
      version: 1
    }

    expect(await listLumenRecipes(registry, 'react')).toEqual([
      { components: ['Button'], name: 'custom', targets: ['astro', 'react', 'elements'] },
      {
        components: [],
        description: 'Two-column settings page',
        name: 'described',
        targets: ['astro', 'react', 'elements']
      }
    ])
    expect(formatLumenRecipeList(await listLumenRecipes(registry))).toContain(
      '\ncustom (astro, react, elements)\n  components: Button'
    )
    expect(formatLumenRecipeList(await listLumenRecipes(registry))).toContain(
      '\ndescribed (astro, react, elements): Two-column settings page'
    )
  })

  it('formats one recipe per block with install guidance', async () => {
    const recipes = await listLumenRecipes(lumenRegistry, 'react')
    const text = formatLumenRecipeList(recipes, 'react')

    expect(text.split('\n').slice(0, 2)).toEqual([
      `${recipes.length} recipes with react starters.`,
      'Install several at once: lumen add <recipe> [<recipe>...] --target react'
    ])
    expect(text).toMatch(/\nform-dialog: Modal form dialog[^\n]+\n {2}components: Dialog, AlertDialog/u)

    expect(formatLumenRecipeList(recipes.slice(0, 1))).toContain(
      `${recipes[0]?.name ?? ''} (${recipes[0]?.targets.join(', ') ?? ''})`
    )
  })
})
