// The docs publish the free Astro starter's live demo at /starters/astro, so they register its blog
// collection. The starter's own loader resolves its post folder, so this file only reuses it.
import { collections as starterCollections } from '../../../examples/astro-starter/src/content.config'

export const collections = { ...starterCollections }
