// Local pre-push browser suites (motion, interactions, visual and accessibility) share one
// production docs build when they test the same clean revision with the same build environment.
// The build lives in apps/docs/.astro/shared-docs/<key>, becomes read-only once complete, and is
// never reused for another key. CI, standalone suite runs and deployment builds leave
// LUMEN_SHARED_DOCS_OUT_DIR unset and keep building fresh output.
//
//   node scripts/shared-docs-build.mjs dir            Print the directory for this checkout, or exit 1
//                                                     when uncommitted changes make sharing unsafe.
//   node scripts/shared-docs-build.mjs ensure <dir>   Build <dir> once, or fail when the checkout no
//                                                     longer matches it.
import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  chmodSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync
} from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const sharedDocsParent = '.astro/shared-docs'

const directoryPattern = /^\.astro\/shared-docs\/[0-9a-f]{64}$/u
const markerName = '.lumen-shared-docs.json'
const lockName = '.lock'
const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const docsRoot = resolve(repositoryRoot, 'apps/docs')

export const isSharedDocsDirectory = value => typeof value === 'string' && directoryPattern.test(value)

/**
 * Returns the key of the docs build for these inputs, or null when the checkout has changes that
 * the commit tree does not record. Astro reads `PUBLIC_*` variables, `CI` and `apps/docs/.env*`.
 */
export function sharedDocsKey({ tree, status, env, runtime, envFiles }) {
  if (!/^[0-9a-f]{40}(?:[0-9a-f]{24})?$/u.test(tree) || status !== '') return null

  const publicEnv = Object.keys(env)
    .filter(name => name.startsWith('PUBLIC_'))
    .sort()
    .map(name => [name, env[name]])

  return createHash('sha256')
    .update(JSON.stringify({ version: 1, tree, ci: Boolean(env.CI), publicEnv, runtime, envFiles }))
    .digest('hex')
}

function readInputs(env) {
  const git = (...args) =>
    execFileSync('git', ['--no-optional-locks', ...args], {
      cwd: repositoryRoot,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe']
    })
  const envFiles = readdirSync(docsRoot, { withFileTypes: true })
    .filter(entry => entry.isFile() && entry.name.startsWith('.env'))
    .map(entry => [
      entry.name,
      createHash('sha256')
        .update(readFileSync(join(docsRoot, entry.name)))
        .digest('hex')
    ])
    .sort(([left], [right]) => left.localeCompare(right))

  return {
    tree: git('rev-parse', 'HEAD^{tree}').trim(),
    status: git('status', '--porcelain', '--untracked-files=all'),
    env,
    runtime: [process.version, process.platform, process.arch],
    envFiles
  }
}

const currentDirectory = env => {
  const key = sharedDocsKey(readInputs(env))

  return key ? `${sharedDocsParent}/${key}` : null
}

/** Sets a tree read-only, or writable again so it can be removed. Symbolic links are left alone. */
export function setTreeWritable(path, writable) {
  const stats = lstatSync(path, { throwIfNoEntry: false })

  if (!stats || stats.isSymbolicLink()) return

  if (!stats.isDirectory()) {
    chmodSync(path, writable ? 0o644 : 0o444)

    return
  }

  if (writable) chmodSync(path, 0o755)

  for (const name of readdirSync(path)) setTreeWritable(join(path, name), writable)

  if (!writable) chmodSync(path, 0o555)
}

export function removeTree(path) {
  setTreeWritable(path, true)
  rmSync(path, { force: true, recursive: true })
}

const isComplete = (path, key) => {
  try {
    return (
      statSync(join(path, 'index.html')).isFile() &&
      JSON.parse(readFileSync(join(path, markerName), 'utf8')).key === key
    )
  } catch {
    return false
  }
}

const sleep = milliseconds => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, milliseconds)

// A crashed build leaves its lock behind. Its owner's process ID tells the next build to take it.
const lockIsHeld = lock => {
  try {
    const owner = Number(readFileSync(lock, 'utf8'))

    if (!Number.isInteger(owner) || owner <= 0) return Date.now() - statSync(lock).mtimeMs < 60_000

    process.kill(owner, 0)

    return true
  } catch (error) {
    return error.code !== 'ESRCH'
  }
}

// Only one build may run at a time: the native preview step rewrites apps/docs/public.
function withLock(callback) {
  const lock = resolve(docsRoot, sharedDocsParent, lockName)

  mkdirSync(dirname(lock), { recursive: true })

  for (;;) {
    try {
      writeFileSync(lock, String(process.pid), { flag: 'wx' })
      break
    } catch (error) {
      if (error.code !== 'EEXIST') throw error

      if (lockIsHeld(lock)) sleep(2_000)
      else rmSync(lock, { force: true })
    }
  }

  try {
    return callback()
  } finally {
    rmSync(lock, { force: true })
  }
}

function build(outDir, env) {
  const run = (args, extra = {}) => {
    const result = spawnSync('pnpm', args, {
      cwd: repositoryRoot,
      env: { ...env, ...extra },
      stdio: ['ignore', 'inherit', 'inherit']
    })

    if (result.error) throw result.error

    if (result.status !== 0)
      throw new Error(`pnpm ${args.join(' ')} failed with ${result.signal ?? `exit status ${result.status}`}`)
  }

  // The union of what the motion, interactions, visual and accessibility suites prepare.
  run(['run', 'prepare:docs-browser'])
  run(['exec', 'turbo', 'run', 'build', '--filter=@santi020k/lumen-docs^...', '--concurrency=2'])
  run(['--filter', '@santi020k/lumen-docs', 'run', 'prepare:native-live-previews'])
  run(['--filter', '@santi020k/lumen-docs', 'exec', 'astro', 'build'], { LUMEN_DOCS_OUT_DIR: outDir })
}

export function ensureSharedDocs(directory, env = process.env) {
  if (!isSharedDocsDirectory(directory)) throw new Error(`Expected a shared docs directory, received: ${directory}`)

  const stale = () =>
    new Error(
      `The checkout or docs build environment no longer matches ${directory}. ` +
        'Commit the changes and rerun the step so it tests the current revision.'
    )

  if (currentDirectory(env) !== directory) throw stale()

  const key = directory.slice(sharedDocsParent.length + 1)
  const target = resolve(docsRoot, directory)

  if (isComplete(target, key)) return

  withLock(() => {
    if (isComplete(target, key)) return

    const parent = resolve(docsRoot, sharedDocsParent)

    // Builds of other revisions can never be served again.
    for (const name of readdirSync(parent)) {
      if (/^(?:\.build-)?[0-9a-f]{64}$/u.test(name)) removeTree(join(parent, name))
    }

    const temporary = `${sharedDocsParent}/.build-${key}`
    const temporaryPath = resolve(docsRoot, temporary)

    build(temporary, env)

    if (currentDirectory(env) !== directory) {
      removeTree(temporaryPath)

      throw stale()
    }

    writeFileSync(join(temporaryPath, markerName), `${JSON.stringify({ key })}\n`)
    setTreeWritable(temporaryPath, false)
    renameSync(temporaryPath, target)
  })
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [command, argument, ...rest] = process.argv.slice(2)

  try {
    if (command === 'dir' && argument === undefined) {
      const directory = currentDirectory(process.env)

      if (directory) process.stdout.write(`${directory}\n`)
      else {
        process.stderr.write('The checkout has uncommitted changes, so each docs suite builds its own preview.\n')
        process.exitCode = 1
      }
    } else if (command === 'ensure' && argument !== undefined && !rest.length) ensureSharedDocs(argument)
    else {
      process.stderr.write('Usage: node scripts/shared-docs-build.mjs dir | ensure <directory>\n')
      process.exitCode = 2
    }
  } catch (error) {
    process.stderr.write(`${error.message}\n`)
    process.exitCode = 1
  }
}
