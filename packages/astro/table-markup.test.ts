import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { basename, dirname, extname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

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

// Load Icon.astro's catalog up front using the same built entry as the relocated fixtures.
await import(import.meta.resolve('@santi020k/lumen-core/icons'))

if (!isJsdomModule(jsdom)) throw new Error('Expected jsdom to export its JSDOM constructor.')

const components = new Map<string, AstroComponent>()
let directory: string | undefined
let container: AstroContainer

/** Temporary compiled components still load their dependencies from the repository. */
const resolveImport = (specifier: string, filename: string, outputs: ReadonlyMap<string, string>): string => {
  if (specifier.startsWith('file:') || specifier.startsWith('node:') || specifier.endsWith('.css')) return specifier
  // Public ESM exports resolve to core's built graph; the validation gate builds it before tests.
  if (!specifier.startsWith('.') && !specifier.startsWith('/')) return import.meta.resolve(specifier)

  const dependency = resolve(dirname(filename), specifier)
  const compiled = outputs.get(dependency)

  if (compiled) return pathToFileURL(compiled).href

  // Imports without an extension and `.js` imports of TypeScript helpers, such as `../internal/render-id`.
  const typescript = `${extname(dependency) === '.js' ? dependency.slice(0, -3) : dependency}.ts`

  return pathToFileURL(!existsSync(dependency) && existsSync(typescript) ? typescript : dependency).href
}

beforeAll(async () => {
  const compiler: unknown = await import(pathToFileURL(astroRequire.resolve('@astrojs/compiler-rs')).href)

  if (!isCompilerModule(compiler)) throw new Error('Expected the Astro compiler to export transform.')

  const outputDirectory = await mkdtemp(join(tmpdir(), 'lumen-table-markup-'))

  directory = outputDirectory

  const files = [
    './internal/ScrollCue.astro',
    './components/Button.astro',
    './components/Icon.astro',
    './components/Table.astro',
    './components/TableCell.astro',
    './components/DataTable.astro',
    './components/Avatar.astro',
    './components/Badge.astro',
    './components/Progress.astro'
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

const render = async (
  name: string,
  props: Record<string, unknown>,
  slots: Record<string, string> = {}
): Promise<HTMLElement> => {
  const component = components.get(name)

  if (!component) throw new Error(`Missing compiled component ${name}`)

  const html = await container.renderToString(component, { props, slots })

  return new jsdom.JSDOM(html).window.document.body
}

const element = (host: ParentNode, selector: string): Element => {
  const found = host.querySelector(selector)

  if (!found) throw new Error(`Missing ${selector}`)

  return found
}

const classesOf = (host: ParentNode, selector: string): string[][] =>
  [...host.querySelectorAll(selector)].map(node => [...node.classList])

describe('Table layouts', () => {
  it('adds the condensed layout and sticky header markers to the wrapper', async () => {
    const host = await render('Table', { layout: 'condensed', stickyHeader: true }, { default: '<table></table>' })
    const wrapper = element(host, '[data-slot="table"]')

    expect([...wrapper.classList]).toEqual([
      'ui-table-wrap',
      'ui-table-wrap--sticky-header',
      'ui-table-wrap--condensed'
    ])
  })

  it('keeps the default scroll wrapper free of layout and sticky markers', async () => {
    const host = await render('Table', {}, { default: '<table></table>' })

    expect([...element(host, '[data-slot="table"]').classList]).toEqual(['ui-table-wrap'])
    expect(host.querySelector('[data-ui-scroll-cue]')).toBeNull()
  })

  it('offers the scroll cue to condensed tables but not to records', async () => {
    const condensed = await render('Table', { layout: 'condensed', scrollCue: true }, { default: '<table></table>' })
    const records = await render('Table', { layout: 'records', scrollCue: true }, { default: '<table></table>' })
    const viewport = element(condensed, '[data-scroll-cue-viewport]')

    expect(element(condensed, '[data-scroll-cue-message]').textContent).toContain('Scroll horizontally to compare')
    expect(viewport.getAttribute('role')).toBe('region')
    expect(viewport.getAttribute('tabindex')).toBe('0')
    expect(viewport.getAttribute('aria-label')).toBe('Table')
    expect(records.querySelector('[data-ui-scroll-cue]')).toBeNull()
  })

  it('makes a sticky-header wrapper a focusable, named region whose authored attributes win', async () => {
    const sticky = element(
      await render('Table', { stickyHeader: true }, { default: '<table></table>' }),
      '[data-slot="table"]'
    )
    const labelled = element(
      await render('Table', { 'aria-labelledby': 'plans', stickyHeader: true }, { default: '<table></table>' }),
      '[data-slot="table"]'
    )
    const named = element(
      await render(
        'Table',
        { 'aria-label': 'Plans', role: 'group', stickyHeader: true, tabindex: -1 },
        { default: '<table></table>' }
      ),
      '[data-slot="table"]'
    )
    const plain = element(await render('Table', {}, { default: '<table></table>' }), '[data-slot="table"]')

    expect(sticky.getAttribute('role')).toBe('region')
    expect(sticky.getAttribute('tabindex')).toBe('0')
    expect(sticky.getAttribute('aria-label')).toBe('Table')
    expect(labelled.getAttribute('aria-labelledby')).toBe('plans')
    expect(labelled.hasAttribute('aria-label')).toBe(false)
    expect(labelled.getAttribute('role')).toBe('region')
    expect(named.getAttribute('aria-label')).toBe('Plans')
    expect(named.getAttribute('role')).toBe('group')
    expect(named.getAttribute('tabindex')).toBe('-1')
    expect(plain.hasAttribute('role')).toBe(false)
    expect(plain.hasAttribute('tabindex')).toBe(false)
    expect(plain.hasAttribute('aria-label')).toBe(false)
  })
})

const people = [
  { key: 'name', header: 'Name' },
  { key: 'email', header: 'Email', secondary: true },
  { key: 'team', header: 'Team', secondary: true },
  { key: 'role', header: 'Role', record: 'meta' },
  { key: 'balance', header: 'Balance', numeric: true, record: 'trailing' },
  { key: 'notes', header: 'Notes', record: 'wide' },
  { key: 'actions', header: 'Actions', record: 'actions' }
]

const ada = {
  id: 'ada',
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  team: 'Research',
  role: 'Owner',
  balance: '1,024',
  notes: 'Prefers email',
  actions: 'Edit'
}

/** A cell parses only inside a row, so the rendered cell is wrapped in a table before reading it. */
const renderCell = async (props: Record<string, unknown>, content = ''): Promise<Element> => {
  const component = components.get('TableCell')

  if (!component) throw new Error('Missing compiled component TableCell')

  const html = await container.renderToString(component, { props, slots: { default: content } })
  const cell = new jsdom.JSDOM(`<table><tbody><tr>${html}</tr></tbody></table>`).window.document.querySelector(
    '[data-slot="table-cell"]'
  )

  if (!cell) throw new Error('Missing the rendered table cell')

  return cell
}

describe('TableCell', () => {
  it('marks a body cell with its record slot, numeric marker and label', async () => {
    const cell = await renderCell({ label: 'Amount', numeric: true, record: 'trailing' }, '$1,240.00')

    expect(cell.tagName).toBe('TD')
    expect([...cell.classList]).toEqual(['ui-table__cell--trailing'])
    expect(cell.getAttribute('data-numeric')).toBe('true')
    expect(cell.hasAttribute('scope')).toBe(false)
    expect(cell.querySelector('.ui-table__label')?.outerHTML).toBe(
      '<span class="ui-table__label" aria-hidden="true">Amount</span>'
    )
    expect(cell.textContent).toBe('Amount$1,240.00')
  })

  it('keeps only title and secondary on column headers, and body classes on row headers', async () => {
    const title = await renderCell({ header: true, label: 'Ignored', record: 'title' }, 'Customer')
    const actions = await renderCell({ header: true, record: 'actions' })
    const rowHeader = await renderCell({ class: 'plan', header: true, record: 'wide', scope: 'row', secondary: true })

    expect(title.tagName).toBe('TH')
    expect(title.getAttribute('scope')).toBe('col')
    expect([...title.classList]).toEqual(['ui-table__cell--title'])
    expect(title.querySelector('.ui-table__label')).toBeNull()
    expect([...actions.classList]).toEqual([])
    expect(rowHeader.getAttribute('scope')).toBe('row')
    expect([...rowHeader.classList]).toEqual(['ui-table__cell--wide', 'ui-table__cell--secondary', 'plan'])
  })
})

describe('DataTable record slots', () => {
  it('makes the first column the title and marks every slot on headers and cells', async () => {
    const host = await render('DataTable', { columns: people, layout: 'records', rows: [ada] })

    expect(classesOf(host, 'thead th')).toEqual([
      ['ui-table__cell--title'],
      ['ui-table__cell--secondary'],
      ['ui-table__cell--secondary'],
      [],
      [],
      [],
      []
    ])
    expect(classesOf(host, 'tbody td')).toEqual([
      ['ui-table__cell--title'],
      ['ui-table__cell--secondary'],
      ['ui-table__cell--secondary'],
      ['ui-table__cell--meta'],
      ['ui-table__cell--trailing'],
      ['ui-table__cell--wide'],
      ['ui-table__cell--actions']
    ])
  })

  it('honors an explicit title column instead of the first column', async () => {
    const host = await render('DataTable', {
      columns: [
        { key: 'balance', header: 'Balance' },
        { key: 'name', header: 'Name', record: 'title' }
      ],
      rows: [ada]
    })

    expect(classesOf(host, 'thead th')).toEqual([[], ['ui-table__cell--title']])
    expect(classesOf(host, 'tbody td')).toEqual([[], ['ui-table__cell--title']])
  })

  it('gives every header an explicit column header role', async () => {
    const host = await render('DataTable', { columns: people, layout: 'records', rows: [ada] })

    expect([...host.querySelectorAll('th')].map(header => header.getAttribute('role'))).toEqual(
      people.map(() => 'columnheader')
    )
  })

  it('folds secondary values into the title cell in column order and skips empty ones', async () => {
    const host = await render('DataTable', {
      columns: people,
      rows: [ada, { ...ada, id: 'grace', name: 'Grace Hopper', email: '', team: 'Compilers' }]
    })
    const folds = [...host.querySelectorAll('tbody td.ui-table__cell--title')].map(cell =>
      [...cell.querySelectorAll('.ui-table__meta.ui-table__narrow > span')].map(value => value.textContent)
    )

    expect(folds).toEqual([['ada@example.com', 'Research'], ['Compilers']])
    expect(element(host, 'tbody td.ui-table__cell--title').getAttribute('data-sort-value')).toBe('Ada Lovelace')
    expect(host.querySelectorAll('td:not(.ui-table__cell--title) .ui-table__meta')).toHaveLength(0)
  })

  it('never folds a secondary title column into itself', async () => {
    const host = await render('DataTable', {
      columns: [
        { key: 'name', header: 'Name', record: 'title', secondary: true },
        { key: 'email', header: 'Email', secondary: true }
      ],
      rows: [ada]
    })
    const title = element(host, 'tbody td.ui-table__cell--title')

    expect([...title.querySelectorAll('.ui-table__meta > span')].map(value => value.textContent)).toEqual([
      'ada@example.com'
    ])
  })

  it('keeps only the first explicit title column', async () => {
    const host = await render('DataTable', {
      columns: [
        { key: 'name', header: 'Name' },
        { key: 'email', header: 'Email', record: 'title' },
        { key: 'team', header: 'Team', record: 'title', secondary: true }
      ],
      rows: [ada]
    })

    expect(classesOf(host, 'thead th')).toEqual([[], ['ui-table__cell--title'], ['ui-table__cell--secondary']])
    expect(classesOf(host, 'tbody td')).toEqual([[], ['ui-table__cell--title'], ['ui-table__cell--secondary']])
    expect(element(host, 'tbody td.ui-table__cell--title .ui-table__narrow').textContent).toBe('Research')
  })

  it('keeps secondary columns visible when no title repeats their values', async () => {
    const host = await render('DataTable', {
      columns: [
        { key: 'email', header: 'Email', secondary: true },
        { key: 'team', header: 'Team', secondary: true },
        { key: 'role', header: 'Role', record: 'meta' }
      ],
      rows: [ada]
    })
    const loading = await render('DataTable', {
      columns: [{ key: 'email', header: 'Email', secondary: true }],
      loading: true
    })

    expect(host.querySelector('.ui-table__cell--secondary, .ui-table__narrow')).toBeNull()
    expect(classesOf(host, 'tbody td')).toEqual([[], [], ['ui-table__cell--meta']])
    expect(loading.querySelector('.ui-table__cell--secondary')).toBeNull()
  })

  it.each([
    [
      'the title cell when the first column is secondary',
      [
        { key: 'email', header: 'Email', secondary: true },
        { key: 'name', header: 'Name' }
      ],
      [false, true]
    ],
    [
      'the first column that is not secondary when no column is the title',
      [
        { key: 'email', header: 'Email', secondary: true },
        { key: 'role', header: 'Role', record: 'meta' }
      ],
      [false, true]
    ],
    [
      'the first column when it is the title',
      [
        { key: 'name', header: 'Name' },
        { key: 'email', header: 'Email', secondary: true }
      ],
      [true, false]
    ]
  ])('puts the expand toggle in %s', async (_case, columns, toggles) => {
    const host = await render('DataTable', { columns, detailsKey: 'notes', rows: [ada] })
    const cells = [...element(host, 'tbody tr[data-ui-datatable-row]').children]

    expect(cells.map(cell => cell.querySelector('[data-ui-datatable-expand]') !== null)).toEqual(toggles)
  })

  it('adds no fold or sort value when no column is secondary', async () => {
    const host = await render('DataTable', { columns: [{ key: 'name', header: 'Name' }], rows: [ada] })
    const title = element(host, 'tbody td')

    expect(title.querySelector('.ui-table__meta')).toBeNull()
    expect(title.hasAttribute('data-sort-value')).toBe(false)
  })

  it('keeps record labels in records layout only', async () => {
    const records = await render('DataTable', { columns: people, layout: 'records', rows: [ada] })
    const condensed = await render('DataTable', { columns: people, layout: 'condensed', rows: [ada] })

    expect(records.querySelectorAll('tbody .ui-table__label')).toHaveLength(people.length)
    expect(condensed.querySelectorAll('.ui-table__label')).toHaveLength(0)
  })
})

describe('DataTable layout and sticky header', () => {
  it.each([
    ['scroll', ['ui-data-table']],
    ['records', ['ui-data-table', 'ui-table-wrap--records']],
    ['condensed', ['ui-data-table', 'ui-table-wrap--condensed']]
  ])('marks the %s layout on the root', async (layout, classes) => {
    const host = await render('DataTable', { columns: people, layout, rows: [ada] })
    const root = element(host, '[data-ui-datatable]')

    expect([...root.classList]).toEqual(classes)
    expect(root.getAttribute('data-layout')).toBe(layout)
  })

  it('adds the sticky header marker to the root', async () => {
    const host = await render('DataTable', { columns: people, rows: [ada], stickyHeader: true })

    expect(element(host, '[data-ui-datatable]').classList.contains('ui-table-wrap--sticky-header')).toBe(true)
  })

  it('makes a sticky-header root a focusable, named region whose authored attributes win', async () => {
    const sticky = element(
      await render('DataTable', { columns: people, rows: [ada], stickyHeader: true }),
      '[data-ui-datatable]'
    )
    const named = element(
      await render('DataTable', {
        'aria-label': 'Members',
        columns: people,
        role: 'group',
        rows: [ada],
        stickyHeader: true,
        tabindex: -1
      }),
      '[data-ui-datatable]'
    )
    const labelled = element(
      await render('DataTable', { 'aria-labelledby': 'members', columns: people, rows: [ada], stickyHeader: true }),
      '[data-ui-datatable]'
    )
    const plain = element(await render('DataTable', { columns: people, rows: [ada] }), '[data-ui-datatable]')

    expect([sticky.getAttribute('role'), sticky.getAttribute('tabindex'), sticky.getAttribute('aria-label')]).toEqual([
      'region',
      '0',
      'Table'
    ])
    expect([named.getAttribute('role'), named.getAttribute('tabindex'), named.getAttribute('aria-label')]).toEqual([
      'group',
      '-1',
      'Members'
    ])
    expect(labelled.hasAttribute('aria-label')).toBe(false)
    expect(labelled.getAttribute('aria-labelledby')).toBe('members')
    expect(plain.hasAttribute('role')).toBe(false)
    expect(plain.hasAttribute('tabindex')).toBe(false)
  })
})

describe('DataTable loading and empty states', () => {
  it('renders three hidden placeholder rows and a status while loading without rows', async () => {
    const host = await render('DataTable', { columns: people, loading: true })
    const root = element(host, '[data-ui-datatable]')
    const status = element(root, '.ui-sr-only[role="status"]')
    const placeholders = [...host.querySelectorAll('tbody tr')]

    expect(status.closest('[aria-busy="true"]')).toBeNull()
    expect(element(root, 'table').getAttribute('aria-busy')).toBe('true')
    expect(status.textContent).toBe('Loading rows')
    expect([...root.children]).toEqual([status, element(root, 'table')])
    expect(placeholders).toHaveLength(3)

    for (const row of placeholders) {
      expect(row.className).toBe('ui-table__skeleton-row')
      // The hidden body carries aria-hidden, so placeholder rows carry no table roles.
      expect(row.closest('tbody')?.getAttribute('aria-hidden')).toBe('true')
      expect(row.hasAttribute('aria-hidden')).toBe(false)
      expect(row.hasAttribute('role')).toBe(false)
      expect([...row.children].map(cell => cell.getAttribute('role'))).toEqual(people.map(() => null))
      expect(row.querySelectorAll('td > span.ui-skeleton.ui-skeleton--text')).toHaveLength(people.length)
    }

    // Placeholder cells follow the column slots, so hidden secondary columns stay aligned.
    expect(classesOf(element(host, 'tbody tr'), 'td')[1]).toEqual(['ui-table__cell--secondary'])
    expect(host.querySelector('.ui-table__empty')).toBeNull()
  })

  it('localizes the status and placeholder count', async () => {
    const host = await render('DataTable', {
      columns: people,
      loading: true,
      loadingLabel: 'Cargando filas',
      loadingRows: 5
    })

    expect(element(host, '[role="status"]').textContent).toBe('Cargando filas')
    expect(host.querySelectorAll('.ui-table__skeleton-row')).toHaveLength(5)
  })

  it.each([
    [Number.NaN, 3],
    [-2, 0],
    [2.8, 2],
    [1e9, 100]
  ])('normalizes loadingRows %s to %s placeholder rows', async (loadingRows, count) => {
    const host = await render('DataTable', { columns: people, loading: true, loadingRows })

    expect(host.querySelectorAll('.ui-table__skeleton-row')).toHaveLength(count)
  })

  it('keeps loaded rows and only marks the table busy while refreshing', async () => {
    const host = await render('DataTable', { columns: people, loading: true, rows: [ada] })

    expect(element(host, '[data-ui-datatable] > table').getAttribute('aria-busy')).toBe('true')
    expect(host.querySelector('[role="status"]')).not.toBeNull()
    expect(host.querySelectorAll('.ui-table__skeleton-row')).toHaveLength(0)
    expect(host.querySelectorAll('tbody [data-ui-datatable-row]')).toHaveLength(1)
  })

  it('renders a full-width empty row with the default label', async () => {
    const host = await render('DataTable', { columns: people })
    const rows = [...host.querySelectorAll('tbody tr')]
    const cell = element(host, 'td.ui-table__empty')

    expect(rows).toHaveLength(1)
    expect(rows[0]?.getAttribute('role')).toBe('row')
    expect(cell.getAttribute('role')).toBe('cell')
    expect(cell.getAttribute('colspan')).toBe(String(people.length))
    expect(cell.textContent.trim()).toBe('No records')
    expect(element(host, '[data-ui-datatable] > table').hasAttribute('aria-busy')).toBe(false)
    // The status stays mounted and empty while idle, so a later loading state is announced.
    expect(element(host, '.ui-sr-only[role="status"]').textContent).toBe('')
  })

  it('uses emptyLabel or the empty slot for the empty row', async () => {
    const labelled = await render('DataTable', { columns: people, emptyLabel: 'No invoices yet' })
    const slotted = await render(
      'DataTable',
      { columns: people, emptyLabel: 'Ignored' },
      { empty: '<p>Invite a teammate</p>' }
    )

    expect(element(labelled, '.ui-table__empty').textContent.trim()).toBe('No invoices yet')
    expect(element(slotted, '.ui-table__empty p').textContent).toBe('Invite a teammate')
    expect(element(slotted, '.ui-table__empty').textContent).not.toContain('Ignored')
  })
})

describe('row content components', () => {
  it.each([
    ['sm', ['ui-avatar', 'ui-avatar--sm']],
    ['md', ['ui-avatar']],
    ['lg', ['ui-avatar', 'ui-avatar--lg']],
    [undefined, ['ui-avatar']]
  ])('sizes Avatar %s', async (size, classes) => {
    const host = await render('Avatar', size === undefined ? { fallback: 'AL' } : { fallback: 'AL', size })

    expect([...element(host, '.ui-avatar').classList]).toEqual(classes)
  })

  it('renders the info Badge tone', async () => {
    const host = await render('Badge', { variant: 'info' }, { default: 'Beta' })
    const badge = element(host, '.ui-badge')

    expect([...badge.classList]).toEqual(['ui-badge', 'ui-badge--info'])
    expect(badge.getAttribute('data-variant')).toBe('info')
  })

  it('leads a dotted Badge with a decorative status dot', async () => {
    const dotted = await render('Badge', { dot: true, variant: 'success' }, { default: 'Active' })
    const plain = await render('Badge', {}, { default: 'Active' })
    const dot = element(dotted, '.ui-badge').firstElementChild

    expect(dot?.className).toBe('ui-status-dot')
    expect(dot?.getAttribute('aria-hidden')).toBe('true')
    expect(element(dotted, '.ui-badge').textContent.trim()).toBe('Active')
    expect(plain.querySelector('.ui-status-dot')).toBeNull()
  })

  it('keeps the plain Progress markup without showValue', async () => {
    const host = await render('Progress', { 'aria-label': 'Upload', value: 40, valueLabel: 'Ignored' })
    const root = element(host, '[role="progressbar"]')

    expect([...root.classList]).toEqual(['ui-progress'])
    expect([...root.children].map(child => child.className)).toEqual(['ui-progress__bar'])
    expect(root.hasAttribute('aria-valuetext')).toBe(false)
    expect(root.querySelector('.ui-progress__value')).toBeNull()
  })

  it('shows the rounded percentage beside a tracked bar with showValue', async () => {
    const host = await render('Progress', { 'aria-label': 'Upload', max: 3, showValue: true, value: 2 })
    const root = element(host, '[role="progressbar"]')
    const bar = element(root, '.ui-progress__track > .ui-progress__bar[data-slot="progress-indicator"]')
    const value = element(root, '.ui-progress__value')

    expect([...root.classList]).toEqual(['ui-progress', 'ui-progress--with-value'])
    expect(root.getAttribute('aria-valuenow')).toBe('2')
    expect(root.getAttribute('aria-valuemax')).toBe('3')
    expect(root.hasAttribute('aria-valuetext')).toBe(false)
    expect(bar.getAttribute('style')).toContain('width: 66.66')
    expect(value.textContent).toBe('67%')
    expect(value.getAttribute('aria-hidden')).toBe('true')
  })

  it('shows and announces a custom value label', async () => {
    const host = await render('Progress', { showValue: true, value: 3, max: 5, valueLabel: '3 of 5 files' })
    const root = element(host, '[role="progressbar"]')

    expect(element(root, '.ui-progress__value').textContent).toBe('3 of 5 files')
    expect(root.getAttribute('aria-valuetext')).toBe('3 of 5 files')
  })
})
