import { describe, expect, test as it, test } from 'vitest'

import { createLumenTheme } from './theme.js'
import {
  LumenTreeModel,
  type LumenTreeNode,
  lumenTreeRowMetrics,
  resolveLumenTreeChevronRotation,
  resolveLumenTreeGuides,
  resolveLumenTreeIndent,
  resolveLumenTreeOptionAppearance,
  resolveLumenTreeRowAppearance
} from './tree-recipes.js'

describe('tree hierarchy', () => {
  it('rejects duplicate, dangling, empty and cyclic identities', () => {
    for (const nodes of [
      [{ id: '', label: '' }],
      [
        { id: 'a', label: '' },
        { id: 'a', label: '' }
      ],
      [{ id: 'a', label: '', parentId: 'missing' }],
      [
        { id: 'a', label: '', parentId: 'b' },
        { id: 'b', label: '', parentId: 'a' }
      ]
    ]) {
      const model = new LumenTreeModel(nodes)

      expect(model.valid).toBe(false)
      expect(model.visibleRows(new Set())).toEqual([])
      expect(model.path('a')).toEqual([])
    }
  })
  it('preserves graph order and unknown selected IDs, propagating disabled ancestors', () => {
    const model = new LumenTreeModel([
      { id: 'r', label: 'Root' },
      { id: 'c', parentId: 'r', label: 'Child' },
      { id: 'd', label: 'Disabled', disabled: true },
      { id: 'x', parentId: 'd', label: 'Blocked' }
    ])

    expect(model.visibleRows(new Set(['r'])).map(row => [row.node.id, row.depth])).toEqual([
      ['r', 0],
      ['c', 1],
      ['d', 0]
    ])
    expect(model.path('c').map(node => node.id)).toEqual(['r', 'c'])
    expect([...model.togglingSelection('c', new Set(['missing', 'r']))]).toEqual(['missing', 'r', 'c'])
    expect([...model.togglingSelection('x', new Set(['missing']))]).toEqual(['missing'])
    expect([...model.togglingExpansion('d', new Set())]).toEqual([])
  })
  it('bounds traversal when caller-owned nodes change after validation', () => {
    const child = { id: 'child', label: 'Child', parentId: 'root' }
    const model = new LumenTreeModel([{ id: 'root', label: 'Root' }, child])

    expect(model.valid).toBe(true)
    // Fail deterministically if a regression follows a cycle forever.
    const change = (key: 'id' | 'parentId', value: string): void => {
      let reads = 0

      Object.defineProperty(child, key, {
        get() {
          if (++reads > 12) throw new Error('Repeated tree traversal')

          return value
        }
      })
    }

    change('parentId', 'child')
    expect(model.path('child')).toEqual([])
    change('id', 'root')
    expect(model.visibleRows(new Set(['root']))).toEqual([])
  })

  it('handles adversarial wide and deep graphs without call-stack or argument limits', () => {
    const wide: LumenTreeNode[] = [{ id: 'r', label: 'Root' }]
    const deep: LumenTreeNode[] = []

    for (let index = 0; index < 150000; index += 1) {
      wide.push({ id: `w${index}`, label: '', parentId: 'r' })
      deep.push({ id: String(index), label: '', parentId: index === 0 ? null : String(index - 1) })
    }

    expect(new LumenTreeModel(wide).visibleRows(new Set(['r']))).toHaveLength(150001)
    const model = new LumenTreeModel(deep)

    if (!(model instanceof LumenTreeModel)) throw new Error('Unexpected model')

    expect(model.valid).toBe(true)
    expect(model.path('149999')).toHaveLength(150000)
    expect(model.visibleRows(new Set(deep.map(node => node.id)))).toHaveLength(150000)
  })
})

test('rejects malformed decoded tree collections and nodes before traversal', () => {
  const malformed: unknown[] = [
    null,
    undefined,
    42,
    'node',
    [],
    {},
    { id: 42, label: 'Node' },
    { id: 'a', label: null },
    { id: 'a', label: '', parentId: 42 },
    { id: 'a', label: '', disabled: 'false' },
    { id: 'a', label: '', selectable: 0 }
  ]

  for (const input of [...malformed.map(node => [node]), null, {}, 42, 'nodes', new Array<unknown>(1)]) {
    const model: unknown = Reflect.construct(LumenTreeModel, [input])

    if (!(model instanceof LumenTreeModel)) throw new Error('Unexpected model')

    expect(model.valid).toBe(false)
    expect(model.visibleRows(new Set())).toEqual([])
    expect(model.path('a')).toEqual([])
  }
})

test('rejects decoded expansion collections before traversal and toggling', () => {
  const model = new LumenTreeModel([
    { id: 'r', label: 'Root' },
    { id: 'c', parentId: 'r', label: 'Child' }
  ])

  for (const value of [null, undefined, [], {}, new Set([7])]) {
    const input = { expanded: new Set<string>() }

    Object.defineProperty(input, 'expanded', { value, enumerable: true })
    expect(model.visibleRows(input.expanded)).toEqual([])
    expect(model.togglingExpansion('r', input.expanded)).toEqual(new Set())
  }
})

describe('tree row presentation', () => {
  const theme = createLumenTheme('light')
  const { colors } = theme
  const idle = { disabled: false, parent: false, pressed: false, selected: false }

  it('indents 20pt per level and stops growing after eight levels', () => {
    expect([0, 1, 2, 8, 9, 40].map(resolveLumenTreeIndent)).toEqual([0, 20, 40, 160, 160, 160])
    expect([-3, Number.NaN, Number.POSITIVE_INFINITY].map(resolveLumenTreeIndent)).toEqual([0, 0, 0])
  })

  it('turns the chevron down when expanded and toward the reading direction when collapsed', () => {
    expect(resolveLumenTreeChevronRotation(false, false)).toBe(0)
    expect(resolveLumenTreeChevronRotation(true, false)).toBe(90)
    expect(resolveLumenTreeChevronRotation(false, true)).toBe(180)
    expect(resolveLumenTreeChevronRotation(true, true)).toBe(90)
  })

  it('draws one continuous guide per indented ancestor under its chevron, inset at group edges', () => {
    expect(resolveLumenTreeGuides(0, undefined, 1)).toEqual([])
    // A first child directly below its parent that also ends the list.
    expect(resolveLumenTreeGuides(1, 0, undefined)).toEqual([{ start: 14.5, top: 4, bottom: 4 }])
    // A middle grandchild: both ancestor guides reach over the 1pt gap to the next row.
    expect(resolveLumenTreeGuides(2, 2, 2)).toEqual([
      { start: 14.5, top: 0, bottom: -1 },
      { start: 34.5, top: 0, bottom: -1 }
    ])
    // An only grandchild followed by a sibling of its parent opens and closes only the inner group.
    expect(resolveLumenTreeGuides(2, 1, 1)).toEqual([
      { start: 14.5, top: 0, bottom: -1 },
      { start: 34.5, top: 4, bottom: 4 }
    ])

    const deep = resolveLumenTreeGuides(30, 30, 30)

    expect(deep).toHaveLength(lumenTreeRowMetrics.maxIndentLevels)
    expect(deep.at(-1)?.start).toBe(154.5)
  })

  it('styles leaves soft and regular, parents ink and medium, with fills for press and selection', () => {
    expect(resolveLumenTreeRowAppearance(theme, idle)).toEqual({
      backgroundColor: 'transparent',
      chevronColor: colors.inkMuted,
      color: colors.inkSoft,
      fontWeight: '400'
    })
    expect(resolveLumenTreeRowAppearance(theme, { ...idle, parent: true })).toEqual({
      backgroundColor: 'transparent',
      chevronColor: colors.inkMuted,
      color: colors.ink,
      fontWeight: '500'
    })
    expect(resolveLumenTreeRowAppearance(theme, { ...idle, pressed: true })).toMatchObject({
      backgroundColor: colors.surfaceMuted,
      color: colors.ink,
      fontWeight: '400'
    })
    expect(resolveLumenTreeRowAppearance(theme, { ...idle, selected: true })).toEqual({
      backgroundColor: colors.brandSoft,
      chevronColor: colors.brand,
      color: colors.ink,
      fontWeight: '500'
    })
    expect(resolveLumenTreeRowAppearance(theme, { ...idle, pressed: true, selected: true }).backgroundColor).toBe(
      colors.brandSoft
    )
  })

  it('mutes disabled rows and ignores presses on them', () => {
    expect(resolveLumenTreeRowAppearance(theme, { ...idle, disabled: true, pressed: true })).toMatchObject({
      backgroundColor: 'transparent',
      color: colors.inkMuted
    })
    expect(resolveLumenTreeRowAppearance(theme, { ...idle, disabled: true, parent: true, selected: true })).toEqual({
      backgroundColor: colors.brandSoft,
      chevronColor: colors.brand,
      color: colors.inkMuted,
      fontWeight: '500'
    })
  })

  it('styles picker options in ink with press and selection fills and fades blocked options', () => {
    const option = { blocked: false, pressed: false, selected: false }

    expect(resolveLumenTreeOptionAppearance(theme, option)).toEqual({
      backgroundColor: 'transparent',
      color: colors.ink,
      fontWeight: '400',
      opacity: 1
    })
    expect(resolveLumenTreeOptionAppearance(theme, { ...option, pressed: true }).backgroundColor).toBe(
      colors.surfaceMuted
    )
    expect(resolveLumenTreeOptionAppearance(theme, { ...option, selected: true })).toEqual({
      backgroundColor: colors.brandSoft,
      color: colors.ink,
      fontWeight: '500',
      opacity: 1
    })
    expect(resolveLumenTreeOptionAppearance(theme, { ...option, blocked: true, pressed: true })).toEqual({
      backgroundColor: 'transparent',
      color: colors.inkMuted,
      fontWeight: '400',
      opacity: 0.5
    })
  })
})
