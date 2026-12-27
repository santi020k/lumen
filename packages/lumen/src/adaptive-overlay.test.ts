import { readFile } from 'node:fs/promises'

import { describe, expect, test as it } from 'vitest'

import { getFilesForItem } from './installer.js'
import { getLumenRegistryItem } from './registry.js'

const template = (path: string) => readFile(new URL(`../templates/${path}`, import.meta.url), 'utf8')

const sharedCss = () => template('shared/adaptive-overlay/src/lumen/adaptive-overlay.css')

describe('adaptive overlay anchored presentation', () => {
  it('ships React with one responsive dialog and its shared positioning rules', async () => {
    const item = getLumenRegistryItem('adaptive-overlay')

    if (!item) throw new Error('Missing adaptive overlay recipe')

    const files = await getFilesForItem(item, 'react')
    const source = files.find(file => file.path === 'src/lumen/adaptive-overlay.tsx')?.source

    expect(files.find(file => file.path === 'src/lumen/adaptive-overlay.css')?.source).toBe(await sharedCss())
    expect(source).toContain('anchored = false')
    expect(source).toContain('adaptive-overlay--anchored')
    expect(source).toContain('layout="responsive"')
    expect(source?.match(/<Dialog\b/gu)).toHaveLength(1)
  })

  it('scopes anchor positioning to the owner behind feature and width guards', async () => {
    const css = await sharedCss()
    const guarded = css.slice(css.indexOf('@supports (anchor-scope: all) and (position-try-fallbacks: flip-block)'))

    expect(guarded.length).toBeLessThan(css.length)
    expect(guarded).toContain('.adaptive-overlay-owner {\n    anchor-scope: --adaptive-overlay-trigger;')
    expect(guarded).toContain('.adaptive-overlay-owner:has(.adaptive-overlay--anchored) .adaptive-overlay-trigger')
    expect(guarded).toContain('@media (width > 64rem)')
    expect(guarded).toContain('position-anchor: --adaptive-overlay-trigger;')
    expect(guarded).toContain('@position-try --lumen-adaptive-center')
    expect(guarded.split(/\s+/u).join(' ')).toContain(
      'position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline, --lumen-adaptive-center;'
    )
  })

  it('leaves the medium modal and phone sheet rules unguarded and unchanged', async () => {
    const css = await sharedCss()
    const beforeAnchored = css.slice(0, css.indexOf('/* Opt-in popover presentation'))

    expect(beforeAnchored).toContain('@media (width > 40rem)')
    expect(beforeAnchored).toContain('inline-size: min(40rem, calc(100% - 2rem));')
    expect(beforeAnchored).not.toContain('anchor')
    expect(css).not.toMatch(/@media \(width <= 40rem\)|max-width: 40rem/u)
  })

  it('exposes anchored as an opt-in Astro prop on the same native dialog', async () => {
    const source = await template('astro/adaptive-overlay/src/lumen/adaptive-overlay.astro')

    expect(source).toContain('anchored?: boolean')
    expect(source).toContain('anchored = false')
    expect(source).toContain("class:list={['adaptive-overlay', { 'adaptive-overlay--anchored': anchored }]}")
    expect(source).toContain('class="adaptive-overlay-owner"')
    expect(source).toMatch(/class="adaptive-overlay-trigger"[^>]*data-ui-dialog-trigger=\{id\}/u)
    expect(source.match(/<Dialog\b/gu)).toHaveLength(1)
  })

  it('documents the Elements opt-in class and wires owner and trigger hooks', async () => {
    const html = await template('elements/adaptive-overlay/src/lumen/adaptive-overlay.html')

    expect(html).toContain('add adaptive-overlay--anchored to the dialog')
    expect(html).toContain('class="adaptive-elements-owner adaptive-overlay-owner"')
    expect(html).toContain('class="adaptive-elements-trigger adaptive-overlay-trigger"')
    expect(html).toContain('<dialog id="adaptive-dialog" class="adaptive-overlay"')
    expect(html.match(/<dialog\b/gu)).toHaveLength(1)
  })
})
