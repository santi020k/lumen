import registry from '../../../../registry/lumen.registry.json' with { type: 'json' }

import { toSlug } from '../../../docs/src/lib/routes.js'

const lumenDocsOrigin = 'https://lumen.santi020k.com'

/** The index of every component page on the Dots site. */
export const dotsComponentsPath = '/docs/components'

/** Read the registry at build time so the browser only needs each page's own data. */
export const dotsCatalog = registry.components
  .filter(({ name }) => /^Dot[A-Z]/u.test(name))
  .map(({ category, description, name }) => {
    const slug = toSlug(name)

    return {
      category,
      description,
      dotsPath: `${dotsComponentsPath}/${slug}`,
      lumenDocsHref: `${lumenDocsOrigin}/docs/components/${slug}`,
      name,
      slug
    }
  })
  .sort((left, right) => left.name.localeCompare(right.name, 'en'))

export type DotsCatalogEntry = (typeof dotsCatalog)[number]

/** Find a component by its exact name, or fail the build for a name the registry doesn't list. */
export const getDotsEntry = (name: string): DotsCatalogEntry => {
  const entry = dotsCatalog.find(item => item.name === name)

  if (!entry) throw new Error(`"${name}" is not a Dot component in the Lumen registry`)

  return entry
}

/** The components grouped by category. Categories and their components are sorted by name. */
export const dotsCatalogByCategory = (): { category: string; entries: DotsCatalogEntry[] }[] => {
  const groups = new Map<string, DotsCatalogEntry[]>()

  for (const entry of dotsCatalog) groups.set(entry.category, [...(groups.get(entry.category) ?? []), entry])

  return [...groups]
    .map(([category, entries]) => ({ category, entries }))
    .sort((left, right) => left.category.localeCompare(right.category, 'en'))
}

/** The page's position in the catalog and the components on either side, for reading in order. */
export const dotsNeighbors = (name: string) => {
  const index = dotsCatalog.indexOf(getDotsEntry(name))

  return {
    index,
    next: dotsCatalog[index + 1],
    previous: index > 0 ? dotsCatalog[index - 1] : undefined,
    total: dotsCatalog.length
  }
}
