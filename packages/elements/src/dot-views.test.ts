// @vitest-environment jsdom
// cspell:words Japón
import { afterEach, beforeAll, beforeEach, describe, expect, test as it, vi } from 'vitest'

import type {
  LumenDotChartElement,
  LumenDotFlowElement,
  LumenDotGlobeElement,
  LumenDotWaveElement
} from './components/dot-views.js'
import { defineLumenElements } from './index.js'

const binders = vi.hoisted(() => ({
  bindLumenDotChart: vi.fn(),
  bindLumenDotFlow: vi.fn(),
  bindLumenDotGlobe: vi.fn(),
  bindLumenDotImage: vi.fn(),
  bindLumenDotProgress: vi.fn(),
  bindLumenDotWave: vi.fn()
}))

vi.mock('@santi020k/lumen-core/dots', () => binders)

const release = vi.fn()

const mount = async <Type extends HTMLElement = HTMLElement>(html: string): Promise<Type> => {
  document.body.innerHTML = html

  await vi.dynamicImportSettled()

  const root = document.body.firstElementChild

  if (!(root instanceof HTMLElement)) throw new Error('The fixture needs one root element.')

  return root as Type
}

const texts = (root: HTMLElement, selector: string): (string | null)[] =>
  [...root.querySelectorAll(selector)].map(item => item.textContent)

beforeAll(() => {
  defineLumenElements()
})

beforeEach(() => {
  for (const binder of Object.values(binders)) binder.mockReset().mockReturnValue(release)

  release.mockReset()
})

afterEach(() => {
  document.body.replaceChildren()
})

describe('dot drawing elements', () => {
  it.each([
    ['chart', 'bindLumenDotChart'],
    ['flow', 'bindLumenDotFlow'],
    ['globe', 'bindLumenDotGlobe'],
    ['image', 'bindLumenDotImage'],
    ['progress', 'bindLumenDotProgress'],
    ['wave', 'bindLumenDotWave']
  ] as const)('binds and releases %s', async (name, binder) => {
    const root = await mount(`<lumen-dot-${name} label="Example" tone="accent"></lumen-dot-${name}>`)

    expect(binders[binder]).toHaveBeenCalledExactlyOnceWith(root)
    expect(root.dataset.tone).toBe('accent')

    root.setAttribute('tone', 'loud')

    expect(root.dataset.tone).toBe('brand')
    expect(binders[binder]).toHaveBeenCalledTimes(1)

    root.remove()

    expect(release).toHaveBeenCalledTimes(1)
  })

  it('creates the picture or keeps the authored one', async () => {
    const created = await mount(
      '<lumen-dot-image alt="A lake" interactive="false" src="/lake.webp" variant="dots" width="1440"></lumen-dot-image>'
    )
    const image = created.querySelector('img')

    expect(image?.getAttribute('alt')).toBe('A lake')
    expect(image?.getAttribute('loading')).toBe('lazy')
    expect(created.dataset.variant).toBe('dots')
    expect(created.hasAttribute('data-interactive')).toBe(false)

    created.setAttribute('src', '/coast.webp')

    expect(created.querySelectorAll('img')).toHaveLength(1)
    expect(image?.getAttribute('src')).toBe('/coast.webp')

    const authored = await mount('<lumen-dot-image><img alt="A coast" src="/coast.webp" /></lumen-dot-image>')

    expect(authored.querySelectorAll('img')).toHaveLength(1)
    expect(authored.querySelector('img')?.className).toBe('ui-dot-image__image')
    expect(authored.querySelector('img')?.getAttribute('alt')).toBe('A coast')
  })

  it('moves a goal with its attributes and swaps the circle for an authored shape', async () => {
    const progress = await mount(
      '<lumen-dot-progress label="Savings" max="1000" pending="80" value="620"></lumen-dot-progress>'
    )

    expect(progress.getAttribute('role')).toBe('progressbar')
    expect(progress.getAttribute('aria-valuenow')).toBe('620')
    expect(progress.dataset.pending).toBe('80')
    expect(progress.querySelectorAll('svg[data-default]')).toHaveLength(1)

    progress.setAttribute('value', '5000')

    expect(progress.getAttribute('aria-valuenow')).toBe('1000')
    expect(progress.dataset.pending).toBe('0')

    progress.append(document.createElementNS('http://www.w3.org/2000/svg', 'svg'))

    await Promise.resolve()

    expect(progress.querySelectorAll('svg')).toHaveLength(1)
    expect(progress.querySelector('svg[data-default]')).toBeNull()
  })

  it('takes routes as JSON or as a property', async () => {
    const globe = await mount<LumenDotGlobeElement>(
      `<lumen-dot-globe label="Trips" routes='[{"from":"CO","to":"ES","status":"done"}]'></lumen-dot-globe>`
    )

    expect(texts(globe, 'li')).toEqual(['Colombia to Spain, done'])

    globe.countryLabels = { JP: 'Japón' }

    globe.routes = [{ from: 'CO', to: 'JP' }]

    globe.selected = 'CO-JP'

    expect(texts(globe, 'li')).toEqual(['Colombia to Japón, planned'])
    expect(globe.dataset.selected).toBe('CO-JP')

    globe.selected = undefined

    expect(globe.hasAttribute('data-selected')).toBe(false)

    const named = await mount(
      `<lumen-dot-globe country-labels='{"CO":7,"JP":"Japón"}' label="Trips" routes='[{"from":"CO","to":"JP"}]'></lumen-dot-globe>`
    )

    expect(texts(named, 'li')).toEqual(['Colombia to Japón, planned'])

    const broken = await mount('<lumen-dot-globe label="Trips" routes="[{"></lumen-dot-globe>')

    expect(broken.querySelectorAll('li')).toHaveLength(0)
  })

  it('writes both sides of a flow and escapes their names', async () => {
    const flow = await mount<LumenDotFlowElement>('<lumen-dot-flow label="Budget" to-label="Out"></lumen-dot-flow>')

    flow.from = [{ label: 'Salary', value: 2 }]

    flow.to = [
      { label: '<b>Rent</b>', value: 1 },
      { label: 'Travel', status: 'pending', value: 1 }
    ]

    expect(flow.querySelector('b')).toBeNull()
    expect(texts(flow, '.ui-dot-flow__targets .ui-dot-flow__label')).toEqual(['<b>Rent</b>', 'Travel'])
    expect(texts(flow, '.ui-dot-flow__status')).toEqual(['Pending'])
    expect(flow.querySelector('.ui-dot-flow__targets')?.getAttribute('aria-label')).toBe('Out')
    expect(flow.querySelectorAll('button')).toHaveLength(2)

    flow.setAttribute('interactive', 'false')

    expect(flow.querySelectorAll('button')).toHaveLength(0)
  })

  it('regroups a chart and keeps its caption', async () => {
    const chart = await mount<LumenDotChartElement>(
      '<lumen-dot-chart color-by="reply" group-by="city" label="Replies"><p>Source: the guest list</p></lumen-dot-chart>'
    )

    chart.data = [
      { city: 'Bogotá', reply: 'Yes' },
      { city: 'Bogotá', reply: 'No' },
      { city: 'Cali', reply: 'Yes' }
    ]

    expect(texts(chart, '.ui-dot-chart__groups > li > .ui-sr-only')).toEqual(['2 Bogotá', '1 Cali'])

    chart.setAttribute('group-by', 'reply')

    expect(texts(chart, '.ui-dot-chart__groups > li > .ui-sr-only')).toEqual(['2 Yes', '1 No'])
    expect(texts(chart, '.ui-dot-chart__legend > li')).toEqual(['Yes', 'No'])
    expect(chart.querySelector('p')?.textContent).toBe('Source: the guest list')
  })

  it('builds one labeled player and follows a new sound', async () => {
    const wave = await mount<LumenDotWaveElement>(
      '<lumen-dot-wave duration="75" label="Rain" src="/rain.mp3"></lumen-dot-wave>'
    )

    expect(wave.querySelector('button')?.getAttribute('aria-label')).toBe('Play')
    expect(wave.querySelector('.ui-dot-wave__time')?.textContent).toBe('0:00 of 1:15')
    expect(wave.querySelector('audio')?.getAttribute('src')).toBe('/rain.mp3')

    wave.peaks = [0, 0.5, 1]

    wave.setAttribute('src', '/sea.mp3')

    expect(wave.dataset.peaks).toBe('0 0.5 1')
    expect(wave.querySelectorAll('audio')).toHaveLength(1)
    expect(wave.querySelector('audio')?.getAttribute('src')).toBe('/sea.mp3')
  })
})
