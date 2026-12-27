import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'

const runGit = args => {
  const result = spawnSync('git', args, {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe']
  })

  if (result.error) throw result.error

  if (result.status !== 0) {
    throw new Error(result.stderr.trim() || `git ${args.join(' ')} failed`)
  }

  return result.stdout
}

const refExists = ref =>
  spawnSync('git', ['rev-parse', '--verify', '--quiet', `${ref}^{commit}`], {
    stdio: 'ignore'
  }).status === 0

const resolveBase = () => {
  const explicitBase = process.env.TURBO_SCM_BASE

  if (explicitBase) return explicitBase

  const candidates = process.env.GITHUB_BASE_REF
    ? [`origin/${process.env.GITHUB_BASE_REF}`, process.env.GITHUB_BASE_REF]
    : ['origin/main', 'main', 'HEAD^']

  const base = candidates.find(refExists)

  if (!base) {
    throw new Error('Unable to resolve a comparison base. Set TURBO_SCM_BASE to the branch or commit to compare.')
  }

  return base
}

const splitNullDelimited = value => value.split('\0').filter(Boolean)
// cspell:ignore ACMRT
const changedFileFilter = 'ACMRT'

const getAffectedFiles = base => {
  const head = process.env.TURBO_SCM_HEAD || 'HEAD'

  const files = new Set(
    splitNullDelimited(runGit(['diff', '--name-only', `--diff-filter=${changedFileFilter}`, '-z', `${base}...${head}`]))
  )

  if (head === 'HEAD') {
    for (const file of splitNullDelimited(
      runGit(['diff', '--name-only', `--diff-filter=${changedFileFilter}`, '-z', 'HEAD'])
    )) {
      files.add(file)
    }

    for (const file of splitNullDelimited(
      runGit(['diff', '--cached', '--name-only', `--diff-filter=${changedFileFilter}`, '-z', 'HEAD'])
    )) {
      files.add(file)
    }

    for (const file of splitNullDelimited(runGit(['ls-files', '--others', '--exclude-standard', '-z']))) {
      files.add(file)
    }
  }

  return [...files].filter(existsSync).sort()
}

const run = (command, args) => {
  const result = spawnSync(command, args, { stdio: 'inherit' })

  if (result.error) throw result.error

  if (result.status !== 0) process.exit(result.status ?? 1)
}

const base = resolveBase()
const files = getAffectedFiles(base)

if (files.length === 0) {
  process.stdout.write('No affected files require linting or spelling checks.\n')

  process.exit(0)
}

const workspaceFile = /^(?:apps|packages)\//u
const repositoryFiles = files.filter(file => !workspaceFile.test(file))
// A release can exceed the system argument limit even after Git returns the complete list.
// Leave room for the environment and run the full checks instead of truncating file names.
const largeChange = files.reduce((bytes, file) => bytes + Buffer.byteLength(file) + 1, 0) > 256 * 1024
// A change to the lint policy, an engine config, TypeScript settings or the dependency graph can change findings in
// files nobody touched, so it lints the whole repository.
const sharedLintInput =
  /^(?:pawl\.config\.ts|biome\.json|eslint\.config\.js|\.pawl\/|tsconfig[^/]*\.json$|package\.json$|pnpm-(?:lock|workspace)\.yaml$)/u

// Typed rules read the declarations of workspace dependencies, so an affected package's dependents are linted whole.
const affectedWorkspaces = () => {
  const result = spawnSync('pnpm', ['exec', 'turbo', 'ls', '--affected', '--output=json'], {
    encoding: 'utf8',
    env: { ...process.env, TURBO_SCM_BASE: base },
    stdio: ['ignore', 'pipe', 'inherit']
  })

  if (result.error) throw result.error

  if (result.status !== 0) process.exit(result.status ?? 1)

  const listing = JSON.parse(result.stdout)

  return listing.packages.items.map(item => item.path)
}

// Pawl skips files no engine reads, and its policy sets the zero-warning limit. The lint script runs `pawl check`
// with the heap one ESLint run over every workspace project needs; Node's default heap aborts it.
if (largeChange || files.some(file => sharedLintInput.test(file))) run('pnpm', ['run', 'lint'])
else {
  const workspaces = files.some(file => workspaceFile.test(file)) ? affectedWorkspaces() : []

  run('pnpm', ['run', 'lint', ...repositoryFiles, ...workspaces])
}

if (repositoryFiles.some(file => file.startsWith('figma/') || /^tsconfig[^/]*\.json$/.test(file))) {
  run('pnpm', ['run', 'typecheck:figma'])
}

if (largeChange) run('pnpm', ['run', 'lint:spell'])
else run('pnpm', ['exec', 'tilde', 'check', ...files])

// Astro Doctor reads the docs app's templates and its own settings. Its baseline holds the findings that predate it.
const docsDoctorInput =
  /^apps\/(?:docs|dots)\/(?:.+\.astro|astro\.config\.ts|package\.json|\.astro-doctor-baseline\.json)$/u

if (files.some(file => docsDoctorInput.test(file))) run('pnpm', ['run', 'lint:astro'])
