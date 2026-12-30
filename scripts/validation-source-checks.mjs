// Runs the expensive source-only checks of `validate:repo`, in order and one at a time.
//
// A later `pnpm run validate` in any worktree of the repository can reuse passes from an earlier attempt,
// whether that attempt failed, was interrupted or completed. Reuse needs all of these:
// - the run is inside `pnpm run validate` (VALIDATION_ROOT_PAWL_CHECKED=1), outside CI and manual Quality steps;
// - its start marker names this clean tree and runtime and was written less than four hours ago;
// - nothing is modified, staged, untracked or hidden by index flags;
// - the step's inputs, the runtime and the step match a recorded pass with a valid past time.
// A step's inputs are every tracked file except the few listed in `sourceExclusions`, which that step
// never reads. Any other commit, days later or in another worktree, can reuse a matching pass. A failing
// check removes its own pass before it runs and never records one.
// The records live in the shared Git directory. Everything else in validation always runs fresh.
import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { constants } from 'node:os'
import { pathToFileURL } from 'node:url'

import { cachedCheck, inputs } from './lib/parallel-hooks.mjs'
import {
  cleanTree,
  sourceChecksDirectory,
  toolRuntime,
  validationStart,
  workspaceKey
} from './lib/validation-stamp.mjs'

/** The package scripts this runner replaces in `validate:repo`, in their required order. */
export const sourceChecks = Object.freeze(['typecheck', 'test:validate', 'lint', 'lint:astro', 'lint:knip'])

/**
 * How long the start marker of the active validation stays valid. It guards only that this run is a fresh,
 * stamped validation. Earlier passes themselves do not expire.
 */
export const startWindow = 4 * 60 * 60 * 1000

const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex')

const git = (cwd, args) =>
  execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'ignore']
  })

// The advisory release readiness workflow, its policy files and its runbook. Only root node:test suites,
// which run outside these steps, read them. Knip's GitHub Actions plugin reads the workflow, and the
// root lint pass reads all four, so those steps keep them keyed.
const readinessWorkflow = '.github/workflows/release-readiness.yml'
const readinessText = ['docs/release-readiness.md', 'quality-readiness.json', 'scripts/ci-retries.json']

// check:pawl runs on tracked root files before these five checks. These contributor guides
// are outside the app and package lint scopes and are not consumed by the docs or MCP builds.
const contributorGuides = new Set([
  'CONTRIBUTING.md',
  'SECURITY.md',
  'docs/playgrounds.md',
  'docs/continuous-validation.md'
])

// Swift and Kotlin implementation files, by ASCII path. TypeScript, Astro, Pawl and Knip never read these
// languages. Resources, manifests, Gradle scripts and docs beside them stay keyed. Vitest suites read them.
const swiftSource = /^packages\/swift\/(?:Sources|Tests)\/[\w.@+/-]+\.swift$/u
const composeSource = /^packages\/compose\/(?:[\w.@+-]+\/)?src\/[\w.@+/-]+\.kt$/u
const nativeSource = path =>
  (swiftSource.test(path) || composeSource.test(path)) && path.split('/').every(part => part !== '.' && part !== '..')

/** The exact files each source check never reads, and whether its native implementation files are omitted. */
export const sourceExclusions = Object.freeze({
  typecheck: { files: [readinessWorkflow, ...readinessText], native: true },
  'test:validate': { files: [readinessWorkflow, ...readinessText], native: false },
  lint: { files: [], native: true },
  'lint:astro': { files: [readinessWorkflow, ...readinessText], native: true },
  'lint:knip': { files: readinessText, native: true }
})

/**
 * A digest of every tracked file a step can read at this commit. Any link, missing listed file or other doubt
 * keeps the exact tree. Every omitted path is part of the key, so adding or removing one runs the step again.
 */
export function stepInputs(cwd, head, tree, step) {
  const { files, native } = sourceExclusions[step] ?? { files: [], native: false }
  const tracked = git(cwd, ['ls-tree', '--full-tree', '-rz', '--name-only', head]).split('\0')
  const omitted = [...files, ...tracked.filter(path => contributorGuides.has(path) || (native && nativeSource(path)))]
  if (!omitted.length) return tree
  const source = inputs(cwd, head, [], omitted)
  return source === head ? tree : [source, omitted]
}

/** Why this run must not reuse earlier passes, or undefined when it is an actively stamped validation. */
export function resumeBlocker(env) {
  if (env.VALIDATION_ROOT_PAWL_CHECKED !== '1') return 'not running inside pnpm run validate'

  if (env.CI || env.GITHUB_ACTIONS) return 'running in CI'

  // A local Quality step also sets QUALITY_LOCAL_CI, but only a Git hook names the event.
  if ((env.QUALITY_LOCAL_CI !== undefined || env.QUALITY_HOOK !== undefined) && env.QUALITY_HOOK !== 'pre-push')
    return 'running from a manual Quality step'
}

/** The exact identity of one check on this commit, or undefined when anything is uncertain. */
function sourceCheckIdentity({ cwd, env, step, runtime = toolRuntime }) {
  return note => {
    const fresh = reason => {
      note?.(reason)
    }

    const blocker = resumeBlocker(env)

    if (blocker) return fresh(blocker)

    try {
      const head = git(cwd, ['rev-parse', '--verify', 'HEAD^{commit}']).trim()

      const tree = cleanTree(cwd)
      if (!tree) return fresh('the checkout contains local changes or hidden index entries')

      const runtimeDigest = workspaceKey(cwd, env)
      if (!runtimeDigest) return fresh('the workspace settings could not be read')
      const start = validationStart(cwd)

      if (start?.entry !== `${tree} ${runtimeDigest}`)
        return fresh('this validation did not start from this clean tree and runtime')

      const age = Date.now() - start.time

      if (!(age >= 0 && age < startWindow)) return fresh('the validation start marker is stale')

      const version = runtime(cwd, env)

      if (version === undefined || version === null) return fresh('the runtime could not be verified')

      // Another commit can have the same inputs. Keep the commit ID for the mid-run consistency check.
      const key = digest([stepInputs(cwd, head, tree, step), runtimeDigest, version, step])

      if (git(cwd, ['rev-parse', '--verify', 'HEAD^{commit}']).trim() !== head)
        return fresh('HEAD changed while reading inputs')

      return { key, head }
    } catch {
      return fresh('the checkout or runtime could not be verified')
    }
  }
}

/** The exit status of a finished `spawnSync` call. Launch errors and signals always fail. */
export function exitStatus({ error, signal, status }) {
  if (error) {
    process.stderr.write(`Could not start the check: ${error.message}\n`)

    return 1
  }

  if (signal) {
    process.stderr.write(`The check stopped on ${signal}.\n`)

    return 128 + (constants.signals[signal] ?? 0)
  }

  return Number.isInteger(status) && status >= 0 && status < 256 ? status : 1
}

const runScript = (step, cwd, env) => exitStatus(spawnSync('pnpm', ['run', step], { cwd, env, stdio: 'inherit' }))

/** Runs every source check in order and returns the first failing status, or 0. */
export function runSourceChecks({
  cwd = process.cwd(),
  env = process.env,
  run = step => runScript(step, cwd, env),
  runtime = toolRuntime,
  passTime = Date.now
} = {}) {
  let reason = resumeBlocker(env)
  let directory

  if (!reason) {
    try {
      if (validationStart(cwd)) directory = sourceChecksDirectory(cwd)
      else reason = 'no validation start marker in this worktree'
    } catch {
      reason = 'the Git directory could not be read'
    }
  }

  for (const step of sourceChecks) {
    const execute = () => run(step)
    let status

    if (directory) {
      status = cachedCheck(
        {
          args: ['pnpm', 'run', step],
          directory,
          explain: true,
          identity: sourceCheckIdentity({ cwd, env, runtime, step }),
          // No expiry. Missing, malformed or future evidence is still rejected.
          maxAge: null,
          passTime
        },
        execute
      )
    } else {
      process.stdout.write(`Running pnpm run ${step}: ${reason}\n`)

      status = execute()
    }

    if (status !== 0) {
      process.stderr.write(`Failed pnpm run ${step}. Run it directly to diagnose, then retry pnpm run validate.\n`)

      return status
    }
  }

  return 0
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.length > 2) {
    process.stderr.write('Usage: node scripts/validation-source-checks.mjs\n')

    process.exitCode = 2
  } else {
    process.exitCode = runSourceChecks()
  }
}
