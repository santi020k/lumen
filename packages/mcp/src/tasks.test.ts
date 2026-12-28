// cspell:words custmer
import { describe, expect, test as it } from 'vitest'

import { componentsOutputSchema } from './contracts.js'
import { loadLumenData, lumenComponentFrameworks } from './data.js'
import { iconNameStatus } from './icons.js'
import {
  batchTask,
  lumenTaskIds,
  lumenTaskRecipes,
  maxTaskNameLength,
  resolveTaskRecipe,
  suggestTaskIds,
  unknownTaskMessage
} from './tasks.js'
import { getComponents } from './tools.js'

const data = loadLumenData()

describe('task recipes', () => {
  it('name only catalog components, icons and recipes', () => {
    const components = new Set(data.components.map(component => component.name))
    const recipes = new Set(data.recipes.map(recipe => recipe.name))

    for (const task of lumenTaskRecipes) {
      for (const name of task.components) expect(components.has(name), `${task.id}: ${name}`).toBe(true)
      for (const name of task.recipes) expect(recipes.has(name), `${task.id}: ${name}`).toBe(true)
      for (const name of task.icons) expect(iconNameStatus(name, data), `${task.id}: ${name}`).toEqual({ kind: 'ok' })
      expect(task.components.length).toBeLessThanOrEqual(30)
    }
  })

  it('keep ids and aliases unique', () => {
    const keys = lumenTaskRecipes.flatMap(task => [task.id, ...task.aliases])

    expect(new Set(keys).size).toBe(keys.length)
    expect(lumenTaskIds).toContain('editable-customer-dashboard')
  })

  it('resolve ids, aliases and loose spellings', () => {
    expect(resolveTaskRecipe('editable-customer-dashboard')?.id).toBe('editable-customer-dashboard')
    expect(resolveTaskRecipe('Editable customer dashboard')?.id).toBe('editable-customer-dashboard')
    expect(resolveTaskRecipe('EditableCustomerDashboard')?.id).toBe('editable-customer-dashboard')
    expect(resolveTaskRecipe('  crm   dashboard ')?.id).toBe('editable-customer-dashboard')
    expect(resolveTaskRecipe('settings')?.id).toBe('settings-form')
    expect(resolveTaskRecipe('not a task')).toBeUndefined()
  })

  it('suggest close ids for a misspelled task and bound long input', () => {
    expect(suggestTaskIds('editable-custmer-dashboard')).toEqual(['editable-customer-dashboard'])
    expect(unknownTaskMessage('editable-custmer-dashboard')).toContain('Did you mean editable-customer-dashboard?')

    const long = 'x'.repeat(100_000)

    expect(resolveTaskRecipe(long)).toBeUndefined()
    expect(suggestTaskIds(long)).toEqual([])
    expect(unknownTaskMessage(long).length).toBeLessThan(maxTaskNameLength + 400)
  })

  it('resolve framework-specific icons and starter recipes', () => {
    const dashboard = resolveTaskRecipe('editable-customer-dashboard')

    expect(dashboard).toBeDefined()
    if (!dashboard) return

    const react = batchTask(dashboard, 'react', data)

    expect(react.icons.map(icon => icon.name)).toEqual(dashboard.icons)
    expect(react.icons.find(icon => icon.name === 'pencil')?.code).toContain('@santi020k/lumen-react/icons')
    expect(react.recipes.every(recipe => recipe.install.startsWith('pnpm exec '))).toBe(true)
    expect(react.frameworkNote).toContain('state')

    const dioxus = batchTask(dashboard, 'dioxus', data)

    expect(dioxus.recipes).toEqual([])
    expect(dioxus.icons.length).toBeGreaterThan(0)
  })
})

describe('lumen_get_components with a task', () => {
  it('returns the dashboard components, steps and corrections in one call for every framework', () => {
    for (const framework of lumenComponentFrameworks) {
      const result = getComponents({ framework, task: 'editable-customer-dashboard' }, data, { structured: true })

      expect({ framework, isError: result.isError ?? false }).toEqual({ framework, isError: false })
      expect({ framework, valid: componentsOutputSchema.safeParse(result.data).success }).toEqual({
        framework,
        valid: true
      })
      expect(result.data.task?.id).toBe('editable-customer-dashboard')
      expect(result.data.task?.steps.length).toBeGreaterThan(0)
      expect(result.data.task?.avoid.length).toBeGreaterThan(0)
      expect(result.data.missing).toEqual([])

      const returned = [...result.data.components.map(entry => entry.name), ...result.data.deferred]
      const unavailable = new Set(result.data.task?.unavailable ?? [])
      const expected = resolveTaskRecipe('editable-customer-dashboard')?.components.filter(
        name => !unavailable.has(name)
      )

      expect(returned.sort()).toEqual([...(expected ?? [])].sort())
    }
  })

  it('puts requested names before the task components and lists each once', () => {
    const result = getComponents(
      { framework: 'react', names: ['Tooltip', 'DataTable'], task: 'filterable-records-table' },
      data,
      { structured: true }
    )
    const returned = [...result.data.components.map(entry => entry.name), ...result.data.deferred]

    expect(returned[0]).toBe('Tooltip')
    expect(returned.filter(name => name === 'DataTable')).toHaveLength(1)
  })

  it('writes the task section into the text result', () => {
    const { text } = getComponents({ framework: 'react', includeSetup: true, task: 'customer dashboard' }, data)

    expect(text).toContain('## Task: Editable customer dashboard (editable-customer-dashboard)')
    expect(text).toContain('### Steps')
    expect(text).toContain('1. Header: PageHeader')
    expect(text).toContain('### Avoid')
    expect(text).toContain('### Task icons')
    expect(text).toContain('### Starter recipes')
  })

  it('reports an unknown task as missing and keeps the requested names', () => {
    const result = getComponents({ framework: 'astro', names: ['Button'], task: 'editable-custmer-dashboard' }, data)

    expect(result.isError ?? false).toBe(false)
    expect(result.data.task).toBeUndefined()
    expect(result.data.missing).toHaveLength(1)
    expect(result.data.missing[0]?.name).toBe('editable-custmer-dashboard')
    expect(result.data.missing[0]?.message).toContain('Did you mean editable-customer-dashboard?')
    expect(result.data.components.map(entry => entry.name)).toEqual(['Button'])
  })

  it('keeps calls without a task unchanged', () => {
    const withoutTask = getComponents({ framework: 'react', names: ['Dialog'] }, data)

    expect(withoutTask.data.task).toBeUndefined()
    expect(withoutTask.text).not.toContain('## Task:')
  })
})
