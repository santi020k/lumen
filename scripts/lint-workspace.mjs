import { execFileSync, spawnSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'

// `pnpm run validate` lints every tracked repository-level file with `check:pawl` before the build and
// sets this variable for `validate:repo`, so the full lint does not repeat that root pass. A standalone
// `pnpm run lint` or `validate:repo` still lints the root.
export const rootCheckedVariable = 'VALIDATION_ROOT_PAWL_CHECKED'

const workspaceDirectory = /^(?:apps|packages)\//u

// `check:pawl` reads only tracked files. An untracked repository-level file still needs the root pass.
export const untrackedRootFiles = (cwd = process.cwd()) =>
  execFileSync('git', ['ls-files', '-z', '--others', '--exclude-standard'], {
    cwd,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024
  })
    .split('\0')
    .filter(file => file.length > 0 && !workspaceDirectory.test(file))

export const skipRootPass = (env = process.env, untracked = () => untrackedRootFiles()) =>
  env[rootCheckedVariable] === '1' && untracked().length === 0

// A single typed ESLint process exhausts its heap across all projects. Keep explicit
// targets intact for lint:affected and release the heap between full-workspace passes.
export const lintScopes = (targets, { skipRoot = false } = {}) =>
  targets.length ? [targets] : [...(skipRoot ? [] : [['--scope', 'root']]), ['apps'], ['packages']]

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [action, ...targets] = process.argv.slice(2)
  if (action !== 'check' && action !== 'fix') throw new Error('Expected a Pawl check or fix action')

  // Only a check reuses the root pass; a fix must still write the root files.
  const skipRoot = action === 'check' && targets.length === 0 && skipRootPass()

  if (skipRoot)
    process.stdout.write('check:pawl already linted the repository-level files; linting apps and packages.\n')

  for (const scope of lintScopes(targets, { skipRoot })) {
    const result = spawnSync('pawl', [action, ...scope], { stdio: 'inherit' })
    if (result.error) throw result.error
    if (result.status !== 0) {
      process.exitCode = result.status ?? 1
      break
    }
  }
}
