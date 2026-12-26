// @vitest-environment jsdom
import { act, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, test as it, vi } from 'vitest'

import { DotChart, DotFlow, DotGlobe, DotImage, DotProgress, DotWave } from './dot-views.js'

const binders = vi.hoisted(() => ({
  bindLumenDotChart: vi.fn(),
  bindLumenDotFlow: vi.fn(),
  bindLumenDotGlobe: vi.fn(),
  bindLumenDotImage: vi.fn(),
  bindLumenDotProgress: vi.fn(),
  bindLumenDotWave: vi.fn()
}))

vi.mock('@santi020k/lumen-core/dots', () => binders)

Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', true)

const release = vi.fn()

let host: HTMLElement
let root: Root

const render = async (node: ReactNode): Promise<void> => {
  await act(async () => {
    root.render(node)

    await vi.dynamicImportSettled()
  })
}

const element = (selector: string): HTMLElement => {
  const found = host.querySelector<HTMLElement>(selector)

  if (!found) throw new Error(`Expected ${selector}`)

  return found
}

beforeEach(() => {
  for (const binder of Object.values(binders)) binder.mockReset().mockReturnValue(release)

  release.mockReset()

  host = document.body.appendChild(document.createElement('div'))

  root = createRoot(host)
})

afterEach(() => {
  act(() => {
    root.unmount()
  })

  document.body.replaceChildren()
})

const guests = [
  { city: 'Bogotá', label: 'Ana', reply: 'Yes' },
  { city: 'Bogotá', label: 'Luis', pending: true, reply: 'No' },
  { city: 'Cali', label: 'Emma', reply: 'Yes' }
]
const routes = [
  { from: 'CO', status: 'done', to: 'ES' },
  { from: 'CO', to: 'JP' }
] as const
const income = [{ label: 'Salary', value: 3200, valueLabel: '€3,200' }]
const spending = [
  { label: 'Rent', value: 1600, valueLabel: '€1,600' },
  { label: 'Travel', status: 'pending', value: 800, valueLabel: '€800' }
] as const

const Everything = ({ tone }: { tone: 'accent' | 'brand' }) => (
  <>
    <DotChart data={guests} label="Replies" tone={tone} />
    <DotFlow from={income} label="Budget" to={spending} tone={tone} />
    <DotGlobe label="Trips" routes={routes} tone={tone} />
    <DotImage alt="A lake" src="/lake.webp" tone={tone} />
    <DotProgress label="Savings" tone={tone} value={40} />
    <DotWave label="Rain" src="/rain.mp3" tone={tone} />
  </>
)

describe('dot drawings', () => {
  it('binds each canvas to its own root once and releases it on unmount', async () => {
    await render(<Everything tone="brand" />)

    await render(<Everything tone="accent" />)

    for (const [name, binder] of Object.entries(binders)) {
      const slot = name.replace('bindLumenDot', 'dot-').toLowerCase()

      expect(binder).toHaveBeenCalledExactlyOnceWith(element(`[data-slot="${slot}"]`))
      expect(element(`[data-slot="${slot}"]`).dataset.tone).toBe('accent')
    }

    await render(null)

    expect(release).toHaveBeenCalledTimes(6)
  })

  it('does not mark roots for the Astro runtime, which would bind them twice', () => {
    expect(renderToStaticMarkup(<Everything tone="brand" />)).not.toContain('data-ui-dots')
  })

  it('keeps a real picture in the page', async () => {
    await render(
      <DotImage alt="A lake" crossOrigin="anonymous" height={960} interactive={false} src="/lake.webp" width={1440} />
    )

    const image = element('img')

    expect(image.getAttribute('alt')).toBe('A lake')
    expect(image.getAttribute('loading')).toBe('lazy')
    expect(image.getAttribute('crossorigin')).toBe('anonymous')
    expect(image.getAttribute('width')).toBe('1440')
    expect(element('.ui-dot-image').dataset.variant).toBe('photo')
    expect(element('.ui-dot-image').dataset.interactive).toBeUndefined()
  })

  it('reports a goal, its pending amount and its own shape', async () => {
    await render(
      <DotProgress count={320} label="Savings" max={1000} pending={900} value={620} valueLabel="€620 of €1,000">
        <svg viewBox="0 0 1 1" />
      </DotProgress>
    )

    const progress = element('[role="progressbar"]')

    expect(progress.getAttribute('aria-label')).toBe('Savings')
    expect(progress.getAttribute('aria-valuenow')).toBe('620')
    expect(progress.getAttribute('aria-valuemax')).toBe('1000')
    expect(progress.getAttribute('aria-valuetext')).toBe('€620 of €1,000')
    expect(progress.dataset.pending).toBe('380')
    expect(progress.dataset.count).toBe('320')
    expect(progress.style.getPropertyValue('--ui-dot-progress-value')).toBe('62%')
    expect(progress.style.getPropertyValue('--ui-dot-progress-waiting')).toBe('100%')
    expect(host.querySelectorAll('svg')).toHaveLength(1)
    expect(element('.ui-dot-progress').querySelector('svg')?.getAttribute('viewBox')).toBe('0 0 1 1')
  })

  it('lists the routes and points to the chosen one', async () => {
    await render(<DotGlobe label="Trips" routes={routes} selected="CO-JP" />)

    expect(element('[role="group"]').getAttribute('aria-label')).toBe('Trips')
    expect(element('.ui-dot-globe').dataset.selected).toBe('CO-JP')
    expect([...host.querySelectorAll('li')].map(item => item.textContent)).toEqual([
      'Colombia to Spain, done',
      'Colombia to Japan, planned'
    ])

    await render(<DotGlobe label="Trips" routes={routes} selected={undefined} />)

    expect(element('.ui-dot-globe').dataset.selected).toBeUndefined()
  })

  it('makes only the outgoing amounts buttons, and none without interaction', async () => {
    await render(<DotFlow from={income} label="Budget" to={spending} />)

    const buttons = [...host.querySelectorAll('button')]

    expect(buttons.map(button => button.textContent)).toEqual(['Rent€1,600', 'Travel€800Pending'])
    expect(buttons.every(button => button.type === 'button' && button.getAttribute('aria-pressed') === 'false')).toBe(
      true
    )
    expect(element('.ui-dot-flow__sources').getAttribute('aria-label')).toBe('From')

    await render(<DotFlow from={income} interactive={false} label="Budget" to={spending} />)

    expect(host.querySelector('button')).toBeNull()
  })

  it('writes the counts and the legend as text and regroups on request', async () => {
    const groups = () =>
      [...host.querySelectorAll('.ui-dot-chart__groups > li > .ui-sr-only')].map(item => item.textContent)

    await render(<DotChart colorBy="reply" data={guests} groupBy="city" label="Replies" />)

    expect(groups()).toEqual(['2 Bogotá', '1 Cali'])
    expect([...host.querySelectorAll('.ui-dot-chart__legend > li')].map(item => item.textContent)).toEqual([
      'Yes',
      'No',
      'Pending'
    ])

    await render(<DotChart colorBy="reply" data={guests} groupBy="reply" label="Replies" />)

    expect(groups()).toEqual(['2 Yes', '1 No'])
    expect(element('figure').dataset.groupBy).toBe('reply')
    expect(binders.bindLumenDotChart).toHaveBeenCalledTimes(1)
  })

  it('keeps a labeled player that works before the script', () => {
    const markup = renderToStaticMarkup(
      <DotWave
        duration={75}
        label="Rain"
        labels={{ play: 'Listen' }}
        peaks={[0, 0.456, 2]}
        preload="none"
        src="/rain.mp3"
      />
    )

    expect(markup).toContain('aria-label="Listen"')
    expect(markup).toContain('data-peaks="0 0.46 1"')
    expect(markup).toContain('0:00 of 1:15')
    expect(markup).toMatch(/<audio[^>]*controls=""[^>]*preload="none"[^>]*src="\/rain\.mp3"/u)
  })
})
