import { describe, expect, test as it } from 'vitest'

import { componentOutputSchema, nativeComponentOutputSchema, recipeOutputSchema } from './contracts.js'
import { loadLumenData } from './data.js'
import { getComponent, getNativeComponent, getRecipe } from './tools.js'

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
    const react = componentOutputSchema.parse(getComponent({ framework: 'react', name: 'DataTable' }).data)
    const elements = componentOutputSchema.parse(getComponent({ framework: 'elements', name: 'DataTable' }).data)
    const phone = componentOutputSchema.parse(getComponent({ framework: 'elements', name: 'PhoneInput' }).data)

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
          const parsed = componentOutputSchema.parse(result.data)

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
})
