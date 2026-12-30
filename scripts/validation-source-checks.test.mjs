import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { mkdir, mkdtemp, rm, symlink, utimes, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import test from 'node:test'

import {
  beginValidation,
  clearSourceChecks,
  recordValidation,
  sourceChecksDirectory,
  toolRuntime
} from './lib/validation-stamp.mjs'
import { exitStatus, resumeBlocker, runSourceChecks, sourceChecks, startWindow } from './validation-source-checks.mjs'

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

    // A complete validation keeps the passes, so the next validation of the same tree reuses all of them.
    assert.ok(recordValidation(directory, stamped))

    assert.equal(existsSync(sourceChecksDirectory(directory)), true)

    assert.deepEqual(attempt(directory), { ran: [], status: 0 })

    // An explicit clear runs every check again.
    clearSourceChecks(directory)

    assert.deepEqual(attempt(directory).ran, sourceChecks)
  })
})

const week = 7 * 24 * 60 * 60 * 1000

// Simulate damaged or incorrectly dated records on disk.
const rewritePasses = (directory, edit) => {
  const passes = sourceChecksDirectory(directory)

  for (const name of readdirSync(passes)) {
    const file = join(passes, name)

    writeFileSync(file, edit(readFileSync(file, 'utf8')))
  }
}

test('passes from weeks ago are reused, but future or invalid evidence never is', async () => {
  await withRepository(async ({ directory }) => {
    attempt(directory, { passTime: () => Date.now() - 3 * week })

    assert.deepEqual(attempt(directory), { ran: [], status: 0 })

    // A pass dated in the future is never recorded.
    clearSourceChecks(directory)

    attempt(directory, { passTime: () => Date.now() + 60_000 })

    assert.deepEqual(attempt(directory).ran, sourceChecks)

    // Nor is a pass with an invalid time.
    for (const time of [Number.NaN, -1, 0, 1.5, Number.MAX_VALUE]) {
      clearSourceChecks(directory)

      attempt(directory, { passTime: () => time })

      assert.deepEqual(attempt(directory).ran, sourceChecks, String(time))
    }

    // A recorded pass edited to a future or malformed time is rejected and runs again.
    for (const edit of [
      record => `${record.split(' ')[0]} ${Date.now() + week}`,
      record => `${record.split(' ')[0]} soon`,
      () => 'not evidence',
      () => ''
    ]) {
      rewritePasses(directory, edit)

      assert.deepEqual(attempt(directory).ran, sourceChecks)
    }
  })
})

test('a stale start marker never resumes, even with valid passes', async () => {
  await withRepository(async ({ directory, marker }) => {
    // An abandoned run that never reached `record` leaves its start marker behind.
    attempt(directory, { failing: ['lint'] })

    const old = (Date.now() - startWindow - 1000) / 1000

    await utimes(marker, old, old)

    assert.deepEqual(checks(directory).ran, sourceChecks)
  })
})

test('a commit with an identical tree reuses passes, and a changed tree runs every check', async () => {
  await withRepository(async ({ commit, directory, git }) => {
    assert.deepEqual(attempt(directory).ran, sourceChecks)

    git('commit', '--quiet', '--allow-empty', '--message', 'same tree')

    assert.deepEqual(attempt(directory), { ran: [], status: 0 })

    await commit('two')

    assert.deepEqual(attempt(directory).ran, sourceChecks)
  })
})

test('a commit with a new tree, local change, hidden edit, runtime or setting change runs every check again', async () => {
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

test('unread native and advisory edits keep only the steps that never read them, in any worktree', async () => {
  await withRepository(async ({ directory, git }) => {
    const other = `${directory}-other`
    const put = async (path, content, cwd = directory) => {
      await mkdir(dirname(join(cwd, path)), { recursive: true })
      await writeFile(join(cwd, path), content)
      execFileSync('git', ['add', path], { cwd, stdio: 'ignore' })
      execFileSync('git', ['commit', '--quiet', '--message', path], { cwd, stdio: 'ignore' })
    }
    const swift = 'packages/swift/Sources/LumenUI/Button.swift'
    const kotlin = 'packages/compose/phone/src/main/Button.kt'
    const workflow = '.github/workflows/release-readiness.yml'
    const readinessText = ['docs/release-readiness.md', 'quality-readiness.json', 'scripts/ci-retries.json']

    try {
      await put(swift, 'one\n')
      assert.deepEqual(attempt(directory).ran, sourceChecks)

      // A missing listed file keeps the exact tree for every step that lists it.
      await put(swift, 'two\n')
      assert.deepEqual(attempt(directory).ran, ['typecheck', 'test:validate', 'lint:astro', 'lint:knip'])

      for (const path of [kotlin, workflow, ...readinessText, 'CONTRIBUTING.md']) await put(path, 'one\n')

      // A failing step never records a pass, and later steps did not run.
      assert.deepEqual(attempt(directory, { failing: ['lint'] }), { ran: sourceChecks.slice(0, 3), status: 3 })
      assert.deepEqual(attempt(directory).ran, ['lint', 'lint:astro', 'lint:knip'])

      for (const [path, ran] of [
        ['CONTRIBUTING.md', []],
        [swift, ['test:validate']],
        [kotlin, ['test:validate']],
        ['docs/release-readiness.md', ['lint']],
        ['quality-readiness.json', ['lint']],
        [workflow, ['lint', 'lint:knip']],
        // New native files, resources beside them, build scripts and other files stay keyed everywhere.
        ['packages/swift/Sources/LumenUI/Card.swift', sourceChecks],
        ['packages/swift/Sources/LumenUI/Resources/strings.json', sourceChecks],
        ['packages/compose/build.gradle.kts', sourceChecks],
        ['packages/compose/phone/Notes.kt', sourceChecks],
        ['a.txt', sourceChecks]
      ]) {
        await put(path, `${path} edit\n`)
        assert.deepEqual(attempt(directory).ran, ran, path)
      }

      // Another worktree at the same commit reuses every pass with its own start marker.
      git('worktree', 'add', '--quiet', '-b', 'other', other)
      assert.deepEqual(checks(other).ran, sourceChecks, 'worktrees require independent start markers')
      assert.deepEqual(attempt(other), { ran: [], status: 0 })

      // A failure there removes only that step's shared pass.
      await put(swift, 'three\n', other)
      assert.deepEqual(attempt(other, { failing: ['test:validate'] }), { ran: ['test:validate'], status: 3 })
      assert.deepEqual(attempt(directory).ran, ['test:validate'])

      // A link may point into an omitted file, so the exact tree decides again.
      await symlink('a.txt', join(directory, 'link'))
      git('add', 'link')
      git('commit', '--quiet', '--message', 'link')
      assert.deepEqual(attempt(directory).ran, sourceChecks)
      await put(swift, 'four\n')
      assert.deepEqual(attempt(directory).ran, sourceChecks)
    } finally {
      await rm(other, { force: true, recursive: true })
    }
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
