// @vitest-environment jsdom
import { act, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, test as it, test, vi } from 'vitest'

import { DotCursor, DotMorph, DotText } from './dot-art.js'
import {
  DotBurst,
  DotCounter,
  DotDrawing,
  DotPageTransition,
  DotReveal,
  DotScene,
  DotScroll,
  DotSequence,
  DotTrail
} from './dot-effects.js'
import { DotField, DotShape, DotStatus, DotSurface, DotVeil } from './dots.js'
import { MotionToggle } from './motion-toggle.js'
import { SecretValue } from './secret-value.js'
import { useMotionToggle } from './use-motion-toggle.js'
import { WorldMap } from './world-map.js'

const binders = vi.hoisted(() => ({
  bindLumenDotCursor: vi.fn(),
  bindLumenDotField: vi.fn(),
  bindLumenDotShape: vi.fn(),
  bindLumenDotSurface: vi.fn(),
  bindLumenDotVeil: vi.fn(),
  bindLumenSecretValueDots: vi.fn(),
  bindLumenWorldMapDots: vi.fn()
}))

const effects = vi.hoisted(() => ({
  bindLumenDotEffect: vi.fn()
}))

vi.mock('@santi020k/lumen-core/dots', () => binders)

vi.mock('@santi020k/lumen-core/dot-effects', () => effects)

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
  for (const binder of [...Object.values(binders), ...Object.values(effects)]) {
    binder.mockReset().mockReturnValue(release)
  }

  release.mockReset()

  localStorage.clear()

  document.documentElement.removeAttribute('data-ui-motion')

  document.documentElement.removeAttribute('data-ui-motion-previous')

  host = document.body.appendChild(document.createElement('div'))

  root = createRoot(host)
})

afterEach(() => {
  act(() => {
    root.unmount()
  })

  document.body.replaceChildren()
})

const Status = () => <output>{String(useMotionToggle({ storageKey: 'site-motion' }).paused)}</output>

test('renders dot effect content before hydration and preserves the drawing root on updates', async () => {
  const html = renderToStaticMarkup(
    <DotBurst>
      <button type="button">Submit</button>
      <DotScroll paths="M0 0H100|M0 0V100" progress={0.25} />
      <DotTrail path="M0 0H100" />
    </DotBurst>
  )

  expect(html).toContain('>Submit</button>')
  expect(html).toContain('data-progress="0.25"')
  expect(html).toContain('data-path="M0 0H100"')
  expect(effects.bindLumenDotEffect).not.toHaveBeenCalled()

  await render(<DotDrawing label="Sketch" value="11" />)
  const pad = element('[data-slot="dot-drawing"]')

  const changed = vi.fn()
  const detail = { value: 'zz', path: 'M35 35h1v1h-1Z' }

  await render(<DotDrawing label="Sketch" value="22" onDrawingChange={changed} />)
  pad.dispatchEvent(new CustomEvent('ui:dot-drawing-change', { detail }))
  expect(changed).toHaveBeenCalledExactlyOnceWith(detail)
  expect(pad.dataset.value).toBe('22')
  expect(pad.tabIndex).toBe(0)
  expect(effects.bindLumenDotEffect).toHaveBeenCalledExactlyOnceWith(pad)
  // Effects load their own module and never touch the `/dots` entry.
  for (const binder of Object.values(binders)) expect(binder).not.toHaveBeenCalled()
  await render(null)
  expect(release).toHaveBeenCalledOnce()
})

test('drops the effect module for other dot components and binds nothing when the effect module fails', async () => {
  await render(<DotField>Trips</DotField>)

  expect(binders.bindLumenDotField).toHaveBeenCalledExactlyOnceWith(element('.ui-dot-field'))
  expect(effects.bindLumenDotEffect).not.toHaveBeenCalled()

  await render(null)

  effects.bindLumenDotEffect.mockImplementation(() => {
    throw new Error('Canvas unavailable')
  })

  await render(<DotReveal phase="ready">Content</DotReveal>)

  expect(element('[data-slot="dot-reveal"]').textContent).toBe('Content')
  expect(effects.bindLumenDotEffect).toHaveBeenCalledOnce()

  await render(null)

  // Only the field released; the failed effect left nothing to clean up.
  expect(release).toHaveBeenCalledOnce()
})

describe('dot components', () => {
  it('keeps titles, counts and controls readable before the canvas loads', () => {
    const markup = renderToStaticMarkup(
      <>
        <DotPageTransition from="Docs" text="Buttons" />
        <DotCounter value={84} />
        <DotReveal phase="ready">
          <button type="button">Keep going</button>
        </DotReveal>
      </>
    )

    expect(markup).toContain('data-from="Docs"')
    expect(markup).toContain('data-dot-word="">Buttons</span>')
    expect(markup).toContain('data-dot-word="">84</span>')
    expect(markup).toContain('data-phase="ready"')
    expect(markup).toContain('>Keep going</button>')
  })

  it('binds each canvas to its own root once and releases it on unmount', async () => {
    const content = (density: 'high' | 'low'): ReactNode => (
      <>
        <DotField density={density}>Trips</DotField>
        <DotSurface label="Adding your card">Card</DotSurface>
        <DotShape text="100" />
      </>
    )

    await render(content('low'))

    await render(content('high'))

    expect(binders.bindLumenDotField).toHaveBeenCalledExactlyOnceWith(element('.ui-dot-field'))
    expect(binders.bindLumenDotSurface).toHaveBeenCalledExactlyOnceWith(element('.ui-dot-surface'))
    expect(binders.bindLumenDotShape).toHaveBeenCalledExactlyOnceWith(element('.ui-dot-shape'))
    expect(element('.ui-dot-field').dataset.density).toBe('high')

    await render(null)

    expect(release).toHaveBeenCalledTimes(3)
  })

  it('does not mark roots for the Astro runtime, which would bind them twice', () => {
    const markup = renderToStaticMarkup(
      <>
        <DotField />
        <DotSurface />
        <DotShape text="100" />
        <DotVeil label="the ending">The butler did it.</DotVeil>
        <SecretValue dots label="API key" value="sample" />
        <WorldMap animated="assemble" countries={[]} label="Trips" />
      </>
    )

    expect(markup).not.toContain('data-ui-dots')
  })

  it('keeps labels, marks and text available before enhancement and updates them in place', async () => {
    const renderMark = (path: string, label: string) => (
      <DotCursor>
        <DotText text="Hello" reveal="rise" />
        <DotMorph label={label} path={path} />
      </DotCursor>
    )
    const first = renderMark('M0 0H8V8Z', 'Triangle')
    const html = renderToStaticMarkup(first)

    expect(html).toContain('data-dot-reveal="rise"')
    expect(html).toContain('>Hello</span>')
    expect(html).toContain('aria-label="Triangle"')
    expect(html).toContain('data-count="640"')

    await render(first)
    await render(renderMark('M0 0H8V8H0Z', 'Square'))

    expect(element('.ui-dot-morph').getAttribute('aria-label')).toBe('Square')
    expect(element('.ui-dot-morph').querySelector('path')?.getAttribute('d')).toBe('M0 0H8V8H0Z')
    expect(binders.bindLumenDotCursor).toHaveBeenCalledExactlyOnceWith(element('.ui-dot-cursor'))
    expect(binders.bindLumenDotShape).toHaveBeenCalledTimes(2)
  })

  it('renders the field defaults and its options', () => {
    const plain = renderToStaticMarkup(<DotField>Trips</DotField>)

    expect(plain).toContain('data-calm="true"')
    expect(plain).toContain('data-interactive="true"')
    expect(plain).toContain('data-density="medium"')
    expect(plain).not.toContain('data-backdrop')
    expect(plain).not.toContain('data-pattern')
    expect(renderToStaticMarkup(<DotField pattern="orbit" />)).toContain('data-pattern="orbit"')
    expect(renderToStaticMarkup(<DotField speed={1.5} />)).toContain('data-speed="1.5"')
    expect(plain).toContain('<span aria-hidden="true" class="ui-dot-field__dots"')

    const backdrop = renderToStaticMarkup(<DotField backdrop calm={false} interactive={false} tone="neutral" />)

    expect(backdrop).toContain('data-backdrop=""')
    expect(backdrop).toContain('data-calm="false"')
    expect(backdrop).toContain('data-interactive="false"')
    expect(backdrop).toContain('data-tone="neutral"')
  })

  it('announces each surface status from a live region that is there from the start', async () => {
    await render(<DotSurface>Card</DotSurface>)

    const region = element('.ui-dot-surface > [role="status"]')

    expect(region.textContent).toBe('')
    expect(element('.ui-dot-surface').dataset.status).toBe('pending')

    await render(
      <DotSurface label="Card added" status="ready">
        Card
      </DotSurface>
    )

    expect(element('.ui-dot-surface > [role="status"]')).toBe(region)
    expect(region.textContent).toBe('Card added')
    expect(element('.ui-dot-surface').dataset.status).toBe('ready')
    expect(element('.ui-dot-surface').hasAttribute('aria-busy')).toBe(false)
  })

  it('keeps DotStatus decorative without a label and never loads the canvas code for it', async () => {
    await render(<DotStatus size="sm" />)

    expect(host.querySelector('[role="status"]')).toBeNull()
    expect(element('.ui-dot-status svg').getAttribute('aria-hidden')).toBe('true')
    expect(element('.ui-dot-status svg').getAttribute('viewBox')).toBe('0 0 5 5')

    await render(<DotStatus label="Saved" size="sm" status="success" />)

    expect(element('.ui-dot-status [role="status"]').textContent).toBe('Saved')
    expect(host.querySelectorAll('path[data-success]').length).toBeGreaterThan(0)

    for (const binder of [...Object.values(binders), ...Object.values(effects)]) expect(binder).not.toHaveBeenCalled()
  })

  it('names a shape as an image only when it has a label', () => {
    const text = renderToStaticMarkup(<DotShape count={320} text="320" />)

    expect(text).not.toContain('role="img"')
    expect(text).toContain('data-count="320"')
    expect(text).toContain('>320</span>')

    const mark = renderToStaticMarkup(
      <DotShape interactive={false} label="Star">
        <svg viewBox="0 0 1 1" />
      </DotShape>
    )

    expect(mark).toContain('aria-label="Star"')
    expect(mark).toContain('role="img"')
    expect(mark).not.toContain('data-interactive')
  })

  it('opens and closes a veil from its button', async () => {
    const onOpenChange = vi.fn()

    await render(
      <DotVeil label="the ending" onOpenChange={onOpenChange}>
        <a href="/ending">The butler did it.</a>
      </DotVeil>
    )

    const veil = element('.ui-dot-veil')
    const button = element('.ui-dot-veil button')

    expect(binders.bindLumenDotVeil).toHaveBeenCalledExactlyOnceWith(veil)
    expect(veil.dataset.state).toBe('closed')
    expect(veil.dataset.tone).toBe('neutral')
    expect(button.textContent).toBe('Show the ending')
    expect(button.getAttribute('aria-expanded')).toBe('false')
    expect(button.getAttribute('aria-controls')).toBe(element('.ui-dot-veil__content').id)

    act(() => {
      button.click()
    })

    expect(veil.dataset.state).toBe('open')
    expect(button.textContent).toBe('Hide the ending')
    expect(button.getAttribute('aria-expanded')).toBe('true')
    expect(onOpenChange).toHaveBeenLastCalledWith(true)

    act(() => {
      button.click()
    })

    expect(veil.dataset.state).toBe('closed')
    expect(onOpenChange).toHaveBeenLastCalledWith(false)
    // The canvas follows data-state, so it isn't bound again.
    expect(binders.bindLumenDotVeil).toHaveBeenCalledTimes(1)
  })

  it('leaves a controlled veil to its owner', async () => {
    const onOpenChange = vi.fn()
    const veil = (open: boolean): ReactNode => (
      <DotVeil label="el final" labels={{ hide: 'Ocultar {label}' }} onOpenChange={onOpenChange} open={open}>
        Text
      </DotVeil>
    )

    await render(veil(false))

    act(() => {
      element('button').click()
    })

    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(true)
    expect(element('.ui-dot-veil').dataset.state).toBe('closed')

    await render(veil(true))

    expect(element('.ui-dot-veil').dataset.state).toBe('open')
    expect(element('button').textContent).toBe('Ocultar el final')
  })

  it('draws a secret value mask in dots only on request', async () => {
    await render(<SecretValue label="API key" value="sample" />)

    expect(binders.bindLumenSecretValueDots).not.toHaveBeenCalled()
    expect(element('.ui-secret-value').hasAttribute('data-mask')).toBe(false)

    await render(<SecretValue dots label="API key" value="sample" />)

    expect(binders.bindLumenSecretValueDots).toHaveBeenCalledExactlyOnceWith(element('.ui-secret-value'))
    expect(element('.ui-secret-value').dataset.mask).toBe('dots')
    expect(host.innerHTML).not.toContain('sample')

    await render(<SecretValue label="API key" value="sample" />)

    expect(release).toHaveBeenCalledTimes(1)
  })

  it('draws dots on a map only when it assembles', async () => {
    await render(<WorldMap countries={[]} label="Trips" />)

    expect(binders.bindLumenWorldMapDots).not.toHaveBeenCalled()

    await render(<WorldMap animated="assemble" countries={[]} label="Trips" />)

    expect(binders.bindLumenWorldMapDots).toHaveBeenCalledTimes(1)
    expect(element('.ui-world-map').dataset.animated).toBe('assemble')
  })
})

describe('MotionToggle', () => {
  it('pauses the page, saves the choice and keeps its name', async () => {
    const onChange = vi.fn()

    window.addEventListener('ui:motion-change', onChange, { once: true })

    await render(<MotionToggle />)

    const button = element('button')

    expect(button.textContent).toBe('Pause motion')
    expect(button.getAttribute('aria-pressed')).toBe('false')

    await act(async () => {
      button.click()

      await Promise.resolve()
    })

    expect(document.documentElement.dataset.uiMotion).toBe('reduce')
    expect(localStorage.getItem('lumen-motion')).toBe('paused')
    expect(button.getAttribute('aria-pressed')).toBe('true')
    expect(button.textContent).toBe('Pause motion')
    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it('leaves the page alone when the click was handled', async () => {
    await render(
      <MotionToggle
        onClick={event => {
          event.preventDefault()
        }}
      />
    )

    act(() => {
      element('button').click()
    })

    expect(document.documentElement.hasAttribute('data-ui-motion')).toBe(false)
  })

  it('restores a saved pause and keeps every toggle in step', async () => {
    localStorage.setItem('site-motion', 'paused')

    await render(
      <>
        <MotionToggle storageKey="site-motion" />
        <Status />
      </>
    )

    expect(element('button').getAttribute('aria-pressed')).toBe('true')
    expect(element('output').textContent).toBe('true')
  })
})

test.each([DotScene, DotSequence])('updates project controls without remounting the renderer', async Component => {
  await render(<Component config={{ scenes: [{ pattern: 'wave' }] }} paused position={0} />)
  const node = element('[data-config]')
  expect(node.dataset.config).toBe('{"scenes":[{"pattern":"wave"}]}')
  expect(node.dataset.position).toBe('0')
  expect(node.hasAttribute('data-paused')).toBe(true)
  await render(<Component config='{"pattern":"sphere"}' />)
  expect(node.dataset.config).toBe('{"pattern":"sphere"}')
  expect(node.hasAttribute('data-paused')).toBe(false)
  expect(node.hasAttribute('data-position')).toBe(false)
  expect(effects.bindLumenDotEffect).toHaveBeenCalledTimes(1)
})
