import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'

import {
  ensureSharedDocs,
  isSharedDocsDirectory,
  removeTree,
  setTreeWritable,
  sharedDocsKey
} from './shared-docs-build.mjs'

const inputs = {
  tree: 'a'.repeat(40),
  status: '',
  env: { CI: 'true', PUBLIC_SITE_URL: 'https://example.test', HOME: '/one' },
  runtime: ['v24.0.0', 'darwin', 'arm64'],
  envFiles: []
}

test('a checkout with changes never shares a docs build', () => {
  assert.equal(sharedDocsKey({ ...inputs, status: ' M apps/docs/src/pages/index.astro\n' }), null)
  assert.equal(sharedDocsKey({ ...inputs, status: '?? notes.md\n' }), null)
  assert.equal(sharedDocsKey({ ...inputs, tree: 'HEAD' }), null)
})

test('the key follows every input Astro reads and ignores unrelated variables', () => {
  const key = sharedDocsKey(inputs)

  assert.match(key, /^[0-9a-f]{64}$/u)
  assert.equal(sharedDocsKey({ ...inputs, env: { ...inputs.env, HOME: '/two' } }), key)

  for (const changed of [
    { tree: 'b'.repeat(40) },
    { env: { ...inputs.env, PUBLIC_SITE_URL: 'https://other.test' } },
    { env: { ...inputs.env, PUBLIC_DOTS_URL: 'https://dots.test' } },
    { env: { ...inputs.env, CI: '' } },
    { runtime: ['v22.0.0', 'darwin', 'arm64'] },
    { envFiles: [['.env', 'c'.repeat(64)]] }
  ]) {
    assert.notEqual(sharedDocsKey({ ...inputs, ...changed }), key, JSON.stringify(changed))
  }
})

test('only a keyed directory below the shared docs folder is accepted', () => {
  assert.ok(isSharedDocsDirectory(`.astro/shared-docs/${'f'.repeat(64)}`))

  for (const value of [
    undefined,
    '',
    '.astro/shared-docs',
    `.astro/shared-docs/${'f'.repeat(63)}`,
    `.astro/shared-docs/../${'f'.repeat(64)}`,
    `/tmp/${'f'.repeat(64)}`,
    `.astro/shared-docs/${'f'.repeat(64)} && rm -rf /`
  ]) {
    assert.equal(isSharedDocsDirectory(value), false, String(value))
  }

  assert.throws(() => ensureSharedDocs('dist'), /Expected a shared docs directory/u)
})

test('a directory that does not match the checkout is refused before any build', () => {
  // No real commit tree hashes to this key, and a changed checkout has no key at all.
  assert.throws(() => ensureSharedDocs(`.astro/shared-docs/${'0'.repeat(64)}`), /no longer matches/u)
})

test('a completed build is read-only and can still be removed', async t => {
  const root = await mkdtemp(join(tmpdir(), 'lumen-shared-docs-'))

  t.after(() => removeTree(root))

  await mkdir(join(root, 'nested'))
  await writeFile(join(root, 'nested', 'index.html'), 'page')

  setTreeWritable(root, false)

  // The superuser ignores file modes, so only check enforcement for ordinary users.
  if (process.getuid?.() !== 0) {
    await assert.rejects(writeFile(join(root, 'nested', 'index.html'), 'changed'), { code: 'EACCES' })
    await assert.rejects(writeFile(join(root, 'added.html'), 'added'), { code: 'EACCES' })
  }

  removeTree(root)

  assert.equal(existsSync(root), false)
})
