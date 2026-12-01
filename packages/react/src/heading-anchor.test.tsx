// @vitest-environment jsdom
import { act, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'

import { afterEach, describe, expect, test as it, vi } from 'vitest'

import { HeadingAnchor } from './heading-anchor.js'

const parse = (markup: string): HTMLElement => {
  const host = document.createElement('div')

  host.innerHTML = markup

  const root = host.firstElementChild

  if (!(root instanceof HTMLElement)) throw new Error('Expected a rendered heading anchor')

  return root
}

const required = <T extends Element>(element: T | null): T => {
  if (!element) throw new Error('Expected a rendered element')

  return element
}

let mounted: Root | undefined

const mount = (node: ReactNode): HTMLElement => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)

  const container = document.createElement('div')

  document.body.append(container)

  const root = createRoot(container)

  mounted = root

  act(() => {
    root.render(node)
  })

  return container
}

afterEach(() => {
  act(() => {
    mounted?.unmount()
  })

  mounted = undefined

  document.body.replaceChildren()

  window.history.replaceState(null, '', '/')

  vi.unstubAllGlobals()
})

describe('HeadingAnchor', () => {
  it('server markup is a heading with a plain fragment link and a hidden copy button', () => {
    const root = parse(
      renderToStaticMarkup(
        <HeadingAnchor id="get started" level={3}>
          {'Get '}
          <code>started</code>
        </HeadingAnchor>
      )
    )
    const heading = required(root.querySelector('h3.ui-heading-anchor__heading'))
    const link = required(root.querySelector('a.ui-heading-anchor__link'))
    const copy = required(root.querySelector<HTMLButtonElement>('button.ui-heading-anchor__copy'))

    expect(root.className).toBe('ui-heading-anchor')
    expect(root.dataset.level).toBe('3')
    expect(heading.id).toBe('get started')
    expect(heading.textContent).toBe('Get started')
    expect(link.getAttribute('href')).toBe('#get%20started')
    expect(link.getAttribute('aria-label')).toBe('Link to section: Get started')
    expect(link.querySelector('[aria-hidden="true"]')?.textContent).toBe('#')
    expect(copy.hidden).toBe(true)
    expect(copy.getAttribute('aria-label')).toBe('Copy link to section: Get started')
  })

  it('localizes labels, honors an explicit section name, and can omit copy', () => {
    const root = parse(
      renderToStaticMarkup(
        <HeadingAnchor copy={false} id="api" label="API" linkLabel="Enlace a {heading}">
          <span>Reference</span>
        </HeadingAnchor>
      )
    )

    expect(root.querySelector('h2')).not.toBeNull()
    expect(root.querySelector('a')?.getAttribute('aria-label')).toBe('Enlace a API')
    expect(root.querySelector('.ui-heading-anchor__copy')).toBeNull()
  })

  it('renders no permalink for an empty id', () => {
    const root = parse(renderToStaticMarkup(<HeadingAnchor id="  ">Untitled</HeadingAnchor>))

    expect(root.querySelector('[data-slot="heading-anchor-actions"]')).toBeNull()
    expect(root.querySelector('h2')?.hasAttribute('id')).toBe(false)
  })

  it('after hydration the CopyButton copies the absolute section URL and shows feedback', async () => {
    const writeText = vi.fn(() => Promise.resolve())

    window.history.replaceState(null, '', '/docs/intro?lang=en#top')

    const container = mount(<HeadingAnchor id="install">Install</HeadingAnchor>)

    vi.stubGlobal('navigator', { clipboard: { writeText } })

    const copy = required(container.querySelector<HTMLButtonElement>('button.ui-heading-anchor__copy'))

    expect(copy.hidden).toBe(false)

    await act(async () => {
      copy.click()

      await Promise.resolve()
    })

    expect(writeText).toHaveBeenCalledExactlyOnceWith(`${window.location.origin}/docs/intro?lang=en#install`)
    expect(copy.dataset.state).toBe('copied')
    expect(copy.getAttribute('aria-label')).toBe('Link copied')
  })

  it('reads the location again on focus so a moved page copies the new URL', async () => {
    const writeText = vi.fn(() => Promise.resolve())
    const container = mount(<HeadingAnchor id="install">Install</HeadingAnchor>)

    vi.stubGlobal('navigator', { clipboard: { writeText } })

    window.history.replaceState(null, '', '/moved/')

    const copy = required(container.querySelector<HTMLButtonElement>('button.ui-heading-anchor__copy'))

    act(() => {
      copy.focus()
    })

    await act(async () => {
      copy.click()

      await Promise.resolve()
    })

    expect(writeText).toHaveBeenCalledExactlyOnceWith(`${window.location.origin}/moved/#install`)
  })
})
