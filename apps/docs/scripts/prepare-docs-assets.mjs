import { cp, rm } from 'node:fs/promises'
import { resolve } from 'node:path'

// Turbo runs dependencies even on a build hit. Restore these large, unchanged
// public assets from Git instead of transferring them with every page revision.
const root = resolve(import.meta.dirname, '..')
const dist = resolve(root, 'dist')

if (resolve(root, process.env.LUMEN_DOCS_OUT_DIR ?? 'dist') === dist) {
  for (const directory of ['native-components', 'launch']) {
    const target = resolve(dist, directory)
    await rm(target, { recursive: true, force: true })
    await cp(resolve(root, 'public', directory), target, { recursive: true })
  }
}
