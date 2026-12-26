import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'

import { beginValidation, cleanTree, isValidated, recordValidation, runtimeKey } from './lib/validation-stamp.mjs'

const repository = async () => {
  const directory = await mkdtemp(join(tmpdir(), 'lumen-validation-stamp-'))
  const git = (...arguments_) => execFileSync('git', arguments_, { cwd: directory, stdio: 'ignore' })

  git('init', '--quiet', '--initial-branch=main')

  git('config', 'user.email', 'stamp@example.com')

  git('config', 'user.name', 'Stamp Test')

  // The stamp lives in the Git directory, outside the tree it describes.
  await writeFile(join(directory, '.gitignore'), 'node_modules/\n')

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
