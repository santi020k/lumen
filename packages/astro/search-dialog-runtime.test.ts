// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test as it } from 'vitest'

import { cleanupSearchDialogs, initSearchDialogs } from './runtime/features/search-dialog.js'
import { bindLumenSearchDialog } from './search-dialog.js'

const markup = `
<header id="header"></header>
<dialog class="ui-dialog ui-search-dialog" id="site-search" data-ui-dialog data-ui-search-dialog data-shortcut
  data-results-label="Results found: {count}">
  <input id="site-search-query" type="search" data-slot="search-dialog-field">
  <p role="status" data-slot="search-dialog-status"></p>
  <button type="button" data-slot="search-dialog-retry" hidden>Retry search</button>
  <ol data-slot="search-dialog-results"></ol>
</dialog>
<div data-ui-owner="react">
  <dialog id="react-search" data-ui-search-dialog></dialog>
</div>`

const originalShowModal = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'showModal')

const flush = async (): Promise<void> => {
  await new Promise(resolve => {
    setTimeout(resolve, 0)
  })
}

const byId = (id: string): HTMLElement => {
  const element = document.getElementById(id)

  if (!element) throw new Error(`Missing #${id}`)

  return element
}

beforeEach(() => {
  document.body.innerHTML = markup

  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '')
  }
})

afterEach(() => {
  cleanupSearchDialogs()

  if (originalShowModal) Object.defineProperty(HTMLDialogElement.prototype, 'showModal', originalShowModal)
  else Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal')
  document.body.innerHTML = ''
})

describe('Astro SearchDialog runtime', () => {
  it('enhances the dialog and skips dialogs another adapter owns', () => {
    initSearchDialogs(document)

    expect(byId('site-search').hasAttribute('data-ready')).toBe(true)
    expect(byId('react-search').hasAttribute('data-ready')).toBe(false)
  })

  it('enhances a trigger rendered after the dialog and reverts it on cleanup', () => {
    initSearchDialogs(document)

    byId('header').innerHTML = '<a href="/search/" id="trigger" data-ui-search-dialog-trigger="site-search">Search</a>'

    initSearchDialogs(byId('header'))

    expect(byId('trigger').getAttribute('role')).toBe('button')
    expect(byId('trigger').getAttribute('aria-controls')).toBe('site-search')

    cleanupSearchDialogs()

    expect(byId('trigger').hasAttribute('role')).toBe(false)
  })

  it('answers queries through bindLumenSearchDialog', async () => {
    initSearchDialogs(document)

    const unbind = bindLumenSearchDialog('site-search', query => [{ href: `/docs/${query}/`, title: query }])
    const dialog = byId('site-search')
    const field = byId('site-search-query')

    if (!(dialog instanceof HTMLDialogElement) || !(field instanceof HTMLInputElement)) {
      throw new Error('Expected search dialog parts')
    }

    dialog.showModal()

    await flush()

    field.value = 'tokens'
    field.dispatchEvent(new Event('input', { bubbles: true }))

    await flush()

    expect(dialog.querySelector('[data-slot="search-dialog-result"]')?.textContent).toBe('tokens')
    expect(dialog.querySelector('[role="status"]')?.textContent).toBe('Results found: 1')

    unbind()
  })

  it('destroys controllers for removed dialogs on the next scan', () => {
    initSearchDialogs(document)

    const dialog = byId('site-search')

    dialog.remove()

    initSearchDialogs(document)

    expect(dialog.hasAttribute('data-ready')).toBe(false)
  })

  it('groups commands, skips short queries and navigates inline results without moving focus', async () => {
    const root = byId('header')
    root.innerHTML = `<div id="guides" data-inline data-ui-search-dialog data-commands
      data-min-query-length="2" data-minimum-label="Faltan {remaining} de {min}">
      <input data-slot="search-dialog-field" role="combobox" aria-controls="guides-results">
      <button data-slot="search-dialog-clear" hidden>Clear</button>
      <p role="status" data-slot="search-dialog-status"></p>
      <p data-slot="search-dialog-commands" id="quick" hidden>Comandos</p>
      <ol role="listbox" id="guides-results" data-slot="search-dialog-results"></ol>
    </div>`
    const field = root.querySelector('input')
    if (!field) throw new Error('Missing search field')
    const requests: string[] = []
    const unbind = bindLumenSearchDialog('guides', query => {
      requests.push(query)
      return [
        { href: '/one', meta: '/uno', title: 'Uno' },
        { href: '/two', meta: '/dos', title: 'Dos' }
      ]
    })

    initSearchDialogs(root)
    field.focus()
    await flush()
    expect(byId('guides-results').getAttribute('aria-labelledby')).toBe('quick')
    expect(byId('guides-option-0').textContent).toContain('/uno')
    expect(field.getAttribute('aria-activedescendant')).toBe('guides-option-0')

    const arrowUp = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'ArrowUp' })

    field.dispatchEvent(arrowUp)
    expect(arrowUp.defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(field)
    expect(field.getAttribute('aria-activedescendant')).toBe('guides-option-1')
    expect(byId('guides-option-1').getAttribute('aria-selected')).toBe('true')

    field.value = 'x'
    field.dispatchEvent(new Event('input', { bubbles: true }))
    await flush()
    expect(requests).toEqual([''])
    expect(root.querySelector('[role="status"]')?.textContent).toBe('Faltan 1 de 2')
    expect(field.getAttribute('aria-expanded')).toBe('false')
    expect(field.hasAttribute('aria-activedescendant')).toBe(false)

    field.value = '/'
    field.dispatchEvent(new Event('input', { bubbles: true }))
    await flush()
    root.querySelector('button')?.click()
    await flush()
    expect(requests).toEqual(['', '/', ''])
    expect(field.value).toBe('')
    expect(field.getAttribute('aria-expanded')).toBe('true')
    field.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Escape' }))
    expect(field.getAttribute('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(field)
    unbind()
  })
})
