// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, test } from 'vitest'

import { defineLumenHero, defineLumenPageHeader, defineLumenSectionHeader } from './headers.js'

const mount = (html: string): HTMLElement => {
  const template = document.createElement('template')

  template.innerHTML = html.trim()

  const element = template.content.firstElementChild

  if (!(element instanceof HTMLElement)) throw new Error('Expected an element')

  document.body.append(element)

  return element
}

beforeAll(() => {
  defineLumenHero()
  defineLumenPageHeader()
  defineLumenSectionHeader()
})

afterEach(() => {
  document.body.replaceChildren()
})

describe('lumen-page-header and lumen-section-header', () => {
  test('apply the root class and data-slot without forcing a role', () => {
    const page = mount('<lumen-page-header><div data-slot="page-header-content"><h1 data-slot="page-header-title">Projects</h1></div></lumen-page-header>')
    const section = mount('<lumen-section-header><div data-slot="section-header-content"><h2 data-slot="section-header-title">Members</h2></div></lumen-section-header>')

    expect(page.className).toBe('ui-page-header')
    expect(page.dataset.slot).toBe('page-header')
    expect(page.hasAttribute('role')).toBe(false)
    expect(section.className).toBe('ui-section-header')
    expect(section.dataset.slot).toBe('section-header')
  })

  test('leave authored parts and heading level untouched', () => {
    const section = mount(`<lumen-section-header>
      <div data-slot="section-header-content"><h3 data-slot="section-header-title">Members<span data-slot="section-header-count">12</span></h3></div>
      <div data-slot="section-header-actions"><button type="button">Invite</button></div>
    </lumen-section-header>`)

    expect(section.querySelector('h3[data-slot="section-header-title"] [data-slot="section-header-count"]')?.textContent).toBe('12')
    expect(section.querySelector(':scope > [data-slot="section-header-actions"] button')).not.toBeNull()
  })
})

describe('lumen-hero', () => {
  test('defaults to the split layout and maps layout to classes', () => {
    const hero = mount('<lumen-hero><div data-slot="hero-content"><h1 data-slot="hero-title">Ship it</h1></div></lumen-hero>')

    expect(hero.getAttribute('layout')).toBe('split')
    expect(hero.classList.contains('ui-hero')).toBe(true)
    expect(hero.classList.contains('ui-hero--split')).toBe(true)

    hero.setAttribute('layout', 'centered')

    expect(hero.classList.contains('ui-hero--split')).toBe(false)
    expect(hero.classList.contains('ui-hero--centered')).toBe(true)

    hero.setAttribute('layout', 'stacked')

    expect(hero.classList.contains('ui-hero--centered')).toBe(false)
    expect(hero.classList.contains('ui-hero')).toBe(true)
    expect(hero.classList.contains('ui-hero--split')).toBe(true)
    expect(hero.dataset.layout).toBe('split')
  })

  test('exposes a region labelled by the hero title', () => {
    const hero = mount('<lumen-hero id="home"><div data-slot="hero-content"><h1 data-slot="hero-title">Ship it</h1></div></lumen-hero>')
    const title = hero.querySelector('[data-slot="hero-title"]')

    expect(hero.getAttribute('role')).toBe('region')
    expect(title?.id).toBe('home-title')
    expect(hero.getAttribute('aria-labelledby')).toBe('home-title')
  })

  test('keeps an authored title id and authored labelling', () => {
    const hero = mount('<lumen-hero><h2 id="custom" data-slot="hero-title">Ship it</h2></lumen-hero>')
    const authored = mount('<lumen-hero aria-labelledby="elsewhere"><h2 data-slot="hero-title">Ship it</h2></lumen-hero>')

    expect(hero.getAttribute('aria-labelledby')).toBe('custom')
    expect(authored.getAttribute('aria-labelledby')).toBe('elsewhere')
  })

  test('labels a title added after connection and drops the label when it is removed', async () => {
    const hero = mount('<lumen-hero></lumen-hero>')

    expect(hero.hasAttribute('aria-labelledby')).toBe(false)
    expect(hero.hasAttribute('role')).toBe(false)

    const title = document.createElement('h1')

    title.dataset.slot = 'hero-title'

    title.textContent = 'Late title'

    hero.append(title)

    await Promise.resolve()

    expect(hero.getAttribute('aria-labelledby')).toBe(title.id)
    expect(hero.getAttribute('role')).toBe('region')

    title.remove()

    await Promise.resolve()

    expect(hero.hasAttribute('aria-labelledby')).toBe(false)
    expect(hero.hasAttribute('role')).toBe(false)
  })
})
