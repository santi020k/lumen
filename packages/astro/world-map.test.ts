// @vitest-environment jsdom
// cspell:words Japón planeado Rutas
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { experimental_AstroContainer as AstroContainer } from 'astro/container'
import { afterAll, afterEach, beforeAll, describe, expect, test as it, test, vi } from 'vitest'

import { initWorldMapControllers } from './runtime/controllers/world-map.js'

type AstroComponent = Parameters<AstroContainer['renderToString']>[0]

interface CompilerModule {
  transform: (source: string, options: Record<string, unknown>) => { code: string }
}

const isCompilerModule = (value: unknown): value is CompilerModule =>
  typeof value === 'object' && value !== null && typeof Reflect.get(value, 'transform') === 'function'

const isAstroComponent = (value: unknown): value is AstroComponent =>
  typeof value === 'function' && Reflect.get(value, 'isAstroComponentFactory') === true

const astroRequire = createRequire(createRequire(import.meta.url).resolve('astro/package.json'))

// Vite rewrites a literal `new URL('./…')` to an asset address in this jsdom suite, so join paths instead.
const packageDirectory = dirname(fileURLToPath(import.meta.url))

let directory: string
let container: AstroContainer
let WorldMap: AstroComponent

/** Compiles a component next to its compiled siblings; stylesheets don't affect markup. */
const compile = async (compiler: CompilerModule, name: string): Promise<AstroComponent> => {
  const filename = join(packageDirectory, 'components', `${name}.astro`)
  // The full icon catalog takes minutes to transform in this jsdom suite, and routes don't use it.
  const source = name === 'Icon' ? '<svg aria-hidden="true"></svg>' : await readFile(filename, 'utf8')
  const { code } = compiler.transform(source, {
    compact: false,
    filename,
    internalURL: astroRequire.resolve('@astrojs/runtime/compiler-runtime'),
    resolvePath: (specifier: string) => specifier
  })
  const path = join(directory, `${name}.ts`)

  await writeFile(
    path,
    code
      .replaceAll(/^import ['"][^'"]+\.css['"];?$/gmu, '')
      .replaceAll(
        /\bfrom\s+(['"])\.\/(\w+)\.astro\1/gu,
        (_match, _quote: string, sibling: string) => `from './${sibling}.ts'`
      )
  )

  const compiled: unknown = await import(path)
  const component: unknown =
    typeof compiled === 'object' && compiled !== null ? Reflect.get(compiled, 'default') : undefined

  if (!isAstroComponent(component)) throw new Error(`Expected ${name} to compile to an Astro component.`)

  return component
}

afterEach(() => {
  document.body.replaceChildren()
})

const required = <T>(value: T | null | undefined): T => {
  if (value === undefined || value === null) throw new Error('Missing iframe fixture')

  return value
}

const fixture = (interactive = true) => {
  document.body.innerHTML = `<figure data-ui-world-map data-interactive="${interactive}">
    <svg class="ui-world-map__plot">
      <g class="ui-world-map__countries">
        <path class="ui-world-map__country ui-world-map__country--highlighted" data-ui-world-map-country="CO" data-label="Colombia" d="M0 0L10 0L10 10Z" data-label-x="300" data-label-y="220"></path>
        <path class="ui-world-map__country" data-ui-world-map-country="JP" data-label="Japan" d="M20 0L30 0L30 10Z" data-label-x="820" data-label-y="140"></path>
      </g>

      <path class="ui-world-map__selection"></path>
    </svg>
    <span data-ui-world-map-inspection hidden></span>
    <select data-ui-world-map-select disabled>
      <option value=""></option>
      <option value="CO">Colombia</option>
      <option value="JP">Japan</option>
    </select>
  </figure>`

  const root = document.querySelector<HTMLElement>('[data-ui-world-map]')
  const colombia = document.querySelector<SVGPathElement>('[data-ui-world-map-country="CO"]')
  const japan = document.querySelector<SVGPathElement>('[data-ui-world-map-country="JP"]')
  const label = document.querySelector<HTMLSpanElement>('[data-ui-world-map-inspection]')
  const select = document.querySelector<HTMLSelectElement>('[data-ui-world-map-select]')

  if (!root || !colombia || !japan || !label || !select) throw new Error('Expected world map fixture')

  return { colombia, japan, label, root, select }
}

test.each(['document', 'root'])('iframe maps use their owning realm when initialized from %s', scope => {
  const source = fixture().root.outerHTML
  const iframe = document.createElement('iframe')
  document.body.append(iframe)
  const owner = required(iframe.contentDocument)
  const view = required(owner.defaultView)
  owner.body.innerHTML = source
  const root = required(owner.querySelector<HTMLElement>('[data-ui-world-map]'))
  const path = required(owner.querySelector<SVGPathElement>('[data-ui-world-map-country="CO"]'))
  const selected = vi.fn()
  root.addEventListener('ui:world-map-select', selected)
  initWorldMapControllers(scope === 'document' ? owner : root)
  path.dispatchEvent(new view.MouseEvent('mouseover', { bubbles: true }))
  expect(root.querySelector('[data-ui-world-map-inspection]')?.textContent).toBe('Colombia')
  path.dispatchEvent(new view.MouseEvent('click', { bubbles: true }))
  expect(root.querySelector('select')?.value).toBe('CO')
  expect(selected).toHaveBeenCalledOnce()
  const event: unknown = selected.mock.calls[0]?.[0]
  if (!(event instanceof view.CustomEvent)) throw new Error('Expected owning-realm select event')
  expect(event.detail).toEqual({ countryId: 'CO', highlighted: true, label: 'Colombia' })
})

test('enables the native select and clicking a country dispatches a typed select event', () => {
  const { colombia, label, root, select } = fixture()
  const onSelect = vi.fn()

  root.addEventListener('ui:world-map-select', onSelect)
  initWorldMapControllers(document)
  expect(select.disabled).toBe(false)

  colombia.dispatchEvent(new MouseEvent('click', { bubbles: true }))

  expect(colombia.classList.contains('ui-world-map__country--selected')).toBe(true)
  expect(root.querySelector('.ui-world-map__selection')?.getAttribute('d')).toBe(colombia.getAttribute('d'))
  expect(select.value).toBe('CO')
  expect(label.textContent).toBe('Colombia')
  expect(label.hidden).toBe(false)
  expect(onSelect).toHaveBeenCalledOnce()

  const event: unknown = onSelect.mock.calls[0]?.[0]

  if (!(event instanceof CustomEvent)) throw new Error('Expected a CustomEvent')

  expect(event.detail).toEqual({ countryId: 'CO', highlighted: true, label: 'Colombia' })
})

test('selecting from the native control mirrors clicking the shape and swaps the previous selection', () => {
  const { colombia, japan, select } = fixture()

  initWorldMapControllers(document)
  colombia.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  expect(colombia.classList.contains('ui-world-map__country--selected')).toBe(true)

  select.value = 'JP'
  select.dispatchEvent(new Event('change', { bubbles: true }))

  expect(japan.classList.contains('ui-world-map__country--selected')).toBe(true)
  expect(colombia.classList.contains('ui-world-map__country--selected')).toBe(false)
})

test('hovering shows a transient label and leaving reverts to the current selection', () => {
  const { colombia, japan, label } = fixture()

  initWorldMapControllers(document)
  colombia.dispatchEvent(new MouseEvent('click', { bubbles: true }))

  japan.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
  expect(label.textContent).toBe('Japan')

  const group = document.querySelector('.ui-world-map__countries')

  group?.dispatchEvent(new MouseEvent('mouseleave'))
  expect(label.textContent).toBe('Colombia')
})

test('non-interactive maps do not enable the select or select on click', () => {
  const { colombia, select } = fixture(false)

  initWorldMapControllers(document)
  expect(select.disabled).toBe(true)

  colombia.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  expect(colombia.classList.contains('ui-world-map__country--selected')).toBe(false)
})

test('binds once per root: a second init does not duplicate event handling', () => {
  const { colombia, root } = fixture()
  const onSelect = vi.fn()

  root.addEventListener('ui:world-map-select', onSelect)
  initWorldMapControllers(document)
  initWorldMapControllers(document)
  colombia.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  expect(onSelect).toHaveBeenCalledOnce()
})

test('rebinds replaced controls and stops detached shapes from updating the map', () => {
  const { colombia, root } = fixture()
  const onSelect = vi.fn()

  root.addEventListener('ui:world-map-select', onSelect)
  initWorldMapControllers(root)
  const replacement = root.cloneNode(true)

  if (!(replacement instanceof HTMLElement)) throw new Error('Expected cloned map')

  root.replaceChildren(...replacement.childNodes)
  initWorldMapControllers(root)
  const nextSelect = root.querySelector<HTMLSelectElement>('select')

  if (!nextSelect) throw new Error('Expected replacement select')

  nextSelect.value = 'JP'
  nextSelect.dispatchEvent(new Event('change', { bubbles: true }))
  expect(root.querySelector('.ui-world-map__country--selected')?.getAttribute('data-ui-world-map-country')).toBe('JP')
  colombia.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  expect(nextSelect.value).toBe('JP')
  expect(onSelect).toHaveBeenCalledOnce()
})

test('does not interpret country identifiers as CSS selectors', () => {
  const { colombia, select } = fixture()
  const id = 'COUNTRY["custom"]'

  colombia.dataset.uiWorldMapCountry = id
  select.add(new Option('Custom country', id))
  initWorldMapControllers(document)
  select.value = id
  expect(() => select.dispatchEvent(new Event('change', { bubbles: true }))).not.toThrow()
  expect(colombia.classList.contains('ui-world-map__country--selected')).toBe(true)
})

test.each(['host', 'iframe'])('adopted maps retain current-document selection events from %s', sourceRealm => {
  const original = fixture().root
  const sourceFrame = document.createElement('iframe')
  const destinationFrame = document.createElement('iframe')
  document.body.append(sourceFrame, destinationFrame)
  const sourceDocument = sourceRealm === 'host' ? document : required(sourceFrame.contentDocument)
  if (sourceRealm === 'iframe') sourceDocument.body.innerHTML = original.outerHTML
  const root = required(sourceDocument.querySelector<HTMLElement>('[data-ui-world-map]'))
  const select = required(root.querySelector<HTMLSelectElement>('select'))
  const selected = vi.fn()
  root.addEventListener('ui:world-map-select', selected)
  initWorldMapControllers(sourceDocument)
  const destination = required(destinationFrame.contentDocument)
  const view = required(destination.defaultView)
  destination.body.append(destination.adoptNode(root))
  initWorldMapControllers(destination)
  initWorldMapControllers(destination)
  select.value = 'JP'
  select.dispatchEvent(new view.Event('change', { bubbles: true }))
  expect(selected).toHaveBeenCalledOnce()
  expect(selected.mock.calls[0]?.[0] instanceof view.CustomEvent).toBe(true)
  const path = required(root.querySelector<SVGPathElement>('[data-ui-world-map-country="CO"]'))
  path.dispatchEvent(new view.MouseEvent('click', { bubbles: true }))
  expect(select.value).toBe('CO')
  expect(selected).toHaveBeenCalledTimes(2)
  expect(selected.mock.calls[1]?.[0] instanceof view.CustomEvent).toBe(true)
})

test('native map selection follows repeated interactive mode changes without duplicate events', () => {
  const { root, select } = fixture(false)
  const selected = vi.fn()
  root.addEventListener('ui:world-map-select', selected)
  initWorldMapControllers(root)
  for (const country of ['JP', 'CO']) {
    root.dataset.interactive = 'true'
    initWorldMapControllers(root)
    expect(select.disabled).toBe(false)
    select.value = country
    select.dispatchEvent(new Event('change', { bubbles: true }))
    expect(root.querySelector('.ui-world-map__country--selected')?.getAttribute('data-ui-world-map-country')).toBe(
      country
    )
    root.dataset.interactive = 'false'
    initWorldMapControllers(root)
    expect(select.disabled).toBe(true)
    select.value = country === 'JP' ? 'CO' : 'JP'
    select.dispatchEvent(new Event('change', { bubbles: true }))
    expect(root.querySelector('.ui-world-map__country--selected')?.getAttribute('data-ui-world-map-country')).toBe(
      country
    )
  }
  expect(selected).toHaveBeenCalledTimes(2)
})

test('a change listener that replaces the selection owns the outline, label and event', () => {
  const { label, root, select } = fixture()
  const selected = vi.fn()

  initWorldMapControllers(root)
  root.addEventListener('ui:world-map-select', selected)
  // A consumer normalizes Japan to Colombia while the map is still handling the click on Japan.
  select.addEventListener('change', () => {
    if (select.value !== 'JP') return

    select.value = 'CO'
    select.dispatchEvent(new Event('change', { bubbles: true }))
  })
  root.querySelector('[data-ui-world-map-country="JP"]')?.dispatchEvent(new MouseEvent('click', { bubbles: true }))

  expect(select.value).toBe('CO')
  expect(root.querySelector('.ui-world-map__country--selected')?.getAttribute('data-ui-world-map-country')).toBe('CO')
  expect(label.textContent).toBe('Colombia')
  expect(root.querySelector('.ui-world-map__selection')?.getAttribute('d')).toBe('M0 0L10 0L10 10Z')
  expect(selected).toHaveBeenCalledOnce()
  expect(selected.mock.calls[0]?.[0]).toMatchObject({ detail: { countryId: 'CO' } })
})

test('a change listener that rebinds the map and keeps the country lets the selection finish', () => {
  const { label, root, select } = fixture()
  const selected = vi.fn()

  initWorldMapControllers(root)
  root.addEventListener('ui:world-map-select', selected)
  // A consumer swaps in new controls and rebinds the map, keeping Japan.
  select.addEventListener('change', () => {
    const replacement = select.cloneNode(true)
    if (!(replacement instanceof HTMLSelectElement)) throw new Error('Expected a select clone')
    replacement.value = select.value
    select.replaceWith(replacement)
    initWorldMapControllers(root)
  })
  root.querySelector('[data-ui-world-map-country="JP"]')?.dispatchEvent(new MouseEvent('click', { bubbles: true }))

  expect(root.querySelector<HTMLSelectElement>('[data-ui-world-map-select]')?.value).toBe('JP')
  expect(root.querySelector('.ui-world-map__country--selected')?.getAttribute('data-ui-world-map-country')).toBe('JP')
  expect(label.textContent).toBe('Japan')
  expect(root.querySelector('.ui-world-map__selection')?.getAttribute('d')).toBe('M20 0L30 0L30 10Z')
  expect(selected).toHaveBeenCalledOnce()
  expect(selected.mock.calls[0]?.[0]).toMatchObject({ detail: { countryId: 'JP' } })
})

test('a change listener that replaces the country shapes and keeps the country lets the selection finish', () => {
  const { label, root } = fixture()
  const selected = vi.fn()

  initWorldMapControllers(root)
  root.addEventListener('ui:world-map-select', selected)
  const select = root.querySelector<HTMLSelectElement>('[data-ui-world-map-select]')
  // A consumer re-renders the country shapes, with a new outline and label for Japan, and rebinds the
  // map, keeping Japan.
  select?.addEventListener('change', () => {
    const group = root.querySelector('.ui-world-map__countries')
    const replacement = group?.cloneNode(true)
    if (!group || !(replacement instanceof SVGGElement)) throw new Error('Expected a country group clone')
    const japan = replacement.querySelector('[data-ui-world-map-country="JP"]')
    japan?.setAttribute('d', 'M40 0L50 0L50 10Z')
    japan?.setAttribute('data-label', 'Nippon')
    group.replaceWith(replacement)
    initWorldMapControllers(root)
  })
  root.querySelector('[data-ui-world-map-country="JP"]')?.dispatchEvent(new MouseEvent('click', { bubbles: true }))

  expect(root.querySelectorAll('.ui-world-map__country--selected')).toHaveLength(1)
  expect(root.querySelector('.ui-world-map__country--selected')?.getAttribute('data-ui-world-map-country')).toBe('JP')
  // The selection finishes with the replacement shape, not the detached original.
  expect(label.textContent).toBe('Nippon')
  expect(root.querySelector('.ui-world-map__selection')?.getAttribute('d')).toBe('M40 0L50 0L50 10Z')
  expect(selected).toHaveBeenCalledOnce()
  expect(selected.mock.calls[0]?.[0]).toMatchObject({ detail: { countryId: 'JP', label: 'Nippon' } })
})

test('a change listener that renders another country in the same nodes keeps that country', () => {
  const { colombia, japan, label, root, select } = fixture()
  const selected = vi.fn()

  initWorldMapControllers(root)
  root.addEventListener('ui:world-map-select', selected)
  // A consumer renders Colombia into the same picker and shapes; rebinding finds nothing new.
  select.addEventListener('change', () => {
    select.value = 'CO'
    japan.classList.remove('ui-world-map__country--selected')
    colombia.classList.add('ui-world-map__country--selected')
    initWorldMapControllers(root)
  })
  japan.dispatchEvent(new MouseEvent('click', { bubbles: true }))

  expect(root.querySelectorAll('.ui-world-map__country--selected')).toHaveLength(1)
  expect(colombia.classList.contains('ui-world-map__country--selected')).toBe(true)
  expect(select.value).toBe('CO')
  expect(root.querySelector('.ui-world-map__selection')?.getAttribute('d')).toBe('M0 0L10 0L10 10Z')
  expect(label.textContent).toBe('Colombia')
  expect(selected).not.toHaveBeenCalled()
})

test('a change listener that rebinds with a new picker on another country keeps that country', () => {
  const { colombia, japan, label, root, select } = fixture()
  const selected = vi.fn()

  initWorldMapControllers(root)
  root.addEventListener('ui:world-map-select', selected)
  // A consumer swaps in a picker set to Colombia, marks Colombia in the same shapes and rebinds.
  select.addEventListener('change', () => {
    const fresh = select.cloneNode(true)

    if (!(fresh instanceof HTMLSelectElement)) return

    select.replaceWith(fresh)
    fresh.value = 'CO'
    japan.classList.remove('ui-world-map__country--selected')
    colombia.classList.add('ui-world-map__country--selected')
    initWorldMapControllers(root)
  })
  japan.dispatchEvent(new MouseEvent('click', { bubbles: true }))

  expect(root.querySelectorAll('.ui-world-map__country--selected')).toHaveLength(1)
  expect(colombia.classList.contains('ui-world-map__country--selected')).toBe(true)
  expect(root.querySelector<HTMLSelectElement>('[data-ui-world-map-select]')?.value).toBe('CO')
  expect(label.textContent).toBe('Colombia')
  expect(root.querySelector('.ui-world-map__selection')?.getAttribute('d')).toBe('M0 0L10 0L10 10Z')
  expect(selected).not.toHaveBeenCalled()
})

test('a change listener that re-renders the map with another country lets the new map keep it', () => {
  const { label, root } = fixture()
  const selected = vi.fn()

  initWorldMapControllers(root)
  root.addEventListener('ui:world-map-select', selected)
  const select = root.querySelector<HTMLSelectElement>('[data-ui-world-map-select]')
  // A consumer re-renders the map with Colombia chosen while the map handles the click on Japan.
  select?.addEventListener('change', () => {
    const group = root.querySelector('.ui-world-map__countries')
    const fresh = group?.cloneNode(true)

    if (!(fresh instanceof Element)) return

    fresh.querySelector('[data-ui-world-map-country="JP"]')?.classList.remove('ui-world-map__country--selected')
    fresh.querySelector('[data-ui-world-map-country="CO"]')?.classList.add('ui-world-map__country--selected')
    group?.replaceWith(fresh)
    select.value = 'CO'
    initWorldMapControllers(root)
  })
  root.querySelector('[data-ui-world-map-country="JP"]')?.dispatchEvent(new MouseEvent('click', { bubbles: true }))

  expect(root.querySelectorAll('.ui-world-map__country--selected')).toHaveLength(1)
  expect(root.querySelector('.ui-world-map__country--selected')?.getAttribute('data-ui-world-map-country')).toBe('CO')
  expect(select?.value).toBe('CO')
  expect(label.textContent).toBe('Colombia')
  expect(root.querySelector('.ui-world-map__selection')?.getAttribute('d')).toBe('M0 0L10 0L10 10Z')
  expect(selected).not.toHaveBeenCalled()
})

test('a change listener that rebinds the map lets the new binding own the selection', () => {
  const { label, root, select } = fixture()
  const selected = vi.fn()

  initWorldMapControllers(root)
  root.addEventListener('ui:world-map-select', selected)
  // A consumer swaps in new controls and rebinds the map while it is still handling the click on Japan.
  select.addEventListener('change', () => {
    if (select.value !== 'JP') return

    const replacement = select.cloneNode(true)
    if (!(replacement instanceof HTMLSelectElement)) throw new Error('Expected a select clone')
    select.replaceWith(replacement)
    initWorldMapControllers(root)
    replacement.value = 'CO'
    replacement.dispatchEvent(new Event('change', { bubbles: true }))
  })
  root.querySelector('[data-ui-world-map-country="JP"]')?.dispatchEvent(new MouseEvent('click', { bubbles: true }))

  expect(root.querySelector<HTMLSelectElement>('[data-ui-world-map-select]')?.value).toBe('CO')
  expect(root.querySelector('.ui-world-map__country--selected')?.getAttribute('data-ui-world-map-country')).toBe('CO')
  expect(label.textContent).toBe('Colombia')
  expect(root.querySelector('.ui-world-map__selection')?.getAttribute('d')).toBe('M0 0L10 0L10 10Z')
  expect(selected).toHaveBeenCalledOnce()
  expect(selected.mock.calls[0]?.[0]).toMatchObject({ detail: { countryId: 'CO' } })
})

describe('routes markup', () => {
  const countries = [
    { id: 'CO', labelX: 300, labelY: 220, name: 'Colombia', path: 'M0 0L10 0L10 10Z' },
    { id: 'JP', labelX: 820, labelY: 140, name: 'Japan', path: 'M20 0L30 0L30 10Z' }
  ]

  const renderMap = async (props: Record<string, unknown>): Promise<HTMLElement> => {
    document.body.innerHTML = await container.renderToString(WorldMap, {
      props: {
        countries,
        label: 'Trips',
        markers: [{ id: 'bogota', label: 'Bogotá', latitude: 4.711, longitude: -74.072 }],
        ...props
      }
    })

    return required(document.querySelector<HTMLElement>('[data-ui-world-map]'))
  }

  beforeAll(async () => {
    const compiler: unknown = await import(pathToFileURL(astroRequire.resolve('@astrojs/compiler-rs')).href)

    if (!isCompilerModule(compiler)) throw new Error('Expected the Astro compiler to export transform.')

    // The jsdom suite only imports modules from inside the repository, which ignores `.tmp-*`.
    directory = await mkdtemp(join(packageDirectory, '.tmp-world-map-'))

    for (const name of ['Button', 'Icon', 'Label', 'Select']) await compile(compiler, name)

    WorldMap = await compile(compiler, 'WorldMap')

    container = await AstroContainer.create()
  }, 60_000)

  afterAll(async () => {
    await rm(directory, { force: true, recursive: true })
  })

  it.each(['dotted', 'solid'])('draws routes between the land and the markers of a %s map', async variant => {
    const root = await renderMap({
      labels: { JP: 'Japón' },
      routeLabels: { list: 'Rutas', planned: 'planeado' },
      routes: [
        { from: 'CO', to: 'JP' },
        { from: 'JP', id: 'home', label: 'Way home', status: 'done', to: 'CO' },
        { from: 'CO', to: 'ZZ' }
      ],
      variant
    })
    const room = required(root.querySelector('mask'))
    const lines = [...root.querySelectorAll('.ui-world-map__route')]
    const layers = [...required(root.querySelector('.ui-world-map__plot')).children]

    expect(layers.map(layer => layer.getAttribute('class') ?? layer.localName)).toEqual([
      ...(variant === 'dotted' ? ['defs'] : []),
      'mask',
      'ui-world-map__countries',
      'ui-world-map__routes',
      'ui-world-map__markers',
      'ui-world-map__selection'
    ])
    expect(room.id).toBe(`${root.id}-route-room`)
    expect(root.querySelector('.ui-world-map__countries')?.getAttribute('mask')).toBe(`url(#${room.id})`)
    expect([...room.querySelectorAll('.ui-world-map__route-room')].map(path => path.getAttribute('d'))).toEqual(
      lines.map(line => line.getAttribute('d'))
    )
    expect(lines.map(line => line.getAttribute('data-ui-world-map-route'))).toEqual(['CO-JP', 'home'])
    expect(lines.map(line => line.getAttribute('data-status'))).toEqual(['planned', 'done'])
    expect(lines.flatMap(line => [...line.children])).toEqual([])
    const list = required(root.querySelector('[aria-label="Rutas"]'))

    expect(list.previousElementSibling?.getAttribute('aria-label')).toBe('Map markers')
    expect([...list.children].map(item => item.textContent)).toEqual(['Colombia to Japón, planeado', 'Way home, done'])

    // The runtime reads only the country shapes, so the lines don't change selection.
    initWorldMapControllers(document)
    root.querySelector('[data-ui-world-map-country="JP"]')?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(root.querySelector('.ui-world-map__selection')?.getAttribute('d')).toBe('M20 0L30 0L30 10Z')
  })

  it('adds no route markup without a route to draw', async () => {
    for (const routes of [undefined, [], [{ from: 'CO', to: 'ZZ' }]]) {
      const root = await renderMap({ routes })

      expect(root.querySelector('mask, .ui-world-map__routes, [mask], [aria-label="Routes"]')).toBeNull()
    }
  })
})
