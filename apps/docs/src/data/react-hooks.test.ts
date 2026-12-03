import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import { describe, expect, test as it } from 'vitest'

import { componentDocs, reactHooksReference } from './docs'
import { reactHookGroups, reactHookGuides } from './react-hooks'

describe('focused React hook documentation', () => {
  it('keeps every documented hook and its full API and example on one unique route', () => {
    expect(reactHookGuides.map(hook => hook.name)).toEqual(reactHooksReference.map(hook => hook.name))
    expect(new Set(reactHookGuides.map(hook => hook.href)).size).toBe(reactHooksReference.length)

    for (const source of reactHooksReference) {
      const guide = reactHookGuides.find(hook => hook.name === source.name)

      expect(guide).toMatchObject(source)
      expect(guide?.href).toMatch(/^\/docs\/frameworks\/react\/hooks\/use-[a-z-]+$/u)
    }
  })

  it('places every hook in exactly one browse group', () => {
    const groupedNames = reactHookGroups.flatMap(group => [...group.names])

    expect(groupedNames.toSorted()).toEqual(reactHooksReference.map(hook => hook.name).toSorted())
  })

  it('links every hook to a documented component with a real visual example', () => {
    for (const guide of reactHookGuides) {
      expect(componentDocs.some(component => component.name === guide.componentName)).toBe(true)
      expect(existsSync(fileURLToPath(new URL(`../examples/${guide.componentName}.astro`, import.meta.url)))).toBe(true)
    }
  })

  it('gives every hook a unique search description that fits the result snippet', () => {
    for (const guide of reactHookGuides) {
      expect(guide.metadataDescription.startsWith(`${guide.name} React hook`)).toBe(true)
      expect(guide.metadataDescription.length).toBeGreaterThanOrEqual(120)
      expect(guide.metadataDescription.length).toBeLessThanOrEqual(160)
    }

    expect(new Set(reactHookGuides.map(guide => guide.metadataDescription)).size).toBe(reactHookGuides.length)
  })
})
