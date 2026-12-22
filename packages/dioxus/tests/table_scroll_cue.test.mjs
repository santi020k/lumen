// Run the observer that Table sends to browser and webview renderers.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { setImmediate } from 'node:timers/promises'
import { runInContext } from 'node:vm'

import { JSDOM } from 'jsdom'

const rust = await readFile(new URL('../src/data/table.rs', import.meta.url), 'utf8')
const script = rust.split('const TABLE_CONTENT_SCRIPT: &str = r"')[1]?.split('";')[0]
assert.ok(script)

test('table content changes are batched, follow replacements and stop when the cue is removed', async context => {
  const dom = new JSDOM(
    `<div data-scroll-cue-viewport><table></table></div>
     <div id="hint" data-scroll-cue-message hidden></div>
     <div data-scroll-cue-viewport><table><tbody><tr><td>One</td></tr></tbody></table></div>`,
    { runScripts: 'outside-only' }
  )
  const { window } = dom
  const { document } = window
  const observed = new Set()
  const frames = new Map()
  const notifications = []
  let nextId = 0

  window.ResizeObserver = class {
    observe = table => observed.add(table)
    unobserve = table => observed.delete(table)
    disconnect = () => observed.clear()
  }
  window.requestAnimationFrame = callback => {
    const id = nextId++
    frames.set(id, callback)
    return id
  }
  window.cancelAnimationFrame = id => frames.delete(id)
  const flush = async () => {
    await setImmediate()
    assert.equal(frames.size, 1)
    for (const callback of frames.values()) callback()
    frames.clear()
  }

  const stop = Promise.withResolvers()
  const args = ['hint']
  const start = runInContext(`(async dioxus => { ${script} })`, dom.getInternalVMContext())
  const watching = start({ recv: () => args.shift() ?? stop.promise, send: value => notifications.push(value) })
  context.after(async () => {
    stop.resolve('stop')
    await watching
    window.close()
  })

  const [unrelated, viewport] = document.querySelectorAll('[data-scroll-cue-viewport]')
  const table = viewport.querySelector('table')
  await flush()
  assert.deepEqual([...observed], [table])
  unrelated.querySelector('table').insertRow()
  viewport.setAttribute('aria-describedby', 'hint')
  await setImmediate()
  assert.equal(frames.size, 0)

  const row = table.insertRow()
  row.insertCell().textContent = 'Long description'
  await setImmediate()
  row.insertCell().textContent = 'New column'
  await flush()
  row.cells[0].firstChild.data = 'Short'
  await flush()
  row.remove()
  await flush()
  const replacement = document.createElement('table')
  table.replaceWith(replacement)
  await flush()
  assert.deepEqual([...observed], [replacement])
  assert.deepEqual(notifications, [true, true, true, true, true])

  replacement.insertRow()
  await setImmediate()
  assert.equal(frames.size, 1)
  stop.resolve('stop')
  await watching
  assert.equal(observed.size, 0)
  replacement.insertRow()
  await setImmediate()
  assert.equal(frames.size, 0)
})
