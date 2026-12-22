// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, test as it, test, vi } from 'vitest'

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
  vi.restoreAllMocks()

  document.body.replaceChildren()
})

describe('lumen-page-header and lumen-section-header', () => {
  it('apply the root class and data-slot without forcing a role', () => {
    const page = mount(
      '<lumen-page-header><div data-slot="page-header-content"><h1 data-slot="page-header-title">Projects</h1></div></lumen-page-header>'
    )
    const section = mount(
      '<lumen-section-header><div data-slot="section-header-content"><h2 data-slot="section-header-title">Members</h2></div></lumen-section-header>'
    )

    expect(page.className).toBe('ui-page-header')
    expect(page.dataset.slot).toBe('page-header')
    expect(page.hasAttribute('role')).toBe(false)
    expect(section.className).toBe('ui-section-header')
    expect(section.dataset.slot).toBe('section-header')
  })

  it('leave authored parts and heading level untouched', () => {
    const section = mount(`<lumen-section-header>
      <div data-slot="section-header-content"><h3 data-slot="section-header-title">Members<span data-slot="section-header-count">12</span></h3></div>
      <div data-slot="section-header-actions"><button type="button">Invite</button></div>
    </lumen-section-header>`)

    expect(
      section.querySelector('h3[data-slot="section-header-title"] [data-slot="section-header-count"]')?.textContent
    ).toBe('12')
    expect(section.querySelector(':scope > [data-slot="section-header-actions"] button')).not.toBeNull()
  })
})

describe('lumen-hero', () => {
  it('defaults to the split layout and maps layout to classes', () => {
    const hero = mount(
      '<lumen-hero><div data-slot="hero-content"><h1 data-slot="hero-title">Ship it</h1></div></lumen-hero>'
    )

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

  it('exposes a region labelled by the hero title', () => {
    const hero = mount(
      '<lumen-hero id="home"><div data-slot="hero-content"><h1 data-slot="hero-title">Ship it</h1></div></lumen-hero>'
    )
    const title = hero.querySelector('[data-slot="hero-title"]')

    expect(hero.getAttribute('role')).toBe('region')
    expect(title?.id).toBe('home-title')
    expect(hero.getAttribute('aria-labelledby')).toBe('home-title')
  })

  it('keeps an authored title id and authored labelling', () => {
    const hero = mount('<lumen-hero><h2 id="custom" data-slot="hero-title">Ship it</h2></lumen-hero>')
    const authored = mount(
      '<lumen-hero aria-labelledby="elsewhere"><h2 data-slot="hero-title">Ship it</h2></lumen-hero>'
    )

    expect(hero.getAttribute('aria-labelledby')).toBe('custom')
    expect(authored.getAttribute('aria-labelledby')).toBe('elsewhere')
  })

  it('labels a title added after connection and drops the label when it is removed', async () => {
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

const slots = (root: Element, selector: string): (string | null)[] =>
  [...root.querySelectorAll(selector)].map(element => element.getAttribute('data-slot'))

describe('header convenience attributes', () => {
  it('generate the content parts in order as text for the page header', () => {
    const page = mount(
      '<lumen-page-header heading="<b>Projects</b>" eyebrow="Workspace" description="Track work."><div data-slot="page-header-leading">P</div><div data-slot="page-header-actions"><button type="button">New</button></div></lumen-page-header>'
    )
    const content = page.querySelector(':scope > [data-slot="page-header-content"]')

    expect(slots(page, ':scope > *')).toEqual(['page-header-leading', 'page-header-content', 'page-header-actions'])
    expect(content?.className).toBe('ui-page-header__content')
    expect(content ? slots(content, ':scope > *') : []).toEqual([
      'page-header-eyebrow',
      'page-header-title',
      'page-header-description'
    ])

    const title = page.querySelector('[data-slot="page-header-title"]')

    expect(title?.tagName).toBe('H1')
    expect(title?.className).toBe('ui-page-header__title')
    expect(title?.textContent).toBe('<b>Projects</b>')
    expect(title?.querySelector('b')).toBeNull()
    expect(page.querySelector('[data-slot="page-header-eyebrow"]')?.className).toBe(
      'ui-eyebrow ui-page-header__eyebrow'
    )
    expect(page.querySelector('[data-slot="page-header-description"]')?.className).toBe('ui-page-header__description')
  })

  it('update, re-level, and remove only generated parts', () => {
    const page = mount('<lumen-page-header heading="Projects" description="Old"></lumen-page-header>')

    page.setAttribute('description', 'New')

    expect(page.querySelector('[data-slot="page-header-description"]')?.textContent).toBe('New')

    page.setAttribute('heading-level', '3')

    expect(page.querySelector('[data-slot="page-header-title"]')?.tagName).toBe('H3')
    expect(page.querySelectorAll('[data-slot="page-header-title"]')).toHaveLength(1)

    page.setAttribute('heading-level', '9')

    expect(page.querySelector('[data-slot="page-header-title"]')?.tagName).toBe('H6')

    page.removeAttribute('description')

    page.setAttribute('heading', '  ')

    expect(page.querySelector('[data-slot="page-header-description"]')).toBeNull()
    expect(page.querySelector('[data-slot="page-header-title"]')).toBeNull()
    expect(page.querySelector('[data-slot="page-header-content"]')).toBeNull()
  })

  it('never replace or remove authored parts', () => {
    const page = mount(
      '<lumen-page-header heading="Generated" eyebrow="Generated eyebrow"><div data-slot="page-header-content"><h2 data-slot="page-header-title">Authored</h2></div></lumen-page-header>'
    )
    const content = page.querySelector('[data-slot="page-header-content"]')

    expect(page.querySelectorAll('[data-slot="page-header-title"]')).toHaveLength(1)
    expect(page.querySelector('[data-slot="page-header-title"]')?.textContent).toBe('Authored')
    expect(content ? slots(content, ':scope > *') : []).toEqual(['page-header-eyebrow', 'page-header-title'])

    page.removeAttribute('heading')

    page.removeAttribute('eyebrow')

    expect(page.querySelector('[data-slot="page-header-title"]')?.textContent).toBe('Authored')
    expect(page.querySelector('[data-slot="page-header-eyebrow"]')).toBeNull()
    expect(page.querySelector('[data-slot="page-header-content"]')).toBe(content)
  })

  it('generate a section header h2 with a count read in parentheses', () => {
    const section = mount('<lumen-section-header heading="Members" count="12"></lumen-section-header>')
    const title = section.querySelector('[data-slot="section-header-title"]')
    const count = title?.querySelector('[data-slot="section-header-count"]')

    expect(title?.tagName).toBe('H2')
    expect(count?.className).toBe('ui-section-header__count')
    expect(title?.textContent).toBe('Members (12)')
    expect([...(count?.querySelectorAll('.ui-sr-only') ?? [])].map(node => node.textContent)).toEqual([' (', ')'])

    section.setAttribute('count', '13')

    section.setAttribute('heading', 'People')

    expect(section.querySelector('[data-slot="section-header-title"]')?.textContent).toBe('People (13)')
    expect(section.querySelectorAll('[data-slot="section-header-count"]')).toHaveLength(1)

    section.setAttribute('count', ' ')

    expect(section.querySelector('[data-slot="section-header-count"]')).toBeNull()
  })

  it('add a count to an authored title but keep an authored count', () => {
    const generated = mount(
      '<lumen-section-header count="4"><div data-slot="section-header-content"><h3 data-slot="section-header-title">Files</h3></div></lumen-section-header>'
    )
    const authored = mount(
      '<lumen-section-header count="4"><h2 data-slot="section-header-title">Files<span data-slot="section-header-count">9</span></h2></lumen-section-header>'
    )

    expect(generated.querySelector('h3')?.textContent).toBe('Files (4)')
    expect(authored.querySelectorAll('[data-slot="section-header-count"]')).toHaveLength(1)
    expect(authored.querySelector('[data-slot="section-header-count"]')?.textContent).toBe('9')
  })

  it('generate hero parts, including hero-description, and label the region by the generated title', () => {
    const hero = mount(
      '<lumen-hero id="home" heading="Ship it" eyebrow="Open source" description="Accessible primitives."><div data-slot="hero-aside">Media</div></lumen-hero>'
    )
    const content = hero.querySelector(':scope > [data-slot="hero-content"]')
    const title = hero.querySelector('[data-slot="hero-title"]')

    expect(slots(hero, ':scope > *')).toEqual(['hero-content', 'hero-aside'])
    expect(content ? slots(content, ':scope > *') : []).toEqual(['hero-eyebrow', 'hero-title', 'hero-description'])
    expect(hero.querySelector('[data-slot="hero-description"]')?.className).toBe('ui-hero__description')
    expect(title?.tagName).toBe('H1')
    expect(title?.id).toBe('home-title')
    expect(hero.getAttribute('aria-labelledby')).toBe('home-title')
    expect(hero.getAttribute('role')).toBe('region')

    hero.setAttribute('heading-level', '2')

    const updatedTitle = hero.querySelector('[data-slot="hero-title"]')

    expect(updatedTitle?.tagName).toBe('H2')
    expect(updatedTitle?.id).toBe('home-title')
    expect(hero.getAttribute('aria-labelledby')).toBe('home-title')

    hero.removeAttribute('heading')

    expect(hero.hasAttribute('aria-labelledby')).toBe(false)
    expect(hero.hasAttribute('role')).toBe(false)
  })

  it('waits for parsed children before generating parts', () => {
    vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading')

    const page = document.createElement('lumen-page-header')

    page.setAttribute('heading', 'Generated')

    document.body.append(page)

    expect(page.querySelector('[data-slot="page-header-title"]')).toBeNull()

    page.innerHTML = '<div data-slot="page-header-content"><h1 data-slot="page-header-title">Authored</h1></div>'

    vi.restoreAllMocks()

    document.dispatchEvent(new Event('DOMContentLoaded'))

    expect(page.querySelectorAll('[data-slot="page-header-title"]')).toHaveLength(1)
    expect(page.querySelector('[data-slot="page-header-title"]')?.textContent).toBe('Authored')
  })
})

test('changes section size without replacing or demoting its heading', () => {
  const section = mount('<lumen-section-header heading="Revenue" heading-level="4" size="sm"></lumen-section-header>')
  const title = section.querySelector('h4')

  expect(title?.textContent).toBe('Revenue')
  expect(section.classList.contains('ui-section-header--sm')).toBe(true)
  section.setAttribute('size', 'md')
  expect(section.classList.contains('ui-section-header--sm')).toBe(false)
  expect(section.querySelector('h4')).toBe(title)
  section.setAttribute('size', 'unknown')
  expect(section.classList.contains('ui-section-header--sm')).toBe(false)
})

test('updates section help without discarding an open disclosure or overriding authored help', () => {
  const section = mount('<lumen-section-header heading="Team" help="Names" help-mode="inline"></lumen-section-header>')
  const details = section.querySelector('details')
  expect(details).toBeTruthy()
  details?.setAttribute('open', '')
  section.setAttribute('help', '<b>Untrusted</b>')
  expect(section.querySelector('details[open]')).toBe(details)
  expect(section.querySelector('p')?.textContent).toBe('<b>Untrusted</b>')
  expect(section.querySelector('b')).toBeNull()
  section.removeAttribute('help-mode')
  expect(section.querySelector('button')?.getAttribute('popovertarget')).toBe(section.querySelector('[popover]')?.id)
  section.removeAttribute('help')
  expect(section.querySelector('[data-slot="section-header-help"]')).toBeNull()
  const authored = mount(
    '<lumen-section-header help="Hint"><div data-slot="section-header-help">Own</div></lumen-section-header>'
  )
  expect(authored.textContent).toBe('Own')
})
