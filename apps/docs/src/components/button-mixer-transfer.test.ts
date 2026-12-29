import { expect, test } from 'vitest'

import {
  durationBounds,
  initialDesign,
  initialSettings,
  maxCollectionLength,
  maxLabelLength,
  maxNameLength,
  maxSavedMixes,
  presets,
  type SavedMix
} from './button-mixer'
import { metrics, type Overrides, states, type Tokens } from './button-mixer-tokens'
import {
  clipText,
  decodeShare,
  encodeShare,
  exportFileName,
  exportMixes,
  fingerprint,
  maxImportBytes,
  maxShareLength,
  mergeMixes,
  parseImport,
  shareUrl,
  uniqueName
} from './button-mixer-transfer'

const savedMix = (name = 'Launch', base = 0): SavedMix => {
  const preset = presets[base] ?? presets[0]
  return { name, base, design: { ...initialDesign(preset), gradient: true }, settings: initialSettings(preset) }
}

test('a share link round-trips Unicode names and labels', () => {
  const item = savedMix('Café 🚀 雪')
  item.design.label = 'Пуск 👩🏽‍🚀'
  const result = decodeShare(`#${encodeShare(item)}`)
  expect(result).toEqual({ kind: 'mix', mix: item })
})

test('share URLs replace any fragment and keep file previews intact', () => {
  const item = savedMix()
  const url = shareUrl('file:///tmp/docs/index.html#old', item)
  expect(url.startsWith('file:///tmp/docs/index.html#button-mixer?v=1&mix=')).toBe(true)
  expect(decodeShare(new URL(url).hash)).toMatchObject({ kind: 'mix' })
  expect(shareUrl('https://example.test/buttons/', item)).toContain('/buttons/#button-mixer?')
})

test('an unnamed mix shares under its label', () => {
  const item = { ...savedMix(''), design: { ...savedMix().design, label: 'x'.repeat(60) } }
  const result = decodeShare(encodeShare(item))
  expect(result.kind === 'mix' && result.mix.name).toBe('x'.repeat(maxNameLength))
})

test('unrelated, malformed and oversized fragments are not loaded', () => {
  expect(decodeShare('')).toEqual({ kind: 'none' })
  expect(decodeShare('#install')).toEqual({ kind: 'none' })
  expect(decodeShare('#button-mixer')).toEqual({ kind: 'none' })
  for (const hash of [
    '#button-mixer?v=1',
    '#button-mixer?v=2&mix=e30',
    '#button-mixer?v=1&mix=not+base64!',
    '#button-mixer?v=1&mix=e30',
    `#button-mixer?v=1&mix=${btoa('{"name":').replaceAll('=', '')}`,
    `#button-mixer?v=1&mix=${'A'.repeat(maxShareLength)}`
  ])
    expect(decodeShare(hash)).toEqual({ kind: 'invalid' })
})

test('shared mixes are validated like stored presets', () => {
  const item = savedMix()
  const bad = { ...item, design: { ...item.design, from: 'red' } }
  const payload = btoa(JSON.stringify(bad)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
  expect(decodeShare(`#button-mixer?v=1&mix=${payload}`)).toEqual({ kind: 'invalid' })
})

test('exports import back, including a single preset or a bare array', () => {
  const items = [savedMix('One'), savedMix('Two', 2)]
  expect(parseImport(exportMixes(items))).toEqual({ ok: true, mixes: items, rejected: 0 })
  expect(parseImport(JSON.stringify(items[0]))).toEqual({ ok: true, mixes: [items[0]], rejected: 0 })
  expect(parseImport(JSON.stringify(items))).toEqual({ ok: true, mixes: items, rejected: 0 })
})

test('imports reject invalid, foreign, empty and oversized files and count bad entries', () => {
  expect(parseImport('{')).toEqual({ ok: false, reason: 'invalid' })
  expect(parseImport('"text"')).toEqual({ ok: false, reason: 'invalid' })
  expect(parseImport(JSON.stringify({ format: 'other', presets: [] }))).toEqual({ ok: false, reason: 'invalid' })
  expect(parseImport('[]')).toEqual({ ok: false, reason: 'empty' })
  expect(parseImport(`[${' '.repeat(maxImportBytes)}]`)).toEqual({ ok: false, reason: 'invalid' })
  const result = parseImport(JSON.stringify([savedMix(), { name: 'Broken' }, 4]))
  expect(result).toEqual({ ok: true, mixes: [savedMix()], rejected: 2 })
})

test('merging skips identical presets and renames clashes instead of overwriting', () => {
  const existing = [savedMix('Launch')]
  const changed = savedMix('Launch', 1)
  const result = mergeMixes(existing, [savedMix('Launch'), changed, { ...changed }], maxSavedMixes)
  expect(result.duplicates).toBe(2)
  expect(result.renamed).toBe(1)
  expect(result.next[0]).toBe(existing[0])
  expect(result.added.map(item => item.name)).toEqual(['Launch (2)'])
})

test('reimporting a renamed preset is a duplicate, including clipped long names', () => {
  for (const name of ['A', 'L'.repeat(maxNameLength), `${'a'.repeat(maxNameLength - 2)}🚀`]) {
    const file = exportMixes([savedMix(name, 1)])
    const first = parseImport(file)
    if (!first.ok) throw new Error('export did not parse')
    const once = mergeMixes([savedMix(name)], first.mixes, maxSavedMixes)
    expect(once.added.map(item => item.name)).toEqual([uniqueName(name, new Set([name]))])
    const again = parseImport(file)
    if (!again.ok) throw new Error('export did not parse')
    const twice = mergeMixes(once.next, again.mixes, maxSavedMixes)
    expect(twice).toMatchObject({ added: [], duplicates: 1, renamed: 0 })
    expect(twice.next).toEqual(once.next)
  }
})

test('identical designs under different names are still imported', () => {
  const result = mergeMixes([savedMix('Other'), savedMix('A (2)', 2)], [savedMix('A'), savedMix('AB')], maxSavedMixes)
  expect(result.added.map(item => item.name)).toEqual(['A', 'AB'])
  expect(result.duplicates).toBe(0)
  const suffixed = mergeMixes(
    [savedMix('Launchpad (2)')],
    [savedMix('Launchpad (2) copy'), savedMix('Launch')],
    maxSavedMixes
  )
  expect(suffixed.added.map(item => item.name)).toEqual(['Launchpad (2) copy', 'Launch'])
})

test('merging stops at the slot limit', () => {
  const existing = Array.from({ length: maxSavedMixes - 1 }, (_, index) => savedMix(`Mix ${index}`))
  const result = mergeMixes(existing, [savedMix('New A'), savedMix('New B')], maxSavedMixes)
  expect(result.next).toHaveLength(maxSavedMixes)
  expect(result.added.map(item => item.name)).toEqual(['New A'])
  expect(result.full).toBe(1)
})

test('renamed presets stay within the name limit without splitting characters', () => {
  const long = `${'a'.repeat(maxNameLength - 2)}🚀`
  const name = uniqueName(long, new Set([long]))
  expect(name.length).toBeLessThanOrEqual(maxNameLength)
  expect(name.endsWith(' (2)')).toBe(true)
  expect(clipText('ab🚀', 3)).toBe('ab')
  expect(uniqueName('Fresh', new Set(['Other']))).toBe('Fresh')
})

const palette = { from: '#aaaaaa', to: '#bbbbbb', ink: '#cccccc', border: '#dddddd' }

const fullOverrides = (): Overrides => {
  const overrides: Overrides = {}
  for (const state of states) overrides[state] = { light: { ...palette }, dark: { ...palette, from: '#123456' } }
  return overrides
}

/** Every metric at its widest value and every state in both modes. */
const fullTokens = (): Tokens => {
  const tokens: Tokens = { states: fullOverrides() }
  for (const { key, max } of metrics) tokens[key] = max
  return tokens
}

/** The longest mix the validators accept: three UTF-8 bytes per name and label unit, every color set. */
const largestMix = (): SavedMix => {
  const preset = presets[0]
  return {
    name: '雪'.repeat(maxNameLength),
    base: 0,
    design: {
      ...initialDesign(preset),
      label: '雪'.repeat(maxLabelLength),
      gradient: true,
      angle: 360,
      states: fullOverrides(),
      dark: { from: '#111111', to: '#222222', ink: '#333333' }
    },
    settings: initialSettings(preset).map(setting => ({
      ...setting,
      enabled: true,
      reversed: true,
      duration: durationBounds.max,
      color: '#abcdef',
      darkColor: '#fedcba'
    }))
  }
}

const base64Url = (value: unknown) =>
  btoa(JSON.stringify(value)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')

const mixParam = (item: SavedMix) => new URLSearchParams(encodeShare(item).split('?')[1]).get('mix') ?? ''

test('a share link round-trips the mix with every token and state', () => {
  const item = largestMix()
  const tokens = fullTokens()
  const fragment = encodeShare(item, tokens)
  expect(fragment.startsWith('button-mixer?v=2&mix=')).toBe(true)
  expect(decodeShare(`#${fragment}`)).toEqual({ kind: 'mix', mix: item, tokens })
})

test('links without tokens stay version 1 and differ from an explicit empty package', () => {
  const item = savedMix()
  const legacy = decodeShare(encodeShare(item))
  expect(encodeShare(item).startsWith('button-mixer?v=1&mix=')).toBe(true)
  expect(legacy).toEqual({ kind: 'mix', mix: item })
  expect('tokens' in legacy).toBe(false)
  expect(decodeShare(encodeShare(item, {}))).toEqual({ kind: 'mix', mix: item, tokens: {} })
  const url = shareUrl('file:///tmp/docs/index.html#old', item, { radius: 4 })
  expect(url.startsWith('file:///tmp/docs/index.html#button-mixer?v=2&mix=')).toBe(true)
  expect(decodeShare(new URL(url).hash)).toEqual({ kind: 'mix', mix: item, tokens: { radius: 4 } })
})

test('the largest mix with every token fits the share limit', () => {
  const url = shareUrl('https://example.test/components/button/', largestMix(), fullTokens())
  const hash = new URL(url).hash
  expect(hash.length - 1).toBeLessThanOrEqual(maxShareLength)
  expect(decodeShare(hash)).toMatchObject({ kind: 'mix' })
})

test('shared tokens are canonicalized before encoding', () => {
  const tokens: Tokens = { radius: 12, padding: 999, gap: 2.5 }
  expect(decodeShare(encodeShare(savedMix(), tokens))).toEqual({ kind: 'mix', mix: savedMix(), tokens: { radius: 12 } })
})

test('malformed token packages reject the whole link', () => {
  const mix = mixParam(savedMix())
  const badPalette = { ...palette, from: 'red' }
  for (const tokens of [
    [],
    'radius',
    { radius: 99 },
    { radius: '12' },
    { radius: 12, extra: 1 },
    { states: [] },
    { states: { glow: { light: palette } } },
    { states: { hover: { dim: palette } } },
    { states: { hover: { light: badPalette } } },
    { states: { hover: { light: { ...palette, glow: '#000000' } } } },
    { states: { hover: { light: { from: '#000000' } } } }
  ])
    expect(decodeShare(`#button-mixer?v=2&mix=${mix}&tokens=${base64Url(tokens)}`)).toEqual({ kind: 'invalid' })
  for (const hash of [
    `#button-mixer?v=2&mix=${mix}`,
    `#button-mixer?v=2&mix=${mix}&tokens=`,
    `#button-mixer?v=2&mix=${mix}&tokens=not+base64!`,
    `#button-mixer?v=1&mix=${mix}&tokens=e30`,
    `#button-mixer?v=3&mix=${mix}&tokens=e30`
  ])
    expect(decodeShare(hash)).toEqual({ kind: 'invalid' })
})

test('exports with tokens import back and keep legacy files working', () => {
  const items = [savedMix('One'), largestMix()]
  const tokens = fullTokens()
  const file = exportMixes(items, tokens)
  expect(JSON.parse(file)).toMatchObject({ version: 2, tokens })
  expect(parseImport(file)).toEqual({ ok: true, mixes: items, rejected: 0, tokens })
  const legacy = exportMixes(items)
  expect(JSON.parse(legacy)).not.toHaveProperty('tokens')
  const imported = parseImport(legacy)
  expect(imported).toEqual({ ok: true, mixes: items, rejected: 0 })
  expect('tokens' in imported).toBe(false)
  expect(parseImport(exportMixes([], {}))).toEqual({ ok: true, mixes: [], rejected: 0, tokens: {} })
  expect(parseImport(exportMixes([]))).toEqual({ ok: false, reason: 'empty' })
})

test('imports reject malformed or misplaced token packages', () => {
  const presets = [savedMix()]
  const file = (fields: Record<string, unknown>) => JSON.stringify({ format: 'lumen-button-mixer', presets, ...fields })
  for (const text of [
    file({ version: 2 }),
    file({ version: 2, tokens: [] }),
    file({ version: 2, tokens: { radius: -1 } }),
    file({ version: 2, tokens: { states: { hover: { light: { ...palette, ink: '#fff' } } } } }),
    file({ version: 1, tokens: {} }),
    file({ version: 3, tokens: {} })
  ])
    expect(parseImport(text)).toEqual({ ok: false, reason: 'invalid' })
})

const organized = (name = 'Launch', base = 0): SavedMix => ({
  ...savedMix(name, base),
  favorite: true,
  collection: 'Launch week'
})

test('share links never carry favorite or collection metadata', () => {
  const item = organized()
  const payload: unknown = JSON.parse(atob(mixParam(item).replaceAll('-', '+').replaceAll('_', '/')))
  expect(payload).not.toHaveProperty('favorite')
  expect(payload).not.toHaveProperty('collection')
  expect(decodeShare(encodeShare(item, {}))).toEqual({ kind: 'mix', mix: savedMix(), tokens: {} })
  // A hand-made link that includes metadata still loads only the design.
  const result = decodeShare(`#button-mixer?v=1&mix=${base64Url(item)}`)
  expect(result).toEqual({ kind: 'mix', mix: savedMix() })
})

test('exports keep favorite and collection and omit false or empty values', () => {
  const items = [organized('One'), { ...savedMix('Two', 2), favorite: false, collection: '' }]
  const file = exportMixes(items, {})
  const backup: unknown = JSON.parse(file)
  expect(backup).toHaveProperty('presets.0.favorite', true)
  expect(backup).toHaveProperty('presets.0.collection', 'Launch week')
  expect(backup).not.toHaveProperty('presets.1.favorite')
  expect(backup).not.toHaveProperty('presets.1.collection')
  expect(parseImport(file)).toEqual({
    ok: true,
    mixes: [organized('One'), savedMix('Two', 2)],
    rejected: 0,
    tokens: {}
  })
  expect(parseImport(exportMixes([organized()]))).toEqual({ ok: true, mixes: [organized()], rejected: 0 })
})

test('exports trim and bound collections so they always import back', () => {
  const long = { ...savedMix(), collection: `  ${'c'.repeat(maxCollectionLength - 1)}🚀 extra  ` }
  const exported: unknown = JSON.parse(exportMixes([long]))
  expect(exported).toHaveProperty('presets.0.collection', 'c'.repeat(maxCollectionLength - 1))
  const bad = { ...savedMix(), collection: 'Bad\u0000name' }
  const invalid: unknown = JSON.parse(exportMixes([bad]))
  expect(invalid).not.toHaveProperty('presets.0.collection')
  const imported = parseImport(exportMixes([long]))
  expect(imported.ok && imported.mixes[0]?.collection).toBe('c'.repeat(maxCollectionLength - 1))
})

test('imports drop malformed metadata but keep the preset', () => {
  const result = parseImport(JSON.stringify([{ ...savedMix(), favorite: 'yes', collection: 7 }]))
  expect(result).toEqual({ ok: true, mixes: [savedMix()], rejected: 0 })
})

test('duplicate matching compares favorite and collection', () => {
  const existing = [organized('Launch')]
  const same = mergeMixes(existing, [organized('Launch')], maxSavedMixes)
  expect(same).toMatchObject({ added: [], duplicates: 1 })
  const regrouped = mergeMixes(existing, [{ ...organized('Launch'), collection: 'Archive' }], maxSavedMixes)
  expect(regrouped.added.map(item => item.name)).toEqual(['Launch (2)'])
  const plain = mergeMixes(existing, [savedMix('Launch')], maxSavedMixes)
  expect(plain).toMatchObject({ duplicates: 0, renamed: 1 })
  // Explicit false and empty values match an entry that omits them.
  const legacy = mergeMixes(
    [savedMix('Launch')],
    [{ ...savedMix('Launch'), favorite: false, collection: '' }],
    maxSavedMixes
  )
  expect(legacy).toMatchObject({ added: [], duplicates: 1 })
})

test('fingerprint ignores library metadata so the editor still matches its saved preset', () => {
  expect(fingerprint(organized())).toBe(fingerprint(savedMix()))
})

test('export file names are readable slugs', () => {
  expect(exportFileName('My Café Button!')).toBe('lumen-button-my-café-button.json')
  expect(exportFileName('🚀')).toBe('lumen-button-preset.json')
  expect(exportFileName()).toBe('lumen-button-presets.json')
})
