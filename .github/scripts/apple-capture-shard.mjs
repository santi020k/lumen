import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

// Group 1 also creates and boots an iPad for the Components navigation check. With equal
// assignments it took 614 minutes over 27 runs, against 437–444 for each other group: about
// 6.4 extra minutes a run, which is at least 16 component captures. Group 0 runs the same check
// on its already booted iPhone, which measured no slower than the capture-only groups.
export const NAVIGATION_COST = Object.freeze([0, 16])

/**
 * Assigns each catalog entry, in catalog order, to the group with the lowest planned load,
 * counting navigation as a head start. Ties go to the lower group, so the plan is stable.
 */
const balance = (components, count) => {
  const loads = Array.from({ length: count }, (_, index) => NAVIGATION_COST[index] ?? 0)

  return components.map(() => {
    const group = loads.indexOf(Math.min(...loads))
    loads[group] += 1
    return group
  })
}

export const captureShard = (catalog, index, count, selection = '') => {
  if (!Number.isSafeInteger(count) || count < 1 || !Number.isSafeInteger(index) || index < 0 || index >= count)
    throw new Error('Invalid native capture group')

  const components = catalog.trim().split(/\r?\n/u)

  if (
    components.some(component => !component.trim() || component !== component.trim()) ||
    new Set(components).size !== components.length ||
    components.length < count
  )
    throw new Error('Invalid native capture catalog')

  let planned = components

  if (selection) {
    const slugs = selection.split(',')
    planned = components.filter(component => slugs.includes(component.toLowerCase().replaceAll(' ', '-')))
    if (planned.length !== slugs.length || count !== 2) throw new Error('Invalid native capture selection')
  }

  // A small selection can leave group 1 with only the iPad navigation check.
  const groups = balance(planned, count)

  return planned.filter((_, position) => groups[position] === index)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const catalog = await readFile(
    new URL('../../apps/playground-apple/scripts/component-capture-catalog.generated.txt', import.meta.url),
    'utf8'
  )
  const assigned = captureShard(catalog, Number(process.argv[2]), Number(process.argv[3]), process.env.COMPONENTS)

  // An empty group prints nothing, so callers can test for a navigation-only plan.
  process.stdout.write(assigned.map(component => `${component}\n`).join(''))
}
