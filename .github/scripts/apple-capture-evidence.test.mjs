import assert from 'node:assert/strict'
import test from 'node:test'

import {
  createEvidence,
  parseTimings,
  pinEvidence,
  shardPlan,
  summarize,
  validateEvidence
} from './apple-capture-evidence.mjs'

// Enough entries that the iPad group still receives full-catalog assignments after its head start.
const fixtures = Array.from({ length: 56 }, (_, index) => `Fixture ${index + 1}`)
const catalog = `${['Badge', 'Button', 'Card', 'Icon button', 'Sheet', 'Tour', 'Kanban board', 'QR code', ...fixtures].join('\n')}\n`
const large = fixtures
  .slice(0, 20)
  .map(name => name.toLowerCase().replaceAll(' ', '-'))
  .join(',')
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

const pinsFor = (records, ids = records.map((_, index) => String(101 + index))) =>
  Object.fromEntries(records.map((record, index) => [`evidence-${index}`, `${record.runAttempt}:${ids[index]}`]))

const verify = (records, selection = '', overrides = {}) =>
  validateEvidence(records, {
    catalog,
    manifest,
    selection,
    ...context,
    pins: pinsFor(Array.from({ length: selection ? 2 : 4 }, () => ({ runAttempt: context.runAttempt }))),
    ...overrides
  })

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

  assert.ok(full.every(record => record.components.length > 0))

  assert.ok(full[1].components.length < full[0].components.length)

  // A small selection stays on the iPhone group; the iPad group only opens Components.
  for (const [selection, components] of [
    ['icon-button,tour', ['Icon button', 'Tour']],
    ['tour', ['Tour']]
  ])
    assert.deepEqual(
      verify(recordAll(selection), selection).map(record => [record.mode, record.components, record.navigation]),
      [
        ['selected', components, true],
        ['navigation-only', [], true]
      ]
    )

  const selected = verify(recordAll(large), large)

  assert.deepEqual(
    selected.map(record => record.mode),
    ['selected', 'selected']
  )

  assert.deepEqual(selected.flatMap(record => record.components).toSorted(), fixtures.slice(0, 20).toSorted())

  assert.ok(selected[1].components.length > 0 && selected[1].components.length < selected[0].components.length)

  // A navigation-only group cannot omit its Components check or claim captures.
  const focused = recordAll('tour')

  assert.throws(() => verify([focused[0], { ...focused[1], navigation: false }], 'tour'), /navigation/u)

  assert.throws(() => verify([focused[0], { ...focused[1], mode: 'selected' }], 'tour'), /different capture plan/u)
})

test('missing, duplicate, foreign or stale evidence fails closed', () => {
  const records = recordAll()

  assert.throws(() => verify(records.slice(1)), /Missing native capture group evidence: 0/u)

  assert.throws(() => verify([...records, records[2]]), /Duplicate native capture group: 2/u)

  assert.throws(() => verify([...records, { ...records[0], shard: 4 }]), /Unexpected/u)

  assert.throws(() => verify(records, '', { revision: 'other' }), /different revision/u)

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

test('a partial rerun keeps earlier groups and pins the rerun group to its latest attempt', () => {
  // Attempt 1 passed groups 0, 1 and 3; attempt 2 reran only group 2.
  const first = recordAll('', { runAttempt: '1' })
  const records = first.map((record, index) => (index === 2 ? recordAll()[2] : record))
  const pins = pinsFor(records)

  assert.deepEqual(
    verify(records, '', { pins }).map(record => record.runAttempt),
    ['1', '1', '2', '1']
  )

  assert.deepEqual(
    pinEvidence(pins, '', '2').map(pin => pin.artifactId),
    ['101', '102', '103', '104']
  )

  // Every group still needs the same build, revision, plan and full coverage.
  assert.throws(
    () =>
      verify(
        records.map((record, index) => (index === 2 ? { ...record, productsDigest: 'b'.repeat(64) } : record)),
        '',
        { pins }
      ),
    /different native products/u
  )

  assert.throws(
    () =>
      verify(
        records.map((record, index) => (index === 1 ? { ...record, revision: 'other' } : record)),
        '',
        { pins }
      ),
    /different revision/u
  )

  assert.throws(() => verify(records.slice(0, 3), '', { pins }), /Missing native capture group evidence: 3/u)
})

test('pins reject missing, stale, future, shared or unexpected evidence', () => {
  const records = recordAll('', { runAttempt: '1' })
  const pins = pinsFor(records)

  // A stale earlier success cannot stand in for the group's later pinned attempt.
  assert.throws(() => verify(records, '', { pins: { ...pins, 'evidence-2': '2:103' } }), /run or attempt/u)

  assert.throws(() => verify(recordAll(), '', { pins }), /run or attempt/u)

  assert.throws(() => verify(records, '', { pins: { ...pins, 'evidence-0': '3:101' } }), /later attempt/u)

  const withoutOne = Object.fromEntries(Object.entries(pins).filter(([key]) => key !== 'evidence-1'))
  assert.throws(() => verify(records, '', { pins: withoutOne }), /Missing native capture group pin: 1/u)

  for (const value of ['', '1', '0:101', '1:0', '1:abc', '1:101:2', ' 1:101', 1])
    assert.throws(() => verify(records, '', { pins: { ...pins, 'evidence-3': value } }), /pin: 3/u)

  assert.throws(() => verify(records, '', { pins: { ...pins, 'evidence-3': '1:101' } }), /share an evidence artifact/u)

  assert.throws(
    () => verify(records, '', { pins: { ...pins, 'evidence-4': '1:105' } }),
    /Unexpected native capture evidence pins/u
  )

  for (const value of [null, undefined, [], '1:101'])
    assert.throws(() => verify(records, '', { pins: value }), /evidence pins/u)

  assert.throws(() => pinEvidence(pins, '', ''), /current run attempt/u)

  // A focused run pins only its two groups.
  assert.throws(
    () => pinEvidence(pins, 'icon-button,tour', '1'),
    /Unexpected native capture evidence pins: evidence-2/u
  )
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
