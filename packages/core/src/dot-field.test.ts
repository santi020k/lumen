// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest'

import { bindLumenDotField } from './dot-field.js'

const wake = vi.hoisted(() => vi.fn())

vi.mock('./dot-engine.js', async importOriginal => ({
  ...(await importOriginal<typeof import('./dot-engine.js')>()),
  createDotLayer: () => ({ destroy: vi.fn(), refresh: vi.fn(), wake })
}))

afterEach(() => {
  wake.mockClear()
  document.body.replaceChildren()
})

test('a marked control ripples a non-interactive backdrop from its center and plain clicks stay inert', () => {
  document.body.innerHTML = `<section>
    <div data-backdrop data-calm="false" data-interactive="false"><span class="ui-dot-field__dots"></span></div>
    <button type="button" data-plain>Plain</button>
    <button type="button" data-ui-dot-ripple>Ripple</button>
  </section>`

  const root = document.querySelector<HTMLElement>('[data-backdrop]')
  const layerHost = document.querySelector<HTMLElement>('.ui-dot-field__dots')
  const plain = document.querySelector<HTMLButtonElement>('[data-plain]')
  const trigger = document.querySelector<HTMLButtonElement>('[data-ui-dot-ripple]')

  if (!root || !layerHost || !plain || !trigger) throw new Error('The fixture is incomplete.')

  vi.spyOn(layerHost, 'getBoundingClientRect').mockReturnValue(new DOMRect(10, 5, 200, 100))
  const bounds = vi.spyOn(trigger, 'getBoundingClientRect').mockReturnValue(new DOMRect(40, 10, 20, 10))

  const cleanup = bindLumenDotField(root)

  plain.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 30, clientY: 30, detail: 1 }))
  plain.click()

  expect(wake).not.toHaveBeenCalled()
  expect(bounds).not.toHaveBeenCalled()

  // A pointer click lands on the control's center, not under the pointer.
  trigger.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 200, clientY: 90, detail: 1 }))

  expect(wake).toHaveBeenCalledTimes(1)
  expect(bounds).toHaveBeenCalledTimes(1)

  // Keyboard activation fires a click with no detail.
  trigger.click()

  expect(wake).toHaveBeenCalledTimes(2)
  expect(bounds).toHaveBeenCalledTimes(2)

  cleanup()
  trigger.click()
  expect(wake).toHaveBeenCalledTimes(2)
})
