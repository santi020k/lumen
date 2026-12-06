import { describe, expect, it } from 'vitest'
import {
  LumenCommandDirection,
  LumenShareKind,
  LumenTourDirection,
  lumenCommandActive,
  lumenCommandFilter,
  lumenCommandGroupsValid,
  lumenCommandMove,
  lumenMenuCanActivate,
  lumenMenuItemsValid,
  lumenShareContentValid,
  lumenTourLayout,
  lumenTourMove,
  lumenTourStep,
  lumenTourTarget
} from '../src/main/ets/components/Overlays'

const groups = [
  {
    id: 'files',
    label: 'Files',
    items: [
      { id: 'open', label: 'Open file', keywords: ['browse'], shortcut: 'Ctrl+O' },
      { id: 'delete', label: 'Delete file', disabled: true }
    ]
  },
  { id: 'view', label: 'View', items: [{ id: 'theme', label: 'Theme', detail: 'Change appearance' }] }
]
const steps = [
  { id: 'welcome', targetId: 'toolbar', title: 'Welcome', content: 'Start here' },
  { id: 'skip', targetId: 'hidden', title: 'Hidden feature', content: '', disabled: true },
  { id: 'done', targetId: 'save', title: 'Save', content: 'Save your work' }
]

describe('native menu guards', () => {
  it('keeps destructive enabled actions available and blocks disabled/missing/ambiguous identity', () => {
    const menu = [
      { id: 'delete', label: 'Delete', destructive: true },
      { id: 'share', label: 'Share', disabled: true }
    ]
    expect(lumenMenuCanActivate(menu, 'delete', false)).toBe(true)
    expect(lumenMenuCanActivate(menu, 'share', false)).toBe(false)
    expect(lumenMenuCanActivate(menu, 'missing', false)).toBe(false)
    expect(lumenMenuCanActivate(menu, 'delete', true)).toBe(false)
    expect(lumenMenuItemsValid([...menu, { id: 'delete', label: 'Again' }])).toBe(false)
    expect(lumenMenuItemsValid([{ id: '', label: 'Missing identity' }])).toBe(false)
  })
})

describe('command filtering and controlled active identity', () => {
  it('matches literal case-insensitive content and omits empty groups', () => {
    expect(lumenCommandFilter(groups, ' BROWSE ').map(group => group.items.map(item => item.id))).toEqual([['open']])
    expect(lumenCommandFilter(groups, 'appearance')[0]?.id).toBe('view')
    expect(lumenCommandFilter(groups, 'ctrl+o')[0]?.items[0]?.id).toBe('open')
    expect(lumenCommandFilter(groups, '[.*]')).toEqual([])
    expect(lumenCommandFilter(groups, 'x'.repeat(100000))).toEqual([])
  })
  it('keeps disabled matches visible but cannot resolve them for execution', () => {
    expect(lumenCommandFilter(groups, 'delete')[0]?.items[0]?.id).toBe('delete')
    expect(lumenCommandActive(groups, '', 'delete')).toBeUndefined()
    expect(lumenCommandActive(groups, 'theme', 'open')).toBeUndefined()
    expect(lumenCommandActive(groups, '', 'theme')?.label).toBe('Theme')
  })
  it('cycles enabled visible actions, handles absent active ids, and supports endpoints', () => {
    expect(lumenCommandMove(groups, '', 'open', LumenCommandDirection.Next)).toBe('theme')
    expect(lumenCommandMove(groups, '', 'theme', LumenCommandDirection.Next)).toBe('open')
    expect(lumenCommandMove(groups, '', '', LumenCommandDirection.Previous)).toBe('theme')
    expect(lumenCommandMove(groups, '', 'theme', LumenCommandDirection.First)).toBe('open')
    expect(lumenCommandMove(groups, '', 'open', LumenCommandDirection.Last)).toBe('theme')
    expect(lumenCommandMove(groups, 'delete', 'delete', LumenCommandDirection.Next)).toBeUndefined()
  })
  it('fails closed for duplicate ids across groups', () => {
    const duplicate = [...groups, { id: 'other', label: 'Other', items: [{ id: 'open', label: 'Duplicate' }] }]
    expect(lumenCommandGroupsValid(duplicate)).toBe(false)
    expect(lumenCommandFilter(duplicate, '')).toEqual([])
    expect(lumenCommandMove(duplicate, '', 'open', LumenCommandDirection.Next)).toBeUndefined()
    expect(lumenCommandGroupsValid([...groups, { id: 'files', label: 'Duplicate', items: [] }])).toBe(false)
  })
})

describe('guided tour steps', () => {
  it('skips disabled targets without wrapping and blocks navigation from disabled steps', () => {
    expect(lumenTourMove(steps, 0, LumenTourDirection.Next)).toBe(2)
    expect(lumenTourMove(steps, 2, LumenTourDirection.Previous)).toBe(0)
    expect(lumenTourMove(steps, 2, LumenTourDirection.Next)).toBeUndefined()
    expect(lumenTourMove(steps, 1, LumenTourDirection.Next)).toBeUndefined()
    expect(lumenTourStep(steps, 0.5)).toBeUndefined()
    expect(lumenTourStep(steps, -1)).toBeUndefined()
    expect(
      lumenTourStep([...steps, { id: 'welcome', targetId: 'x', title: 'Duplicate', content: '' }], 0)
    ).toBeUndefined()
  })
  it('requires unambiguous host-measured targets', () => {
    const target = { id: 'toolbar', rect: { x: 10, y: 10, width: 100, height: 44 } }
    expect(lumenTourTarget([target], 'toolbar')).toEqual(target.rect)
    expect(lumenTourTarget([target, target], 'toolbar')).toBeUndefined()
  })
  it('clips partially offscreen targets and places readable panels within the viewport', () => {
    const layout = lumenTourLayout({ x: -10, y: 30, width: 80, height: 40 }, 360, 640)
    expect(layout?.highlight).toEqual({ x: 0, y: 30, width: 70, height: 40 })
    expect(layout?.panel).toEqual({ x: 12, y: 78, width: 320, height: 240 })
    const above = lumenTourLayout({ x: 300, y: 580, width: 100, height: 40 }, 360, 640)
    expect(above?.panel).toEqual({ x: 28, y: 332, width: 320, height: 240 })
  })
  it('centers missing, invalid, offscreen or obstructive targets without inventing a highlight', () => {
    for (const target of [
      undefined,
      { x: 0, y: 0, width: 360, height: 640 },
      { x: 800, y: 20, width: 40, height: 40 },
      { x: Number.NaN, y: 1, width: 20, height: 20 }
    ]) {
      expect(lumenTourLayout(target, 360, 640)).toEqual({ panel: { x: 20, y: 200, width: 320, height: 240 } })
    }
    expect(lumenTourLayout(undefined, 0, 640)).toBeUndefined()
    expect(lumenTourLayout(undefined, Number.POSITIVE_INFINITY, 640)).toBeUndefined()
  })
})

describe('system share payloads', () => {
  it('accepts text and bounded http(s) links, rejecting unsupported/empty input', () => {
    expect(lumenShareContentValid({ kind: LumenShareKind.Text, content: 'Hello 🌎' })).toBe(true)
    expect(
      lumenShareContentValid({ kind: LumenShareKind.Link, content: 'https://santi020k.com/lumen?q=ui#native' })
    ).toBe(true)
    for (const content of [
      '',
      ' ',
      'javascript:alert(1)',
      'file:///private/file',
      'https://',
      'https://user:secret@example.com',
      'https://example.com/a\nb'
    ]) {
      expect(lumenShareContentValid({ kind: LumenShareKind.Link, content })).toBe(false)
    }
  })
  it('counts UTF-8 bytes and title metadata instead of allowing oversized IPC payloads', () => {
    expect(lumenShareContentValid({ kind: LumenShareKind.Text, content: 'a'.repeat(180000) })).toBe(true)
    expect(lumenShareContentValid({ kind: LumenShareKind.Text, content: 'a'.repeat(180000), title: 'x' })).toBe(false)
    expect(lumenShareContentValid({ kind: LumenShareKind.Text, content: '🌎'.repeat(45001) })).toBe(false)
  })
})
