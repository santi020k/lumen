// @vitest-environment jsdom
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import { afterEach, beforeAll, expect, test } from 'vitest'

import { defineLumenElements } from '../../../../packages/elements/src/define.js'
import { WorkspaceNavigation } from '../../../../packages/lumen/templates/react/context-navigation/src/lumen/context-navigation.js'
import { MetricsOverview } from '../../../../packages/lumen/templates/react/data-visualization/src/lumen/data-visualization.js'
import { ErrorHandling } from '../../../../packages/lumen/templates/react/error-handling/src/lumen/error-handling.js'

const templates = resolve(import.meta.dirname, '../../../../packages/lumen/templates')

beforeAll(async () => {
  defineLumenElements()
  await Promise.all([
    customElements.whenDefined('lumen-line-chart'),
    customElements.whenDefined('lumen-bar-chart'),
    customElements.whenDefined('lumen-phone-input')
  ])
})

afterEach(() => {
  document.body.replaceChildren()
})

/** The installed Elements file loads its stylesheet and registers elements before the markup. */
const renderElements = async (name: string): Promise<void> => {
  const source = await readFile(resolve(templates, `elements/${name}/src/lumen/${name}.html`), 'utf8')

  document.body.innerHTML = source.slice(source.indexOf('</script>') + '</script>'.length)
}

const text = (): string => document.body.textContent?.replace(/\s+/gu, ' ') ?? ''

const expectErrorSurfaces = (): void => {
  expect(document.querySelector('.lumen-error-handling')).not.toBeNull()
  expect(text()).toContain('Billing sync is delayed')
  expect(text()).toContain('Could not load recent activity')
  // Only an opaque reference reaches the page, never a provider payload.
  expect(text()).toContain('REQ-7F3A2C')
  expect(document.querySelector('form')).not.toBeNull()
  expect(document.querySelector('input[type="email"]')).not.toBeNull()
  expect(text()).toContain('Invite a teammate')
}

const expectWorkspaceNavigation = (): void => {
  expect(document.querySelector('.lumen-context-navigation')).not.toBeNull()
  expect(text()).toContain('Environment variables')

  const current = [...document.querySelectorAll('[aria-current="page"]')].filter(
    element => !element.closest('[hidden]')
  )

  // One visible current link, in a menu named after the chosen workspace.
  expect(current).toHaveLength(1)
  expect(current[0]?.closest('[aria-label]')?.getAttribute('aria-label')).toContain('Atlas Web')
}

test('the React error-handling starter shows each error surface in its place', () => {
  document.body.innerHTML = renderToStaticMarkup(createElement(ErrorHandling))
  expectErrorSurfaces()
  expect(text()).toContain('Try again')
})

test('the React workspace navigation marks the current link in the chosen workspace', () => {
  document.body.innerHTML = renderToStaticMarkup(createElement(WorkspaceNavigation))
  expectWorkspaceNavigation()
  expect(document.querySelector('select')?.closest('form')).not.toBeNull()
})

test('the React metrics overview renders its stats and both charts', () => {
  document.body.innerHTML = renderToStaticMarkup(createElement(MetricsOverview))
  expect(document.querySelector('.lumen-data-visualization')).not.toBeNull()
  expect(text()).toContain('Weekly throughput')
  expect(text()).toContain('Completed by team')
  expect(document.querySelectorAll('svg').length).toBeGreaterThan(2)
})

test('the Elements starters render the same content', async () => {
  await renderElements('error-handling')
  expectErrorSurfaces()

  await renderElements('context-navigation')
  expectWorkspaceNavigation()

  await renderElements('data-visualization')
  expect(document.querySelector('.lumen-data-visualization')).not.toBeNull()
  expect(text()).toContain('Weekly throughput')
  expect(text()).toContain('Completed by team')
})
