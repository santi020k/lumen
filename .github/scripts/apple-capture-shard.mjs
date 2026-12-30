import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

// Group 1 also creates and boots an iPad for the Components navigation check. With equal
// assignments it took 614 minutes over 27 runs, against 437–444 for each other group: about
// 6.4 extra minutes a run, which is at least 16 component captures. Group 0 runs the same check
// on its already booted iPhone, which measured no slower than the capture-only groups.
export const NAVIGATION_COST = Object.freeze([0, 16])

// Full runs on PR #158 spent 574–818 seconds on iPad navigation and 84–108 on iPhone.
// A light/dark pair usually takes 30–40 seconds. Each XCTest case starts two test
// runners, one per appearance. Give these slower cases separate groups first.
const fullNavigation = [2, 20]
const interactions = new Set(['Tour', 'Kanban board', 'Kanban column'])

const balance = (components, count, focused) => {
  const navigation = focused ? NAVIGATION_COST : fullNavigation
  const loads = Array.from({ length: count }, (_, index) => navigation[index] ?? 0)
  const plan = components.map((name, index) => ({ index, cost: !focused && interactions.has(name) ? 4 : 1 }))
  const groups = []

  // Only assignment order changes. Each group still executes in canonical catalog order.
  for (const { index, cost } of plan.toSorted((a, b) => b.cost - a.cost || a.index - b.index)) {
    const group = loads.indexOf(Math.min(...loads))
    loads[group] += cost
    groups[index] = group
  }
  return groups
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
  const groups = balance(planned, count, Boolean(selection))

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
