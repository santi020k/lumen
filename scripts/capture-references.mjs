import { isDeepStrictEqual } from 'node:util'

const manifest = 'apps/docs/src/data/native-component-captures.json'

export function referenceSlugs(paths, catalog, before, after, platform = 'apple') {
  const known = new Set(catalog.trim().toLowerCase().replaceAll(' ', '-').split(/\r?\n/u))
  const prefix = `apps/docs/public/native-components/${platform}/`
  const selected = new Set()
  if (!paths.length) return ''
  for (const path of paths) {
    if (path === manifest) continue
    if (!path.startsWith(prefix)) return ''
    const name = /^([a-z0-9-]+)\.webp$/u.exec(path.slice(prefix.length))?.[1]
    const slug = name?.endsWith('-dark') && !known.has(name) ? name.slice(0, -'-dark'.length) : name
    if (!slug || !known.has(slug)) return ''
    selected.add(slug)
  }
  if (!selected.size) return ''
  if (paths.includes(manifest)) {
    if (!before || !after) return ''
    // A metadata update may accompany the images. Any other catalog change needs full coverage.
    const unrelated = data => ({
      ...data,
      captures: data.captures.filter(entry => entry.platform !== platform || !selected.has(entry.slug))
    })
    if (!isDeepStrictEqual(unrelated(before), unrelated(after))) return ''
    for (const slug of selected) {
      const entries = data => data.captures.filter(entry => entry.platform === platform && entry.slug === slug)
      if (entries(before).length !== 1 || entries(after).length !== 1) return ''
    }
  }
  return [...selected].sort().join(',')
}
