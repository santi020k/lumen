import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

// `pnpm run validate` records the Git trees it passed on, so the pre-push hook can skip its slower
// affected checks for a tree that was just validated. Only a clean checkout is recorded: the hook
// cannot tell what an uncommitted or untracked file did to a run.

const keptTrees = 20

const git = (cwd, arguments_) =>
  execFileSync('git', arguments_, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()

const stampDirectory = cwd => join(git(cwd, ['rev-parse', '--show-toplevel']), 'node_modules', '.cache', 'lumen')

const paths = cwd => {
  const directory = stampDirectory(cwd)

  return { directory, record: join(directory, 'validated-trees'), start: join(directory, 'validation-start') }
}

const readLines = file => {
  try {
    return readFileSync(file, 'utf8').split('\n').filter(Boolean)
  } catch {
    return []
  }
}

/** The tree of HEAD when nothing is staged, modified or untracked; otherwise undefined. */
export const cleanTree = cwd => {
  if (git(cwd, ['status', '--porcelain=v1', '--untracked-files=all']) !== '') return

  return git(cwd, ['rev-parse', 'HEAD^{tree}'])
}

/** Remember the tree a validation starts from, or forget it when the checkout has local changes. */
export const beginValidation = cwd => {
  const { directory, start } = paths(cwd)
  const tree = cleanTree(cwd)

  rmSync(start, { force: true })

  if (!tree) return

  mkdirSync(directory, { recursive: true })

  writeFileSync(start, `${tree}\n`)

  return tree
}

/**
 * Record a passed validation. The checkout must still hold the tree the run started from: an edit
 * made while the checks ran may not have been checked.
 */
export const recordValidation = cwd => {
  const { record, start } = paths(cwd)
  const [started] = readLines(start)

  rmSync(start, { force: true })

  const tree = cleanTree(cwd)

  if (!started || tree !== started) return

  const trees = [...readLines(record).filter(line => line !== tree), tree].slice(-keptTrees)

  writeFileSync(record, `${trees.join('\n')}\n`)

  return tree
}

/** Whether the clean checkout holds a tree that `pnpm run validate` passed on. */
export const isValidated = cwd => {
  const tree = cleanTree(cwd)

  return tree !== undefined && readLines(paths(cwd).record).includes(tree)
}
