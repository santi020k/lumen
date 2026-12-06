import { describe, expect, test as it } from 'vitest'
import { createLumenTheme } from './theme.js'
import {
  lumenToolbarMetrics,
  resolveLumenToolbarHitSlop,
  resolveLumenToolbarRadius,
  resolveLumenToolbarSeparatorStyle
} from './toolbar-context.js'
import {
  createLumenAnimatedNumberFormatter,
  easeLumenAnimatedNumber,
  formatLumenChangeSummaryRow,
  groupLumenListBoxOptions,
  isLumenAppStateInactive,
  isLumenToastRepeat,
  type LumenListBoxItem,
  lumenOdometerReelDigits,
  lumenSecretValueInitialModel,
  mergeLumenToastViewportEntries,
  normalizeLumenListBoxOptions,
  normalizeLumenListBoxValue,
  planLumenOdometerReels,
  readLumenOdometerDigits,
  reduceLumenSecretValue,
  removeLumenToastViewportEntry,
  resolveLumenAnimatedNumberDecimals,
  resolveLumenAnimatedNumberDuration,
  resolveLumenAnimatedNumberFrame,
  resolveLumenAnimatedNumberStart,
  resolveLumenLanguageToggle,
  resolveLumenListBoxActiveIndex,
  resolveLumenListBoxKey,
  resolveLumenListBoxSelection,
  resolveLumenListBoxTypeahead,
  resolveLumenOdometerRestRow,
  resolveLumenSecretValueToggleLabel,
  resolveLumenToastAnnounce,
  resolveLumenToastOverflow,
  resolveLumenToastTitle,
  resolveLumenToastViewportFrame,
  resolveLumenToastViewportInsets,
  resolveLumenToastViewportMaxCount,
  resolveLumenToolbarTabStop,
  resolveLumenToolbarTarget
} from './utility-recipes.js'

describe('animated number helpers', () => {
  it('formats with fixed fraction digits, grouping, prefix and suffix', () => {
    const format = createLumenAnimatedNumberFormatter({
      decimals: 2,
      grouping: true,
      locale: 'en-US',
      prefix: '$',
      suffix: ' USD'
    })

    expect(format(1234.5)).toBe('$1,234.50 USD')
    expect(format(0)).toBe('$0.00 USD')

    const plain = createLumenAnimatedNumberFormatter({
      decimals: 0,
      grouping: false,
      locale: 'en-US',
      prefix: '',
      suffix: '%'
    })

    expect(plain(12_345.6)).toBe('12346%')
  })

  it('uses the locale separators and falls back from a malformed locale', () => {
    const german = createLumenAnimatedNumberFormatter({
      decimals: 1,
      grouping: true,
      locale: 'de-DE',
      prefix: '',
      suffix: ''
    })

    expect(german(1234.5)).toBe('1.234,5')

    const malformed = createLumenAnimatedNumberFormatter({
      decimals: 0,
      grouping: false,
      locale: 'not a locale!',
      prefix: '',
      suffix: ''
    })

    expect(malformed(42)).toBe('42')
  })

  it('floors and clamps fraction digits', () => {
    expect(resolveLumenAnimatedNumberDecimals(2.9)).toBe(2)
    expect(resolveLumenAnimatedNumberDecimals(-3)).toBe(0)
    expect(resolveLumenAnimatedNumberDecimals(99)).toBe(20)
    expect(resolveLumenAnimatedNumberDecimals(Number.NaN)).toBe(0)
    expect(resolveLumenAnimatedNumberDecimals(Number.POSITIVE_INFINITY)).toBe(0)
  })

  it('picks the duration per variant and ignores unknown names', () => {
    expect(resolveLumenAnimatedNumberDuration(undefined, 'count')).toBe('slow')
    expect(resolveLumenAnimatedNumberDuration(undefined, 'odometer')).toBe('scene')
    expect(resolveLumenAnimatedNumberDuration('fast', 'odometer')).toBe('fast')
    expect(resolveLumenAnimatedNumberDuration('instant', 'count')).toBe('slow')
    expect(resolveLumenAnimatedNumberDuration(300, 'odometer')).toBe('scene')
  })

  it('eases out cubically and ends exactly on the value', () => {
    expect(easeLumenAnimatedNumber(0)).toBe(0)
    expect(easeLumenAnimatedNumber(0.5)).toBeCloseTo(0.875)
    expect(easeLumenAnimatedNumber(2)).toBe(1)
    expect(easeLumenAnimatedNumber(-1)).toBe(0)
    expect(easeLumenAnimatedNumber(Number.NaN)).toBe(1)
    expect(resolveLumenAnimatedNumberFrame(0, 100, 0.5)).toBeCloseTo(87.5)
    expect(resolveLumenAnimatedNumberFrame(0.1, 0.3, 1)).toBe(0.3)
    expect(resolveLumenAnimatedNumberFrame(10, 20, 5)).toBe(20)
  })

  it('starts from `from` unless either number is not finite', () => {
    expect(resolveLumenAnimatedNumberStart(5, 10)).toBe(5)
    expect(resolveLumenAnimatedNumberStart(Number.NaN, 10)).toBe(10)
    expect(resolveLumenAnimatedNumberStart(0, Number.POSITIVE_INFINITY)).toBe(Number.POSITIVE_INFINITY)
  })
})

describe('odometer helpers', () => {
  it('holds two turns of digits and rests on the second', () => {
    expect(lumenOdometerReelDigits).toHaveLength(20)
    expect(lumenOdometerReelDigits[resolveLumenOdometerRestRow(7)]).toBe(7)
    expect(resolveLumenOdometerRestRow(0)).toBe(10)
  })

  it('rolls every reel up from row 0 the first time and keeps text as text', () => {
    expect(planLumenOdometerReels('$1,20', undefined)).toEqual([
      { key: 'text:0', kind: 'text', value: '$' },
      { digit: 1, fromRow: 0, index: 0, key: 'reel:2', kind: 'digit', toRow: 11 },
      { key: 'text:2', kind: 'text', value: ',' },
      { digit: 2, fromRow: 0, index: 1, key: 'reel:1', kind: 'digit', toRow: 12 },
      { digit: 0, fromRow: 0, index: 2, key: 'reel:0', kind: 'digit', toRow: 10 }
    ])
  })

  it('reads the previous digits by place value, counted from the right', () => {
    expect([...readLumenOdometerDigits('$1,90').entries()]).toEqual([
      [2, 1],
      [1, 9],
      [0, 0]
    ])
    expect(readLumenOdometerDigits('n/a').size).toBe(0)
  })

  it('keeps each place value on its reel and rolls a new leading reel up from 0', () => {
    const plan = planLumenOdometerReels('1,000', readLumenOdometerDigits('999')).filter(part => part.kind === 'digit')

    // The ones, tens and hundreds reels roll on from 9; the new thousands reel rolls from 0. The stagger
    // still follows the visual order.
    expect(plan.map(part => [part.key, part.index, part.fromRow, part.toRow])).toEqual([
      ['reel:3', 0, 0, 11],
      ['reel:2', 1, 19, 10],
      ['reel:1', 2, 19, 10],
      ['reel:0', 3, 19, 10]
    ])
  })

  it('drops a leading reel when the number loses a digit', () => {
    const plan = planLumenOdometerReels('99', readLumenOdometerDigits('100')).filter(part => part.kind === 'digit')

    expect(plan.map(part => [part.key, part.fromRow, part.toRow])).toEqual([
      ['reel:1', 10, 19],
      ['reel:0', 10, 19]
    ])
  })

  it('keys fraction digits by place too, so a fixed format keeps its reels', () => {
    const plan = planLumenOdometerReels('10.0', readLumenOdometerDigits('9.9')).filter(part => part.kind === 'digit')

    expect(plan.map(part => [part.key, part.fromRow, part.toRow])).toEqual([
      ['reel:2', 0, 11],
      ['reel:1', 19, 10],
      ['reel:0', 19, 10]
    ])
  })
})

describe('language toggle helper', () => {
  it('pairs the value with the next locale and fills the label template', () => {
    const state = resolveLumenLanguageToggle(
      [
        { label: 'English', value: 'en' },
        { label: 'Español', value: 'es' },
        { label: 'Français', value: 'fr' }
      ],
      'fr'
    )

    expect(state.current.value).toBe('fr')
    expect(state.next.value).toBe('en')
    expect(state.label).toBe('Change language from Français to English')
  })

  it('reads an unknown value as the first locale and keeps the first repeat', () => {
    const state = resolveLumenLanguageToggle(
      [
        { label: 'Deutsch', value: 'de' },
        { label: 'German again', value: 'de' },
        { label: ' ', value: '  ' },
        { label: 'Italiano', value: 'it' }
      ],
      'xx',
      'From {current} to {next}'
    )

    expect(state.locales.map(locale => locale.label)).toEqual(['Deutsch', 'Italiano'])
    expect(state.label).toBe('From Deutsch to Italiano')
  })

  it('falls back to the default locales when none are usable', () => {
    const state = resolveLumenLanguageToggle([], undefined)

    expect(state.locales.map(locale => locale.value)).toEqual(['en', 'es'])
    expect(state.next.label).toBe('Español')
  })
})

describe('toolbar helpers', () => {
  const disabled = [false, true, false, false]

  it('moves forward and back with wrapping and skips disabled controls', () => {
    expect(resolveLumenToolbarTarget('ArrowRight', 0, disabled, false)).toBe(2)
    expect(resolveLumenToolbarTarget('ArrowDown', 3, disabled, false)).toBe(0)
    expect(resolveLumenToolbarTarget('ArrowLeft', 0, disabled, false)).toBe(3)
    expect(resolveLumenToolbarTarget('ArrowUp', 2, disabled, false)).toBe(0)
    expect(resolveLumenToolbarTarget('Home', 3, [true, false, false], false)).toBe(1)
    expect(resolveLumenToolbarTarget('End', 0, [false, false, true], false)).toBe(1)
    expect(resolveLumenToolbarTarget('Enter', 0, disabled, false)).toBeNull()
  })

  it('swaps left and right in right-to-left layouts only', () => {
    expect(resolveLumenToolbarTarget('ArrowRight', 2, disabled, true)).toBe(0)
    expect(resolveLumenToolbarTarget('ArrowLeft', 2, disabled, true)).toBe(3)
    expect(resolveLumenToolbarTarget('ArrowDown', 2, disabled, true)).toBe(3)
  })

  it('handles empty, fully disabled and out-of-range positions', () => {
    expect(resolveLumenToolbarTarget('ArrowRight', 0, [], false)).toBeNull()
    expect(resolveLumenToolbarTarget('ArrowRight', 0, [true, true], false)).toBeNull()
    expect(resolveLumenToolbarTarget('ArrowRight', -1, disabled, false)).toBe(0)
    expect(resolveLumenToolbarTarget('ArrowLeft', 9, disabled, false)).toBe(3)
  })

  it('keeps the remembered tab stop while it stays enabled', () => {
    expect(resolveLumenToolbarTabStop(2, disabled)).toBe(2)
    expect(resolveLumenToolbarTabStop(1, disabled)).toBe(0)
    expect(resolveLumenToolbarTabStop(0, [true, true])).toBeNull()
  })

  it('keeps the touch target across the toolbar and stops halfway to a neighbor along it', () => {
    expect(resolveLumenToolbarHitSlop('ios', 'horizontal')).toEqual({ bottom: 6, left: 1, right: 1, top: 6 })
    expect(resolveLumenToolbarHitSlop('android', 'vertical')).toEqual({ bottom: 1, left: 8, right: 8, top: 1 })
  })

  it('draws concentric corners and group separators', () => {
    const theme = createLumenTheme('light')

    expect(resolveLumenToolbarRadius(theme, 1)).toBe(theme.radii.sm + lumenToolbarMetrics.padding + 1)
    expect(resolveLumenToolbarSeparatorStyle('horizontal', 'vertical')).toEqual({
      alignSelf: 'center',
      height: 20,
      marginHorizontal: 4
    })
    expect(resolveLumenToolbarSeparatorStyle('vertical', 'horizontal')).toEqual({ marginVertical: 4 })
    expect(resolveLumenToolbarSeparatorStyle('horizontal', 'horizontal')).toBeNull()
  })
})

describe('secret value state machine', () => {
  it('reveals a supplied value without loading and hides it again', () => {
    const revealed = reduceLumenSecretValue(lumenSecretValueInitialModel, { supplied: true, type: 'reveal' })

    expect(revealed).toEqual({ cache: undefined, loaded: undefined, operation: 1, state: 'revealed' })

    const hidden = reduceLumenSecretValue(revealed, { cacheOnHide: false, type: 'hide' })

    expect(hidden).toEqual({ cache: undefined, loaded: undefined, operation: 2, state: 'hidden' })
  })

  it('loads on reveal and drops the value on hide unless cached', () => {
    const loading = reduceLumenSecretValue(lumenSecretValueInitialModel, { supplied: false, type: 'reveal' })

    expect(loading.state).toBe('loading')

    const loaded = reduceLumenSecretValue(loading, {
      cacheOnHide: false,
      operation: loading.operation,
      type: 'loaded',
      value: 'sk_live'
    })

    expect(loaded).toEqual({ cache: undefined, loaded: 'sk_live', operation: 1, state: 'revealed' })
    expect(reduceLumenSecretValue(loaded, { cacheOnHide: false, type: 'hide' }).loaded).toBeUndefined()
  })

  it('reveals a cached value without loading again', () => {
    const loading = reduceLumenSecretValue(lumenSecretValueInitialModel, { supplied: false, type: 'reveal' })
    const loaded = reduceLumenSecretValue(loading, { cacheOnHide: true, operation: 1, type: 'loaded', value: 'v' })
    const hidden = reduceLumenSecretValue(loaded, { cacheOnHide: true, type: 'hide' })

    expect(hidden).toEqual({ cache: 'v', loaded: undefined, operation: 2, state: 'hidden' })

    const again = reduceLumenSecretValue(hidden, { supplied: false, type: 'reveal' })

    expect(again).toEqual({ cache: 'v', loaded: 'v', operation: 3, state: 'revealed' })
    expect(reduceLumenSecretValue(again, { type: 'unmount' })).toEqual({
      cache: undefined,
      loaded: undefined,
      operation: 4,
      state: 'hidden'
    })
    // A new label resets the same way: the source changed, so its cache can't be reused.
    expect(reduceLumenSecretValue(again, { type: 'reset' })).toEqual({
      cache: undefined,
      loaded: undefined,
      operation: 4,
      state: 'hidden'
    })
  })

  it('treats only background and inactive app states as leaving the foreground', () => {
    expect(isLumenAppStateInactive('background')).toBe(true)
    expect(isLumenAppStateInactive('inactive')).toBe(true)
    expect(isLumenAppStateInactive('active')).toBe(false)
    expect(isLumenAppStateInactive('unknown')).toBe(false)
    expect(isLumenAppStateInactive('extension')).toBe(false)
  })

  it('ignores loads that settle after a hide or a newer reveal', () => {
    const first = reduceLumenSecretValue(lumenSecretValueInitialModel, { supplied: false, type: 'reveal' })
    const hidden = reduceLumenSecretValue(first, { cacheOnHide: false, type: 'hide' })

    expect(reduceLumenSecretValue(hidden, { cacheOnHide: false, operation: 1, type: 'loaded', value: 'late' })).toBe(
      hidden
    )
    expect(reduceLumenSecretValue(hidden, { operation: 1, type: 'failed' })).toBe(hidden)

    const second = reduceLumenSecretValue(hidden, { supplied: false, type: 'reveal' })

    expect(reduceLumenSecretValue(second, { cacheOnHide: false, operation: 1, type: 'loaded', value: 'old' })).toBe(
      second
    )
    expect(
      reduceLumenSecretValue(second, { cacheOnHide: false, operation: second.operation, type: 'loaded', value: 'new' })
        .loaded
    ).toBe('new')
  })

  it('fails on a rejected load or a load that is not a string', () => {
    const loading = reduceLumenSecretValue(lumenSecretValueInitialModel, { supplied: false, type: 'reveal' })

    expect(reduceLumenSecretValue(loading, { operation: 1, type: 'failed' }).state).toBe('error')
    expect(reduceLumenSecretValue(loading, { cacheOnHide: true, operation: 1, type: 'loaded', value: 42 })).toEqual({
      ...loading,
      state: 'error'
    })
  })

  it('names the toggle for the next action', () => {
    const labels = { hide: 'Hide', show: 'Show' }

    expect(resolveLumenSecretValueToggleLabel(labels, 'API key', 'hidden')).toBe('Show API key')
    expect(resolveLumenSecretValueToggleLabel(labels, 'API key', 'revealed')).toBe('Hide API key')
    expect(resolveLumenSecretValueToggleLabel(labels, 'API key', 'loading')).toBe('Hide API key')
    expect(resolveLumenSecretValueToggleLabel(labels, '', 'hidden')).toBe('Show')
  })
})

describe('change summary rows', () => {
  it('reads the field, its state and both values in order', () => {
    const labels = { afterLabel: 'After', beforeLabel: 'Before', changedLabel: 'Changed', unchangedLabel: 'Unchanged' }

    expect(
      formatLumenChangeSummaryRow({ after: 'Pro', before: 'Free', changed: true, id: 'plan', label: 'Plan' }, labels)
    ).toBe('Plan, Changed, Before Free, After Pro')
    expect(
      formatLumenChangeSummaryRow({ after: 'Ana', before: 'Ana', changed: false, id: 'name', label: 'Name' }, labels)
    ).toBe('Name, Unchanged, Before Ana, After Ana')
  })
})

describe('toast viewport helpers', () => {
  it('announces destructive toasts assertively unless told otherwise', () => {
    expect(resolveLumenToastAnnounce('destructive', undefined)).toBe('assertive')
    expect(resolveLumenToastAnnounce('success', undefined)).toBe('polite')
    expect(resolveLumenToastAnnounce(undefined, undefined)).toBe('polite')
    expect(resolveLumenToastAnnounce('destructive', 'off')).toBe('off')
  })

  it('tells a repeated toast from an update', () => {
    const showing = { closing: false, message: 'Saved', shown: 1 }

    expect(isLumenToastRepeat(showing, { ...showing, shown: 2 })).toBe(true)
    expect(isLumenToastRepeat({ ...showing, closing: true }, showing)).toBe(true)
    expect(isLumenToastRepeat(showing, { ...showing, message: 'Saved again', shown: 2 })).toBe(false)
    expect(isLumenToastRepeat(showing, { ...showing, closing: true })).toBe(false)
    expect(isLumenToastRepeat(showing, showing)).toBe(false)
  })

  it('names blank toasts and normalizes the visible count', () => {
    expect(resolveLumenToastTitle('  ')).toBe('Notification')
    expect(resolveLumenToastTitle('Saved')).toBe('Saved')
    expect(resolveLumenToastViewportMaxCount(2.7)).toBe(2)
    expect(resolveLumenToastViewportMaxCount(0)).toBe(3)
    expect(resolveLumenToastViewportMaxCount(Number.NaN)).toBe(3)
  })

  it('closes the oldest toasts first when the stack is full', () => {
    expect(resolveLumenToastOverflow(['a', 'b', 'c', 'd', 'e'], 3)).toEqual(['a', 'b'])
    expect(resolveLumenToastOverflow(['a'], 3)).toEqual([])
    expect(resolveLumenToastOverflow(['a', 'b'], 1)).toEqual(['a'])
  })

  it('reads missing and invalid insets as zero', () => {
    expect(resolveLumenToastViewportInsets(undefined)).toEqual({ bottom: 0, left: 0, right: 0, top: 0 })
    expect(resolveLumenToastViewportInsets({ bottom: 34, left: -4, top: Number.NaN })).toEqual({
      bottom: 34,
      left: 0,
      right: 0,
      top: 0
    })
  })

  it('places the stack inside the safe area at most 384 wide', () => {
    const insets = { bottom: 34, left: 0, right: 0, top: 47 }

    expect(resolveLumenToastViewportFrame('bottom-center', 390, insets)).toEqual({
      bottom: 50,
      left: 16,
      newestFirst: false,
      width: 358
    })
    expect(resolveLumenToastViewportFrame('top-center', 1000, insets)).toEqual({
      left: 308,
      newestFirst: true,
      top: 63,
      width: 384
    })
    expect(resolveLumenToastViewportFrame('top-right', 1000, insets)).toMatchObject({ left: 600, width: 384 })
    expect(resolveLumenToastViewportFrame('bottom-left', 1000, { ...insets, left: 20 })).toMatchObject({ left: 36 })
  })

  it('stretches side placements on compact widths', () => {
    const insets = { bottom: 0, left: 0, right: 0, top: 0 }

    expect(resolveLumenToastViewportFrame('bottom-right', 500, insets)).toMatchObject({ left: 16, width: 468 })
    expect(resolveLumenToastViewportFrame('top-left', 500, insets)).toMatchObject({ left: 16, width: 468 })
    expect(resolveLumenToastViewportFrame('bottom-center', 500, insets)).toMatchObject({ left: 58, width: 384 })
    expect(resolveLumenToastViewportFrame('bottom-center', Number.NaN, insets).width).toBe(0)
  })

  it('keeps closing toasts in place and reopens a toast that returns', () => {
    const a = { id: 'a' }
    const b = { id: 'b' }
    const c = { id: 'c' }
    const open = mergeLumenToastViewportEntries([], [a, b, c])

    expect(open.map(entry => [entry.id, entry.closing])).toEqual([
      ['a', false],
      ['b', false],
      ['c', false]
    ])

    const closing = mergeLumenToastViewportEntries(open, [a, c])

    expect(closing.map(entry => [entry.id, entry.closing])).toEqual([
      ['a', false],
      ['b', true],
      ['c', false]
    ])
    expect(mergeLumenToastViewportEntries(closing, [a, b, c]).every(entry => !entry.closing)).toBe(true)
    expect(removeLumenToastViewportEntry(closing, 'b').map(entry => entry.id)).toEqual(['a', 'c'])
    expect(removeLumenToastViewportEntry(closing, 'a').map(entry => entry.id)).toEqual(['a', 'b', 'c'])
  })
})

describe('list box helpers', () => {
  const options = [
    'Draft',
    { label: 'Review', section: 'Active', value: 'review' },
    { disabled: true, label: 'Blocked', section: 'Active', value: 'blocked' },
    { label: 'Review again', section: 'Active', value: 'review' },
    { description: 'Visible to everyone', label: 'Published', section: 'Done', value: 'published' },
    { label: 'Archived', section: ' ', value: 'archived' }
  ]

  const items: LumenListBoxItem[] = normalizeLumenListBoxOptions(options)

  it('keeps the first option for a repeated value and indexes the rest', () => {
    expect(items.map(item => [item.index, item.value, item.label])).toEqual([
      [0, 'Draft', 'Draft'],
      [1, 'review', 'Review'],
      [2, 'blocked', 'Blocked'],
      [3, 'published', 'Published'],
      [4, 'archived', 'Archived']
    ])
    expect(items[2]?.disabled).toBe(true)
    expect(items[4]?.section).toBeUndefined()
  })

  it('groups consecutive options by section', () => {
    expect(groupLumenListBoxOptions(items).map(group => [group.label, group.items.map(item => item.value)])).toEqual([
      [undefined, ['Draft']],
      ['Active', ['review', 'blocked']],
      ['Done', ['published']],
      [undefined, ['archived']]
    ])
    expect(groupLumenListBoxOptions([])).toEqual([])
  })

  it('normalizes values and toggles selection', () => {
    expect(normalizeLumenListBoxValue(undefined, true)).toEqual([])
    expect(normalizeLumenListBoxValue('a', true)).toEqual(['a'])
    expect(normalizeLumenListBoxValue(['a', 'b', 'a'], true)).toEqual(['a', 'b'])
    expect(normalizeLumenListBoxValue(['a', 'b'], false)).toEqual(['a'])
    expect(resolveLumenListBoxSelection(['a'], 'b', false)).toEqual(['b'])
    expect(resolveLumenListBoxSelection(['a'], 'a', false)).toEqual(['a'])
    expect(resolveLumenListBoxSelection(['a'], 'b', true)).toEqual(['a', 'b'])
    expect(resolveLumenListBoxSelection(['a', 'b'], 'a', true)).toEqual(['b'])
  })

  it('highlights the remembered, then the selected, then the first enabled option', () => {
    expect(resolveLumenListBoxActiveIndex(items, 3, new Set())).toBe(3)
    expect(resolveLumenListBoxActiveIndex(items, 2, new Set(['published']))).toBe(3)
    expect(resolveLumenListBoxActiveIndex(items, -1, new Set(['blocked']))).toBe(0)
    expect(
      resolveLumenListBoxActiveIndex(
        normalizeLumenListBoxOptions([{ disabled: true, label: 'A', value: 'a' }]),
        -1,
        new Set()
      )
    ).toBe(-1)
  })

  it('moves with wrapping, skips disabled options and selects with Space or Enter', () => {
    expect(resolveLumenListBoxKey('ArrowDown', 1, items)).toEqual({ index: 3, kind: 'move' })
    expect(resolveLumenListBoxKey('ArrowDown', 4, items)).toEqual({ index: 0, kind: 'move' })
    expect(resolveLumenListBoxKey('ArrowUp', 0, items)).toEqual({ index: 4, kind: 'move' })
    expect(resolveLumenListBoxKey('Home', 4, items)).toEqual({ index: 0, kind: 'move' })
    expect(resolveLumenListBoxKey('End', 0, items)).toEqual({ index: 4, kind: 'move' })
    expect(resolveLumenListBoxKey(' ', 3, items)).toEqual({ index: 3, kind: 'select' })
    expect(resolveLumenListBoxKey('Enter', 2, items)).toBeNull()
    expect(resolveLumenListBoxKey('a', 0, items)).toBeNull()
    expect(resolveLumenListBoxKey('ArrowDown', -1, [])).toBeNull()
  })

  it('jumps to the first enabled label that starts with the typed text', () => {
    expect(resolveLumenListBoxTypeahead(items, 're')).toBe(1)
    expect(resolveLumenListBoxTypeahead(items, 'B')).toBe(-1)
    expect(resolveLumenListBoxTypeahead(items, 'PUB')).toBe(3)
    expect(resolveLumenListBoxTypeahead(items, '')).toBe(-1)
  })

  it('handles adversarially long type-ahead text in linear time', () => {
    const long = 'a'.repeat(100_000)

    expect(resolveLumenListBoxTypeahead(items, long)).toBe(-1)
  })
})
