import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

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

  if (selection) {
    const slugs = selection.split(',')
    const selected = components.filter(component => slugs.includes(component.toLowerCase().replaceAll(' ', '-')))
    if (selected.length !== slugs.length || count !== 2) throw new Error('Invalid native capture selection')
    return selected.filter((_, position) => position % count === index)
  }

  // Group 1 also boots an iPad. In 27 runs it took 614 minutes vs 437–444 for each
  // other group. Move every fourth assignment from that group across the other three.
  return components.filter((_, position) => {
    const group = count === 4 && position % 16 === 1 ? [0, 2, 3][Math.floor(position / 16) % 3] : position % count
    return group === index
  })
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const catalog = await readFile(
    new URL('../../apps/playground-apple/scripts/component-capture-catalog.generated.txt', import.meta.url),
    'utf8'
  )

  process.stdout.write(
    `${captureShard(catalog, Number(process.argv[2]), Number(process.argv[3]), process.env.COMPONENTS).join('\n')}\n`
  )
}
