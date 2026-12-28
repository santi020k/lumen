import { createHash } from 'node:crypto'
import * as fs from 'node:fs'

import { describe, expect, test as it } from 'vitest'

import { readExampleIcons } from './batch-icons.js'
import { componentsOutputSchema, nativeComponentsOutputSchema, webComponentOutputSchema } from './contracts.js'
import { type LumenData, loadLumenData } from './data.js'
import {
  diagnose,
  diffCatalog,
  getCatalogManifest,
  getComponent,
  getComponents,
  getMeta,
  getNativeComponent,
  getNativeComponents,
  getRecipe,
  getRules,
  getTokens,
  listComponents,
  listNativeComponents,
  maxBatchCharacters,
  maxBatchComponents,
  maxWebBatchCharacters,
  resolveComponent,
  resolveNativeComponent,
  resolveRecipe,
  search
} from './tools.js'

const webComponentFramework = (result: ReturnType<typeof getComponent>) => {
  const parsed = webComponentOutputSchema.parse(result.data)

  if (!parsed.found) throw new Error(parsed.message)

  return parsed.component.framework
}

const listedEntries = (result: ReturnType<typeof listComponents>) =>
  result.data.detail === 'descriptions' ? result.data.categories.flatMap(group => group.components) : []

const listedNames = (result: ReturnType<typeof listComponents>): string[] =>
  result.data.detail === 'descriptions'
    ? listedEntries(result).map(entry => entry.name)
    : result.data.categories.flatMap(group => group.names)

const nativeEntries = (result: ReturnType<typeof listNativeComponents>) =>
  result.data.detail === 'descriptions' ? result.data.categories.flatMap(group => group.components) : []

const nativeNames = (result: ReturnType<typeof listNativeComponents>): string[] =>
  result.data.detail === 'descriptions'
    ? nativeEntries(result).map(entry => entry.name)
    : result.data.categories.flatMap(group => group.names)

describe('lumen-mcp data snapshot', () => {
  it('bundles components, tokens, and rules', () => {
    const data = loadLumenData()

    expect(data.components.length).toBeGreaterThan(50)
    expect(data.meta.componentCount).toBe(data.components.length)
    expect(data.meta.nativeComponentCount).toBe(data.nativeComponents.length)
    expect(data.nativeComponents.length).toBeGreaterThan(20)
    expect(data.meta.catalogHash).toMatch(/^[a-f0-9]{64}$/)
    expect(data.meta.schemaVersion).toBeGreaterThanOrEqual(2)
    expect(data.meta.serverVersion).toMatch(/^\d+\.\d+\.\d+/)
    expect(data.tokens.semantic).toContain('brand')
    expect(data.tokens.chart.series1).toBeDefined()
    expect(data.rules.length).toBeGreaterThan(0)
    expect(data.releaseManifest.release.version).toMatch(/^\d+\.\d+\.\d+/)
    expect(data.releaseManifest.release.compose.artifacts).toContain('com.santi020k:lumen-compose')
  })

  it('bundles rich metadata and real framework contracts', () => {
    const data = loadLumenData()
    const dateRangePicker = resolveComponent('DateRangePicker', data)

    expect(dateRangePicker).toMatchObject({
      category: 'Forms',
      collections: ['Dates and time']
    })
    expect(dateRangePicker?.dependencies).toEqual(expect.arrayContaining(['DatePicker']))
    expect(dateRangePicker?.description).toMatch(/date range|start and end date/i)
    expect(dateRangePicker?.apiReference).not.toHaveLength(0)
    expect(dateRangePicker?.frameworkDetails.astro.source).toContain('interface Props')
    expect(dateRangePicker?.frameworkDetails.react.source).toContain('DateRangePickerProps')
    expect(dateRangePicker?.frameworkDetails.elements).toMatchObject({
      available: true,
      registration: 'defineLumenElements()',
      tagName: 'lumen-date-range-picker'
    })
    const missing = data.components.flatMap(component =>
      Object.entries(component.frameworkDetails)
        .filter(([, framework]) => !framework.available)
        .map(([framework]) => `${framework}: ${component.name}`)
    )
    expect(missing).toEqual([])
    const banner = resolveComponent('Banner', data)?.frameworkDetails
    expect(banner?.react.props.map(prop => prop.name)).toContain('sticky')
    expect(banner?.elements.attributes).toContain('sticky')
  })

  it('discovers Elements ButtonLink and preserves its native anchor child contract', () => {
    const component = resolveComponent('ButtonLink', loadLumenData())
    const elements = component?.frameworkDetails.elements

    expect(elements?.available).toBe(true)
    expect(elements?.source).toContain('lumenButtonLinkElementConfig')
    expect(elements?.attributes).toEqual(expect.arrayContaining(['shape', 'variant']))
    expect(elements?.attributes).not.toContain('href')
    expect(elements?.attributes).not.toContain('showArrow')
    expect(elements?.attributes).not.toContain('newTab')
    expect(elements?.example).toBe(
      '<lumen-button-link variant="primary"><a href="/docs">Read the docs</a></lumen-button-link>'
    )
  })

  it('discovers granular Elements and React modules for form and search dialogs', () => {
    const data = loadLumenData()
    const dialogForm = resolveComponent('DialogForm', data)?.frameworkDetails.elements
    const inlineEdit = resolveComponent('InlineEdit', data)?.frameworkDetails
    const searchDialog = resolveComponent('SearchDialog', data)?.frameworkDetails
    const trigger = resolveComponent('SearchDialogTrigger', data)?.frameworkDetails

    expect(dialogForm?.source).toContain('lumenDialogFormElementConfig')
    expect(dialogForm?.attributes).toContain('failure-message')
    expect(dialogForm?.example).toMatch(
      /<lumen-dialog-form failure-message="[^"]+">\s*<form data-ui-form[\s\S]*<\/form>\s*<\/lumen-dialog-form>/u
    )
    expect(inlineEdit?.react.source).toContain('InlineEditProps')
    expect(inlineEdit?.elements.source).toContain('lumenInlineEditElementConfig')
    expect(inlineEdit?.elements.example).toContain('maxlength="80"')
    expect(searchDialog?.react.source).toContain('SearchDialogProps')
    const searchProps = searchDialog?.astro.props.map(prop => prop.name)
    expect(searchProps).toContain('labels')
    expect(searchProps).not.toContain('emptyCommands')
    expect(searchDialog?.elements.source).toContain('lumenSearchDialogElementConfig')
    expect(trigger?.react.props.map(prop => prop.name)).toEqual(expect.arrayContaining(['fallbackHref', 'target']))
    expect(trigger?.react.example).toContain('actions={<SearchDialogTrigger fallbackHref="/search/"')
    expect(trigger?.elements.attributes).toEqual(expect.arrayContaining(['href', 'label', 'target']))

    // Elements take a hyphenated attribute or an authored <a href> child, never a React prop name.
    for (const example of [dialogForm?.example, inlineEdit?.elements.example, searchDialog?.elements.example]) {
      expect(example).not.toMatch(/\s(?:failureMessage|maxLength|fallbackHref)=/u)
    }
    expect(trigger?.elements.example).toContain(
      '<lumen-search-dialog-trigger target="site-search"><a href="/search/">Search</a></lumen-search-dialog-trigger>'
    )
    expect(trigger?.elements.example).not.toContain('fallbackHref')
  })

  it('discovers attachment previews from their dedicated React module', () => {
    const preview = resolveComponent('AttachmentPreview', loadLumenData())

    expect(preview?.frameworkDetails.react.available).toBe(true)
    expect(preview?.frameworkDetails.react.source).toContain('AttachmentPreviewProps')
    expect(preview?.frameworkDetails.react.example).toContain('actions={<Button')
    expect(preview?.frameworkDetails.react.example).not.toContain('slot=')
    expect(preview?.frameworkDetails.react.props).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: 'onStateChange' }),
        expect.objectContaining({ name: 'retryKey' })
      ])
    )
  })

  it('passes named React content as props instead of slot attributes', () => {
    const slotted = loadLumenData()
      .components.filter(
        component =>
          component.frameworkDetails.react.available && /\sslot="/u.test(component.frameworkDetails.react.example ?? '')
      )
      .map(component => component.name)
    const header = resolveComponent('AppHeader', loadLumenData())?.frameworkDetails.react.example

    expect(slotted).toEqual([])
    expect(header).toContain('leading={<SidebarTrigger')
    expect(header).toContain('actions={<Button>Invite</Button>}')
  })

  it('shows the React Select component with a label rather than a hand-built hook', () => {
    const select = getComponents({ framework: 'react', names: ['Select'] })

    expect(select.text).toContain('<Label htmlFor="country">Country</Label>')
    expect(select.text).toContain('<Select id="country"')
    expect(select.text).not.toContain('select.triggerProps')
    expect(select.text).toContain('the enhanced trigger and list reuse that name')
  })

  it('shortens batch hook descriptions without losing options or the full component guidance', () => {
    const batch = getComponents({ framework: 'react', names: ['Select', 'Drawer'] }, undefined, { structured: true })
    const [select, drawer] = batch.data.components
    const single = getComponent({ detail: 'usage', framework: 'react', name: 'Select' })
    const options = webComponentFramework(single).behavior?.options?.find(row => row.name === 'options')

    expect(batch.data.hooks?.useSelect?.options?.find(row => row.name === 'options')).toEqual({
      ...options,
      description: 'Available options.'
    })
    expect(options?.description).toContain('Strings are converted')
    expect(select?.guidance?.when).toContain('the enhanced trigger and list reuse that name')
    expect(drawer?.guidance?.distinction).toBe(
      'Use Sheet for a secondary detail workflow and Dialog for a centered, blocking task.'
    )
    expect(resolveComponent('Drawer')?.guidance?.distinction).toContain('Sidebar')
  })

  it('wires the React ThemeToggle through useThemeToggle and prints hook defaults', () => {
    const batch = getComponents({ framework: 'react', names: ['ThemeToggle'] })

    expect(batch.data.hooks?.useThemeToggle).toBeDefined()
    expect(batch.text).toContain('onClick={toggleTheme}')
    expect(batch.text).toContain('- storageKey: string = "lumen-theme" — ')
    expect(batch.text).toContain('- theme: string — The root theme.')
  })

  it.each(['Sidebar', 'SidebarTrigger'])('discovers %s contracts from the dedicated adapter modules', name => {
    const component = resolveComponent(name, loadLumenData())

    expect(component?.frameworkDetails.react.available).toBe(true)
    expect(component?.frameworkDetails.react.source).toContain(`${name}Props`)
    expect(component?.frameworkDetails.react.source).toContain(`export const ${name} =`)
    expect(component?.frameworkDetails.elements.available).toBe(true)
    expect(component?.frameworkDetails.elements.source).toContain(`lumen${name}ElementConfig`)
  })

  it('describes the required sidebar trigger target and optional controls', () => {
    const component = resolveComponent('SidebarTrigger', loadLumenData())

    expect(component?.frameworkDetails.react.props).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: 'target', optional: false }),
        expect.objectContaining({ name: 'action', optional: true }),
        expect.objectContaining({ name: 'label', optional: true })
      ])
    )
    expect(component?.frameworkDetails.elements.tagName).toBe('lumen-sidebar-trigger')
    expect(component?.frameworkDetails.elements.attributes).toEqual(
      expect.arrayContaining(['target', 'action', 'label'])
    )
  })

  it('describes the collapsible sidebar identity and element attribute', () => {
    const component = resolveComponent('Sidebar', loadLumenData())

    expect(component?.frameworkDetails.react.source).toContain("collapse: 'sheet'; id: string")
    expect(component?.frameworkDetails.elements.tagName).toBe('lumen-sidebar')
    expect(component?.frameworkDetails.elements.attributes).toContain('collapse')
  })

  it.each(['CheckboxCard', 'RadioCard'])('discovers %s implementations and shared local prop contracts', name => {
    const card = resolveComponent(name, loadLumenData())

    expect(card?.frameworkDetails.react.available).toBe(true)
    expect(card?.frameworkDetails.react.source).toContain('interface SelectionCardProps')
    expect(card?.frameworkDetails.react.source).toContain(`type ${name}Props = SelectionCardProps`)
    expect(card?.frameworkDetails.react.props).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: 'label', optional: false }),
        expect.objectContaining({ name: 'description', optional: true }),
        expect.objectContaining({ name: 'invalid', optional: true }),
        expect.objectContaining({ name: 'variant', type: 'LumenSelectionCardVariant' })
      ])
    )
    expect(card?.frameworkDetails.elements.available).toBe(true)
    expect(card?.frameworkDetails.elements.source).toContain(`lumen${name}ElementConfig`)
    expect(card?.frameworkDetails.elements.attributes).toContain('variant')
    expect(card?.frameworkDetails.elements.example).toContain('<input')
  })

  it('discovers granular image comparison implementations and their public contracts', () => {
    const comparison = resolveComponent('ImageComparison', loadLumenData())

    expect(comparison?.frameworkDetails.react).toMatchObject({ available: true })
    expect(comparison?.frameworkDetails.react.source).toContain('ImageComparisonProps')
    expect(comparison?.frameworkDetails.react.props.some(prop => prop.name === 'onValueChange')).toBe(true)
    expect(comparison?.frameworkDetails.elements).toMatchObject({ available: true, tagName: 'lumen-image-comparison' })
    expect(comparison?.frameworkDetails.elements.attributes).toContain('before-label')
    expect(comparison?.files).toContain('packages/astro/components/ImageComparison.astro')
  })

  it('keeps React OTP paste handlers out of Elements attributes', () => {
    const otp = resolveComponent('InputOTP', loadLumenData())

    expect(otp?.frameworkDetails.elements.available).toBe(true)
    expect(otp?.frameworkDetails.elements.attributes).not.toContain('onPaste')
  })

  it('keeps React callbacks out of Elements attributes across controls', () => {
    const data = loadLumenData()
    const listBox = resolveComponent('ListBox', data)
    const dateRangePicker = resolveComponent('DateRangePicker', data)
    const imageComparison = resolveComponent('ImageComparison', data)

    expect(listBox?.frameworkDetails.elements.attributes).toContain('multiple')
    expect(listBox?.frameworkDetails.elements.attributes).not.toContain('onFocus, onBlur')
    expect(dateRangePicker?.frameworkDetails.elements.attributes).not.toContain('onRangeChange')
    expect(imageComparison?.frameworkDetails.elements.attributes).not.toContain('onValueChange')
    expect(listBox?.frameworkDetails.elements.attributes).toContain('empty-message, data-selection-follows-focus')
  })

  it('documents DatePicker ARIA on its authored native child instead of the Elements host', () => {
    const picker = resolveComponent('DatePicker', loadLumenData())
    const attributes = picker?.frameworkDetails.elements.attributes?.flatMap(attribute =>
      attribute.split(',').map(name => name.trim())
    )
    const result = getComponent({ framework: 'elements', name: 'DatePicker' })

    for (const unsupported of ['aria-invalid', 'aria-describedby', 'aria-errormessage']) {
      expect(attributes).not.toContain(unsupported)
    }
    expect(picker?.frameworkDetails.elements.behavior?.setup).toContain('input marked data-ui-date-picker-native')
    expect(result.text).toContain('<input class="ui-date-picker ui-date-picker__native" data-ui-date-picker-native')
    for (const part of ['control', 'trigger', 'popover']) {
      expect(result.text).toContain(`ui-date-picker__${part}`)
    }
    expect(result.text).toContain('type="button" aria-controls="launch-date-popover"')
    expect(result.text).toContain('id="launch-date-popover" role="dialog"')
    expect(result.text).toContain('aria-describedby="launch-date-hint"')
    expect(result.text).not.toContain('- `aria-invalid, aria-describedby, aria-errormessage`')
  })

  it('advertises only supported Elements ListBox host naming and validation attributes', () => {
    const list = resolveComponent('ListBox', loadLumenData())
    const attributes = list?.frameworkDetails.elements.attributes?.flatMap(attribute =>
      attribute.split(',').map(name => name.trim())
    )

    expect(attributes).toContain('aria-label')
    expect(attributes).toContain('required')
    for (const unsupported of [
      'label',
      'aria-labelledby',
      'aria-describedby',
      'aria-errormessage',
      'aria-invalid',
      'options',
      'value',
      'emptyMessage',
      'selectionFollowsFocus'
    ]) {
      expect(attributes).not.toContain(unsupported)
    }
  })

  it('preserves Elements values from mixed value and React callback rows', () => {
    const data = loadLumenData()
    const table = resolveComponent('DataTable', data)
    const lineChart = resolveComponent('LineChart', data)
    const phoneInput = resolveComponent('PhoneInput', data)

    expect(table?.frameworkDetails.elements.attributes).not.toContain('expandedRowIds, onExpandedRowIdsChange')
    expect(lineChart?.frameworkDetails.elements.attributes).not.toContain('cursor, onCursorChange')
    expect(phoneInput?.frameworkDetails.elements.attributes).not.toContain('value / onValueChange')
    expect(phoneInput?.frameworkDetails.elements.attributes).toContain('value')
    expect(lineChart?.frameworkDetails.elements.attributes).not.toContain('cursor')
    expect(table?.frameworkDetails.elements.attributes).not.toContain('expandedRowIds')
  })

  it('parses the formatter-wrapped Astro Button variant union', () => {
    const button = resolveComponent('Button', loadLumenData())

    expect(button?.frameworkDetails.astro.props).toContainEqual({
      name: 'variant',
      optional: true,
      type: "'default' | 'destructive' | 'ghost' | 'link' | 'outline' | 'secondary' | 'soft' | 'dashed' | 'raised' | 'wave' | 'iris' | 'orbit' | 'shine' | 'launch'"
    })
  })

  it('documents wrapped code and Astro motion runtime requirements', () => {
    const data = loadLumenData()
    const accordion = resolveComponent('Accordion', data)
    const code = resolveComponent('Code', data)

    expect(accordion?.apiReference).toContainEqual(
      expect.objectContaining({
        attribute: 'variant',
        values: '"default" | "flush" | "hairline"'
      })
    )
    expect(accordion?.apiReference).toContainEqual(
      expect.objectContaining({
        attribute: 'icon',
        defaultValue: '"chevron"',
        values: '"chevron" | "plus" | "none"'
      })
    )
    expect(accordion?.frameworkDetails.astro.props).toContainEqual(
      expect.objectContaining({
        name: 'icon',
        type: 'AccordionIcon'
      })
    )
    expect(accordion?.frameworkDetails.astro.props).toContainEqual(
      expect.objectContaining({
        name: 'variant',
        type: 'AccordionVariant'
      })
    )

    expect(code?.apiReference).toContainEqual(
      expect.objectContaining({
        attribute: 'wrap',
        defaultValue: 'false'
      })
    )
    expect(code?.frameworkDetails.astro.props).toContainEqual(
      expect.objectContaining({
        name: 'wrap',
        type: 'boolean'
      })
    )

    for (const name of ['AnimatedNumber', 'RevealGroup', 'ScrollReveal']) {
      expect(resolveComponent(name, data)?.dependencies).toEqual(expect.arrayContaining(['runtime', 'styles']))
    }
  })

  it('matches package versions and contains deterministic freshness metadata', () => {
    const data = loadLumenData()
    const readFsFile = Reflect.get(fs, 'readFileSync')
    const packageJson = JSON.parse(readFsFile(new URL('../package.json', import.meta.url), 'utf8')) as {
      version: string
    }

    expect(data.meta.serverVersion).toBe(packageJson.version)
    expect(data.meta.packageVersions['@santi020k/lumen-mcp']).toBe(packageJson.version)
    expect(data.meta).not.toHaveProperty('generatedAt')
  })

  it('bundles framework-specific examples and behavior setup', () => {
    const data = loadLumenData()
    const dialog = resolveComponent('Dialog', data)
    const dateRangePicker = resolveComponent('DateRangePicker', data)

    // Dialog runs useDialog itself: the example passes open state and composes its parts.
    expect(dialog?.frameworkDetails.react.example).toContain('onOpenChange={setOpen}')
    expect(dialog?.frameworkDetails.react.example).toContain('<DialogClose')
    expect(dialog?.frameworkDetails.react.example).not.toContain('useDialog')
    expect(dialog?.frameworkDetails.react.example).not.toContain('data-ui-dialog-trigger')
    expect(dialog?.frameworkDetails.react.behavior).toMatchObject({ mode: 'built-in' })
    expect(dialog?.frameworkDetails.react.importStatement).toContain("import { useState } from 'react'")
    expect(dialog?.frameworkDetails.elements.example).toContain('<lumen-dialog')
    expect(dialog?.frameworkDetails.astro.behavior?.setup).toContain('UIPrimitives')
    expect(dateRangePicker?.frameworkDetails.astro.behavior?.setup).toContain('UIPrimitives')
  })

  it('bundles conditional Astro runtime bypass metadata', () => {
    const toggle = resolveComponent('Toggle', loadLumenData())

    expect(toggle?.frameworkDetails.astro.behavior).toMatchObject({
      runtimeBypass: 'controlled'
    })
    expect(toggle?.frameworkDetails.astro.behavior?.setup).toContain('Set controlled')
  })

  it('bundles React hook behavior for interactive components', () => {
    const data = loadLumenData()

    for (const name of ['Drawer', 'Sheet']) {
      const react = resolveComponent(name, data)?.frameworkDetails.react

      expect(react?.behavior).toMatchObject({
        hook: 'useDialog',
        mode: 'hook'
      })
      expect(react?.example).toContain('.triggerProps')
      expect(react?.example).toContain('.closeProps')
      expect(react?.example).not.toContain('<Card')
      expect(react?.example).not.toMatch(/data-ui-(?:drawer|sheet)-trigger/)
    }
  })

  it('drives Dialog and AlertDialog through open state and their parts, not useDialog spreads', () => {
    const data = loadLumenData()

    for (const name of ['AlertDialog', 'Dialog']) {
      const react = resolveComponent(name, data)?.frameworkDetails.react

      expect(react?.behavior).toMatchObject({ mode: 'built-in' })
      expect(react?.example).toContain('open={open} onOpenChange={setOpen}')

      for (const part of ['DialogHeader', 'DialogTitle', 'DialogBody', 'DialogFooter', 'DialogClose']) {
        expect(react?.example, `${name} uses ${part}`).toContain(`<${part}`)
      }

      expect(react?.example).not.toMatch(/\{\.\.\.\w+\.dialogProps\}/)
      expect(react?.example).not.toContain('<Card')
    }
  })

  it('wraps a DialogForm example in a Dialog with its title and parts', () => {
    const data = loadLumenData()
    const react = resolveComponent('DialogForm', data)?.frameworkDetails.react
    const elements = resolveComponent('DialogForm', data)?.frameworkDetails.elements

    expect(react?.example).toMatch(/<Dialog [^>]*aria-labelledby="rename-title"/)
    expect(react?.example).toContain('<DialogTitle id="rename-title">')
    expect(react?.example).toContain('submit={renameProject}')
    expect(elements?.example).toContain('failure-message=')
    expect(elements?.example).not.toContain('failureMessage=')
  })

  it('names initials with fallback, never as Avatar children beside an image', () => {
    const avatar = resolveComponent('Avatar', loadLumenData())?.frameworkDetails

    expect(avatar?.react.example).toContain('fallback="AR"')
    expect(avatar?.react.example).toContain('alt="Ana Ruiz"')
    expect(avatar?.react.example).not.toContain('aria-label=')
    expect(avatar?.react.example).not.toContain('</Avatar>')
    expect(avatar?.astro.example).toContain('fallback="AR"')
    expect(avatar?.elements.example).toContain('<img src="/icon.svg" alt="Lumen">')
    expect(avatar?.elements.example).not.toMatch(/<lumen-avatar [^>]*src=/)
  })

  it('composes Card, DropdownMenu and Tabs examples from their parts', () => {
    const data = loadLumenData()
    const example = (name: string) => resolveComponent(name, data)?.frameworkDetails

    expect(example('Card')?.react.example).toContain('<CardHeader><CardTitle as="h2">')
    expect(example('Card')?.elements.example).toContain('<lumen-card-title><h2>')
    expect(example('DropdownMenu')?.astro.example).toContain('<DropdownMenuTrigger>')
    expect(example('DropdownMenu')?.astro.example).not.toContain('role="menu"')
    expect(example('Tabs')?.astro.example).toContain('<TabsTrigger value="preview">')
    expect(example('Tabs')?.elements.example).toContain('role="tablist"')
  })

  it('resolves the Lumen types a React contract names to compact declarations', () => {
    const data = loadLumenData()
    const types = (name: string) => resolveComponent(name, data)?.frameworkDetails.react.types ?? {}

    expect(types('Dialog').DialogOptions).toMatch(/^interface DialogOptions extends DisclosureOptions \{/)
    expect(types('Dialog').DisclosureOptions).toContain('onOpenChange?: ChangeHandler<boolean>;')
    expect(types('Dialog').ChangeHandler).toBe('type ChangeHandler<T> = (value: T) => void;')
    expect(types('Button')).toHaveProperty('ButtonVariant')
    // A union derived from a literal array lists the array.
    expect(types('Stat').lumenStatTones).toMatch(/^const lumenStatTones = \['default', .*\] as const$/)
    // DialogForm's children callback and submit result.
    expect(types('DialogForm')).toHaveProperty('DialogFormState')
    expect(types('DialogForm')).toHaveProperty('LumenFormErrorInput')

    // Declarations drop export modifiers and comments, and optional members read `name?: T`.
    const unclean = data.components.flatMap(component =>
      Object.entries(component.frameworkDetails.react.types ?? {})
        .filter(([, text]) => /^export |^declare |\/\*|\?: [^;]*\| undefined;/.test(text))
        .map(([type]) => `${component.name}: ${type}`)
    )

    expect(unclean).toEqual([])

    expect(resolveComponent('Avatar', data)?.frameworkDetails.react.types).toBeUndefined()
    expect(resolveComponent('Dialog', data)?.frameworkDetails.astro.types).toBeUndefined()
  })

  it('keeps both meanings of a type name two modules declare differently', () => {
    const types = resolveComponent('Select', loadLumenData())?.frameworkDetails.react.types ?? {}

    expect(types.SelectOption).toBe('type SelectOption = Option | string;')
    expect(types['SelectOption (hooks.tsx)']).toMatch(/^interface SelectOption \{/)
    expect(types.Option).toMatch(/^interface Option \{/)
  })

  it('associates runtime events with their components', () => {
    expect(resolveComponent('DataTable')?.runtimeEvents).toContainEqual(
      expect.objectContaining({ name: 'ui:data-table-selection-change' })
    )
    expect(resolveComponent('DataTable')?.runtimeEvents).not.toContainEqual(
      expect.objectContaining({ name: 'ui:datatable-selection-change' })
    )
  })

  it('ships the package license', () => {
    const readFsFile = Reflect.get(fs, 'readFileSync')
    const license = readFsFile(new URL('../LICENSE', import.meta.url), 'utf8')

    expect(license).toContain('MIT License')
    expect(license).toContain('Santiago Molina')
  })
})

describe('native component tools', () => {
  it('resolves names, ids, and platform symbols', () => {
    expect(resolveNativeComponent('Button')?.id).toBe('button')
    expect(resolveNativeComponent('settings-row')?.name).toBe('Settings row')
    expect(resolveNativeComponent('LumenButton')?.id).toBe('button')
  })

  it('lists only components available on the selected platform', () => {
    const reactNative = listNativeComponents({ platform: 'react-native' })
    const swiftUI = listNativeComponents({ platform: 'swiftui' })

    expect(reactNative.text).toContain('Button')
    expect(reactNative.text).not.toContain('Symbol picker')
    expect(swiftUI.text).toContain('Symbol picker')
  })

  it('returns install, API, example, and source for each native family', () => {
    const reactNative = getNativeComponent({
      detail: 'source',
      name: 'Button',
      platform: 'react-native'
    })
    const swiftUI = getNativeComponent({ name: 'Symbol picker', platform: 'swiftui' })
    const compose = getNativeComponent({ name: 'Settings row', platform: 'compose' })

    expect(reactNative.text).toContain('@santi020k/lumen-react-native')
    expect(reactNative.text).toContain('Reference source')
    expect(swiftUI.text).toContain('import LumenUI')
    expect(compose.text).toContain('import com.santi020k.lumen.LumenSettingsRow')
  })

  it('includes SVG for React Native and adds the picker only for datetime components', () => {
    const install = 'pnpm add @santi020k/lumen-react-native react-native-svg'

    for (const name of ['Button', 'Phone input']) {
      expect(resolveNativeComponent(name)?.implementations['react-native']?.install).toBe(install)
    }
    for (const name of ['Date field', 'Date range field', 'Time field']) {
      const component = resolveNativeComponent(name)?.implementations['react-native']

      expect(component?.importStatement).toContain('@santi020k/lumen-react-native/datetime')
      expect(component?.install).toBe(`${install} @react-native-community/datetimepicker@^9.1.0`)
    }
  })

  it.each([
    ['swiftui', 'import LumenIcons'],
    ['compose', 'com.santi020k:lumen-compose-icons']
  ] as const)('explains catalog dependencies in %s usage and batches', (platform, dependency) => {
    const single = getNativeComponent({ name: 'Icon', platform })
    const batch = getNativeComponents({ names: ['Button', 'Icon'], platform })

    expect(single.text).toContain(dependency)
    expect(single.data.component?.guidance).toContain(dependency)
    expect(batch.data.components.find(entry => entry.name === 'Icon')?.guidance).toContain(dependency)
  })

  it('installs Compose components from Maven Central at the catalog version', () => {
    const version = loadLumenData().meta.packageVersions['com.santi020k:lumen-compose']
    const install = resolveNativeComponent('Settings row')?.implementations.compose?.install

    expect(version).toMatch(/^\d+\.\d+\.\d+/)
    expect(install).toContain('mavenCentral()')
    expect(install).toContain(`implementation("com.santi020k:lumen-compose:${version}")`)
    expect(install).not.toMatch(/checkout|project\(/i)
  })

  it('lists every named native example and keeps a single example compact', () => {
    const button = getNativeComponent({ name: 'Button', platform: 'react-native' })
    const settingsRow = getNativeComponent({ name: 'Settings row', platform: 'compose' })
    const stat = getNativeComponent({ name: 'Stat', platform: 'compose' })
    const buttonExamples = resolveNativeComponent('Button')?.implementations['react-native']?.examples ?? []
    const settingsExamples = resolveNativeComponent('Settings row')?.implementations.compose?.examples ?? []
    const statExamples = resolveNativeComponent('Stat')?.implementations.compose?.examples ?? []

    expect(buttonExamples.length).toBeGreaterThan(1)
    expect(button.text).toContain('## Examples')

    for (const example of buttonExamples) expect(button.text).toContain(`### ${example.label}`)

    expect(settingsExamples.map(example => example.id)).toEqual(['basic', 'framed-group'])
    expect(settingsRow.text).toContain('## Examples')
    for (const example of settingsExamples) expect(settingsRow.text).toContain(`### ${example.label}`)

    expect(statExamples).toHaveLength(1)
    expect(stat.text).toContain('## Example\n')
    expect(stat.text).not.toContain('## Examples')
  })

  it('routes wearable Compose components to the Wear OS artifact', () => {
    const wearable = resolveNativeComponent('wearable-action')

    expect(wearable?.implementations.compose).toMatchObject({
      packageName: 'com.santi020k:lumen-compose-wear',
      sourceFile: 'packages/compose/wear/src/main/kotlin/com/santi020k/lumen/wear/WearComponents.kt'
    })
    expect(wearable?.implementations.compose?.install).toContain(
      `implementation("com.santi020k:lumen-compose-wear:${loadLumenData().meta.packageVersions['com.santi020k:lumen-compose-wear']}")`
    )
  })

  it('routes SwiftUI phone components to the LumenPhone product', () => {
    expect(resolveNativeComponent('phone-input')?.implementations.swiftui).toMatchObject({
      importStatement: 'import LumenPhone',
      packageName: 'LumenPhone',
      sourceFile: 'packages/swift/Sources/LumenPhone/PhoneComponents.swift'
    })
  })

  it('resolves native source declarations instead of same-name icon references', () => {
    for (const componentName of ['Gauge', 'Picker', 'Slider']) {
      expect(resolveNativeComponent(componentName)?.implementations['react-native']?.sourceFile).toBe(
        'packages/react-native/src/value-components.tsx'
      )
    }
  })

  it.each(['wearable-action-row', 'wearable-toggle', 'wearable-value-stepper'])(
    'resolves %s to wearable control sources and the dedicated Wear artifact',
    name => {
      const component = resolveNativeComponent(name)
      expect(component?.implementations.compose).toMatchObject({
        packageName: 'com.santi020k:lumen-compose-wear',
        sourceFile: 'packages/compose/wear/src/main/kotlin/com/santi020k/lumen/wear/WearControls.kt'
      })
      expect(component?.implementations.swiftui?.sourceFile).toBe('packages/swift/Sources/LumenUI/WatchControls.swift')
      expect(component?.implementations['react-native']).toBeUndefined()
      expect(component?.implementations.harmonyos).toBeUndefined()
    }
  )

  it('reports unavailable platform implementations clearly', () => {
    const result = getNativeComponent({ name: 'Symbol picker', platform: 'react-native' })

    expect(result.isError).toBe(true)
    expect(result.text).toContain('Available platforms: swiftui')
  })

  it('filters native availability independently of the search query and detail level', () => {
    const gaps = listNativeComponents({ detail: 'descriptions', missingOn: 'harmonyos' })
    const expected = loadLumenData().nativeComponents.filter(component => !component.implementations.harmonyos)

    expect(
      nativeEntries(gaps)
        .map(entry => entry.id)
        .sort()
    ).toEqual(expected.map(entry => entry.id).sort())
    expect(listNativeComponents({ missingOn: 'swiftui', platform: 'swiftui', query: 'button' }).data.count).toBe(0)
  })

  it('lists exactly the ArkUI pilot components for harmonyos', () => {
    const result = listNativeComponents({ detail: 'descriptions', platform: 'harmonyos' })
    const ids = nativeEntries(result).map(component => component.id)
    const pilot = new Set(
      loadLumenData()
        .nativeComponents.filter(component => component.implementations.harmonyos)
        .map(component => component.id)
    )

    expect(result.data.count).toBe(132)
    expect(new Set(ids).size).toBe(132)
    expect(ids).toEqual(
      expect.arrayContaining([
        'theme',
        'icon',
        'tour',
        'mentions',
        'phone-input',
        'schedule',
        'qr-code',
        'tree-grid',
        'source-citation'
      ])
    )
    expect(ids.every(id => pilot.has(id))).toBe(true)
  })

  it.each([
    ['Theme', 'LumenTheme'],
    ['Text', 'LumenText'],
    ['Icon', 'LumenIcon'],
    ['Icon button', 'LumenIconButton'],
    ['Surface', 'LumenSurface'],
    ['Button', 'LumenButton'],
    ['Text field', 'LumenTextField'],
    ['error-summary', 'LumenErrorSummary'],
    ['Textarea', 'LumenTextarea'],
    ['Toggle', 'LumenToggle'],
    ['Checkbox', 'LumenCheckbox'],
    ['Radio group', 'LumenRadioGroup'],
    ['Badge', 'LumenBadge'],
    ['Divider', 'LumenDivider'],
    ['Spinner', 'LumenSpinner'],
    ['Card', 'LumenCard'],
    ['Alert', 'LumenAlert'],
    ['Progress', 'LumenProgress'],
    ['Skeleton', 'LumenSkeleton'],
    ['date-field', 'LumenDateField'],
    ['tree-grid', 'LumenTreeGrid'],
    ['qr-code', 'LumenQRCode'],
    ['accordion', 'LumenAccordion'],
    ['popover', 'LumenPopover'],
    ['timer', 'LumenTimer'],
    ['floating-badge', 'LumenFloatingBadge'],
    ['steps', 'LumenSteps'],
    ['change-summary', 'LumenChangeSummary'],
    ['descriptions', 'LumenDescriptions']
  ])('returns pilot ArkTS usage and source for %s on harmonyos', (name, symbol) => {
    const result = getNativeComponent({ detail: 'source', name, platform: 'harmonyos' })
    const component = result.data.component

    expect(result.isError).toBeUndefined()
    expect(result.data.found).toBe(true)
    expect(component?.implementation).toMatchObject({
      exportName: symbol,
      importStatement: `import { ${symbol} } from '@santi020k/lumen-arkui'`,
      language: 'arkts',
      maturity: 'Pilot',
      packageName: '@santi020k/lumen-arkui',
      symbol
    })
    expect(component && 'source' in component ? component.source : '').toContain(`export struct ${symbol}`)
    expect(result.text).toContain('Platform: harmonyos')
    expect(result.text).toContain('Maturity: Pilot')
    expect(result.text).toContain('ohpm install @santi020k/lumen-arkui@6.0.0')
    expect(result.text).toContain('file:../path/to/lumen/packages/arkui')
    expect(result.text).toContain('```arkts')
    expect(result.text).toContain('LumenTheme')
    expect(result.text).toContain(`export struct ${symbol}`)
  })

  it.each([
    ['slider', 'formatValue'],
    ['calendar', 'formatDay'],
    ['schedule', 'formatTime'],
    ['carousel', 'formatPosition'],
    ['media-viewport', 'formatZoom'],
    ['multi-select', 'selectionLabel'],
    ['multi-select', 'removeLabel'],
    ['tag-group', 'removeLabel']
  ])('includes public %s formatter %s in harmonyos API data', (name, property) => {
    const component = loadLumenData().nativeComponents.find(entry => entry.id === name)

    expect(component?.implementations.harmonyos?.api.map(entry => entry.name)).toContain(property)
  })

  it('keeps harmonyos API fields unique and excludes internal theme state', () => {
    const components = loadLumenData().nativeComponents

    for (const component of components) {
      const names = component.implementations.harmonyos?.api.map(entry => entry.name) ?? []

      expect(new Set(names).size).toBe(names.length)
      expect(names).not.toContain('lumenTheme')
    }

    const theme = components.find(component => component.id === 'theme')
    const names = theme?.implementations.harmonyos?.api.map(entry => entry.name)

    expect(names).toEqual(expect.arrayContaining(['lightColors', 'darkColors', 'fontFamily']))
    expect(names).not.toContain('registeredFontFamilies')

    const timeline = components.find(component => component.id === 'timeline')

    expect(timeline?.implementations.harmonyos?.api.map(entry => entry.name)).toEqual(['label', 'content'])
  })

  it('keeps wearable-only components unavailable for harmonyos', () => {
    const result = getNativeComponent({ name: 'wearable-action', platform: 'harmonyos' })

    expect(result.isError).toBe(true)
    expect(result.data.found).toBe(false)
    expect(result.data.component).toBeUndefined()
    expect(result.text).toContain('not available for harmonyos')
  })

  it('keeps the hand-published ArkUI pilot out of the coordinated release versions', () => {
    const data = loadLumenData()

    expect(Object.keys(data.meta.packageVersions)).not.toContain('@santi020k/lumen-arkui')
    expect(Object.keys(data.nativeSources.harmonyos).every(file => file.endsWith('.ets'))).toBe(true)
  })

  it('searches native contracts by platform', () => {
    const result = search({ platform: 'compose', query: 'settings row' })

    expect(result.data.results).toContainEqual(
      expect.objectContaining({
        kind: 'native-component',
        name: 'Settings row'
      })
    )
    expect(result.data.results.every(item => item.kind !== 'component')).toBe(true)
  })
})

describe('listNativeComponents', () => {
  it.each(['react-native', 'swiftui', 'compose', 'harmonyos'] as const)(
    'lists %s component names by category by default in a few KB',
    platform => {
      const result = listNativeComponents({ platform })
      const names = nativeNames(result)

      expect(result.data.detail).toBe('names')
      expect(names).toContain('Button')
      expect(result.data.count).toBe(names.length)
      expect(nativeEntries(result)).toEqual([])
      expect(result.text).toContain('pass a query or detail "descriptions"')
      // Every per-platform descriptions listing was 41,000 to 53,000 characters.
      expect(JSON.stringify(result.data).length).toBeLessThan(5_000)
    }
  )

  it('groups each component under its own category', () => {
    const result = listNativeComponents({ platform: 'compose' })
    const categories = result.data.categories.map(group => group.category)
    const byName = new Map(loadLumenData().nativeComponents.map(component => [component.name, component.category]))

    expect(new Set(categories).size).toBe(categories.length)

    for (const group of result.data.categories) {
      const names = 'names' in group ? group.names : group.components.map(entry => entry.name)

      expect(names.every(name => byName.get(name) === group.category)).toBe(true)
    }
  })

  it('describes matches when a query narrows the list or on request', () => {
    expect(listNativeComponents({ query: 'button' }).data.detail).toBe('descriptions')
    expect(listNativeComponents({ detail: 'names', query: 'button' }).data.detail).toBe('names')

    const result = listNativeComponents({ detail: 'descriptions', platform: 'swiftui' })
    const button = nativeEntries(result).find(entry => entry.id === 'button')

    expect(button?.name).toBe('Button')
    expect(button?.tier).toMatch(/\S/)
    expect(button?.accessibility).not.toBe('')
    expect(button?.summary).not.toBe('')
    expect(nativeEntries(result).every(entry => !('category' in entry) && !('platforms' in entry))).toBe(true)
    expect(nativeNames(result)).toEqual(nativeNames(listNativeComponents({ platform: 'swiftui' })))
    // Claude Code saves a tool result over 50,000 characters to a file instead of reading it.
    expect(JSON.stringify(result.data).length).toBeLessThan(50_000)
  })

  it('lists platforms only for components missing from some platform when no platform is given', () => {
    const entries = nativeEntries(listNativeComponents({ detail: 'descriptions' }))

    expect(entries.find(entry => entry.id === 'symbol-picker')?.platforms).toEqual(['swiftui'])
    expect(entries.find(entry => entry.id === 'button')).not.toHaveProperty('platforms')
    expect(entries.find(entry => entry.id === 'wearable-action')?.platforms).toEqual(['compose', 'swiftui'])
  })

  it('returns a clear empty result', () => {
    const result = listNativeComponents({ query: 'definitely-not-a-component' })

    expect(result.data).toEqual({ categories: [], count: 0, detail: 'descriptions' })
    expect(result.text).toBe('No native components matched the given filters.')
  })
})

describe('getNativeComponents', () => {
  const singleContract = (name: string, platform: 'compose' | 'harmonyos' | 'react-native' | 'swiftui') => {
    const component = getNativeComponent({ name, platform }).data.component

    if (!component || !('example' in component.implementation)) throw new Error(`Missing ${name} usage`)

    return { ...component, implementation: component.implementation }
  }

  it('returns each contract for one platform and lists its package once', () => {
    const result = getNativeComponents({ names: ['Button', 'Settings row', 'Toggle'], platform: 'swiftui' })
    const parsed = nativeComponentsOutputSchema.parse(result.data)
    const catalogFields = ['category', 'id', 'install', 'platform', 'platforms', 'setup', 'tier', 'packageName']

    expect(result.isError).toBeUndefined()
    expect(parsed.components.map(component => component.name)).toEqual(['Button', 'Settings row', 'Toggle'])
    expect(parsed.packages).toEqual([expect.objectContaining({ maturity: 'Supported', packageName: 'LumenUI' })])
    expect(parsed.packages[0]?.install).toContain('Swift Package Manager')
    expect(parsed.imports).toEqual(['import LumenUI'])
    expect(parsed.deferred).toEqual([])
    expect(parsed.missing).toEqual([])

    for (const component of parsed.components) {
      expect(catalogFields.filter(field => field in component)).toEqual([])
    }

    expect(result.text.match(/## Package LumenUI/g)).toHaveLength(1)
    expect(result.text.match(/^Install: /gm)).toHaveLength(1)
  })

  it('mirrors the single-component contract for each entry', () => {
    const names = ['Button', 'Text field', 'Checkbox', 'Toggle']
    const result = getNativeComponents({ names, platform: 'harmonyos' })
    const shared = new Map((result.data.sharedApi ?? []).map(row => [row.name, row]))

    for (const entry of result.data.components) {
      const single = singleContract(entry.name, 'harmonyos')
      const rows = [...(entry.api ?? []), ...(entry.sharedApiNames ?? []).flatMap(name => shared.get(name) ?? [])]

      expect(entry).toMatchObject({
        accessibility: single.accessibility,
        contract: single.contract,
        guidance: single.guidance,
        summary: single.summary,
        symbol: single.implementation.symbol
      })
      expect(rows.map(row => row.name).sort()).toEqual((single.implementation.api ?? []).map(row => row.name).sort())
      expect(entry.example).toBe(single.implementation.example)
    }
  })

  it('lists an API row that several components repeat once', () => {
    const result = getNativeComponents({ names: ['Button', 'Text field', 'Checkbox', 'Toggle'], platform: 'harmonyos' })
    const shared = result.data.sharedApi ?? []
    const sharedNames = new Set(shared.map(row => row.name))

    expect(sharedNames.has('isDisabled')).toBe(true)
    expect(sharedNames.size).toBe(shared.length)
    expect(result.text.match(/## Shared API/g)).toHaveLength(1)

    for (const component of result.data.components) {
      expect((component.api ?? []).filter(row => sharedNames.has(row.name))).toEqual([])
      expect((component.sharedApiNames ?? []).every(name => sharedNames.has(name))).toBe(true)
    }
  })

  it('merges named imports and names the package of each entry only when packages differ', () => {
    const reactNative = getNativeComponents({ names: ['Button', 'Card'], platform: 'react-native' })

    expect(reactNative.data.imports).toEqual(["import { LumenButton, LumenCard } from '@santi020k/lumen-react-native'"])

    const swiftUI = getNativeComponents({ names: ['Button', 'widget-text'], platform: 'swiftui' })

    expect(swiftUI.data.packages.map(entry => entry.packageName)).toEqual(['LumenUI', 'LumenWidgetUI'])
    expect(swiftUI.data.imports).toEqual(['import LumenUI', 'import LumenWidgetUI'])
    expect(swiftUI.data.components.map(component => component.packageName)).toEqual(['LumenUI', 'LumenWidgetUI'])
    expect(swiftUI.data.components[1]?.supportedPlatforms).toEqual(['iOS', 'macOS', 'watchOS'])
  })

  it('keeps several named examples and a single example compact', () => {
    const [button, stat] = getNativeComponents({ names: ['Button', 'Stat'], platform: 'compose' }).data.components
    const buttonExamples = resolveNativeComponent('Button')?.implementations.compose?.examples ?? []

    expect(buttonExamples.length).toBeGreaterThan(1)
    expect(button?.examples).toEqual(buttonExamples)
    expect(button).not.toHaveProperty('example')
    expect(stat?.example).toBe(resolveNativeComponent('Stat')?.implementations.compose?.example)
    expect(stat).not.toHaveProperty('examples')
  })

  it('leaves API rows and examples out at summary detail', () => {
    const result = getNativeComponents({ detail: 'summary', names: ['Button', 'Card'], platform: 'compose' })

    for (const component of result.data.components) {
      expect(['api', 'example', 'examples', 'sharedApiNames'].filter(field => field in component)).toEqual([])
    }

    expect(result.data.packages).toHaveLength(1)
  })

  it('reports unknown and unavailable names and is an error only when nothing resolves', () => {
    const partial = getNativeComponents({
      names: ['Button', 'button', 'LumenButton', 'NotAComponent', 'Symbol picker'],
      platform: 'react-native'
    })

    expect(partial.isError).toBeUndefined()
    expect(partial.data.components.map(component => component.name)).toEqual(['Button'])
    expect(partial.data.missing.map(entry => entry.name)).toEqual(['NotAComponent', 'Symbol picker'])
    expect(partial.data.missing[1]?.message).toContain('Available platforms: swiftui')
    expect(partial.text).toContain('## Not found')

    const none = getNativeComponents({ names: ['NotAComponent'], platform: 'swiftui' })

    expect(none.isError).toBe(true)
    expect(none.data.components).toEqual([])
    expect(none.data.packages).toEqual([])
  })

  it(`defers components past ${maxBatchCharacters} characters to a later call`, () => {
    const largest = loadLumenData()
      .nativeComponents.filter(component => component.implementations.harmonyos)
      .sort(
        (a, b) =>
          JSON.stringify(b.implementations.harmonyos).length - JSON.stringify(a.implementations.harmonyos).length
      )
      .slice(0, maxBatchComponents)
      .map(component => component.name)
    const first = getNativeComponents({ names: largest, platform: 'harmonyos' })
    const { components, deferred } = first.data

    expect(deferred.length).toBeGreaterThan(0)
    expect(components.length + deferred.length + first.data.missing.length).toBe(maxBatchComponents)
    expect(JSON.stringify(first.data).length).toBeLessThanOrEqual(maxBatchCharacters + 2_000)
    expect(first.text).toContain(`Call lumen_get_native_components again with: ${deferred.join(', ')}.`)

    const second = getNativeComponents({ names: deferred.slice(0, 3), platform: 'harmonyos' })

    expect(second.data.components.map(component => component.name)).toEqual(deferred.slice(0, 3))
  })

  it(`reads at most ${maxBatchComponents} names`, () => {
    const names = loadLumenData()
      .nativeComponents.slice(0, maxBatchComponents + 5)
      .map(component => component.name)
    const result = getNativeComponents({ detail: 'summary', names, platform: 'swiftui' })

    expect(result.data.components.length + result.data.missing.length).toBe(maxBatchComponents)
  })
})

describe('resolveComponent', () => {
  it('resolves PascalCase and kebab-case aliases', () => {
    expect(resolveComponent('Button')?.name).toBe('Button')
    expect(resolveComponent('data-table')?.name).toBe('DataTable')
  })

  it('returns undefined for unknown names', () => {
    expect(resolveComponent('NotAComponent')).toBeUndefined()
  })
})

describe('listComponents', () => {
  it('lists every component name by default', () => {
    const result = listComponents()

    expect(result.isError).toBeFalsy()
    expect(result.data.detail).toBe('names')
    expect(result.text).toContain('Button')
    expect(result.data.count).toBe(listedNames(result).length)
    expect(listedEntries(result)).toEqual([])
  })

  it('keeps the unfiltered catalog to names so it costs little context', () => {
    const result = listComponents({ framework: 'react' })

    expect(result.data.detail).toBe('names')
    expect(listedNames(result)).toContain('Dialog')
    expect(result.text).toContain('pass a query or detail "descriptions"')
    // About 3 KB for React; the descriptions listing is about 25 KB.
    expect(JSON.stringify(result.data).length).toBeLessThan(5_000)
  })

  it('groups compact described entries by category on request', () => {
    const result = listComponents({ detail: 'descriptions', framework: 'react' })
    const overlays = result.data.detail === 'descriptions' ? result.data.categories : []

    expect(overlays.find(group => group.category === 'Overlays')?.components.map(entry => entry.name)).toContain(
      'Dialog'
    )
    expect(Object.keys(listedEntries(result)[0] ?? {}).sort()).toEqual(expect.arrayContaining(['description', 'name']))
    expect(listedEntries(result).every(entry => !('recipes' in entry) && !('kebab' in entry))).toBe(true)
    expect(JSON.stringify(result.data).length).toBeLessThan(30_000)
    expect(listedNames(result)).toEqual(listedNames(listComponents({ framework: 'react' })))
  })

  it('shortens catalog descriptions to one meaningful line and keeps full text for narrowed lists', () => {
    const data = loadLumenData()
    const result = listComponents({ detail: 'descriptions' }, data)
    const groups = result.data.detail === 'descriptions' ? result.data.categories : []
    const entries = listedEntries(result)

    expect(entries.map(entry => entry.name).sort()).toEqual(data.components.map(component => component.name).sort())
    expect(
      groups.every(group =>
        group.components.every(entry => resolveComponent(entry.name, data)?.category === group.category)
      )
    ).toBe(true)
    expect(entries.every(entry => entry.description.length >= 10 && entry.description.length <= 73)).toBe(true)
    expect(entries.find(entry => entry.name === 'Particles')?.description).toBe('Deprecated in favor of DotField.')
    expect(entries.find(entry => entry.name === 'Button')?.description).toBe(
      resolveComponent('Button', data)?.description
    )

    const particles = resolveComponent('Particles', data)

    expect(
      listedEntries(listComponents({ query: 'Particles' }, data)).find(entry => entry.name === 'Particles')
    ).toEqual(expect.objectContaining({ description: particles?.description }))
  })

  it('cuts long unbroken catalog descriptions in linear time', () => {
    const snapshot = loadLumenData()
    const button = resolveComponent('Button', snapshot)

    if (!button) throw new Error('Missing Button fixture')
    const unbroken = { ...snapshot, components: [{ ...button, description: 'x'.repeat(100_000) }] }
    const spaced = { ...snapshot, components: [{ ...button, description: 'word, '.repeat(20_000) }] }

    expect(listedEntries(listComponents({ detail: 'descriptions' }, unbroken))[0]?.description).toBe(
      `${'x'.repeat(71)}…`
    )
    expect(listedEntries(listComponents({ detail: 'descriptions' }, spaced))[0]?.description).toBe(
      `${'word, '.repeat(11)}word…`
    )
  })

  it('describes matches when a query or recipe narrows the list', () => {
    expect(listComponents({ query: 'button' }).data.detail).toBe('descriptions')
    expect(listComponents({ recipe: 'scheduler' }).data.detail).toBe('descriptions')
    expect(listComponents({ detail: 'names', query: 'button' }).data.detail).toBe('names')
  })

  it('filters by framework', () => {
    const result = listComponents({ framework: 'astro' })

    expect(result.text).toContain('component(s)')
  })

  it('filters by query', () => {
    const result = listComponents({ query: 'button' })

    expect(result.text.toLowerCase()).toContain('button')
  })

  it('respects API framework scopes when filtering discovery queries', () => {
    const snapshot = loadLumenData()
    const table = resolveComponent('DataTable', snapshot)

    if (!table) throw new Error('Missing DataTable fixture')
    const data = {
      ...snapshot,
      components: [
        {
          ...table,
          apiReference: [
            {
              attribute: 'sentinel',
              defaultValue: '-',
              description: 'Controlled option',
              frameworks: ['react'] satisfies 'react'[],
              values: 'string'
            }
          ]
        }
      ]
    }
    const query = 'sentinel'

    expect(listComponents({ framework: 'elements', query }, data).data.count).toBe(0)
    expect(search({ framework: 'elements', kind: 'component', query }, data).data.results).toHaveLength(0)
    expect(listedNames(listComponents({ framework: 'react', query }, data))).toEqual(['DataTable'])
    expect(
      search({ framework: 'react', kind: 'component', query }, data).data.results.map(result => result.name)
    ).toEqual(['DataTable'])
    expect(listComponents({ query }, data).data.count).toBe(1)
  })

  it('filters by recipe membership', () => {
    const result = listComponents({ recipe: 'scheduler' })

    expect(result.text).toContain('Calendar')
    expect(listedNames(result)).not.toContain('Button')
  })

  it('normalizes friendly recipe filters', () => {
    expect(listComponents({ recipe: 'Advanced Fields' }).data.count).toBe(
      listComponents({ recipe: 'advanced-fields' }).data.count
    )
  })

  it('returns a clear empty result', () => {
    expect(listComponents({ query: 'definitely-not-a-component' }).text).toBe(
      'No components matched the given filters.'
    )
  })
})

describe('getComponent', () => {
  it('answers a name from another library with the Lumen component', () => {
    const result = getComponent({ framework: 'react', name: 'Modal' })

    expect(result.data.found).toBe(true)
    expect(result.data.requested).toBe('Modal')
    expect(result.data.component?.name).toBe('Dialog')
    expect(result.text.startsWith('"Modal" is Lumen\'s Dialog.')).toBe(true)
    expect(webComponentOutputSchema.parse(result.data).found).toBe(true)
  })

  it('suggests close names without inventing a component', () => {
    const result = getComponent({ framework: 'react', name: 'Navbar' })

    expect(result.isError).toBe(true)
    expect(result.data.found).toBe(false)
    expect(result.data.suggestions?.length).toBeGreaterThan(0)
    expect(webComponentOutputSchema.parse(result.data).found).toBe(false)
    expect(getComponent({ name: 'x'.repeat(5_000) }).data.found).toBe(false)
  })

  it('returns React compound parts with their own props', () => {
    const result = getComponent({ framework: 'react', name: 'DropdownMenu' })
    const parts = webComponentFramework(result).parts ?? []

    expect(parts.map(part => part.name)).toEqual(
      expect.arrayContaining([
        'DropdownMenuContent',
        'DropdownMenuItem',
        'DropdownMenuSeparator',
        'DropdownMenuTrigger'
      ])
    )
    expect(parts.find(part => part.name === 'DropdownMenuItem')).toMatchObject({
      propsExtends: "ComponentPropsWithoutRef<'button'>"
    })
    expect(result.text).toContain('### DropdownMenuItem')
    expect(getComponent({ detail: 'summary', framework: 'react', name: 'DropdownMenu' }).text).not.toContain('## Parts')
  })

  it('lists Toast and Tabs parts declared outside the main component module', () => {
    const partNames = (name: string): string[] =>
      (webComponentFramework(getComponent({ framework: 'react', name })).parts ?? []).map(part => part.name)

    expect(partNames('Toast')).toContain('ToastProvider')
    expect(partNames('Tabs')).toEqual(expect.arrayContaining(['TabsList', 'TabsPanel', 'TabsTrigger']))
    expect(partNames('Button')).toEqual(['IconButton'])
    expect(partNames('Tabs')).toContain('TabsContent')
    expect(partNames('Table')).toEqual(expect.arrayContaining(['TableHeader', 'TableBody', 'TableRow']))
  })

  it('states the modal keyboard and focus contract for the dialog family', () => {
    for (const name of ['AlertDialog', 'Dialog', 'Drawer', 'Sheet']) {
      const parsed = webComponentOutputSchema.parse(getComponent({ framework: 'react', name }).data)

      if (!parsed.found) throw new Error(`Missing ${name}`)

      expect(parsed.component.keyboardInteractions?.map(row => row.key)).toEqual([
        'Enter, Space on the trigger',
        'Tab, Shift+Tab',
        'Escape'
      ])
    }
  })

  it('shows Table wrapping a native table, as the component renders a wrapper', () => {
    expect(webComponentFramework(getComponent({ framework: 'react', name: 'Table' })).example).toContain(
      '<Table><table>'
    )
  })

  it('returns framework-specific usage by default', () => {
    const result = getComponent({ framework: 'astro', name: 'Button' })

    expect(result.isError).toBeFalsy()
    expect(result.text).toContain('# Button')
    expect(result.text).toContain('@santi020k/lumen-astro')
    expect(result.text).not.toContain('reference source')
    expect(result.data.found).toBe(true)
  })

  it('returns React props, imports, examples, and source', () => {
    const result = getComponent({
      detail: 'source',
      framework: 'react',
      name: 'Button'
    })

    expect(result.text).toContain('@santi020k/lumen-react')
    expect(result.text).toContain('ButtonProps')
    expect(result.text).toContain('react reference source')
    expect(result.data.component).toHaveProperty('framework.source')
  })

  it('returns framework behavior setup with usage detail', () => {
    const react = getComponent({ framework: 'react', name: 'Drawer' })
    const dialog = getComponent({ framework: 'react', name: 'Dialog' })
    const astro = getComponent({ framework: 'astro', name: 'Dialog' })

    expect(react.text).toContain('## Framework behavior')
    expect(react.text).toContain('Hook: useDialog')
    expect(react.text).toContain('drawer.triggerProps')
    expect(dialog.text).toContain('Interactive behavior is implemented by the React component')
    expect(dialog.text).not.toContain('Hook: useDialog')
    expect(astro.text).toContain('Mount UIPrimitives once')
  })

  it('returns Web Component registration, attributes, and tag usage', () => {
    const result = getComponent({
      framework: 'elements',
      name: 'DateRangePicker'
    })

    expect(result.text).toContain('<lumen-date-range-picker>')
    expect(result.data.component).toMatchObject({
      framework: {
        registration: 'defineLumenElements()',
        tagName: 'lumen-date-range-picker'
      }
    })
  })

  const webDetail = (args: Parameters<typeof getComponent>[0]) => {
    const result = getComponent(args)
    const parsed = webComponentOutputSchema.parse(result.data)

    if (!parsed.found) throw new Error(`Missing ${args.name}`)

    return { component: parsed.component, text: result.text }
  }

  it('scopes React usage to its component stylesheet, React contract, and related parts', () => {
    const { component, text } = webDetail({ framework: 'react', name: 'Dialog' })
    const attributes = component.apiReference?.map(row => row.attribute) ?? []

    expect(component.framework).toMatchObject({
      styleImport: "import '@santi020k/lumen-react/styles/components/dialog.css'",
      styleNote: "Import '@santi020k/lumen-react/styles/foundation.css' once at the application entry."
    })
    expect(text).toContain("Styles: import '@santi020k/lumen-react/styles/components/dialog.css'")
    expect(text).not.toContain('lumen-react/styles.css')
    expect(component).not.toHaveProperty('files')
    expect(attributes).toEqual(expect.arrayContaining(['glass', 'layout']))

    for (const astroOnly of [
      'data-ui-dialog-trigger',
      'data-ui-dialog-close',
      'class, className',
      '...native attributes'
    ])
      expect(attributes).not.toContain(astroOnly)

    expect(component.relatedComponents).toEqual([
      'DialogHeader',
      'DialogTitle',
      'DialogBody',
      'DialogFooter',
      'DialogClose',
      'DialogForm'
    ])
    expect(text).toContain('Related components: DialogHeader, DialogTitle')
  })

  it('lists related React parts with their description, stylesheet and types', () => {
    const { component, text } = webDetail({ framework: 'react', name: 'Dialog' })
    const parts = component.framework.parts ?? []

    expect(parts.map(part => part.name)).toEqual([
      'DialogDescription',
      'DialogHeader',
      'DialogTitle',
      'DialogBody',
      'DialogFooter',
      'DialogClose',
      'DialogForm'
    ])
    expect(parts.find(part => part.name === 'DialogTitle')).toMatchObject({
      description: 'Provides a semantic heading for dialog labeling.',
      props: [{ name: 'as', optional: true, type: "'h2' | 'h3' | 'h4'" }],
      propsExtends: "ComponentPropsWithRef<'h2'>",
      styleImport: "import '@santi020k/lumen-react/styles/components/dialog-title.css'"
    })
    // Dialog's own types, then those its parts add, such as DialogForm's children state.
    expect(Object.keys(component.framework.types ?? {})).toEqual(
      expect.arrayContaining(['DialogOptions', 'DisclosureOptions', 'DialogFormState', 'LumenFormErrors'])
    )
    expect(text).toContain('### DialogClose\nCloses the enclosing dialog through an accessible button.')
    expect(text).toContain("Styles: import '@santi020k/lumen-react/styles/components/dialog-close.css'")
    expect(text).toContain('## Types\n```ts\n')
    expect(text).toContain('interface DialogOptions extends DisclosureOptions {')
    expect(text).toContain('(read only if a type is missing here)')
  })

  it('lists parts another family composes, and keeps containers as related names only', () => {
    const alert = webDetail({ framework: 'react', name: 'AlertDialog' }).component
    const button = webDetail({ framework: 'react', name: 'Button' }).component
    const astro = webDetail({ framework: 'astro', name: 'AlertDialog' }).component

    expect(alert.relatedComponents).toEqual(
      expect.arrayContaining(['DialogHeader', 'DialogTitle', 'DialogBody', 'DialogFooter', 'DialogClose'])
    )
    expect(alert.framework.parts?.map(part => part.name)).toContain('DialogClose')
    // ButtonGroup wraps Buttons, so it is related to Button but not one of its parts.
    expect(button.relatedComponents).toContain('ButtonGroup')
    expect(button.framework.parts).toEqual([
      {
        name: 'IconButton',
        props: [{ name: 'aria-label', optional: false, type: 'string' }],
        propsExtends: "Omit<ButtonProps, 'size'>"
      }
    ])
    // Astro and summary detail keep the plain contract.
    expect(astro.framework.parts).toBeUndefined()
    expect(astro.framework.types).toBeUndefined()
    expect(getComponent({ detail: 'summary', framework: 'react', name: 'Dialog' }).text).not.toContain('## Types')
  })

  it('keeps markup hooks the Elements example uses and omits Astro files', () => {
    const { component } = webDetail({ framework: 'elements', name: 'Dialog' })

    expect(component.apiReference?.map(row => row.attribute)).toContain('data-ui-dialog-trigger')
    expect(component.framework.styleImport).toBe("import '@santi020k/lumen-elements/styles/components/dialog.css'")
    expect(component).not.toHaveProperty('files')
  })

  it('keeps Astro files, automatic styles, and the full source contract', () => {
    const astro = webDetail({ framework: 'astro', name: 'Dialog' }).component
    const source = webDetail({ detail: 'source', framework: 'react', name: 'Dialog' }).component

    expect(astro.files).toContain('packages/astro/components/Dialog.astro')
    expect(astro.framework.styleImport).toBeUndefined()
    expect(astro.framework.styleNote).toContain('automatically')
    expect(source.files).toContain('packages/astro/components/Dialog.astro')
    expect(source.apiReference?.map(row => row.attribute)).toContain('data-ui-dialog-trigger')
  })

  it('returns complete multi-line import statements', () => {
    const { component } = webDetail({ framework: 'react', name: 'DropdownMenu' })

    expect(component.framework.importStatement).toContain('DropdownMenuContent')
    expect(component.framework.importStatement).toContain("} from '@santi020k/lumen-react'")
    expect(component.framework.importStatement).not.toMatch(/\{$/mu)
  })

  it('supports a compact summary detail', () => {
    const result = getComponent({ detail: 'summary', name: 'Button' })

    expect(result.text).not.toContain('## Example')
    expect(result.data.component).not.toHaveProperty('apiReference')
  })

  it('errors on unknown component', () => {
    const result = getComponent({ name: 'Nope' })

    expect(result.isError).toBe(true)
  })
})

describe('getRecipe', () => {
  it.each(['astro', 'react', 'elements'] as const)('returns complete content-flow recipes for %s', framework => {
    for (const name of ['header', 'settings', 'list', 'actions']) {
      const result = getRecipe({ framework, name: `content-flow-${name}` })

      expect(result.data.found).toBe(true)
      expect(result.data.recipe?.examples[framework]).toContain(name === 'settings' ? 'group' : 'related')
      expect(result.text).toContain('## Complete composition')
      expect(result.text).toContain('Wire application actions')
    }
  })
  it('resolves and returns framework-specific recipe installation', () => {
    expect(resolveRecipe('advanced_fields')?.name).toBe('advanced-fields')

    const result = getRecipe({ framework: 'react', name: 'advanced-fields' })

    expect(result.isError).toBeFalsy()
    expect(result.text).toContain('lumen add advanced-fields --target react')
    expect(result.text).toContain('DateRangePicker')
    expect(result.data.recipe?.categories).toContain('Forms')
  })

  it('advertises editorial only for its installed Astro target', () => {
    const result = getRecipe({ name: 'editorial', framework: 'astro' })
    expect(result.data.found).toBe(true)
    expect(result.data.recipe?.frameworks).toEqual(['astro'])
    expect(result.text).toContain('lumen add editorial --target astro')
    for (const framework of ['react', 'elements'] as const) {
      expect(getRecipe({ name: 'editorial', framework }).data.found).toBe(false)
      expect(search({ query: 'editorial', kind: 'recipe', framework }).data.results).toEqual([])
    }
    expect(
      search({ query: 'editorial', kind: 'recipe', framework: 'astro' }).data.results.map(item => item.name)
    ).toContain('editorial')
  })

  it.each(['article-reading', 'captcha-field', 'legal-page', 'site-search-dialog', 'image-viewer'])(
    'advertises %s for each web adapter',
    name => {
      for (const framework of ['astro', 'react', 'elements'] as const) {
        const result = getRecipe({ name, framework })
        expect(result.data.found).toBe(true)
        expect(new Set(result.data.recipe?.frameworks)).toEqual(new Set(['astro', 'react', 'elements']))
        expect(result.text).toContain(`lumen add ${name} --target ${framework}`)
      }
    }
  )

  // share reads the ShareLinks result events with helpers from @santi020k/lumen-core.
  it.each([
    { name: 'code-example', dependencies: ['@santi020k/lumen-astro'] },
    { name: 'share', dependencies: ['@santi020k/lumen-astro', '@santi020k/lumen-core'] }
  ])('exposes $name setup and dependency metadata', ({ name, dependencies }) => {
    const result = getRecipe({ name, framework: 'astro' })

    expect(result.data.recipe?.frameworks).toEqual(['astro'])
    expect(getRecipe({ name, framework: 'react' }).data.found).toBe(false)
    expect(getRecipe({ name, framework: 'elements' }).data.found).toBe(false)
    expect(result.data.recipe?.dependencies).toEqual(dependencies)
    expect(result.data.recipe?.setup?.astro?.runtime).toBe('@santi020k/lumen-astro/runtime')
    expect(result.text).toContain('## Setup')
    expect(result.text).toContain(`Dependencies: ${dependencies.join(', ')}`)
    expect(result.text).toContain('Install @santi020k/lumen-astro')
  })

  it('returns a structured domain error for unknown recipes', () => {
    const result = getRecipe({ name: 'missing-recipe' })

    expect(result.isError).toBe(true)
    expect(result.data).toMatchObject({ found: false })
  })
})

describe('search', () => {
  it('filters kinds before limiting and reports the filtered total', () => {
    const complete = search({ query: 'button', limit: 100 })
    const expected = complete.data.results.filter(result => result.kind === 'component')
    const focused = search({ query: 'button', kind: 'component', framework: 'react', limit: 1 })
    expect(focused.data.results).toHaveLength(1)
    expect(focused.data.results[0]).toMatchObject({ kind: 'component', name: 'Button' })
    expect(focused.data.total).toBeGreaterThan(1)
    const all = search({ query: 'button', kind: 'component', limit: 100 })
    // The unfiltered list is capped at 100, so its components are the top filtered results, not all of them.
    expect(all.data.results.slice(0, expected.length)).toEqual(expected)
    expect(all.data.results).toHaveLength(Math.min(all.data.total, 100))
    expect(search({ query: 'button', kind: 'component', limit: 1 }).data.total).toBe(all.data.total)
    // Default searches return web components and reference kinds, so their filtered totals add up to the whole.
    const kindTotals = (['component', 'recipe', 'rule', 'token'] as const).map(
      kind => search({ query: 'button', kind, limit: 1 }).data.total
    )
    expect(kindTotals.reduce((sum, total) => sum + total, 0)).toBe(complete.data.total)
  })

  it.each([
    ['native-component', 'button'],
    ['recipe', 'theme'],
    ['rule', 'theme'],
    ['token', 'brand']
  ] as const)('keeps %s searches isolated', (kind, query) => {
    const result = search({ kind, query })

    expect(result.data.results.length).toBeGreaterThan(0)
    expect(result.data.results.every(match => match.kind === kind)).toBe(true)
  })

  it('enforces native-only results when platform is specified without affecting default or framework searches', () => {
    const composeScheduler = search({ platform: 'compose', query: 'scheduler' })
    const composeButton = search({ platform: 'compose', query: 'button' })
    const swiftuiDialog = search({ platform: 'swiftui', query: 'dialog' })
    const defaultScheduler = search({ query: 'scheduler' })
    const reactDialog = search({ framework: 'react', query: 'dialog' })

    expect(composeScheduler.data.results).toEqual([])

    for (const [result, platform] of [
      [composeButton, 'compose'],
      [swiftuiDialog, 'swiftui']
    ] as const) {
      expect(result.data.results.length).toBeGreaterThan(0)
      expect(result.data.results.every(match => match.kind === 'native-component')).toBe(true)
      expect(result.data.results.every(match => match.platforms?.includes(platform))).toBe(true)
      expect(
        result.data.results.some(match => match.kind === 'recipe' || match.kind === 'rule' || match.kind === 'token')
      ).toBe(false)
    }

    expect(defaultScheduler.data.results.some(match => match.kind === 'recipe')).toBe(true)
    expect(reactDialog.data.results.some(match => match.kind === 'component' && match.name === 'Dialog')).toBe(true)
  })

  it('searches native components across platforms for native-component kind while preserving web defaults', () => {
    const nativeCrossPlatform = search({ kind: 'native-component', query: 'symbol' })
    const wearableCrossPlatform = search({ kind: 'native-component', query: 'wearable action' })
    const defaultWeb = search({ limit: 100, query: 'button' })

    expect(nativeCrossPlatform.data.results.length).toBeGreaterThan(0)
    expect(nativeCrossPlatform.data.results.every(match => match.kind === 'native-component')).toBe(true)
    expect(nativeCrossPlatform.data.results.some(match => match.name === 'Symbol picker')).toBe(true)
    expect(wearableCrossPlatform.data.results.some(match => match.name === 'Wearable action')).toBe(true)
    expect(defaultWeb.data.results.some(match => match.kind === 'native-component')).toBe(false)
    expect(defaultWeb.data.results[0]).toMatchObject({ kind: 'component', name: 'Button' })
  })

  it('finds components by keyword', () => {
    const result = search({ query: 'button' })

    expect(result.text.toLowerCase()).toContain('button')
  })

  it('ranks an exact component name first', () => {
    const result = search({ query: 'button' })
    const firstResult = result.text.split('\n').find(line => line.startsWith('component:'))

    expect(firstResult).toContain('component: Button')
    expect(result.data.results[0]).toMatchObject({
      kind: 'component',
      matchedTerms: ['button'],
      name: 'Button'
    })
  })

  it('finds relevant components from a natural-language use case', () => {
    const result = search({ query: 'date input' })

    expect(result.text).toContain('DatePicker')
    expect(result.text).toContain('DateRangePicker')
    expect(result.data.results.find(item => item.name === 'DateRangePicker')?.matchedTerms).toEqual(['date', 'input'])
  })

  it.each([
    ['admin dashboard', ['DataTable', 'Sidebar']],
    ['booking calendar', ['Calendar', 'Schedule']],
    ['sortable table pagination', ['DataTable', 'Pagination']],
    ['dark mode theme', ['ThemeBuilder', 'ThemeToggle']]
  ])('returns useful partial matches for %s', (query, expectedNames) => {
    const names = search({ query }).data.results.map(result => result.name)

    expect(names).toEqual(expect.arrayContaining(expectedNames))
  })

  it('filters component contracts by framework', () => {
    const result = search({ framework: 'react', query: 'dialog hook' })

    expect(result.data.results[0]).toMatchObject({
      name: 'Dialog'
    })
    expect(result.data.results[0]?.frameworks).toContain('react')
  })

  it('honors the result limit', () => {
    const result = search({ limit: 1, query: 'input' })
    const resultLines = result.text.split('\n').filter(line => line.startsWith('component:'))

    expect(result.text).toContain('(showing 1)')
    expect(resultLines).toHaveLength(1)
  })

  it('errors on empty query', () => {
    expect(search({ query: '  ' }).isError).toBe(true)
  })

  it('returns a clear response when nothing matches', () => {
    expect(search({ query: 'definitely-not-in-lumen' }).text).toBe('No matches for "definitely-not-in-lumen".')
  })

  it('ranks a repeated word once, so the response stays small', () => {
    const result = search({ limit: 100, query: 'button '.repeat(20_000) })

    expect(result.data.results.length).toBeGreaterThan(0)
    expect(result.data.results.every(item => item.matchedTerms.join(' ') === 'button')).toBe(true)
    expect(result.data.results[0]).toMatchObject({ kind: 'component', name: 'Button' })
    expect(JSON.stringify(result).length).toBeLessThan(100_000)
  })

  it('ranks at most 32 distinct terms', () => {
    const filler = Array.from({ length: 40 }, (_, index) => `zq${index}`)

    expect(search({ query: [...filler, 'button'].join(' ') }).data.total).toBe(0)
    expect(search({ query: ['button', ...filler].join(' ') }).data.results[0]?.name).toBe('Button')
  })

  it('repeats at most 500 characters of a long query or unknown name', () => {
    const query = search({ query: 'button '.repeat(20_000) }).data.query

    expect(query).toBe(`${'button '.repeat(72).slice(0, 500)}…`)
    expect(getComponent({ name: 'Q'.repeat(10_000) }).text.length).toBeLessThan(1_000)
    expect(getNativeComponent({ name: 'Q'.repeat(10_000), platform: 'swiftui' }).text.length).toBeLessThan(1_000)
    expect(getRecipe({ name: 'q'.repeat(10_000) }).text.length).toBeLessThan(1_000)
  })
})

describe('getTokens and getRules', () => {
  it('returns deterministic snapshot metadata', () => {
    const result = getMeta()

    expect(result.text).toContain('Catalog hash:')
    expect(result.data.meta.catalogHash).toMatch(/^[a-f0-9]{64}$/)
  })

  it('returns tokens', () => {
    const result = getTokens()

    if (!('tokens' in result.data)) throw new Error('Expected the default token output.')

    const { tokens } = result.data

    expect(result.text).toContain('Semantic token names')
    expect(tokens.semantic).toContain('brand')
    expect(tokens.presets.names).toEqual(['default', 'glass'])
    expect(result.text).toContain('data-lumen-preset')
    expect(tokens.chart.series1).toBeDefined()
    expect(result.text).toContain('Data visualization tokens')
    expect(tokens.spacing.md).toBe(12)
    expect(tokens.spacingRoles).toEqual({ group: 'lg', inset: 'xl', page: '3xl', related: 'sm', section: '2xl' })
    expect(tokens.spacing['5xl']).toBe(96)
    expect(result.text).toContain('--ui-space-section')
    expect(result.text).toContain('surfaces own padding')
  })

  it('returns type roles with their CSS variables', () => {
    const result = getTokens()

    if (!('tokens' in result.data)) throw new Error('Expected the default token output.')

    const { typeScale } = result.data.tokens

    expect(Object.keys(typeScale)).toEqual([
      'display',
      'headline',
      'title',
      'title-sm',
      'lead',
      'body',
      'body-md',
      'body-sm',
      'label',
      'caption',
      'micro'
    ])
    expect(typeScale.display).toMatchObject({ fontSize: 36, heading: true, maxFontSize: 64 })
    expect(typeScale['body-sm']).toMatchObject({ fontSize: 14, heading: false, lineHeight: 1.5 })
    expect(result.text).toContain('- display: 36px growing to 64px, line height 1.05, heading face; --ui-text-display')
    expect(result.text).toContain('Never set a literal font-size.')
  })

  it('labels every native theme API in theme detail, including GPUI', () => {
    const { text } = getTokens({ theme: 'studio' })

    expect(text).toContain('GPUI LumenPreset::Studio')
    expect(text).not.toContain('undefined LumenPreset')
  })

  it('returns rules', () => {
    const result = getRules()

    expect(result.text.length).toBeGreaterThan(0)
    expect(result.data.rules).toContain('# Lumen UI')
  })

  it('rules point agents at components consumers tend to rebuild', () => {
    const { rules } = getRules().data

    for (const name of ['ErrorBoundary', 'TextRoll', 'KanbanBoard', 'LumenImageComparison', 'ui:kanban-move-request'])
      expect(rules).toContain(name)
  })

  it('errors when a custom snapshot has no bundled rules', () => {
    expect(getRules({ ...loadLumenData(), rules: '' }).isError).toBe(true)
  })
})

describe('catalog freshness and diagnostics', () => {
  it('returns stable fingerprints for every component and recipe', () => {
    const data = loadLumenData()
    const result = getCatalogManifest()

    expect(Object.keys(result.data.manifest.components)).toHaveLength(data.components.length)
    expect(Object.values(result.data.manifest.components)).toEqual(
      expect.arrayContaining([expect.stringMatching(/^[a-f0-9]{64}$/)])
    )
    expect(Object.keys(result.data.manifest.recipes)).toHaveLength(data.recipes.length)
  })

  it('reports unchanged and changed client manifests', () => {
    const current = getCatalogManifest().data
    const unchanged = diffCatalog({
      baseline: current.manifest,
      baselineCatalogHash: current.catalogHash
    })
    const changed = diffCatalog({
      baseline: {
        components: {
          ...current.manifest.components,
          Button: '0'.repeat(64),
          RemovedComponent: '1'.repeat(64),
          constructor: '2'.repeat(64),
          toString: '3'.repeat(64),
          valueOf: '4'.repeat(64)
        },
        recipes: current.manifest.recipes
      }
    })

    expect(unchanged.data.unchanged).toBe(true)
    expect(changed.data.components.changed).toContain('Button')
    expect(changed.data.components.removed).toEqual(
      expect.arrayContaining(['RemovedComponent', 'constructor', 'toString', 'valueOf'])
    )
  })

  it('reports a healthy bundled snapshot and detects corruption', () => {
    const data = loadLumenData()

    expect(diagnose().data.status).toBe('healthy')
    expect(
      diagnose({
        ...data,
        meta: { ...data.meta, componentCount: 0 }
      }).data.status
    ).toBe('issues')
  })

  it('reports ArkUI pilot coverage beside the other native platforms', () => {
    const data = loadLumenData()
    const result = diagnose()

    expect(result.data.status).toBe('healthy')
    expect(result.data.nativeCoverage.harmonyos).toBe(132)
    expect(Object.keys(result.data.nativeCoverage).sort()).toEqual(['compose', 'harmonyos', 'react-native', 'swiftui'])
    expect(result.data.nativeCoverage.compose).toBe(
      data.nativeComponents.filter(component => component.implementations.compose).length
    )
    expect(result.text).toContain(
      `Native coverage — React Native: ${result.data.nativeCoverage['react-native']}, ` +
        `SwiftUI: ${result.data.nativeCoverage.swiftui}, Compose: ${result.data.nativeCoverage.compose}, ` +
        'ArkUI (pilot): 132'
    )
  })

  it('checks manifest presence using own properties when components use Object.prototype names', () => {
    const data = loadLumenData()
    const firstComponent = data.components[0]
    const firstNativeComponent = data.nativeComponents[0]

    if (!firstComponent || !firstNativeComponent) {
      throw new Error('Expected bundled web and native components')
    }

    const missingWebManifest = diagnose({
      ...data,
      components: [{ ...firstComponent, name: 'toString' }],
      meta: { ...data.meta, componentCount: 1 }
    })
    const missingNativeManifest = diagnose({
      ...data,
      meta: { ...data.meta, nativeComponentCount: 1 },
      nativeComponents: [{ ...firstNativeComponent, name: 'constructor' }]
    })

    expect(missingWebManifest.data.status).toBe('issues')
    expect(missingWebManifest.data.checks.find(check => check.name === 'component-manifest')?.status).toBe('fail')
    expect(missingNativeManifest.data.status).toBe('issues')
    expect(missingNativeManifest.data.checks.find(check => check.name === 'native-component-manifest')?.status).toBe(
      'fail'
    )
  })
})

describe('Dioxus contracts', () => {
  const withoutDioxus = (name: string): LumenData => {
    const data = loadLumenData()

    return {
      ...data,
      components: data.components.map(component => {
        if (component.name !== name) return component

        const { dioxus: _dioxus, ...webOnly } = component

        return webOnly
      })
    }
  }

  it('bundles a lumen-dioxus contract for every catalog component', async () => {
    const data = loadLumenData()
    const button = resolveComponent('Button', data)?.dioxus

    expect(data.components.every(component => component.dioxus?.available)).toBe(true)
    expect(data.dioxus?.version).toMatch(/^\d+\.\d+\.\d+/)
    expect(data.meta.packageVersions['lumen-dioxus']).toBe(data.dioxus?.version)
    expect(data.meta.packages).toContain('lumen-dioxus')
    expect(data.dioxus?.features).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ default: true, name: 'icon-names' }),
        expect.objectContaining({ default: false, name: 'brand-icons' })
      ])
    )
    expect(data.dioxus?.groups.map(group => group.name)).toEqual(
      expect.arrayContaining(['charts', 'content', 'foundation', 'navigation'])
    )
    expect(button).toMatchObject({
      crate: 'lumen-dioxus',
      docsUrl: 'https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/foundation.md#button',
      group: 'foundation',
      importStatement: 'use lumen_dioxus::prelude::*;',
      install: 'cargo add lumen-dioxus',
      language: 'rust',
      sourceFile: 'packages/dioxus/src/button.rs'
    })
    const source = await fs.promises.readFile(new URL('../../dioxus/src/button.rs', import.meta.url), 'utf8')
    const variants = source.split('pub enum ButtonVariant {')[1]?.split('}')[0] ?? ''
    const names = Array.from(variants.matchAll(/^[ \t]*([A-Z][A-Za-z0-9]*),/gmu), match => match[1])
    expect(names).toContain('Default')
    const variant = button?.props.find(prop => prop.name === 'variant')
    expect(variant).toMatchObject({ default: 'Default', type: 'ButtonVariant' })
    expect(Array.from((variant?.description ?? '').matchAll(/`([^`]+)`/gu), match => match[1])).toEqual(names)
    expect(button?.props).toContainEqual({
      default: 'None',
      description: '`Pill` for rounded ends, otherwise the theme radius',
      name: 'shape',
      type: 'Option<ButtonShape>'
    })
    expect(button?.example).toContain('use lumen_dioxus::prelude::*;')
    expect(button?.example).toContain('rsx!')
    expect(button?.setup).toContain('LumenTheme')

    for (const component of data.components) {
      expect(component.dioxus?.docsUrl, `${component.name} reference`).toMatch(
        /^https:\/\/github\.com\/santi020k\/lumen\/blob\/main\/packages\/dioxus\/docs\/components\/[a-z]+\.md#[a-z0-9]+$/
      )
      expect(component.dioxus?.sourceFile, `${component.name} source`).toMatch(/^packages\/dioxus\/src\/.+\.rs$/)
    }
  })

  it('fingerprints Dioxus contracts in the catalog manifest', () => {
    const data = loadLumenData()
    const button = resolveComponent('Button', data)

    if (!button) throw new Error('Missing Button fixture')

    expect(createHash('sha256').update(JSON.stringify(button)).digest('hex')).toBe(
      data.catalogManifest.components.Button
    )
    expect(
      createHash('sha256')
        .update(JSON.stringify({ ...button, dioxus: undefined }))
        .digest('hex')
    ).not.toBe(data.catalogManifest.components.Button)
  })

  it('returns Rust usage with crate setup, props, an example, notes, and renderer notes', () => {
    const result = getComponent({ framework: 'dioxus', name: 'Button' })
    // Button's reference section has plain notes only; Accordion documents renderer deviations.
    const accordion = getComponent({ framework: 'dioxus', name: 'Accordion' })

    expect(accordion.text).toContain('## Renderer notes')
    expect(accordion.text).toContain('Blitz neither toggles nor hides `details` content')

    expect(result.isError).toBeFalsy()
    expect(result.text).toContain('# Button')
    expect(result.text).toContain('Framework: dioxus')
    expect(result.text).toContain('Install: cargo add lumen-dioxus')
    expect(result.text).toContain('Crate features: icon-names (default), locale-data (default), brand-icons, fonts')
    expect(result.text).toContain('Import: use lumen_dioxus::prelude::*;')
    expect(result.text).toContain('- `variant`: `ButtonVariant` (default: Default)')
    expect(result.text).toContain('```rust')
    expect(result.text).toContain('## Notes')
    expect(result.text).toContain('Dioxus Native keeps the regular button.')
    expect(result.text).toContain('## Shared notes (Foundation components)')
    expect(result.text).not.toContain('## Rust source')
    expect(result.text).not.toContain('@santi020k/lumen-astro')
    expect(result.data.component).toMatchObject({
      framework: {
        crate: 'lumen-dioxus',
        group: { name: 'foundation', title: 'Foundation components' },
        language: 'rust'
      },
      frameworks: ['astro', 'elements', 'react', 'dioxus'],
      name: 'Button'
    })
    expect(result.data.component).not.toHaveProperty('framework.sourceFile')
    expect(result.data.component).not.toHaveProperty('apiReference')
  })

  it('supports compact summary and source detail', () => {
    const summary = getComponent({ detail: 'summary', framework: 'dioxus', name: 'Button' })
    const source = getComponent({ detail: 'source', framework: 'dioxus', name: 'Button' })

    expect(summary.text).not.toContain('## Example')
    expect(summary.data.component?.framework).toEqual({
      available: true,
      crate: 'lumen-dioxus',
      docsUrl: 'https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/foundation.md#button'
    })
    expect(source.text).toContain('## Rust source')
    expect(source.text).toContain('`packages/dioxus/src/button.rs`')
    expect(source.data.component).toMatchObject({
      framework: {
        sourceFile: 'packages/dioxus/src/button.rs',
        sourceUrl: 'https://github.com/santi020k/lumen/blob/main/packages/dioxus/src/button.rs'
      }
    })
  })

  it('keeps compound parts, extra tables, and shared group notes', () => {
    const command = getComponent({ framework: 'dioxus', name: 'Command' })
    const group = getComponent({ framework: 'dioxus', name: 'CheckboxGroup' })
    const code = getComponent({ framework: 'dioxus', name: 'Code' })

    expect(command.text).toContain('Props: none listed in the reference section.')
    expect(command.text).toContain('| `CommandInput` |')
    expect(group.text).toContain('`CheckboxGroupItem` is a labelled checkbox row for the group:')
    const groupFramework = group.data.component?.framework
    const groupProps = groupFramework && 'props' in groupFramework ? groupFramework.props.map(prop => prop.name) : []

    expect(groupProps).toContain('legend')
    expect(groupProps).not.toContain('indeterminate')
    expect(code.text).toContain('## Shared notes (Content)')
    expect(code.text).toContain('`lumen_dioxus::Code`')
  })

  it('reports unknown and unavailable Dioxus components as domain errors', () => {
    const unknown = getComponent({ framework: 'dioxus', name: 'Nope' })
    const unavailable = getComponent({ framework: 'dioxus', name: 'Button' }, withoutDioxus('Button'))

    expect(unknown.isError).toBe(true)
    expect(unknown.text).toContain('Unknown component "Nope"')
    expect(unavailable).toMatchObject({
      data: { found: false, message: 'Button is not available for dioxus.' },
      isError: true
    })
  })

  it('lists and filters components by Dioxus availability', () => {
    const data = loadLumenData()
    const all = listComponents({ detail: 'descriptions', framework: 'dioxus' })
    const filtered = listComponents({ framework: 'dioxus', query: 'date range' })
    const partial = listComponents({ framework: 'dioxus' }, withoutDioxus('Button'))

    expect(all.data.count).toBe(data.components.length)
    expect(
      listedEntries(all).every(entry => entry.frameworks === undefined || entry.frameworks.includes('dioxus'))
    ).toBe(true)
    expect(listedNames(filtered)).toContain('DateRangePicker')
    expect(partial.data.count).toBe(data.components.length - 1)
    expect(listedNames(partial)).not.toContain('Button')
    expect(
      listedEntries(listComponents({ detail: 'descriptions', framework: 'react' }, withoutDioxus('Button')))
    ).toContainEqual(expect.objectContaining({ frameworks: ['astro', 'elements', 'react'], name: 'Button' }))
    expect(listComponents({ detail: 'descriptions', framework: 'react' }, withoutDioxus('Button')).text).toContain(
      'Button — '
    )
  })

  it('searches Dioxus contracts without web-only recipes', () => {
    const results = search({ framework: 'dioxus', limit: 5, query: 'searchable select options' }).data.results
    const snapshot = loadLumenData()
    const sentinel = {
      ...snapshot,
      components: snapshot.components.map(component =>
        component.name === 'Button' && component.dioxus
          ? {
              ...component,
              dioxus: {
                ...component.dioxus,
                props: [{ default: '', description: 'Rust-only sentinel', name: 'marmalade', type: 'bool' }]
              }
            }
          : component
      )
    }
    const rustProps = search({ framework: 'dioxus', kind: 'component', query: 'marmalade' }, sentinel).data.results
    const webProps = search({ framework: 'react', kind: 'component', query: 'marmalade' }, sentinel).data.results
    const scheduler = search({ framework: 'dioxus', query: 'scheduler' }).data.results

    expect(results.map(result => result.name)).toContain('Combobox')
    expect(results.every(result => result.frameworks?.includes('dioxus') ?? true)).toBe(true)
    expect(rustProps.map(result => result.name)).toEqual(['Button'])
    expect(webProps).toEqual([])
    expect(listComponents({ framework: 'dioxus', query: 'marmalade' }, sentinel).data.count).toBe(1)
    expect(scheduler.some(result => result.kind === 'recipe')).toBe(false)
    expect(search({ query: 'scheduler' }).data.results.some(result => result.kind === 'recipe')).toBe(true)
    expect(
      search({ framework: 'dioxus', kind: 'component', query: 'button' }, withoutDioxus('Button')).data.results.map(
        result => result.name
      )
    ).not.toContain('Button')
  })

  it('keeps recipes web-only', () => {
    const result = getRecipe({ framework: 'dioxus', name: 'scheduler' })

    expect(result).toMatchObject({
      data: {
        found: false,
        message: 'Recipe "scheduler" supports astro, react, elements; dioxus starter files are not available.'
      },
      isError: true
    })
    expect(getRecipe({ framework: 'dioxus', name: 'all-components' }).text).toBe(
      'Recipe "all-components" supports astro, elements, react; dioxus starter files are not available.'
    )
    expect(getRecipe({ framework: 'dioxus', name: 'nope' }).text).toContain('Unknown recipe "nope"')
  })

  it('reports Dioxus coverage and contract health', () => {
    const data = loadLumenData()
    const result = diagnose()
    const button = resolveComponent('Button', data)

    if (!button?.dioxus) throw new Error('Missing Button Dioxus fixture')

    const brokenContract = diagnose({
      ...data,
      components: data.components.map(component =>
        component.name === 'Button' && component.dioxus
          ? { ...component, dioxus: { ...component.dioxus, example: ' ' } }
          : component
      )
    })
    const unknownGroup = diagnose({
      ...data,
      components: data.components.map(component =>
        component.name === 'Button' && component.dioxus
          ? { ...component, dioxus: { ...component.dioxus, group: 'missing' } }
          : component
      )
    })
    const staleVersion = diagnose({
      ...data,
      meta: { ...data.meta, packageVersions: { ...data.meta.packageVersions, 'lumen-dioxus': '0.0.1' } }
    })

    expect(result.data.status).toBe('healthy')
    expect(result.data.frameworkCoverage.dioxus).toBe(data.components.length)
    expect(result.text).toContain(`Dioxus: ${data.components.length}`)
    expect(result.data.checks).toContainEqual(expect.objectContaining({ name: 'dioxus-contracts', status: 'pass' }))
    expect(diagnose(withoutDioxus('Button')).data.frameworkCoverage.dioxus).toBe(data.components.length - 1)
    expect(brokenContract.data.checks.find(check => check.name === 'dioxus-contracts')?.status).toBe('fail')
    expect(unknownGroup.data.status).toBe('issues')
    expect(staleVersion.data.checks.find(check => check.name === 'dioxus-crate-version')?.status).toBe('fail')
  })
})

describe('getComponents', () => {
  const rootImport = "from '@santi020k/lumen-react'"

  it('resolves names from other libraries and suggests the closest components for unknown ones', () => {
    const result = getComponents({ framework: 'react', names: ['Modal', 'Dialog', 'Snackbar', 'TextArea', 'Hologram'] })
    const parsed = componentsOutputSchema.parse(result.data)

    expect(parsed.components.map(component => component.name)).toEqual(['Dialog', 'Toast', 'Textarea'])
    expect(parsed.resolved).toEqual([
      { name: 'Dialog', requested: 'Modal' },
      { name: 'Toast', requested: 'Snackbar' },
      { name: 'Textarea', requested: 'TextArea' }
    ])
    expect(result.text).toContain('- Modal is Dialog')
    expect(parsed.missing.map(entry => entry.name)).toEqual(['Hologram'])
    expect(getComponents({ framework: 'react', names: ['Dialog'] }).data.resolved).toBeUndefined()
  })

  it('names the closest components for a misspelled or unknown name', () => {
    const [menu, rating] = getComponents({ framework: 'react', names: ['Kebab Menu', 'Star Rating', 'Dialog'] }).data
      .missing

    expect(menu?.suggestions).toContain('DropdownMenu')
    expect(menu?.suggestions?.length).toBeLessThanOrEqual(3)
    expect(menu?.message).toContain('Closest Lumen components:')
    expect(rating?.suggestions?.[0]).toBe('Rating')
  })

  it('returns several react contracts with one merged import block', () => {
    const result = getComponents({ framework: 'react', names: ['Dialog', 'Select', 'dialog', 'Toast'] })
    const { foundation } = loadLumenData().setup.targets.react.styles

    expect(result.isError).toBeUndefined()
    expect(result.data.components.map(component => component.name)).toEqual(['Dialog', 'Select', 'Toast'])
    expect(result.data.missing).toEqual([])
    expect(
      result.data.imports.filter(line => line.endsWith(rootImport) || line.endsWith(`${rootImport};`))
    ).toHaveLength(1)
    expect(result.data.imports.join('\n')).toContain('Select')
    expect(result.data.styles[0]).toBe(`import '${foundation ?? ''}'`)
    expect(new Set(result.data.styles).size).toBe(result.data.styles.length)
    expect(result.text).toContain('## Imports')
    expect(componentsOutputSchema.parse(result.data).framework).toBe('react')
  })

  it('bundles the static React definitions in the examples once, including nested JSX', () => {
    const result = getComponents({
      framework: 'react',
      names: ['Icon', 'VisuallyHidden', 'SidebarItem', 'Graphic', 'StatIcon']
    })
    const parsed = componentsOutputSchema.parse(result.data)

    expect(parsed.icons?.map(icon => icon.name)).toEqual(['search', 'wand-sparkles', 'inbox', 'sparkles', 'users'])
    expect(parsed.imports).toContain(
      "import { Icon, Search, WandSparkles, Inbox, Sparkles, Users } from '@santi020k/lumen-react/icons'"
    )
    expect(parsed.imports.filter(line => line.endsWith(rootImport)).join(' ')).not.toMatch(/\bIcon\b/u)
    expect(parsed.styles.filter(line => line.endsWith("/icon.css'"))).toHaveLength(1)
    expect(result.text).toContain('## Icons in examples')
    expect(result.text).toContain('<Icon icon={Search} label="Search" />')
    expect(result.text).toContain('icon={<Icon icon={Inbox} />}')
    expect(result.text).toContain('<Icon icon={Sparkles} decorative size="xl" />')
    expect(result.text).not.toContain('<Icon name=')
    expect(result.data.setup).toContain('For a name chosen at runtime')
    const renderer = result.data.components.find(entry => entry.name === 'Icon')
    expect(renderer).toMatchObject({ typesFile: 'node_modules/@santi020k/lumen-react/dist/icons.d.ts' })
    const props = renderer?.props?.map(prop => prop.name)
    expect(props).toContain('icon')
    expect(props).not.toContain('name')
  })

  it('includes Astro and Elements icon dependencies even when Icon was not requested', () => {
    const astro = getComponents({ framework: 'astro', names: ['Graphic'] })
    const elements = getComponents({ framework: 'elements', names: ['Graphic'] })

    expect(astro.data.icons).toEqual([{ code: '<Icon name="sparkles" />', name: 'sparkles' }])
    expect(astro.data.imports).toContain("import { Graphic, Icon } from '@santi020k/lumen-astro'")
    expect(astro.data.styles).toEqual([])
    expect(elements.data.icons).toEqual([{ code: '<lumen-icon name="sparkles"></lumen-icon>', name: 'sparkles' }])
    expect(elements.data.styles).toContain("import '@santi020k/lumen-elements/styles/components/icon.css'")
    expect(elements.data.imports).toEqual(["import { defineLumenElements } from '@santi020k/lumen-elements/define'"])
  })

  it('keeps SpeedDial action keys as strings without adding unused React imports', () => {
    const result = getComponents({ framework: 'react', names: ['SpeedDial'] })

    expect(result.data.icons).toEqual([
      { code: 'icon: "file-plus-corner"', name: 'file-plus-corner' },
      { code: 'icon: "folder-plus"', name: 'folder-plus' }
    ])
    expect(result.data.imports.join('\n')).not.toContain('/icons')
  })

  it('rewrites nested icons in source order even when the parent name comes last', () => {
    const example = '<Icon children={<Icon name="search" />} name="menu" label="Name" />'
    expect(readExampleIcons(example, 'react', loadLumenData()).example).toBe(
      '<Icon children={<Icon icon={Search} />} icon={Menu} label="Name" />'
    )
  })

  it('ignores long unknown icon names and nonliteral action values', () => {
    const unknown = 'not-an-icon-'.repeat(20_000)
    const example = `<SpeedDial actions={[{ icon: "${unknown}" }, { icon: "menu" + suffix }]} /><Icon name="${unknown}" />`
    const result = readExampleIcons(example, 'react', loadLumenData())

    expect(result.example).toBe(example)
    expect(result.icons.size).toBe(0)
  })

  it('offers each common trigger once and keeps its optional imports separate', () => {
    const result = getComponents({ framework: 'react', names: ['AppHeader', 'Drawer', 'DropdownMenu'] })
    const { icons, imports, optionalIconImports, styles } = componentsOutputSchema.parse(result.data)

    expect(icons).toEqual([
      { code: '<Icon icon={Menu} />', name: 'menu', optional: true },
      { code: '<Icon icon={Ellipsis} />', name: 'ellipsis', optional: true }
    ])
    expect(optionalIconImports).toEqual([
      "import { Icon, Menu, Ellipsis } from '@santi020k/lumen-react/icons'",
      "import '@santi020k/lumen-react/styles/components/icon.css'"
    ])
    expect(imports.join('\n')).not.toContain('/icons')
    expect(styles.join('\n')).not.toContain('/icon.css')
    expect(result.text).toContain('## Optional trigger icons')
    expect(getComponents({ framework: 'react', names: ['Icon', 'Drawer'] }).data.optionalIconImports).toEqual([
      "import { Menu } from '@santi020k/lumen-react/icons'"
    ])
  })

  it('skips summaries, deferred components and non-web contracts', () => {
    const summary = getComponents({ detail: 'summary', framework: 'react', names: ['Icon', 'Drawer'] })

    expect(summary.data.icons).toBeUndefined()
    expect(getComponents({ framework: 'dioxus', names: ['Icon', 'Drawer'] }).data.icons).toBeUndefined()
    const names = [
      'Button',
      ...Array.from({ length: maxBatchComponents - 1 }, (_, i) => `Missing${i}`),
      'Graphic',
      'Drawer'
    ]
    const result = getComponents({ framework: 'react', names })

    expect(result.data.deferred).toEqual(['Graphic', 'Drawer'])
    expect(result.data.icons).toBeUndefined()
    expect(result.data.optionalIconImports).toBeUndefined()
    expect(result.text).not.toContain('/icons')
  })

  it('preserves runtime names, skips unknown definitions and aliases conflicting React bindings', () => {
    const data = loadLumenData()
    const example = [
      '<Icon name={current} />',
      '<Icon name="brand:github" />',
      '<Icon name="unknown-icon-name" />',
      '<Icon name={"calendar"} />',
      '<!-- <Icon name="menu" /> -->',
      '<Input name="search" />'
    ].join('\n')
    const components = data.components.map(component => {
      if (component.name !== 'Icon') return component

      const { frameworkDetails } = component

      return {
        ...component,
        frameworkDetails: { ...frameworkDetails, react: { ...frameworkDetails.react, example } }
      }
    })
    const result = getComponents({ framework: 'react', names: ['Icon'] }, { ...data, components })

    expect(result.data.icons).toEqual([
      { code: '<Icon name="brand:github" />', name: 'brand:github' },
      { code: '<Icon icon={CalendarIcon} />', name: 'calendar' }
    ])
    expect(result.data.imports).toContain("import { Icon } from '@santi020k/lumen-react'")
    expect(result.data.imports).toContain("import { Calendar as CalendarIcon } from '@santi020k/lumen-react/icons'")
    expect(result.text).toContain('<Icon name={current} />')
    expect(result.text).toContain('<Icon name="unknown-icon-name" />')
    const icon = result.data.components[0]
    expect(icon).toHaveProperty('typesFile', 'node_modules/@santi020k/lumen-react/dist/types/icon.d.ts')
    expect(icon).toHaveProperty('props', expect.arrayContaining([expect.objectContaining({ name: 'name' })]))
  })

  it('points React contracts at the generated per-component declaration file', () => {
    const typesFile = (framework: 'astro' | 'react', name: string): unknown => {
      const component = getComponents({ framework, names: [name] }).data.components[0]

      return component && 'typesFile' in component ? component.typesFile : undefined
    }

    expect(typesFile('react', 'Dialog')).toBe('node_modules/@santi020k/lumen-react/dist/types/dialog.d.ts')
    expect(typesFile('react', 'QRCode')).toBe('node_modules/@santi020k/lumen-react/dist/types/qr-code.d.ts')
    expect(typesFile('astro', 'Dialog')).toBeUndefined()
    expect(getComponent({ framework: 'react', name: 'Dialog' }).text).toContain(
      'Types: node_modules/@santi020k/lumen-react/dist/types/dialog.d.ts'
    )
  })

  it('scopes each entry to the framework and lists shared imports, styles and hooks once', () => {
    const result = getComponents({ framework: 'react', names: ['Drawer', 'Sheet', 'Dialog'] })
    const catalogFields = ['category', 'collections', 'dependencies', 'framework', 'frameworks', 'kebab', 'recipes']

    for (const component of result.data.components) {
      expect(catalogFields.filter(field => field in component)).toEqual([])
      expect(component).not.toHaveProperty('types')
    }

    const [drawer, sheet, dialog] = result.data.components

    expect(drawer).toMatchObject({ hook: 'useDialog', name: 'Drawer' })
    expect(sheet).toMatchObject({ hook: 'useDialog', name: 'Sheet' })
    expect(dialog).toMatchObject({ behavior: { mode: 'built-in' }, name: 'Dialog' })
    expect(dialog).not.toHaveProperty('hook')

    expect(Object.keys(result.data.hooks ?? {})).toEqual(['useDialog'])
    expect(result.data.hooks?.useDialog?.options?.some(option => option.defaultValue === '-')).toBe(false)
    expect(result.text.match(/### useDialog/g)).toHaveLength(1)
    expect(result.text).not.toContain('Package: @santi020k/lumen-react')
    expect(componentsOutputSchema.parse(result.data).framework).toBe('react')
  })

  it('folds a prop API reference row into the prop with its allowed values', () => {
    const [badge] = getComponents({ framework: 'react', names: ['Badge'] }).data.components
    // typesFile is React-only, so it narrows the entry to a web component and its props to BatchProp.
    const variant = badge && 'typesFile' in badge ? badge.props?.find(prop => prop.name === 'variant') : undefined

    expect(variant).toMatchObject({ defaultValue: '"default"', type: 'BadgeVariant' })
    expect(variant?.values).toContain('"secondary"')
    expect(badge && 'apiReference' in badge ? (badge.apiReference ?? []).map(row => row.attribute) : []).not.toContain(
      'variant'
    )
  })

  it('lists an attribute row that several components repeat once', () => {
    const names = loadLumenData()
      .components.slice(0, maxBatchComponents)
      .map(component => component.name)
    const result = getComponents({ framework: 'react', names })
    const shared = result.data.sharedApiReference ?? []
    const sharedNames = new Set(shared.map(row => row.attribute))

    expect(shared.length).toBeGreaterThan(0)
    expect(sharedNames.size).toBe(shared.length)

    for (const component of result.data.components) {
      const own = 'apiReference' in component ? (component.apiReference ?? []) : []
      const referenced = 'sharedAttributes' in component ? (component.sharedAttributes ?? []) : []

      expect(own.filter(row => sharedNames.has(row.attribute))).toEqual([])
      expect(referenced.filter(name => !sharedNames.has(name))).toEqual([])
    }
  })

  it(`defers components past ${maxWebBatchCharacters} characters to a later call`, () => {
    const data = loadLumenData()
    const largest = [...data.components]
      .sort((a, b) => JSON.stringify(b).length - JSON.stringify(a).length)
      .slice(0, maxBatchComponents)
      .map(component => component.name)
    const first = getComponents({ framework: 'react', names: largest })
    const { components, deferred } = first.data

    expect(deferred.length).toBeGreaterThan(0)
    expect(components.length + deferred.length + first.data.missing.length).toBe(maxBatchComponents)
    // Web batches are measured as the text the model reads; shared imports and hooks come on top.
    expect(first.text.length).toBeLessThanOrEqual(maxWebBatchCharacters + 6000)
    expect(first.text).toContain(`Call lumen_get_components again with: ${deferred.join(', ')}, at the same detail`)

    const second = getComponents({ framework: 'react', names: deferred.slice(0, 3) })

    expect(second.data.components.map(component => component.name)).toEqual(deferred.slice(0, 3))
  })

  it(`keeps structured web batches under ${maxBatchCharacters} characters of JSON`, () => {
    const data = loadLumenData()
    const largest = [...data.components]
      .sort((a, b) => JSON.stringify(b).length - JSON.stringify(a).length)
      .slice(0, maxBatchComponents)
      .map(component => component.name)
    const text = getComponents({ framework: 'react', names: largest }, data)
    const structured = getComponents({ framework: 'react', names: largest }, data, { structured: true })

    expect(structured.data.deferred.length).toBeGreaterThan(text.data.deferred.length)
    expect(JSON.stringify(structured.data.components).length).toBeLessThanOrEqual(maxBatchCharacters + 2_000)
  })

  it('deduplicates spellings and missing names before spending contract slots', () => {
    const names = [
      ...Array.from({ length: maxBatchComponents }, () => 'Button'),
      'SiteHeader',
      'site-header',
      'MissingOne',
      'MissingOne',
      'LanguageToggle'
    ]
    const result = getComponents({ framework: 'astro', names, includeSetup: true })
    expect(result.data.components.map(entry => entry.name)).toEqual(['Button', 'SiteHeader', 'LanguageToggle'])
    expect(result.data.missing.map(entry => entry.name)).toEqual(['MissingOne'])
    expect(result.data.deferred).toEqual([])
  })

  it(`defers names past ${maxBatchComponents} instead of dropping them`, () => {
    const names = loadLumenData()
      .components.filter(component => component.frameworkDetails.react.available)
      .slice(0, maxBatchComponents + 3)
      .map(component => component.name)
    const result = getComponents({ detail: 'summary', framework: 'react', names: [...names, names[0] ?? ''] })

    expect(result.data.components).toHaveLength(maxBatchComponents)
    expect(result.data.deferred).toEqual(names.slice(maxBatchComponents))
    expect(result.text).toContain(`Call lumen_get_components again with: ${names.slice(maxBatchComponents).join(', ')}`)
  })

  it('fits a 27-component dashboard screen in one text result', () => {
    const screen = ['AppHeader', 'Button', 'ThemeToggle', 'Drawer', 'Stat', 'Progress', 'Alert', 'Badge', 'Avatar']
      .concat(['Card', 'Table', 'Input', 'Select', 'Dialog', 'AlertDialog', 'Field', 'RadioGroup', 'Textarea'])
      .concat(['Toast', 'DropdownMenu', 'Sheet', 'Tabs', 'Switch', 'Empty', 'Timeline', 'Label', 'PageHeader'])
    const result = getComponents({ framework: 'react', names: screen })

    expect(result.data.deferred).toEqual([])
    // Claude Code caps a tool result at 25,000 tokens, about 100,000 characters.
    expect(result.text.length).toBeLessThan(80_000)

    const combined = getComponents({ framework: 'react', includeSetup: true, names: screen })
    const parsed = componentsOutputSchema.parse(combined.data)

    expect(parsed.deferred).toEqual([])
    expect(parsed.missing).toEqual([])
    expect(parsed.components).toEqual(result.data.components)
    expect(parsed.hooks).toEqual(result.data.hooks)
    expect(parsed.types).toEqual(result.data.types)
    expect(parsed.styles).toEqual(result.data.styles)
    const reactVersion = loadLumenData().meta.packageVersions['@santi020k/lumen-react']
    expect(parsed.setup).toContain(`@santi020k/lumen-react@${reactVersion}`)
    expect(combined.text).toContain('## Types')
    expect(combined.text).toContain('## Related parts')
    expect(combined.text).toContain('onClick={toggleTheme}')
    expect(combined.text).toContain('Keyboard (built in)')
    expect(combined.text.length).toBeLessThan(result.text.length)
    // This is one tool response. Only the authenticated benchmark measures all calls in a build.
    expect(combined.text.length).toBeLessThan(50_000)
  })

  it('adds the runtime for the accepted components and preserves existing batch setup', () => {
    const setup = (framework: 'astro' | 'elements' | 'react', names: string[]) =>
      getComponents({ framework, includeSetup: true, names }).data.setup

    expect(setup('astro', ['Button'])).toContain('Static components need no runtime')
    expect(setup('astro', ['Dialog'])).toContain('<UIPrimitives />')
    expect(setup('elements', ['Button', 'Button', 'UnknownName', 'Badge'])).toContain(
      'defineLumenElements(["Button", "Badge"])'
    )
    expect(setup('react', ['Icon'])).toContain('The static Icon takes the icon prop')
    expect(setup('react', ['UnknownName'])).toBeUndefined()
    expect(getComponents({ framework: 'react', names: ['Button'] }).data.setup).toBeUndefined()
  })

  it('registers and styles compound Elements examples without a second global registration', () => {
    const result = getComponents({ framework: 'elements', includeSetup: true, names: ['Dialog', 'Graphic', 'Badge'] })

    expect(result.data.setup).toContain('"DialogTitle"')
    expect(result.data.setup).toContain('"Icon"')
    expect(result.data.styles).toContain("import '@santi020k/lumen-elements/styles/components/dialog-title.css'")
    expect(result.text).not.toContain('Call defineLumenElements()')
    expect(result.text).toContain('`dot` boolean = false')
  })

  it('drops behavior sentences the combined setup covers and keeps component-specific ones', () => {
    const snapshot = loadLumenData()
    const dialog = resolveComponent('Dialog', snapshot)
    const behavior = dialog?.frameworkDetails.elements.behavior

    if (!dialog || !behavior) throw new Error('Missing Dialog Elements behavior fixture')
    const setup = 'Call defineLumenElements() once before rendering Lumen custom elements. Focus returns to the opener.'
    const data = {
      ...snapshot,
      components: snapshot.components.map(component =>
        component.name === 'Dialog'
          ? {
              ...dialog,
              frameworkDetails: {
                ...dialog.frameworkDetails,
                elements: { ...dialog.frameworkDetails.elements, behavior: { ...behavior, setup } }
              }
            }
          : component
      )
    }
    const result = getComponents({ framework: 'elements', includeSetup: true, names: ['Dialog'] }, data)

    expect(result.data.setup).toContain('defineLumenElements([')
    expect(result.text).toContain('## Behavior\nFocus returns to the opener.')
    expect(result.text).not.toContain('Call defineLumenElements()')
  })

  it('preserves summary descriptions and leaves Dioxus setup alone', () => {
    const data = loadLumenData()
    const summary = getComponents({ detail: 'summary', framework: 'astro', includeSetup: true, names: ['Button'] })
    const button = resolveComponent('Button', data)
    if (!button) throw new Error('Missing Button contract')
    expect(summary.text).toContain(button.description)
    const dioxus = { framework: 'dioxus', names: ['Button'] } as const
    expect(getComponents({ ...dioxus, includeSetup: true })).toEqual(getComponents(dioxus))
  })

  it('lists related parts nobody requested and every type the batch names once', () => {
    const result = getComponents({ framework: 'react', names: ['AlertDialog', 'Card', 'Stat', 'DialogTitle'] })
    const parsed = componentsOutputSchema.parse(result.data)
    const partNames = (parsed.parts ?? []).map(part => part.name)
    const imports = parsed.imports.join('\n')

    expect(partNames).toEqual(
      expect.arrayContaining(['DialogHeader', 'DialogClose', 'CardHeader', 'CardTitle', 'StatLabel', 'StatValue'])
    )
    // Requested names keep their own entry; containers such as StatGroup are not parts.
    expect(partNames).not.toContain('DialogTitle')
    expect(partNames).not.toContain('StatGroup')
    expect(new Set(partNames).size).toBe(partNames.length)
    expect(parsed.parts?.find(part => part.name === 'DialogClose')).toMatchObject({
      description: 'Closes the enclosing dialog through an accessible button.',
      propsExtends: "ComponentPropsWithRef<'button'>"
    })
    expect(parsed.parts?.some(part => part.styleImport !== undefined)).toBe(false)
    // The parts the examples use are imported and styled.
    expect(imports).toContain('DialogClose')
    expect(imports).toContain('CardHeader')
    expect(parsed.styles).toContain("import '@santi020k/lumen-react/styles/components/dialog-close.css'")
    expect(parsed.types?.CardVariant).toMatch(/^type CardVariant = /)
    expect(parsed.types?.DialogOptions).toMatch(/^interface DialogOptions /)
    expect(parsed.types?.lumenStatTones).toContain('as const')
    expect(result.text).toContain('## Related parts')
    expect(result.text).toContain('\n- CardTitle — ')
    expect(result.text).toContain('## Types\n```ts\n')
  })

  it('keeps related part signatures and expands their types when requested', () => {
    const dialog = getComponents({ framework: 'react', names: ['Dialog'] })
    const form = dialog.data.parts?.find(part => part.name === 'DialogForm')

    expect(form?.propsExtends).toContain('LumenFormAppearance')
    expect(dialog.data.types).not.toHaveProperty('DialogFormState')

    const both = getComponents({ framework: 'react', names: ['Dialog', 'DialogForm'] })

    expect(both.data.types).toHaveProperty('DialogFormState')
    expect(both.data.types).toHaveProperty('LumenFormAppearance')
  })

  it('lists no related parts or types for summary detail or other frameworks', () => {
    for (const result of [
      getComponents({ detail: 'summary', framework: 'react', names: ['Dialog', 'Card'] }),
      getComponents({ framework: 'astro', names: ['Dialog', 'Card'] })
    ]) {
      expect(result.data.parts).toBeUndefined()
      expect(result.data.types).toBeUndefined()
      expect(result.text).not.toContain('## Related parts')
    }
  })

  it('keeps only the requested components, their parts and hooks in the merged import', () => {
    const merged = getComponents({ framework: 'react', names: ['Dialog', 'Tabs'] }).data.imports.join('\n')

    expect(merged).toContain('Dialog')
    expect(merged).toContain('TabsList')
    expect(merged).not.toMatch(/\bCard\b/)
  })

  it('suggests recipes that already compose the requested set', () => {
    const result = getComponents({
      detail: 'summary',
      framework: 'react',
      names: ['Dialog', 'AlertDialog', 'DialogHeader', 'Field', 'Input']
    })
    const formDialog = result.data.recipes.find(recipe => recipe.name === 'form-dialog')

    expect(formDialog).toMatchObject({ install: 'pnpm exec lumen add form-dialog --target react' })
    expect(formDialog?.matches.length).toBeGreaterThanOrEqual(2)
    expect(result.text).toContain('## Recipes that already compose these components')
  })

  it('reports unknown names and is an error only when nothing resolves', () => {
    const partial = getComponents({ framework: 'react', names: ['Button', 'NotAComponent'] })

    expect(partial.isError).toBeUndefined()
    expect(partial.data.missing).toHaveLength(1)
    expect(partial.data.missing[0]?.name).toBe('NotAComponent')
    expect(partial.data.missing[0]?.message).toContain('NotAComponent')

    const none = getComponents({ framework: 'react', names: ['NotAComponent'] })

    expect(none.isError).toBe(true)
    expect(none.data.components).toEqual([])
  })

  it(`reads at most ${maxBatchComponents} names`, () => {
    const names = loadLumenData()
      .components.slice(0, maxBatchComponents + 5)
      .map(component => component.name)
    const result = getComponents({ detail: 'summary', framework: 'react', names })

    expect(result.data.components.length + result.data.missing.length).toBe(maxBatchComponents)
  })

  it('returns dioxus contracts without stylesheets and with the crate setup once', () => {
    const result = getComponents({ framework: 'dioxus', names: ['Button', 'Badge'] })

    expect(result.data.components).toHaveLength(2)
    expect(result.data.styles).toEqual([])
    expect(result.data.recipes).toEqual([])
    expect(result.data.setup).toContain('LumenStyles')
    expect(result.data.components.filter(component => 'setup' in component)).toEqual([])
    expect(result.text.match(/## Setup/g)).toHaveLength(1)
    expect(componentsOutputSchema.parse(result.data).framework).toBe('dioxus')
  })
})
