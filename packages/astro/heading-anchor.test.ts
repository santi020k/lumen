// @vitest-environment jsdom
import { readFile } from 'node:fs/promises'

import { resolveLumenHeadingAnchorHref } from '@santi020k/lumen-core'
import { afterEach, describe, expect, test, vi } from 'vitest'

import { runtimeFeatures } from './runtime/features.js'
import { initCopyButtons } from './runtime/features/code.js'
import { cleanupHeadingAnchors, initHeadingAnchors } from './runtime/features/heading-anchor.js'

const read = (path: string): Promise<string> => readFile(new URL(path, import.meta.url), 'utf8')

// Mirrors the HeadingAnchor.astro output (CopyButton included) so the runtime meets the real contract.
const renderedAnchor = (id = 'install', attributes = ''): string => `
<div class="ui-heading-anchor" data-level="2" data-slot="heading-anchor" data-ui-heading-anchor ${attributes}>
  <h2 class="ui-heading-anchor__heading" id="${id}">Install <code>lumen</code></h2>
  <span class="ui-heading-anchor__actions" data-slot="heading-anchor-actions">
    <a aria-label="Link to section: Install lumen" class="ui-heading-anchor__link" data-slot="heading-anchor-link" href="#${encodeURIComponent(id)}"><span aria-hidden="true">#</span></a>
    <button aria-label="Copy link to section: Install lumen" class="ui-button ui-button--ghost ui-button--icon ui-copy-button ui-heading-anchor__copy"
      data-copy-copied-label="Link copied" data-copy-error-label="Could not copy the link" data-copy-label="Copy link to section: Install lumen"
      data-copy-reset-after="2000" data-copy-value="#${encodeURIComponent(id)}" data-slot="copy-button" data-state="idle" data-ui-copy-button hidden type="button">
      <span data-slot="copy-idle">copy</span>
      <span aria-hidden="true" data-slot="copy-copied" hidden>copied</span>
      <span aria-hidden="true" data-slot="copy-error" hidden>error</span>
    </button>
  </span>
</div>`

const queryRequired = <T extends Element>(selector: string, type: abstract new () => T): T => {
  const element = document.querySelector(selector)

  if (!(element instanceof type)) throw new Error(`Expected ${selector}`)

  return element
}

afterEach(() => {
  cleanupHeadingAnchors()

  document.body.replaceChildren()

  window.history.replaceState(null, '', '/')

  vi.unstubAllGlobals()
})

describe('HeadingAnchor source contract', () => {
  test('renders a plain fragment link with a section accessible name and a hidden CopyButton', async () => {
    const source = await read('./components/HeadingAnchor.astro')

    expect(source).toContain('data-ui-heading-anchor')
    expect(source).toContain('href={href}')
    expect(source).toContain('aria-label={resolvedLinkLabel}')
    expect(source).toContain('import CopyButton from \'./CopyButton.astro\'')
    expect(source).toMatch(/<CopyButton[\s\S]*?\bhidden\b[\s\S]*?label=\{resolvedCopyLabel\}/)
    expect(source).toContain('lumenHeadingAnchorTextFromHtml(content)')
    expect(source).not.toContain('navigator.clipboard')
  })

  test('treats the id as untrusted: a missing or blank id drops the permalink instead of throwing', async () => {
    const source = await read('./components/HeadingAnchor.astro')

    expect(source).toContain('const headingId = resolveLumenOptionalText(id) ?? \'\'')
    expect(source).not.toContain('id.trim()')
    expect(source).toContain('id={headingId || undefined}')
    expect(source).toContain('{href !== undefined && (')
    expect(resolveLumenHeadingAnchorHref('')).toBeUndefined()
  })

  test('is exported, styled by its own stylesheet, and registered as a runtime feature', async () => {
    const [index, source] = await Promise.all([read('./index.ts'), read('./components/HeadingAnchor.astro')])

    expect(index).toContain('export { default as HeadingAnchor } from \'./components/HeadingAnchor.astro\'')
    expect(source).toContain('import \'../styles/components/heading-anchor.css\'')
    expect(runtimeFeatures.find(feature => feature.name === 'heading-anchor')?.selector).toBe('[data-ui-heading-anchor]')
  })

  test('keeps the controls reachable: hover reveal never removes them from layout or focus order', async () => {
    const css = await read('../core/styles/parts/heading-anchor.css')

    expect(css).toContain('.ui-heading-anchor:focus-within')
    expect(css).toContain('@media (hover: none)')
    expect(css).not.toMatch(/\.ui-heading-anchor__actions\s*{[^}]*(display:\s*none|visibility:\s*hidden)/)
  })
})

describe('HeadingAnchor runtime', () => {
  test('leaves the no-JS fragment link intact and reveals the copy button', () => {
    document.body.innerHTML = renderedAnchor()

    initHeadingAnchors(document)

    const link = queryRequired('[data-slot="heading-anchor-link"]', HTMLAnchorElement)
    const copy = queryRequired('.ui-heading-anchor__copy', HTMLButtonElement)

    expect(link.getAttribute('href')).toBe('#install')
    expect(link.getAttribute('aria-label')).toBe('Link to section: Install lumen')
    expect(copy.hidden).toBe(false)
    expect(copy.dataset.copyValue).toBe(`${window.location.origin}/#install`)
  })

  test('copies the absolute URL through CopyButton feedback', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)

    vi.stubGlobal('navigator', { clipboard: { writeText } })

    window.history.replaceState(null, '', '/docs/start?v=2#intro')

    document.body.innerHTML = renderedAnchor('set up')

    initHeadingAnchors(document)

    initCopyButtons(document)

    const copy = queryRequired('.ui-heading-anchor__copy', HTMLButtonElement)

    copy.click()

    await Promise.resolve()

    await Promise.resolve()

    expect(writeText).toHaveBeenCalledExactlyOnceWith(`${window.location.origin}/docs/start?v=2#set%20up`)
    expect(copy.dataset.state).toBe('copied')
    expect(copy.getAttribute('aria-label')).toBe('Link copied')
  })

  test('skips framework-owned markup and cleans up disconnected roots', () => {
    document.body.innerHTML = `<div data-ui-owner="react">${renderedAnchor('owned')}</div>${renderedAnchor()}`

    initHeadingAnchors(document)

    const [owned, astro] = Array.from(document.querySelectorAll<HTMLButtonElement>('.ui-heading-anchor__copy'))

    expect(owned?.hidden).toBe(true)
    expect(astro?.hidden).toBe(false)

    cleanupHeadingAnchors()

    expect(astro?.hidden).toBe(true)
  })
})
