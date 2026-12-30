import assert from 'node:assert/strict'
import { execFile, execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readdir, readFile, rm, utimes, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { delimiter, join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

import { portablePath } from './lib/shared-cache.mjs'
import {
  beginValidation,
  cleanTree,
  clearSourceChecks,
  isValidated,
  pushChecksDirectory,
  recordValidation,
  runtimeKey,
  sourceChecksDirectory,
  toolRuntime,
  validationStart,
  workspaceKey
} from './lib/validation-stamp.mjs'

const stampScript = fileURLToPath(new URL('./validation-stamp.mjs', import.meta.url))

const repository = async () => {
  const directory = await mkdtemp(join(tmpdir(), 'lumen-validation-stamp-'))
  const git = (...arguments_) => execFileSync('git', arguments_, { cwd: directory, stdio: 'ignore' })

  git('init', '--quiet', '--initial-branch=main')

  git('config', 'user.email', 'stamp@example.com')

  git('config', 'user.name', 'Stamp Test')

  // The stamp lives in the Git directory, outside the tree it describes.
  await writeFile(join(directory, '.gitignore'), 'node_modules/\n.env*\n')

  await writeFile(join(directory, 'a.txt'), 'one\n')

  git('add', '--all')

  git('commit', '--quiet', '--message', 'one')

  const commit = message => {
    git('add', '--all')

    git('commit', '--quiet', '--message', message)
  }

  return { commit, directory, git }
}

test('a passed validation of a clean checkout lets that exact tree reuse workspace validation', async () => {
  const { commit, directory } = await repository()

  try {
    assert.ok(beginValidation(directory))

    assert.equal(recordValidation(directory), cleanTree(directory))

    assert.equal(isValidated(directory), true)

    // A new commit is a new tree; a local edit hides the tree altogether.
    await writeFile(join(directory, 'a.txt'), 'two\n')

    assert.equal(isValidated(directory), false)

    commit('two')

    assert.equal(isValidated(directory), false)
  } finally {
    await rm(directory, { force: true, recursive: true })
  }
})

test('a workspace pass requires matching local settings and installed dependencies', async t => {
  const { directory } = await repository()
  t.after(() => rm(directory, { force: true, recursive: true }))
  const modules = join(directory, 'node_modules', '.modules.yaml')
  await mkdir(join(directory, 'node_modules'))
  await writeFile(modules, 'layoutVersion: 1\n')
  assert.ok(beginValidation(directory))
  assert.ok(recordValidation(directory))
  assert.ok(isValidated(directory))
  await writeFile(modules, 'layoutVersion: 2\n')
  assert.equal(isValidated(directory), false)
  // Legacy YAML keeps the raw content hash, so even a timestamp line counts.
  await writeFile(modules, 'layoutVersion: 1\nprunedAt: Tue, 29 Dec 2026 10:00:00 GMT\n')
  assert.equal(isValidated(directory), false)
  // pnpm's JSON metadata ignores only the top-level prunedAt maintenance timestamp.
  const installation = { layoutVersion: 5, nodeLinker: 'isolated', pendingBuilds: ['esbuild'] }
  await writeFile(modules, JSON.stringify({ ...installation, prunedAt: 'Tue, 29 Dec 2026 10:00:00 GMT' }))
  assert.ok(beginValidation(directory))
  assert.ok(recordValidation(directory))
  await writeFile(modules, JSON.stringify({ ...installation, prunedAt: 'Wed, 30 Dec 2026 09:00:00 GMT' }))
  assert.ok(isValidated(directory))
  await writeFile(
    modules,
    JSON.stringify({ ...installation, pendingBuilds: [], prunedAt: 'Wed, 30 Dec 2026 09:00:00 GMT' })
  )
  assert.equal(isValidated(directory), false)
  await writeFile(
    modules,
    JSON.stringify({ ...installation, layoutVersion: 6, prunedAt: 'Wed, 30 Dec 2026 09:00:00 GMT' })
  )
  assert.equal(isValidated(directory), false)
  assert.ok(beginValidation(directory))
  await writeFile(join(directory, '.env.local'), 'PUBLIC_EXAMPLE=changed\n')
  assert.equal(recordValidation(directory), undefined)
  assert.equal(isValidated(directory), false)
})

test('hidden edits and an interrupted recheck cannot reuse an older full pass', async () => {
  const { directory, git } = await repository()
  try {
    beginValidation(directory)
    assert.ok(recordValidation(directory))
    assert.equal(isValidated(directory), true)
    git('update-index', '--assume-unchanged', 'a.txt')
    assert.equal(isValidated(directory), false)
    assert.equal(beginValidation(directory), undefined)
    git('update-index', '--no-assume-unchanged', 'a.txt')
    assert.ok(beginValidation(directory))
    assert.equal(isValidated(directory), false)
    assert.ok(recordValidation(directory))
    assert.equal(isValidated(directory), true)
  } finally {
    await rm(directory, { force: true, recursive: true })
  }
})

test('local changes, untracked files and edits during the run are never recorded', async () => {
  const { directory } = await repository()

  try {
    await writeFile(join(directory, 'untracked.txt'), 'new\n')

    assert.equal(beginValidation(directory), undefined)

    assert.equal(recordValidation(directory), undefined)

    await rm(join(directory, 'untracked.txt'))

    // The checks ran on one tree, but the checkout changed before they finished.
    assert.ok(beginValidation(directory))

    await writeFile(join(directory, 'a.txt'), 'edited\n')

    assert.equal(recordValidation(directory), undefined)

    await writeFile(join(directory, 'a.txt'), 'one\n')

    assert.equal(isValidated(directory), false)

    // A record without a matching start is ignored.
    assert.equal(recordValidation(directory), undefined)
  } finally {
    await rm(directory, { force: true, recursive: true })
  }
})

test('a runtime or Lumen setting that differs from the run is never recorded or reused', async () => {
  const { directory } = await repository()

  try {
    const env = { PATH: process.env.PATH }

    // The settings changed between the start and the end of the run.
    assert.ok(beginValidation(directory, env))

    assert.equal(recordValidation(directory, { ...env, LUMEN_PLAYWRIGHT_WORKERS: '1' }), undefined)

    assert.equal(isValidated(directory, env), false)

    assert.ok(beginValidation(directory, env))

    assert.ok(recordValidation(directory, env))

    assert.equal(isValidated(directory, env), true)

    assert.notEqual(runtimeKey(env), runtimeKey({ ...env, LUMEN_INTERACTION_BROWSERS: 'chromium' }))

    assert.equal(isValidated(directory, { ...env, LUMEN_INTERACTION_BROWSERS: 'chromium' }), false)

    assert.equal(isValidated(directory, { ...env, PLAYWRIGHT_BROWSERS_PATH: '/elsewhere' }), false)

    assert.equal(isValidated(directory, { ...env, CI: 'true' }), false)

    // Each worktree supplies its own node_modules/.bin on PATH.
    assert.equal(isValidated(directory, { PATH: '/elsewhere' }), true)
  } finally {
    await rm(directory, { force: true, recursive: true })
  }
})

test('another worktree reuses a validated tree but repeats validation for a different tree', async () => {
  const { commit, directory, git } = await repository()
  const other = `${directory}-worktree`

  try {
    git('worktree', 'add', '--quiet', '-b', 'task', other)

    // A task validated in its own worktree, then fast-forwarded where the push happens.
    assert.ok(beginValidation(other))

    assert.equal(recordValidation(other), cleanTree(directory))

    assert.equal(isValidated(directory), true)

    // A validation starting in one worktree can't be finished by another.
    assert.ok(beginValidation(directory))

    assert.equal(recordValidation(other), undefined)

    await writeFile(join(directory, 'a.txt'), 'two\n')

    commit('two')

    assert.equal(isValidated(directory), false)

    assert.equal(isValidated(other), true)
  } finally {
    await rm(other, { force: true, recursive: true })

    await rm(directory, { force: true, recursive: true })
  }
})

test('a complete validation keeps the shared source-check passes', async () => {
  const { directory, git } = await repository()
  const other = `${directory}-partial`
  const stamp = (cwd, command) => execFileSync(process.execPath, [stampScript, command], { cwd, stdio: 'ignore' })

  try {
    git('worktree', 'add', '--quiet', '-b', 'partial', other)

    assert.equal(validationStart(directory), undefined)

    stamp(directory, 'begin')

    // The marker that the source-check runner compares with the clean tree and runtime.
    assert.equal(validationStart(directory)?.entry, `${cleanTree(directory)} ${workspaceKey(directory, process.env)}`)

    // The start marker stays per worktree; the passes and pre-push records are shared.
    assert.equal(validationStart(other), undefined)

    assert.equal(sourceChecksDirectory(directory), sourceChecksDirectory(other))

    assert.equal(pushChecksDirectory(directory), pushChecksDirectory(other))

    await mkdir(sourceChecksDirectory(other), { recursive: true })

    await writeFile(join(sourceChecksDirectory(other), 'pass'), '')

    // Both live in the common Git directory, never in a worktree's own files.
    assert.equal(existsSync(join(directory, '.git', 'lumen', 'cache', 'validation-source-checks', 'pass')), true)

    stamp(directory, 'record')

    assert.equal(isValidated(directory), true)

    assert.equal(validationStart(directory), undefined)

    // The passes name their own inputs, so they outlive the complete validation that used them.
    assert.equal(existsSync(join(sourceChecksDirectory(directory), 'pass')), true)

    // An explicit clear removes the shared passes.
    clearSourceChecks(directory)

    assert.equal(existsSync(sourceChecksDirectory(other)), false)
  } finally {
    await rm(other, { force: true, recursive: true })

    await rm(directory, { force: true, recursive: true })
  }
})

test('the tool runtime ignores only each worktree’s own package binaries on PATH', async t => {
  const { directory, git } = await repository()
  const other = `${directory}-tools`
  t.after(async () => {
    await rm(other, { force: true, recursive: true })
    await rm(directory, { force: true, recursive: true })
  })
  git('worktree', 'add', '--quiet', '-b', 'tools', other)
  const top = cwd => execFileSync('git', ['rev-parse', '--show-toplevel'], { cwd, encoding: 'utf8' }).trim()
  const [first, second] = [top(directory), top(other)]
  const bins = (root, ...extra) =>
    [`${root}/node_modules/.bin`, `${root}/apps/docs/node_modules/.bin`, ...extra, process.env.PATH].join(delimiter)

  assert.equal(portablePath(first, bins(first)), portablePath(second, bins(second)))
  // Another checkout's binaries, other directories inside the worktree and relative segments stay exact.
  for (const [extra, label] of [
    [`${second}/node_modules/.bin`, 'another worktree'],
    [`${first}/bin`, 'worktree script directory'],
    [`${first}/../node_modules/.bin`, 'parent segment'],
    [`${first}/node_modules/.bin/`, 'trailing slash'],
    ['/elsewhere/node_modules/.bin', 'external']
  ])
    assert.notEqual(portablePath(first, bins(first, extra)), portablePath(second, bins(second)), label)
  assert.equal(portablePath(first, undefined), undefined)

  // The real runtime needs an installation in each worktree and the same tools.
  for (const cwd of [directory, other]) {
    await mkdir(join(cwd, 'node_modules'), { recursive: true })
    await writeFile(join(cwd, 'node_modules', '.modules.yaml'), 'layoutVersion: 1\n')
  }
  const env = root => ({ ...process.env, PATH: bins(root) })
  assert.deepEqual(toolRuntime(directory, env(first)), toolRuntime(other, env(second)))
  assert.notDeepEqual(toolRuntime(directory, env(first)), toolRuntime(other, { ...env(second), TZ: 'Lumen/Fixture' }))
  assert.equal(workspaceKey(directory, env(first)), workspaceKey(other, env(second)))
  await writeFile(join(other, 'node_modules', '.modules.yaml'), 'layoutVersion: 2\n')
  assert.notEqual(workspaceKey(directory, env(first)), workspaceKey(other, env(second)))
})

const runStamp = (cwd, command, env = process.env) =>
  execFileSync(process.execPath, [stampScript, command], { cwd, encoding: 'utf8', env })

const timesDirectory = directory => join(directory, '.git', 'lumen', 'validation-times')

const startMarker = directory => join(directory, '.git', 'lumen', 'validation-start')

test('a recorded validation saves its timing, prints the report hint and keeps the last 20', async t => {
  const { directory } = await repository()
  t.after(() => rm(directory, { force: true, recursive: true }))
  const times = timesDirectory(directory)

  await mkdir(times, { recursive: true })

  // Older timings and unrelated files that pruning must leave alone.
  await Promise.all(Array.from({ length: 21 }, (_, index) => writeFile(join(times, `${index + 1}.json`), '{}\n')))

  await writeFile(join(times, 'notes.txt'), '')

  await writeFile(join(times, '5.json.1.tmp'), '')

  runStamp(directory, 'begin')

  const start = Math.floor(validationStart(directory).time)
  const output = runStamp(directory, 'record')

  assert.equal(isValidated(directory), true)

  assert.match(output, new RegExp(`--validation ${start}\\n`, 'u'))

  const names = await readdir(times)
  const kept = names.filter(name => /^\d+\.json$/u.test(name))

  assert.equal(kept.length, 20)

  assert.ok(kept.includes(`${start}.json`))

  assert.ok(!kept.includes('1.json') && !kept.includes('2.json'))

  assert.ok(names.includes('notes.txt') && names.includes('5.json.1.tmp'))
})

test('release timing captures only the commit, start and duration of the run', async t => {
  const { directory } = await repository()
  t.after(() => rm(directory, { force: true, recursive: true }))
  const env = { ...process.env, LUMEN_TIMING_PROBE: 'probe-value-1234' }

  runStamp(directory, 'begin', env)

  const start = Math.floor(validationStart(directory).time)

  runStamp(directory, 'record', env)

  const content = await readFile(join(timesDirectory(directory), `${start}.json`), 'utf8')
  const timing = JSON.parse(content)
  const head = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: directory, encoding: 'utf8' }).trim()

  assert.deepEqual(Object.keys(timing).sort(), ['duration_ms', 'head', 'started_at_unix_ms'])

  assert.equal(timing.head, head)

  assert.equal(timing.started_at_unix_ms, start)

  assert.ok(Number.isSafeInteger(timing.duration_ms) && timing.duration_ms >= 0)

  assert.ok(!content.includes('probe-value-1234') && !content.includes('LUMEN'))
})

test('a run without an exact stamp or with an invalid start saves no timing', async t => {
  const { directory } = await repository()
  t.after(() => rm(directory, { force: true, recursive: true }))
  const times = timesDirectory(directory)

  // A dirty start leaves no marker.
  await writeFile(join(directory, 'untracked.txt'), 'new\n')

  runStamp(directory, 'begin')

  await rm(join(directory, 'untracked.txt'))

  assert.doesNotMatch(runStamp(directory, 'record'), /--validation/u)

  // An edit during the run prevents the stamp and the timing.
  runStamp(directory, 'begin')

  await writeFile(join(directory, 'a.txt'), 'edited\n')

  assert.doesNotMatch(runStamp(directory, 'record'), /--validation/u)

  await writeFile(join(directory, 'a.txt'), 'one\n')

  assert.equal(isValidated(directory), false)

  assert.equal(existsSync(times), false)

  // A start time in the future still stamps the tree, but its timing is skipped.
  runStamp(directory, 'begin')

  const future = (Date.now() + 3_600_000) / 1000

  await utimes(startMarker(directory), future, future)

  const output = runStamp(directory, 'record')

  assert.match(output, /Validated tree/u)

  assert.doesNotMatch(output, /--validation/u)

  assert.equal(isValidated(directory), true)

  assert.equal(existsSync(times), false)
})

test('a failed timing write leaves the stamp and the exit status unchanged', async t => {
  const { directory } = await repository()
  t.after(() => rm(directory, { force: true, recursive: true }))

  runStamp(directory, 'begin')

  // A file where the timing directory belongs makes the write fail.
  await writeFile(timesDirectory(directory), '')

  const output = runStamp(directory, 'record')

  assert.match(output, /Validated tree/u)

  assert.doesNotMatch(output, /--validation/u)

  assert.equal(isValidated(directory), true)

  assert.equal(await readFile(timesDirectory(directory), 'utf8'), '')
})

test('concurrent worktrees publish independent validation entries', async () => {
  const { directory, git } = await repository()
  const other = `${directory}-other`
  const moduleUrl = new URL('./lib/validation-stamp.mjs', import.meta.url).href
  const record = (cwd, value) =>
    promisify(execFile)(
      process.execPath,
      [
        '--input-type=module',
        '--eval',
        `import { recordValidation } from ${JSON.stringify(moduleUrl)}
        recordValidation(process.cwd(), { LUMEN_RUN: process.argv[1] })`,
        value
      ],
      { cwd, timeout: 30_000 }
    )

  try {
    git('worktree', 'add', '--quiet', '-b', 'other', other)

    assert.ok(beginValidation(directory, { LUMEN_RUN: 'first' }))

    assert.ok(beginValidation(other, { LUMEN_RUN: 'second' }))

    await Promise.all([record(directory, 'first'), record(other, 'second')])

    assert.equal(isValidated(other, { LUMEN_RUN: 'first' }), true)

    assert.equal(isValidated(directory, { LUMEN_RUN: 'second' }), true)

    const entries = join(directory, '.git', 'lumen', 'validated-entries')

    assert.equal((await readdir(entries)).length, 2)

    // Fill the remaining slots with old entries, then trigger eviction with one more pass.
    const tree = cleanTree(directory)

    for (let index = 0; index < 18; index++) {
      const file = join(entries, `${tree}-${runtimeKey({ LUMEN_RUN: String(index) })}`)

      await writeFile(file, '')

      await utimes(file, index + 1, index + 1)
    }

    assert.ok(beginValidation(directory))

    assert.equal(recordValidation(directory), tree)

    assert.equal((await readdir(entries)).length, 20)

    assert.equal(isValidated(other, { LUMEN_RUN: 'first' }), true)

    assert.equal(isValidated(other, { LUMEN_RUN: 'second' }), true)

    assert.equal(isValidated(other), true)
  } finally {
    await rm(other, { force: true, recursive: true })

    await rm(directory, { force: true, recursive: true })
  }
})
