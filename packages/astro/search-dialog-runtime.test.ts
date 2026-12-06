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
})
