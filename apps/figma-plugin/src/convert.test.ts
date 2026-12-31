import { Script } from 'node:vm'

import { transform } from '@astrojs/compiler'
import { describe, expect, test as it, test } from 'vitest'
import { type ComponentName, componentKeys } from './contracts.js'
import { analyzeSelection } from './convert.js'
import { componentNode, designNode, editorialFixture, settingsFixture } from './fixtures.js'
import { isPluginMessage, resultMessage } from './model.js'
import {
  appearancesFor,
  defaultFor,
  defaultTarget,
  isPlatform,
  layoutFor,
  platforms,
  supportsAppearance,
  versions
} from './targets.js'

describe('Lumen Figma conversion', () => {
  it('converts the six supported components with accessible compound primitives', async () => {
    const result = analyzeSelection(settingsFixture)
    expect(result.findings.filter(finding => finding.status === 'verified')).toHaveLength(6)
    expect(result.code).toContain('visualSize="default"')
    expect(result.code).not.toContain('<Input size=')
    expect(result.code).toContain('<TabsList aria-label="Sections">')
    expect(result.code).toContain('<TabsPanel value="settings">')
    expect(result.code).toContain('data-ui-dialog-trigger=')
    for (const part of ['DialogHeader', 'DialogTitle', 'DialogBody', 'DialogFooter', 'DialogClose']) {
      expect(result.code).toContain(part)
    }
    expect(result.code).not.toContain('data-ui-dialog-close')
    expect(result.code).toContain('aria-labelledby=')
    expect(result.code).toContain('aria-describedby=')
    expect(result.code).toContain('<Label for="lumen-figma-3">')
    expect(result.code).toContain('<Input id="lumen-figma-3"')
    const compiled = await transform(result.code)
    expect(compiled.diagnostics).toEqual([])
  })

  it('recognizes renamed instances by identity rather than layer name', () => {
    const button = componentNode('Button', { Label: 'Save', Variant: 'Outline', Size: 'Sm' })
    button.name = 'Primary save action'
    expect(analyzeSelection(button).code).toContain('<Button variant="outline" size="sm">')
  })

  it('recognizes variant keys when a remote parent set is unavailable', () => {
    const key = componentKeys.Button[1]
    if (!key) throw new Error('Missing observed Button variant key.')
    const node = componentNode('Button', { Label: 'Save', Variant: 'Default', Size: 'Default' })
    node.component = { key, setKey: null, name: 'Variant=Default, Size=Default' }
    expect(analyzeSelection(node).findings[0]?.status).toBe('verified')
  })

  it('does not silently convert impostors or detached component names', () => {
    const node = componentNode('Button')
    node.component = { key: 'untrusted-copy', setKey: null, name: 'Button' }
    const result = analyzeSelection(node)
    expect(result.findings[0]?.status).toBe('inferred')
    expect(result.code).not.toContain('import { Button')
    expect(analyzeSelection(designNode({ name: 'Button' })).findings[0]?.status).toBe('inferred')
  })

  it('keeps linked inputs in ordinary Field frames without treating the frame or a copied instance as a Field', () => {
    const input = componentNode('Input', { Size: 'Default', Placeholder: 'Team name' })
    input.id = 'linked-input'
    const wrapper = designNode({ name: 'Field', children: [input] })
    const copied = componentNode('Field', {}, [input])
    copied.component = { name: 'Field', key: 'copy', setKey: null }
    for (const platform of Object.keys(platforms)) {
      if (!isPlatform(platform)) throw new Error('Expected an export target.')
      const target = defaultFor(platform)
      const plain = analyzeSelection(wrapper, target)
      expect(plain.code).toContain('Team name')
      expect(plain.findings.filter(finding => finding.status === 'verified').map(finding => finding.nodeId)).toEqual([
        'linked-input'
      ])
      expect(plain.findings.some(finding => finding.status === 'inferred' && finding.nodeId === wrapper.id)).toBe(true)
      expect(analyzeSelection(copied, target).code).not.toContain('Team name')
    }
  })

  it('includes unknown design content in the handoff while omitting unsupported code', () => {
    const result = analyzeSelection(designNode({ type: 'VECTOR', name: 'Custom illustration' }))
    expect(result.findings[0]?.status).toBe('unsupported')
    expect(result.handoff).toContain('Custom illustration')
    expect(result.code).not.toContain('<svg')
  })

  it('preserves disabled and loading states and flags icon swaps and actions', () => {
    const result = analyzeSelection(
      componentNode('Button', {
        Label: 'Delete',
        Variant: 'Destructive',
        Size: 'Icon',
        Disabled: true,
        Loading: true,
        Icon: 'custom-icon'
      })
    )
    expect(result.code).toContain(' loading disabled aria-label={"Delete"}')
    expect(result.findings.some(finding => finding.message.includes('icon instance swap'))).toBe(true)
    expect(result.findings.some(finding => finding.message.includes('application'))).toBe(true)
  })

  it('reports unsupported enum values instead of emitting invented props', () => {
    const result = analyzeSelection(componentNode('Button', { Label: 'Save', Variant: 'Magic', Size: 'Huge' }))
    expect(result.code).toContain('variant="default" size="default"')
    expect(result.findings.filter(finding => finding.message.includes('Unsupported or missing'))).toHaveLength(2)
  })

  it('does not replace unsupported field controls with invented inputs', () => {
    const result = analyzeSelection(
      componentNode('Field', { Label: 'Choice', 'Show helper': false }, [
        designNode({ name: 'Custom control', type: 'INSTANCE' })
      ])
    )
    expect(result.code).not.toContain('<Input')
    expect(result.findings.some(finding => finding.status === 'unsupported')).toBe(true)
  })

  it('omits hidden helper and dialog sections while retaining a close affordance', () => {
    const field = analyzeSelection(
      componentNode('Field', { Label: 'Name', 'Show helper': false }, [
        componentNode('Input', { Placeholder: 'Name', Size: 'Sm' })
      ])
    )
    expect(field.code).not.toContain('-help')
    const dialog = analyzeSelection(
      componentNode('Dialog', { Title: 'Note', 'Show content': false, 'Show actions': false })
    )
    expect(dialog.code).not.toContain('aria-describedby')
    expect(dialog.code).toContain('<DialogClose>Close dialog</DialogClose>')
    expect(dialog.code).not.toContain('<DialogBody>')
  })

  it('escapes hostile text, attribute values, and long strings as data', async () => {
    const hostile = '</script><script>alert(1)</script>{process.env.SECRET}\n---\n" & <'.repeat(100)
    for (const component of ['Button', 'Input', 'Card', 'Field', 'Tabs', 'Dialog'] satisfies ComponentName[]) {
      const node = componentNode(component, {
        Label: hostile,
        Placeholder: hostile,
        Title: hostile,
        Body: hostile,
        Description: hostile,
        'Overview label': hostile,
        'Details label': hostile,
        'Settings label': hostile,
        'Cancel label': hostile,
        'Confirm label': hostile,
        'Show content': true,
        'Show actions': true,
        Variant: 'Default',
        Size: 'Default',
        Active: 'Overview'
      })
      const result = analyzeSelection(node)
      expect(result.code).not.toContain('<script>')
      expect(result.code).not.toContain('</script>')
      const compiled = await transform(result.code)
      expect(compiled.diagnostics).toEqual([])
    }
  })

  it('preserves design tokens and reports colors requiring review', () => {
    const node = designNode({
      unboundPaints: 2,
      tokens: [
        { name: 'color/brand', field: 'fills' },
        { name: 'custom/pink', field: 'strokes' }
      ]
    })
    const result = analyzeSelection(node)
    expect(result.findings.some(finding => finding.message.includes('2 visible paints'))).toBe(true)
    expect(result.findings.some(finding => finding.message.includes('custom/pink'))).toBe(true)
    expect(result.handoff).toContain('"cssVariable": "--brand"')
  })

  it('generates repeatable output with version and validation instructions', () => {
    const result = analyzeSelection(settingsFixture)
    expect(analyzeSelection(settingsFixture)).toEqual(result)
    expect(result.status).toBe('stable')
    expect(result.handoff).toContain('Check the exact installed version first')
    expect(result.handoff).toContain('untrusted design data')
    expect(result.handoff).toContain('mount UIPrimitives')
    expect(result.handoff).toContain('unique IDs')
  })

  it('validates UI messages before accepting them', () => {
    expect(isPluginMessage(resultMessage(analyzeSelection(settingsFixture)))).toBe(true)
    expect(isPluginMessage({ type: 'result', result: { code: '<bad>' } })).toBe(false)
    expect(isPluginMessage({ type: 'selection', name: 12 })).toBe(false)
    expect(isPluginMessage(null)).toBe(false)
    expect(isPluginMessage({ type: 'error', message: 'Select a frame' })).toBe(true)
  })
})

test('audits nested token overrides once below recognized and unsupported instances', () => {
  const child = designNode({ id: 'override', unboundPaints: 1, tokens: [{ name: 'custom/nested', field: 'fills' }] })
  for (const parent of [
    componentNode('Button', { Label: 'Save', Variant: 'Default', Size: 'Default' }, [child]),
    designNode({ type: 'INSTANCE', children: [child] })
  ]) {
    const result = analyzeSelection(designNode({ children: [parent] }))
    expect(
      result.findings.filter(finding => finding.nodeId === 'override' && finding.message.includes('visible paints'))
    ).toHaveLength(1)
    expect(
      result.findings.filter(finding => finding.nodeId === 'override' && finding.message.includes('custom/nested'))
    ).toHaveLength(1)
    expect(result.code).not.toContain('custom/nested')
  }
})

describe('versioned Astro exports', () => {
  it('defaults to the v7 contract and still asks the agent to check the installed version', () => {
    const result = analyzeSelection(componentNode('Button', { Label: 'Continue', Variant: 'Default', Size: 'Default' }))
    expect(defaultTarget.version).toBe('7.2.0')
    expect(result.lumenVersion).toBe('7.2.0')
    expect(result.handoff).not.toContain('release candidate')
    expect(result.handoff).toContain('Check the exact installed version first.')
    expect(result.handoff).toContain('Each Astro component loads its CSS')
    expect(result.handoff).not.toContain('Import the full adapter stylesheet')
    expect(isPluginMessage(resultMessage(result))).toBe(true)
  })

  it.each(['astro', 'react', 'elements'] as const)('exports independent v6 Button tone for %s only', platform => {
    const button = componentNode('Button', { Label: 'Remove', Variant: 'Ghost', Tone: 'Danger', Size: 'Sm' })
    const current = analyzeSelection(button, { platform, version: '6.0.0', appearance: 'project' })
    expect(current.code).toContain('variant="ghost" tone="danger" size="sm"')
    for (const version of ['5.0.0', '4.4.0'] as const) {
      const older = analyzeSelection(button, { platform, version, appearance: 'project' })
      expect(older.code).toContain('variant="ghost" size="sm"')
      expect(older.code).not.toContain('tone=')
      expect(older.findings.some(finding => finding.message.includes('Independent Button tone requires'))).toBe(true)
    }
    const invalid = analyzeSelection(
      { ...button, properties: { ...button.properties, Tone: '" onload="evil()' } },
      {
        platform,
        version: '6.0.0',
        appearance: 'project'
      }
    )
    expect(invalid.code).not.toContain('onload')
    expect(invalid.findings.some(finding => finding.message.includes('Unsupported Button tone'))).toBe(true)
  })

  it('exports v6 theme imports and excludes those themes from older contracts', () => {
    for (const appearance of ['classic', 'luminous', 'voltage', 'signal', 'aura'] as const) {
      expect(supportsAppearance('6.0.0', appearance)).toBe(true)
      expect(supportsAppearance('5.0.0', appearance)).toBe(false)
      expect(supportsAppearance('4.4.0', appearance)).toBe(false)
      for (const platform of ['astro', 'react', 'elements'] as const) {
        const result = analyzeSelection(componentNode('Card'), { platform, version: '6.0.0', appearance })
        expect(result.layout).toContain(`@santi020k/lumen-${platform}/styles/themes/${appearance}.css`)
        expect(result.layout).toContain(platform === 'astro' ? `data-lumen-preset="${appearance}"` : `"${appearance}"`)
      }
    }
    expect(layoutFor({ version: '6.0.0', appearance: 'project' }, true)).toContain('/styles/effects/glass.css')
  })

  it.each(['7.2.0', '7.1.0'] as const)(
    'exports the Lumen %s Dots theme import and preset with a starting mode',
    version => {
      for (const platform of ['astro', 'react', 'elements'] as const) {
        const result = analyzeSelection(componentNode('Card'), {
          platform,
          version,
          appearance: 'dots',
          scheme: 'dark'
        })
        expect(result.lumenVersion).toBe(version)
        expect(result.layout).toContain(`@santi020k/lumen-${platform}/styles/themes/dots.css`)
        expect(result.layout).toContain(platform === 'astro' ? 'data-lumen-preset="dots"' : '"dots"')
        expect(result.layout).toContain('data-theme="dark"')
      }
    }
  )

  it('keeps the Lumen 7.1 dialog and form recipe hints on the 7.2 contract', () => {
    for (const platform of ['astro', 'react', 'elements'] as const) {
      const result = analyzeSelection(settingsFixture, { platform, version: '7.2.0', appearance: 'project' })
      expect(result.handoff).toContain(`lumen add adaptive-overlay --target ${platform}`)
      expect(result.handoff).toContain('Form and Field contracts')
    }
  })

  it('exports the v6 Studio theme and keeps the Lumen 5 Studio preset on older contracts', () => {
    for (const version of versions) {
      expect(supportsAppearance(version, 'studio')).toBe(true)
    }
    for (const platform of ['astro', 'react', 'elements'] as const) {
      const result = analyzeSelection(componentNode('Card'), { platform, version: '6.0.0', appearance: 'studio' })
      expect(result.layout).toContain(`@santi020k/lumen-${platform}/styles/themes/studio.css`)
      expect(result.layout).toContain(platform === 'astro' ? 'data-lumen-preset="studio"' : '"studio"')
    }
  })

  it.each(['astro', 'react', 'elements'] as const)('exports v6 starting modes and explicit Lumen in %s', platform => {
    const selection = componentNode('Card')
    for (const appearance of [
      'project',
      'lumen',
      'paper',
      'classic',
      'luminous',
      'voltage',
      'signal',
      'studio',
      'aura',
      'glass'
    ] as const) {
      for (const scheme of ['light', 'dark'] as const) {
        const result = analyzeSelection(selection, { platform, version: '6.0.0', appearance, scheme })
        const rootAttribute =
          appearance === 'project'
            ? `data-theme="${scheme}"`
            : `data-lumen-preset="${appearance === 'lumen' ? 'default' : appearance}"`
        expect(result.layout).toContain(`data-theme="${scheme}"`)
        expect(result.handoff).toContain(`"scheme": "${scheme}"`)
        expect(result.layout).toContain(rootAttribute)
        expect(result.layout.includes('data-lumen-preset')).toBe(appearance !== 'project')
        expect(result.layout).not.toContain('themes/lumen.css')
      }
    }
    const inherited = analyzeSelection(selection, { platform, version: '6.0.0', appearance: 'project' })
    expect(inherited.layout).not.toContain('data-theme')
    expect(inherited.layout).not.toContain('data-lumen-preset')
    expect(inherited.handoff).toContain('"scheme": "project"')
    for (const appearance of ['santi020k-light', 'santi020k-dark'] as const) {
      const branded = analyzeSelection(selection, { platform, version: '6.0.0', appearance })
      expect(branded.layout).toContain(`data-theme="${appearance}"`)
      expect(branded.layout).not.toContain('data-lumen-preset')
      expect(branded.handoff).toContain(`"scheme": "${appearance === 'santi020k-dark' ? 'dark' : 'light'}"`)
    }
  })

  it.each(['react', 'elements'] as const)('initializes %s themes and preserves existing root attributes', platform => {
    const result = analyzeSelection(componentNode('Card'), {
      platform,
      version: '6.0.0',
      appearance: 'signal',
      scheme: 'dark'
    })
    const setup = new Script(
      result.layout
        .split('\n')
        .filter(line => !line.startsWith('import '))
        .join('\n')
    )
    for (const existing of [false, true]) {
      const attributes = new Map<string, string>(
        existing
          ? [
              ['data-theme', 'santi020k-light'],
              ['data-lumen-preset', 'field']
            ]
          : []
      )
      setup.runInNewContext({
        customElements: { get: () => true },
        document: {
          documentElement: {
            hasAttribute: (name: string) => attributes.has(name),
            setAttribute: (name: string, value: string) => attributes.set(name, value)
          }
        }
      })
      expect(attributes.get('data-theme')).toBe(existing ? 'santi020k-light' : 'dark')
      expect(attributes.get('data-lumen-preset')).toBe(existing ? 'field' : 'signal')
    }
    const serverResult: unknown = setup.runInNewContext({ customElements: { get: () => true } })
    expect(serverResult).toBeUndefined()
  })

  it.each([
    ['handles Enter itself', true],
    ['toggles only on click', false]
  ] as const)('toggles an Elements theme switch once per key press when it %s', (_behavior, handlesKeys) => {
    const result = analyzeSelection(componentNode('ThemeToggle'), {
      platform: 'elements',
      version: '6.0.0',
      appearance: 'paper'
    })
    const setup = new Script(
      result.layout
        .split('\n')
        .filter(line => !line.startsWith('import '))
        .join('\n')
    )
    class ThemeSwitch {
      clicks = 0
      matches = (selector: string) => selector === '[data-lumen-figma-theme-switch]'
      click = () => {
        this.clicks += 1
      }
    }
    interface KeyPress {
      key: string
      repeat: boolean
      target: ThemeSwitch
      defaultPrevented: boolean
      preventDefault: () => void
    }
    const listeners: { listener: (event: KeyPress) => void; capture: boolean }[] = []
    setup.runInNewContext({
      HTMLElement: ThemeSwitch,
      customElements: { get: () => true },
      document: {
        addEventListener: (_type: string, listener: (event: KeyPress) => void, capture = false) => {
          listeners.push({ listener, capture })
        },
        documentElement: { hasAttribute: () => true }
      }
    })
    const control = new ThemeSwitch()
    const press: KeyPress = {
      key: 'Enter',
      repeat: false,
      target: control,
      defaultPrevented: false,
      preventDefault: () => {
        press.defaultPrevented = true
      }
    }
    const dispatch = (capture: boolean) => {
      for (const entry of listeners) if (entry.capture === capture) entry.listener(press)
    }
    // DOM order: document capture listeners, then the switch itself, then document bubble listeners.
    dispatch(true)
    if (handlesKeys && !press.defaultPrevented) control.click()
    dispatch(false)
    expect(control.clicks).toBe(1)
  })

  it.each(versions)('maps the editorial library using public %s components', async version => {
    const result = analyzeSelection(editorialFixture, { version, appearance: 'glass' })
    expect(result.findings.filter(finding => finding.status === 'verified')).toHaveLength(15)
    expect(result.code).toContain('<Badge variant="success">{"Ready"}</Badge>')
    expect(result.code).toContain('<Code variant="block" code={"pnpm install"} wrap />')
    expect(result.code).toContain('<TimelineItem>')
    expect(result.code).toContain('initialValue="npm" copy={true} wrap={true}')
    expect(result.code).toContain(
      'animation="slide-up" duration="fast" delay={10} stagger={40} threshold={0.25} once={false}'
    )
    expect(result.code).toContain('<Kbd>{"Enter"}</Kbd>')
    expect(result.code).toContain('<li>{"Verify"}</li>')
    expect(result.code).toContain('<Note borderPosition="right"')
    expect(result.handoff).toContain(result.layout)
    expect(result.handoff).toContain(`"lumenVersion": "${version}"`)
    expect((await transform(result.code)).diagnostics).toEqual([])
  })

  it('loads only the styles and component entries supported by each target', () => {
    const current = analyzeSelection(editorialFixture, { version: '5.0.0', appearance: 'studio' })
    const legacy = analyzeSelection(editorialFixture, { version: '4.4.0', appearance: 'studio' })
    expect(current.code).toContain("import TimelineItem from '@santi020k/lumen-astro/components/TimelineItem'")
    expect(current.layout).toContain('/styles/themes/studio.css')
    expect(current.layout).not.toContain('/styles.css')
    const paper = analyzeSelection(editorialFixture, { version: '5.0.0', appearance: 'paper' })
    expect(paper.code).toContain('appearance="editorial"')
    expect(legacy.code).not.toContain('/components/')
    expect(legacy.layout).toContain('/styles.css')
    expect(legacy.layout).not.toContain('/themes/')
    expect(current.handoff).toContain('lumen add article-reading')
    expect(current.handoff).toContain('lumen add code-example')
    expect(legacy.handoff).not.toContain('lumen add')
  })

  it('only offers appearances implemented by the selected release', () => {
    expect(appearancesFor('4.4.0').map(option => option.value)).not.toContain('paper')
    expect(supportsAppearance('4.4.0', 'field')).toBe(false)
    expect(supportsAppearance('5.0.0', 'field')).toBe(true)
    expect(supportsAppearance('5.0.0', 'studio')).toBe(true)
    for (const appearance of ['field', 'clay', 'kinjar']) {
      expect(supportsAppearance('6.0.0', appearance)).toBe(false)
    }
    expect(supportsAppearance('6.0.0', 'studio')).toBe(true)
    expect(appearancesFor('6.0.0').map(option => option.value)).toEqual([
      'project',
      'lumen',
      'paper',
      'classic',
      'luminous',
      'voltage',
      'signal',
      'studio',
      'aura',
      'glass',
      'santi020k',
      'santi020k-mono'
    ])
    expect(appearancesFor('7.1.0').map(option => option.value)).toEqual([
      'project',
      'lumen',
      'paper',
      'classic',
      'luminous',
      'voltage',
      'signal',
      'studio',
      'mono',
      'aura',
      'dots',
      'glass',
      'santi020k',
      'santi020k-mono'
    ])
    expect(appearancesFor('7.2.0')).toEqual(appearancesFor('7.1.0'))
    for (const version of ['5.0.0', '4.4.0'] as const) {
      expect(appearancesFor(version).map(option => option.value)).toContain('santi020k')
      expect(appearancesFor(version).map(option => option.value)).not.toContain('santi020k-mono')
    }
    expect(supportsAppearance('5.0.0', 'paper')).toBe(true)
    expect(supportsAppearance('5.0.0', 'constructor')).toBe(false)
    expect(layoutFor({ version: '5.0.0', appearance: 'glass' })).toContain('/styles/effects/glass.css')
    expect(layoutFor({ version: '5.0.0', appearance: 'project' })).not.toContain('.css')
    const branded = analyzeSelection(componentNode('ThemeToggle'), { version: '5.0.0', appearance: 'santi020k-dark' })
    expect(branded.layout).toContain('data-theme="santi020k-dark"')
    expect(branded.code).toContain('lightTheme="santi020k-light" darkTheme="santi020k-dark"')
  })

  it('preserves code line breaks and excludes filename and language layers', () => {
    const code = analyzeSelection(
      componentNode('Code', { Variant: 'Block', Wrap: 'Off' }, [
        designNode({ type: 'TEXT', name: 'TS', text: 'TypeScript' }),
        designNode({ type: 'TEXT', name: 'Line', text: 'first("value")' }),
        designNode({ type: 'TEXT', name: 'Line', text: 'second()' })
      ])
    ).code
    expect(code).toContain(JSON.stringify('first("value")\nsecond()'))
    expect(code).not.toContain('TypeScript')
  })

  it('escapes code examples and rejects invalid reveal timing', async () => {
    const hostile = '</script>{import.meta.env}'
    const code = analyzeSelection(componentNode('CodeTabs', { 'Npm code': hostile })).code
    expect(code).not.toContain('</script>')
    expect((await transform(code)).diagnostics).toEqual([])
    const result = analyzeSelection(
      componentNode('RevealGroup', { Delay: hostile, Threshold: '2', Stagger: 'Infinity' })
    )
    expect(result.code).toContain('delay={0} stagger={80} threshold={0.15}')
    expect(result.findings.some(finding => finding.message.includes('Review Threshold'))).toBe(true)
  })
})

describe('santi020k Mono and generated palettes', () => {
  const monoSwitch = {
    astro: { output: 'code', text: 'lightTheme="santi020k-mono-light" darkTheme="santi020k-mono-dark"' },
    react: { output: 'code', text: 'const prefix = "santi020k-mono-"' },
    elements: { output: 'layout', text: 'const prefix = "santi020k-mono-"' }
  } as const

  it.each(['astro', 'react', 'elements'] as const)('exports santi020k Mono in both modes for %s', platform => {
    const { output, text } = monoSwitch[platform]

    for (const scheme of ['light', 'dark'] as const) {
      const appearance = `santi020k-mono-${scheme}` as const
      const result = analyzeSelection(componentNode('ThemeToggle'), { platform, version: '6.0.0', appearance })
      expect(result.layout).toContain(`@santi020k/lumen-${platform}/styles/themes/santi020k.css`)
      expect(result.layout).toContain(platform === 'astro' ? `data-theme="${appearance}"` : `'${appearance}'`)
      expect(result.layout).not.toContain('data-lumen-preset')
      expect(result.handoff).toContain(`"scheme": "${scheme}"`)
      expect(result[output]).toContain(text)
    }
  })

  it.each([
    ['field', 'field'],
    ['#7c3aed', 'brand-7c3aed']
  ] as const)('applies the %s palette over a v6 preset in Astro', (palette, name) => {
    const result = analyzeSelection(componentNode('Card'), {
      platform: 'astro',
      version: '6.0.0',
      appearance: 'luminous',
      scheme: 'dark',
      palette
    })
    expect(result.layout).toContain(`data-lumen-preset="luminous" data-theme="dark" data-lumen-palette="${name}"`)
    expect(result.layout).toContain('<style is:inline>')
    expect(result.layout).toContain(`[data-lumen-palette="${name}"] {`)
    expect(result.layout).toContain(`--_palette-${name}-brand:`)
    expect(result.layout).toContain('@santi020k/lumen-astro/styles/themes/luminous.css')
    expect(result.handoff).toContain('createLumenPalette')
    expect(result.handoff).toContain(`"name": "${name}"`)
    expect(result.handoff).toContain('"seeds"')
  })

  it('compiles the Astro layout with the inline palette', async () => {
    const layout = layoutFor({ platform: 'astro', version: '6.0.0', appearance: 'project', palette: 'kinjar' })
    const { diagnostics } = await transform(layout)
    expect(diagnostics).toEqual([])
    expect(layout).toContain('data-lumen-palette="kinjar"')
  })

  it.each(['react', 'elements'] as const)('injects the palette once from the %s setup', platform => {
    const result = analyzeSelection(componentNode('Card'), {
      platform,
      version: '6.0.0',
      appearance: 'project',
      palette: '#0f766e'
    })
    const setup = new Script(
      result.layout
        .split('\n')
        .filter(line => !line.startsWith('import '))
        .join('\n')
    )
    const attributes = new Map<string, string>()
    const styles: { dataset: Record<string, string>; textContent: string }[] = []
    const document = {
      documentElement: {
        hasAttribute: (name: string) => attributes.has(name),
        setAttribute: (name: string, value: string) => attributes.set(name, value)
      },
      createElement: () => ({ dataset: {}, textContent: '' }),
      head: { append: (style: { dataset: Record<string, string>; textContent: string }) => styles.push(style) },
      querySelector: (selector: string) =>
        styles.find(style => selector === `style[data-lumen-palette-css="${style.dataset.lumenPaletteCss}"]`) ?? null
    }
    for (let run = 0; run < 2; run += 1) setup.runInNewContext({ customElements: { get: () => true }, document })
    expect(attributes.get('data-lumen-palette')).toBe('brand-0f766e')
    expect(styles).toHaveLength(1)
    expect(styles[0]?.dataset.lumenPaletteCss).toBe('brand-0f766e')
    expect(styles[0]?.textContent).toContain('[data-lumen-palette="brand-0f766e"] {')
    expect(result.handoff).toContain('brand palette (#0f766e)')
  })

  it('adds no palette output to older contracts', () => {
    const card = componentNode('Card')
    const previous = analyzeSelection(card, { platform: 'astro', version: '5.0.0', appearance: 'paper' })
    expect(previous.layout).not.toContain('data-lumen-palette')
    expect(previous.handoff).not.toContain('createLumenPalette')
  })
})
