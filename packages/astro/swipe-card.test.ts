// @vitest-environment jsdom
import { readFile } from 'node:fs/promises'

import { afterEach, describe, expect, test as it } from 'vitest'
import { cleanupSwipeCards, initSwipeCards } from './runtime/features/swipe-card.js'
import { runtimeFeatures } from './runtime/features.js'

const read = (path: string): Promise<string> => readFile(new URL(path, import.meta.url), 'utf8')

// Mirrors the SwipeCard.astro output so the runtime is exercised against the real contract.
const renderedCard = (attributes = ''): string => `
<div role="group" aria-label="Article" data-slot="swipe-card" data-ui-swipe-card class="ui-swipe-card" ${attributes}>
  <div class="ui-swipe-card__card" data-slot="swipe-card-card" aria-describedby="s-hint">
    <div class="ui-swipe-card__content" data-slot="swipe-card-content">Title</div>
    <span class="ui-swipe-card__cue" data-slot="swipe-card-cue" data-direction="start" data-tone="neutral" aria-hidden="true">Skip</span>
    <span class="ui-swipe-card__cue" data-slot="swipe-card-cue" data-direction="end" data-tone="brand" aria-hidden="true">Save</span>
  </div>
  <div class="ui-swipe-card__actions" data-slot="swipe-card-actions">
    <button type="button" class="ui-button ui-button--outline ui-swipe-card__action" data-slot="swipe-card-action" data-ui-swipe-card-action="start" data-tone="neutral">Skip</button>
    <button type="button" class="ui-button ui-button--outline ui-swipe-card__action" data-slot="swipe-card-action" data-ui-swipe-card-action="end" data-tone="brand">Save</button>
  </div>
  <span class="ui-sr-only" id="s-hint" data-slot="swipe-card-hint">Hint</span>
  <span class="ui-sr-only" data-slot="swipe-card-status" role="status" aria-live="polite" aria-atomic="true"></span>
</div>`

afterEach(() => {
  cleanupSwipeCards()

  document.body.replaceChildren()
})

describe('SwipeCard', () => {
  it('renders visible action buttons, cues, a hint, and a polite status', async () => {
    const source = await read('./components/SwipeCard.astro')

    expect(source).toContain("import '../styles/components/swipe-card.css'")
    expect(source).toContain('data-ui-swipe-card\n')
    expect(source).toContain('role="group"')
    expect(source).toContain('data-ui-swipe-card-action={direction}')
    expect(source).toContain('aria-describedby={hintId}')
    expect(source).toContain('role="status" aria-live="polite" aria-atomic="true"')
    expect(source).toContain("startAction = { label: 'Skip' }")
    expect(source).toContain("endAction = { label: 'Save' }")
    expect(source).toMatch(/data-slot="swipe-card-cue"[\s\S]*?aria-hidden="true"/u)
  })

  it('is exported and registers a lazily loaded runtime feature', async () => {
    const index = await read('./index.ts')
    const feature = runtimeFeatures.find(candidate => candidate.name === 'swipe-card')

    expect(index).toContain("export { default as SwipeCard } from './components/SwipeCard.astro'")
    expect(feature?.selector).toBe('[data-ui-swipe-card]')
  })

  it('enhances rendered markup and dispatches ui:swipe from the buttons and keys', () => {
    document.body.innerHTML = renderedCard()

    initSwipeCards(document)

    const root = document.querySelector<HTMLElement>('[data-ui-swipe-card]')
    const card = document.querySelector<HTMLElement>('[data-slot="swipe-card-card"]')
    const directions: unknown[] = []

    root?.addEventListener('ui:swipe', event => {
      if (event instanceof CustomEvent) directions.push(event.detail)
    })

    expect(card?.tabIndex).toBe(0)

    card?.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'ArrowRight' }))

    document.querySelector<HTMLButtonElement>('[data-ui-swipe-card-action="start"]')?.click()

    expect(directions).toEqual([{ direction: 'end', source: 'keyboard' }])
    expect(root?.dataset.state).toBe('swiped')
  })

  it('binds each card once and leaves adapter-owned markup alone', () => {
    document.body.innerHTML = `${renderedCard()}${renderedCard('data-ui-owner="react"')}`

    initSwipeCards(document)
    initSwipeCards(document)

    const [astro, react] = document.querySelectorAll<HTMLElement>('[data-ui-swipe-card]')
    const directions: unknown[] = []

    astro?.addEventListener('ui:swipe', () => directions.push('astro'))

    react?.addEventListener('ui:swipe', () => directions.push('react'))

    astro?.querySelector<HTMLButtonElement>('[data-ui-swipe-card-action="end"]')?.click()
    react?.querySelector<HTMLButtonElement>('[data-ui-swipe-card-action="end"]')?.click()

    expect(directions).toEqual(['astro'])
    expect(react?.dataset.enhanced).toBeUndefined()
  })

  it('cleanup restores the markup without enhancement', () => {
    document.body.innerHTML = renderedCard()

    initSwipeCards(document)
    cleanupSwipeCards()

    const root = document.querySelector<HTMLElement>('[data-ui-swipe-card]')

    expect(root?.dataset.enhanced).toBeUndefined()
    expect(root?.querySelector('[data-slot="swipe-card-card"]')?.hasAttribute('tabindex')).toBe(false)
  })

  it('keeps pan-y, logical cue placement, reduced-motion, and forced-colors rules in the part', async () => {
    const css = await read('../core/styles/parts/swipe-card.css')

    expect(css).toContain('touch-action: pan-y')
    expect(css).toContain('inset-inline-end: 1rem')
    expect(css).toMatch(
      new RegExp(
        [
          String.raw`@media \(prefers-reduced-motion: no-preference\)\s*\{\s*`,
          String.raw`\.ui-swipe-card:not\(\[data-state="dragging"\]\) \.ui-swipe-card__card`
        ].join(''),
        'u'
      )
    )
    expect(css).toContain('@media (forced-colors: active)')
    expect(css).toContain('.ui-swipe-card__card:focus-visible')
  })
})
