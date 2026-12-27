// @vitest-environment jsdom
// cspell:words silla sillas
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { createLumenSeatRows } from '@santi020k/lumen-core'
import { experimental_AstroContainer as AstroContainer } from 'astro/container'
import { afterAll, afterEach, beforeAll, describe, expect, test as it } from 'vitest'

import { runtimeController as seatMap } from './runtime/controllers/seat-map.js'
import { runtimeFeatures } from './runtime/features.js'
import { matchesScope } from './runtime/scope.js'

type AstroComponent = Parameters<AstroContainer['renderToString']>[0]

interface CompilerModule {
  transform: (source: string, options: Record<string, unknown>) => { code: string }
}

const isCompilerModule = (value: unknown): value is CompilerModule =>
  typeof value === 'object' && value !== null && typeof Reflect.get(value, 'transform') === 'function'

const isAstroComponent = (value: unknown): value is AstroComponent =>
  typeof value === 'function' && Reflect.get(value, 'isAstroComponentFactory') === true

const astroRequire = createRequire(createRequire(import.meta.url).resolve('astro/package.json'))
// Vite rewrites a literal `new URL('./…')` to an asset address in a jsdom suite, so join paths instead.
const packageDirectory = dirname(fileURLToPath(import.meta.url))

let container: AstroContainer
let directory: string
let SeatMap: AstroComponent

/** Compiles a component as a build does; its stylesheets don't affect markup. */
const compile = async (name: string): Promise<AstroComponent> => {
  const compiler: unknown = await import(pathToFileURL(astroRequire.resolve('@astrojs/compiler-rs')).href)

  if (!isCompilerModule(compiler)) throw new Error('Expected the Astro compiler to export transform.')

  const filename = join(packageDirectory, 'components', `${name}.astro`)
  const { code } = compiler.transform(await readFile(filename, 'utf8'), {
    compact: false,
    filename,
    internalURL: astroRequire.resolve('@astrojs/runtime/compiler-runtime'),
    resolvePath: (specifier: string) => specifier
  })
  const path = join(directory, `${name}.ts`)

  await writeFile(path, code.replaceAll(/^import ['"][^'"]+\.css['"];?$/gmu, ''))

  const compiled: unknown = await import(path)
  const component: unknown =
    typeof compiled === 'object' && compiled !== null ? Reflect.get(compiled, 'default') : undefined

  if (!isAstroComponent(component)) throw new Error(`Expected ${name} to compile to an Astro component.`)

  return component
}

const render = async (props: Record<string, unknown>): Promise<HTMLElement> => {
  document.body.innerHTML = `<form>${await container.renderToString(SeatMap, {
    props: { label: 'Choose your seats', ...props }
  })}</form>`

  const root = document.querySelector<HTMLElement>('.ui-seat-map')

  if (!root) throw new Error('Expected a seat map')

  return root
}

const input = (id: string): HTMLInputElement => {
  const seat = document.querySelector<HTMLInputElement>(`input[value="${id}"]`)

  if (!seat) throw new Error(`Expected seat ${id}`)

  return seat
}

const submitted = (): FormDataEntryValue[] => {
  const form = document.querySelector('form')

  if (!form) throw new Error('Expected a form')

  return new FormData(form).getAll('seats')
}

beforeAll(async () => {
  // A jsdom suite only imports modules from inside the repository, which ignores `.tmp-*`.
  directory = await mkdtemp(join(packageDirectory, '.tmp-seat-map-'))

  SeatMap = await compile('SeatMap')

  container = await AstroContainer.create()
}, 60_000)

afterAll(async () => {
  await rm(directory, { force: true, recursive: true })
})

afterEach(() => {
  seatMap.cleanup()

  document.body.replaceChildren()
})

describe('SeatMap markup', () => {
  it('submits native checkboxes without a script', async () => {
    const root = await render({ defaultValue: ['A1', 'B2'], max: 4, name: 'seats', plan: 'oxh#\now o' })

    expect(root.localName).toBe('fieldset')
    expect(root.querySelector('legend')?.textContent).toBe('Choose your seats')
    expect(root.dataset).toMatchObject({ layout: 'rows', max: '4', size: 'md', slot: 'seat-map', uiSeatMap: '' })
    expect(submitted()).toEqual(['A1', 'B2'])

    input('A1').click()

    expect(submitted()).toEqual(['B2'])
    expect([...root.querySelectorAll<HTMLInputElement>('input:disabled')].map(seat => seat.value)).toEqual([
      'A2',
      'A3',
      'A4'
    ])
    expect(root.innerHTML).not.toContain('<script')
  })

  it('names rows and seats and keeps drawn text away from screen readers', async () => {
    const root = await render({
      rows: [{ label: '12', note: 'Exit', seats: [{ id: '12A', label: 'A', note: 'Window', tier: 'legroom' }, null] }],
      tiers: [{ id: 'legroom', label: 'Extra legroom', price: '$24', tone: 'accent' }]
    })
    const seat = input('12A').closest<HTMLElement>('.ui-seat-map__seat')

    expect(root.querySelector('.ui-seat-map__row')?.getAttribute('aria-label')).toContain('Row 12, 1 of 1 free')
    expect(input('12A').getAttribute('aria-label')).toBe('Seat A, Window, Extra legroom, $24')
    expect(seat?.dataset).toMatchObject({ seat: '12A', status: 'available', tierTone: 'accent' })
    expect(root.querySelector('.ui-seat-map__key')?.getAttribute('aria-hidden')).toBe('true')
    expect(root.querySelector('.ui-seat-map__key-item')?.textContent.trim()).toBe('Extra legroom, $24')

    for (const mark of root.querySelectorAll('.ui-seat-map__row-label, .ui-seat-map__note'))
      expect(mark.getAttribute('aria-hidden')).toBe('true')
  })

  it.each(['rows', 'arc', 'cabin', 'tables'])('places every seat of the %s layout', async layout => {
    const root = await render({ layout, rows: createLumenSeatRows({ pattern: 'AB CD', rows: 2 }) })
    const seats = [...root.querySelectorAll<HTMLElement>('.ui-seat-map__plan .ui-seat-map__seat')]
    const places = seats.map(seat => seat.getAttribute('style'))

    expect(seats).toHaveLength(8)
    expect(new Set(places)).toHaveLength(8)

    for (const place of places) expect(place).toMatch(/^--ui-seat-x:[\d.]+;--ui-seat-y:[\d.]+;?$/u)

    expect(root.dataset.layout).toBe(layout)
    expect(root.querySelector('.ui-seat-map__stage') !== null).toBe(layout === 'arc')
    expect(root.querySelector('.ui-seat-map__table') !== null).toBe(layout === 'tables')
    expect(root.querySelector('.ui-seat-map__column-label') !== null).toBe(['cabin', 'rows'].includes(layout))
  })

  it('disables the fieldset and leaves each seat with its own status', async () => {
    const root = await render({ defaultValue: ['A1'], disabled: true, name: 'seats', plan: 'oo' })

    expect(root.hasAttribute('disabled')).toBe(true)
    expect(input('A1').hasAttribute('disabled')).toBe(false)
    expect(submitted()).toEqual([])
  })

  it.each([
    ['readOnly', { plan: 'xxo\nhoo', readOnly: true }, 'Choose your seats, 2 of 6 taken, 1 held'],
    ['capacity', { capacity: { taken: 52, total: 80 } }, 'Choose your seats, 52 of 80 taken']
  ])('renders %s as a figure that loads no controller', async (_name, props, name) => {
    const root = await render({ ...props, disabled: true, max: 2, required: true })
    const plan = root.querySelector('.ui-seat-map__plan')

    expect(root.localName).toBe('figure')
    expect(root.hasAttribute('data-readonly')).toBe(true)
    expect(root.querySelector('input')).toBeNull()
    expect(root.querySelector('figcaption')?.textContent).toBe('Choose your seats')
    expect(plan?.getAttribute('role')).toBe('img')
    expect(plan?.getAttribute('aria-label')).toBe(name)
    expect(root.querySelector('output')?.textContent).toBe(name.slice('Choose your seats, '.length))
    expect(root.hasAttribute('disabled')).toBe(false)

    expect(runtimeFeatures.filter(({ selector }) => matchesScope(root, selector))).toEqual([])
  })

  it('hides the key and keeps the summary for screen readers', async () => {
    const root = await render({ plan: 'oo', showKey: false, showSummary: false })

    expect(root.querySelector('.ui-seat-map__key')).toBeNull()
    expect(root.querySelector('output')?.className).toBe('ui-seat-map__summary ui-sr-only')
  })
})

describe('seat map runtime', () => {
  it('loads only its own controller for an interactive map', async () => {
    const root = await render({ plan: 'oo' })

    const loaded = runtimeFeatures.filter(({ selector }) => matchesScope(root, selector))

    expect(loaded.map(({ name }) => name)).toEqual(['seat-map'])
  })

  it('adds one tab stop, the maximum and the localized summary, and gives them back', async () => {
    const root = await render({
      labels: { full: 'Máximo {max}', none: 'Ninguna silla', selected: '{count} sillas: {seats}' },
      max: 1,
      name: 'seats',
      plan: 'ooo'
    })
    const changes: unknown[] = []

    root.addEventListener('ui:seat-map-change', event => {
      if (event instanceof CustomEvent) changes.push(event.detail)
    })

    seatMap.init(document)

    seatMap.init(document)

    expect(root.querySelectorAll('input[tabindex="0"]')).toHaveLength(1)

    input('A1').click()

    input('A3').click()

    expect(submitted()).toEqual(['A3'])
    expect(changes).toEqual([{ selected: ['A1'] }, { selected: ['A3'] }])
    expect(root.querySelector('output')?.textContent).toBe('1 sillas: A3')

    seatMap.cleanup()

    expect(root.querySelector('input[tabindex]')).toBeNull()

    input('A1').click()

    expect(submitted()).toEqual(['A1', 'A3'])
  })

  it('asks for a seat with the localized message until one is chosen', async () => {
    await render({ labels: { required: 'Elige una silla' }, plan: 'xoo', required: true })

    seatMap.init(document)

    expect(input('A2').validationMessage).toBe('Elige una silla')

    input('A3').click()

    expect(document.querySelector('form')?.checkValidity()).toBe(true)
  })

  it('releases a map that left the page', async () => {
    const root = await render({ plan: 'oo' })

    seatMap.init(document)

    root.remove()

    seatMap.init(document)

    expect(root.querySelector('input[tabindex]')).toBeNull()
  })

  it.each([
    ['another adapter', '<div data-ui-owner="react"></div>'],
    ['Elements', '<lumen-seat-map></lumen-seat-map>']
  ])('leaves maps of %s alone', async (_name, markup) => {
    const root = await render({ plan: 'oo' })

    root.insertAdjacentHTML('beforebegin', markup)

    root.previousElementSibling?.append(root)

    seatMap.init(document)

    expect(root.querySelector('input[tabindex]')).toBeNull()
  })
})
