import * as fs from 'node:fs'

import { describe, expect, test as it } from 'vitest'

import { loadLumenData } from './data.js'
import {
  diagnose,
  diffCatalog,
  getCatalogManifest,
  getComponent,
  getMeta,
  getNativeComponent,
  getRecipe,
  getRules,
  getTokens,
  listComponents,
  listNativeComponents,
  resolveComponent,
  resolveNativeComponent,
  resolveRecipe,
  search
} from './tools.js'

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
    expect(
      data.components.every(component =>
        Object.values(component.frameworkDetails).every(framework => framework.available)
      )
    ).toBe(true)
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
        expect.objectContaining({ name: 'variant', type: "'outline' | 'soft'" })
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

    expect(dialog?.frameworkDetails.react.example).toContain('useDialog()')
    expect(dialog?.frameworkDetails.react.example).toContain('dialog.triggerProps')
    expect(dialog?.frameworkDetails.react.example).not.toContain('data-ui-dialog-trigger')
    expect(dialog?.frameworkDetails.react.behavior).toMatchObject({
      hook: 'useDialog',
      mode: 'hook'
    })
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

    for (const name of ['AlertDialog', 'Dialog', 'Drawer', 'Sheet']) {
      const react = resolveComponent(name, data)?.frameworkDetails.react

      expect(react?.behavior).toMatchObject({
        hook: 'useDialog',
        mode: 'hook'
      })
      expect(react?.example).toContain('dialog.triggerProps')
      expect(react?.example).not.toMatch(/data-ui-(?:alert-dialog|dialog|drawer|sheet)-trigger/)
    }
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

  it('lists every named native example and keeps a single example compact', () => {
    const button = getNativeComponent({ name: 'Button', platform: 'react-native' })
    const settingsRow = getNativeComponent({ name: 'Settings row', platform: 'compose' })
    const buttonExamples = resolveNativeComponent('Button')?.implementations['react-native']?.examples ?? []

    expect(buttonExamples.length).toBeGreaterThan(1)
    expect(button.text).toContain('## Examples')

    for (const example of buttonExamples) expect(button.text).toContain(`### ${example.label}`)

    expect(settingsRow.text).toContain('## Example\n')
    expect(settingsRow.text).not.toContain('## Examples')
  })

  it('routes wearable Compose components to the Wear OS artifact', () => {
    const wearable = resolveNativeComponent('wearable-action')

    expect(wearable?.implementations.compose).toMatchObject({
      packageName: 'com.santi020k:lumen-compose-wear',
      sourceFile: 'packages/compose/wear/src/main/kotlin/com/santi020k/lumen/wear/WearComponents.kt'
    })
    expect(wearable?.implementations.compose?.install).toContain('project(":wear")')
  })

  it('resolves native source declarations instead of same-name icon references', () => {
    for (const componentName of ['Gauge', 'Picker', 'Slider']) {
      expect(resolveNativeComponent(componentName)?.implementations['react-native']?.sourceFile).toBe(
        'packages/react-native/src/value-components.tsx'
      )
    }
  })

  it('reports unavailable platform implementations clearly', () => {
    const result = getNativeComponent({ name: 'Symbol picker', platform: 'react-native' })

    expect(result.isError).toBe(true)
    expect(result.text).toContain('Available platforms: swiftui')
  })

  it('lists exactly the ArkUI pilot components for harmonyos', () => {
    const result = listNativeComponents({ platform: 'harmonyos' })

    expect(result.data.count).toBe(16)
    expect(result.data.components.map(component => component.id).sort()).toEqual([
      'alert',
      'badge',
      'button',
      'card',
      'checkbox',
      'divider',
      'progress',
      'radio-group',
      'skeleton',
      'spinner',
      'surface',
      'text',
      'text-field',
      'textarea',
      'theme',
      'toggle'
    ])
    expect(result.data.components.every(component => component.platforms.includes('harmonyos'))).toBe(true)
  })

  it.each([
    ['Theme', 'LumenTheme'],
    ['Text', 'LumenText'],
    ['Surface', 'LumenSurface'],
    ['Button', 'LumenButton'],
    ['Text field', 'LumenTextField'],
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
    ['Skeleton', 'LumenSkeleton']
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
    expect(result.text).toContain('file:../path/to/lumen/packages/arkui')
    expect(result.text).toContain('```arkts')
    expect(result.text).toContain('LumenTheme')
    expect(result.text).toContain(`export struct ${symbol}`)
  })

  it('reports components outside the ArkUI pilot as unavailable for harmonyos', () => {
    const result = getNativeComponent({ name: 'tabs', platform: 'harmonyos' })

    expect(result.isError).toBe(true)
    expect(result.data.found).toBe(false)
    expect(result.data.component).toBeUndefined()
    expect(result.text).toContain('Tabs is not available for harmonyos.')
    expect(result.text).toContain('Available platforms: compose, react-native, swiftui.')
  })

  it('does not claim a published ArkUI release', () => {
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
  it('lists all components by default', () => {
    const result = listComponents()

    expect(result.isError).toBeFalsy()
    expect(result.text).toContain('Button')
    expect(result.data.count).toBe(result.data.components.length)
    expect(result.data.components[0]).toHaveProperty('description')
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

    expect(listComponents({ framework: 'elements', query }, data).data.components).toHaveLength(0)
    expect(search({ framework: 'elements', kind: 'component', query }, data).data.results).toHaveLength(0)
    expect(
      listComponents({ framework: 'react', query }, data).data.components.map(component => component.name)
    ).toEqual(['DataTable'])
    expect(
      search({ framework: 'react', kind: 'component', query }, data).data.results.map(result => result.name)
    ).toEqual(['DataTable'])
    expect(listComponents({ query }, data).data.components).toHaveLength(1)
  })

  it('filters by recipe membership', () => {
    const result = listComponents({ recipe: 'scheduler' })

    expect(result.text).toContain('Calendar')
    expect(result.text).not.toContain('Button (button)')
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
    const react = getComponent({ framework: 'react', name: 'Dialog' })
    const astro = getComponent({ framework: 'astro', name: 'Dialog' })

    expect(react.text).toContain('## Framework behavior')
    expect(react.text).toContain('Hook: useDialog')
    expect(react.text).toContain('dialog.triggerProps')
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

  it.each(['article-reading', 'site-search-dialog', 'image-viewer'])('advertises %s for each web adapter', name => {
    for (const framework of ['astro', 'react', 'elements'] as const) {
      const result = getRecipe({ name, framework })
      expect(result.data.found).toBe(true)
      expect(new Set(result.data.recipe?.frameworks)).toEqual(new Set(['astro', 'react', 'elements']))
      expect(result.text).toContain(`lumen add ${name} --target ${framework}`)
    }
  })

  it.each(['code-example', 'share'])('exposes %s setup and dependency metadata', name => {
    const result = getRecipe({ name, framework: 'astro' })

    expect(result.data.recipe?.frameworks).toEqual(['astro'])
    expect(getRecipe({ name, framework: 'react' }).data.found).toBe(false)
    expect(getRecipe({ name, framework: 'elements' }).data.found).toBe(false)
    expect(result.data.recipe?.dependencies).toEqual(['@santi020k/lumen-astro'])
    expect(result.data.recipe?.setup?.astro?.runtime).toBe('@santi020k/lumen-astro/runtime')
    expect(result.text).toContain('## Setup')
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
    expect(all.data.results).toEqual(expected)
    expect(all.data.total).toBe(expected.length)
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
})

describe('getTokens and getRules', () => {
  it('returns deterministic snapshot metadata', () => {
    const result = getMeta()

    expect(result.text).toContain('Catalog hash:')
    expect(result.data.meta.catalogHash).toMatch(/^[a-f0-9]{64}$/)
  })

  it('returns tokens', () => {
    const result = getTokens()

    expect(result.text).toContain('Semantic token names')
    expect(result.data.tokens.semantic).toContain('brand')
    expect(result.data.tokens.presets.names).toEqual(['default', 'studio', 'glass'])
    expect(result.text).toContain('data-lumen-preset')
    expect(result.data.tokens.chart.series1).toBeDefined()
    expect(result.text).toContain('Data visualization tokens')
    expect(result.data.tokens.spacing.md).toBe(12)
    expect(result.data.tokens.spacingRoles).toEqual({ group: 'lg', inset: 'xl', related: 'sm', section: '2xl' })
    expect(result.text).toContain('--ui-space-section')
    expect(result.text).toContain('surfaces own padding')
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
    expect(result.data.nativeCoverage.harmonyos).toBe(16)
    expect(Object.keys(result.data.nativeCoverage).sort()).toEqual(['compose', 'harmonyos', 'react-native', 'swiftui'])
    expect(result.data.nativeCoverage.compose).toBe(
      data.nativeComponents.filter(component => component.implementations.compose).length
    )
    expect(result.text).toContain(
      `Native coverage — React Native: ${result.data.nativeCoverage['react-native']}, ` +
        `SwiftUI: ${result.data.nativeCoverage.swiftui}, Compose: ${result.data.nativeCoverage.compose}, ` +
        'ArkUI (pilot): 16'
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
