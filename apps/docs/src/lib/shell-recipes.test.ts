// @vitest-environment jsdom
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import { afterEach, beforeAll, expect, test } from 'vitest'

import { defineLumenElements } from '../../../../packages/elements/src/define.js'
import { DashboardShell } from '../../../../packages/lumen/templates/react/dashboard-shell/src/lumen/dashboard-shell.js'
import { DocsShell } from '../../../../packages/lumen/templates/react/docs-shell/src/lumen/docs-shell.js'
import { MarketingShell } from '../../../../packages/lumen/templates/react/marketing-shell/src/lumen/marketing-shell.js'

const templates = resolve(import.meta.dirname, '../../../../packages/lumen/templates')

beforeAll(async () => {
  defineLumenElements()
  // Registering the entire catalog also starts the lazy chart and phone imports.
  await Promise.all([customElements.whenDefined('lumen-bar-chart'), customElements.whenDefined('lumen-phone-input')])
})

const elementsMarkup = async (name: string): Promise<string> => {
  const source = await readFile(resolve(templates, `elements/${name}/src/lumen/${name}.html`), 'utf8')

  return source.slice(source.indexOf('</script>') + '</script>'.length)
}

afterEach(() => {
  document.body.replaceChildren()
})

const expectFrame = (navigationLabel: string) => {
  const skipLink = document.querySelector('a[href="#main-content"]')

  expect(skipLink?.textContent?.trim()).toBe('Skip to main content')
  expect(document.querySelectorAll('main')).toHaveLength(1)
  expect(document.querySelector('main')?.id).toBe('main-content')
  expect(document.querySelector(`[aria-label="${navigationLabel}"]`)).not.toBeNull()
  expect(document.querySelector('[aria-current="page"]')).not.toBeNull()
}

test('React shells render consumer content in place of the example', () => {
  const content = createElement('p', { id: 'consumer-content' }, 'Quarterly plan')

  for (const Shell of [DashboardShell, DocsShell, MarketingShell]) {
    document.body.innerHTML = renderToStaticMarkup(createElement(Shell, { title: 'Roadmap' }, content))
    expect(document.querySelector('main #consumer-content')?.textContent).toBe('Quarterly plan')
    expect(document.body.textContent).not.toContain('Nothing here yet')
  }
})

test('the React dashboard shell renders its navigation once in a collapsible sidebar', () => {
  document.body.innerHTML = renderToStaticMarkup(createElement(DashboardShell))
  expectFrame('Workspace')
  expect(document.querySelector('h1')?.textContent).toBe('Overview')
  expect(document.body.textContent).toContain('Nothing here yet')

  const trigger = [...document.querySelectorAll('button[data-slot="sidebar-trigger"][data-action="toggle"]')].find(
    button => button.textContent === 'Open navigation'
  )
  const sidebarId = trigger?.getAttribute('aria-controls') ?? ''
  const sidebar = document.getElementById(sidebarId)

  expect(sidebarId).not.toBe('')
  expect(sidebar?.getAttribute('popover')).toBe('auto')
  expect(sidebar?.querySelector('nav[aria-label="Workspace"]')).not.toBeNull()
  expect(sidebar?.querySelector(`button[data-action="close"][aria-controls="${sidebarId}"]`)).not.toBeNull()
  expect(document.querySelectorAll('nav[aria-label="Workspace"]')).toHaveLength(1)
  expect(document.querySelector('dialog')).toBeNull()
})

test('the React docs shell renders its grouped navigation once in a collapsible sidebar', () => {
  document.body.innerHTML = renderToStaticMarkup(createElement(DocsShell))

  const trigger = [...document.querySelectorAll('button[data-slot="sidebar-trigger"][data-action="toggle"]')].find(
    button => button.textContent?.trim() === 'Browse documentation'
  )
  const sidebarId = trigger?.getAttribute('aria-controls') ?? ''
  const sidebar = document.getElementById(sidebarId)

  expect(sidebarId).not.toBe('')
  expect(sidebar?.getAttribute('popover')).toBe('auto')
  expect(sidebar?.querySelector('nav[aria-label="Documentation"]')).not.toBeNull()
  expect(sidebar?.querySelector(`button[data-action="close"][aria-controls="${sidebarId}"]`)).not.toBeNull()
  expect(document.querySelectorAll('nav[aria-label="Documentation"]')).toHaveLength(1)
  expect(document.querySelector('dialog')).toBeNull()
})

test('the React docs shell pairs its outline with the example article sections', () => {
  document.body.innerHTML = renderToStaticMarkup(createElement(DocsShell))
  expectFrame('Documentation')

  const outline = document.querySelector('nav[aria-label="On this page"]')
  const targets = [...(outline?.querySelectorAll('a[href^="#"]') ?? [])].map(link => link.getAttribute('href'))

  expect(targets.length).toBeGreaterThan(0)
  for (const target of targets) {
    expect(document.querySelector(`main ${target ?? ''}`)).not.toBeNull()
  }
})

test('the React marketing shell wraps pages in a site header and footer', () => {
  document.body.innerHTML = renderToStaticMarkup(createElement(MarketingShell))
  expectFrame('Footer')
  expect(document.body.textContent).toContain('Get started')
  expect(document.querySelectorAll('header, footer').length).toBeGreaterThanOrEqual(2)
})

test.each([
  ['dashboard-shell', 'Workspace'],
  ['docs-shell', 'Documentation'],
  ['marketing-shell', 'Footer']
])('the Elements %s keeps its landmarks and skip link', async (name, navigationLabel) => {
  document.body.innerHTML = await elementsMarkup(name)
  expectFrame(navigationLabel)
})
