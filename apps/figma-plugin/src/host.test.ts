// cspell:words documentchange nodechange
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { Script } from 'node:vm'

import { build } from 'esbuild'
import { beforeAll, describe, expect, test as it, test } from 'vitest'

import manifest from '../manifest.json'

import { componentKeys } from './contracts.js'
import { isPluginMessage, type PluginMessage } from './model.js'
import { presentationKeys } from './presentations.js'

interface MockNode {
  id: string
  name: string
  type: string
  visible: boolean
  characters: string
  children: MockNode[]
  key?: string
  defaultVariant?: MockNode
  parent?: MockNode
  variantProperties?: Record<string, string>
  componentPropertyDefinitions?: Record<string, { type: string; defaultValue: string | boolean }>
  fills?: readonly Paint[]
  strokes?: readonly Paint[]
  componentProperties: Record<string, { type: string; value: string | boolean }>
  getMainComponentAsync: () => Promise<{
    key: string
    name: string
    parent: { type: 'COMPONENT_SET'; key: string; name: string } | null
  } | null>
}

const node = (changes: Partial<MockNode> = {}): MockNode => ({
  id: '1:1',
  name: 'Example',
  type: 'FRAME',
  visible: true,
  characters: '',
  children: [],
  componentProperties: {},
  getMainComponentAsync: () => Promise.resolve(null),
  ...changes
})

let script: Script
beforeAll(async () => {
  const output = await build({
    entryPoints: [fileURLToPath(new URL('./plugin.ts', import.meta.url))],
    bundle: true,
    format: 'iife',
    platform: 'browser',
    write: false
  })
  const source = output.outputFiles[0]?.text
  if (!source) throw new Error('Missing sandbox bundle.')
  script = new Script(source)
})

interface HostOptions {
  stored?: Map<string, unknown>
  nodes?: MockNode[]
  storage?: { get?: () => Promise<unknown>; set?: () => Promise<void> }
}

const host = (selection: MockNode[], pluginId?: string, options: HostOptions = {}) => {
  const relaunchCommands: string[] = []
  const stored = options.stored ?? new Map<string, unknown>()
  const storageWrites: unknown[] = []
  const located: string[][] = []
  const lookups = new Map((options.nodes ?? []).map(entry => [entry.id, entry]))
  const clientStorage = {
    getAsync: (key: string) => options.storage?.get?.() ?? Promise.resolve(stored.get(key)),
    setAsync: (key: string, value: unknown) => {
      storageWrites.push(value)
      if (options.storage?.set) return options.storage.set()
      stored.set(key, structuredClone(value))
      return Promise.resolve()
    },
    deleteAsync: (key: string) => {
      stored.delete(key)
      return Promise.resolve()
    }
  }
  const messages: PluginMessage[] = []
  const events = new Map<string, () => void>()
  const pageEvents = new Map<string, () => void>()
  const ui = {
    onmessage: (_message: unknown): void => undefined,
    postMessage: (message: unknown) => {
      if (!isPluginMessage(message)) throw new Error('Invalid sandbox message.')
      messages.push(message)
    }
  }
  const page = {
    selection,
    on: (type: string, callback: () => void) => {
      pageEvents.set(type, callback)
    },
    off: (type: string) => {
      pageEvents.delete(type)
    }
  }
  script.runInNewContext({
    __html__: '<div>Plugin test</div>',
    figma: {
      pluginId,
      mixed: Symbol('mixed'),
      ui,
      currentPage: page,
      root: {
        setRelaunchData: (data: Record<string, string>) => {
          if (!pluginId || pluginId === 'local-extension')
            throw new Error('Cannot set relaunch data in a plugin without an ID.')
          relaunchCommands.push(...Object.keys(data))
        }
      },
      showUI: () => undefined,
      on: (type: string, callback: () => void) => {
        events.set(type, callback)
      },
      variables: { getVariableByIdAsync: () => Promise.resolve(null) },
      clientStorage,
      getNodeByIdAsync: (id: string) => Promise.resolve(lookups.get(id) ?? null),
      viewport: {
        scrollAndZoomIntoView: (targets: MockNode[]) => {
          located.push(targets.map(target => target.id))
        }
      }
    }
  })
  const send = async (message: unknown) => {
    ui.onmessage(message)
    await settle()
  }
  return { messages, events, pageEvents, page, send, relaunchCommands, stored, storageWrites, located, lookups }
}

const settle = async () => {
  for (let turn = 0; turn < 5; turn += 1) await new Promise<void>(resolve => setImmediate(resolve))
}

describe('Figma host lifecycle', () => {
  it('only sets the relaunch shortcut for the registered plugin identity', () => {
    expect(host([]).relaunchCommands).toEqual([])
    expect(host([], 'local-extension').relaunchCommands).toEqual([])
    expect(host([], manifest.id).relaunchCommands).toEqual(['inspect'])
  })

  it('waits for the UI handshake and rejects empty or multiple selections', async () => {
    const app = host([])
    expect(app.messages).toEqual([])
    await app.send({ type: 'ready' })
    expect(app.messages.at(-1)).toEqual({ type: 'selection', name: null })
    await app.send({ type: 'analyze', version: '5.0.0', appearance: 'project' })
    expect(app.messages.at(-1)?.type).toBe('error')
    app.page.selection = [node(), node()]
    await app.send({ type: 'analyze', version: '5.0.0', appearance: 'project' })
    expect(app.messages.at(-1)?.type).toBe('error')
  })

  it('exports visible design data and ignores malformed commands', async () => {
    const app = host([
      node({
        children: [node({ type: 'TEXT', characters: 'Visible' }), node({ visible: false, characters: 'Hidden' })]
      })
    ])
    await app.send(null)
    await app.send({ type: 'delete' })
    expect(app.messages).toEqual([])
    await app.send({ type: 'analyze', version: '5.0.0', appearance: 'project' })
    const message = app.messages.at(-1)
    expect(message?.type).toBe('result')
    if (message?.type !== 'result') throw new Error('Expected conversion result.')
    expect(message.result.code).toContain('Visible')
    expect(message.result.handoff).not.toContain('Hidden')
  })

  it('rejects unsupported targets and exports the version requested by the panel', async () => {
    const app = host([node()])
    for (const [version, appearance] of [
      ['3.0.0', 'project'],
      ['4.4.0', 'paper'],
      ['5.0.0', '__proto__']
    ]) {
      await app.send({ type: 'analyze', version, appearance })
      expect(app.messages.at(-1)?.type).toBe('error')
    }
    await app.send({ type: 'analyze', platform: '__proto__', version: '5.0.0', appearance: 'project' })
    expect(app.messages.at(-1)?.type).toBe('error')
    await app.send({ type: 'analyze', version: '4.4.0', appearance: 'studio' })
    const message = app.messages.at(-1)
    if (message?.type !== 'result') throw new Error('Expected the requested v4 export.')
    expect(message.result.lumenVersion).toBe('4.4.0')
    expect(message.result.layout).toContain('styles.css')
  })

  it('validates the v6 starting mode before inspecting and preserves it in the export', async () => {
    const app = host([node()])
    for (const scheme of ['system', '__proto__', null]) {
      await app.send({ type: 'analyze', platform: 'astro', version: '6.0.0', appearance: 'signal', scheme })
      expect(app.messages.at(-1)?.type).toBe('error')
    }
    await app.send({ type: 'analyze', platform: 'astro', version: '5.0.0', appearance: 'paper', scheme: 'dark' })
    expect(app.messages.at(-1)?.type).toBe('error')
    await app.send({ type: 'analyze', platform: 'astro', version: '6.0.0', appearance: 'signal', scheme: 'dark' })
    const message = app.messages.at(-1)
    if (message?.type !== 'result') throw new Error('Expected a v6 dark Signal export.')
    expect(message.result.layout).toContain('data-lumen-preset="signal" data-theme="dark"')
    expect(message.result.handoff).toContain('"scheme": "dark"')
  })

  it('validates the v6 brand palette before inspecting and exports its CSS', async () => {
    const app = host([node()])
    for (const palette of ['studio', '#FFFFFF', 'url(evil)', null]) {
      await app.send({ type: 'analyze', platform: 'react', version: '6.0.0', appearance: 'aura', palette })
      expect(app.messages.at(-1)?.type).toBe('error')
    }
    await app.send({ type: 'analyze', platform: 'react', version: '5.0.0', appearance: 'paper', palette: 'field' })
    expect(app.messages.at(-1)?.type).toBe('error')
    await app.send({ type: 'analyze', platform: 'react', version: '6.0.0', appearance: 'aura', palette: '#be185d' })
    const message = app.messages.at(-1)
    if (message?.type !== 'result') throw new Error('Expected a v6 Aura export with a brand palette.')
    expect(message.result.layout).toContain("setAttribute('data-lumen-palette', 'brand-be185d')")
    expect(message.result.layout).toContain('[data-lumen-palette=\\"brand-be185d\\"]')
    expect(message.result.handoff).toContain('"brand": "#be185d"')
  })

  it('normalizes property suffixes and recognizes canonical instances', async () => {
    const key = componentKeys.Button[0]
    if (!key) throw new Error('Missing Button key.')
    const app = host([
      node({
        type: 'INSTANCE',
        name: 'Renamed action',
        getMainComponentAsync: () => Promise.resolve({ key, name: 'Button', parent: null }),
        componentProperties: {
          'Label#12:4': { type: 'TEXT', value: 'Continue' },
          Variant: { type: 'VARIANT', value: 'Outline' },
          Size: { type: 'VARIANT', value: 'Sm' }
        }
      })
    ])
    await app.send({ type: 'analyze', version: '5.0.0', appearance: 'project' })
    const message = app.messages.at(-1)
    if (message?.type !== 'result') throw new Error('Expected conversion result.')
    expect(message.result.code).toContain('<Button variant="outline" size="sm">{"Continue"}</Button>')
  })

  it('collects the tone wrapper set identity and the exposed nested Button properties', async () => {
    const key = componentKeys.Button[0]
    if (!key) throw new Error('Missing Button key.')
    const app = host([
      node({
        type: 'INSTANCE',
        name: 'Renamed toned action',
        getMainComponentAsync: () =>
          Promise.resolve({
            key: 'tone-variant',
            name: 'Tone=Danger',
            parent: { type: 'COMPONENT_SET', key: presentationKeys.Button, name: 'Button / Tone' }
          }),
        componentProperties: { Tone: { type: 'VARIANT', value: 'Danger' } },
        children: [
          node({
            type: 'INSTANCE',
            getMainComponentAsync: () => Promise.resolve({ key, name: 'Button', parent: null }),
            componentProperties: {
              'Label#12:4': { type: 'TEXT', value: 'Continue' },
              Variant: { type: 'VARIANT', value: 'Outline' },
              Size: { type: 'VARIANT', value: 'Sm' },
              'Loading#12:5': { type: 'BOOLEAN', value: true },
              'Disabled#12:6': { type: 'BOOLEAN', value: true },
              'Icon#12:7': { type: 'INSTANCE_SWAP', value: 'source-icon' }
            }
          })
        ]
      })
    ])
    await app.send({ type: 'analyze', version: '6.0.0', appearance: 'project' })
    const message = app.messages.at(-1)
    if (message?.type !== 'result') throw new Error('Expected a Button tone export.')
    expect(message.result.code).toContain(
      '<Button variant="outline" tone="danger" size="sm" loading disabled>{"Continue"}</Button>'
    )
    expect(message.result.code.match(/<Button\b/gu)).toHaveLength(1)
    expect(message.result.findings.some(finding => finding.message.includes('icon instance swap'))).toBe(true)
  })

  it('exports a selected component set through its default variant and actual variant values', async () => {
    const set = node({
      id: 'set',
      type: 'COMPONENT_SET',
      key: componentKeys.Button[0] ?? '',
      componentPropertyDefinitions: {
        Variant: { type: 'VARIANT', defaultValue: 'Default' },
        Size: { type: 'VARIANT', defaultValue: 'Default' },
        'Label#key': { type: 'TEXT', defaultValue: 'Send' }
      }
    })
    set.defaultVariant = node({
      type: 'COMPONENT',
      parent: set,
      key: 'variant',
      variantProperties: { Variant: 'Outline', Size: 'Sm' }
    })
    const app = host([set])
    await app.send({ type: 'analyze', version: '5.0.0', appearance: 'project' })
    const message = app.messages.at(-1)
    if (message?.type !== 'result') throw new Error('Expected default variant output.')
    expect(message.result.code).toContain('<Button variant="outline" size="sm">{"Send"}</Button>')
    expect(message.result.findings.some(finding => finding.message.includes('default variant'))).toBe(true)
  })

  it('rejects ambiguous properties without silently replacing their values', async () => {
    const app = host([
      node({
        type: 'INSTANCE',
        componentProperties: {
          'Label#1': { type: 'TEXT', value: 'First' },
          'Label#2': { type: 'TEXT', value: 'Second' }
        }
      })
    ])
    await app.send({ type: 'analyze', version: '5.0.0', appearance: 'project' })
    expect(app.messages.at(-1)?.type).toBe('error')
  })

  it('rejects selections beyond layer, nesting, and text limits', async () => {
    let deep = node()
    for (let depth = 0; depth < 42; depth += 1) deep = node({ children: [deep] })
    for (const selection of [
      deep,
      node({ children: Array.from({ length: 1501 }, () => node()) }),
      node({ type: 'TEXT', characters: 'x'.repeat(100_001) }),
      node({ visible: false })
    ]) {
      const app = host([selection])
      await app.send({ type: 'analyze', version: '5.0.0', appearance: 'project' })
      expect(app.messages.at(-1)?.type).toBe('error')
    }
  })

  it('invalidates stale results during a selection change', async () => {
    const selected = node({ type: 'INSTANCE' })
    const app = host([selected])
    selected.getMainComponentAsync = () => {
      app.events.get('selectionchange')?.()
      return Promise.resolve(null)
    }
    await app.send({ type: 'analyze', version: '5.0.0', appearance: 'project' })
    expect(app.messages.at(-1)?.type).toBe('error')
    expect(app.messages.some(message => message.type === 'result')).toBe(false)
  })

  it('uses page-scoped changes compatible with dynamic-page access', async () => {
    const app = host([node()])
    expect(app.events.has('documentchange')).toBe(false)
    expect(app.pageEvents.has('nodechange')).toBe(true)
    app.pageEvents.get('nodechange')?.()
    expect(app.messages.at(-1)?.type).toBe('selection')
    const manifest: unknown = JSON.parse(await readFile(new URL('../manifest.json', import.meta.url), 'utf8'))
    expect(manifest).toMatchObject({ documentAccess: 'dynamic-page', networkAccess: { allowedDomains: ['none'] } })
  })
})

const preferencesKey = 'lumen.export-target.v1'

describe('export preferences', () => {
  it('restores a stored target after the handshake, rebuilt from known fields only', async () => {
    const stored = new Map<string, unknown>([
      [preferencesKey, { platform: 'react', version: '6.0.0', appearance: 'aura', palette: '#be185d', code: 'x' }]
    ])
    const app = host([], undefined, { stored })
    expect(app.messages).toEqual([])
    await app.send({ type: 'ready' })
    expect(app.messages).toEqual([
      { type: 'selection', name: null },
      { type: 'preferences', target: { platform: 'react', version: '6.0.0', appearance: 'aura', palette: '#be185d' } }
    ])
  })

  it('drops unreadable stored values without sending them to the panel', async () => {
    for (const value of [{ platform: 'astro', version: '3.0.0', appearance: 'project' }, 'astro', null]) {
      const stored = new Map<string, unknown>([[preferencesKey, value]])
      const app = host([], undefined, { stored })
      await app.send({ type: 'ready' })
      expect(app.messages.map(message => message.type)).toEqual(['selection'])
      expect(stored.has(preferencesKey)).toBe(false)
    }
  })

  it('stores only validated export choices and never design data', async () => {
    const app = host([node({ type: 'TEXT', characters: 'Private copy' })])
    await app.send({ type: 'remember', target: { platform: 'react', version: '3.0.0', appearance: 'project' } })
    await app.send({ type: 'remember', target: 'astro' })
    await app.send({ type: 'remember' })
    expect(app.storageWrites).toEqual([])
    await app.send({ type: 'analyze', version: '5.0.0', appearance: 'project' })
    await app.send({
      type: 'remember',
      target: { platform: 'astro', version: '6.0.0', appearance: 'signal', scheme: 'dark', selection: 'Private copy' }
    })
    expect(app.stored.get(preferencesKey)).toEqual({
      platform: 'astro',
      version: '6.0.0',
      appearance: 'signal',
      scheme: 'dark'
    })
    expect(JSON.stringify(app.storageWrites)).not.toContain('Private copy')
  })

  it('keeps the newest choice when writes overlap', async () => {
    const app = host([])
    // Each send posts synchronously, so all three writes are queued before any of them settles.
    await Promise.all([
      app.send({ type: 'remember', target: { platform: 'astro', version: '7.1.0', appearance: 'paper' } }),
      app.send({ type: 'remember', target: { platform: 'react', version: '7.1.0', appearance: 'mono' } }),
      app.send({ type: 'remember', target: { platform: 'compose', version: '7.1.0', appearance: 'project' } })
    ])
    expect(app.stored.get(preferencesKey)).toEqual({ platform: 'compose', version: '7.1.0', appearance: 'project' })
    expect(app.storageWrites.at(-1)).toEqual({ platform: 'compose', version: '7.1.0', appearance: 'project' })
  })

  it('does not let a slow read replace a choice the panel made after opening', async () => {
    const pending: { release?: (value: unknown) => void } = {}
    const app = host([], undefined, {
      storage: {
        get: () =>
          new Promise(resolve => {
            pending.release = resolve
          })
      }
    })
    await app.send({ type: 'ready' })
    await app.send({ type: 'remember', target: { platform: 'react', version: '7.1.0', appearance: 'project' } })
    pending.release?.({ platform: 'astro', version: '7.0.0', appearance: 'paper' })
    await settle()
    expect(app.messages.some(message => message.type === 'preferences')).toBe(false)
    expect(app.stored.get(preferencesKey)).toEqual({ platform: 'react', version: '7.1.0', appearance: 'project' })
  })

  it('reports a failed write as a notice', async () => {
    const app = host([], undefined, { storage: { set: () => Promise.reject(new Error('quota')) } })
    await app.send({ type: 'remember', target: { platform: 'astro', version: '7.1.0', appearance: 'project' } })
    expect(app.messages.at(-1)?.type).toBe('notice')
  })

  it('treats a failed read as no saved choice', async () => {
    const app = host([], undefined, { storage: { get: () => Promise.reject(new Error('unavailable')) } })
    await app.send({ type: 'ready' })
    expect(app.messages.map(message => message.type)).toEqual(['selection'])
  })
})

describe('locating findings', () => {
  const paints: readonly Paint[] = [{ type: 'SOLID', color: { r: 1, g: 0, b: 0 } }]

  const inspectedHost = async () => {
    const child = node({ id: '2:1', name: 'Detached fill', fills: paints })
    const root = node({ id: '1:1', children: [child] })
    const app = host([root], undefined, { nodes: [root, child] })
    await app.send({ type: 'analyze', version: '5.0.0', appearance: 'project' })
    const result = app.messages.at(-1)
    if (result?.type !== 'result') throw new Error('Expected an inspection result.')
    expect(result.result.findings.some(finding => finding.nodeId === '2:1')).toBe(true)
    return { app, root, child }
  }

  it('scrolls to a finding from the latest inspection without changing the selection', async () => {
    const { app, root } = await inspectedHost()
    const count = app.messages.length
    await app.send({ type: 'locate', nodeId: '2:1' })
    expect(app.located).toEqual([['2:1']])
    expect(app.page.selection).toEqual([root])
    expect(app.messages).toHaveLength(count)
  })

  it('requires an inspection and ignores malformed node IDs', async () => {
    const app = host([node()], undefined, { nodes: [node()] })
    await app.send({ type: 'locate', nodeId: '1:1' })
    expect(app.messages.at(-1)?.type).toBe('notice')
    const count = app.messages.length
    for (const nodeId of [undefined, 12, '', 'x'.repeat(10_000)]) await app.send({ type: 'locate', nodeId })
    expect(app.messages).toHaveLength(count)
    expect(app.located).toEqual([])
  })

  it('invalidates the previous findings on a page edit even if the selection stays the same', async () => {
    const { app } = await inspectedHost()
    app.pageEvents.get('nodechange')?.()
    await app.send({ type: 'locate', nodeId: '2:1' })
    expect(app.located).toEqual([])
    expect(app.messages.at(-1)?.type).toBe('notice')
  })

  it('limits locating to layers in the latest findings', async () => {
    const { app } = await inspectedHost()
    app.lookups.set('9:9', node({ id: '9:9' }))
    await app.send({ type: 'locate', nodeId: '9:9' })
    expect(app.messages.at(-1)?.type).toBe('notice')
    expect(app.located).toEqual([])
  })

  it('reports a changed selection or a removed layer instead of scrolling', async () => {
    const { app, root } = await inspectedHost()
    app.page.selection = [node({ id: '5:5' })]
    await app.send({ type: 'locate', nodeId: '2:1' })
    expect(app.messages.at(-1)?.type).toBe('notice')
    app.page.selection = [root]
    app.lookups.delete('2:1')
    await app.send({ type: 'locate', nodeId: '2:1' })
    expect(app.messages.at(-1)?.type).toBe('notice')
    expect(app.located).toEqual([])
  })
})

test('audits only detached visible solid fills and strokes', async () => {
  const app = host([
    node({
      fills: [
        { type: 'IMAGE', imageHash: 'fixture', scaleMode: 'FILL' },
        {
          type: 'GRADIENT_LINEAR',
          gradientStops: [],
          gradientTransform: [
            [1, 0, 0],
            [0, 1, 0]
          ]
        },
        { type: 'SOLID', color: { r: 1, g: 0, b: 0 }, visible: false },
        { type: 'SOLID', color: { r: 1, g: 0, b: 0 } }
      ],
      strokes: [{ type: 'SOLID', color: { r: 0, g: 0, b: 1 } }]
    })
  ])
  await app.send({ type: 'analyze', version: '5.0.0', appearance: 'project' })
  const message = app.messages.at(-1)
  if (message?.type !== 'result') throw new Error('Expected paint audit result.')
  expect(message.result.findings.some(finding => finding.message.includes('2 visible paints'))).toBe(true)
  expect(message.result.findings.filter(finding => finding.message.includes('visible paints'))).toHaveLength(1)
})
