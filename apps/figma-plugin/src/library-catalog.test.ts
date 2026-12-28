import { describe, expect, test as it, test } from 'vitest'

import registry from '../../../registry/lumen.registry.json'

import { catalogMatchMessage, componentKeys, identifyCatalogComponent, identifyComponent } from './contracts.js'
import { analyzeSelection } from './convert.js'
import { componentNode, control, designNode } from './fixtures.js'
import { type CatalogName, catalogFormerKeys, catalogPresentationKeys, libraryCatalog } from './library-catalog.js'
import type { DesignNode } from './model.js'
import { presentationKeys } from './presentations.js'
import { defaultFor, nativeVersionsFor, readTarget, supportsV6Features } from './targets.js'

const webTargets = ['astro', 'react', 'elements'] as const
const nativeTargets = ['react-native', 'compose', 'swiftui-ios', 'swiftui-macos'] as const

// The plugin reads a standalone component's own key as both key and setKey.
const instance = (name: CatalogName, overrides: Partial<DesignNode> = {}): DesignNode =>
  designNode({
    id: `catalog-${name}`,
    name,
    type: 'INSTANCE',
    layout: null,
    component: { key: libraryCatalog[name], setKey: libraryCatalog[name], name },
    ...overrides
  })

const variantOf = (name: CatalogName, overrides: Partial<DesignNode> = {}): DesignNode =>
  instance(name, {
    component: { key: 'observed-variant-key', setKey: libraryCatalog[name], name: `${name} variant` },
    ...overrides
  })

const presentation = (name: keyof typeof catalogPresentationKeys, child: DesignNode): DesignNode =>
  designNode({
    id: `presentation-${name}`,
    name: 'Status chip',
    type: 'INSTANCE',
    layout: null,
    component: { key: 'presentation-variant', setKey: catalogPresentationKeys[name], name: `${name} / Presentation` },
    children: [child]
  })

const save = () => componentNode('Button', { Label: 'Save', Variant: 'Default', Size: 'Default' })

describe.each(webTargets)('%s catalog identity', platform => {
  const target = defaultFor(platform)

  test('names a recognized component with a placeholder instead of invented markup', () => {
    const result = analyzeSelection(instance('Avatar'), target)
    const placeholder = 'Avatar placeholder: implement it with the public Avatar contract. See the AI handoff.'

    expect(result.code).toContain(platform === 'react' ? `{/* ${placeholder} */}` : `<!-- ${placeholder} -->`)
    expect(result.code).not.toMatch(/<Avatar|lumen-avatar|import \{ Avatar/u)
    expect(result.findings).toContainEqual({
      nodeId: 'catalog-Avatar',
      name: 'Avatar',
      status: 'verified',
      message: catalogMatchMessage('Avatar')
    })
    expect(
      result.findings.some(
        finding => finding.status === 'review' && finding.message.startsWith('Replace the Avatar placeholder.')
      )
    ).toBe(true)
    expect(result.findings.some(finding => finding.message.startsWith('Unverified'))).toBe(false)
    expect(result.handoff).toContain(catalogMatchMessage('Avatar'))
  })

  test('names an older target that may predate the recognized component', () => {
    const result = analyzeSelection(instance('Avatar'), { platform, version: '5.0.0', appearance: 'project' })
    const placeholder = 'Avatar placeholder: check that Lumen 5.0.0 provides Avatar. See the AI handoff.'

    expect(result.code).toContain(platform === 'react' ? `{/* ${placeholder} */}` : `<!-- ${placeholder} -->`)
    expect(result.code).not.toContain('public Avatar contract')
    expect(
      result.findings.some(
        finding => finding.status === 'review' && finding.message.includes('Lumen 5.0.0 may not provide Avatar')
      )
    ).toBe(true)
  })

  test('never copies design strings into the placeholder', () => {
    const hostile = instance('Avatar', {
      name: '--> <script>alert(1)</script>',
      component: { key: libraryCatalog.Avatar, setKey: libraryCatalog.Avatar, name: '*/} <img onerror="x">' }
    })
    const { code } = analyzeSelection(hostile, target)

    expect(code).toContain('Avatar placeholder')
    expect(code).not.toContain('<script>')
    expect(code).not.toContain('onerror')
  })

  test('exports linked motion layers on 7.2 and keeps ambiguous text for review', () => {
    const title = designNode({ type: 'TEXT', text: 'Summer <sale>', layout: null })
    const heading = instance('SplitText', { children: [title] })
    const section = instance('ViewProgress', { children: [heading] })
    const result = analyzeSelection(section, { platform, version: '7.2.0', appearance: 'project' })
    expect(result.code).toContain(platform === 'elements' ? '<lumen-view-progress>' : '<ViewProgress>')
    expect(result.code).toContain(platform === 'elements' ? '<lumen-split-text>' : '<SplitText ')
    expect(result.code).not.toContain('<sale>')
    expect(result.handoff).toContain('--ui-view-progress')
    expect(analyzeSelection({ ...heading, children: [title, title] }, target).code).toContain('SplitText placeholder')
    expect(analyzeSelection(section, { platform, version: '7.1.0', appearance: 'project' }).code).toContain(
      'ViewProgress placeholder'
    )
  })

  test('keeps rendered components ahead of the catalog', () => {
    const button = instance('Button', { properties: { Label: 'Save', Variant: 'Default', Size: 'Default' } })
    const badge = variantOf('Badge', {
      properties: { Variant: 'Success' },
      children: [designNode({ type: 'TEXT', name: 'Badge', text: 'Ready' })]
    })

    for (const [name, node, label] of [
      ['Button', button, 'Save'],
      ['Badge', badge, 'Ready']
    ] as const) {
      const result = analyzeSelection(node, target)

      expect(result.findings).toContainEqual(
        expect.objectContaining({ status: 'verified', message: `${name} matches the canonical Lumen library.` })
      )
      expect(result.findings.some(finding => finding.message === catalogMatchMessage(name))).toBe(false)
      expect(result.code).not.toContain(`${name} placeholder`)
      expect(result.code).toContain(label)
    }
  })
})

describe.each(nativeTargets)('%s catalog identity', platform => {
  const target = defaultFor(platform)

  test('reports the identity and omits the component from the starter', () => {
    const avatar = instance('Avatar', { name: 'Profile picture' })
    const result = analyzeSelection(designNode({ children: [avatar, save()] }), target)

    expect(result.code).toContain('Save')
    expect(result.code).not.toContain('Avatar')
    expect(result.code).not.toContain('Profile picture')
    expect(result.findings).toContainEqual({
      nodeId: avatar.id,
      name: 'Profile picture',
      status: 'verified',
      message: catalogMatchMessage('Avatar')
    })
    const omitted = result.findings.find(finding => finding.nodeId === avatar.id && finding.status === 'review')

    expect(omitted?.message).toContain('The native starter omits Avatar.')
    expect(result.findings.some(finding => finding.nodeId === avatar.id && finding.status === 'unsupported')).toBe(
      false
    )
    expect(omitted?.message).toContain('implement it with the public Avatar contract')
  })

  test('names an older native target that may predate the recognized component', () => {
    const version = nativeVersionsFor(platform).find(option => !supportsV6Features(option))
    const olderTarget = readTarget(platform, version, 'project')
    if (!olderTarget) throw new Error('Missing pre-v6 export target.')
    const result = analyzeSelection(instance('Avatar'), olderTarget)

    expect(
      result.findings.some(
        finding => finding.status === 'review' && finding.message.includes(`Lumen ${version} may not provide Avatar`)
      )
    ).toBe(true)
  })

  test('keeps native controls and known components ahead of the catalog', () => {
    const progress = analyzeSelection(control('Progress', { Value: '40' }), target)

    expect(progress.code).toContain('LumenProgress')
    expect(progress.findings.some(finding => finding.message === catalogMatchMessage('Progress'))).toBe(false)

    const tabs = analyzeSelection(componentNode('Tabs'), target)

    expect(tabs.findings).toContainEqual(
      expect.objectContaining({
        status: 'unsupported',
        message: 'Tabs is a known Lumen component, but this target has no verified export for it.'
      })
    )
    expect(tabs.findings.some(finding => finding.message === catalogMatchMessage('Tabs'))).toBe(false)
  })
})

describe('catalog identity rules', () => {
  it('recognizes a renamed variant through its set key', () => {
    const node = variantOf('Switch', { name: 'Email notifications' })

    expect(identifyComponent(node)).toBeNull()
    expect(identifyCatalogComponent(node)).toBe('Switch')
    expect(analyzeSelection(node).findings).toContainEqual(
      expect.objectContaining({
        name: 'Email notifications',
        status: 'verified',
        message: catalogMatchMessage('Switch')
      })
    )
  })

  it('keeps the unverified fallback for copied keys and layer names alone', () => {
    const copied = instance('Avatar', { component: { key: 'copied-library-key', setKey: null, name: 'Avatar' } })

    expect(identifyCatalogComponent(copied)).toBeNull()
    expect(identifyCatalogComponent(designNode({ name: 'Avatar' }))).toBeNull()

    const web = analyzeSelection(copied)

    expect(web.findings).toEqual([
      {
        nodeId: copied.id,
        name: 'Avatar',
        status: 'unsupported',
        message: 'Unverified component (Avatar). Review its identity before conversion.'
      }
    ])
    expect(web.code).toContain('Unverified component omitted.')

    for (const platform of nativeTargets)
      expect(analyzeSelection(copied, defaultFor(platform)).findings).toContainEqual({
        nodeId: copied.id,
        name: 'Avatar',
        status: 'unsupported',
        message: 'Unverified library identity. The component and its internals were omitted.'
      })
  })

  it('verifies catalog presentation sets through their nested canonical component', () => {
    expect(identifyCatalogComponent(presentation('Pill', instance('Pill')))).toBe('Pill')
    expect(identifyCatalogComponent(presentation('Table', variantOf('Table')))).toBe('Table')
    expect(identifyCatalogComponent(presentation('Pill', instance('Badge')))).toBeNull()
    expect(identifyCatalogComponent(presentation('Pill', designNode({ name: 'Pill' })))).toBeNull()

    const substituted = analyzeSelection(presentation('Skeleton', instance('Avatar')))

    expect(substituted.findings[0]?.message).toBe(
      'Unverified component (Skeleton / Presentation). Review its identity before conversion.'
    )
  })

  it('leaves the rendered presentation sets to their existing rules', () => {
    const tone = designNode({
      type: 'INSTANCE',
      name: 'Button / Tone',
      component: { key: 'variant', setKey: presentationKeys.Button, name: 'Button / Tone' },
      children: [instance('Avatar')]
    })

    expect(identifyComponent(tone)).toBeNull()
    expect(identifyCatalogComponent(tone)).toBeNull()
    expect(analyzeSelection(tone).findings[0]?.message).toBe(
      'Unverified component (Button / Tone). Review its identity before conversion.'
    )
  })
})

describe('library catalog data', () => {
  const entries = [...Object.entries(libraryCatalog), ...Object.entries(catalogPresentationKeys)]

  it('uses unique observed keys', () => {
    const keys = [...entries, ...Object.entries(catalogFormerKeys)].map(([, key]) => key)

    expect(new Set(keys).size).toBe(keys.length)
    for (const key of keys) expect(key).toMatch(/^[0-9a-f]{40}$/u)
  })

  it('names only registry component families', () => {
    const families = new Set(registry.components.map(component => component.name))
    // Families still waiting for a Lumen UI Library asset; docs/feature-roadmap.md tracks them.
    const awaitingLibraryAsset = [
      'AnimationTimeline',
      'Banner',
      'CanvasToolbar',
      'ChoiceList',
      'DotAudio',
      'DotBorder',
      'DotBurst',
      'DotChart',
      'DotConstellation',
      'DotCounter',
      'DotCursor',
      'DotDissolve',
      'DotDrawing',
      'DotField',
      'DotFlow',
      'DotGeometry',
      'DotGlobe',
      'DotGradient',
      'DotIllustration',
      'DotImage',
      'DotMagnet',
      'DotMorph',
      'DotPageTransition',
      'DotPhysics',
      'DotPoster',
      'DotProgress',
      'DotReadingProgress',
      'DotReveal',
      'DotScene',
      'DotScramble',
      'DotScroll',
      'DotSequence',
      'DotShape',
      'DotSignature',
      'DotSpectrum',
      'DotStatus',
      'DotSurface',
      'DotText',
      'DotTicker',
      'DotTrail',
      'DotTransition',
      'DotTypography',
      'DotVeil',
      'DotWave',
      'FieldGroup',
      'FormActions',
      'FormSection',
      'GradientEditor',
      'KeyframeEditor',
      'MotionToggle',
      'PresetGallery',
      'SeatMap',
      'SiteFooterGroup',
      'Thread',
      'VoiceRecorder',
      'WorkspacePanel'
    ]

    expect(Object.keys(libraryCatalog).filter(name => !families.has(name))).toEqual([])
    expect([...families].filter(name => !Object.hasOwn(libraryCatalog, name)).sort()).toEqual(awaitingLibraryAsset)
  })

  it.each(['SectionHeader', 'Sheet'] as const)(
    'resolves %s through its former standalone key and its new component set',
    name => {
      const component = (key: string, setKey: string | null) =>
        designNode({ id: `former-${name}`, name, type: 'INSTANCE', layout: null, component: { key, setKey, name } })

      expect(Object.keys(catalogFormerKeys)).toContain(name)
      expect(identifyCatalogComponent(component(catalogFormerKeys[name], null))).toBe(name)
      expect(identifyCatalogComponent(component(catalogFormerKeys[name], libraryCatalog[name]))).toBe(name)
      expect(identifyCatalogComponent(component('observed-new-variant-key', libraryCatalog[name]))).toBe(name)
    }
  )

  it('agrees with the rendered component, presentation and native control keys', () => {
    const catalogByName = new Map<string, string>(Object.entries(libraryCatalog))
    const ownerByKey = new Map(entries.map(([name, key]): [string, string] => [key, name]))
    const rendered = new Set<string>(Object.values(presentationKeys))

    for (const [name, keys] of Object.entries(componentKeys)) {
      expect(keys).toContain(catalogByName.get(name))
      for (const key of keys) expect(ownerByKey.get(key) ?? name).toBe(name)
    }

    for (const [, key] of entries) expect(rendered.has(key)).toBe(false)
    for (const name of ['Label', 'Checkbox', 'Progress'] as const)
      expect(identifyCatalogComponent(control(name, {}))).toBe(name)
  })
})
