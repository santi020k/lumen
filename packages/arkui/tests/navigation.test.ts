// cspell:words mensajes nuevos
import { describe, expect, it, it as test } from 'vitest'
import {
  LumenNavigationBadgeKind,
  LumenStepLabels,
  LumenStepState,
  lumenBreadcrumbCanActivate,
  lumenNavigationBadge,
  lumenNavigationCanActivate,
  lumenNavigationItemsValid,
  lumenStepDescription,
  lumenStepMarker,
  lumenStepState,
  lumenStepsValid,
  lumenTabIndex
} from '../src/main/ets/components/Navigation'

import { LumenNamedThemes } from '../src/main/ets/theme/NamedThemes.generated'

test('keeps the completed check legible and distinguishes the current step in Classic dark', () => {
  const colors = LumenNamedThemes.Classic.dark

  expect(lumenStepMarker(colors, LumenStepState.Complete)).toEqual({
    fill: colors.brandSolid,
    border: colors.brandSolid,
    foreground: colors.onBrand
  })
  expect(lumenStepMarker(colors, LumenStepState.Current)).toEqual({
    fill: colors.brandSoft,
    border: colors.brand,
    foreground: colors.brand
  })
  expect(lumenStepMarker(colors, LumenStepState.Upcoming)).toEqual({
    fill: colors.surface,
    border: colors.line,
    foreground: colors.inkMuted
  })
})

const items = [
  { id: 'home', label: 'Home' },
  { id: 'disabled', label: 'Disabled', disabled: true },
  { id: 'settings', label: 'Settings' }
]

describe('native navigation identity and activation', () => {
  it('resolves only explicit controlled tabs, including a disabled host-selected tab', () => {
    expect(lumenTabIndex(items, 'settings')).toBe(2)
    expect(lumenTabIndex(items, 'disabled')).toBe(1)
    expect(lumenTabIndex(items, 'missing')).toBe(-1)
    expect(lumenNavigationCanActivate(items, 'disabled')).toBe(false)
    expect(lumenNavigationCanActivate(items, 'missing')).toBe(false)
    expect(lumenNavigationCanActivate(items, 'home', true)).toBe(false)
    expect(lumenNavigationCanActivate(items, 'home')).toBe(true)
  })
  it('fails closed on blank labels, blank ids and duplicate identity', () => {
    for (const invalid of [
      [...items, items[0] ?? { id: 'home', label: 'Home' }],
      [{ id: ' ', label: 'Home' }],
      [{ id: 'home', label: '\n' }]
    ]) {
      expect(lumenNavigationItemsValid(invalid)).toBe(false)
      expect(lumenTabIndex(invalid, 'home')).toBe(-1)
      expect(lumenNavigationCanActivate(invalid, 'home')).toBe(false)
    }
  })
  it('never activates the current breadcrumb or a disabled ancestor', () => {
    expect(lumenBreadcrumbCanActivate(items, 'home')).toBe(true)
    expect(lumenBreadcrumbCanActivate(items, 'disabled')).toBe(false)
    expect(lumenBreadcrumbCanActivate(items, 'settings')).toBe(false)
    expect(lumenBreadcrumbCanActivate([{ id: 'home', label: 'Home' }], 'home')).toBe(false)
  })
})

describe('native navigation badges', () => {
  it('caps displayed counts while preserving the exact localized spoken count', () => {
    expect(
      lumenNavigationBadge({ kind: LumenNavigationBadgeKind.Count, count: 1234, label: '1234 mensajes nuevos' })
    ).toEqual({ visible: true, dot: false, text: '99+', label: '1234 mensajes nuevos' })
    expect(lumenNavigationBadge({ kind: LumenNavigationBadgeKind.Count, count: 0, label: 'No new items' }).text).toBe(
      '0'
    )
  })
  it('requires meaningful names and rejects malformed counts', () => {
    expect(lumenNavigationBadge({ kind: LumenNavigationBadgeKind.Dot, label: 'New activity' }).dot).toBe(true)
    expect(lumenNavigationBadge({ kind: LumenNavigationBadgeKind.Text, text: 'Beta', label: 'Preview' }).text).toBe(
      'Beta'
    )
    for (const count of [-1, Number.NaN, Number.POSITIVE_INFINITY, 0.5, Number.MAX_SAFE_INTEGER + 1]) {
      expect(lumenNavigationBadge({ kind: LumenNavigationBadgeKind.Count, count, label: 'Items' }).visible).toBe(false)
    }
    expect(lumenNavigationBadge({ kind: LumenNavigationBadgeKind.Dot, label: '' }).visible).toBe(false)
    expect(lumenNavigationBadge({ kind: LumenNavigationBadgeKind.Text, text: '', label: 'Items' }).visible).toBe(false)
  })
})

describe('ordered step progress', () => {
  it('supports current, completed, upcoming, and a completed whole workflow', () => {
    expect(lumenStepState(0, 1, 3)).toBe(LumenStepState.Complete)
    expect(lumenStepState(1, 1, 3)).toBe(LumenStepState.Current)
    expect(lumenStepState(2, 1, 3)).toBe(LumenStepState.Upcoming)
    expect(lumenStepState(2, 3, 3)).toBe(LumenStepState.Complete)
    expect(lumenStepState(0, Number.NaN, 3)).toBe(LumenStepState.Current)
    expect(lumenStepState(0, -10, 3)).toBe(LumenStepState.Current)
    expect(lumenStepState(2, 20, 3)).toBe(LumenStepState.Complete)
  })
  it('keeps progress names localizable and validates identity', () => {
    const labels = new LumenStepLabels()
    labels.current = 'Actual'
    labels.formatPosition = (index: number, count: number): string => `${index} de ${count}`
    expect(lumenStepDescription(1, 1, 3, labels)).toBe('2 de 3. Actual')
    expect(
      lumenStepsValid([
        { id: 'a', title: 'First' },
        { id: 'a', title: 'Second' }
      ])
    ).toBe(false)
  })
})
