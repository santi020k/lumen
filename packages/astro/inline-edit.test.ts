import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

import type { LumenInlineEditChangeDetail } from '@santi020k/lumen-core'
import { experimental_AstroContainer as AstroContainer } from 'astro/container'
import { afterAll, afterEach, beforeAll, describe, expect, test as it, vi } from 'vitest'

import { cleanupInlineEdits, initInlineEdits } from './runtime/features/inline-edit.js'
import { runtimeFeatures } from './runtime/features.js'

type AstroComponent = Parameters<AstroContainer['renderToString']>[0]

interface CompilerModule {
  transform: (source: string, options: Record<string, unknown>) => { code: string }
}

interface JsdomWindow {
  document: Document
  HTMLButtonElement: typeof HTMLButtonElement
  HTMLElement: typeof HTMLElement
  HTMLInputElement: typeof HTMLInputElement
  HTMLLabelElement: typeof HTMLLabelElement
  HTMLTextAreaElement: typeof HTMLTextAreaElement
  KeyboardEvent: typeof KeyboardEvent
}

interface JsdomModule {
  JSDOM: new (html: string) => { window: JsdomWindow }
}

const isCompilerModule = (value: unknown): value is CompilerModule =>
  typeof value === 'object' && value !== null && typeof Reflect.get(value, 'transform') === 'function'

const isJsdomModule = (value: unknown): value is JsdomModule =>
  typeof value === 'object' && value !== null && typeof Reflect.get(value, 'JSDOM') === 'function'

const isAstroComponent = (value: unknown): value is AstroComponent =>
  typeof value === 'function' && Reflect.get(value, 'isAstroComponentFactory') === true

const isChangeEvent = (event: Event): event is CustomEvent<LumenInlineEditChangeDetail> =>
  event.type === 'ui:inline-edit-change' && 'detail' in event

const astroRequire = createRequire(createRequire(import.meta.url).resolve('astro/package.json'))
const jsdom: unknown = createRequire(import.meta.url)('jsdom')

if (!isJsdomModule(jsdom)) throw new Error('Expected jsdom to export JSDOM.')

const renderIdUrl = pathToFileURL(new URL('./internal/render-id.ts', import.meta.url).pathname).href
// Field imports FieldError and Label, so they compile first.
const dependencies = ['Button', 'FieldError', 'Input', 'Label', 'Field', 'Textarea'] as const

let directory: string
let container: AstroContainer
let InlineEdit: AstroComponent

/** Compiles a component next to its compiled siblings; stylesheets don't affect markup. */
const compile = async (compiler: CompilerModule, name: string): Promise<AstroComponent> => {
  const filename = new URL(`./components/${name}.astro`, import.meta.url).pathname
  const { code } = compiler.transform(await readFile(filename, 'utf8'), {
    compact: false,
    filename,
    internalURL: astroRequire.resolve('@astrojs/runtime/compiler-runtime'),
    resolvePath: (specifier: string) => specifier
  })
  const path = join(directory, `${name}.ts`)

  await writeFile(
    path,
    code
      .replaceAll(/^import ['"][^'"]+\.css['"];?$/gmu, '')
      .replaceAll(/\bfrom\s+(['"])\.\/([A-Za-z]+)\.astro\1/gu, "from './$2.ts'")
      .replaceAll(/\bfrom\s+(['"])\.\.\/internal\/render-id\1/gu, `from '${renderIdUrl}'`)
  )

  const compiled: unknown = await import(pathToFileURL(path).href)
  const component: unknown =
    typeof compiled === 'object' && compiled !== null ? Reflect.get(compiled, 'default') : undefined

  if (!isAstroComponent(component)) throw new Error(`Expected ${name} to compile to an Astro component.`)

  return component
}

beforeAll(async () => {
  const compiler: unknown = await import(pathToFileURL(astroRequire.resolve('@astrojs/compiler-rs')).href)

  if (!isCompilerModule(compiler)) throw new Error('Expected the Astro compiler to export transform.')

  directory = await mkdtemp(join(tmpdir(), 'lumen-inline-edit-'))

  for (const name of dependencies) await compile(compiler, name)

  InlineEdit = await compile(compiler, 'InlineEdit')

  container = await AstroContainer.create()
})

afterAll(async () => {
  await rm(directory, { force: true, recursive: true })
})

afterEach(() => {
  cleanupInlineEdits()

  vi.unstubAllGlobals()
})

const render = async (props: Record<string, unknown>) => {
  const html = await container.renderToString(InlineEdit, { props })
  const { window } = new jsdom.JSDOM(`<!doctype html><body><button id="outside">Outside</button>${html}</body>`)
  const { document } = window
  const part = <T extends Element>(selector: string, type: abstract new () => T): T => {
    const element = document.querySelector(selector)

    if (!(element instanceof type)) throw new Error(`Expected InlineEdit part ${selector}`)

    return element
  }
  const control = document.querySelector('[data-slot="inline-edit-control"]')

  if (!(control instanceof window.HTMLInputElement || control instanceof window.HTMLTextAreaElement)) {
    throw new Error('Expected InlineEdit part [data-slot="inline-edit-control"]')
  }

  return {
    control,
    document,
    editor: part('[data-slot="inline-edit-editor"]', window.HTMLElement),
    error: part('[data-slot="inline-edit-error"]', window.HTMLElement),
    label: part('[data-slot="inline-edit-label"]', window.HTMLLabelElement),
    root: part('[data-ui-inline-edit]', window.HTMLElement),
    status: part('[data-slot="inline-edit-status"]', window.HTMLElement),
    trigger: part('[data-slot="inline-edit-trigger"]', window.HTMLButtonElement),
    value: part('[data-slot="inline-edit-value"]', window.HTMLElement),
    window
  }
}

describe('InlineEdit markup', () => {
  it('renders the value as text with Edit and the editor hidden until the runtime runs', async () => {
    const { control, editor, error, label, root, status, trigger, value } = await render({
      id: 'project',
      label: 'Project name',
      maxLength: 80,
      name: 'projectName',
      pattern: '[A-Z].*',
      required: true,
      value: 'Atlas'
    })

    expect(root.className).toBe('ui-inline-edit')
    expect(root.id).toBe('project')
    expect(root.dataset.slot).toBe('inline-edit')
    expect(root.dataset.state).toBe('reading')
    expect(root.getAttribute('data-ui-inline-edit-saved-label')).toBe('{label} saved.')
    expect(value.localName).toBe('span')
    expect(value.className).toBe('ui-inline-edit__value')
    expect(value.textContent).toBe('Atlas')
    expect(value.hasAttribute('data-empty')).toBe(false)
    expect(trigger.hidden).toBe(true)
    expect(trigger.type).toBe('button')
    expect(trigger.className).toBe('ui-button ui-button--outline ui-button--sm ui-inline-edit__trigger')
    expect(trigger.textContent.trim()).toBe('Edit Project name')
    expect(editor.hidden).toBe(true)
    expect(editor.classList.contains('ui-field')).toBe(true)
    expect(editor.classList.contains('ui-inline-edit__editor')).toBe(true)
    expect(label.className).toBe('ui-label')
    expect(label.htmlFor).toBe('project-control')
    expect(label.textContent).toBe('Project name')
    expect(control.localName).toBe('input')
    expect(control.className).toBe('ui-input')
    expect(control.id).toBe('project-control')
    expect(control.name).toBe('projectName')
    expect(control.value).toBe('Atlas')
    expect(control.required).toBe(true)
    expect(control.maxLength).toBe(80)
    expect(control.getAttribute('pattern')).toBe('[A-Z].*')
    expect(control.getAttribute('aria-describedby')).toBe('project-error')
    expect(error.id).toBe('project-error')
    expect(error.hidden).toBe(true)
    expect(error.classList.contains('ui-field-error')).toBe(true)
    expect(status.getAttribute('role')).toBe('status')
    expect(status.getAttribute('aria-live')).toBe('polite')
    expect(status.className).toBe('ui-sr-only')
  })

  it('edits multiline values in a Textarea without a pattern', async () => {
    const { control } = await render({
      label: 'Description',
      multiline: true,
      pattern: '.*',
      value: 'First line\nSecond line'
    })

    expect(control.localName).toBe('textarea')
    expect(control.className).toBe('ui-textarea')
    expect(control.value).toBe('First line\nSecond line')
    expect(control.hasAttribute('pattern')).toBe(false)
  })

  it('renders a heading level and a muted placeholder for an empty value', async () => {
    const { value } = await render({ headingLevel: 3, label: 'Title', placeholder: 'Add a title' })

    expect(value.localName).toBe('h3')
    expect(value.textContent).toBe('Add a title')
    expect(value.hasAttribute('data-empty')).toBe(true)
  })

  it('applies label overrides and passes root attributes through', async () => {
    const { editor, root, trigger } = await render({
      class: 'ticket-name',
      'data-ui-owner': 'editable-ticket',
      label: 'Event name',
      labels: { cancel: 'Discard', edit: 'Rename {label}', save: 'Keep', saved: 'Event renamed.' },
      value: 'Type After Dark'
    })

    expect(root.classList.contains('ticket-name')).toBe(true)
    expect(root.dataset.uiOwner).toBe('editable-ticket')
    expect(root.getAttribute('data-ui-inline-edit-saved-label')).toBe('Event renamed.')
    expect(trigger.textContent.trim()).toBe('Rename Event name')
    expect(editor.textContent).toContain('Keep')
    expect(editor.textContent).toContain('Discard')
  })

  it('gives every instance without an id its own control and error ids', async () => {
    const first = await render({ label: 'First' })
    const second = await render({ label: 'Second' })

    expect(first.control.id).toMatch(/^ui-inline-edit-\d+-control$/u)
    expect(second.control.id).toMatch(/^ui-inline-edit-\d+-control$/u)
    expect(first.control.getAttribute('aria-describedby')).toBe(first.error.id)
  })
})

/**
 * Each render gets its own JSDOM realm, which rejects listener signals from Node's AbortController.
 * A browser runs the runtime in the page's realm, so give it this document's AbortController.
 */
const enhance = (document: Document): void => {
  const view = document.defaultView

  if (!view) throw new Error('Expected the rendered document to have a window.')

  vi.stubGlobal('AbortController', view.AbortController)

  initInlineEdits(document)
}

describe('InlineEdit runtime', () => {
  it('registers a lazy runtime feature for rendered roots', () => {
    expect(runtimeFeatures.find(feature => feature.name === 'inline-edit')?.selector).toBe('[data-ui-inline-edit]')
  })

  it('enhances rendered markup once, saves with Enter and announces the change', async () => {
    const { control, document, root, status, trigger, value, window } = await render({
      label: 'Project name',
      name: 'projectName',
      required: true,
      value: 'Atlas'
    })
    const changes: LumenInlineEditChangeDetail[] = []

    root.addEventListener('ui:inline-edit-change', event => {
      if (isChangeEvent(event)) changes.push(event.detail)
    })

    enhance(document)
    enhance(document)

    expect(trigger.hidden).toBe(false)

    trigger.click()

    expect(document.activeElement).toBe(control)

    control.value = '  Borealis '
    control.dispatchEvent(new window.KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Enter' }))

    expect(changes).toHaveLength(1)
    expect(changes[0]?.value).toBe('Borealis')
    expect(changes[0]?.previousValue).toBe('Atlas')
    expect(changes[0]?.name).toBe('projectName')
    expect(value.textContent).toBe('Borealis')
    expect(document.activeElement).toBe(trigger)
    expect(status.textContent).toBe('Project name saved.')
  })

  it('cancels with Escape and keeps invalid values in the editor', async () => {
    const { control, document, editor, error, root, trigger, window } = await render({
      'data-error-required': 'Name the project.',
      label: 'Project name',
      required: true,
      value: 'Atlas'
    })

    enhance(document)
    trigger.click()
    control.value = '   '
    control.dispatchEvent(new window.KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Enter' }))

    expect(root.dataset.state).toBe('editing')
    expect(error.hidden).toBe(false)
    expect(error.textContent).toBe('Name the project.')
    expect(document.activeElement).toBe(control)

    control.dispatchEvent(new window.KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Escape' }))

    expect(editor.hidden).toBe(true)
    expect(control.value).toBe('Atlas')
    expect(document.activeElement).toBe(trigger)
  })

  it('skips roots owned by React, Elements, or a host component', async () => {
    const { document, root, trigger } = await render({ 'data-ui-owner': 'editable-ticket', label: 'Venue' })

    enhance(document)

    expect(trigger.hidden).toBe(true)

    root.removeAttribute('data-ui-owner')

    const host = document.createElement('lumen-inline-edit')

    root.replaceWith(host)
    host.append(root)
    enhance(document)

    expect(trigger.hidden).toBe(true)
  })

  it('cleanup restores the no-script view and a later init enhances again', async () => {
    const { control, document, trigger } = await render({ label: 'Project name', value: 'Atlas' })

    enhance(document)
    trigger.click()
    control.value = 'Draft'
    cleanupInlineEdits()

    expect(trigger.hidden).toBe(true)
    expect(control.value).toBe('Atlas')

    enhance(document)

    expect(trigger.hidden).toBe(false)
  })

  it('destroys controllers whose roots left the document', async () => {
    const { document, root, trigger } = await render({ label: 'Project name', value: 'Atlas' })

    enhance(document)
    root.remove()
    enhance(document)

    expect(trigger.hidden).toBe(true)
  })
})
