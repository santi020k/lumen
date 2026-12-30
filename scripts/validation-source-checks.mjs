// Runs the expensive source-only checks of `validate:repo`, in order and one at a time.
//
// A retry of an interrupted or failed `pnpm run validate` on the same clean commit in the same worktree
// can reuse passes from the earlier attempt. Reuse needs all of these:
// - the run is inside `pnpm run validate` (VALIDATION_ROOT_PAWL_CHECKED=1), outside CI and manual Quality steps;
// - its start marker names this clean tree and runtime and was written less than four hours ago;
// - nothing is modified, staged, untracked or hidden by index flags;
// - HEAD, the tree, the runtime and the step match a pass recorded less than four hours ago.
// The records live in this worktree's Git directory, and a complete validation clears them, so the next
// explicit validation runs every check again. Everything else in validation always runs fresh.
import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { constants } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

import { cachedCheck } from './lib/parallel-hooks.mjs'
import { cleanTree, runtimeKey, sourceChecksDirectory, validationStart } from './lib/validation-stamp.mjs'

/** The package scripts this runner replaces in `validate:repo`, in their required order. */
export const sourceChecks = Object.freeze(['typecheck', 'test:validate', 'lint', 'lint:astro', 'lint:knip'])

/** A pass is reusable for four hours from the live run that produced it. A reuse never extends it. */
export const retryWindow = 4 * 60 * 60 * 1000

const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex')

const git = (cwd, args) =>
  execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'ignore']
  })

/** Why this run must not reuse earlier passes, or undefined when it is an actively stamped validation. */
export function resumeBlocker(env) {
  if (env.VALIDATION_ROOT_PAWL_CHECKED !== '1') return 'not running inside pnpm run validate'

  if (env.CI || env.GITHUB_ACTIONS) return 'running in CI'

  // A local Quality step also sets QUALITY_LOCAL_CI, but only a Git hook names the event.
  if ((env.QUALITY_LOCAL_CI !== undefined || env.QUALITY_HOOK !== undefined) && env.QUALITY_HOOK !== 'pre-push')
    return 'running from a manual Quality step'
}

const environmentFile = /(?:^|\/)\.env(?:\.[^/]*)?$/u

// Ignored settings files are invisible to `git status`, but Vite and Astro read them.
const ignoredEnvironmentFiles = cwd =>
  git(cwd, ['ls-files', '-z', '--others', '--ignored', '--exclude-standard', '--directory'])
    .split('\0')
    .filter(file => environmentFile.test(file))
    .sort()
    .map(file => [file, digest(readFileSync(join(cwd, file), 'utf8'))])

const toolSettings = ['LANG', 'LC_ALL', 'TZ']

/** Everything besides the commit that the checks depend on. Any unreadable part throws. */
export function toolRuntime(cwd, env) {
  // A frozen install may leave the layout unchanged. Any change to the installed layout invalidates the pass.
  const modules = digest(readFileSync(join(cwd, 'node_modules', '.modules.yaml'), 'utf8'))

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

  return [process.execPath, pnpm, modules, env.PATH, ignoredEnvironmentFiles(cwd), settings]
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

      const runtimeDigest = runtimeKey(env)
      const start = validationStart(cwd)

      if (start?.entry !== `${tree} ${runtimeDigest}`)
        return fresh('this validation did not start from this clean tree and runtime')

      const age = Date.now() - start.time

      if (!(age >= 0 && age < retryWindow)) return fresh('the validation start marker is stale')

      const version = runtime(cwd, env)

      if (version === undefined || version === null) return fresh('the runtime could not be verified')

      const key = digest([head, tree, runtimeDigest, version, step])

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
      directory = sourceChecksDirectory(cwd)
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
          maxAge: retryWindow,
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
