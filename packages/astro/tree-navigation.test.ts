// @vitest-environment jsdom
import { afterEach, expect, test } from 'vitest'

import { initTreeCollections } from './runtime/features/tree.js'

afterEach(() => {
  document.body.replaceChildren()
})

const element = (selector: string): HTMLElement => {
  const result = document.querySelector(selector)
  if (!(result instanceof HTMLElement)) throw new Error(`Missing fixture: ${selector}`)
  return result
}

const fixture = () => {
  document.body.innerHTML =
    '<div role="tree"><div hidden><div role="treeitem">Hidden</div></div><div id="first" role="treeitem" aria-expanded="false">First</div><div inert><div role="treeitem">Inert</div></div><button role="treeitem" disabled>Native disabled</button><div id="locked" role="treeitem" aria-disabled="true" aria-expanded="false">Locked</div><div id="last" role="treeitem">Last</div></div>'
  initTreeCollections(document)
  return { first: element('#first'), locked: element('#locked'), last: element('#last') }
}

const press = (target: HTMLElement, key: string, options: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...options })
  target.dispatchEvent(event)
  return event
}

test('tree skips hidden, inert and native disabled items while preserving ARIA-disabled discovery', () => {
  const { first, locked, last } = fixture()
  expect(first.tabIndex).toBe(0)
  first.focus()
  press(first, 'ArrowDown')
  expect(document.activeElement).toBe(locked)
  press(locked, 'ArrowRight')
  expect(locked.getAttribute('aria-expanded')).toBe('false')
  press(locked, 'ArrowDown')
  expect(document.activeElement).toBe(last)
  last.hidden = true
  press(locked, 'ArrowDown')
  expect(document.activeElement).toBe(first)
})

test.each([{ altKey: true }, { ctrlKey: true }, { metaKey: true }, { isComposing: true }])(
  'tree leaves modified activation alone: %o',
  options => {
    const { first } = fixture()
    expect(press(first, 'ArrowRight', options).defaultPrevented).toBe(false)
    expect(first.getAttribute('aria-expanded')).toBe('false')
  }
)

test('tree honors canceled activation and isolates nested collections', () => {
  const { first } = fixture()
  first.addEventListener(
    'keydown',
    event => {
      event.preventDefault()
    },
    { capture: true, once: true }
  )
  press(first, 'ArrowRight')
  expect(first.getAttribute('aria-expanded')).toBe('false')
  first.innerHTML =
    '<div role="tree"><div id="inner-first" role="treeitem">One</div><div id="inner-last" role="treeitem">Two</div></div>'
  initTreeCollections(first)
  const innerFirst = element('#inner-first')
  const innerLast = element('#inner-last')
  innerFirst.focus()
  press(innerFirst, 'ArrowDown')
  expect(document.activeElement).toBe(innerLast)
})

const branchFixture = () => {
  document.body.innerHTML =
    '<div role="tree"><div id="src" role="treeitem" aria-expanded="true">src</div><div role="group"><div id="components" role="treeitem" aria-expanded="false">components</div><div role="group"><div id="button" role="treeitem">Button.astro</div></div><div id="index" role="treeitem">index.ts</div></div><div id="tests" role="treeitem" aria-expanded="false">tests</div><div role="group"><div id="unit" role="treeitem">unit.ts</div></div><div id="package" role="treeitem">package.json</div></div>'
  initTreeCollections(document)
}

const focusTrail = (start: HTMLElement, key: string, steps: number): string[] => {
  const trail: string[] = []
  let current = start
  current.focus()
  for (let step = 0; step < steps; step += 1) {
    press(current, key)
    if (!(document.activeElement instanceof HTMLElement)) throw new Error('Focus left the tree')
    current = document.activeElement
    trail.push(current.id)
  }
  return trail
}

test('tree navigation skips the group of a collapsed branch, including server-rendered closed branches', () => {
  branchFixture()
  expect(focusTrail(element('#src'), 'ArrowDown', 5)).toEqual(['components', 'index', 'tests', 'package', 'src'])
  expect(focusTrail(element('#src'), 'End', 1)).toEqual(['package'])
  expect(focusTrail(element('#package'), 'ArrowUp', 2)).toEqual(['tests', 'index'])
})

test('tree branches reveal and hide their group as the keyboard expands and collapses them', () => {
  branchFixture()
  const src = element('#src')
  const tests = element('#tests')
  tests.focus()
  press(tests, 'ArrowRight')
  expect(tests.getAttribute('aria-expanded')).toBe('true')
  expect(focusTrail(tests, 'ArrowDown', 2)).toEqual(['unit', 'package'])
  press(src, 'ArrowLeft')
  expect(src.getAttribute('aria-expanded')).toBe('false')
  expect(focusTrail(src, 'ArrowDown', 3)).toEqual(['tests', 'unit', 'package'])
  press(src, 'Enter')
  expect(src.getAttribute('aria-expanded')).toBe('true')
  expect(focusTrail(src, 'ArrowDown', 1)).toEqual(['components'])
})

test('collapsing a branch moves the tab stop out of the hidden group', () => {
  branchFixture()
  const src = element('#src')
  const index = element('#index')
  focusTrail(src, 'ArrowDown', 2)
  expect(index.tabIndex).toBe(0)
  // A pointer can focus the branch without moving the roving tab stop.
  src.focus()
  press(src, 'ArrowLeft')
  expect(src.tabIndex).toBe(0)
  expect(index.tabIndex).toBe(-1)
  expect(document.querySelectorAll('[role="treeitem"][tabindex="0"]')).toHaveLength(1)
})

test('tree navigation also follows groups nested inside their branch item', () => {
  document.body.innerHTML =
    '<ul role="tree"><li id="docs" role="treeitem" aria-expanded="false">Docs<ul role="group"><li id="guide" role="treeitem">Guide</li></ul></li><li id="faq" role="treeitem">FAQ</li></ul>'
  initTreeCollections(document)
  const docs = element('#docs')
  expect(focusTrail(docs, 'ArrowDown', 1)).toEqual(['faq'])
  docs.focus()
  press(docs, 'ArrowRight')
  expect(docs.getAttribute('aria-expanded')).toBe('true')
  expect(focusTrail(docs, 'ArrowDown', 2)).toEqual(['guide', 'faq'])
})
