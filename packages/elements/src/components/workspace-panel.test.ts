// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, test as it } from 'vitest'

import { defineLumenWorkspacePanel } from './workspace-panel.js'

const mount = (html: string): HTMLElement => {
  const template = document.createElement('template')

  template.innerHTML = html.trim()

  const element = template.content.firstElementChild

  if (!(element instanceof HTMLElement)) throw new Error('Expected an element')

  document.body.append(element)

  return element
}

const part = (panel: HTMLElement, slot: string): HTMLElement | null =>
  panel.querySelector<HTMLElement>(`[data-slot="workspace-panel-${slot}"]`)

beforeAll(() => {
  defineLumenWorkspacePanel()
})

afterEach(() => {
  document.body.replaceChildren()
})

describe('lumen-workspace-panel', () => {
  it('applies the root class, a stacked layout and a region named by the authored title', () => {
    const panel = mount(`
      <lumen-workspace-panel id="usage">
        <div data-slot="workspace-panel-header">
          <div data-slot="workspace-panel-heading"><h2 data-slot="workspace-panel-title">Usage</h2></div>
        </div>
        <div data-slot="workspace-panel-body">Chart</div>
      </lumen-workspace-panel>
    `)

    expect(panel.className).toBe('ui-workspace-panel')
    expect(panel.dataset.slot).toBe('workspace-panel')
    expect(panel.dataset.layout).toBe('stack')
    expect(panel.getAttribute('role')).toBe('region')
    expect(panel.getAttribute('aria-labelledby')).toBe('usage-title')
    expect(part(panel, 'title')?.id).toBe('usage-title')
  })

  it('generates the header text from attributes in front of the authored body', () => {
    const panel = mount(`
      <lumen-workspace-panel heading="Usage" description="Requests in the last 30 days." heading-level="3">
        <div data-slot="workspace-panel-body">Chart</div>
      </lumen-workspace-panel>
    `)
    const header = part(panel, 'header')
    const title = part(panel, 'title')

    expect(panel.firstElementChild).toBe(header)
    expect(header?.className).toBe('ui-workspace-panel__header')
    expect(part(panel, 'heading')?.parentElement).toBe(header)
    expect(title?.tagName).toBe('H3')
    expect(title?.textContent).toBe('Usage')
    expect(title?.nextElementSibling).toBe(part(panel, 'description'))
    expect(part(panel, 'description')?.textContent).toBe('Requests in the last 30 days.')
    expect(panel.getAttribute('aria-labelledby')).toBe(title?.id)
  })

  it('keeps generated text as text, never markup', () => {
    const panel = mount('<lumen-workspace-panel heading="<img src=x onerror=alert(1)>"></lumen-workspace-panel>')

    expect(part(panel, 'title')?.textContent).toBe('<img src=x onerror=alert(1)>')
    expect(panel.querySelector('img')).toBeNull()
  })

  it('adds the description inside an authored heading after the authored title', () => {
    const panel = mount(`
      <lumen-workspace-panel description="Every invoice.">
        <div data-slot="workspace-panel-header">
          <div data-slot="workspace-panel-heading"><h2 data-slot="workspace-panel-title">Billing</h2></div>
          <div data-slot="workspace-panel-actions"><button type="button">Export</button></div>
        </div>
      </lumen-workspace-panel>
    `)

    expect(part(panel, 'title')?.nextElementSibling).toBe(part(panel, 'description'))
    expect(panel.querySelectorAll('[data-slot="workspace-panel-header"]')).toHaveLength(1)
  })

  it('never replaces an authored title', () => {
    const panel = mount(`
      <lumen-workspace-panel heading="Generated">
        <div data-slot="workspace-panel-header">
          <div data-slot="workspace-panel-heading"><h2 data-slot="workspace-panel-title">Authored</h2></div>
        </div>
      </lumen-workspace-panel>
    `)

    expect(panel.querySelectorAll('[data-slot="workspace-panel-title"]')).toHaveLength(1)
    expect(part(panel, 'title')?.textContent).toBe('Authored')
  })

  it('follows attribute changes and removes generated parts with their attributes', () => {
    const panel = mount('<lumen-workspace-panel heading="Usage" description="Last 30 days."></lumen-workspace-panel>')
    const firstId = part(panel, 'title')?.id

    panel.setAttribute('heading-level', '4')

    expect(part(panel, 'title')?.tagName).toBe('H4')
    expect(part(panel, 'title')?.id).toBe(firstId)

    panel.removeAttribute('description')

    expect(part(panel, 'description')).toBeNull()

    panel.removeAttribute('heading')

    expect(part(panel, 'title')).toBeNull()
    expect(part(panel, 'header')).toBeNull()
    expect(panel.hasAttribute('aria-labelledby')).toBe(false)
    expect(panel.hasAttribute('role')).toBe(false)
  })

  it('resolves the layout and mirrors padded for the stylesheet', () => {
    const panel = mount('<lumen-workspace-panel heading="Usage" layout="rail" padded></lumen-workspace-panel>')

    expect(panel.dataset.layout).toBe('rail')
    expect(panel.hasAttribute('data-padded')).toBe(true)

    panel.setAttribute('layout', 'grid')

    panel.removeAttribute('padded')

    expect(panel.dataset.layout).toBe('stack')
    expect(panel.hasAttribute('data-padded')).toBe(false)
  })

  it('keeps an author-supplied label', () => {
    const panel = mount(`
      <lumen-workspace-panel aria-labelledby="outside" heading="Usage"></lumen-workspace-panel>
    `)

    expect(panel.getAttribute('aria-labelledby')).toBe('outside')
    expect(panel.hasAttribute('role')).toBe(false)
  })
})
