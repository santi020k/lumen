// @vitest-environment jsdom
import { runInThisContext } from 'node:vm'

import { afterEach, beforeEach, describe, expect, test as it } from 'vitest'

import {
  normalizePolishMeasurement,
  type PolishMeasurement,
  polishChecksFor,
  polishLimits,
  polishScript,
  themeScript
} from './rendered-audit-polish.js'

// jsdom has no layout. These stubs give every box a size and report the word "Accessibility" on two lines.
const brokenWord = 'Accessibility'
const restorers: (() => void)[] = []

const stub = (target: object, key: string, value: unknown): void => {
  const previous = Object.getOwnPropertyDescriptor(target, key)

  Object.defineProperty(target, key, { configurable: true, writable: true, value })

  restorers.push(() => {
    if (previous) Object.defineProperty(target, key, previous)
    else Reflect.deleteProperty(target, key)
  })
}

const box = (top: number) => ({ top, bottom: top + 20, left: 0, right: 100, width: 100, height: 20, x: 0, y: top })

beforeEach(() => {
  stub(Element.prototype, 'checkVisibility', () => true)

  stub(Element.prototype, 'getBoundingClientRect', () => box(0))

  stub(HTMLCanvasElement.prototype, 'getContext', () => null)

  stub(document, 'getAnimations', () => [])

  stub(Range.prototype, 'getClientRects', function (this: Range) {
    return this.toString().includes(brokenWord) ? [box(0), box(20)] : [box(0)]
  })
})

afterEach(() => {
  for (const restore of restorers.splice(0).reverse()) restore()

  document.documentElement.removeAttribute('data-theme')

  document.documentElement.className = ''

  document.head.replaceChildren()

  document.body.replaceChildren()
})

const tokenStyles = `
  :root, [data-theme="light"] { --canvas: 240 20% 98%; --surface: 0 0% 100%; --ink: 240 16% 12%; --ink-muted: 240 5% 70% }
  [data-theme="dark"] { --canvas: 240 12% 7%; --surface: 240 10% 11%; --ink: 240 10% 92%; --ink-muted: 240 5% 30% }
  html { background-color: hsl(var(--canvas)); color: hsl(var(--ink)) }
`

const measure = (skip: Parameters<typeof polishChecksFor>[0] = []): PolishMeasurement =>
  normalizePolishMeasurement(
    runInThisContext(
      polishScript({
        checks: polishChecksFor(skip),
        tokenNames: ['canvas', 'surface', 'ink', 'ink-muted'],
        limits: polishLimits
      })
    )
  )

const render = (body: string): void => {
  const style = document.createElement('style')

  style.textContent = tokenStyles

  document.head.append(style)

  document.body.innerHTML = body
}

describe('serialized polish page script', () => {
  it('reports mid-word breaks by element path and word length, not text', () => {
    render(
      '<main id="app"><section class="card ui-card" data-ui-variant="feature"><h2 class="ui-card-title">Accessibility guidelines</h2></section>' +
        '<pre>Accessibility</pre><p class="sr" hidden>Accessibility</p></main>'
    )

    const result = measure()

    expect(result.midWordBreaks).toEqual({
      total: 1,
      findings: [
        {
          path: 'main#app > section.ui-card.card[data-ui-variant="feature"] > h2.ui-card-title',
          wordLength: 13,
          count: 1
        }
      ]
    })

    expect(JSON.stringify(result)).not.toContain(brokenWord)
  })

  it('reports low contrast with token names and skips disabled controls', () => {
    render(
      '<main><p class="muted" style="color: hsl(var(--ink-muted))">Muted copy</p><p>Body copy</p>' +
        '<p style="color: #777; background-color: #fff">Gray copy</p>' +
        '<button disabled style="color: #ddd; background-color: #eee">Off</button>' +
        '<p style="background-image: linear-gradient(red, blue); color: #fff">Over a gradient</p></main>'
    )

    const result = measure()

    expect(result.contrast).toMatchObject({ measured: 3, unmeasured: 1, total: 2 })

    expect(result.contrast?.findings).toEqual([
      {
        path: 'main > p.muted',
        ratio: 2.07,
        requiredRatio: 4.5,
        color: 'rgb(175 175 182)',
        background: 'rgb(249 249 251)',
        colorToken: 'ink-muted',
        backgroundToken: 'canvas',
        fontSize: '16px',
        fontWeight: 400,
        count: 1
      },
      expect.objectContaining({
        path: 'main > p',
        ratio: 4.47,
        color: 'rgb(119 119 119)',
        background: 'rgb(255 255 255)',
        backgroundToken: 'surface'
      })
    ])
  })

  it('summarizes consistency and flags off-token colors', () => {
    render(
      '<main><p>Ink</p><p style="color: rgb(17, 24, 39)">Off token</p>' +
        '<button style="height: 36px; border-radius: 8px; color: hsl(var(--ink)); background-color: hsl(var(--surface))">Save</button></main>'
    )

    const consistency = measure(['words', 'contrast']).consistency

    expect(consistency?.tokensResolved).toBe(4)

    expect(consistency?.textColors.values).toEqual(
      expect.arrayContaining([
        { value: 'rgb(26 26 35)', count: 2, token: 'ink' },
        { value: 'rgb(17 24 39)', count: 1 }
      ])
    )

    expect(consistency?.offTokenColors).toEqual([{ color: 'rgb(17 24 39)', usage: 'text', count: 1 }])

    expect(consistency?.borderRadii.values).toEqual([{ value: '8px', count: 1 }])

    expect(consistency?.buttonHeights).toEqual({ distinct: 1, values: [{ value: '20px', count: 1 }] })
  })

  it('switches a suffixed theme to its dark sibling and measures the new tokens', () => {
    document.documentElement.setAttribute('data-theme', 'santi020k-light')

    document.documentElement.className = 'light'

    render('<main><p>Body copy</p></main>')

    expect(runInThisContext(themeScript('dark'))).toBe('santi020k-dark')

    expect(document.documentElement.className).toBe('dark')

    document.documentElement.setAttribute('data-theme', 'dark')

    expect(measure(['words', 'contrast']).consistency?.textColors.values).toEqual([
      { value: 'rgb(233 233 237)', count: 1, token: 'ink' }
    ])
  })
})
