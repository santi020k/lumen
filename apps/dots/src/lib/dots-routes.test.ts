import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, test as it } from 'vitest'

import { componentExampleVariants } from '../../../docs/src/data/component-example-variants.js'
import { renderExampleRoute } from '../../../docs/src/lib/example-route-files.js'
import { dotsCatalog } from './dots-catalog.js'
import { dotsComponentPage, dotsComponentRoutes, dotsPageExamples } from './dots-routes.js'

const sourceRoot = fileURLToPath(new URL('../', import.meta.url))
const examplesRoot = fileURLToPath(new URL('../../../docs/src/examples/', import.meta.url))

describe('Dots component routes', () => {
  const routes = dotsComponentRoutes()

  it('serves every Dot component at its catalog path, once', () => {
    expect(routes.map(route => route.pattern)).toEqual(dotsCatalog.map(entry => entry.dotsPath))
    expect(new Set(routes.map(route => route.pattern)).size).toBe(routes.length)
    expect(routes.every(route => route.pattern.startsWith('/docs/components/'))).toBe(true)
  })

  it('renders each page from the guide component with the name as its only prop', () => {
    for (const route of routes) {
      expect(route.page).toBe(dotsComponentPage)
      expect(Object.keys(route.props)).toEqual(['name'])
      expect(route.pattern).toBe(dotsCatalog.find(entry => entry.name === route.props.name)?.dotsPath)
    }
  })

  it('imports a page component and canonical Lumen examples that exist', () => {
    expect(existsSync(path.join(sourceRoot, dotsComponentPage))).toBe(true)

    const missing = routes
      .flatMap(route => route.examples)
      .filter(example => !existsSync(path.join(examplesRoot, `${example}.astro`)))

    expect(missing).toEqual([])
  })

  it('gives each page its main example first, then the variants Lumen shows, and nothing else', () => {
    expect(dotsPageExamples('DotField')).toEqual(['DotField', 'DotFieldKnot'])
    expect(dotsPageExamples('DotBurst')).toEqual(['DotBurst'])

    for (const route of routes) {
      const name = route.props.name ?? ''
      expect(route.examples).toEqual([name, ...(componentExampleVariants[name] ?? []).map(variant => variant.example)])
    }
  })

  it('uses Lumen’s route writer with examples outside the Dots site', () => {
    const route = routes.find(item => item.props.name === 'DotField')
    if (!route) throw new Error('Missing DotField guide')
    const page = renderExampleRoute(
      route,
      '/repo/apps/dots/.astro/dots-routes/docs/components/dot-field.astro',
      '/repo/apps/dots/src',
      '/repo/apps/docs/src/examples'
    )
    expect(page).toContain('import Page from "../../../../src/components/ComponentGuide.astro"')
    expect(page).toContain('import Example0 from "../../../../../docs/src/examples/DotField.astro"')
    expect(page).toContain('import Example1 from "../../../../../docs/src/examples/DotFieldKnot.astro"')
  })
})
