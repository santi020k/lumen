import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { access, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { promisify } from 'node:util'

import { stageConsumers, stagePackedConsumers, withPackedOverrides } from './stage-v7-consumers.mjs'

test('keeps unrelated overrides while pinning local archives, even with spaces in the path', () => {
  const input = 'packages:\n  - apps/*\noverrides:\n  other: 1.0.0\n'
  const archives = [{ name: '@santi020k/lumen-core', archive: '/tmp/local builds/core.tgz' }]
  const output = withPackedOverrides(input, archives)
  assert.ok(output.includes('  "@santi020k/lumen-core": "file:/tmp/local builds/core.tgz"'))
  assert.ok(output.includes('  other: 1.0.0'))
  assert.equal(output.split('overrides:').length, 2)
  assert.throws(() => withPackedOverrides('overrides: {}', archives), /block overrides/u)
})

const execute = promisify(execFile)
const version = '7.0.0'
const patch = 'patches/@santi020k__lumen-react@6.1.0.patch'
const published = url => {
  const name = decodeURIComponent(new URL(url).pathname.split('/')[1])
  return Response.json({ dist: { tarball: `https://registry.npmjs.org/${name}/-/example.tgz` }, name, version })
}

test('requires an exact v7 release and matching npm metadata before accessing sibling projects', async () => {
  for (const invalid of ['latest', '^7.0.0', '6.1.0', '7.0.0-rc.1', `7.${'0'.repeat(100_000)}`]) {
    await assert.rejects(
      stageConsumers(invalid, '/missing', () => assert.fail('Unexpected lookup')),
      /exact stable v7/u
    )
  }

  await assert.rejects(
    stageConsumers(version, '/missing', () => new Response(null, { status: 404 })),
    /HTTP 404/u
  )
  await assert.rejects(stageConsumers('7.0.1', '/missing', published), /Unexpected version/u)
})

const fixture = async (root, consumer, packages) => {
  const cwd = join(root, consumer)
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_')))
  const git = (...args) => execute('git', args, { cwd, env: { ...env, GIT_CONFIG_GLOBAL: '/dev/null' } })
  await mkdir(join(cwd, 'packages/ui'), { recursive: true })
  await git('init', '--quiet')
  const workspace = ['packages:', '  - packages/*', 'catalog:', '  react: 19.0.0']
  const dependencies = { react: 'catalog:' }
  for (const adapter of packages) {
    const name = `@santi020k/lumen-${adapter}`
    dependencies[name] = consumer === 'fenix' ? '6.1.0' : 'catalog:'
    if (consumer !== 'fenix') workspace.push(`  "${name}": 6.1.0`)
  }
  if (consumer === 'fenix') {
    workspace.push('patchedDependencies:', `  "@santi020k/lumen-react@6.1.0": ${patch}`)
    await mkdir(join(cwd, 'patches'))
    await writeFile(join(cwd, patch), 'Workspace panel CSS')
    await mkdir(join(cwd, 'apps/cartera/shared'), { recursive: true })
    await writeFile(
      join(cwd, 'apps/cartera/shared/phone.ts'),
      "import { getLumenPhoneCountry, resolveLumenPhoneNumber } from '@santi020k/lumen-core'\n"
    )
  }
  await writeFile(join(cwd, 'pnpm-workspace.yaml'), workspace.join('\n'))
  await writeFile(join(cwd, 'package.json'), JSON.stringify({ packageManager: 'pnpm@12.0.0' }))
  await writeFile(
    join(cwd, 'packages/ui/package.json'),
    JSON.stringify({ dependencies, peerDependencies: { '@santi020k/lumen-astro': '>=6 <7' } })
  )
  await git('add', '.')
  await git('-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.org', 'commit', '--quiet', '-m', 'Fixture')
  await writeFile(join(cwd, 'package.json'), 'local changes')
}

test('stages committed copies, pins peers and catalogs, and removes only the trial patch', async t => {
  const source = await mkdtemp(join(tmpdir(), 'lumen-v7-sources-'))
  t.after(() => rm(source, { force: true, recursive: true }))
  await fixture(source, 'auth', ['astro', 'elements'])
  await fixture(source, 'fenix', ['astro', 'core', 'react'])
  await fixture(source, 'site', ['astro'])

  const requests = new Set()
  const { root, trials } = await stageConsumers(version, source, url => {
    requests.add(url)
    return published(url)
  })
  t.after(() => rm(root, { force: true, recursive: true }))

  assert.equal(requests.size, 4)
  assert.deepEqual(
    trials.map(trial => trial.consumer),
    ['auth', 'fenix', 'site']
  )
  for (const { consumer, directory, packageManager, removedPatch, revision } of trials) {
    assert.match(revision, /^[a-f0-9]{40}$/u)
    assert.equal(packageManager, 'pnpm@12.0.0')
    assert.equal(removedPatch, consumer === 'fenix')
    const read = path => readFile(join(directory, path), 'utf8')
    const manifest = JSON.parse(await read('packages/ui/package.json'))
    assert.equal(manifest.peerDependencies['@santi020k/lumen-astro'], version)
    assert.equal(manifest.dependencies.react, 'catalog:')
    assert.equal(manifest.dependencies['@santi020k/lumen-astro'], version)
    const workspace = await read('pnpm-workspace.yaml')
    assert.ok(workspace.includes('react: 19.0.0'))
    assert.ok(!workspace.includes('patchedDependencies:'))
    if (consumer !== 'fenix') assert.ok(workspace.includes('"@santi020k/lumen-astro": 7.0.0'))
    assert.equal(await readFile(join(source, consumer, 'package.json'), 'utf8'), 'local changes')
  }
  await assert.rejects(access(join(root, 'fenix', patch)), { code: 'ENOENT' })
  const phone = 'fenix/apps/cartera/shared/phone.ts'
  assert.ok((await readFile(join(root, phone), 'utf8')).includes('@santi020k/lumen-core/phone'))
  assert.ok(!(await readFile(join(source, phone), 'utf8')).includes('@santi020k/lumen-core/phone'))
  assert.deepEqual(trials.find(trial => trial.consumer === 'fenix')?.migratedPhoneImports, [
    'apps/cartera/shared/phone.ts'
  ])
  assert.equal(await readFile(join(source, 'fenix', patch), 'utf8'), 'Workspace panel CSS')
})

test('stages local tarballs separately and rejects a stale manifest before reading siblings', async t => {
  const source = await mkdtemp(join(tmpdir(), 'lumen-v7-packed-'))
  t.after(() => rm(source, { force: true, recursive: true }))
  const directory = join(source, 'local archives')
  await mkdir(join(directory, 'package'), { recursive: true })
  const pack = async (adapter, manifestVersion) => {
    const name = `@santi020k/lumen-${adapter}`
    const archive = join(directory, `santi020k-lumen-${adapter}-${version}.tgz`)
    await writeFile(join(directory, 'package/package.json'), JSON.stringify({ name, version: manifestVersion }))
    await execute('tar', ['-czf', archive, '-C', directory, 'package/package.json'])
    return archive
  }
  const adapters = ['astro', 'elements', 'core', 'react']
  for (const adapter of adapters) await pack(adapter, version)
  await pack('core', '6.1.0')
  await assert.rejects(stagePackedConsumers(directory, source), /Unexpected version/u)
  const core = await pack('core', version)

  await fixture(source, 'auth', ['astro', 'elements'])
  await fixture(source, 'fenix', ['astro', 'core', 'react'])
  await fixture(source, 'site', ['astro'])
  const report = await stagePackedConsumers(directory, source)
  t.after(() => rm(report.root, { force: true, recursive: true }))
  assert.equal(report.source, 'local-tarballs')
  assert.equal(report.trials.length, 3)
  for (const trial of report.trials) {
    const workspace = await readFile(join(trial.directory, 'pnpm-workspace.yaml'), 'utf8')
    assert.ok(workspace.includes(`"@santi020k/lumen-core": "file:${core}"`))
    const expected = new Set([...trial.packages, '@santi020k/lumen-core'])
    assert.equal(workspace.split('file:').length - 1, expected.size)
    for (const name of expected) assert.ok(workspace.includes(`"${name}": "file:`))
  }
})
