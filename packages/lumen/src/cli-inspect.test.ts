import { describe, expect, test as it } from 'vitest'

import { formatLumenInspectReport, inspectLumenComponent } from './cli-inspect.js'

describe('lumen inspect', () => {
  it('describes Button imports, styles, styling hooks and examples for every web adapter', () => {
    const report = inspectLumenComponent('Button')

    expect(report).toMatchObject({ name: 'Button', type: 'component', category: 'Actions' })
    expect(report?.frameworks.astro).toMatchObject({
      import: "import Button from '@santi020k/lumen-astro/components/Button.astro'",
      styles: [],
      stylesAutomatic: true,
      addCommand: 'lumen add Button --target astro'
    })
    expect(report?.frameworks.react?.import).toMatch(/^import \{ Button \} from '@santi020k\/lumen-react/u)
    expect(report?.frameworks.react?.styles).toEqual([
      '@santi020k/lumen-react/styles/foundation.css',
      '@santi020k/lumen-react/styles/components/button.css'
    ])
    expect(report?.frameworks.elements?.example).toBe('<lumen-button>Save</lumen-button>')
    expect(report?.api.props).toContainEqual({ name: 'loading', type: 'boolean', required: false, default: 'false' })
    expect(report?.frameworks.elements?.import).toContain('defineLumenButton')
    expect(report?.styling).toMatchObject({ rootSlot: 'button', stability: 'stable' })
    expect(report?.styling?.customProperties).toContain('--ui-button-radius')
  })

  it('omits the extension from fallback Astro imports, because the package export adds it', () => {
    const report = inspectLumenComponent('Reasoning')

    expect(report?.frameworks.astro?.import).toBe("import Reasoning from '@santi020k/lumen-astro/components/Reasoning'")
    expect(report?.frameworks.astro?.import).not.toMatch(/\.astro'$/u)
  })

  it('finds components by kebab-case name and leaves unknown names undefined', () => {
    expect(inspectLumenComponent('button')?.name).toBe('Button')
    expect(inspectLumenComponent('not-a-component')).toBeUndefined()
  })

  it('mentions the Astro runtime only for components that need it', () => {
    expect(inspectLumenComponent('Dialog')?.runtime).toBeTruthy()
    expect(inspectLumenComponent('Button')?.runtime).toBeUndefined()
  })

  it('lists the components of a recipe', () => {
    const report = inspectLumenComponent('dashboard-shell')

    expect(report?.type).toBe('recipe')
    expect(report?.components.length).toBeGreaterThan(0)
  })

  it('formats a readable summary on single terminal lines', () => {
    const report = inspectLumenComponent('Button')

    if (report === undefined) throw new Error('Button is missing')

    const text = formatLumenInspectReport(report)

    expect(text).toContain('Button (component) · Actions')
    expect(text).toContain("import '@santi020k/lumen-react/styles/components/button.css'")
    expect(text).toContain('[data-slot="button"] (stable)')
    expect(text).toContain('lumen add Button --target elements')
  })
})
