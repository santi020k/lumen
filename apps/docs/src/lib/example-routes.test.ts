import { existsSync, readFileSync } from 'node:fs'
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, test as it } from 'vitest'

import { chartGuides } from '../data/chart-guides'
import { componentExampleVariants } from '../data/component-example-variants'
import { componentDocs } from '../data/docs'
import { reactHookGuides } from '../data/react-hooks'
import { componentPageExamples, exampleRoutes, renderExampleRoute, writeExampleRoutes } from './example-routes'
import { toSlug } from './routes'

const sourceRoot = fileURLToPath(new URL('../', import.meta.url))

describe('per-page example routes', () => {
  const routes = exampleRoutes()

  it('imports interactive widgets only for pages that render them', () => {
    const widgets = (name: string) => routes.find(route => route.props.name === name)?.widgets

    expect(widgets('Button')).toEqual(['ButtonMixer', 'ComponentLab'])
    expect(widgets('Input')).toEqual(['ComponentLab'])
    expect(widgets('VoiceRecorder')).toEqual(['VoiceRecorderDemo'])
    expect(widgets('Table')).toEqual([])
  })

  it('serves every component and React hook guide at its documented URL, once', () => {
    expect(routes.map(route => route.pattern)).toEqual([
      ...componentDocs.map(component => `/docs/components/${toSlug(component.name)}`),
      ...reactHookGuides.map(hook => hook.href)
    ])
    expect(new Set(routes.map(route => route.pattern)).size).toBe(routes.length)
  })

  it('imports only examples and page components that exist', () => {
    const files = routes.flatMap(route => [route.page, ...route.examples.map(example => `examples/${example}.astro`)])

    expect(files.filter(file => !existsSync(path.join(sourceRoot, file)))).toEqual([])
  })

  it('gives a component page its main, variant, map and glass examples', () => {
    expect(componentPageExamples({ name: 'Button' })).toEqual(['Button', 'ButtonPresets'])
    expect(componentPageExamples({ name: 'WorldMap' })).toEqual([
      'WorldMap',
      'WorldMapSolid',
      'WorldMapAssemble',
      'WorldMapRoutes'
    ])
    expect(componentPageExamples({ name: 'Card', glass: true })).toEqual(['Card', 'glass/Card'])
    expect(componentPageExamples({ name: 'DataTable' })).toEqual([
      'DataTable',
      ...(componentExampleVariants.DataTable ?? []).map(variant => variant.example)
    ])
    expect(componentExampleVariants.DataTable?.length).toBeGreaterThan(0)
  })

  it('writes a route that imports its page and examples relative to the generated file', () => {
    const routeFile = '/site/.astro/example-routes/docs/components/world-map.astro'

    expect(
      renderExampleRoute(
        {
          pattern: '/docs/components/world-map',
          page: 'components/ComponentDocPage.astro',
          props: { name: 'World"Map' },
          examples: ['WorldMap', 'glass/WorldMap']
        },
        routeFile,
        '/site/src'
      )
    ).toBe(
      [
        '---',
        'import Page from "../../../../src/components/ComponentDocPage.astro"',
        'import Example0 from "../../../../src/examples/WorldMap.astro"',
        'import Example1 from "../../../../src/examples/glass/WorldMap.astro"',
        '',
        'const examples = {',
        '  "WorldMap": Example0,',
        '  "glass/WorldMap": Example1',
        '}',
        '---',
        '<Page name={"World\\"Map"} examples={examples} />',
        ''
      ].join('\n')
    )
  })

  it('rejects a prop name that would break the generated markup', () => {
    expect(() =>
      renderExampleRoute(
        { pattern: '/x', page: 'components/ComponentDocPage.astro', props: { 'name=x': 'y' }, examples: [] },
        '/site/.astro/example-routes/x.astro',
        '/site/src'
      )
    ).toThrow('Invalid example route prop "name=x"')
  })

  it('writes each route, keeps unchanged files and removes routes that no longer exist', async () => {
    const root = await mkdtemp(path.join(tmpdir(), 'lumen-example-routes-'))
    const outputRoot = path.join(root, 'routes')
    const route = {
      pattern: '/docs/components/button',
      page: 'components/Page.astro',
      props: { name: 'Button' },
      examples: ['Button']
    }

    try {
      await mkdir(path.join(outputRoot, 'docs/components'), { recursive: true })
      await writeFile(path.join(outputRoot, 'docs/components/removed.astro'), 'stale')
      await writeFile(path.join(outputRoot, 'notes.txt'), 'kept')

      const written = await writeExampleRoutes([route], outputRoot, path.join(root, 'src'))
      const entrypoint = path.join(outputRoot, 'docs/components/button.astro')

      expect(written).toEqual([{ pattern: route.pattern, entrypoint }])
      expect(await readFile(entrypoint, 'utf8')).toBe(renderExampleRoute(route, entrypoint, path.join(root, 'src')))
      expect((await readdir(outputRoot, { recursive: true })).sort()).toEqual([
        'docs',
        'docs/components',
        'docs/components/button.astro',
        'notes.txt'
      ])
    } finally {
      await rm(root, { force: true, recursive: true })
    }
  })

  it('lists every chart guide in the chart directory preview examples', () => {
    const tile = readFileSync(path.join(sourceRoot, 'components/ChartPreviewTile.astro'), 'utf8')
    const names = /'\.\.\/examples\/\{([A-Za-z,]+)\}\.astro'/u.exec(tile)?.[1]?.split(',')

    expect(names?.toSorted()).toEqual(chartGuides.map(guide => guide.name).toSorted())
  })
})
