// @vitest-environment jsdom
import { afterEach, describe, expect, test as it } from 'vitest'
import { initCommand } from './runtime/features/command.js'

const render = (): HTMLElement => {
  document.body.innerHTML = `
    <div data-ui-command>
      <input type="search" aria-label="Search commands" />
      <div role="listbox">
        <a role="option" href="/dashboard">Dashboard</a>
        <a role="option" href="/settings">Settings</a>
      </div>
    </div>`

  const root = document.querySelector<HTMLElement>('[data-ui-command]')

  if (!root) throw new Error('Expected a command root')

  return root
}

const visibleOptions = (root: HTMLElement): string[] =>
  [...root.querySelectorAll<HTMLElement>('[role="option"]')].filter(item => !item.hidden).map(item => item.textContent)

describe('Command runtime', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('filters options as the query changes', () => {
    const root = render()
    const input = root.querySelector('input')

    if (!input) throw new Error('Expected a command input')

    initCommand(document)
    input.value = 'set'
    input.dispatchEvent(new Event('input', { bubbles: true }))

    expect(visibleOptions(root)).toEqual(['Settings'])
  })

  it('applies a query typed before the feature bound', () => {
    const root = render()
    const input = root.querySelector('input')

    if (!input) throw new Error('Expected a command input')

    input.value = 'set'
    initCommand(document)

    expect(visibleOptions(root)).toEqual(['Settings'])
  })

  it('lets listeners that sync after the filter see a query typed before the feature bound', () => {
    const root = render()
    const input = root.querySelector('input')

    if (!input) throw new Error('Expected a command input')

    const synced: string[][] = []

    root.addEventListener('input', () => {
      synced.push(visibleOptions(root))
    })
    input.value = 'set'
    initCommand(document)

    expect(synced).toEqual([['Settings']])
  })

  it('leaves every option visible when it binds without a query', () => {
    const root = render()

    initCommand(document)

    expect(visibleOptions(root)).toEqual(['Dashboard', 'Settings'])
  })
})
