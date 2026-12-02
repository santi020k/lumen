import { describe, expect, test } from 'vitest'

import { analyzeSelection } from './convert.js'
import { componentNode, designNode } from './fixtures.js'
import type { DesignNode } from './model.js'
import { presentationKeys } from './presentations.js'
import { defaultFor, readTarget } from './targets.js'

const content = componentNode('Button', {
  Label: 'Confirm changes',
  Variant: 'Outline',
  Size: 'Sm',
  Loading: true,
  Disabled: true,
  Icon: 'selected-icon'
})

const wrapper = (tone: string, child = content): DesignNode =>
  designNode({
    name: 'Renamed action',
    type: 'INSTANCE',
    component: { key: 'tone-variant', setKey: presentationKeys.Button, name: 'Button / Tone' },
    properties: { Tone: tone },
    children: [child]
  })

describe.each(['astro', 'react', 'elements'] as const)('%s Button tone presentation', platform => {
  test.each(['Default', 'Danger', 'Success'])('exports %s as one Button with its nested settings', tone => {
    const target = defaultFor(platform)
    const result = analyzeSelection(wrapper(tone), target)
    const direct = analyzeSelection(componentNode('Button', { ...content.properties, Tone: tone }), target)
    expect(result.code).toBe(direct.code)
    expect(result.code.match(/<(?:Button|lumen-button)\b/gu)).toHaveLength(1)
    expect(result.code).toContain('variant="outline"')
    expect(result.code).toContain('size="sm"')
    expect(result.code).toContain('Confirm changes')
    expect(result.code).toContain(platform === 'elements' ? 'loading="true" disabled="true"' : 'loading disabled')
    expect(result.code.includes(' tone=')).toBe(tone !== 'Default')
    expect(result.findings.some(finding => finding.message.includes('icon instance swap'))).toBe(true)
    expect(result.findings.filter(finding => finding.status === 'verified')).toHaveLength(1)
  })

  test.each(['5.0.0', '4.4.0'] as const)('retains the nested Button behavior for the %s contract', version => {
    const result = analyzeSelection(wrapper('Danger'), { platform, version, appearance: 'project' })
    expect(result.code).toContain('variant="outline"')
    expect(result.code).toContain('size="sm"')
    expect(result.code).toContain('Confirm changes')
    expect(result.code).not.toContain(' tone=')
    expect(result.findings.some(finding => finding.message.includes('Independent Button tone requires'))).toBe(true)
  })
})

describe.each(['react-native', 'compose', 'swiftui-ios', 'swiftui-macos'] as const)(
  '%s Button tone presentation',
  platform => {
    test.each(['Default', 'Danger', 'Success'])('preserves %s and the nested native Button settings', tone => {
      const target = defaultFor(platform)
      const result = analyzeSelection(wrapper(tone), target)
      const direct = analyzeSelection(componentNode('Button', { ...content.properties, Tone: tone }), target)
      expect(result.code).toBe(direct.code)
      expect(result.code.match(/(?:<LumenButton\b|LumenButton\()/gu)).toHaveLength(1)
      expect(result.code).toContain('Confirm changes')
      expect(/tone(?:=|: | = )/u.test(result.code)).toBe(tone !== 'Default')
      expect(result.findings.filter(finding => finding.status === 'verified')).toHaveLength(1)
    })

    test('preserves the retained native contract and flags the unsupported tone override', () => {
      const version = platform === 'react-native' || platform === 'compose' ? '4.1.0' : '5.0.0'
      const target = readTarget(platform, version, 'project')
      if (!target) throw new Error('Missing retained native contract.')
      const result = analyzeSelection(wrapper('Success'), target)
      const direct = analyzeSelection(componentNode('Button', { ...content.properties, Tone: 'Success' }), target)
      expect(result.code).toBe(direct.code)
      expect(result.code).toContain('Confirm changes')
      expect(result.code).not.toMatch(/tone(?:=|: | = )/u)
      expect(result.findings.some(finding => finding.message.includes('Independent Button tone requires'))).toBe(true)
    })
  }
)

test.each(['Default', 'Destructive', 'Ghost', 'Link', 'Outline', 'Secondary'])(
  'keeps %s prominence independent from the wrapper tone',
  variant => {
    const result = analyzeSelection(wrapper('Danger', componentNode('Button', { Label: 'Action', Variant: variant })))
    expect(result.code).toContain(`variant="${variant.toLowerCase()}" tone="danger"`)
  }
)

test('lets the outer Default tone clear an independent tone on the nested Button', () => {
  const result = analyzeSelection(
    wrapper('Default', componentNode('Button', { ...content.properties, Tone: 'Danger' }))
  )
  expect(result.code).not.toContain(' tone=')
  expect(result.code).toContain('variant="outline"')
})

test('validates tone values before including them in generated code', () => {
  const result = analyzeSelection(wrapper('danger" onclick="injected()'))
  expect(result.code).not.toContain('injected')
  expect(result.code).not.toContain(' tone=')
  expect(result.findings.some(finding => finding.message.includes('Unsupported Button tone'))).toBe(true)
})

test('requires the observed wrapper key and exactly one canonical nested Button', () => {
  const lookalike = { ...content, component: { key: 'copied-button', setKey: null, name: 'Button' } }
  const valid = wrapper('Danger')
  const invalid = [
    wrapper('Danger', componentNode('Card')),
    wrapper('Danger', lookalike),
    { ...valid, children: [] },
    { ...valid, children: [content, componentNode('Button')] },
    { ...valid, component: { key: 'copied-wrapper', setKey: null, name: 'Button / Tone' } }
  ]
  for (const selection of invalid) {
    const result = analyzeSelection(selection)
    expect(result.code).not.toMatch(/<(?:Button|lumen-button)\b/u)
    expect(result.findings.some(finding => finding.status === 'verified')).toBe(false)
  }
})
