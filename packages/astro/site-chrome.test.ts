// @vitest-environment jsdom
import { readFile } from 'node:fs/promises'

import { afterEach, describe, expect, test as it } from 'vitest'
import { cleanupSiteHeaders, initSiteHeaders } from './runtime/features/site-header.js'
import { runtimeFeatures } from './runtime/features.js'

const read = (path: string): Promise<string> => readFile(new URL(path, import.meta.url), 'utf8')

// Mirrors the SiteHeader.astro output so the runtime is exercised against the real contract.
const renderedHeader = (attributes = ''): string => `
<header class="ui-site-header ui-site-header--sticky" data-slot="site-header" data-sticky="true" data-ui-site-header ${attributes}>
  <div class="ui-site-header__inner" data-slot="site-header-inner">
    <div class="ui-site-header__brand" data-slot="site-header-brand"><a href="/">Acme</a></div>
    <button type="button" class="ui-site-header__toggle" data-slot="site-header-toggle" data-ui-site-header-toggle aria-controls="h-panel" aria-expanded="false" hidden>
      <span class="ui-site-header__toggle-icon" aria-hidden="true"></span>
      <span class="ui-site-header__toggle-label">Menu</span>
    </button>
    <div class="ui-site-header__panel" id="h-panel" data-slot="site-header-panel">
      <nav class="ui-site-header__nav" aria-label="Main" data-slot="site-header-nav"><a href="#docs">Docs</a></nav>
    </div>
  </div>
</header>`

const queryRequired = (selector: string): HTMLElement => {
  const element = document.querySelector(selector)

  if (!(element instanceof HTMLElement)) throw new Error(`Expected ${selector}`)

  return element
}

afterEach(() => {
  cleanupSiteHeaders()

  document.body.replaceChildren()
})

describe('SiteHeader', () => {
  it('renders a usable no-script header: hidden toggle wired to the visible panel', async () => {
    const source = await read('./components/SiteHeader.astro')

    expect(source).toContain('data-ui-site-header\n')
    expect(source).toContain('aria-controls={panelId}')
    // The default panel toggle stays hidden and collapsed until the runtime enhances it.
    expect(source).toContain("aria-expanded={sheet ? undefined : 'false'}")
    expect(source).toContain('hidden={!sheet}')
    const navigation = /<nav\s[^>]*>/u.exec(source)?.[0]
    expect(navigation).toContain('class="ui-site-header__nav"')
    expect(navigation).toContain("aria-label={resolveLumenOptionalText(navLabel) ?? 'Main'}")
    expect(navigation).toContain('data-slot="site-header-nav"')
    expect(navigation).toContain("data-has-collapsed={hasCollapsed ? '' : undefined}")
    expect(source).toContain("navLabel = 'Main'")
    expect(source).toContain("menuLabel = 'Menu'")
    expect(source).toContain('sticky = true')
    expect(source).not.toMatch(/__panel[^>]*hidden/u)
  })

  it('registers a lazily loaded runtime feature for the behavior hook', () => {
    const feature = runtimeFeatures.find(candidate => candidate.name === 'site-header')

    expect(feature?.selector).toBe('[data-ui-site-header]')
  })

  it('enhances rendered markup into a working disclosure', () => {
    document.body.innerHTML = renderedHeader()

    initSiteHeaders(document)

    const root = queryRequired('[data-ui-site-header]')
    const toggle = queryRequired('[data-ui-site-header-toggle]')
    const link = queryRequired('nav a')

    expect(toggle.hidden).toBe(false)
    expect(root.dataset.collapsible).toBe('true')
    expect(toggle.getAttribute('aria-controls')).toBe('h-panel')

    toggle.click()

    expect(toggle.getAttribute('aria-expanded')).toBe('true')

    link.click()

    expect(toggle.getAttribute('aria-expanded')).toBe('false')

    toggle.click()
    link.focus()
    link.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Escape' }))

    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(toggle)
  })

  it('binds each header once and leaves adapter-owned markup alone', () => {
    document.body.innerHTML = `${renderedHeader()}${renderedHeader('data-ui-owner="react"')}`

    initSiteHeaders(document)
    initSiteHeaders(document)

    const [astro, react] = document.querySelectorAll<HTMLElement>('[data-ui-site-header]')
    const astroToggle = astro?.querySelector<HTMLButtonElement>('[data-ui-site-header-toggle]')

    astroToggle?.click()

    expect(astroToggle?.getAttribute('aria-expanded')).toBe('true')
    expect(react?.querySelector<HTMLButtonElement>('[data-ui-site-header-toggle]')?.hidden).toBe(true)
  })

  it('binds a sheet header to its native popover instead of the inline disclosure', () => {
    const open = new WeakSet<Element>()

    Object.defineProperty(HTMLElement.prototype, 'matches', {
      configurable: true,
      value: function matches(this: Element, selector: string): boolean {
        return selector === ':popover-open' ? open.has(this) : Element.prototype.matches.call(this, selector)
      }
    })

    Object.defineProperty(HTMLElement.prototype, 'showPopover', {
      configurable: true,
      value: function showPopover(this: HTMLElement): void {
        open.add(this)

        this.dispatchEvent(new Event('toggle'))
      }
    })

    Object.defineProperty(HTMLElement.prototype, 'hidePopover', {
      configurable: true,
      value: function hidePopover(this: HTMLElement): void {
        if (open.delete(this)) this.dispatchEvent(new Event('toggle'))
      }
    })

    try {
      document.body.innerHTML = renderedHeader('data-collapse="sheet"')
        .replace(' aria-expanded="false" hidden', ' popovertarget="h-panel"')
        .replace('data-slot="site-header-panel"', 'data-slot="site-header-panel" popover="auto"')

      initSiteHeaders(document)

      const root = queryRequired('[data-ui-site-header]')
      const toggle = queryRequired('[data-ui-site-header-toggle]')
      const panel = queryRequired('[data-slot="site-header-panel"]')

      expect(root.hasAttribute('data-collapsible')).toBe(false)
      expect(toggle.getAttribute('aria-expanded')).toBe('false')

      panel.showPopover()

      expect(root.dataset.state).toBe('open')
      expect(toggle.getAttribute('aria-expanded')).toBe('true')

      queryRequired('nav a').click()

      expect(root.dataset.state).toBe('closed')

      cleanupSiteHeaders()

      expect(toggle.hidden).toBe(false)
      expect(toggle.hasAttribute('aria-expanded')).toBe(false)
    } finally {
      Reflect.deleteProperty(HTMLElement.prototype, 'matches')

      Reflect.deleteProperty(HTMLElement.prototype, 'showPopover')

      Reflect.deleteProperty(HTMLElement.prototype, 'hidePopover')
    }
  })

  it('cleanup restores the no-script markup', () => {
    document.body.innerHTML = renderedHeader()

    initSiteHeaders(document)
    cleanupSiteHeaders()

    expect(document.querySelector<HTMLButtonElement>('[data-ui-site-header-toggle]')?.hidden).toBe(true)
    expect(document.querySelector<HTMLElement>('[data-ui-site-header]')?.hasAttribute('data-collapsible')).toBe(false)
  })

  it('keeps collapse, scroll, and motion rules in the generated part', async () => {
    const css = await read('../core/styles/parts/site-header.css')

    const collapsedPanel = new RegExp(
      [
        String.raw`@container ui-site-header \(width < 40rem\)\s*\{\s*`,
        String.raw`\.ui-site-header\[data-collapsible\]:not\(\[data-state="open"\]\) \.ui-site-header__panel`,
        String.raw`\s*\{\s*display: none;`
      ].join(''),
      'u'
    )

    expect(css).toMatch(collapsedPanel)
    expect(css).toContain('.ui-site-header[data-scrolled]')
    expect(css).toMatch(/@media \(prefers-reduced-motion: no-preference\)/u)
    expect(css).toContain('.ui-site-header__toggle[hidden]')
  })
})

describe('SiteFooter and AppHeader', () => {
  it('are exported and import only their own stylesheets', async () => {
    const [index, footer, appHeader] = await Promise.all([
      read('./index.ts'),
      read('./components/SiteFooter.astro'),
      read('./components/AppHeader.astro')
    ])

    expect(index).toContain("export { default as SiteFooter } from './components/SiteFooter.astro'")
    expect(index).toContain("export { default as SiteFooterGroup } from './components/SiteFooterGroup.astro'")
    expect(index).toContain("export { default as SiteHeader } from './components/SiteHeader.astro'")
    expect(index).toContain("export { default as AppHeader } from './components/AppHeader.astro'")
    expect(footer).toContain("import '../styles/components/site-footer.css'")
    expect(appHeader).toContain("import '../styles/components/app-header.css'")
  })

  it('render landmark elements with named parts and no runtime hook', async () => {
    const [footer, appHeader] = await Promise.all([
      read('./components/SiteFooter.astro'),
      read('./components/AppHeader.astro')
    ])

    expect(footer).toContain('<footer')
    expect(footer).toContain(
      '<nav class="ui-site-footer__nav" aria-label={resolveLumenOptionalText(navLabel) ?? \'Footer\'} data-slot="site-footer-nav">'
    )
    expect(footer).toContain("navLabel = 'Footer'")

    for (const slot of ['site-footer-brand', 'site-footer-colophon', 'site-footer-legal']) {
      expect(footer).toContain(`data-slot="${slot}"`)
    }

    expect(footer).toContain('<slot name="colophon" />')

    expect(appHeader).toContain('<header')
    expect(appHeader).toContain('sticky = false')

    for (const slot of ['app-header-leading', 'app-header-title', 'app-header-status', 'app-header-actions']) {
      expect(appHeader).toContain(`data-slot="${slot}"`)
    }

    expect(`${footer}${appHeader}`).not.toContain('data-ui-')
  })

  it('truncates long app titles and wraps status on narrow widths', async () => {
    const css = await read('../core/styles/parts/app-header.css')

    expect(css).toContain('text-overflow: ellipsis')
    expect(css).toMatch(
      /@container ui-app-header \(width < 40rem\)\s*\{\s*\.ui-app-header__status\s*\{\s*flex-basis: 100%;/u
    )
  })
})
