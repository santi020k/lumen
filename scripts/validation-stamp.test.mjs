import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'

import { beginValidation, cleanTree, isValidated, recordValidation } from './lib/validation-stamp.mjs'

const repository = async () => {
  const directory = await mkdtemp(join(tmpdir(), 'lumen-validation-stamp-'))
  const git = (...arguments_) => execFileSync('git', arguments_, { cwd: directory, stdio: 'ignore' })

  git('init', '--quiet', '--initial-branch=main')

  git('config', 'user.email', 'stamp@example.com')

  git('config', 'user.name', 'Stamp Test')

  // The stamp lives in node_modules, which every Lumen checkout ignores.
  await writeFile(join(directory, '.gitignore'), 'node_modules/\n')

  await writeFile(join(directory, 'a.txt'), 'one\n')

  git('add', '--all')

  git('commit', '--quiet', '--message', 'one')

  const commit = message => {
    git('add', '--all')

    git('commit', '--quiet', '--message', message)
  }

  return { commit, directory }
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
