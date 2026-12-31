// @vitest-environment jsdom

import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { runInNewContext } from 'node:vm'
import * as elements from '@santi020k/lumen-elements'
import { lumenElementDefinitions } from '@santi020k/lumen-elements'
import * as chartElements from '@santi020k/lumen-elements/charts'
import { LumenPhoneInputElement } from '@santi020k/lumen-elements/phone'
import * as reactAdapter from '@santi020k/lumen-react'
import * as reactFormControls from '@santi020k/lumen-react/form-controls'
import { isValidElement, useId } from 'react'
import * as reactJsxRuntime from 'react/jsx-runtime'
import { renderToStaticMarkup } from 'react-dom/server'
import ts from 'typescript'
import { expect, test, vi } from 'vitest'

import { buildSnippets } from './snippets'

test('only uses registered custom elements throughout the Elements catalog examples', () => {
  const testPath = expect.getState().testPath

  if (!testPath) throw new Error('Expected the active Vitest test path')

  const directory = join(dirname(testPath), '../examples')
  const registered = new Set<string>(
    [...lumenElementDefinitions, ...chartElements.lumenChartElementDefinitions].map(([tagName]) => tagName)
  )

  registered.add(LumenPhoneInputElement.config.tagName)
  const unknownTags: string[] = []

  for (const fileName of readdirSync(directory).filter(name => name.endsWith('.astro'))) {
    const source = readFileSync(join(directory, fileName), 'utf8')
    const code = buildSnippets(fileName.slice(0, -6), source)[2]?.code ?? ''

    for (const match of code.matchAll(/<(lumen-[a-z0-9-]+)(?=[\s>])/gu)) {
      const tag = match[1]

      if (tag && !registered.has(tag)) unknownTags.push(`${fileName}: ${tag}`)
    }
  }

  expect(unknownTags).toEqual([])
})

test('connects the copied Elements Toast example through the public controller', () => {
  const code = buildSnippets('Toast', '<lumen-toast-demo />')[2]?.code ?? ''

  expect(code).toContain("import { defineLumenElements, LumenToast } from '@santi020k/lumen-elements'")
  expect(code).toContain("getElementById('show-preview-toast')?.addEventListener('click'")
  expect(code).toContain('LumenToast.create(')
  expect(code).not.toContain('lumen-toast-demo')
})

test.each([
  {
    name: 'CalendarHeatmap',
    tagName: 'lumen-calendar-heatmap',
    value: 'Aug 31, 2026',
    label: 'Not available',
    rows: 184
  },
  { name: 'FunnelChart', tagName: 'lumen-funnel-chart', value: '600', label: 'Activated', rows: 3 },
  { name: 'BoxPlot', tagName: 'lumen-box-plot', value: '190 ms', label: 'Median', rows: 2 },
  { name: 'LollipopChart', tagName: 'lumen-lollipop-chart', value: '91', label: 'Score', rows: 3 },
  { name: 'DumbbellChart', tagName: 'lumen-dumbbell-chart', value: '91', label: 'Previous', rows: 3 },
  { name: 'BulletChart', tagName: 'lumen-bullet-chart', value: '86%', label: 'Goal', rows: 5 }
])('copied $name example renders its data and units', async ({ name, tagName, value, label, rows }) => {
  const testPath = expect.getState().testPath

  if (!testPath) throw new Error('Expected the active Vitest test path')

  const source = readFileSync(join(dirname(testPath), `../examples/${name}.astro`), 'utf8')
  const code = buildSnippets(name, source)[2]?.code ?? ''
  const template = document.createElement('template')

  template.innerHTML = code

  const scripts = [...template.content.querySelectorAll('script')]

  expect(scripts.length).toBeGreaterThan(0)

  const scriptSources = scripts.map(script => script.textContent)

  for (const script of scripts) script.remove()

  document.body.replaceChildren(template.content)

  for (const scriptSource of scriptSources) runExampleModule(scriptSource)

  // defineLumenElements loads chart elements on demand; the chart entry defines them at once.
  await customElements.whenDefined(tagName)

  expect(document.body.querySelector('.ui-chart__empty')).toBeNull()
  expect(document.body.textContent).toContain(value)
  expect(document.body.textContent).toContain(label)
  expect(document.body.querySelectorAll('tbody tr')).toHaveLength(rows)
  document.body.replaceChildren()
})

const runExampleModule = (source: string): Record<string, unknown> => {
  const exports: Record<string, unknown> = {}
  const javascript = ts.transpileModule(source, {
    compilerOptions: {
      jsx: ts.JsxEmit.ReactJSX,
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ESNext
    }
  }).outputText

  runInNewContext(javascript, {
    document,
    exports,
    HTMLElement,
    require: (specifier: string): unknown => {
      if (specifier === '@santi020k/lumen-elements' || specifier === '@santi020k/lumen-elements/define') return elements

      if (specifier === '@santi020k/lumen-elements/charts') return chartElements

      if (specifier === '@santi020k/lumen-react') return reactAdapter

      if (specifier === '@santi020k/lumen-react/form-controls') return reactFormControls

      if (specifier === 'react') return { useId }
      if (specifier === 'react/jsx-runtime') return reactJsxRuntime

      // The installed recipes import CSS for the browser. These cases exercise their DOM.
      if (specifier.endsWith('.css')) return {}

      throw new Error(`Unexpected import in example: ${specifier}`)
    }
  })

  return exports
}

const tableRows = (root: ParentNode): string[][] =>
  [...root.querySelectorAll('table tbody tr')].map(row =>
    [...row.querySelectorAll('th, td')].map(cell => cell.textContent.trim().replaceAll(/\s+/gu, ' '))
  )

const isExampleFunction = (value: unknown): value is () => unknown => typeof value === 'function'

const renderReactExample = (code: string): DocumentFragment => {
  const Example = runExampleModule(code).Example

  if (!isExampleFunction(Example)) throw new Error('Missing React example')

  const result = Example()

  if (!isValidElement(result)) throw new Error('Invalid React example')

  const template = document.createElement('template')

  template.innerHTML = renderToStaticMarkup(result)

  return template.content
}

const renderElementsExample = (code: string): HTMLElement => {
  const template = document.createElement('template')

  template.innerHTML = code

  const scripts = [...template.content.querySelectorAll('script')]
  const scriptSources = scripts.map(script => script.textContent)

  for (const script of scripts) script.remove()

  document.body.replaceChildren(template.content)

  for (const script of scriptSources) runExampleModule(script)

  return document.body
}

/** The custom element tag of a chart component, such as `lumen-bar-chart` for `BarChart`. */
const chartTagName = (name: string): string => `lumen-${name.replaceAll(/([a-z])([A-Z])/gu, '$1-$2').toLowerCase()}`

const renderChartExamples = async (name: string) => {
  const testPath = expect.getState().testPath

  if (!testPath) throw new Error('Expected the active Vitest test path')

  const source = readFileSync(join(dirname(testPath), `../examples/${name}.astro`), 'utf8')
  const snippets = buildSnippets(name, source)
  const preview = renderReactExample(snippets[1]?.code ?? '')
  const copied = renderElementsExample(snippets[2]?.code ?? '')

  // defineLumenElements loads chart elements on demand.
  await customElements.whenDefined(chartTagName(name))

  return { copied, preview }
}

const getChart = (root: ParentNode): Element => {
  const chart = root.querySelector('.ui-chart, .ui-sparkline')

  if (!chart) throw new Error('Expected a rendered chart')

  return chart
}

const textAt = (root: ParentNode, selector: string): string | undefined =>
  root.querySelector(selector)?.textContent.trim()

test.each([
  'BarChart',
  'BoxPlot',
  'BulletChart',
  'CalendarHeatmap',
  'ComboChart',
  'DumbbellChart',
  'FunnelChart',
  'Heatmap',
  'Histogram',
  'LineChart',
  'LollipopChart',
  'PieChart',
  'RangeChart',
  'ScatterChart',
  'Sparkline',
  'WaterfallChart'
])('copied %s Elements data matches its source-derived React preview', async name => {
  const { copied, preview } = await renderChartExamples(name)

  expect(copied.querySelector('.ui-chart__empty')).toBeNull()
  expect(tableRows(copied)).toEqual(tableRows(preview))

  const expectedChart = getChart(preview)
  const copiedChart = getChart(copied)

  expect(copiedChart.getAttribute('aria-label')).toBe(expectedChart.getAttribute('aria-label'))

  for (const selector of ['.ui-chart__heading h3', '.ui-chart__heading p', 'figcaption']) {
    expect(textAt(copiedChart, selector)).toBe(textAt(expectedChart, selector))
  }

  document.body.replaceChildren()
})

test('copied Sparkline preserves the line geometry and accompanying statistic', async () => {
  const { copied, preview } = await renderChartExamples('Sparkline')
  const copiedPath = getChart(copied).querySelector('path')
  const expectedPath = getChart(preview).querySelector('path')

  expect(copiedPath).not.toBeNull()
  expect(copiedPath?.getAttribute('d')).toBe(expectedPath?.getAttribute('d'))
  for (const selector of ['.ui-stat-label', '.ui-stat-value', '.ui-stat-description', '.ui-stat-trend']) {
    expect(textAt(copied, selector)).toBe(textAt(preview, selector))
  }
  document.body.replaceChildren()
})

test.each([
  { name: 'ComboChart', markers: 8 },
  { name: 'RangeChart', markers: 0 }
])('copied $name shows the same readable axes across adapters', async ({ name, markers }) => {
  const { copied, preview } = await renderChartExamples(name)

  for (const selector of ['.ui-chart__grid text', '.ui-chart__axis-labels text']) {
    const expected = [...preview.querySelectorAll(selector)].map(node => node.textContent)

    expect(expected.length).toBeGreaterThan(2)
    expect([...copied.querySelectorAll(selector)].map(node => node.textContent)).toEqual(expected)
  }

  expect(copied.querySelectorAll('.ui-line-chart__point')).toHaveLength(markers)
  expect(preview.querySelectorAll('.ui-line-chart__point')).toHaveLength(markers)

  document.body.replaceChildren()
})

const renderWebExamples = (name: string) => {
  const testPath = expect.getState().testPath

  if (!testPath) throw new Error('Expected the active Vitest test path')

  const source = readFileSync(join(dirname(testPath), `../examples/${name}.astro`), 'utf8')
  const snippets = buildSnippets(name, source)

  return {
    copied: renderElementsExample(snippets[2]?.code ?? ''),
    preview: renderReactExample(snippets[1]?.code ?? '')
  }
}

const templates = join(import.meta.dirname, '../../../../packages/lumen/templates')
const feedbackRecipe = (target: 'elements' | 'react', extension: string) =>
  readFileSync(join(templates, target, `support-feedback/src/lumen/support-feedback.${extension}`), 'utf8')

const isFeedbackHandler = (
  value: unknown
): value is (form: HTMLFormElement, message: string, error: string) => boolean => typeof value === 'function'

const draft = 'Please keep <this> & my edits'
const rejection = 'No se pudo enviar <ahora>.'

const expectRejectedDraft = (root: ParentNode) => {
  const form = root.querySelector('form')
  const field = form?.querySelector('textarea')
  if (!form || !field) throw new Error('Missing feedback form')

  const error = root.querySelector('[data-ui-field-error]')
  expect(error?.textContent).toBe(rejection)
  expect(error?.hasAttribute('hidden')).toBe(false)
  expect(field.getAttribute('aria-describedby')?.split(' ')).toContain(error?.id)
  expect(field.getAttribute('aria-invalid')).toBe('true')
  expect(field.value).toBe(draft)
  expect(field.required).toBe(true)
  expect(field.maxLength).toBe(2000)
  expect(form.method).toBe('post')
  expect(new FormData(form).getAll('message')).toEqual([draft])

  field.value = 'Updated draft'
  field.dispatchEvent(new Event('input', { bubbles: true }))
  expect(new FormData(form).getAll('message')).toEqual(['Updated draft'])
  return error
}

test('the React feedback recipe preserves a rejected message for the next POST', () => {
  const preview = renderReactExample(`${feedbackRecipe('react', 'tsx')}
    export const Example = () => <SupportFeedback
      action="/support/feedback" message={${JSON.stringify(draft)}} error={${JSON.stringify(rejection)}} />
  `)
  expect(preview.querySelector('form')?.getAttribute('action')).toBe('/support/feedback')
  expectRejectedDraft(preview)
})

test('the Elements feedback recipe clears rejection on edit and ignores a stale response', () => {
  const { showFeedbackError } = runExampleModule(feedbackRecipe('elements', 'ts'))
  if (!isFeedbackHandler(showFeedbackError)) throw new Error('Missing feedback handler')

  try {
    document.body.innerHTML = feedbackRecipe('elements', 'html')
    const form = document.querySelector('form')
    const field = form?.querySelector('textarea')
    if (!form || !field) throw new Error('Missing feedback form')
    field.value = draft
    field.dispatchEvent(new Event('input', { bubbles: true }))
    expect(showFeedbackError(form, draft, rejection)).toBe(true)
    expect(document.activeElement).toBe(field)
    const error = expectRejectedDraft(document)
    expect(error?.hasAttribute('hidden')).toBe(true)
    expect(error?.textContent).toBe('')
    expect(field.hasAttribute('aria-invalid')).toBe(false)
    expect(showFeedbackError(form, draft, rejection)).toBe(false)
    expect(field.value).toBe('Updated draft')
    expect(error?.hasAttribute('hidden')).toBe(true)
  } finally {
    document.body.replaceChildren()
  }
})

test('copied SectionHeader examples keep the heading, help button and action in React and Elements', () => {
  const { copied, preview } = renderWebExamples('SectionHeader')

  for (const root of [preview, copied]) {
    const actions = root.querySelector('[data-slot="section-header"] > [data-slot="section-header-actions"]')
    expect(root.querySelector('h3[data-slot="section-header-title"]')?.textContent).toBe('Members (12)')
    expect(root.querySelector('[data-slot="section-header-help"] button')?.textContent).toBe('How access works')
    expect(actions?.textContent.trim()).toBe('Invite')
  }

  document.body.replaceChildren()
})

test('copied SectionHeaderInline examples render inline help in React and Elements', () => {
  const { copied, preview } = renderWebExamples('SectionHeaderInline')

  for (const root of [preview, copied]) {
    expect(root.querySelector('h3[data-slot="section-header-title"]')?.textContent).toBe('Permissions')
    expect(root.querySelector('[data-slot="section-header-help"] details summary')?.textContent).toBe(
      'Who can change access?'
    )
    expect(root.querySelector('[data-slot="section-header-help"] details p')?.textContent).toBe(
      'Only project owners can change who has access.'
    )
  }

  document.body.replaceChildren()
})

const titleTexts = (root: ParentNode): string[] =>
  [...root.querySelectorAll('tbody .ui-table__cell--title')].map(cell =>
    [...cell.childNodes]
      .filter(node => !(node instanceof Element && node.classList.contains('ui-table__narrow')))
      .map(node => node.textContent)
      .join('')
      .trim()
  )

test('copied DataTable keeps the condensed columns and secondary values in React and Elements', () => {
  const { copied, preview } = renderWebExamples('DataTable')
  const packages = ['@santi020k/lumen-astro', '@santi020k/lumen-react', '@santi020k/lumen-elements']

  for (const root of [preview, copied]) {
    expect(root.querySelector('.ui-data-table')?.classList.contains('ui-table-wrap--condensed')).toBe(true)
    expect(titleTexts(root).map(text => packages.find(name => text.includes(name)))).toEqual(packages)
    expect(root.querySelectorAll('thead .ui-table__cell--secondary')).toHaveLength(1)
    expect([...root.querySelectorAll('tbody .ui-table__narrow')].map(meta => meta.textContent.trim())).toEqual([
      'Astro',
      'React',
      'Custom elements'
    ])
  }

  document.body.replaceChildren()
})

test('copied DataTable loading and empty states match across React and Elements', async () => {
  const { copied, preview } = renderWebExamples('DataTableStates')
  // Elements connects the empty live region before announcing the current loading state.
  const status = copied.querySelector('.ui-data-table [role="status"]')

  expect(status?.textContent).toBe('')
  await vi.waitFor(() => {
    expect(status?.textContent).toBe('Loading invoices')
  })
  expect(copied.querySelector('.ui-data-table [role="status"]')).toBe(status)

  for (const root of [preview, copied]) {
    const [loading, empty] = [...root.querySelectorAll('.ui-data-table')]

    expect(loading?.querySelector('table')?.getAttribute('aria-busy')).toBe('true')
    expect(loading?.querySelector('[role="status"]')?.closest('[aria-busy="true"]')).toBeNull()
    expect(loading?.querySelector('[role="status"]')?.textContent).toBe('Loading invoices')
    expect(loading?.querySelectorAll('tbody[aria-hidden="true"] .ui-table__skeleton-row')).toHaveLength(3)
    expect(empty?.querySelector('table')?.hasAttribute('aria-busy')).toBe(false)
    expect(empty?.querySelector('tbody .ui-table__empty')?.textContent.trim()).toBe('No invoices match these filters.')
    expect(empty?.querySelector('tbody .ui-table__empty')?.getAttribute('colspan')).toBe('3')
  }

  document.body.replaceChildren()
})

const cellMarkup = (root: ParentNode): string[] =>
  [...root.querySelectorAll('td, th')].map(cell =>
    [
      cell.tagName,
      cell.getAttribute('class') ?? '',
      cell.getAttribute('data-numeric') ?? '',
      cell.getAttribute('scope') ?? '',
      cell.querySelector(':scope > .ui-table__label')?.textContent ?? ''
    ].join('|')
  )

test.each(['Table', 'TableCondensed'])('copied %s writes the same native cells in React and Elements', name => {
  const { copied, preview } = renderWebExamples(name)
  const expected = cellMarkup(preview)

  expect(expected.some(cell => cell.includes('ui-table__cell--'))).toBe(true)
  expect(cellMarkup(copied)).toEqual(expected)
  expect(copied.querySelector('TableCell, tablecell')).toBeNull()

  document.body.replaceChildren()
})
