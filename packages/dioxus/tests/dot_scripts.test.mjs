// Run the same scripts that Dioxus sends to a browser or system webview.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { setImmediate } from 'node:timers/promises'
import { runInContext } from 'node:vm'

import { JSDOM } from 'jsdom'

const read = path => readFile(new URL(path, import.meta.url), 'utf8')
const [canvasSource, toggleSource, engine] = await Promise.all([
  read('../src/motion/dot_canvas.rs'),
  read('../src/motion/motion_toggle.rs'),
  read('../assets/lumen-dots.generated.js')
])
const bindDots = canvasSource.split('const BIND_DOTS: &str = r#"')[1]?.split('"#;')[0]
const watchMotion = toggleSource.split('const WATCH_MOTION: &str = r"')[1]?.split('\n";')[0]
assert.ok(bindDots)
assert.ok(watchMotion)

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

  assert.deepEqual(Object.keys(behaviors).sort(), ['field', 'map', 'shape', 'surface'])

  dom.window.eval(engine)

  assert.equal(dom.window.lumenDioxusDots, behaviors)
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
