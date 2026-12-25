// @vitest-environment jsdom
import { afterEach, beforeAll, beforeEach, describe, expect, test as it, vi } from 'vitest'

import { defineLumenElements } from './index.js'

const binders = vi.hoisted(() => ({
  bindLumenDotField: vi.fn(),
  bindLumenDotShape: vi.fn(),
  bindLumenDotSurface: vi.fn(),
  bindLumenWorldMapDots: vi.fn()
}))

vi.mock('@santi020k/lumen-core/dots', () => binders)

const release = vi.fn()

const mount = async (html: string): Promise<HTMLElement> => {
  document.body.innerHTML = html

  await vi.dynamicImportSettled()

  const root = document.body.firstElementChild

  if (!(root instanceof HTMLElement)) throw new Error('The fixture needs one root element.')

  return root
}

beforeAll(() => {
  defineLumenElements()
})

beforeEach(() => {
  for (const binder of Object.values(binders)) binder.mockReset().mockReturnValue(release)

  release.mockReset()

  localStorage.clear()

  document.documentElement.removeAttribute('data-ui-motion')
})

afterEach(() => {
  document.body.replaceChildren()
})

describe('dot elements', () => {
  it('binds a field once, follows its attributes and releases it', async () => {
    const field = await mount('<lumen-dot-field density="high" calm="false">Trips</lumen-dot-field>')

    expect(binders.bindLumenDotField).toHaveBeenCalledExactlyOnceWith(field)
    expect(field.dataset.density).toBe('high')
    expect(field.dataset.calm).toBe('false')
    expect(field.dataset.interactive).toBe('true')
    expect(field.querySelectorAll('.ui-dot-field__dots')).toHaveLength(1)

    field.setAttribute('backdrop', '')

    field.setAttribute('density', 'enormous')

    expect(field.hasAttribute('data-backdrop')).toBe(true)
    expect(field.dataset.density).toBe('medium')
    expect(binders.bindLumenDotField).toHaveBeenCalledTimes(1)

    field.remove()

    expect(release).toHaveBeenCalledTimes(1)
  })

  it('moves surface content into place and announces later statuses', async () => {
    const surface = await mount('<lumen-dot-surface label="Adding your card"><p>Card</p></lumen-dot-surface>')
    const content = surface.querySelector('.ui-dot-surface__content')

    expect(content?.textContent).toBe('Card')
    expect(surface.dataset.status).toBe('pending')

    surface.setAttribute('label', 'Card added')

    surface.setAttribute('status', 'ready')

    expect(surface.dataset.status).toBe('ready')
    expect(surface.querySelector('[role="status"]')?.textContent).toBe('Card added')

    surface.append(document.createElement('footer'))

    await Promise.resolve()

    expect(content?.querySelector('footer')).not.toBeNull()
  })

  it('redraws a status without the canvas code', async () => {
    const status = await mount('<lumen-dot-status size="sm"></lumen-dot-status>')

    expect(status.querySelector('svg')?.getAttribute('viewBox')).toBe('0 0 5 5')
    expect(status.querySelector('[role="status"]')).toBeNull()

    status.setAttribute('status', 'success')

    status.setAttribute('label', 'Saved')

    expect(status.dataset.status).toBe('success')
    expect(status.querySelector('[role="status"]')?.textContent).toBe('Saved')

    for (const binder of Object.values(binders)) expect(binder).not.toHaveBeenCalled()
  })

  it('writes shape text as text, never as markup', async () => {
    const shape = await mount('<lumen-dot-shape text="&lt;b&gt;8&lt;/b&gt;" count="1e9"></lumen-dot-shape>')

    expect(shape.querySelector('.ui-dot-shape__text')?.textContent).toBe('<b>8</b>')
    expect(shape.querySelector('b')).toBeNull()
    expect(shape.dataset.count).toBe('5000')
    expect(binders.bindLumenDotShape).toHaveBeenCalledExactlyOnceWith(shape)
  })
})

describe('lumen-motion-toggle', () => {
  it('works from the pointer and the keyboard and stays in step with the page', async () => {
    const toggle = await mount('<lumen-motion-toggle></lumen-motion-toggle>')

    expect(toggle.getAttribute('role')).toBe('button')
    expect(toggle.getAttribute('aria-label')).toBe('Pause motion')
    expect(toggle.getAttribute('aria-pressed')).toBe('false')

    toggle.click()

    await Promise.resolve()

    expect(document.documentElement.dataset.uiMotion).toBe('reduce')
    expect(toggle.getAttribute('aria-pressed')).toBe('true')

    toggle.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: ' ' }))

    await Promise.resolve()

    expect(document.documentElement.hasAttribute('data-ui-motion')).toBe(false)
    expect(toggle.getAttribute('aria-pressed')).toBe('false')
    expect(localStorage.getItem('lumen-motion')).toBeNull()
  })
})
