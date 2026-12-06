// @vitest-environment jsdom
import { readFile } from 'node:fs/promises'

import { afterEach, describe, expect, test as it } from 'vitest'

import { initTransfers } from './runtime/features/transfer.js'

const read = (path: string): Promise<string> => readFile(new URL(path, import.meta.url), 'utf8')

const item = (value: string): string => `
  <li class="ui-transfer__item">
    <label class="ui-transfer__option">
      <input class="ui-checkbox" data-ui-transfer-item type="checkbox" value="${value}">
      <span>${value}</span>
    </label>
  </li>`

/** Rendered Transfer markup; the hidden flags are authored so tests can check the runtime corrects them. */
const transferFixture = ({
  source,
  sourceEmptyHidden,
  target,
  targetEmptyHidden
}: {
  source: string[]
  sourceEmptyHidden: boolean
  target: string[]
  targetEmptyHidden: boolean
}) => {
  document.body.innerHTML = `
    <div class="ui-transfer" data-ui-transfer>
      <div class="ui-transfer__panel">
        <p class="ui-transfer__title" id="people-source-title">People</p>
        <ul aria-labelledby="people-source-title" class="ui-transfer__list" data-side="source" data-ui-transfer-list>
          ${source.map(item).join('')}
        </ul>
        <p class="ui-transfer__empty" data-ui-transfer-empty="source"${sourceEmptyHidden ? ' hidden' : ''}>Nothing to show</p>
      </div>
      <div class="ui-transfer__controls">
        <button aria-label="Move to Team" data-ui-transfer-move="target" type="button"></button>
        <button aria-label="Move to People" data-ui-transfer-move="source" type="button"></button>
      </div>
      <div class="ui-transfer__panel">
        <p class="ui-transfer__title" id="people-target-title">Team</p>
        <ul aria-labelledby="people-target-title" class="ui-transfer__list" data-side="target" data-ui-transfer-list>
          ${target.map(item).join('')}
        </ul>
        <p class="ui-transfer__empty" data-ui-transfer-empty="target"${targetEmptyHidden ? ' hidden' : ''}>Nothing to show</p>
      </div>
    </div>
  `

  initTransfers(document)

  const query = (selector: string): HTMLElement => {
    const found = document.querySelector<HTMLElement>(selector)

    if (!found) throw new Error(`Expected ${selector} in the Transfer fixture`)

    return found
  }

  return {
    check: (value: string): void => {
      const checkbox = query(`[data-ui-transfer-item][value="${value}"]`)

      if (!(checkbox instanceof HTMLInputElement)) throw new Error(`Expected a ${value} checkbox`)

      checkbox.checked = true
    },
    moveToSource: query('[data-ui-transfer-move="source"]'),
    moveToTarget: query('[data-ui-transfer-move="target"]'),
    sourceEmpty: query('[data-ui-transfer-empty="source"]'),
    targetEmpty: query('[data-ui-transfer-empty="target"]')
  }
}

afterEach(() => {
  document.body.replaceChildren()
})

describe('Transfer.astro markup', () => {
  it('names each list by its visible title with ids derived from the render', async () => {
    const source = await read('./components/Transfer.astro')

    expect(source).toContain("createLumenAstroRenderId(Astro.request, 'ui-transfer')")
    expect(source).not.toContain('randomUUID')
    expect(source).toMatch(/<p\s+class="ui-transfer__title"\s+id=\{sourceTitleId\}\s*>/u)
    expect(source).toMatch(/<p\s+class="ui-transfer__title"\s+id=\{targetTitleId\}\s*>/u)
    expect(source).toMatch(/<ul\s+aria-labelledby=\{sourceTitleId\}[^>]*data-side="source"/u)
    expect(source).toMatch(/<ul\s+aria-labelledby=\{targetTitleId\}[^>]*data-side="target"/u)
  })

  it('renders a localizable empty message per list instead of generated CSS text', async () => {
    const source = await read('./components/Transfer.astro')

    expect(source).toContain("emptyLabel = 'No items'")
    expect(source).toMatch(
      /<p\s+class="ui-transfer__empty"\s+data-ui-transfer-empty="source"\s+hidden=\{items\.length > 0\}\s*>\s*\{emptyLabel\}\s*<\/p>/u
    )
    expect(source).toMatch(
      /<p\s+class="ui-transfer__empty"\s+data-ui-transfer-empty="target"\s+hidden=\{targetItems\.length > 0\}\s*>\s*\{emptyLabel\}\s*<\/p>/u
    )
  })
})

describe('Transfer runtime empty messages', () => {
  it('corrects authored empty messages when it binds', () => {
    const { sourceEmpty, targetEmpty } = transferFixture({
      source: ['alpha'],
      sourceEmptyHidden: false,
      target: [],
      targetEmptyHidden: true
    })

    expect(sourceEmpty.hidden).toBe(true)
    expect(targetEmpty.hidden).toBe(false)
  })

  it('shows the message of a list that a move empties and hides the one that receives items', () => {
    const { check, moveToSource, moveToTarget, sourceEmpty, targetEmpty } = transferFixture({
      source: ['alpha', 'beta'],
      sourceEmptyHidden: true,
      target: [],
      targetEmptyHidden: false
    })

    check('alpha')
    moveToTarget.click()

    expect(sourceEmpty.hidden).toBe(true)
    expect(targetEmpty.hidden).toBe(true)

    check('beta')
    moveToTarget.click()

    expect(sourceEmpty.hidden).toBe(false)
    expect(sourceEmpty.textContent).toBe('Nothing to show')
    expect(targetEmpty.hidden).toBe(true)

    check('alpha')
    check('beta')
    moveToSource.click()

    expect(sourceEmpty.hidden).toBe(true)
    expect(targetEmpty.hidden).toBe(false)
  })

  it('leaves the messages alone when nothing is checked', () => {
    const { moveToTarget, sourceEmpty, targetEmpty } = transferFixture({
      source: ['alpha'],
      sourceEmptyHidden: true,
      target: [],
      targetEmptyHidden: false
    })

    moveToTarget.click()

    expect(sourceEmpty.hidden).toBe(true)
    expect(targetEmpty.hidden).toBe(false)
  })

  it('ignores an empty message whose side names no list', () => {
    document.body.innerHTML = `
      <div class="ui-transfer" data-ui-transfer>
        <ul class="ui-transfer__list" data-side="source" data-ui-transfer-list></ul>
        <p class="ui-transfer__empty" data-ui-transfer-empty="elsewhere" hidden>No items</p>
      </div>
    `

    initTransfers(document)

    expect(document.querySelector<HTMLElement>('[data-ui-transfer-empty]')?.hidden).toBe(true)
  })

  it('follows items that application code adds or removes', async () => {
    const { sourceEmpty, targetEmpty } = transferFixture({
      source: ['Ada'],
      sourceEmptyHidden: true,
      target: [],
      targetEmptyHidden: false
    })
    const settle = () =>
      new Promise(resolve => {
        setTimeout(resolve, 0)
      })

    document.querySelector('[data-side="source"]')?.replaceChildren()
    document.querySelector('[data-side="target"]')?.insertAdjacentHTML('beforeend', item('Grace'))
    await settle()

    expect(sourceEmpty.hidden).toBe(false)
    expect(targetEmpty.hidden).toBe(true)
  })
})
