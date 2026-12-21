import { describe, expect, test as it, test } from 'vitest'

import {
  getLumenWorkspacePanelBodyClasses,
  resolveLumenHeadingLevel,
  resolveLumenHeroLayout,
  resolveLumenSectionHeaderSize,
  resolveLumenSectionHelp,
  resolveLumenWorkspacePanelLayout
} from './headers.js'

describe('resolveLumenHeadingLevel', () => {
  it('keeps valid levels', () => {
    for (const level of [1, 2, 3, 4, 5, 6] as const) {
      expect(resolveLumenHeadingLevel(level, 2)).toBe(level)
    }
  })

  it('clamps out-of-range numbers into 1-6', () => {
    expect(resolveLumenHeadingLevel(0, 2)).toBe(1)
    expect(resolveLumenHeadingLevel(-4, 2)).toBe(1)
    expect(resolveLumenHeadingLevel(7, 2)).toBe(6)
    expect(resolveLumenHeadingLevel(99, 1)).toBe(6)
  })

  it('rounds fractional levels down', () => {
    expect(resolveLumenHeadingLevel(2.8, 1)).toBe(2)
  })

  it('accepts numeric strings from markup and MDX', () => {
    expect(resolveLumenHeadingLevel('3', 1)).toBe(3)
    expect(resolveLumenHeadingLevel(' 9 ', 1)).toBe(6)
  })

  it('falls back for values that are not levels', () => {
    expect(resolveLumenHeadingLevel(undefined, 2)).toBe(2)
    expect(resolveLumenHeadingLevel(Number.NaN, 1)).toBe(1)
    expect(resolveLumenHeadingLevel(Number.POSITIVE_INFINITY, 2)).toBe(2)
    expect(resolveLumenHeadingLevel('', 2)).toBe(2)
    expect(resolveLumenHeadingLevel('h3', 1)).toBe(1)
    expect(resolveLumenHeadingLevel('1'.repeat(10_000), 2)).toBe(2)
    expect(resolveLumenHeadingLevel(null, 1)).toBe(1)
  })
})

describe('resolveLumenHeroLayout', () => {
  it('keeps known layouts and defaults to split', () => {
    expect(resolveLumenHeroLayout('centered')).toBe('centered')
    expect(resolveLumenHeroLayout('split')).toBe('split')
    expect(resolveLumenHeroLayout('stacked')).toBe('split')
    expect(resolveLumenHeroLayout(undefined)).toBe('split')
  })
})

describe('resolveLumenSectionHeaderSize', () => {
  it('chooses compact presentation only when requested', () => {
    expect(resolveLumenSectionHeaderSize('sm')).toBe('sm')
    expect(resolveLumenSectionHeaderSize('md')).toBe('md')
    expect(resolveLumenSectionHeaderSize(undefined)).toBe('md')
    expect(resolveLumenSectionHeaderSize('lg')).toBe('md')
    expect(resolveLumenSectionHeaderSize(3)).toBe('md')
  })
})

describe('WorkspacePanel helpers', () => {
  it('stacks unless the rail layout is requested', () => {
    expect(resolveLumenWorkspacePanelLayout('rail')).toBe('rail')
    expect(resolveLumenWorkspacePanelLayout('stack')).toBe('stack')
    expect(resolveLumenWorkspacePanelLayout('Rail')).toBe('stack')
    expect(resolveLumenWorkspacePanelLayout(undefined)).toBe('stack')
  })

  it('adds the padded body modifier only when asked', () => {
    expect(getLumenWorkspacePanelBodyClasses()).toEqual(['ui-workspace-panel__body'])
    expect(getLumenWorkspacePanelBodyClasses(true)).toEqual([
      'ui-workspace-panel__body',
      'ui-workspace-panel__body--padded'
    ])
  })
})

test('omits blank help and normalizes uncontrolled attributes', () => {
  expect(resolveLumenSectionHelp(' '.repeat(100_000), 'More', 'inline')).toBeUndefined()
  expect(resolveLumenSectionHelp({}, 'More', 'inline')).toBeUndefined()
  expect(resolveLumenSectionHelp(' Terms ', null, 'dialog')).toEqual({ inline: false, label: 'Help', text: 'Terms' })
  expect(resolveLumenSectionHelp('Terms', ' Details ', 'inline')).toEqual({
    inline: true,
    label: 'Details',
    text: 'Terms'
  })
})
