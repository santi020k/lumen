import { describe, expect, test as it } from 'vitest'

import { analyzeSelection } from './convert.js'
import { componentNode, designNode } from './fixtures.js'
import { presentationKeys } from './presentations.js'

describe('canonical v5 Figma presentations', () => {
  const savedContent = {
    Title: 'A renamed instance',
    Body: 'Customer override',
    Description: 'Review this',
    'Show content': true
  }
  const outer = (
    name: keyof typeof presentationKeys,
    props: Record<string, string | boolean>,
    child = componentNode(name, savedContent)
  ) =>
    designNode({
      name: 'User label',
      type: 'INSTANCE',
      component: { key: 'variant-key', setKey: presentationKeys[name], name: 'User label' },
      properties: props,
      children: [child]
    })

  it('maps card styling and reads exposed content from the original instance', () => {
    const output = analyzeSelection(outer('Card', { Variant: 'Glass subtle', Density: 'Compact' })).code
    expect(output).toContain('<Card glass="subtle" density="compact">')
    expect(output).toContain('Customer override')
    expect(output).toContain('A renamed instance')
  })

  it.each(['react', 'elements'] as const)('exports presentation overrides in %s for both web releases', platform => {
    const card = outer('Card', { Variant: 'Glass', Density: 'Compact' })
    for (const version of ['5.0.0', '4.4.0'] as const) {
      const result = analyzeSelection(card, { platform, version, appearance: 'project' })
      expect(result.code).toContain('Customer override')
      expect(result.code).toContain(
        platform === 'react' ? '<Card glass density="compact"' : '<lumen-card glass="true" density="compact"'
      )
      expect(result.layout).toContain(version === '5.0.0' ? 'styles/effects/glass.css' : '/styles.css')
    }
  })

  it('preserves the nested card text when switching a presentation to a supported native target', () => {
    const result = analyzeSelection(outer('Card', { Variant: 'Glass' }), {
      platform: 'compose',
      version: '4.1.0',
      appearance: 'project'
    })
    expect(result.code).toContain('Customer override')
  })

  it.each([
    [{ Variant: 'Default', Glass: 'Subtle', Density: 'Compact' }, '<Card glass="subtle" density="compact">'],
    [{ Variant: 'Default', Glass: 'True', Density: 'Comfortable' }, '<Card glass>'],
    [{ Variant: 'Default', Glass: 'False', Density: 'Spacious' }, '<Card density="spacious">'],
    [{ Variant: 'Muted', Glass: 'False', Density: 'Comfortable' }, '<Card variant="muted">']
  ])('maps the v6 card Variant and Glass axes %o', (props, expected) => {
    expect(analyzeSelection(outer('Card', props)).code).toContain(expected)
  })

  it('maps the v6 dialog Glass axis and keeps responsive layouts to Lumen 6 targets', () => {
    const dialog = outer('Dialog', { Layout: 'Responsive', Glass: 'True' })
    expect(analyzeSelection(dialog).code).toContain('layout="responsive" glass ')
    expect(analyzeSelection(outer('Dialog', { Layout: 'Centered', Glass: 'Strong' })).code).toContain('glass="strong"')
    expect(analyzeSelection(outer('Dialog', { Layout: 'Centered', Glass: 'False' })).code).not.toMatch(
      /<Dialog[^>]* glass/u
    )

    const older = analyzeSelection(dialog, { platform: 'astro', version: '5.0.0', appearance: 'project' })
    expect(older.code).not.toContain('layout="responsive"')
    expect(older.code).toContain(' glass ')
    expect(older.findings.map(finding => finding.message)).toContain(
      'Lumen 5.0.0 has no responsive Dialog layout. The starter keeps the centered dialog.'
    )
  })

  it('maps fullscreen dialog properties while rejecting substituted content', () => {
    const result = analyzeSelection(outer('Dialog', { Layout: 'Fullscreen', Surface: 'Strong' }))
    expect(result.code).toContain('layout="fullscreen" glass="strong"')
    expect(result.code).toContain('Review this')
    const mismatch = analyzeSelection(outer('Dialog', {}, componentNode('Card')))
    expect(mismatch.findings.some(finding => finding.status === 'verified')).toBe(false)
  })

  it('honors the selected editorial treatment, copy labels, and target package version', () => {
    const node = componentNode(
      'Code',
      {
        Variant: 'Block',
        Wrap: 'Off',
        Appearance: 'Editorial',
        Language: 'TypeScript',
        'Show scroll cue': true,
        'Show copy': true,
        'Copy label': 'Copy snippet',
        'Copied label': 'Snippet copied',
        'Error label': 'Error'
      },
      [designNode({ type: 'TEXT', name: 'Line', text: 'const n = 3' })]
    )
    const current = analyzeSelection(node).code
    expect(current).toContain(
      'appearance="editorial" language={"TypeScript"} copy copyLabel={"Copy snippet"} copiedLabel={"Snippet copied"} errorLabel={"Error"} scrollCue'
    )
    expect(analyzeSelection(node, { appearance: 'project', version: '4.4.0' }).code).not.toContain(
      'appearance="editorial"'
    )
    const plain = { ...node, properties: { ...node.properties, Appearance: 'Default', Wrap: 'On', 'Show copy': false } }
    const result = analyzeSelection(plain, { appearance: 'paper', version: '5.0.0' }).code
    expect(result).not.toContain('appearance="editorial"')
    expect(result).not.toContain('copyLabel=')
    expect(result).not.toContain('scrollCue')
  })

  it('recognizes component-owned and chart paints while retaining unknown paint findings', () => {
    const names = ['color/button/primary-bg', 'color/chart/tooltip-foreground', 'color/glass/bg', 'custom/fill']
    const result = analyzeSelection(designNode({ tokens: names.map(name => ({ name, field: 'fills' })) }))
    const unmapped = result.findings.filter(finding => finding.message.includes('no shared color mapping'))
    expect(unmapped.map(finding => finding.message)).toEqual([
      'Review variable custom/fill; it has no shared color mapping.'
    ])
  })

  it('exports semantic Stack gaps and the visible Tabs indicator', () => {
    expect(analyzeSelection(componentNode('Stack', { Direction: 'Vertical', Gap: 'Section' })).code).toContain(
      'gap="section"'
    )
    expect(analyzeSelection(componentNode('Tabs', { Active: 'Overview', 'Show indicator': true })).code).toContain(
      'initialValue="overview" indicator'
    )
  })
})
