import { describe, expect, test as it, test } from 'vitest'

import { analyzeSelection } from './convert.js'
import { deprecatedComponents, deprecationMessage } from './deprecations.js'
import { componentNode, designNode, settingsFixture } from './fixtures.js'
import { libraryCatalog } from './library-catalog.js'
import type { DesignNode } from './model.js'

const webTargets = ['astro', 'react', 'elements'] as const

const catalogInstance = (name: keyof typeof libraryCatalog): DesignNode =>
  designNode({
    id: `catalog-${name}`,
    name: 'Hero background',
    type: 'INSTANCE',
    layout: null,
    component: { key: libraryCatalog[name], setKey: libraryCatalog[name], name }
  })

const note = () => componentNode('Note', { Label: 'Tip', 'Show Label': true, Body: 'Use the palette.', Border: 'Left' })

describe('deprecation messages', () => {
  it('cover only cataloged components', () => {
    for (const name of Object.keys(deprecatedComponents)) expect(Object.hasOwn(libraryCatalog, name)).toBe(true)
  })

  it('start with Lumen 7.1 and hold for later Lumen 7 minors', () => {
    expect(deprecationMessage('Particles', '7.1.0')).toContain('Use DotField in new work')
    expect(deprecationMessage('Particles', '7.2.0')).toContain('deprecated since Lumen 7.1')
    for (const version of ['7.0.0', '6.2.0', '5.0.0', '4.4.0', '8.0.0'])
      expect(deprecationMessage('Particles', version)).toBeNull()
  })

  it('ignore components that are not deprecated and inherited object keys', () => {
    expect(deprecationMessage('Avatar', '7.1.0')).toBeNull()
    expect(deprecationMessage('toString', '7.1.0')).toBeNull()
    expect(deprecationMessage('__proto__', '7.1.0')).toBeNull()
  })
})

describe.each(webTargets)('%s deprecated components', platform => {
  test('flag a cataloged Particles instance with its DotField replacement', () => {
    const result = analyzeSelection(catalogInstance('Particles'), { platform, version: '7.1.0', appearance: 'project' })

    expect(result.findings).toContainEqual({
      nodeId: 'catalog-Particles',
      deprecated: true,
      name: 'Hero background',
      status: 'review',
      message: deprecationMessage('Particles', '7.1.0')
    })
    expect(result.handoff).toContain('Use DotField in new work')
    expect(result.code).toContain('Particles placeholder: Particles is deprecated.')
    expect(result.handoff).not.toContain('public Particles contract')
    expect(result.code).not.toContain('public Particles contract')
  })

  test('flag the rendered Note and keep its markup working', () => {
    const result = analyzeSelection(note(), { platform, version: '7.1.0', appearance: 'project' })

    expect(result.findings).toContainEqual(
      expect.objectContaining({
        nodeId: 'fixture-Note',
        status: 'review',
        message: deprecationMessage('Note', '7.1.0')
      })
    )
    expect(result.code).toMatch(/<Note\b|<lumen-note\b/u)
  })

  test('leave targets before Lumen 7.1 without the deprecation', () => {
    for (const version of ['7.0.0', '6.2.0'] as const) {
      const result = analyzeSelection(designNode({ children: [catalogInstance('Particles'), note()] }), {
        platform,
        version,
        appearance: 'project'
      })

      expect(result.findings.some(finding => finding.message.includes('is deprecated since Lumen 7.1'))).toBe(false)
    }
  })
})

test.each(webTargets)('offers contextual form and dialog guidance for %s', platform => {
  const current = analyzeSelection(settingsFixture, { platform, version: '7.1.0', appearance: 'project' })
  expect(current.handoff).toContain(`lumen add adaptive-overlay --target ${platform}`)
  expect(current.handoff).toContain('Form and Field contracts')
  const previous = analyzeSelection(settingsFixture, { platform, version: '7.0.0', appearance: 'project' })
  expect(previous.handoff).not.toContain('adaptive-overlay')
  expect(previous.handoff).not.toContain('Form and Field contracts')
})
