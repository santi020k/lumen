// @vitest-environment jsdom
import { afterEach, beforeAll, beforeEach, describe, expect, test as it, test, vi } from 'vitest'

import { defineLumenElements } from './index.js'

const binders = vi.hoisted(() => ({
  bindLumenDotCursor: vi.fn(),
  bindLumenDotEffect: vi.fn(),
  bindLumenDotField: vi.fn(),
  bindLumenDotShape: vi.fn(),
  bindLumenDotSurface: vi.fn(),
  bindLumenDotVeil: vi.fn(),
  bindLumenSecretValueDots: vi.fn(),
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
  it('updates the existing text node without treating the new title as markup', async () => {
    const title = await mount('<lumen-dot-page-transition text="Home"></lumen-dot-page-transition>')
    const word = title.querySelector('[data-dot-word]')

    expect(word?.textContent).toBe('Home')
    title.setAttribute('from', 'Home')
    title.setAttribute('text', '<strong>Docs</strong>')
    expect(title.dataset.from).toBe('Home')
    expect(word?.textContent).toBe('<strong>Docs</strong>')
    expect(word?.childElementCount).toBe(0)
    expect(binders.bindLumenDotEffect).toHaveBeenCalledExactlyOnceWith(title)
  })

  it('passes drawing changes to the same effect controller and releases it on disconnect', async () => {
    const pad = await mount('<lumen-dot-drawing label="Sketch" value="11"></lumen-dot-drawing>')

    expect(pad.getAttribute('aria-label')).toBe('Sketch')
    expect(pad.tabIndex).toBe(0)
    expect(pad.dataset.value).toBe('11')
    pad.setAttribute('value', 'ff')
    expect(pad.dataset.value).toBe('ff')
    expect(binders.bindLumenDotEffect).toHaveBeenCalledExactlyOnceWith(pad)
    pad.remove()
    expect(release).toHaveBeenCalledOnce()
  })

  it('keeps the existing SVG and text nodes when a mark or its label changes', async () => {
    const region = await mount(
      '<lumen-dot-cursor><lumen-dot-morph label="Triangle" path="M0 0H8V8Z"></lumen-dot-morph><lumen-dot-text text="Hello"></lumen-dot-text></lumen-dot-cursor>'
    )
    const mark = region.querySelector('lumen-dot-morph')
    const text = region.querySelector('lumen-dot-text')
    const path = mark?.querySelector('path')

    expect(mark?.getAttribute('data-count')).toBe('640')
    expect(text?.textContent).toBe('Hello')
    mark?.setAttribute('path', 'M0 0H8V8H0Z')
    mark?.setAttribute('label', 'Square')
    text?.setAttribute('text', '<World>')
    text?.setAttribute('reveal', 'rise')
    expect(path?.getAttribute('d')).toBe('M0 0H8V8H0Z')
    expect(mark?.getAttribute('aria-label')).toBe('Square')
    expect(text?.textContent).toBe('<World>')
    expect(text?.getAttribute('data-dot-reveal')).toBe('rise')
    expect(binders.bindLumenDotCursor).toHaveBeenCalledExactlyOnceWith(region)
    expect(binders.bindLumenDotShape).toHaveBeenCalledTimes(2)
  })

  it('binds a field once, follows its attributes and releases it', async () => {
    const field = await mount('<lumen-dot-field density="high" calm="false">Trips</lumen-dot-field>')

    expect(binders.bindLumenDotField).toHaveBeenCalledExactlyOnceWith(field)
    expect(field.dataset.density).toBe('high')
    expect(field.dataset.calm).toBe('false')
    expect(field.dataset.interactive).toBe('true')
    expect(field.querySelectorAll('.ui-dot-field__dots')).toHaveLength(1)

    field.setAttribute('backdrop', '')

    field.setAttribute('speed', '1.5')
    expect(field.dataset.speed).toBe('1.5')
    field.setAttribute('pattern', 'wave')

    expect(field.dataset.pattern).toBe('wave')

    field.setAttribute('pattern', 'unknown')

    expect(field.dataset.pattern).toBe('lattice')

    field.removeAttribute('pattern')

    expect(field.dataset.pattern).toBeUndefined()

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

  it('opens and closes a veil from its button and its attribute', async () => {
    const veil = await mount(
      '<lumen-dot-veil label="the ending" tone="accent"><p>The butler did it.</p></lumen-dot-veil>'
    )
    const button = veil.querySelector('button')
    const content = veil.querySelector('.ui-dot-veil__frame > .ui-dot-veil__content')
    const changes: unknown[] = []

    veil.addEventListener('ui:dot-veil-change', event => {
      if (event instanceof CustomEvent) changes.push(event.detail)
    })

    expect(binders.bindLumenDotVeil).toHaveBeenCalledExactlyOnceWith(veil)
    expect(content?.textContent).toBe('The butler did it.')
    expect(veil.dataset.state).toBe('closed')
    expect(veil.dataset.tone).toBe('accent')
    expect(button?.textContent).toBe('Show the ending')
    expect(button?.getAttribute('aria-expanded')).toBe('false')
    expect(button?.getAttribute('aria-controls')).toBe(content?.id)

    button?.click()

    expect(veil.hasAttribute('open')).toBe(true)
    expect(veil.dataset.state).toBe('open')
    expect(button?.textContent).toBe('Hide the ending')
    expect(changes).toEqual([{ open: true }])

    // The page already knows about a change it makes itself.
    veil.removeAttribute('open')

    expect(veil.dataset.state).toBe('closed')
    expect(button?.getAttribute('aria-expanded')).toBe('false')
    expect(changes).toHaveLength(1)

    veil.setAttribute('show-label', 'Ver {label}')

    expect(button?.textContent).toBe('Ver the ending')
  })

  it('keeps one set of parts when a veil moves and takes children that arrive later', async () => {
    const veil = await mount('<lumen-dot-veil label="the answer">42</lumen-dot-veil>')

    veil.append(document.createElement('footer'))

    await Promise.resolve()

    document.body.append(document.createElement('main'))

    document.querySelector('main')?.append(veil)

    await vi.dynamicImportSettled()

    expect(veil.querySelectorAll('.ui-dot-veil__frame')).toHaveLength(1)
    expect(veil.querySelectorAll('button')).toHaveLength(1)
    expect(veil.querySelector('.ui-dot-veil__content > footer')).not.toBeNull()

    veil.querySelector('button')?.click()

    expect(veil.dataset.state).toBe('open')
  })

  it('draws a secret value mask in dots while the attribute is set', async () => {
    const secret = await mount('<lumen-secret-value label="API key" mask-length="6"></lumen-secret-value>')

    expect(binders.bindLumenSecretValueDots).not.toHaveBeenCalled()

    secret.setAttribute('dots', '')

    await vi.dynamicImportSettled()

    expect(binders.bindLumenSecretValueDots).toHaveBeenCalledExactlyOnceWith(secret)
    expect(secret.dataset.mask).toBe('dots')

    secret.setAttribute('dots', 'false')

    expect(secret.hasAttribute('data-mask')).toBe(false)
    expect(release).toHaveBeenCalledTimes(1)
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

test.each(['lumen-dot-scene', 'lumen-dot-sequence'])('reflects playback controls on %s', async tag => {
  const node = await mount(`<${tag} paused position="0"></${tag}>`)
  expect(node.dataset.paused).toBe('')
  expect(node.dataset.position).toBe('0')
  node.setAttribute('position', '0.6')
  expect(node.dataset.position).toBe('0.6')
  node.removeAttribute('position')
  node.removeAttribute('paused')
  expect(node.dataset.position).toBeUndefined()
  expect(node.dataset.paused).toBeUndefined()
})
