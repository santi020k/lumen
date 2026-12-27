// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test as it, test, vi } from 'vitest'

import { bindLumenDotChart } from './dot-chart.js'
import { encodeLumenDotChartData } from './dot-chart-model.js'
import { DotBatch } from './dot-engine.js'
import { bindLumenDotFlow } from './dot-flow.js'
import { bindLumenDotGlobe } from './dot-globe.js'
import { bindLumenDotImage, isDarkDotCanvas } from './dot-image.js'
import { bindLumenDotProgress } from './dot-progress.js'
import { bindDotComposition, createDotRenderer, readDotProject } from './dot-studio.js'
import { bindLumenDotWave } from './dot-wave.js'
import { bindLumenDots } from './dots.js'

/** The parts of a canvas the drawings use; jsdom has none. */
const createContext = () => ({
  arc: vi.fn(),
  beginPath: vi.fn(),
  canvas: { height: 320, width: 480 },
  clearRect: vi.fn(),
  createPattern: vi.fn(() => ({ setTransform: vi.fn() })),
  drawImage: vi.fn(),
  fill: vi.fn(),
  fillRect: vi.fn(),
  fillStyle: '',
  fillText: vi.fn(),
  font: '',
  getImageData: vi.fn((_x: number, _y: number, width: number, height: number) => ({
    data: new Uint8ClampedArray(width * height * 4).fill(255)
  })),
  globalAlpha: 1,
  lineWidth: 1,
  moveTo: vi.fn(),
  lineTo: vi.fn(),
  save: vi.fn(),
  restore: vi.fn(),
  measureText: vi.fn(() => ({ fontBoundingBoxAscent: 10, fontBoundingBoxDescent: 2 })),
  rect: vi.fn(),
  roundRect: vi.fn(),
  setTransform: vi.fn(),
  stroke: vi.fn(),
  strokeStyle: ''
})

class FakePath {
  arc = vi.fn()
  bezierCurveTo = vi.fn()
  moveTo = vi.fn()
}

class FakeObserver {
  disconnect = vi.fn()
  observe = vi.fn()
}

let context: ReturnType<typeof createContext>
let frames: FrameRequestCallback[] = []
let intersections: ((visible: boolean) => void)[] = []
let now = 0
let reduced = false

/** Runs the shared loop for some seconds at 25 frames a second, or until it stops asking. */
const run = (seconds: number): number => {
  let count = 0

  for (let elapsed = 0; elapsed < seconds && frames.length > 0; elapsed += 0.04) {
    const pending = frames

    frames = []

    now += 40

    for (const frame of pending) frame(now)

    count += 1
  }

  return count
}

const show = (visible: boolean): void => {
  for (const notify of intersections) notify(visible)
}

const mount = (html: string): HTMLElement => {
  document.body.innerHTML = html

  const root = document.body.firstElementChild

  if (!(root instanceof HTMLElement)) throw new Error('The fixture needs one root element.')

  return root
}

const find = (root: HTMLElement, selector: string): HTMLElement => {
  const found = root.querySelector<HTMLElement>(selector)

  if (!found) throw new Error(`Expected ${selector}`)

  return found
}

beforeEach(() => {
  context = createContext()

  frames = []

  intersections = []

  now = 1000

  reduced = false

  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => context as unknown as RenderingContext)

  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(480)

  vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(320)

  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 480, 320))

  vi.spyOn(performance, 'now').mockImplementation(() => now)

  vi.stubGlobal('Path2D', FakePath)

  vi.stubGlobal('ResizeObserver', FakeObserver)

  vi.stubGlobal(
    'IntersectionObserver',
    class extends FakeObserver {
      constructor(callback: IntersectionObserverCallback) {
        super()

        intersections.push(visible => {
          callback([{ isIntersecting: visible } as IntersectionObserverEntry], this as unknown as IntersectionObserver)
        })
      }
    }
  )

  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => frames.push(callback))

  vi.stubGlobal('matchMedia', (query: string) => ({
    addEventListener: vi.fn(),
    matches: reduced && query.includes('reduced-motion'),
    removeEventListener: vi.fn()
  }))
})

afterEach(() => {
  // The frame loop belongs to the window, so let it stop before the next test.
  show(false)

  run(1)

  document.body.replaceChildren()

  vi.unstubAllGlobals()
})

test('rests after layered one-shot playback and ignores child pointer capture', () => {
  const root = mount('<div><button type="button">Child</button></div>')
  root.dataset.config = JSON.stringify({
    playback: 'once',
    scenes: [{ pattern: 'orbit', seconds: 0.5, density: 80 }],
    layers: [{ pattern: 'wave', density: 80 }]
  })
  const changed = vi.fn()
  root.addEventListener('ui:signature-change', changed)
  const stop = bindDotComposition(root)
  show(true)
  expect(run(1)).toBeGreaterThan(10)
  expect(run(1)).toBe(0)
  find(root, 'button').dispatchEvent(new Event('lostpointercapture', { bubbles: true }))
  expect(changed).not.toHaveBeenCalled()
  stop()
})

test('collects the same network segments as the canvas for each layer', () => {
  const scene = { pattern: 'network', density: 100 }
  const draw = createDotRenderer(readDotProject({ scenes: [scene], layers: [scene] }))
  const dots = draw(document.createElement('canvas'), 0, undefined, true)
  const strokes = dots.flatMap(dot => (dot.network ? [dot.network] : []))
  expect(strokes).toHaveLength(2)
  expect(strokes.flatMap(stroke => stroke.segments)).toHaveLength(context.lineTo.mock.calls.length)
})

const guests = [
  { city: 'Bogotá', label: 'Ana', reply: 'Yes' },
  { city: 'Bogotá', label: 'Luis', reply: 'No' },
  { city: 'Cali', label: 'Emma', pending: true, reply: 'Yes' }
]

const chartHtml = (): string => {
  const items = encodeLumenDotChartData({ data: guests, fields: ['city', 'reply'] }).replaceAll('"', '&quot;')

  return `<figure class="ui-dot-chart" data-group-by="city" data-items="${items}" data-other-label="Other" data-total-label="Total" data-ui-dots="chart">
    <div class="ui-dot-chart__plot">
      <ul class="ui-dot-chart__groups"><li data-count="2" data-group="Bogotá"></li><li data-count="1" data-group="Cali"></li></ul>
      <span class="ui-dot-chart__tag" hidden></span>
    </div>
  </figure>`
}

const flowHtml = `<div class="ui-dot-flow" data-dot-count="200" data-ui-dots="flow">
  <ul class="ui-dot-flow__sources"><li data-share="1" data-status="settled"><span>Salary</span></li></ul>
  <div class="ui-dot-flow__plot"></div>
  <ul class="ui-dot-flow__targets">
    <li data-share="0.6" data-status="settled"><button aria-pressed="false" type="button">Rent</button></li>
    <li data-share="0.4" data-status="pending"><button aria-pressed="false" type="button">Trip</button></li>
  </ul>
</div>`

const globeHtml = `<div class="ui-dot-globe" data-interactive="" data-ui-dots="globe">
  <ul class="ui-dot-globe__routes">
    <li data-from="CO" data-points="-74 4 -4 40" data-route="CO-ES" data-status="done" data-tag="Spain, done" data-to="ES"></li>
    <li data-from="CO" data-points="-74 4 138 36" data-route="CO-JP" data-status="planned" data-tag="Japan, planned" data-to="JP"></li>
  </ul>
  <span class="ui-dot-globe__tag" hidden></span>
</div>`

const waveHtml = `<div class="ui-dot-wave" data-duration="60" data-pause-label="Stop" data-peaks="0.2 0.8 0.5 1" data-play-label="Listen" data-position-label="{current} / {duration}" data-ui-dots="wave">
  <button class="ui-dot-wave__play" type="button"></button>
  <div class="ui-dot-wave__track"><input class="ui-dot-wave__seek" max="60" min="0" step="any" type="range" value="0" /></div>
  <span class="ui-dot-wave__time"></span>
  <audio class="ui-dot-wave__audio" src="/rain.mp3"></audio>
</div>`

const progressHtml =
  '<div aria-valuemax="100" aria-valuenow="40" class="ui-dot-progress" data-pending="10" data-ui-dots="progress"><svg viewBox="0 0 24 24"><path d="M0 0h24v24H0z"></path></svg></div>'

const imageHtml =
  '<div class="ui-dot-image" data-interactive="" data-ui-dots="image" data-variant="photo"><img alt="A lake" src="/lake.webp" /></div>'

describe('every new drawing', () => {
  it.each([
    ['chart', chartHtml()],
    ['flow', flowHtml],
    ['globe', globeHtml],
    ['image', imageHtml],
    ['progress', progressHtml],
    ['wave', waveHtml]
  ])('starts a %s from its markup, removes its canvas and can stop before it is seen', (_, html) => {
    const root = mount(html)
    const cleanup = bindLumenDots(root)

    expect(root.querySelectorAll('canvas').length).toBeLessThanOrEqual(1)

    cleanup()

    expect(root.querySelector('canvas')).toBeNull()
    expect(root.dataset.dots).toBeUndefined()
  })

  it.each([
    ['chart', bindLumenDotChart],
    ['flow', bindLumenDotFlow],
    ['image', bindLumenDotImage],
    ['wave', bindLumenDotWave]
  ])('leaves an incomplete %s alone', (_, bind) => {
    const root = mount('<div></div>')

    bind(root)()

    expect(root.innerHTML).toBe('')
  })

  it.each([
    ['chart', chartHtml(), bindLumenDotChart],
    ['flow', flowHtml, bindLumenDotFlow],
    ['globe', globeHtml, bindLumenDotGlobe],
    ['wave', waveHtml, bindLumenDotWave]
  ])('stops asking for frames once a %s is off screen or motion is reduced', (_, html, bind) => {
    const start = () => {
      const root = mount(html)
      const audio = root.querySelector('audio')

      if (audio) Object.defineProperty(audio, 'paused', { value: false })

      return { cleanup: bind(root), root }
    }
    const { cleanup, root } = start()

    show(true)

    expect(run(1)).toBeGreaterThan(5)
    expect(root.dataset.dots).toBe('live')

    show(false)

    run(1)

    expect(frames).toHaveLength(0)

    cleanup()

    reduced = true

    const still = start()

    show(true)

    expect(run(1)).toBeLessThan(5)

    still.cleanup()
  })
})

describe('dot progress without canvas', () => {
  it('keeps the fallback level and pending amount in sync with the accessible values', async () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)

    const root = mount(progressHtml)
    const cleanup = bindLumenDotProgress(root)

    root.setAttribute('aria-valuemax', '200')
    root.setAttribute('aria-valuenow', '150')

    await Promise.resolve()

    expect(root.style.getPropertyValue('--ui-dot-progress-value')).toBe('75%')
    expect(root.style.getPropertyValue('--ui-dot-progress-waiting')).toBe('80%')

    root.dataset.pending = '100'

    await Promise.resolve()

    expect(root.style.getPropertyValue('--ui-dot-progress-waiting')).toBe('100%')

    cleanup()
  })
})

describe('dot chart in the page', () => {
  it('exposes labeled items in one control and updates the focused description when regrouped', async () => {
    const root = mount(chartHtml())

    root.setAttribute('aria-label', 'Guests')
    root.dataset.colorBy = 'reply'
    root.insertAdjacentHTML('beforeend', '<span data-style="pending">Waiting</span>')

    const cleanup = bindLumenDotChart(root)
    const tag = find(root, '.ui-dot-chart__tag')
    const inspect = root.querySelector('input')

    if (!inspect) throw new Error('Expected a chart position control.')

    expect(inspect.getAttribute('aria-label')).toBe('Guests')
    expect(inspect.max).toBe('3')
    expect(tag.hidden).toBe(true)
    inspect.focus()
    expect(tag.textContent).toBe('Ana, Bogotá, Yes')

    inspect.value = '3'
    inspect.dispatchEvent(new Event('input'))
    expect(inspect.getAttribute('aria-valuetext')).toBe('Emma, Cali, Yes, Waiting')
    expect(tag.textContent).toBe('Emma, Cali, Yes, Waiting')

    root.dataset.groupBy = 'reply'
    await Promise.resolve()
    expect(inspect.getAttribute('aria-valuetext')).toBe('Emma, Yes, Waiting')
    expect(root.ownerDocument.activeElement).toBe(inspect)
    find(root, '.ui-dot-chart__plot').dispatchEvent(new MouseEvent('pointermove'))
    expect(tag.hidden).toBe(false)
    inspect.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Escape' }))
    expect(tag.hidden).toBe(true)

    root.dataset.items = encodeLumenDotChartData({ data: [{ reply: 'No' }], fields: ['reply'] })
    await Promise.resolve()
    expect(root.querySelector('input')).toBeNull()
    expect(tag.hidden).toBe(true)

    cleanup()
  })

  it('rests as soon as nothing is loose', () => {
    const root = mount(chartHtml().replace('&quot;pending&quot;:[2]', '&quot;pending&quot;:[]'))
    const cleanup = bindLumenDotChart(root)

    show(true)

    run(1)

    expect(frames).toHaveLength(0)

    cleanup()
  })

  it('rewrites the group labels when a script changes the grouping', async () => {
    const root = mount(chartHtml())
    const cleanup = bindLumenDotChart(root)
    const names = () =>
      [...root.querySelectorAll('.ui-dot-chart__groups > li > .ui-sr-only')].map(item => item.textContent)

    show(true)

    run(0.2)

    root.dataset.groupBy = 'reply'

    await Promise.resolve()

    run(0.2)

    expect(names()).toEqual(['2 Yes', '1 No'])

    delete root.dataset.groupBy

    await Promise.resolve()

    run(0.2)

    expect(names()).toEqual(['3 Total'])

    cleanup()
  })
})

describe('dot flow in the page', () => {
  it('follows one amount at a time and lets go of it', () => {
    const root = mount(flowHtml)
    const cleanup = bindLumenDotFlow(root)
    const [rent, trip] = [...root.querySelectorAll('button')]
    const pressed = () => [rent, trip].map(button => button?.getAttribute('aria-pressed'))

    rent?.click()

    expect(pressed()).toEqual(['true', 'false'])

    trip?.click()

    expect(pressed()).toEqual(['false', 'true'])

    trip?.click()

    expect(pressed()).toEqual(['false', 'false'])

    cleanup()

    rent?.click()

    expect(pressed()).toEqual(['false', 'false'])
  })
})

describe('dot globe in the page', () => {
  it('names the chosen route and turns with the arrow keys', async () => {
    const root = mount(globeHtml)
    const cleanup = bindLumenDotGlobe(root)
    const press = (key: string, options: KeyboardEventInit = {}) =>
      root.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key, ...options }))

    expect(root.tabIndex).toBe(0)

    show(true)

    run(0.2)

    root.dataset.selected = 'CO-JP'

    await Promise.resolve()

    run(0.2)

    expect(find(root, '.ui-dot-globe__tag').textContent).toBe('Japan, planned')
    const japan = find(root, '[data-route="CO-JP"]')

    expect(japan.getAttribute('aria-current')).toBe('true')
    japan.dataset.tag = 'Japan, done'
    await Promise.resolve()
    expect(find(root, '.ui-dot-globe__tag').textContent).toBe('Japan, done')

    root.dataset.selected = 'CO-ES'
    await Promise.resolve()
    expect(japan.hasAttribute('aria-current')).toBe(false)
    expect(find(root, '[data-route="CO-ES"]').getAttribute('aria-current')).toBe('true')

    // A handled key is prevented, so the page doesn't scroll as well.
    expect(press('ArrowLeft')).toBe(false)
    expect(press('ArrowLeft', { metaKey: true })).toBe(true)
    expect(press('Home')).toBe(true)

    delete root.dataset.interactive

    expect(press('ArrowLeft')).toBe(true)

    cleanup()
  })
})

describe('dot wave in the page', () => {
  const setup = () => {
    const root = mount(waveHtml)
    const audio = root.querySelector('audio')
    const seek = root.querySelector('input')
    let paused = true

    if (!audio || !seek) throw new Error('The player needs its audio and its position control.')

    Object.defineProperty(audio, 'paused', { get: () => paused })

    const play = vi.spyOn(audio, 'play').mockImplementation(() => {
      paused = false

      audio.dispatchEvent(new Event('play'))

      return Promise.resolve()
    })

    vi.spyOn(audio, 'pause').mockImplementation(() => {
      paused = true

      audio.dispatchEvent(new Event('pause'))
    })

    return { audio, button: find(root, 'button'), play, root, seek }
  }

  it('plays, pauses and says so in the copy of the page', () => {
    const { button, play, root } = setup()
    const cleanup = bindLumenDotWave(root)

    expect(button.getAttribute('aria-label')).toBe('Listen')
    expect(find(root, '.ui-dot-wave__time').textContent).toBe('0:00 / 1:00')

    button.click()

    expect(play).toHaveBeenCalledTimes(1)
    expect(button.getAttribute('aria-label')).toBe('Stop')
    expect(root.dataset.playing).toBe('true')

    button.click()

    expect(button.getAttribute('aria-label')).toBe('Listen')

    cleanup()

    button.click()

    expect(play).toHaveBeenCalledTimes(1)
  })

  it('updates the clock quietly during playback and seeks from the actual time', () => {
    const { audio, button, root, seek } = setup()
    const cleanup = bindLumenDotWave(root)

    button.click()
    seek.focus()
    audio.currentTime = 8
    audio.dispatchEvent(new Event('timeupdate'))
    expect(find(root, '.ui-dot-wave__time').textContent).toBe('0:08 / 1:00')
    expect(seek.getAttribute('aria-valuetext')).toBe('0:00 / 1:00')

    seek.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }))
    expect(audio.currentTime).toBe(9)
    expect(seek.getAttribute('aria-valuetext')).toBe('0:09 / 1:00')
    audio.currentTime = 13
    audio.dispatchEvent(new Event('timeupdate'))
    button.click()
    expect(seek.getAttribute('aria-valuetext')).toBe('0:13 / 1:00')
    expect(seek.valueAsNumber).toBe(13)

    cleanup()
  })

  it('moves the sound from the position control and speaks the time', () => {
    const { audio, root, seek } = setup()
    const cleanup = bindLumenDotWave(root)

    seek.value = '45'

    seek.dispatchEvent(new Event('input', { bubbles: true }))

    expect(audio.currentTime).toBe(45)
    expect(seek.getAttribute('aria-valuetext')).toBe('0:45 / 1:00')

    cleanup()
  })

  it('rests before playback and after pausing, and repaints once on a paused seek', () => {
    const { button, root, seek } = setup()
    const cleanup = bindLumenDotWave(root)

    show(true)

    expect(run(1)).toBe(1)

    button.click()

    expect(run(1)).toBeGreaterThan(5)

    button.click()

    expect(run(1)).toBe(1)

    seek.value = '1.25'
    seek.dispatchEvent(new Event('input'))

    expect(run(1)).toBe(1)
    expect(seek.valueAsNumber).toBe(1.25)

    cleanup()
  })

  it('seeks one second per arrow, respecting direction, bounds and modified keys', () => {
    const { audio, root, seek } = setup()
    const cleanup = bindLumenDotWave(root)
    const press = (key: string, options: KeyboardEventInit = {}) =>
      seek.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key, ...options }))

    expect(press('ArrowRight')).toBe(false)
    expect(audio.currentTime).toBe(1)
    expect(seek.getAttribute('aria-valuetext')).toBe('0:01 / 1:00')
    expect(press('ArrowRight', { altKey: true })).toBe(true)
    expect(press('End')).toBe(true)

    seek.style.direction = 'rtl'
    press('ArrowRight')
    press('ArrowDown')
    expect(audio.currentTime).toBe(0)

    seek.value = '59.75'
    press('ArrowLeft')
    expect(audio.currentTime).toBe(60)
    press('ArrowDown')
    expect(audio.currentTime).toBe(59)

    cleanup()

    expect(press('ArrowUp')).toBe(true)
  })

  it('draws the start of the recording on the same side as the range minimum', async () => {
    const { audio, root } = setup()
    const track = find(root, '.ui-dot-wave__track')
    const draw = vi.spyOn(DotBatch.prototype, 'add')

    audio.currentTime = 15
    const cleanup = bindLumenDotWave(root)

    show(true)
    run(0.2)
    expect(draw.mock.calls[0]?.[2]).toBeLessThan(120)
    draw.mockClear()

    track.style.direction = 'rtl'
    track.dir = 'rtl'
    await Promise.resolve()
    run(0.2)
    expect(draw.mock.calls[0]?.[2]).toBeGreaterThan(360)

    draw.mockRestore()
    cleanup()
  })

  it('keeps a download through label changes and cancels it for new sources, supplied peaks or cleanup', async () => {
    const { audio, button, root } = setup()
    const downloads: AbortSignal[] = []
    const fetcher = vi.fn((_address: string, options: { signal: AbortSignal }) => {
      downloads.push(options.signal)
      return new Promise<Response>((_resolve, reject) => {
        options.signal.addEventListener('abort', () => {
          reject(new Error('canceled'))
        })
      })
    })
    vi.stubGlobal('fetch', fetcher)
    delete root.dataset.peaks
    const cleanup = bindLumenDotWave(root)

    show(true)
    run(0.2)
    root.dataset.playLabel = 'Play recording'
    root.dataset.tone = 'accent'
    root.dataset.duration = '120'
    await Promise.resolve()
    run(0.2)
    expect(button.getAttribute('aria-label')).toBe('Play recording')
    expect(fetcher).toHaveBeenCalledTimes(1)
    expect(downloads[0]?.aborted).toBe(false)

    audio.src = '/birds.mp3'
    await Promise.resolve()
    run(0.2)
    expect(downloads[0]?.aborted).toBe(true)
    expect(fetcher.mock.calls[1]?.[0]).toBe(audio.src)

    root.dataset.peaks = '0.5 1'
    await Promise.resolve()
    run(0.2)
    expect(downloads[1]?.aborted).toBe(true)
    expect(fetcher).toHaveBeenCalledTimes(2)

    delete root.dataset.peaks
    await Promise.resolve()
    run(0.2)
    cleanup()
    expect(downloads[2]?.aborted).toBe(true)
  })

  it('downloads the sound only when the page gives no peaks', () => {
    const fetcher = vi.fn(() => Promise.reject(new Error('offline')))

    vi.stubGlobal('fetch', fetcher)

    const first = bindLumenDotWave(setup().root)

    show(true)

    run(0.2)

    expect(fetcher).not.toHaveBeenCalled()

    first()

    const { root } = setup()

    delete root.dataset.peaks

    const second = bindLumenDotWave(root)

    show(true)

    run(0.4)

    expect(fetcher).toHaveBeenCalledTimes(1)

    second()
  })
})

describe('dot image colors', () => {
  it('reads whether the page is dark from the canvas color', () => {
    expect(isDarkDotCanvas('hsl(240 20% 7%)')).toBe(true)
    expect(isDarkDotCanvas('hsl(240 20% 98%)')).toBe(false)
  })
})
