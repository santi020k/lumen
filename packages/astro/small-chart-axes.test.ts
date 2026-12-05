import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { getLumenChartAxisPadding } from '@santi020k/lumen-core'
import { experimental_AstroContainer as AstroContainer } from 'astro/container'
import { afterAll, beforeAll, describe, expect, test as it } from 'vitest'

type AstroComponent = Parameters<AstroContainer['renderToString']>[0]

interface CompilerModule {
  transform: (source: string, options: Record<string, unknown>) => { code: string }
}

interface JsdomModule {
  JSDOM: new (html: string) => { window: { document: Document } }
}

const isCompilerModule = (value: unknown): value is CompilerModule =>
  typeof value === 'object' && value !== null && typeof Reflect.get(value, 'transform') === 'function'

const isJsdomModule = (value: unknown): value is JsdomModule =>
  typeof value === 'object' && value !== null && typeof Reflect.get(value, 'JSDOM') === 'function'

const isAstroComponent = (value: unknown): value is AstroComponent =>
  typeof value === 'function' && Reflect.get(value, 'isAstroComponentFactory') === true

const astroRequire = createRequire(createRequire(import.meta.url).resolve('astro/package.json'))
const jsdom: unknown = createRequire(import.meta.url)('jsdom')
if (!isJsdomModule(jsdom)) throw new Error('Expected jsdom to export its JSDOM constructor.')

const components = new Map<string, AstroComponent>()
let directory: string | undefined
let container: AstroContainer

/** Temporary compiled components still load their dependencies from the repository. */
const resolveImport = (specifier: string, filename: string, outputs: ReadonlyMap<string, string>): string => {
  if (specifier.startsWith('file:') || specifier.startsWith('node:') || specifier.endsWith('.css')) return specifier
  // Resolve public ESM exports, including core's built .js graph, before relocating into /tmp.
  // The canonical validation gate builds workspace dependencies before running package tests.
  if (!specifier.startsWith('.') && !specifier.startsWith('/')) return import.meta.resolve(specifier)

  const dependency = resolve(dirname(filename), specifier)
  const compiled = outputs.get(dependency)
  if (compiled) return pathToFileURL(compiled).href
  return pathToFileURL(sourceModule(dependency)).href
}

/** Finds the TypeScript module behind a `.js` specifier or one without an extension, as Vite resolves the source. */
const sourceModule = (dependency: string): string => {
  if (existsSync(dependency)) return dependency
  if (dependency.endsWith('.js') && existsSync(`${dependency.slice(0, -3)}.ts`)) return `${dependency.slice(0, -3)}.ts`
  if (existsSync(`${dependency}.ts`)) return `${dependency}.ts`
  return dependency
}

beforeAll(async () => {
  const compiler: unknown = await import(pathToFileURL(astroRequire.resolve('@astrojs/compiler-rs')).href)
  if (!isCompilerModule(compiler)) throw new Error('Expected the Astro compiler to export transform.')

  const outputDirectory = await mkdtemp(join(tmpdir(), 'lumen-small-chart-axes-'))
  directory = outputDirectory
  const files = [
    './components/Chart.astro',
    './components/Button.astro',
    './components/ChartDatumActions.astro',
    './internal/ChartInspection.astro',
    './components/BarChart.astro',
    './components/LineChart.astro',
    './components/PieChart.astro',
    './components/RangeChart.astro',
    './components/ComboChart.astro',
    './components/ScatterChart.astro',
    './components/Heatmap.astro',
    './components/CalendarHeatmap.astro',
    './internal/ComparisonChart.astro',
    './components/BulletChart.astro',
    './components/BoxPlot.astro',
    './components/LollipopChart.astro',
    './components/DumbbellChart.astro'
  ]
  const outputs = new Map(
    files.map(file => [
      fileURLToPath(new URL(file, import.meta.url)),
      join(outputDirectory, `${basename(file, '.astro')}.ts`)
    ])
  )

  for (const [filename, output] of outputs) {
    const source = await readFile(filename, 'utf8')
    const { code } = compiler.transform(source, {
      compact: false,
      filename,
      internalURL: astroRequire.resolve('@astrojs/runtime/compiler-runtime'),
      resolvePath: (specifier: string) => resolveImport(specifier, filename, outputs)
    })
    const relocated = code.replaceAll(
      /\b(from\s+)(['"])([^'"\n]+)\2/gu,
      (_match: string, prefix: string, quote: string, specifier: string) =>
        `${prefix}${quote}${resolveImport(specifier, filename, outputs)}${quote}`
    )
    // Stylesheets do not affect markup, and the temporary files have no matching CSS directory.
    await writeFile(output, relocated.replaceAll(/^import ['"][^'"]+\.css['"];?$/gmu, ''))
  }

  for (const [filename, output] of outputs) {
    const compiled: unknown = await import(pathToFileURL(output).href)
    const component: unknown =
      typeof compiled === 'object' && compiled !== null ? Reflect.get(compiled, 'default') : undefined
    if (!isAstroComponent(component)) throw new Error(`Expected ${filename} to compile to an Astro component.`)
    components.set(basename(filename, '.astro'), component)
  }
  container = await AstroContainer.create()
})

afterAll(async () => {
  if (directory) await rm(directory, { force: true, recursive: true })
})

const render = async (name: string, props: Record<string, unknown>): Promise<HTMLElement> => {
  const component = components.get(name)
  if (!component) throw new Error(`Missing compiled chart ${name}`)
  const html = await container.renderToString(component, { props })
  return new jsdom.JSDOM(html).window.document.body
}

const ticksOf = (host: HTMLElement): HTMLElement[] => [
  ...host.querySelectorAll<HTMLElement>('.ui-bullet-chart__ticks > span')
]

describe('small Astro chart axes', () => {
  it.each(['LollipopChart', 'DumbbellChart'])(
    'rounds automatic %s bounds while retaining exact observations',
    async name => {
      const host = await render(name, { data: [{ id: 'a', label: 'A', value: 83, reference: 67 }] })
      const ticks = ticksOf(host)
      expect(ticks.map(tick => tick.textContent)).toEqual(['0', '25', '50', '75', '100'])
      expect(ticks.map(tick => tick.style.left)).toEqual(['0%', '25%', '50%', '75%', '100%'])
      expect(ticks.map(tick => tick.style.transform)).toEqual([
        'translateX(0%)',
        'translateX(-50%)',
        'translateX(-50%)',
        'translateX(-50%)',
        'translateX(-100%)'
      ])
      expect(host.querySelector<HTMLElement>('.ui-comparison-chart__dot')?.style.left).toBe('83%')
      expect(host.querySelector('tbody')?.textContent).toContain('83')
    }
  )

  it('places bullet ticks on the explicit domain and keeps the exact value and target', async () => {
    const host = await render('BulletChart', { value: 67, target: 83, domain: { min: -3, max: 87 } })
    const ticks = ticksOf(host)
    expect(ticks.map(tick => tick.textContent)).toEqual(['0', '20', '40', '60', '80'])
    for (const tick of ticks) {
      expect(Number.parseFloat(tick.style.left)).toBeCloseTo(((Number(tick.textContent) + 3) / 90) * 100)
      expect(tick.style.transform).toBe('translateX(-50%)')
    }
    const cells = [...host.querySelectorAll('tbody td')].map(cell => cell.textContent)
    expect(cells).toEqual(['67', '83'])
  })

  it('positions box ticks by value while preserving exact whisker and outlier text', async () => {
    const host = await render('BoxPlot', {
      data: [{ id: 'a', label: 'A', min: 43, q1: 76, median: 112, q3: 155, max: 187, outliers: [188] }],
      domain: { min: 41, max: 189 }
    })
    const ticks = ticksOf(host)
    expect(ticks.map(tick => tick.textContent)).toEqual(['50', '75', '100', '125', '150', '175'])
    for (const tick of ticks) {
      expect(Number.parseFloat(tick.style.left)).toBeCloseTo(((Number(tick.textContent) - 41) / 148) * 100)
    }
    expect([...host.querySelectorAll('tbody td')].map(cell => cell.textContent)).toEqual([
      '43',
      '76',
      '112',
      '155',
      '187',
      '188'
    ])
  })
})

describe('Cartesian chart sizing', () => {
  const series = [
    {
      id: 'sales',
      label: 'Sales',
      data: [
        { x: 'Jan', y: 10 },
        { x: 'Feb', y: 20 }
      ]
    }
  ]
  const data = [
    { x: 'Jan', low: 5, high: 10 },
    { x: 'Feb', low: 15, high: 20 }
  ]

  it.each([
    ['BarChart', 240],
    ['LineChart', 240],
    ['RangeChart', 320],
    ['ComboChart', 320]
  ] as const)('%s preserves its default frame and accepts validated size props', async (name, defaultHeight) => {
    const props =
      name === 'RangeChart'
        ? { data }
        : { series: name === 'ComboChart' ? series.map(item => ({ ...item, mark: 'bar' })) : series }
    const defaultChart = await render(name, props)
    expect(defaultChart.querySelector('.ui-chart__plot > svg')?.getAttribute('viewBox')).toBe(
      `0 0 640 ${defaultHeight}`
    )
    for (const size of [
      { width: 800, height: 360, expected: '0 0 800 360' },
      { width: -1, height: 0, expected: '0 0 240 240' },
      { width: Number.NaN, height: Number.POSITIVE_INFINITY, expected: `0 0 640 ${defaultHeight}` }
    ]) {
      const host = await render(name, { ...props, width: size.width, height: size.height })
      expect(host.querySelector('.ui-chart__plot > svg')?.getAttribute('viewBox')).toBe(size.expected)
      expect(host.querySelector('figure')?.hasAttribute('width')).toBe(false)
      expect(host.querySelector('figure')?.hasAttribute('height')).toBe(false)
      expect(host.querySelector('table')?.textContent).toContain('Jan')
      expect(host.innerHTML).not.toMatch(/NaN|Infinity/u)
    }
  })
})

describe('chart plot names', () => {
  const series = [
    {
      id: 'sales',
      label: 'Sales',
      data: [
        { x: 'Jan', y: 10 },
        { x: 'Feb', y: 20 }
      ]
    }
  ]
  const scatterSeries = series.map(item => ({
    ...item,
    data: item.data.map((datum, index) => ({ ...datum, x: index }))
  }))
  const heatmapData = [
    { x: 'Mon', y: 'AM', value: 3 },
    { x: 'Tue', y: 'AM', value: 8 }
  ]
  const rangeData = [
    { x: 'Jan', low: 5, high: 10 },
    { x: 'Feb', low: 15, high: 20 }
  ]
  const calendarData = [
    { date: '2026-01-05', value: 2 },
    { date: '2026-01-06', value: 4 }
  ]
  const charts: readonly (readonly [string, Record<string, unknown>])[] = [
    ['BarChart', { series }],
    ['LineChart', { series }],
    ['ScatterChart', { series: scatterSeries }],
    ['Heatmap', { data: heatmapData }],
    ['RangeChart', { data: rangeData }],
    ['ComboChart', { series: series.map(item => ({ ...item, mark: 'bar' })) }],
    ['CalendarHeatmap', { data: calendarData, endDate: '2026-01-11', startDate: '2026-01-05' }]
  ]

  // CalendarHeatmap's scrollable plot is a labelled group; the other plots are regions.
  const plotName = (host: HTMLElement): string | null | undefined =>
    host
      .querySelector('.ui-chart__plot[role="region"], .ui-calendar-heatmap__plot[role="group"]')
      ?.getAttribute('aria-label')

  it.each(charts)('%s names its plot from aria-label, then heading, then the data label', async (name, props) => {
    const labelled = await render(name, { ...props, 'aria-label': 'Sales by month', heading: 'Sales' })
    expect(plotName(labelled)).toBe('Sales by month')
    // The disclosure table keeps the generic data label; the plot region carries the chart's name.
    expect(labelled.querySelector('.ui-chart__data [role="group"]')?.getAttribute('aria-label')).toBe('Chart data')

    const headed = await render(name, { ...props, heading: 'Sales', labels: { chartData: 'Sales data' } })
    expect(plotName(headed)).toBe('Sales')

    const custom = await render(name, { ...props, labels: { chartData: 'Sales data' } })
    expect(plotName(custom)).toBe('Sales data')

    expect(plotName(await render(name, props))).toBe('Chart data')
  })
})

describe('chart presentation and series stroke treatments', () => {
  it.each(['en-US', 'de-DE', 'hi-IN'])('reserves the rendered localized scatter value labels for %s', async locale => {
    const host = await render('ScatterChart', {
      lang: locale,
      domain: { min: 0, max: 3000000 },
      series: [
        {
          id: 'a',
          label: 'A',
          data: [
            { x: 0, y: 0 },
            { x: 1, y: 3000000 }
          ]
        }
      ]
    })
    const labels = [...host.querySelectorAll('.ui-chart__grid text')].map(tick => tick.textContent ?? '')
    // A grouped label longer than five characters switches the whole axis to compact notation.
    expect(labels).toContain(new Intl.NumberFormat(locale, { notation: 'compact' }).format(3000000))
    const line = host.querySelector('.ui-chart__grid line')
    if (!line) throw new Error('Expected scatter value grid')
    // The plot starts after the widest rendered label at the 22-unit maximum font size plus its gap.
    expect(Number(line.getAttribute('x1'))).toBeGreaterThanOrEqual(getLumenChartAxisPadding(labels, 0, 22))
  })

  it.each(['solid', 'dashed', 'dotted'] as const)('renders %s strokes for lines and combo lines', async dash => {
    const series = [
      {
        id: 'a',
        label: 'A',
        dash,
        data: [
          { x: 'Jan', y: 10 },
          { x: 'Feb', y: 20 }
        ]
      }
    ]
    for (const name of ['LineChart', 'ComboChart']) {
      const host = await render(name, { series: series.map(item => ({ ...item, mark: 'area' })), area: true })
      expect(host.querySelector('.ui-line-chart__line')?.getAttribute('data-ui-chart-dash')).toBe(dash)
      expect(host.querySelectorAll('.ui-line-chart__area[data-ui-chart-dash]')).toHaveLength(0)
    }
  })

  it('accepts bare pie presentation while preserving accessible data', async () => {
    const host = await render('PieChart', {
      presentation: 'bare',
      series: { id: 'a', label: 'A', data: [{ x: 'Jan', y: 10 }] }
    })
    expect(host.querySelector('figure')?.classList.contains('ui-chart--bare')).toBe(true)
    expect(host.querySelector('tbody')?.textContent).toContain('Jan')
  })
})
