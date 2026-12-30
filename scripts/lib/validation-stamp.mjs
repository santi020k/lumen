import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { release } from 'node:os'
import { join } from 'node:path'
import { portablePath, sharedCacheDirectory } from './shared-cache.mjs'

// `pnpm run validate` records the Git trees it passed on, so the pre-push hook can reuse
// workspace validation for a tree that was just validated. Only a clean checkout is recorded: the hook
// cannot tell what an uncommitted or untracked file did to a run.
//
// The record lives in the shared Git directory, so every worktree of the repository can reuse it: a task
// validated in its own worktree and fast-forwarded into the release branch has the same tree there. Each
// entry also names the runtime it passed on, so a different Node.js, platform or LUMEN_* setting runs
// validation again. The start marker stays per worktree, because each worktree runs its own validation.
// The source-check and pre-push step passes are shared too. They outlive a complete validation and are
// reused only while their inputs, runtime and installation match.

const keptTrees = 20

const git = (cwd, arguments_) =>
  execFileSync('git', arguments_, {
    cwd,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'ignore']
  }).trim()

const gitPath = (cwd, option) => git(cwd, ['rev-parse', '--path-format=absolute', option])

const sharedDirectory = cwd => join(gitPath(cwd, '--git-common-dir'), 'lumen')

const paths = cwd => {
  const shared = join(sharedDirectory(cwd), 'validated-entries')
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
const entryPath = (shared, tree, key) => join(shared, `${tree}-${key}`)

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
      name =>
        /^(?:LUMEN_|PLAYWRIGHT_|PUBLIC_|ASTRO_|KNIP_|TSC_|VITE)/u.test(name) ||
        ['CI', 'NODE_OPTIONS', 'NODE_ENV', 'QUALITY_TASK_RUNTIME'].includes(name)
    )
    .sort()
    .map(name => [name, env[name]])

  return createHash('sha256')
    .update(JSON.stringify([process.version, process.platform, process.arch, release(), settings]))
    .digest('hex')
}

const fileDigest = path => createHash('sha256').update(readFileSync(path)).digest('hex')

const environmentFile = /(?:^|\/)\.env(?:\.[^/]*)?$/u

// Ignored settings files are invisible to `git status`, but Vite and Astro read them.
const ignoredEnvironmentFiles = cwd =>
  git(cwd, ['ls-files', '-z', '--others', '--ignored', '--exclude-standard', '--directory'])
    .split('\0')
    .filter(file => environmentFile.test(file))
    .sort()
    .map(file => [file, fileDigest(join(cwd, file))])

// pnpm writes `.modules.yaml` as JSON and refreshes its top-level `prunedAt` timestamp on otherwise
// identical installs. Keep every other field, including `layoutVersion` and `pendingBuilds`.
// Legacy YAML content keeps the raw content hash.
const installationDigest = file => {
  const content = readFileSync(file)
  let decoded

  try {
    decoded = JSON.parse(content.toString('utf8'))
  } catch {
    decoded = undefined
  }

  if (!decoded || typeof decoded !== 'object' || Array.isArray(decoded))
    return createHash('sha256').update(content).digest('hex')

  return createHash('sha256')
    .update(JSON.stringify(['json', { ...decoded, prunedAt: undefined }]))
    .digest('hex')
}

// The shared stamp excludes worktree-specific PATH entries. Installation metadata
// and local settings must match even when two worktrees contain identical sources.
export function workspaceKey(cwd, env) {
  try {
    const file = join(cwd, 'node_modules', '.modules.yaml')
    const installed = statSync(file, { throwIfNoEntry: false }) ? installationDigest(file) : null
    if (!installed && statSync(join(cwd, 'pnpm-lock.yaml'), { throwIfNoEntry: false })) return
    return createHash('sha256')
      .update(JSON.stringify([runtimeKey(env), installed, ignoredEnvironmentFiles(cwd)]))
      .digest('hex')
  } catch {
    // Unreadable files require fresh checks.
  }
}

const toolSettings = ['LANG', 'LC_ALL', 'TZ']

/** Extra inputs for checks that may reuse passes across worktrees: tools, PATH and tool settings. */
export function toolRuntime(cwd, env) {
  if (!statSync(join(cwd, 'node_modules', '.modules.yaml'), { throwIfNoEntry: false })?.isFile()) return

  const pnpm = execFileSync('pnpm', ['--version'], {
    cwd,
    encoding: 'utf8',
    env,
    stdio: ['ignore', 'pipe', 'ignore']
  }).trim()

  const settings = Object.keys(env)
    .filter(name => name.startsWith('TURBO_') || toolSettings.includes(name))
    .sort()
    .map(name => [name, env[name]])

  return [process.execPath, pnpm, portablePath(git(cwd, ['rev-parse', '--show-toplevel']), env.PATH), settings]
}

/** The tree of HEAD when nothing is staged, modified or untracked; otherwise undefined. */
export const cleanTree = cwd => {
  if (git(cwd, ['status', '--porcelain=v1', '--untracked-files=all', '--ignore-submodules=none'])) return
  // A hidden edit cannot qualify for a partial pass or a complete validation stamp.
  if (
    git(cwd, ['ls-files', '-v', '-z', '--', ':/'])
      .split('\0')
      .some(entry => entry && !entry.startsWith('H '))
  )
    return

  return git(cwd, ['rev-parse', 'HEAD^{tree}'])
}

/** Remember the tree a validation starts from, or forget it when the checkout has local changes. */
export const beginValidation = (cwd, env = process.env) => {
  const { local, start } = paths(cwd)
  const tree = cleanTree(cwd)

  rmSync(start, { force: true })

  if (!tree) return
  const key = workspaceKey(cwd, env)
  if (!key) return

  mkdirSync(local, { recursive: true })

  writeFileSync(start, `${tree} ${key}\n`)

  return tree
}

/**
 * Record a pass only if the clean tree and runtime still match the start of the run.
 */
export const recordValidation = (cwd, env = process.env) => {
  const { shared, start } = paths(cwd)
  const [started] = readLines(start)

  // Keep the independently keyed source checks for the next validation.
  rmSync(start, { force: true })

  const tree = cleanTree(cwd)

  if (!started || !tree) return

  const key = workspaceKey(cwd, env)
  if (!key) return
  const entry = `${tree} ${key}`

  if (entry !== started) return

  mkdirSync(shared, { recursive: true })

  writeAtomically(entryPath(shared, tree, key), `${entry}\n`)

  pruneEntries(shared)

  return tree
}

/** The tree and runtime the current validation started from, and when, or undefined without a marker. */
export const validationStart = cwd => {
  const { start } = paths(cwd)
  const [entry] = readLines(start)
  const time = statSync(start, { throwIfNoEntry: false })?.mtimeMs

  return entry && time !== undefined ? { entry, time } : undefined
}

/**
 * Where `scripts/validation-source-checks.mjs` keeps its source-check passes, shared by every worktree.
 * Each pass names its inputs, runtime and installation, and each worktree still needs its own start marker.
 */
export const sourceChecksDirectory = cwd => join(sharedCacheDirectory(cwd), 'validation-source-checks')

/** Where `scripts/lib/push-retry.mjs` keeps pre-push step passes, shared by every worktree. */
export const pushChecksDirectory = cwd => join(sharedCacheDirectory(cwd), 'pre-push')

/** Forget every source-check pass of every worktree, so the next validation runs every source check. */
export const clearSourceChecks = cwd => rmSync(sourceChecksDirectory(cwd), { force: true, recursive: true })

/** Whether the clean checkout holds a tree that `pnpm run validate` passed on with this runtime. */
export const isValidated = (cwd, env = process.env) => {
  const tree = cleanTree(cwd)

  if (!tree) return false
  const { shared, start } = paths(cwd)
  const key = workspaceKey(cwd, env)
  if (!key) return false
  const entry = `${tree} ${key}`
  // An earlier full pass must not mask a newer interrupted run in this checkout.
  return !readLines(start).includes(entry) && readLines(entryPath(shared, tree, key)).includes(entry)
}
