// @vitest-environment jsdom
// cspell:words carácter caracteres letra letras
import { afterEach, describe, expect, test as it, vi } from 'vitest'

import {
  countLumenCharacters,
  createLumenCharacterCountController,
  formatLumenCharacterCountTemplate,
  getLumenCharacterCountAnnouncement,
  getLumenCharacterCountLiveText,
  getLumenCharacterCountSnapshot,
  lumenCharacterCountDefaultRemainingLabel,
  resolveLumenCharacterCountConfig,
  resolveLumenCharacterCountControl,
  resolveLumenCharacterCountMax,
  resolveLumenCharacterCountTemplate,
  resolveLumenCharacterCountThresholds
} from './character-count.js'

afterEach(() => {
  document.body.replaceChildren()

  vi.unstubAllGlobals()

  vi.resetModules()
})

describe('countLumenCharacters', () => {
  it('counts grapheme clusters, not UTF-16 code units', () => {
    expect(countLumenCharacters('')).toBe(0)
    expect(countLumenCharacters('hello')).toBe(5)
    expect(countLumenCharacters('👍🏽')).toBe(1)
    expect(countLumenCharacters('👨‍👩‍👧')).toBe(1)
    expect(countLumenCharacters('é')).toBe(1)
    expect(countLumenCharacters('🇨🇴🇯🇵')).toBe(2)
    expect('👨‍👩‍👧'.length).toBeGreaterThan(1)
  })

  it('falls back to code points without Intl.Segmenter', async () => {
    // The segmenter is cached per module, so load a fresh copy after removing it.
    vi.resetModules()

    vi.stubGlobal('Intl', { ...Intl, Segmenter: undefined })

    const { countLumenCharacters: countWithoutSegmenter } = await import('./character-count.js')

    expect(countWithoutSegmenter('😀😀')).toBe(2)
    expect(countWithoutSegmenter('é')).toBe(2)
  })

  it('stays linear for adversarial input', () => {
    const value = '👍🏽'.repeat(50_000) + 'é'.repeat(50_000)
    const started = performance.now()

    expect(countLumenCharacters(value)).toBe(100_000)
    expect(performance.now() - started).toBeLessThan(2000)
  })
})

describe('configuration', () => {
  it('accepts positive integer limits only', () => {
    expect(resolveLumenCharacterCountMax(160)).toBe(160)
    expect(resolveLumenCharacterCountMax(' 280 ')).toBe(280)

    for (const invalid of [
      0,
      -1,
      1.5,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      '',
      'abc',
      '1e3x',
      '99999999999',
      null,
      undefined
    ]) {
      expect(resolveLumenCharacterCountMax(invalid)).toBeUndefined()
    }
  })

  it('parses thresholds from arrays and attribute lists', () => {
    expect(resolveLumenCharacterCountThresholds(undefined)).toEqual([20, 10, 0])
    expect(resolveLumenCharacterCountThresholds('0, 10 50 10 x -1 2.5')).toEqual([50, 10, 0])
    expect(resolveLumenCharacterCountThresholds([5, 5, 1])).toEqual([5, 1])
    expect(resolveLumenCharacterCountThresholds('')).toEqual([])
    expect(resolveLumenCharacterCountThresholds(' 1'.repeat(100_000))).toEqual([1])
  })

  it('reads single, plural, and serialized plural templates', () => {
    expect(resolveLumenCharacterCountTemplate('{count} left', lumenCharacterCountDefaultRemainingLabel)).toEqual({
      other: '{count} left'
    })
    expect(
      resolveLumenCharacterCountTemplate(
        '{"one":"{count} letra","other":"{count} letras"}',
        lumenCharacterCountDefaultRemainingLabel
      )
    ).toEqual({ one: '{count} letra', other: '{count} letras' })
    expect(
      resolveLumenCharacterCountTemplate('{"one":"missing other"}', lumenCharacterCountDefaultRemainingLabel)
    ).toEqual({ other: '{"one":"missing other"}' })
    expect(resolveLumenCharacterCountTemplate('{"other":', lumenCharacterCountDefaultRemainingLabel)).toEqual({
      other: '{"other":'
    })
    expect(resolveLumenCharacterCountTemplate('   ', lumenCharacterCountDefaultRemainingLabel)).toBe(
      lumenCharacterCountDefaultRemainingLabel
    )
  })

  it('formats every count token with locale digits and plural rules', () => {
    expect(formatLumenCharacterCountTemplate({ one: '{count} carácter', other: '{count} caracteres' }, 1, 'es')).toBe(
      '1 carácter'
    )
    expect(formatLumenCharacterCountTemplate({ other: '{count}/{count}' }, 12_000, 'en')).toBe('12,000/12,000')
    expect(formatLumenCharacterCountTemplate({ other: '{count}' }, 3, 'not a locale!')).toBe('3')
  })
})

describe('snapshots and announcements', () => {
  const config = resolveLumenCharacterCountConfig({ max: 30 })

  it('reports remaining, near, and over states without truncating', () => {
    expect(getLumenCharacterCountSnapshot(config, 'a'.repeat(5))).toMatchObject({
      count: 5,
      remaining: 25,
      state: 'within',
      text: '25 characters left'
    })
    expect(getLumenCharacterCountSnapshot(config, 'a'.repeat(10))).toMatchObject({
      state: 'near',
      text: '20 characters left'
    })
    expect(getLumenCharacterCountSnapshot(config, 'a'.repeat(30))).toMatchObject({
      remaining: 0,
      state: 'near',
      text: '0 characters left'
    })
    expect(getLumenCharacterCountSnapshot(config, 'a'.repeat(32))).toMatchObject({
      remaining: -2,
      state: 'over',
      text: '2 characters over the limit'
    })
  })

  it('renders no text without a valid limit', () => {
    expect(getLumenCharacterCountSnapshot(resolveLumenCharacterCountConfig({ max: 'nope' }), 'abc')).toEqual({
      count: 3,
      max: undefined,
      remaining: 0,
      state: 'within',
      text: ''
    })
  })

  it('announces downward threshold crossings and limit changes only', () => {
    const snap = (length: number) => getLumenCharacterCountSnapshot(config, 'a'.repeat(length))

    expect(getLumenCharacterCountAnnouncement(config, undefined, snap(12))).toBeUndefined()
    expect(getLumenCharacterCountAnnouncement(config, snap(5), snap(6))).toBeUndefined()
    expect(getLumenCharacterCountAnnouncement(config, snap(9), snap(10))).toBe('20 characters left')
    expect(getLumenCharacterCountAnnouncement(config, snap(2), snap(25))).toBe('5 characters left')
    expect(getLumenCharacterCountAnnouncement(config, snap(11), snap(10))).toBeUndefined()
    expect(getLumenCharacterCountAnnouncement(config, snap(29), snap(30))).toBe('0 characters left')
    expect(getLumenCharacterCountAnnouncement(config, snap(30), snap(31))).toBe('1 character over the limit')
    expect(getLumenCharacterCountAnnouncement(config, snap(31), snap(35))).toBeUndefined()
    expect(getLumenCharacterCountAnnouncement(config, snap(35), snap(29))).toBe('1 character left')
  })

  it('ignores thresholds at or above the limit', () => {
    const small = resolveLumenCharacterCountConfig({ max: 5 })

    expect(getLumenCharacterCountSnapshot(small, '')).toMatchObject({ state: 'within' })
    expect(getLumenCharacterCountSnapshot(small, 'abcde')).toMatchObject({ state: 'near' })
  })

  it('alternates live text so a repeated message is announced again', () => {
    expect(getLumenCharacterCountLiveText('', '10 characters left')).toBe('10 characters left')
    expect(getLumenCharacterCountLiveText('10 characters left', '10 characters left')).toBe('10 characters left ')
  })
})

describe('createLumenCharacterCountController', () => {
  const render = (html: string): HTMLElement => {
    document.body.innerHTML = html

    const root = document.querySelector<HTMLElement>('[data-ui-character-count]')

    if (!root) throw new Error('Expected a counter')

    return root
  }

  const parts =
    '<span data-slot="character-count-value"></span><span data-slot="character-count-announcer" aria-live="polite"></span>'

  it('resolves controls by ID, inside wrappers, and from the enclosing Field', () => {
    const root = render(
      `<div data-ui-field data-ui-field-control="b"><lumen-textarea id="b"><textarea></textarea></lumen-textarea><p data-ui-character-count>${parts}</p></div>`
    )

    expect(resolveLumenCharacterCountControl(root, 'missing')).toBeNull()
    expect(resolveLumenCharacterCountControl(root, 'b')?.localName).toBe('textarea')
    expect(resolveLumenCharacterCountControl(root)?.localName).toBe('textarea')
  })

  it('updates the limit without announcing the jump and rebinds a new control', () => {
    const root = render(
      `<input id="one" value="abc"><input id="two" value="abcdef"><p data-ui-character-count>${parts}</p>`
    )
    const controller = createLumenCharacterCountController(root, { controlId: 'one', max: 10 })
    const value = root.querySelector('[data-slot="character-count-value"]')
    const announcer = root.querySelector('[data-slot="character-count-announcer"]')

    expect(value?.textContent).toBe('7 characters left')

    controller.update({ controlId: 'one', max: 3 })

    expect(value?.textContent).toBe('0 characters left')
    expect(announcer?.textContent).toBe('')

    controller.update({ controlId: 'two', max: 3 })

    expect(controller.control?.id).toBe('two')
    expect(document.getElementById('one')?.hasAttribute('aria-describedby')).toBe(false)
    expect(document.getElementById('two')?.getAttribute('aria-describedby')).toBe(value?.id)
    expect(root.dataset.state).toBe('over')

    controller.destroy()

    expect(document.getElementById('two')?.hasAttribute('aria-describedby')).toBe(false)
    expect(document.getElementById('two')?.dataset.uiCharacterCountOver).toBeUndefined()
  })
})
