import { expect, test } from 'vitest'

import { initialDesign, initialSettings, maxNameLength, maxSavedMixes, presets, type SavedMix } from './button-mixer'
import {
  clipText,
  decodeShare,
  encodeShare,
  exportFileName,
  exportMixes,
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

test('export file names are readable slugs', () => {
  expect(exportFileName('My Café Button!')).toBe('lumen-button-my-café-button.json')
  expect(exportFileName('🚀')).toBe('lumen-button-preset.json')
  expect(exportFileName()).toBe('lumen-button-presets.json')
})
