// Run the same script that Dioxus sends to a browser or system webview.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { setImmediate } from 'node:timers/promises'
import { runInContext } from 'node:vm'

import { JSDOM } from 'jsdom'

const rust = await readFile(new URL('../src/motion/list.rs', import.meta.url), 'utf8')
const script = rust.split('const LIST_MOTION: &str = r#"')[1]?.split('"#;')[0]
assert.ok(script)

const mount = async (context, settings, html) => {
  const dom = new JSDOM(html, { runScripts: 'outside-only' })
  const { window } = dom
  const root = window.document.querySelector('[data-ui-list-motion]')
  const preference = new window.EventTarget()
  const animations = []

  root.style.position = 'relative'
  window.matchMedia = () => preference

  // A row occupies 20px in the stack. Toast placement pins its lower edge.
  const position = node => [...root.children].indexOf(node) * 20
  const prototype = window.HTMLElement.prototype

  Object.defineProperties(prototype, {
    getBoundingClientRect: {
      value() {
        return new window.DOMRect(0, this === root ? 0 : position(this), 120, 20)
      }
    },
    offsetTop: {
      get() {
        return this === root ? 500 - root.childElementCount * 20 : position(this)
      }
    },
    animate: {
      value(frames, timing) {
        const { promise, resolve } = Promise.withResolvers()
        const animation = {
          cancel() {
            this.canceled = true
            resolve()
          },
          canceled: false,
          element: this,
          finished: promise,
          frames,
          timing
        }

        animations.push(animation)
        return animation
      }
    }
  })

  const stop = Promise.withResolvers()
  const start = runInContext(`(async dioxus => { ${script} })`, dom.getInternalVMContext())
  const config = [[root.dataset.uiListMotion, settings]]
  const watching = start({ recv: () => config.shift() ?? stop.promise })
  const destroy = async () => {
    stop.resolve('stop')
    await watching
  }

  context.after(async () => {
    await destroy()
    window.close()
  })
  await setImmediate()
  return { animations, destroy, preference, root, window }
}

test('a client sort moves records and expanded details, but a replacement page does not', async context => {
  const { root, animations } = await mount(
    context,
    ['sort', 'standard', false],
    `<table><tbody data-ui-list-motion="table" data-ui-motion-sort="0">
      <tr data-ui-datatable-row data-value="a"></tr>
      <tr data-ui-datatable-detail></tr>
      <tr data-ui-datatable-row data-value="b"></tr>
    </tbody></table>`
  )
  const [first, details, last] = root.children

  root.prepend(last)
  await setImmediate()
  assert.equal(animations.length, 0)

  root.style.setProperty('--ui-duration', '0.2s')
  root.dataset.uiMotionSort = '1'
  root.append(last)
  await setImmediate()
  assert.deepEqual(
    animations.map(animation => animation.element),
    [first, details, last]
  )
  assert.deepEqual(
    animations.map(animation => animation.frames[0].translate),
    ['0px 20px', '0px 20px', '0px -40px']
  )
  assert.equal(animations[0].timing.duration, 200)
})

test('a removed tag fades once in an inert copy, then unmount clears the copy and observer', async context => {
  const { root, animations, destroy } = await mount(
    context,
    ['tags', 'standard', true],
    `<div data-ui-list-motion="filters">
      <span data-ui-tag data-value="a" id="a" data-ui-motion-key="a">
        <button data-dioxus-id="1" name="remove" autofocus>Remove</button>
      </span>
      <span data-ui-tag data-value="b">B</span>
    </div>`
  )
  const [first, second] = root.children

  first.remove()
  await setImmediate()
  const ghost = root.querySelector('[data-ui-motion-ghost]')

  assert.equal(animations.length, 2)
  assert.equal(animations[0].element, second)
  assert.equal(animations[0].frames[0].translate, '0px 20px')
  assert.equal(animations[1].element, ghost)
  assert.equal(ghost.getAttribute('aria-hidden'), 'true')
  assert.equal(ghost.hasAttribute('inert'), true)
  assert.equal(ghost.hasAttribute('id'), false)
  assert.equal(ghost.hasAttribute('data-ui-motion-key'), false)
  assert.equal(ghost.querySelector('[name], [autofocus], [data-dioxus-id]'), null)
  assert.equal(ghost.querySelector('button').disabled, true)

  await destroy()
  assert.equal(ghost.isConnected, false)
  second.remove()
  await setImmediate()
  assert.equal(animations.length, 2)
})

test('toasts glide with a bottom stack while CSS owns entry, scoped and system reduction stop it', async context => {
  const { root, animations, preference, window } = await mount(
    context,
    ['toasts', 'standard', false],
    '<div data-ui-list-motion="stack"><aside data-ui-toast id="first"></aside></div>'
  )
  const next = window.document.createElement('aside')

  next.dataset.uiToast = 'true'
  root.append(next)
  await setImmediate()
  assert.equal(animations.length, 1)
  assert.equal(animations[0].element, root.firstElementChild)
  assert.equal(animations[0].frames[0].translate, '0px 20px')

  preference.matches = true
  preference.dispatchEvent(new window.Event('change'))
  assert.equal(animations[0].canceled, true)
  next.remove()
  await setImmediate()
  assert.equal(animations.length, 1)

  preference.matches = false
  root.parentElement.dataset.uiMotion = 'reduce'
  root.append(next)
  await setImmediate()
  assert.equal(animations.length, 1)

  delete root.parentElement.dataset.uiMotion
  root.style.setProperty('--ui-duration', '0ms')
  next.remove()
  await setImmediate()
  assert.equal(animations.length, 1)
})

test('an interrupted move resumes from its measured offset, and an unreadable offset settles at once', async context => {
  const { root, animations, window } = await mount(
    context,
    ['group', 'standard', false],
    `<div data-ui-list-motion="queue">
      <span data-ui-motion-key="a"></span>
      <span data-ui-motion-key="b"></span>
      <span data-ui-motion-key="c"></span>
    </div>`
  )
  const [a, b, c] = root.children
  // The browser reports each item's animated translate while its move runs.
  const offsets = new Map()
  const computed = window.getComputedStyle.bind(window)

  window.getComputedStyle = element => {
    const style = computed(element)

    if (!offsets.has(element)) return style

    return {
      getPropertyValue: name => (name === 'translate' ? offsets.get(element) : style.getPropertyValue(name))
    }
  }

  root.append(a)
  await setImmediate()
  assert.deepEqual(
    animations.map(animation => [animation.element, animation.frames[0].translate]),
    [
      [b, '0px 20px'],
      [c, '0px 20px'],
      [a, '0px -40px']
    ]
  )

  // Halfway through, each item sits midway between its old and new place.
  offsets.set(b, '0px 10px')
  offsets.set(c, '0px 10px')
  offsets.set(a, '0px -20px')
  root.prepend(a)
  await setImmediate()
  assert.equal(
    animations.slice(0, 3).every(animation => animation.canceled),
    true
  )
  assert.deepEqual(
    animations.slice(3).map(animation => [animation.element, animation.frames[0].translate]),
    [
      [a, '0px 20px'],
      [b, '0px -10px'],
      [c, '0px -10px']
    ]
  )

  // A value that is not plain pixels can't place items, so the next layout applies immediately.
  offsets.set(a, '10%')
  root.append(a)
  await setImmediate()
  assert.equal(
    animations.slice(3).every(animation => animation.canceled),
    true
  )
  assert.equal(animations.length, 6)
})

test('a move interrupted while an exit copy fades settles at once', async context => {
  const { root, animations } = await mount(
    context,
    ['tags', 'standard', true],
    `<div data-ui-list-motion="chips">
      <span data-ui-tag data-value="a">A</span>
      <span data-ui-tag data-value="b">B</span>
      <span data-ui-tag data-value="c">C</span>
    </div>`
  )
  const [first, second] = root.children

  first.remove()
  await setImmediate()
  assert.equal(animations.length, 3)

  second.remove()
  await setImmediate()
  assert.equal(animations.length, 3)
  assert.equal(
    animations.every(animation => animation.canceled),
    true
  )
  assert.equal(root.querySelector('[data-ui-motion-ghost]'), null)
})

test('motion groups skip ambiguous keys and unsafe copies, then fade only new keyed items', async context => {
  const { root, animations, window } = await mount(
    context,
    ['group', 'slow', true],
    `<div data-ui-list-motion="list">
      <span data-ui-motion-key="a"></span>
      <div data-ui-motion-key="media"><video></video></div>
    </div>`
  )
  const [first, media] = root.children

  root.append(first.cloneNode(true))
  media.remove()
  await setImmediate()
  assert.equal(animations.length, 0)
  assert.equal(root.querySelector('[data-ui-motion-ghost]'), null)

  const next = window.document.createElement('span')

  next.dataset.uiMotionKey = 'added'
  root.style.setProperty('--_ui-motion-scale', '0.75')
  root.append(next)
  await setImmediate()
  assert.equal(animations.length, 1)
  assert.equal(animations[0].element, next)
  assert.equal(animations[0].frames[0].opacity, 0)
  assert.equal(animations[0].timing.duration, 225)

  // A second update before the first one settles keeps the newest layout immediately.
  next.remove()
  await setImmediate()
  assert.equal(animations[0].canceled, true)
  assert.equal(animations.length, 1)
  assert.equal(root.querySelector('[data-ui-motion-ghost]'), null)
})
