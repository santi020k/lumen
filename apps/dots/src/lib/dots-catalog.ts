import registry from '../../../../registry/lumen.registry.json' with { type: 'json' }

const lumenDocsOrigin = 'https://lumen.santi020k.com'

// Keep the path segment consistent with Lumen's component pages.
const toSlug = (name: string) => name.replaceAll(/([a-z0-9])([A-Z])/gu, '$1-$2').toLowerCase()

/** Read the registry at build time so the browser only needs each page's own data. */
export const dotsCatalog = registry.components
  .filter(({ name }) => /^Dot[A-Z]/u.test(name))
  .map(({ category, description, name }) => {
    const slug = toSlug(name)

    return {
      category,
      description,
      dotsPath: `/components/${slug}`,
      lumenDocsHref: `${lumenDocsOrigin}/docs/components/${slug}`,
      name,
      slug
    }
  })
  .sort((left, right) => left.name.localeCompare(right.name, 'en'))

export type DotsCatalogEntry = (typeof dotsCatalog)[number]
