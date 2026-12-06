import { describe, expect, test as it } from 'vitest'

import {
  componentOutputSchema,
  componentsOutputSchema,
  dioxusComponentOutputSchema,
  nativeComponentOutputSchema,
  recipeOutputSchema,
  webComponentOutputSchema
} from './contracts.js'
import { loadLumenData } from './data.js'
import { getComponent, getComponents, getNativeComponent, getRecipe } from './tools.js'

describe('structured usage contracts', () => {
  const data = loadLumenData()
  const details = ['summary', 'usage', 'source'] as const

  describe.each(details)('%s detail contracts', detail => {
    it.each(['astro', 'react', 'elements'] as const)('validates every %s component', framework => {
      for (const component of data.components) {
        const result = getComponent({ detail, framework, name: component.name }, data)

        expect(componentOutputSchema.safeParse(result.data).success, `${component.name}/${framework}/${detail}`).toBe(
          true
        )
      }
    })

    it('validates every dioxus component', () => {
      for (const component of data.components) {
        const result = getComponent({ detail, framework: 'dioxus', name: component.name }, data)

        expect(result.data.found, `${component.name} has a Dioxus contract`).toBe(true)
        expect(componentOutputSchema.safeParse(result.data).success, `${component.name}/dioxus/${detail}`).toBe(true)
        expect(dioxusComponentOutputSchema.safeParse(result.data).success, `${component.name}/dioxus/${detail}`).toBe(
          true
        )
      }
    })

    it.each(['react-native', 'swiftui', 'compose', 'harmonyos'] as const)('validates every %s component', platform => {
      for (const component of data.nativeComponents) {
        const result = getNativeComponent({ detail, name: component.name, platform }, data)

        expect(
          nativeComponentOutputSchema.safeParse(result.data).success,
          `${component.name}/${platform}/${detail}`
        ).toBe(true)
      }
    })
  })

  it('validates every recipe', () => {
    for (const recipe of data.recipes) {
      const result = getRecipe({ name: recipe.name }, data).data

      expect(recipeOutputSchema.safeParse(result).success).toBe(true)
    }
  })

  it('scopes React-only API rows without removing shared Elements values', () => {
    const react = webComponentOutputSchema.parse(getComponent({ framework: 'react', name: 'DataTable' }).data)
    const elements = webComponentOutputSchema.parse(getComponent({ framework: 'elements', name: 'DataTable' }).data)
    const phone = webComponentOutputSchema.parse(getComponent({ framework: 'elements', name: 'PhoneInput' }).data)

    if (!react.found || !elements.found || !phone.found) throw new Error('Missing component fixtures')

    expect(react.component.apiReference).toContainEqual(
      expect.objectContaining({ attribute: 'expandedRowIds, onExpandedRowIdsChange', frameworks: ['react'] })
    )
    expect(elements.component.apiReference).not.toContainEqual(
      expect.objectContaining({ attribute: 'expandedRowIds, onExpandedRowIdsChange' })
    )
    expect(phone.component.framework.attributes).toContain('value')
    expect(componentOutputSchema.safeParse(react).success).toBe(true)
  })

  it('applies every framework scope to both text and structured usage responses', () => {
    const data = loadLumenData()
    const scopedComponents = data.components.filter(component => component.apiReference.some(row => row.frameworks))

    expect(scopedComponents.length).toBeGreaterThan(5)
    for (const component of scopedComponents) {
      for (const framework of ['astro', 'react', 'elements'] as const) {
        for (const detail of ['usage', 'source'] as const) {
          const result = getComponent({ detail, framework, name: component.name }, data)
          const parsed = webComponentOutputSchema.parse(result.data)

          if (!parsed.found) throw new Error(`Missing ${component.name}/${framework}`)
          for (const row of component.apiReference.filter(row => row.frameworks)) {
            const attributes = parsed.component.apiReference?.map(api => api.attribute)
            const textRow = `- \`${row.attribute}\``

            const supported = row.frameworks?.includes(framework)

            expect(attributes?.includes(row.attribute)).toBe(supported)
            expect(result.text.includes(textRow)).toBe(supported)
          }
        }
      }
    }
  })

  it('rejects malformed nested props and success without a component', () => {
    const result = getComponent({ framework: 'react', name: 'Button' }).data
    if (!result.component) throw new Error('Missing Button fixture')
    expect(
      componentOutputSchema.safeParse({
        ...result,
        component: {
          ...result.component,
          framework: { ...result.component.framework, props: [{ name: 'disabled', optional: true, type: 42 }] }
        }
      }).success
    ).toBe(false)
    expect(componentOutputSchema.safeParse({ found: true }).success).toBe(false)
    expect(componentOutputSchema.safeParse({ found: false, component: result.component }).success).toBe(false)
    expect(componentOutputSchema.safeParse({ found: false, message: 'Unavailable' }).success).toBe(true)
  })

  it('returns named native examples in structured usage and rejects malformed ones', () => {
    const result = getNativeComponent({ name: 'Button', platform: 'react-native' }, data).data
    const parsed = nativeComponentOutputSchema.parse(result)

    const { component } = result

    if (!parsed.found || !component) throw new Error('Missing Button React Native fixture')

    const examples = parsed.component.implementation.examples ?? []
    const [first] = examples

    expect(examples.length).toBeGreaterThan(1)
    expect(first?.code).toBe(parsed.component.implementation.example)

    const withExamples = (value: unknown) => ({
      ...result,
      component: {
        ...component,
        implementation: { ...component.implementation, examples: value }
      }
    })

    expect(nativeComponentOutputSchema.safeParse(withExamples([{ code: 'x', id: 'basic' }])).success).toBe(false)
    expect(
      nativeComponentOutputSchema.safeParse(withExamples([{ code: 'x', id: 'basic', label: 'Basic', extra: true }]))
        .success
    ).toBe(false)
  })

  it('accepts React types and related parts and rejects malformed ones', () => {
    const result = getComponent({ framework: 'react', name: 'Dialog' }, data).data
    const parsed = webComponentOutputSchema.parse(result)
    const { component } = result

    if (!parsed.found || !component) throw new Error('Missing Dialog fixture')

    const { framework } = parsed.component

    expect(framework.types?.DialogOptions).toMatch(/^interface DialogOptions /)
    const title = framework.parts?.find(part => part.name === 'DialogTitle')

    expect(typeof title?.description).toBe('string')
    expect(title?.styleImport).toContain('dialog-title.css')

    const withFramework = (value: Record<string, unknown>) => ({
      ...result,
      component: { ...component, framework: { ...component.framework, ...value } }
    })

    expect(webComponentOutputSchema.safeParse(withFramework({ types: { DialogOptions: 1 } })).success).toBe(false)
    expect(webComponentOutputSchema.safeParse(withFramework({ types: ['DialogOptions'] })).success).toBe(false)
    expect(
      webComponentOutputSchema.safeParse(
        withFramework({ parts: [{ name: 'DialogTitle', props: [], propsExtends: null, extra: true }] })
      ).success
    ).toBe(false)
    expect(
      webComponentOutputSchema.safeParse(
        withFramework({ parts: [{ description: 2, name: 'DialogTitle', props: [], propsExtends: null }] })
      ).success
    ).toBe(false)
  })

  it('validates batch related parts and types and rejects malformed ones', () => {
    const result = getComponents({ framework: 'react', names: ['AlertDialog', 'Stat'] }, data).data
    const parsed = componentsOutputSchema.parse(result)

    expect(parsed.parts?.map(part => part.name)).toContain('DialogClose')
    expect(Object.keys(parsed.types ?? {})).toContain('lumenStatTones')
    expect(componentsOutputSchema.safeParse({ ...result, types: { DialogOptions: null } }).success).toBe(false)
    expect(componentsOutputSchema.safeParse({ ...result, parts: [{ name: 'DialogClose' }] }).success).toBe(false)
    expect(
      componentsOutputSchema.safeParse({
        ...result,
        parts: [
          { name: 'DialogClose', props: [{ name: 'size', optional: 'yes', type: 'ButtonSize' }], propsExtends: null }
        ]
      }).success
    ).toBe(false)
  })

  it('keeps web and Dioxus component contracts distinct', () => {
    const web = getComponent({ framework: 'react', name: 'Button' }, data).data
    const dioxus = getComponent({ framework: 'dioxus', name: 'Button' }, data).data
    const dioxusSource = getComponent({ detail: 'source', framework: 'dioxus', name: 'Button' }, data).data

    expect(webComponentOutputSchema.safeParse(web).success).toBe(true)
    expect(webComponentOutputSchema.safeParse(dioxus).success).toBe(false)
    expect(dioxusComponentOutputSchema.safeParse(web).success).toBe(false)
    expect(dioxusComponentOutputSchema.safeParse(dioxusSource).success).toBe(true)
  })

  it('rejects malformed Dioxus contracts', () => {
    const result = getComponent({ framework: 'dioxus', name: 'Button' }, data).data
    const component = result.component

    if (!component) throw new Error('Missing Button Dioxus fixture')

    const withFramework = (framework: Record<string, unknown>) => ({
      ...result,
      component: { ...component, framework: { ...component.framework, ...framework } }
    })

    expect(componentOutputSchema.safeParse(withFramework({})).success).toBe(true)
    expect(componentOutputSchema.safeParse(withFramework({ crate: 'lumen-react' })).success).toBe(false)
    expect(componentOutputSchema.safeParse(withFramework({ language: 'tsx' })).success).toBe(false)
    expect(componentOutputSchema.safeParse(withFramework({ packageName: 'lumen-dioxus' })).success).toBe(false)
    expect(
      componentOutputSchema.safeParse(withFramework({ props: [{ default: '', description: '', name: 'x', type: 1 }] }))
        .success
    ).toBe(false)
    expect(
      componentOutputSchema.safeParse({ ...result, component: { ...component, frameworks: ['rust'] } }).success
    ).toBe(false)
  })
})
