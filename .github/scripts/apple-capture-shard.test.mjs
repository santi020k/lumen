import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

import { captureShard, NAVIGATION_COST } from './apple-capture-shard.mjs'

test('capture groups cover the canonical catalog exactly once, including Tour', async () => {
  const catalog = await readFile(
    new URL('../../apps/playground-apple/scripts/component-capture-catalog.generated.txt', import.meta.url),
    'utf8'
  )
  const components = catalog.trim().split('\n')
  const groups = Array.from({ length: 4 }, (_, index) => captureShard(catalog, index, 4))
  const combined = groups.flat()

  assert.equal(combined.length, components.length)

  assert.equal(new Set(combined).size, components.length)

  assert.deepEqual(combined.toSorted(), components.toSorted())

  assert.equal(combined.filter(component => component === 'Tour').length, 1)

  const interactions = ['Tour', 'Kanban board', 'Kanban column']
  const navigation = [2, 20, 0, 0]
  const loads = groups.map((group, index) => {
    assert.deepEqual(
      group,
      components.filter(name => group.includes(name))
    )
    const cases = group.filter(name => interactions.includes(name))
    assert.ok(cases.length <= 1)
    if (index === 1) assert.equal(cases.length, 0)
    return navigation[index] + group.length + 3 * cases.length
  })
  assert.ok(Math.max(...loads) - Math.min(...loads) <= 1)
  assert.throws(() => captureShard(catalog, 0, 2, 'unknown'))
})

test('focused capture groups balance the iPad navigation check', async () => {
  const catalog = await readFile(
    new URL('../../apps/playground-apple/scripts/component-capture-catalog.generated.txt', import.meta.url),
    'utf8'
  )
  const components = catalog.trim().split('\n')
  const slugs = names => names.map(name => name.toLowerCase().replaceAll(' ', '-')).join(',')

  // A small selection stays on the iPhone group, so group 1 only opens Components on the iPad.
  assert.deepEqual(captureShard(catalog, 0, 2, 'icon-button,tour'), ['Icon button', 'Tour'])
  assert.deepEqual(captureShard(catalog, 1, 2, 'icon-button,tour'), [])

  const small = components.slice(0, NAVIGATION_COST[1])
  assert.deepEqual(captureShard(catalog, 0, 2, slugs(small)), small)
  assert.deepEqual(captureShard(catalog, 1, 2, slugs(small)), [])

  // Larger selections split once the iPhone group has caught up with the head start.
  const wide = components.slice(0, 40)
  const groups = [0, 1].map(index => captureShard(catalog, index, 2, slugs(wide)))
  assert.deepEqual(groups.flat().toSorted(), wide.toSorted())
  assert.ok(groups[1].length > 0)
  assert.ok(Math.abs(groups[1].length + NAVIGATION_COST[1] - groups[0].length) <= 1)

  // Selection order in the input never changes the plan.
  assert.deepEqual(captureShard(catalog, 1, 2, slugs(wide.toReversed())), groups[1])
})

test('invalid groups and incomplete or duplicate catalogs fail closed', () => {
  for (const [index, count] of [
    [-1, 4],
    [4, 4],
    [0.5, 4],
    [0, 0],
    [0, Number.NaN],
    [0, 5]
  ])
    assert.throws(() => captureShard('Theme\nText\nTour\nIcon', index, count))

  for (const catalog of ['', 'Theme\nTheme', 'Theme\n\nTour', 'Theme\n Tour'])
    assert.throws(() => captureShard(catalog, 0, 1))

  assert.deepEqual(captureShard('Theme\r\nTour\r\n', 0, 1), ['Theme', 'Tour'])
})
