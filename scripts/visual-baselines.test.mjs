// cspell:words uploadpack
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { mkdir, mkdtemp, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import test from 'node:test'
import { promisify } from 'node:util'

import { checkoutFolder, fetchBaselines, pinFile, pushBaselines, readPin } from './visual-baselines.mjs'

const execute = promisify(execFile)
const root = resolve(import.meta.dirname, '..')

// Ignore the developer's Git configuration, such as commit signing, and commit as a fixed identity.
Object.assign(process.env, {
  GIT_AUTHOR_EMAIL: 'baselines@example.com',
  GIT_AUTHOR_NAME: 'Lumen baselines',
  GIT_COMMITTER_EMAIL: 'baselines@example.com',
  GIT_COMMITTER_NAME: 'Lumen baselines',
  GIT_CONFIG_GLOBAL: '/dev/null'
})

const git = async (cwd, ...args) => (await execute('git', args, { cwd })).stdout.trim()

const writeFiles = async (base, files) => {
  for (const [path, contents] of Object.entries(files)) {
    await mkdir(join(base, path, '..'), { recursive: true })
    await writeFile(join(base, path), contents)
  }
}

const listFiles = async folder =>
  (await readdir(folder, { recursive: true, withFileTypes: true }))
    .filter(entry => entry.isFile() && !join(entry.parentPath, entry.name).includes(`${checkoutFolder}/.git`))
    .map(entry => join(entry.parentPath, entry.name).slice(folder.length + 1))
    .sort()

const writePin = (workspace, pin) => writeFiles(workspace, { [pinFile]: `${JSON.stringify(pin, null, 2)}\n` })

// A baselines repository served like GitHub, with partial-clone filters, and a Lumen checkout that
// pins its first commit.
const setUp = async t => {
  const base = await mkdtemp(join(tmpdir(), 'lumen-visual-baselines-'))
  t.after(() => rm(base, { force: true, recursive: true }))

  const seed = join(base, 'seed')
  const remote = join(base, 'remote.git')
  const workspace = join(base, 'lumen')

  await git(base, '-c', 'init.defaultBranch=main', 'init', '--quiet', seed)
  await writeFiles(seed, {
    'README.md': 'Baselines\n',
    'tests/frameworks/hosts.spec.ts-snapshots/react-chromium-darwin.png': 'react v1',
    'tests/visual/components.spec.ts-snapshots/button-light-chromium-darwin.png': 'button v1'
  })
  await git(seed, 'add', '--all')
  await git(seed, 'commit', '--quiet', '--message', 'seed')

  const first = await git(seed, 'rev-parse', 'HEAD')

  await git(base, 'clone', '--quiet', '--bare', seed, remote)
  await git(remote, 'config', 'uploadpack.allowFilter', 'true')
  await mkdir(workspace)

  const repository = `file://${remote}`

  await writePin(workspace, { repository, revision: first })

  return { base, first, remote, repository, seed, workspace }
}

test('the repository pins a full revision of the baselines repository', async () => {
  const pin = await readPin(root)

  assert.equal(pin.repository, 'https://github.com/santi020k/lumen-visual-baselines.git')
  assert.match(pin.revision, /^[0-9a-f]{40}$/u)
})

test('malformed pins are rejected', async t => {
  const { workspace, repository, first } = await setUp(t)

  await writePin(workspace, { repository, revision: first.slice(0, 12) })
  await assert.rejects(readPin(workspace), /40-character/u)

  await writePin(workspace, { repository: '--upload-pack=touch', revision: first })
  await assert.rejects(readPin(workspace), /repository URL/u)

  await writePin(workspace, { revision: first })
  await assert.rejects(readPin(workspace), /repository URL/u)
})

test('a suite fetches only its own folder at the pinned commit', async t => {
  const { first, remote, workspace } = await setUp(t)
  const checkout = join(workspace, checkoutFolder)

  assert.equal(await fetchBaselines(workspace, ['framework-visual']), first)
  assert.deepEqual(await listFiles(checkout), [
    'README.md',
    'tests/frameworks/hosts.spec.ts-snapshots/react-chromium-darwin.png'
  ])
  assert.equal(await git(checkout, 'rev-list', '--count', 'HEAD'), '1')

  await fetchBaselines(workspace, ['visual'])
  assert.deepEqual(await listFiles(checkout), [
    'README.md',
    'tests/frameworks/hosts.spec.ts-snapshots/react-chromium-darwin.png',
    'tests/visual/components.spec.ts-snapshots/button-light-chromium-darwin.png'
  ])

  // A checkout already at the pin with every folder needs no network.
  await rename(remote, `${remote}.offline`)
  assert.equal(await fetchBaselines(workspace), first)
})

test('unknown suites are rejected', async t => {
  const { workspace } = await setUp(t)

  await assert.rejects(fetchBaselines(workspace, ['visuals']), /Unknown visual suite "visuals"/u)
})

test('a new pin moves the checkout, but never over unpublished screenshots', async t => {
  const { seed, workspace, repository, remote } = await setUp(t)
  const checkout = join(workspace, checkoutFolder)
  const button = join(checkout, 'tests/visual/components.spec.ts-snapshots/button-light-chromium-darwin.png')

  await fetchBaselines(workspace, ['visual'])
  await writeFiles(seed, { 'tests/visual/components.spec.ts-snapshots/button-light-chromium-darwin.png': 'button v2' })
  await git(seed, 'commit', '--quiet', '--all', '--message', 'refresh')
  await git(seed, 'push', '--quiet', remote, 'main')

  const second = await git(seed, 'rev-parse', 'HEAD')

  await writePin(workspace, { repository, revision: second })
  await writeFile(button, 'local edit')
  await assert.rejects(fetchBaselines(workspace, ['visual']), /aren't published/u)

  await git(checkout, 'checkout', '--', '.')
  assert.equal(await fetchBaselines(workspace, ['visual']), second)
  assert.equal(await readFile(button, 'utf8'), 'button v2')
})

test('publishing commits the updated screenshots, pushes them and pins the new commit', async t => {
  const { first, remote, repository, workspace } = await setUp(t)
  const checkout = join(workspace, checkoutFolder)

  await fetchBaselines(workspace, ['framework-visual'])
  assert.equal(await pushBaselines(workspace, 'test: nothing changed'), undefined)

  await writeFiles(checkout, {
    'tests/frameworks/hosts.spec.ts-snapshots/elements-chromium-darwin.png': 'elements v1',
    'tests/frameworks/hosts.spec.ts-snapshots/react-chromium-darwin.png': 'react v2'
  })

  const revision = await pushBaselines(workspace, 'test: refresh the framework hosts')

  assert.notEqual(revision, first)
  assert.equal(await git(remote, 'rev-parse', 'main'), revision)
  assert.deepEqual(await readPin(workspace), { repository, revision })
  // Folders outside the sparse checkout keep their screenshots in the new commit.
  assert.equal(
    await git(remote, 'show', 'main:tests/visual/components.spec.ts-snapshots/button-light-chromium-darwin.png'),
    'button v1'
  )
  assert.equal(
    await git(remote, 'show', 'main:tests/frameworks/hosts.spec.ts-snapshots/react-chromium-darwin.png'),
    'react v2'
  )
})

test('publishing over a newer remote commit keeps the screenshots uncommitted', async t => {
  const { first, remote, repository, seed, workspace } = await setUp(t)
  const checkout = join(workspace, checkoutFolder)

  await fetchBaselines(workspace, ['visual'])
  await writeFiles(seed, { 'tests/visual/components.spec.ts-snapshots/button-light-chromium-darwin.png': 'button v2' })
  await git(seed, 'commit', '--quiet', '--all', '--message', 'someone else')
  await git(seed, 'push', '--quiet', remote, 'main')
  await writeFiles(checkout, { 'tests/visual/components.spec.ts-snapshots/button-light-chromium-darwin.png': 'mine' })

  await assert.rejects(pushBaselines(workspace, 'test: refresh'), /moved past/u)
  assert.equal(await git(checkout, 'rev-parse', 'HEAD'), first)
  assert.match(await git(checkout, 'status', '--porcelain'), /button-light-chromium-darwin\.png/u)
  assert.deepEqual(await readPin(workspace), { repository, revision: first })
})
