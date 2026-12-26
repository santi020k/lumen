// Run the same scripts that Dioxus sends to a browser or system webview.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { setImmediate } from 'node:timers/promises'
import { runInContext } from 'node:vm'

import { JSDOM } from 'jsdom'

const read = path => readFile(new URL(path, import.meta.url), 'utf8')
const [canvasSource, toggleSource, navigationSource, seatMapSource, engine, fixtures] = await Promise.all([
  read('../src/motion/dot_canvas.rs'),
  read('../src/motion/motion_toggle.rs'),
  read('../src/navigation/web.rs'),
  read('../src/inputs/seat_map/bridge.rs'),
  read('../assets/lumen-dots.generated.js'),
  read('./fixtures/motion.json')
])
// The parity tests hold the crate to this markup.
const markup = JSON.parse(fixtures)
const bindDots = canvasSource.split('const BIND_DOTS: &str = r#"')[1]?.split('"#;')[0]
const watchMotion = toggleSource.split('const WATCH_MOTION: &str = r"')[1]?.split('\n";')[0]
const themeDots = navigationSource.split('const THEME_DOTS_SCRIPT: &str = r#"')[1]?.split('"#;')[0]
const seatMap = seatMapSource.split('const SEAT_MAP_SCRIPT: &str = r#"')[1]?.split('"#;')[0]
assert.ok(bindDots)
assert.ok(watchMotion)
assert.ok(themeDots)
assert.ok(seatMap)

/** Starts a script with the two ends of a Dioxus eval channel. */
const start = (dom, script) => {
  const sent = []
  const queue = []
  const waiting = []
  const dioxus = {
    recv: () => {
      if (queue.length > 0) return Promise.resolve(queue.shift())

      const { promise, resolve } = Promise.withResolvers()

      waiting.push(resolve)

      return promise
    },
    send: value => sent.push(value)
  }
  const send = async value => {
    const resolve = waiting.shift()

    if (resolve) resolve(value)
    else queue.push(value)

    await setImmediate()
  }
  const done = runInContext(`(async dioxus => { ${script} })`, dom.getInternalVMContext())(dioxus)

  return { done, send, sent }
}

const open = (context, html, url = 'https://example.test/') => {
  const dom = new JSDOM(html, { pretendToBeVisual: true, runScripts: 'outside-only', url })

  context.after(() => dom.window.close())

  return dom
}

test('the engine exposes one behavior per canvas component and loads once', context => {
  const dom = open(context, '<main></main>')

  dom.window.eval(engine)

  const behaviors = dom.window.lumenDioxusDots

  assert.deepEqual(Object.keys(behaviors).sort(), [
    'chart',
    'cursor',
    'effect',
    'field',
    'flow',
    'globe',
    'image',
    'map',
    'progress',
    'secret',
    'shape',
    'surface',
    'thread',
    'veil',
    'voice',
    'wave'
  ])

  dom.window.eval(engine)

  assert.equal(dom.window.lumenDioxusDots, behaviors)
})

/** Stands in for the drawing APIs that jsdom doesn't have. */
const fakeCanvas = ({ window }) => {
  const noop = () => undefined
  class Path2D {
    arc = noop
    bezierCurveTo = noop
    moveTo = noop
  }
  class Observer {
    disconnect = noop
    observe = noop
  }
  const context = new Proxy(
    {},
    {
      get: (_, name) =>
        name === 'getImageData'
          ? (_x, _y, width, height) => ({ data: new Uint8ClampedArray(width * height * 4).fill(255) })
          : () => ({ fontBoundingBoxAscent: 10, fontBoundingBoxDescent: 2 }),
      set: () => true
    }
  )

  Object.assign(window, { IntersectionObserver: Observer, Path2D, ResizeObserver: Observer })
  window.HTMLCanvasElement.prototype.getContext = () => context
}

test('every new drawing binds the markup of its component and cleans up', context => {
  for (const kind of ['chart', 'flow', 'globe', 'image', 'progress', 'wave']) {
    const dom = open(context, markup[`dot-${kind}-default`])

    fakeCanvas(dom)
    dom.window.eval(engine)

    const root = dom.window.document.querySelector(`.ui-dot-${kind}`)
    const cleanup = dom.window.lumenDioxusDots[kind](root)

    assert.ok(root.querySelector('canvas'), kind)

    cleanup()

    assert.equal(root.querySelector('canvas'), null, kind)
  }
})

test('a thread follows its endpoints, pulses and clears the line on removal', async context => {
  const dom = open(context, `<button id="save">Save</button><p id="saved">Saved</p>${markup['thread-default']}`)
  const { document, DOMRect } = dom.window
  const root = document.querySelector('.ui-thread')
  const save = document.querySelector('#save')
  const saved = document.querySelector('#saved')
  const frame = () => new Promise(resolve => dom.window.requestAnimationFrame(resolve))

  root.getBoundingClientRect = () => new DOMRect(0, 0, 300, 100)
  save.getBoundingClientRect = () => new DOMRect(0, 0, 50, 20)
  saved.getBoundingClientRect = () => new DOMRect(200, 0, 50, 20)
  dom.window.eval(engine)
  const cleanup = dom.window.lumenDioxusDots.thread(root)
  const line = root.querySelector('.ui-thread__line')
  assert.equal(line.getAttribute('d'), 'M 50 10 C 125 10 125 10 200 10')

  save.click()
  assert.equal(root.hasAttribute('data-pulsing'), true)
  saved.getBoundingClientRect = () => new DOMRect(220, 60, 50, 20)
  dom.window.dispatchEvent(new dom.window.Event('resize'))
  await frame()
  assert.equal(line.getAttribute('d'), 'M 50 10 C 135 10 135 70 220 70')

  saved.remove()
  await Promise.resolve()
  await frame()
  assert.equal(line.hasAttribute('d'), false)
  cleanup()
  assert.equal(root.innerHTML, '')
  assert.equal(root.getAttribute('aria-hidden'), 'true')
})

test('a voice recorder binds its markup without opening the microphone and cleans up', context => {
  const dom = open(context, markup['voice-recorder-default'])
  const requests = []

  fakeCanvas(dom)
  Object.assign(dom.window, {
    MediaRecorder: class {},
    OfflineAudioContext: class {}
  })
  dom.window.HTMLMediaElement.prototype.pause = () => undefined
  Object.defineProperty(dom.window.navigator, 'mediaDevices', {
    configurable: true,
    value: {
      getUserMedia: constraints => {
        requests.push(constraints)

        return Promise.reject(new dom.window.DOMException('Denied', 'NotAllowedError'))
      }
    }
  })
  dom.window.eval(engine)

  const root = dom.window.document.querySelector('.ui-voice-recorder')
  const cleanup = dom.window.lumenDioxusDots.voice(root)

  // Recording starts only on an explicit action.
  assert.deepEqual(requests, [])
  assert.equal(root.dataset.state, 'idle')
  assert.ok(root.querySelector('[data-slot="voice-recorder-record"]'))

  cleanup()

  assert.equal(root.querySelector('[data-slot="voice-recorder-record"]'), null)
  assert.deepEqual(requests, [])
})

test('a target of a flow stays chosen until it is pressed again', context => {
  const dom = open(context, markup['dot-flow-default'])

  fakeCanvas(dom)
  dom.window.eval(engine)

  const root = dom.window.document.querySelector('.ui-dot-flow')
  const cleanup = dom.window.lumenDioxusDots.flow(root)
  const pressed = () => [...root.querySelectorAll('button')].map(button => button.getAttribute('aria-pressed'))
  const [rent, food] = root.querySelectorAll('button')

  rent.click()
  assert.deepEqual(pressed(), ['true', 'false', 'false'])

  food.click()
  assert.deepEqual(pressed(), ['false', 'true', 'false'])

  food.click()
  assert.deepEqual(pressed(), ['false', 'false', 'false'])

  cleanup()
})

test('a canvas asks for the engine once, binds its root and cleans up', async context => {
  const dom = open(context, '<div data-ui-dots-root="a"></div><div data-ui-dots-root="b"></div>')
  const calls = []
  const first = start(dom, bindDots)

  await first.send(['a', 'surface'])
  assert.deepEqual(first.sent, [true])

  dom.window.lumenDioxusDots = {
    surface: root => {
      calls.push(`bind ${root.dataset.uiDotsRoot}`)

      return () => calls.push(`clean ${root.dataset.uiDotsRoot}`)
    }
  }
  await first.send('ready')

  const second = start(dom, bindDots)

  await second.send(['b', 'surface'])
  assert.deepEqual(second.sent, [])
  assert.deepEqual(calls, ['bind a', 'bind b'])

  await first.send('stop')
  await first.done
  assert.deepEqual(calls, ['bind a', 'bind b', 'clean a'])

  await second.send('stop')
  await second.done
})

test('a canvas that unmounts before the engine arrives binds nothing', async context => {
  const dom = open(context, '<div data-ui-dots-root="a"></div>')
  const script = start(dom, bindDots)

  await script.send(['a', 'field'])
  await script.send('stop')
  await script.done

  assert.deepEqual(script.sent, [true])
})

test('the motion toggle saves a pause and puts the earlier intensity back', async context => {
  const dom = open(context, '<main></main>')
  const { document, localStorage } = dom.window
  const root = document.documentElement
  const changes = []

  root.dataset.uiMotion = 'calm'
  root.addEventListener('ui:motion-change', event => changes.push({ ...event.detail }))

  const script = start(dom, watchMotion)

  await script.send('lumen-motion')
  await script.send(true)

  assert.equal(root.dataset.uiMotion, 'reduce')
  assert.equal(localStorage.getItem('lumen-motion'), 'paused')

  await script.send(false)

  assert.equal(root.dataset.uiMotion, 'calm')
  assert.equal(root.hasAttribute('data-ui-motion-previous'), false)
  assert.equal(localStorage.getItem('lumen-motion'), null)
  assert.deepEqual(changes, [
    { paused: true, storageKey: 'lumen-motion' },
    { paused: false, storageKey: 'lumen-motion' }
  ])
  assert.deepEqual(script.sent, [false, true, false])

  await script.send('stop')
  await script.done
})

test('the motion toggle restores a saved pause', async context => {
  const dom = open(context, '<main></main>')

  dom.window.localStorage.setItem('site-motion', 'paused')

  const script = start(dom, watchMotion)

  await script.send('site-motion')

  assert.equal(dom.window.document.documentElement.dataset.uiMotion, 'reduce')
  assert.deepEqual(script.sent, [true])

  await script.send('stop')
  await script.done
})

const openThemeToggle = context => {
  const dom = open(context, '<button data-ui-theme-dots-origin="toggle"></button>')
  const { document } = dom.window
  const runs = []

  document.querySelector('button').getBoundingClientRect = () => new dom.window.DOMRect(980, 20, 40, 40)

  document.startViewTransition = update => {
    const finished = Promise.withResolvers()
    const ready = Promise.withResolvers()

    runs.push({ finish: finished.resolve, skip: () => ready.reject(new Error('Skipped')), update })

    return { finished: finished.promise, ready: ready.promise }
  }

  return { document, dom, root: document.documentElement, runs }
}

const press = async dom => {
  const script = start(dom, themeDots)

  await script.send('toggle')

  return script.done
}

test('the theme dots answer once the browser has the old page and clear the root after', async context => {
  const { dom, root, runs } = openThemeToggle(context)
  const answer = press(dom)

  await setImmediate()
  assert.equal(root.hasAttribute('data-ui-theme-dots'), true)
  assert.equal(root.style.getPropertyValue('--ui-theme-dots-x'), '1000px')
  assert.equal(root.style.getPropertyValue('--ui-theme-dots-y'), '40px')
  assert.equal(
    root.style.getPropertyValue('--ui-theme-dots-reach'),
    `${Math.ceil(Math.hypot(1000, dom.window.innerHeight - 40))}px`
  )

  // A press while they run changes nothing.
  assert.equal(await press(dom), false)
  assert.equal(runs.length, 1)

  runs[0].update()
  assert.equal(await answer, true)
  assert.equal(root.hasAttribute('data-ui-theme-dots'), true)

  runs[0].finish()
  await setImmediate()
  assert.equal(root.hasAttribute('data-ui-theme-dots'), false)
  assert.equal(root.hasAttribute('style'), false)
})

test('the theme dots answer and clear the root when the browser skips or refuses them', async context => {
  const { document, dom, root, runs } = openThemeToggle(context)
  const answer = press(dom)

  await setImmediate()
  runs[0].skip()
  assert.equal(await answer, true)
  assert.equal(root.hasAttribute('data-ui-theme-dots'), false)

  document.startViewTransition = () => {
    throw new Error('Unavailable')
  }
  assert.equal(await press(dom), true)
  assert.equal(root.hasAttribute('data-ui-theme-dots'), false)
  assert.equal(root.hasAttribute('style'), false)
})

test('the theme dots answer at once where they cannot run', async context => {
  const { document, dom, root, runs } = openThemeToggle(context)

  for (const query of ['(prefers-reduced-motion: reduce)', '(forced-colors: active)']) {
    dom.window.matchMedia = media => ({ matches: media === query })
    assert.equal(await press(dom), true)
  }

  dom.window.matchMedia = () => ({ matches: false })
  root.dataset.uiMotion = 'reduce'
  assert.equal(await press(dom), true)
  delete root.dataset.uiMotion

  assert.equal(runs.length, 0)

  document.startViewTransition = undefined
  assert.equal(await press(dom), true)
  assert.equal(root.hasAttribute('data-ui-theme-dots'), false)
})

/** A form with three seats, of which the server chose the first one, and its running script. */
const openSeatMap = async (context, prepare) => {
  const seats = ['A1', 'A2', 'A3'].map(
    (id, index) => `<input class="ui-seat-map__input" type="checkbox" value="${id}"${index === 0 ? ' checked' : ''}>`
  )
  const dom = open(
    context,
    `<form><fieldset data-ui-seat-map="m"><div class="ui-seat-map__viewport" tabindex="0">${seats.join('')}</div></fieldset></form>`
  )
  const { document } = dom.window
  const inputs = [...document.querySelectorAll('input')]

  prepare?.(inputs)

  const script = start(dom, seatMap)

  await script.send('m')

  return {
    ...script,
    document,
    dom,
    form: document.querySelector('form'),
    inputs,
    // The arrays belong to the page, so a strict comparison needs copies.
    take: () => structuredClone(script.sent.splice(0))
  }
}

/** Lets the timer run that follows a form reset. */
const afterReset = dom => new Promise(resolve => dom.window.setTimeout(resolve, 5))

test('a seat map reports seats chosen before it was live and writes the answer', async context => {
  const { done, inputs, send, take } = await openSeatMap(context, seats => {
    seats[0].checked = false
    seats[1].checked = true
  })

  assert.deepEqual(take(), [
    [
      'early',
      [
        ['A1', false],
        ['A2', true]
      ]
    ]
  ])

  inputs[2].disabled = true
  await send(['checks', ['A1', 'A3']])
  assert.deepEqual(
    inputs.map(seat => seat.checked),
    [true, false, false]
  )

  await send(['stop', null])
  await done
})

test('a required seat map keeps its message on one seat', async context => {
  const { done, form, inputs, send, take } = await openSeatMap(context)
  const messages = () => inputs.map(seat => seat.validationMessage)

  assert.deepEqual(take(), [])

  await send(['require', ['A2', 'Choose a seat']])
  assert.deepEqual(messages(), ['', 'Choose a seat', ''])
  assert.equal(form.checkValidity(), false)

  await send(['require', ['A3', 'Choose a seat']])
  assert.deepEqual(messages(), ['', '', 'Choose a seat'])

  await send(['require', null])
  assert.deepEqual(messages(), ['', '', ''])
  assert.equal(form.checkValidity(), true)

  await send(['stop', null])
  await done
})

test('a seat map moves the focus and tells when only the window lost it', async context => {
  const { document, dom, done, inputs, send, take } = await openSeatMap(context)

  await send(['focus', 'A2'])
  assert.equal(document.activeElement, inputs[1])

  // The window lost the focus, so the seat is still the active element.
  inputs[1].dispatchEvent(new dom.window.FocusEvent('blur'))
  assert.deepEqual(take(), [['away', [['A2', true]]]])

  inputs[2].focus()
  assert.deepEqual(take(), [])

  await send(['focus', null])
  assert.equal(document.activeElement.className, 'ui-seat-map__viewport')

  await send(['stop', null])
  await done
})

test('a seat map reports a form reset unless the page cancels it', async context => {
  const { dom, done, form, send, take } = await openSeatMap(context)

  form.reset()
  await afterReset(dom)
  assert.deepEqual(take(), [['reset', []]])

  form.addEventListener('reset', event => event.preventDefault(), { once: true })
  form.reset()
  await afterReset(dom)
  assert.deepEqual(take(), [])

  await send(['stop', null])
  await done
  form.reset()
  await afterReset(dom)
  assert.deepEqual(take(), [])
})
