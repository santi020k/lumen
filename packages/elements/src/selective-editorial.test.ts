import { expect, test } from 'vitest'
import { defineLumenElements, lumenElementDefinitions } from './define.js'
import { defineLumenAnchor, LumenAnchorElement } from './entries/anchor.js'
import {
  defineLumenDialog,
  defineLumenDialogParts,
  LumenDialogBodyElement,
  LumenDialogElement
} from './entries/dialog.js'
import { defineLumenInput, LumenInputElement } from './entries/input.js'
import { defineLumenScrollProgress, LumenScrollProgressElement } from './entries/scroll-progress.js'
import { defineLumenSearchField, LumenSearchFieldElement } from './entries/search-field.js'

test.each(['selective-first', 'full-first'])('selective and full registration share constructors with %s', order => {
  const definitions = new Map<string, CustomElementConstructor>()
  const registry = {
    define: (name: string, elementConstructor: CustomElementConstructor) => {
      if (definitions.has(name)) throw new Error('Duplicate element registration')

      definitions.set(name, elementConstructor)
    },
    get: (name: string) => definitions.get(name)
  }
  if (order === 'full-first') defineLumenElements(registry)

  defineLumenDialog(registry)
  defineLumenDialogParts(registry)
  defineLumenAnchor(registry)
  defineLumenScrollProgress(registry)
  defineLumenInput(registry)
  defineLumenSearchField(registry)
  defineLumenElements(registry)
  expect(definitions.get('lumen-dialog')).toBe(LumenDialogElement)
  expect(definitions.get('lumen-dialog-body')).toBe(LumenDialogBodyElement)
  expect(definitions.get('lumen-anchor')).toBe(LumenAnchorElement)
  expect(definitions.get('lumen-scroll-progress')).toBe(LumenScrollProgressElement)
  expect(definitions.get('lumen-input')).toBe(LumenInputElement)
  expect(definitions.get('lumen-search-field')).toBe(LumenSearchFieldElement)
  expect(lumenElementDefinitions.find(([name]) => name === 'lumen-dialog')?.[1]).toBe(LumenDialogElement)
})

test('scroll progress tone attributes add modifier classes and preserve the default brand markup', () => {
  defineLumenScrollProgress()

  const progress = document.createElement('lumen-scroll-progress')

  document.body.append(progress)

  try {
    expect(progress.className).toBe('ui-scroll-progress')

    progress.setAttribute('tone', 'success')

    expect(progress.classList.contains('ui-scroll-progress--success')).toBe(true)

    progress.setAttribute('tone', 'unknown')

    expect(progress.className).toBe('ui-scroll-progress')

    progress.style.setProperty('--ui-scroll-progress-color', 'rgb(1 2 3)')

    expect(progress.style.getPropertyValue('--ui-scroll-progress-color')).toBe('rgb(1 2 3)')
  } finally {
    progress.remove()
  }
})
