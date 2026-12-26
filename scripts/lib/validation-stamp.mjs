import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

// `pnpm run validate` records the Git trees it passed on, so the pre-push hook can reuse
// workspace validation for a tree that was just validated. Only a clean checkout is recorded: the hook
// cannot tell what an uncommitted or untracked file did to a run.
//
// The record lives in the shared Git directory, so every worktree of the repository can reuse it: a task
// validated in its own worktree and fast-forwarded into the release branch has the same tree there. Each
// entry also names the runtime it passed on, so a different Node.js, platform or LUMEN_* setting runs
// validation again. The start marker stays per worktree, because each worktree runs its own validation.

const keptTrees = 20

const git = (cwd, arguments_) =>
  execFileSync('git', arguments_, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()

const gitPath = (cwd, option) => git(cwd, ['rev-parse', '--path-format=absolute', option])

const paths = cwd => {
  const shared = join(gitPath(cwd, '--git-common-dir'), 'lumen', 'validated-entries')
  const local = join(gitPath(cwd, '--git-dir'), 'lumen')

  return { shared, local, start: join(local, 'validation-start') }
}

const readLines = file => {
  try {
    return readFileSync(file, 'utf8').split('\n').filter(Boolean)
  } catch {
    return []
  }
}

// Replace the file in one step, so a concurrent reader never sees a partial record.
const writeAtomically = (file, content) => {
  const temporary = `${file}.${process.pid}.tmp`

  writeFileSync(temporary, content)

  renameSync(temporary, file)
}

// Each pass replaces only its own entry. Concurrent worktrees never rewrite a shared list.
const entryPath = (shared, tree, env) => join(shared, `${tree}-${runtimeKey(env)}`)

const pruneEntries = shared => {
  const entries = readdirSync(shared)
    .filter(name => /^(?:[a-f0-9]{40}|[a-f0-9]{64})-[a-f0-9]{64}$/u.test(name))
    .map(name => join(shared, name))

  if (entries.length <= keptTrees) return

  const oldest = entries
    .map(file => ({ file, time: statSync(file, { throwIfNoEntry: false })?.mtimeMs ?? 0 }))
    .sort((a, b) => a.time - b.time)
    .slice(0, -keptTrees)

  for (const { file, time } of oldest) {
    // Another writer may have refreshed or removed this entry since the listing.
    if (statSync(file, { throwIfNoEntry: false })?.mtimeMs === time) rmSync(file, { force: true })
  }
}

/** What a validation result depends on besides the tree: the Node.js runtime and Lumen settings. */
export const runtimeKey = (env = process.env) => {
  const settings = Object.keys(env)
    .filter(
      name => name.startsWith('LUMEN_') || name.startsWith('PLAYWRIGHT_') || name === 'CI' || name === 'NODE_OPTIONS'
    )
    .sort()
    .map(name => [name, env[name]])

  return createHash('sha256')
    .update(JSON.stringify([process.version, process.platform, process.arch, settings]))
    .digest('hex')
}

/** The tree of HEAD when nothing is staged, modified or untracked; otherwise undefined. */
export const cleanTree = cwd => {
  if (git(cwd, ['status', '--porcelain=v1', '--untracked-files=all']) !== '') return

  return git(cwd, ['rev-parse', 'HEAD^{tree}'])
}

/** Remember the tree a validation starts from, or forget it when the checkout has local changes. */
export const beginValidation = (cwd, env = process.env) => {
  const { local, start } = paths(cwd)
  const tree = cleanTree(cwd)

  rmSync(start, { force: true })

  if (!tree) return

  mkdirSync(local, { recursive: true })

  writeFileSync(start, `${tree} ${runtimeKey(env)}\n`)

  return tree
}

/**
 * Record a pass only if the clean tree and runtime still match the start of the run.
 */
export const recordValidation = (cwd, env = process.env) => {
  const { shared, start } = paths(cwd)
  const [started] = readLines(start)

  rmSync(start, { force: true })

  const tree = cleanTree(cwd)

  if (!started || !tree) return

  const entry = `${tree} ${runtimeKey(env)}`

  if (entry !== started) return

  mkdirSync(shared, { recursive: true })

  writeAtomically(entryPath(shared, tree, env), `${entry}\n`)

  pruneEntries(shared)

  return tree
}

/** Whether the clean checkout holds a tree that `pnpm run validate` passed on with this runtime. */
export const isValidated = (cwd, env = process.env) => {
  const tree = cleanTree(cwd)

  return tree !== undefined && readLines(entryPath(paths(cwd).shared, tree, env)).includes(`${tree} ${runtimeKey(env)}`)
}
