import { execFileSync } from 'node:child_process'
import { lstatSync } from 'node:fs'
import { delimiter, isAbsolute, join } from 'node:path'

// Linked worktrees keep the same common directory after a task folder is removed.
// Keep disposable results separate from validation start markers and release approvals.
export function sharedCacheDirectory(cwd) {
  try {
    const directory = execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore']
    }).trimEnd()
    if (!isAbsolute(directory)) return
    const root = join(directory, 'lumen')
    const cache = join(root, 'cache')
    for (const path of [root, cache]) {
      const entry = lstatSync(path, { throwIfNoEntry: false })
      if (entry && !entry.isDirectory()) return
    }
    return cache
  } catch {
    // A missing repository or inaccessible cache must fall back to live checks.
  }
}

// Plain relative segments, never `.` or `..`, ending in `node_modules/.bin`, as pnpm prepends for the workspace.
const workspaceBin = /^(?:(?!\.{1,2}\/)[\w.@+-]+\/)*node_modules\/\.bin$/u

/**
 * PATH with this worktree's own `node_modules/.bin` entries named relative to it, so linked worktrees
 * with the same installation share a key. Every other entry stays exact, including another checkout's.
 */
export function portablePath(root, value) {
  if (typeof value !== 'string') return value
  return value
    .split(delimiter)
    .map(entry => {
      const inside = entry.startsWith(`${root}/`) ? entry.slice(root.length + 1) : ''
      return workspaceBin.test(inside) ? `<worktree>/${inside}` : entry
    })
    .join(delimiter)
}
