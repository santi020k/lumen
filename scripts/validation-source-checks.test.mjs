import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, rmSync, writeFileSync } from 'node:fs'
import { mkdtemp, rm, utimes, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'

import { beginValidation, clearSourceChecks, recordValidation, sourceChecksDirectory } from './lib/validation-stamp.mjs'
import {
  exitStatus,
  resumeBlocker,
  retryWindow,
  runSourceChecks,
  sourceChecks,
  toolRuntime
} from './validation-source-checks.mjs'

// Every fixture runs fake checks in a temporary repository; no real check ever starts.
const stamped = { PATH: process.env.PATH, VALIDATION_ROOT_PAWL_CHECKED: '1' }
const fixtureRuntime = () => ['fixture runtime']

const repository = async () => {
  const directory = await mkdtemp(join(tmpdir(), 'lumen-source-checks-'))
  const git = (...arguments_) => execFileSync('git', arguments_, { cwd: directory, stdio: 'ignore' })

  git('init', '--quiet', '--initial-branch=main')

  git('config', 'user.email', 'checks@example.com')

  git('config', 'user.name', 'Checks Test')

  await writeFile(join(directory, 'a.txt'), 'one\n')

  git('add', '--all')

  git('commit', '--quiet', '--message', 'one')

  const commit = async message => {
    await writeFile(join(directory, 'a.txt'), `${message}\n`)

    git('commit', '--quiet', '--all', '--message', message)
  }

  const marker = join(
    execFileSync('git', ['rev-parse', '--absolute-git-dir'], { cwd: directory, encoding: 'utf8' }).trim(),
    'lumen',
    'validation-start'
  )

  return { commit, directory, git, marker }
}

// The source checks alone, failing the named steps, without starting a new validation.
const checks = (directory, { env = stamped, failing = [], runtime = fixtureRuntime, ...options } = {}) => {
  const ran = []
  const status = runSourceChecks({
    cwd: directory,
    env,
    run: step => {
      ran.push(step)

      return failing.includes(step) ? 3 : 0
    },
    runtime,
    ...options
  })

  return { ran, status }
}

// One attempt of `pnpm run validate`: begin, then the source checks.
const attempt = (directory, options = {}) => {
  beginValidation(directory, options.env ?? stamped)

  return checks(directory, options)
}

const withRepository = async body => {
  const fixture = await repository()

  try {
    await body(fixture)
  } finally {
    await rm(fixture.directory, { force: true, recursive: true })
  }
}

test('runs exactly the five source checks in order and stops at the first failure', async () => {
  assert.deepEqual(sourceChecks, ['typecheck', 'test:validate', 'lint', 'lint:astro', 'lint:knip'])

  await withRepository(async ({ directory }) => {
    assert.deepEqual(attempt(directory), { ran: sourceChecks, status: 0 })

    clearSourceChecks(directory)

    assert.deepEqual(attempt(directory, { failing: ['test:validate'] }), {
      ran: ['typecheck', 'test:validate'],
      status: 3
    })
  })
})

test('a retry after a late failure on the same commit runs only the checks that did not pass', async () => {
  await withRepository(async ({ directory }) => {
    assert.deepEqual(attempt(directory, { failing: ['lint:knip'] }), { ran: sourceChecks, status: 3 })

    assert.deepEqual(attempt(directory, { failing: ['lint:knip'] }), { ran: ['lint:knip'], status: 3 })

    assert.deepEqual(attempt(directory), { ran: ['lint:knip'], status: 0 })

    // A complete validation clears the partial passes, so the next explicit validation runs everything.
    assert.ok(recordValidation(directory, stamped))

    assert.equal(existsSync(sourceChecksDirectory(directory)), false)

    assert.deepEqual(attempt(directory).ran, sourceChecks)
  })
})

test('passes expire four hours after the live run, and a stale start marker never resumes', async () => {
  await withRepository(async ({ directory, marker }) => {
    attempt(directory, { failing: ['lint'], passTime: () => Date.now() - retryWindow - 1 })

    assert.deepEqual(attempt(directory).ran, sourceChecks)

    clearSourceChecks(directory)

    // An abandoned run that never reached `record` leaves its start marker behind.
    attempt(directory, { failing: ['lint'] })

    const old = (Date.now() - retryWindow - 1000) / 1000

    await utimes(marker, old, old)

    assert.deepEqual(checks(directory).ran, sourceChecks)
  })
})

test('a new commit, local change, hidden edit, runtime or setting change runs every check again', async () => {
  await withRepository(async ({ commit, directory, git }) => {
    const resumes = options => {
      attempt(directory, { failing: ['lint:knip'] })

      return attempt(directory, options).ran
    }

    await commit('two')

    assert.deepEqual(resumes(), ['lint:knip'])

    attempt(directory, { failing: ['lint:knip'] })

    await commit('three')

    assert.deepEqual(attempt(directory).ran, sourceChecks)

    // Local edits, untracked files and assume-unchanged flags hide what the checks read.
    for (const [change, undo] of [
      [() => writeFileSync(join(directory, 'a.txt'), 'edited\n'), () => git('checkout', '--', 'a.txt')],
      [() => writeFileSync(join(directory, 'new.txt'), 'new\n'), () => rmSync(join(directory, 'new.txt'))],
      [
        () => git('update-index', '--assume-unchanged', 'a.txt'),
        () => git('update-index', '--no-assume-unchanged', 'a.txt')
      ]
    ]) {
      attempt(directory, { failing: ['lint:knip'] })

      change()

      assert.deepEqual(checks(directory).ran, sourceChecks)

      undo()
    }

    assert.deepEqual(resumes({ runtime: () => ['another runtime'] }), sourceChecks)
    assert.deepEqual(resumes({ env: { ...stamped, QUALITY_TASK_RUNTIME: 'other' } }), sourceChecks)

    assert.deepEqual(resumes({ env: { ...stamped, LUMEN_INTERACTION_BROWSERS: 'chromium' } }), sourceChecks)

    // An unreadable runtime is never evidence.
    const unreadable = () => {
      throw new Error('missing')
    }

    assert.deepEqual(resumes({ runtime: unreadable }), sourceChecks)

    // The real runtime needs node_modules/.modules.yaml, which the fixture does not have.
    assert.deepEqual(resumes({ runtime: toolRuntime }), sourceChecks)
  })
})

test('runs every check fresh without an active validation stamp', async () => {
  await withRepository(async ({ directory, marker }) => {
    const standalone = [
      { PATH: process.env.PATH },
      { ...stamped, VALIDATION_ROOT_PAWL_CHECKED: 'true' },
      { ...stamped, CI: 'true' },
      { ...stamped, GITHUB_ACTIONS: 'true' },
      { ...stamped, QUALITY_LOCAL_CI: '1' },
      { ...stamped, QUALITY_HOOK: 'manual' }
    ]

    for (const env of standalone) {
      assert.ok(resumeBlocker(env), JSON.stringify(env))

      attempt(directory, { env, failing: ['lint:knip'] })

      assert.deepEqual(attempt(directory, { env }).ran, sourceChecks, JSON.stringify(env))
    }

    // Standalone runs neither read nor write partial passes.
    assert.equal(existsSync(sourceChecksDirectory(directory)), false)

    // A pinned executable on a direct validation is independent of a manual Quality step.
    assert.equal(resumeBlocker({ ...stamped, QUALITY_BIN: 'quality' }), undefined)
    // The pre-push hook's own validation may resume.
    assert.equal(resumeBlocker({ ...stamped, QUALITY_HOOK: 'pre-push', QUALITY_PUSH_HEAD: 'x' }), undefined)

    // Without the start marker of this validation, nothing is reused.
    attempt(directory, { failing: ['lint:knip'] })

    await rm(marker)

    assert.deepEqual(checks(directory).ran, sourceChecks)
  })

  // Outside a Git repository every check still runs and still decides the result.
  const outside = await mkdtemp(join(tmpdir(), 'lumen-source-checks-outside-'))

  try {
    assert.deepEqual(checks(outside, { failing: ['lint'] }), {
      ran: ['typecheck', 'test:validate', 'lint'],
      status: 3
    })
  } finally {
    await rm(outside, { force: true, recursive: true })
  }
})

test('launch errors, signals and invalid statuses fail the check', () => {
  assert.equal(exitStatus({ status: 0 }), 0)

  assert.equal(exitStatus({ status: 2 }), 2)

  assert.equal(exitStatus({ error: new Error('ENOENT'), status: null }), 1)

  assert.equal(exitStatus({ signal: 'SIGTERM', status: null }), 143)

  assert.equal(exitStatus({ signal: 'SIGINT', status: null }), 130)

  assert.equal(exitStatus({ status: null }), 1)
})
