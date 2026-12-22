// @vitest-environment jsdom
import { afterEach, describe, expect, test as it } from 'vitest'

import { initTagGroups } from './runtime/features/tags.js'

afterEach(() => {
  document.body.replaceChildren()
})

describe('tag group runtime', () => {
  it('removes a tag, keys the remaining tags for the closing motion, and reports the value', () => {
    document.body.innerHTML = `
      <div class="ui-tag-group" role="list">
        <span data-ui-tag data-value="alpha" role="listitem">Alpha <button data-ui-tag-remove type="button">Remove</button></span>
        <span data-ui-tag data-value="beta" role="listitem">Beta <button data-ui-tag-remove type="button">Remove</button></span>
      </div>`

    const root = document.querySelector<HTMLElement>('.ui-tag-group')

    if (!root) throw new Error('Expected tag group')

    const removed: unknown[] = []

    root.addEventListener('ui:tag-remove', event => {
      if (event instanceof CustomEvent) removed.push((event.detail as { value?: unknown }).value)
    })

    initTagGroups(document)
    root.querySelector<HTMLButtonElement>('[data-ui-tag-remove]')?.click()

    const remaining = root.querySelectorAll<HTMLElement>('[data-ui-tag]')

    expect(removed).toEqual(['alpha'])
    expect(remaining).toHaveLength(1)
    expect(remaining[0]?.dataset.value).toBe('beta')
    expect(remaining[0]?.dataset.uiMotionKey).toMatch(/^ui-tag-\d+$/u)
    expect(root.querySelector('[data-ui-motion-ghost]')).toBeNull()
  })

  it('removes a tag nested below the group without motion', () => {
    document.body.innerHTML = `
      <div class="ui-tag-group"><ul><li data-ui-tag>Solo <button data-ui-tag-remove type="button">Remove</button></li></ul></div>`

    initTagGroups(document)
    document.querySelector<HTMLButtonElement>('[data-ui-tag-remove]')?.click()

    expect(document.querySelector('[data-ui-tag]')).toBeNull()
  })
})
