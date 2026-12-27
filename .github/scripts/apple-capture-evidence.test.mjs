import assert from 'node:assert/strict'
import test from 'node:test'

import { createEvidence, parseTimings, shardPlan, summarize, validateEvidence } from './apple-capture-evidence.mjs'

const catalog = 'Badge\nButton\nCard\nIcon button\nSheet\nTour\nKanban board\nQR code\n'
const manifest = '{"schemaVersion":1,"captures":[]}\n'
const context = { revision: 'approved-commit', runId: '42', runAttempt: '2', productsDigest: 'a'.repeat(64) }
const timings = { products: 3, capture: 120, compare: 9, navigation: 40 }

const recordAll = (selection = '', overrides = {}) =>
  Array.from({ length: selection ? 2 : 4 }, (_, index) => {
    const { components } = shardPlan(catalog, index, selection)
    const screenshots = new Map(components.map(name => [name.toLowerCase().replaceAll(' ', '-'), 1000]))

    return createEvidence({
      catalog,
      manifest,
      index,
      selection,
      assigned: components,
      ...context,
      productsBytes: 5000,
      screenshots,
      darkScreenshots: screenshots,
      timings,
      ...overrides
    })
  })

const verify = (records, selection = '', overrides = {}) =>
  validateEvidence(records, { catalog, manifest, selection, ...context, ...overrides })

test('full, selected and navigation-only plans validate with timings and bytes', () => {
  const full = verify(recordAll())

  assert.deepEqual(
    full.map(record => record.mode),
    ['full', 'full', 'full', 'full']
  )

  assert.deepEqual(
    full.map(record => record.navigation),
    [true, true, false, false]
  )

  assert.equal(full[0].bytes.products, 5000)

  assert.equal(full[0].bytes.screenshots, full[0].components.length * 2000)

  assert.match(summarize(full), /\| 0 \| full \| \d+ \| 3 \| 120 \| 9 \| 40 \| \d+ \|/u)

  const selected = verify(recordAll('icon-button,tour'), 'icon-button,tour')

  assert.deepEqual(
    selected.map(record => record.components),
    [['Icon button'], ['Tour']]
  )

  const single = verify(recordAll('tour'), 'tour')

  assert.deepEqual(
    single.map(record => [record.mode, record.components, record.navigation]),
    [
      ['selected', ['Tour'], true],
      ['navigation-only', [], true]
    ]
  )
})

test('missing, duplicate, foreign or stale evidence fails closed', () => {
  const records = recordAll()

  assert.throws(() => verify(records.slice(1)), /Missing native capture group evidence: 0/u)

  assert.throws(() => verify([...records, records[2]]), /Duplicate native capture group: 2/u)

  assert.throws(() => verify([...records, { ...records[0], shard: 4 }]), /Unexpected/u)

  assert.throws(() => verify(records, '', { revision: 'other' }), /different revision/u)

  assert.throws(() => verify(records, '', { runAttempt: '3' }), /run or attempt/u)

  assert.throws(() => verify(records, '', { runId: '43' }), /run or attempt/u)

  assert.throws(() => verify(records, '', { productsDigest: 'b'.repeat(64) }), /different native products/u)

  assert.throws(() => verify(records, '', { productsDigest: '' }), /build digest/u)

  assert.throws(() => verify(records, '', { manifest: '{}' }), /baseline manifest/u)

  const swap = (index, change) =>
    records.map((record, position) => (position === index ? { ...record, ...change } : record))

  assert.throws(() => verify(swap(1, { components: records[1].components.slice(1) })), /different assignment/u)

  assert.throws(() => verify(swap(1, { navigation: false })), /navigation/u)

  assert.throws(() => verify(swap(0, { comparison: { ...records[0].comparison, tolerance: 0.2 } })), /tolerance/u)

  assert.throws(() => verify(swap(0, { comparison: { ...records[0].comparison, compared: 0 } })), /compare/u)

  assert.throws(() => verify(swap(2, { timings: { ...timings, compare: -1 } })), /timings/u)

  assert.throws(() => verify(swap(3, { bytes: { products: 1 } })), /byte counts/u)

  // A selected-mode record cannot stand in for a full catalog run, nor the reverse.
  assert.throws(() => verify(recordAll('icon-button,tour')), /different capture plan/u)

  assert.throws(() => verify(recordAll(), 'icon-button,tour'), /Unexpected/u)
})

test('recording requires the planned assignment, every screenshot and valid timings', () => {
  const { components } = shardPlan(catalog, 0, '')

  assert.throws(() => recordAll('', { assigned: components.slice(1) }), /different assignment/u)

  assert.throws(() => recordAll('', { darkScreenshots: new Map() }), /Missing native captures/u)
  assert.throws(() => recordAll('', { screenshots: new Map() }), /Missing native captures/u)

  assert.throws(() => recordAll('', { productsDigest: 'short' }), /build digest/u)

  assert.deepEqual(parseTimings('products=1\ncapture=2\ncapture=3\n'), {
    products: 1,
    capture: 5,
    compare: 0,
    navigation: 0
  })

  for (const line of ['unknown=1', 'capture=-1', 'capture=1.5', 'capture=1=2', 'capture='])
    assert.throws(() => parseTimings(line), /Invalid capture timing/u)
})
