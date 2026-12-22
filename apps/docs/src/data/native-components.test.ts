import { readFileSync } from 'node:fs'

import { describe, expect, test as it } from 'vitest'

import registry from '../../../../registry/native-components.json'

import { getNativeComponentsForPlatform, type NativePlatformId } from './native-components'

const documentedAdapters = [
  ['react-native', 'reactNative'],
  ['apple', 'swiftUI'],
  ['android', 'compose']
] as const

// HarmonyOS (ArkUI) is a pilot that covers part of the catalog and has no documentation routes.
const adapters = [...documentedAdapters, ['harmonyos', 'arkUI']] as const

const advancedSlugs = ['time-field', 'autocomplete', 'number-field', 'password-field', 'input-otp', 'image-comparison']

// Core components whose documented platforms carry several named, self-contained examples.
const namedExampleSlugs = [
  'button',
  'text-field',
  'picker',
  'checkbox',
  'toggle',
  'radio-group',
  'textarea',
  'search-field',
  'segmented-control',
  'card',
  'alert',
  'toast',
  'banner',
  'alert-dialog',
  'sheet',
  'menu',
  'tabs',
  'list-row',
  'empty-state',
  'tooltip',
  'table'
]

describe('native component documentation coverage', () => {
  it.each(['wearable-action-row', 'wearable-toggle', 'wearable-value-stepper'])(
    'limits %s to watchOS and Wear OS',
    slug => {
      const apple = getNativeComponentsForPlatform('apple').find(component => component.slug === slug)
      const android = getNativeComponentsForPlatform('android').find(component => component.slug === slug)
      expect(apple?.implementations.apple?.appleAvailability?.map(target => target.id)).toEqual(['watchos'])
      expect(android?.implementations.android?.exportName).toMatch(/^LumenWear/)
      expect(getNativeComponentsForPlatform('react-native').some(component => component.slug === slug)).toBe(false)
      expect(getNativeComponentsForPlatform('harmonyos').some(component => component.slug === slug)).toBe(false)
    }
  )

  it('keeps the SwiftUI sheet close example in public initializer argument order', () => {
    const sheet = getNativeComponentsForPlatform('apple').find(component => component.slug === 'sheet')
    const example = sheet?.implementations.apple?.examples.find(candidate => candidate.id === 'basic')?.code
    if (!example) throw new Error('Missing basic SwiftUI sheet example')

    const source = readFileSync(
      new URL('../../../../packages/swift/Sources/LumenUI/OverlayComponents.swift', import.meta.url),
      'utf8'
    )
    const signature = source.split('func lumenSheet<SheetContent: View>(')[1]?.split('\n    ) -> some View')[0]
    if (!signature) throw new Error('Missing public SwiftUI sheet signature')

    const parameterNames = [...signature.matchAll(/^\s+(\w+):/gm)].map(match => match[1] ?? '')
    const call = example.split('.lumenSheet(')[1]?.split(') {')[0]
    if (!call) throw new Error('Missing SwiftUI sheet call')

    const argumentNames = [...call.matchAll(/^\s+(\w+):/gm)].map(match => match[1] ?? '')
    expect(argumentNames).toContain('closeLabel')
    for (const name of argumentNames) expect(parameterNames).toContain(name)
    expect(argumentNames).toEqual(parameterNames.filter(name => argumentNames.includes(name)))
  })

  it.each(documentedAdapters)('puts Kanban metadata in controlled example state for %s', platform => {
    for (const [slug, state, setter] of [
      ['kanban-board', 'columns', 'setColumns'],
      ['kanban-column', 'column', 'setColumn']
    ] as const) {
      const implementation = getNativeComponentsForPlatform(platform).find(component => component.slug === slug)
        ?.implementations[platform]
      if (!implementation) throw new Error(`Missing ${platform}/${slug} example`)

      const declarations = {
        apple: `@State private var ${state} =`,
        android: `var ${state} by remember`,
        'react-native': `const [${state}, ${setter}] = useState`
      }
      const bindings = {
        apple: `${state}: $${state}`,
        android: `{ ${state} = it }`,
        'react-native': `${state}={${state}}`
      }
      const { example, exportName } = implementation
      const declarationIndex = example.indexOf(declarations[platform])
      const callIndex = example.lastIndexOf(platform === 'react-native' ? `<${exportName}` : `${exportName}(`)
      expect(declarationIndex).toBeGreaterThanOrEqual(0)
      expect(callIndex).toBeGreaterThan(declarationIndex)
      const initialState = example.slice(declarationIndex, callIndex)
      expect(initialState).toContain('cards')
      expect(initialState).toContain('Sofia · Due Friday')
      expect(example.slice(callIndex)).toContain(bindings[platform])
    }
  })

  it.each([
    ['apple', 'divider', 'orientation', 'Axis', '.horizontal'],
    ['android', 'divider', 'orientation', 'Orientation', 'Orientation.Horizontal'],
    ['apple', 'slider', 'tone', 'LumenMetricTone', '.brand'],
    ['android', 'slider', 'tone', 'LumenMetricTone', 'LumenMetricTone.Brand'],
    ['apple', 'slider', 'showsLabel', 'Bool', 'true'],
    ['android', 'slider', 'showsLabel', 'Boolean', 'true'],
    ['android', 'wearable-action', 'onClick', '() -> Unit', 'Required'],
    ['apple', 'wearable-action', 'action', '() -> Void', 'Required'],
    ['android', 'wearable-action', 'dimension', 'Dp', '120.dp'],
    ['apple', 'wearable-action', 'dimension', 'CGFloat', '120'],
    ['android', 'wearable-action', 'enabled', 'Boolean', 'true'],
    ['apple', 'wearable-action', 'enabled', 'Bool', 'true'],
    ['android', 'wearable-action', 'loading', 'Boolean', 'false'],
    ['apple', 'wearable-action', 'loading', 'Bool', 'false'],
    ['android', 'wearable-action', 'loadingLabel', 'String', '"Loading"'],
    ['apple', 'wearable-action', 'loadingAccessibilityValue', 'LumenTextContent', '.localizedKey("Loading")'],
    ['apple', 'wearable-action', '_ accessibilityLabel', 'LocalizedStringKey or LumenTextContent', 'Required'],
    ['android', 'wearable-progress', 'maximum', 'Float', '1f'],
    ['apple', 'wearable-progress', 'maximum', 'Double', '1'],
    ['android', 'wearable-progress', 'lineWidth', 'Dp', '4.dp'],
    ['apple', 'wearable-progress', 'lineWidth', 'CGFloat', '4'],
    ['android', 'wearable-status', 'leading', '(@Composable RowScope.() -> Unit)?', 'null'],
    ['apple', 'wearable-status', 'systemName', 'String?', 'nil'],
    ['android', 'wearable-metric', 'detail', 'String?', 'null'],
    ['apple', 'wearable-metric', 'detail', 'LocalizedStringKey?', 'nil']
  ] as const)('documents the native %s/%s %s contract', (platform, slug, name, values, defaultValue) => {
    const implementation = getNativeComponentsForPlatform(platform).find(component => component.slug === slug)
      ?.implementations[platform]

    expect(implementation?.api.find(row => row.name === name)).toMatchObject({ values, defaultValue })
  })

  it('keeps platform-specific slider options off the React Native reference', () => {
    const slider = getNativeComponentsForPlatform('react-native').find(component => component.slug === 'slider')
    const names = slider?.implementations['react-native']?.api.map(row => row.name)
    expect(names).toEqual(['value', 'min / max', 'step', 'valueLabel'])
  })

  it('distinguishes optional Wear list slots from the two SwiftUI initializers', () => {
    const apple = getNativeComponentsForPlatform('apple').find(component => component.slug === 'wearable-list-row')
      ?.implementations.apple
    const android = getNativeComponentsForPlatform('android').find(component => component.slug === 'wearable-list-row')
      ?.implementations.android

    expect(apple?.examples.map(example => example.id)).toEqual(['content', 'slots'])
    const slotsExample = apple?.examples.find(example => example.id === 'slots')
    expect(slotsExample?.code).toContain('} content: {')
    expect(slotsExample?.code).toContain('} trailing: {')
    expect(slotsExample?.description).toContain('EmptyView()')

    for (const name of ['leading', 'trailing']) {
      expect(android?.api.find(row => row.name === name)).toMatchObject({
        defaultValue: 'null',
        values: '(@Composable RowScope.() -> Unit)?'
      })
      expect(apple?.api.find(row => row.name === name)?.defaultValue).toBe(
        'Required in three-slot initializer; EmptyView in content-only initializer'
      )
    }
  })

  it('documents every shared and platform-specific registry contract on its actual adapter', () => {
    for (const [platform, adapter] of adapters) {
      const docs = getNativeComponentsForPlatform(platform)
      const expected = [
        ...registry.components.filter(component => adapter in component.symbols).map(component => component.id),
        ...registry.platformComponents.filter(component => component.adapter === adapter).map(component => component.id)
      ]

      expect(new Set(docs.map(component => component.slug)).size).toBe(docs.length)
      expect(docs.map(component => component.slug).sort()).toEqual(expected.sort())

      for (const component of docs) {
        const implementation = component.implementations[platform]
        expect(implementation?.example.trim().length).toBeGreaterThan(0)
        expect(component.guidance.trim().length).toBeGreaterThan(0)
        expect(component.accessibility.trim().length).toBeGreaterThan(0)
      }

      const withoutProps = docs.filter(component => component.implementations[platform]?.api.length === 0)
      expect(withoutProps.map(component => component.slug)).toEqual(platform === 'harmonyos' ? ['divider'] : [])
    }
  })

  it('matches ArkUI pilot exports and examples to the native registry', () => {
    const docs = getNativeComponentsForPlatform('harmonyos')
    const symbols = new Map<string, string>()

    for (const { id, symbols: exports } of registry.components) {
      if ('arkUI' in exports && typeof exports.arkUI === 'string') symbols.set(id, exports.arkUI)
    }

    for (const component of registry.platformComponents) {
      if (component.adapter === 'arkUI') symbols.set(component.id, component.symbol)
    }

    for (const component of docs) {
      const implementation = component.implementations.harmonyos

      if (!implementation) throw new Error(`Missing harmonyos implementation for ${component.slug}`)

      const api = implementation.api.map(row => `${row.name} ${row.values} ${row.defaultValue}`).join('\n')

      expect(implementation).toMatchObject({
        exportName: symbols.get(component.slug),
        language: 'arkts',
        maturity: 'Pilot',
        platform: 'harmonyos'
      })
      // Reusable examples inherit the application root's LumenTheme.
      const exampleName = `ArkUI${implementation.exportName.slice('Lumen'.length)}Example`
      const nativeExample = readFileSync(
        new URL(`../../../playground-arkui/harmony/entry/src/main/ets/examples/${exampleName}.ets`, import.meta.url),
        'utf8'
      )
      expect(implementation.example).toContain("from '@santi020k/lumen-arkui'")
      expect(implementation.example).toContain(`@Component\nexport struct ${exampleName} {`)
      expect(implementation.example).toContain(`${implementation.exportName}(`)
      expect(nativeExample).toBe(
        `// Generated by scripts/generate-arkui-examples.mjs. Do not edit.\n${implementation.example}`
      )
      expect(implementation.example).not.toMatch(
        /<\/Lumen|<Lumen\w+\s*\/>|<Lumen\w+\s+\w+=|@Composable|ReactNode|-> Unit/u
      )
      expect(api).not.toMatch(/Modifier|@Composable|ReactNode|-> Unit|—/)
    }
  })

  it('gives every platform named, non-empty examples whose first snippet is the primary example', () => {
    const problems: string[] = []

    for (const [platform] of adapters) {
      for (const component of getNativeComponentsForPlatform(platform)) {
        const implementation = component.implementations[platform]
        const context = `${platform}/${component.slug}`

        if (!implementation) throw new Error(`Missing ${context} implementation`)

        const { examples } = implementation

        if (examples.length === 0) problems.push(`${context}: no examples`)

        if (implementation.example !== examples[0]?.code) problems.push(`${context}: example is not the first`)

        if (new Set(examples.map(example => example.id)).size !== examples.length) {
          problems.push(`${context}: duplicate example ids`)
        }

        for (const example of examples) {
          const fields = {
            code: example.code,
            description: example.description ?? 'set',
            id: example.id,
            label: example.label
          }

          for (const [field, value] of Object.entries(fields)) {
            if (value.trim().length === 0) problems.push(`${context}/${example.id}: empty ${field}`)
          }
        }
      }
    }

    expect(problems).toEqual([])
  })

  it('keeps the named examples of core components self-contained', () => {
    // Each state setter, binding, or assignment an example uses must be declared in the same example.
    const undeclaredState: Record<NativePlatformId, (code: string) => string[]> = {
      android: code =>
        [...code.matchAll(/\{\s*([a-z]\w*) = /g)]
          .map(match => match[1] ?? '')
          .filter(name => !new RegExp(`\\bvar ${name} by remember\\b`).test(code)),
      apple: code =>
        [...code.matchAll(/\$([a-z]\w*)/g)]
          .map(match => match[1] ?? '')
          .filter(name => !new RegExp(`@State (?:private )?var ${name}\\b`).test(code)),
      'react-native': code =>
        [...code.matchAll(/\b(set[A-Z]\w*)\b/g)]
          .map(match => match[1] ?? '')
          .filter(name => !new RegExp(`\\[\\s*\\w+,\\s*${name}\\s*\\]\\s*=\\s*useState\\b`).test(code))
    }

    const problems: string[] = []

    for (const [platform] of documentedAdapters) {
      const docs = getNativeComponentsForPlatform(platform)

      for (const slug of namedExampleSlugs) {
        const implementation = docs.find(component => component.slug === slug)?.implementations[platform]
        const context = `${platform}/${slug}`

        if (!implementation) throw new Error(`Missing ${context} implementation`)

        const count = implementation.examples.length

        if (count < 2 || count > 3) problems.push(`${context}: ${count} examples`)

        for (const example of implementation.examples) {
          const exampleContext = `${context}/${example.id}`

          if (!example.code.includes(implementation.exportName)) problems.push(`${exampleContext}: missing export`)

          if (example.code.split('\n').length > 25) problems.push(`${exampleContext}: longer than 25 lines`)

          for (const name of undeclaredState[platform](example.code)) {
            problems.push(`${exampleContext}: undeclared ${name}`)
          }
        }
      }
    }

    expect(problems).toEqual([])
  })

  it('keeps the documented platforms on supported or experimental maturity', () => {
    const pilots = documentedAdapters.flatMap(([platform]) =>
      getNativeComponentsForPlatform(platform)
        .filter(component => component.implementations[platform]?.maturity === 'Pilot')
        .map(component => `${platform}/${component.slug}`)
    )

    expect(pilots).toEqual([])
  })

  it('gives advanced controls platform-specific usage and API types', () => {
    for (const [platform] of documentedAdapters) {
      const docs = getNativeComponentsForPlatform(platform)
      for (const slug of advancedSlugs) {
        const component = docs.find(candidate => candidate.slug === slug)
        const implementation = component?.implementations[platform]
        expect(implementation).toBeDefined()
        expect(implementation?.example).toContain(implementation?.exportName)
      }
    }
  })

  it('uses native types and the optional datetime import', () => {
    for (const platform of ['react-native', 'apple'] as const) {
      const controls = getNativeComponentsForPlatform(platform).filter(candidate =>
        advancedSlugs.includes(candidate.slug)
      )
      for (const component of controls) {
        const api = component.implementations[platform]?.api.map(row => `${row.name} ${row.values}`).join('\n')
        expect(api).not.toMatch(/BigDecimal|Modifier|Painter|-> Unit/)
      }
    }
    const time = getNativeComponentsForPlatform('react-native').find(component => component.slug === 'time-field')
    expect(time?.implementations['react-native']?.example).toContain('@santi020k/lumen-react-native/datetime')
  })

  it('restricts advanced SwiftUI controls to supported Apple targets', () => {
    for (const slug of advancedSlugs) {
      const component = getNativeComponentsForPlatform('apple').find(candidate => candidate.slug === slug)
      const targets = component?.implementations.apple?.appleAvailability?.map(target => target.id)
      expect(targets).toEqual(['ios', 'ipad', 'macos', 'visionos'])
    }
  })
})
