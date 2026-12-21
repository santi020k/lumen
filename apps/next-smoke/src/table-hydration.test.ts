// @vitest-environment jsdom

import { defineLumenElements } from '@santi020k/lumen-elements'
import { act, createElement, useEffect, useState } from 'react'
import { hydrateRoot, type Root } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, expect, test, vi } from 'vitest'

const Invoices = ({ invoice, showCue }: { invoice: string; showCue: boolean }) => {
  const [host, setHost] = useState<HTMLElement | null>(null)

  useEffect(() => {
    if (!host) return
    defineLumenElements(['Table'])
    if (showCue) host.setAttribute('scroll-cue', '')
    return () => {
      host.removeAttribute('scroll-cue')
    }
  }, [host, showCue])

  return createElement(
    'lumen-table',
    {
      'aria-label': 'Invoices',
      class: 'ui-table-wrap',
      'data-slot': 'table',
      ref: setHost
    },
    createElement('div', { 'data-scroll-cue-message': '', hidden: true }),
    createElement(
      'div',
      { 'data-scroll-cue-viewport': '' },
      createElement(
        'table',
        null,
        createElement('tbody', null, createElement('tr', { key: invoice }, createElement('td', null, invoice)))
      )
    )
  )
}

const roots: Root[] = []

afterEach(() => {
  for (const root of roots.splice(0)) {
    act(() => {
      root.unmount()
    })
  }
  document.body.replaceChildren()
  vi.unstubAllGlobals()
})

test('hydrating a table retains the named viewport and its rows across registration and cue changes', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  // The first island registers the element after hydration. The second upgrades
  // immediately, as it would on a page where another island registered Table.
  for (const invoice of ['17', '18']) {
    const container = document.createElement('div')
    const initial = createElement(Invoices, { invoice, showCue: true })
    container.innerHTML = renderToString(initial)
    document.body.append(container)
    const table = container.querySelector('table')
    const viewport = container.querySelector('[data-scroll-cue-viewport]')
    const recover = vi.fn()
    await act(async () => {
      roots.push(hydrateRoot(container, initial, { onRecoverableError: recover }))
    })
    expect(recover).not.toHaveBeenCalled()
    expect(viewport?.getAttribute('role')).toBe('region')
    expect(viewport?.getAttribute('aria-label')).toBe('Invoices')
    expect(viewport?.getAttribute('tabindex')).toBe('0')

    const root = roots.at(-1)
    if (!root) throw new Error('Missing hydrated root')
    for (const showCue of [false, true]) {
      const next = showCue ? '20' : '19'
      await act(async () => {
        root.render(createElement(Invoices, { invoice: next, showCue }))
      })
      expect(container.querySelector('table')).toBe(table)
      expect(table?.parentElement).toBe(viewport)
      expect(table?.textContent).toBe(next)
      expect(viewport?.getAttribute('role')).toBe(showCue ? 'region' : null)
      expect(container.querySelector('[aria-label="Invoices"]')?.tagName).toBe(showCue ? 'DIV' : 'LUMEN-TABLE')
    }
  }
})
