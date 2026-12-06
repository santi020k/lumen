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

const row = (id: string, level: number, label: string, attributes = ''): string =>
  `<div id="${id}" role="row" aria-level="${level}" ${attributes}><span role="gridcell">${label}</span></div>`

const gridFixture = () => {
  document.body.innerHTML = `<div role="treegrid"><div role="row"><span role="columnheader">Name</span></div>${[
    row('packages', 1, 'packages', 'aria-expanded="true"'),
    row('astro', 2, 'astro', 'aria-expanded="false"'),
    row('runtime', 3, 'runtime'),
    row('react', 2, 'react'),
    row('filtered', 2, 'filtered', 'hidden'),
    row('apps', 1, 'apps', 'aria-expanded="false"'),
    row('docs', 2, 'docs', 'data-ui-tree-grid-collapsed hidden'),
    row('playground', 2, 'playground'),
    row('readme', 1, 'README.md')
  ].join('')}</div>`
  initTreeCollections(document)
}

const settleMutations = () =>
  new Promise(resolve => {
    setTimeout(resolve, 0)
  })

const visibleRows = (): string[] =>
  [...document.querySelectorAll<HTMLElement>('[role="row"][aria-level]')]
    .filter(item => !item.hidden)
    .map(item => item.id)

test('tree grid hides the rows under a collapsed row when it binds', () => {
  gridFixture()

  // A row belongs to the nearest earlier row with a lower level, so "runtime" sits under the
  // collapsed "astro" and both "apps" children sit under the collapsed "apps".
  expect(visibleRows()).toEqual(['packages', 'astro', 'react', 'apps', 'readme'])
  expect(element('#playground').hasAttribute('data-ui-tree-grid-collapsed')).toBe(true)
  expect(element('#runtime').tabIndex).toBe(-1)
})

test('tree grid keys reveal direct children and keep collapsed descendants closed', () => {
  gridFixture()
  const apps = element('#apps')
  const packages = element('#packages')

  apps.focus()
  press(apps, 'ArrowRight')
  // Server-rendered rows marked as collapsed open with their parent.
  expect(visibleRows()).toEqual(['packages', 'astro', 'react', 'apps', 'docs', 'playground', 'readme'])

  press(packages, 'ArrowLeft')
  expect(visibleRows()).toEqual(['packages', 'apps', 'docs', 'playground', 'readme'])

  press(packages, 'ArrowRight')
  // "runtime" stays hidden because "astro" is still collapsed, and a row the consumer hid stays hidden.
  expect(visibleRows()).toEqual(['packages', 'astro', 'react', 'apps', 'docs', 'playground', 'readme'])
  expect(element('#filtered').hidden).toBe(true)
  expect(element('#filtered').hasAttribute('data-ui-tree-grid-collapsed')).toBe(false)
})

test('tree grid arrows skip hidden rows', () => {
  gridFixture()
  const packages = element('#packages')

  packages.focus()

  const trail = focusTrail(packages, 'ArrowDown', 4)

  expect(trail).toEqual(['astro', 'react', 'apps', 'readme'])
})

test('tree grid follows rows collapsed by application code and keeps focus on a visible row', async () => {
  gridFixture()
  const packages = element('#packages')
  const react = element('#react')

  react.focus()
  press(react, 'ArrowDown')
  press(element('#apps'), 'ArrowUp')
  expect(document.activeElement).toBe(react)
  expect(react.tabIndex).toBe(0)

  packages.setAttribute('aria-expanded', 'false')
  // The runtime observes aria-expanded; let its mutation callback run.
  await settleMutations()

  expect(visibleRows()).toEqual(['packages', 'apps', 'readme'])
  expect(document.activeElement).toBe(packages)
  expect(packages.tabIndex).toBe(0)
  expect(react.tabIndex).toBe(-1)
})

test('clicking a branch toggles its group and takes the tab stop', () => {
  branchFixture()
  const tests = element('#tests')

  tests.click()
  expect(tests.getAttribute('aria-expanded')).toBe('true')
  expect(tests.tabIndex).toBe(0)
  expect(document.querySelectorAll('[role="treeitem"][tabindex="0"]')).toHaveLength(1)
  expect(focusTrail(tests, 'ArrowDown', 1)).toEqual(['unit'])

  tests.click()
  expect(tests.getAttribute('aria-expanded')).toBe('false')
  expect(focusTrail(tests, 'ArrowDown', 1)).toEqual(['package'])

  // Leaves have nothing to toggle.
  element('#package').click()
  expect(element('#package').hasAttribute('aria-expanded')).toBe(false)
})

test('clicks on item controls, canceled clicks and disabled branches leave the branch alone', () => {
  document.body.innerHTML =
    '<div role="tree"><div id="drafts" role="treeitem" aria-expanded="false">Drafts <button id="rename" type="button">Rename</button></div><div role="group"><div role="treeitem">Plan.md</div></div><div id="archive" role="treeitem" aria-disabled="true" aria-expanded="false">Archive</div><div role="group"><div role="treeitem">Old.md</div></div></div>'
  initTreeCollections(document)
  const drafts = element('#drafts')
  const archive = element('#archive')

  element('#rename').click()
  expect(drafts.getAttribute('aria-expanded')).toBe('false')

  drafts.addEventListener(
    'click',
    event => {
      event.preventDefault()
    },
    { once: true }
  )
  drafts.click()
  expect(drafts.getAttribute('aria-expanded')).toBe('false')

  archive.click()
  expect(archive.getAttribute('aria-expanded')).toBe('false')

  drafts.click()
  expect(drafts.getAttribute('aria-expanded')).toBe('true')
})

test('clicking a tree grid row reveals and hides the rows it owns', () => {
  gridFixture()
  const apps = element('#apps')

  apps.click()
  expect(visibleRows()).toEqual(['packages', 'astro', 'react', 'apps', 'docs', 'playground', 'readme'])
  expect(apps.tabIndex).toBe(0)

  // A click on a cell belongs to its row.
  const cell = apps.querySelector('[role="gridcell"]')
  if (!(cell instanceof HTMLElement)) throw new Error('Missing grid cell')
  cell.click()
  expect(visibleRows()).toEqual(['packages', 'astro', 'react', 'apps', 'readme'])
})

test('tree follows branches collapsed by application code and keeps focus on a visible item', async () => {
  branchFixture()
  const src = element('#src')
  const index = element('#index')

  index.focus()
  expect(index.tabIndex).toBe(0)

  src.setAttribute('aria-expanded', 'false')
  await settleMutations()

  expect(document.activeElement).toBe(src)
  expect(src.tabIndex).toBe(0)
  expect(index.tabIndex).toBe(-1)
})

test('trees owned by another adapter are left alone', () => {
  document.body.innerHTML = `<div role="treegrid" data-ui-owner="react">${[
    row('owned-parent', 1, 'parent', 'aria-expanded="false"'),
    row('owned-child', 2, 'child')
  ].join('')}</div>`
  initTreeCollections(document)

  expect(element('#owned-child').hidden).toBe(false)
  expect(element('#owned-parent').hasAttribute('tabindex')).toBe(false)
  element('#owned-parent').click()
  expect(element('#owned-parent').getAttribute('aria-expanded')).toBe('false')
})
