import { describe, expect, test as it } from 'vitest'

import {
  ambiguousComponentCandidates,
  listAmbiguousComponentNames,
  listComponentAliases,
  resolveComponentAlias
} from './aliases.js'
import { loadLumenData } from './data.js'

const data = loadLumenData()

describe('resolveComponentAlias', () => {
  it('points every alias at a component in the catalog', () => {
    const names = new Set(data.components.map(component => component.name))

    expect(listComponentAliases().filter(([, target]) => !names.has(target))).toEqual([])
  })

  it('never shadows a real component name', () => {
    const names = new Set(data.components.map(component => component.name.toLowerCase()))
    const ambiguous = listAmbiguousComponentNames().map(([name]) => name)

    expect(
      [...listComponentAliases().map(([alias]) => alias), ...ambiguous].filter(name => names.has(name.toLowerCase()))
    ).toEqual([])
  })

  it('lists only real components as candidates for ambiguous names', () => {
    const names = new Set(data.components.map(component => component.name))

    expect(
      listAmbiguousComponentNames().flatMap(([, targets]) => targets.filter(target => !names.has(target)))
    ).toEqual([])
    expect(ambiguousComponentCandidates('nav-bar')).toEqual(['AppHeader', 'SiteHeader', 'NavigationMenu'])
    expect(ambiguousComponentCandidates('Dialog')).toEqual([])
  })

  it('maps common names from other libraries to the Lumen component', () => {
    expect(resolveComponentAlias('Modal', data)?.name).toBe('Dialog')
    expect(resolveComponentAlias('snackbar', data)?.name).toBe('Toast')
    expect(resolveComponentAlias('segmented-control', data)?.name).toBe('Segmented')
    expect(resolveComponentAlias('Empty State', data)?.name).toBe('Empty')
  })

  it('accepts other spellings of a Lumen name', () => {
    expect(resolveComponentAlias('TextArea', data)?.name).toBe('Textarea')
    expect(resolveComponentAlias('list_box', data)?.name).toBe('ListBox')
  })

  it('leaves unknown and ambiguous names unresolved', () => {
    expect(resolveComponentAlias('Navbar', data)).toBeUndefined()
    expect(resolveComponentAlias('Chip', data)).toBeUndefined()
    expect(resolveComponentAlias('x'.repeat(5_000), data)).toBeUndefined()
  })
})
