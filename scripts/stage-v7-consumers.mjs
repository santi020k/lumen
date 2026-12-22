// From Lumen: node scripts/stage-v7-consumers.mjs [7.0.0]
// With --packed <directory>, stage local tarballs separately from registry evidence.
// Prepare the published-consumer checks in docs/migrating-v6-to-v7.md. Never install or run consumer code.
// Each copy keeps the committed lockfile as a baseline. Resolve it with that copy's pnpm version
// and --no-frozen-lockfile before checking installed versions.
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { lstat, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

const execute = promisify(execFile)
const consumers = { auth: ['astro', 'elements'], fenix: ['astro', 'core', 'react'], site: ['astro'] }
const packageName = adapter => `@santi020k/lumen-${adapter}`
const packages = new Set(Object.values(consumers).flat().map(packageName))
const fields = ['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies']
const patch = 'patches/@santi020k__lumen-react@6.1.0.patch'

const requirePublished = async (version, request) => {
  assert.match(version, /^7\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/u, 'Pass an exact stable v7 version, e.g. 7.0.0')
  for (const name of packages) {
    const url = `https://registry.npmjs.org/${name.replaceAll('/', '%2f')}/${version}`
    const response = await request(url, { signal: AbortSignal.timeout(15_000) })
    assert.ok(response.ok, `Cannot verify ${name}@${version} on npm (HTTP ${response.status})`)
    const manifest = await response.json()
    assert.equal(manifest.name, name, `Unexpected package from ${url}`)
    assert.equal(manifest.version, version, `Unexpected version from ${url}`)
    assert.ok(manifest.dist?.tarball, `Missing tarball for ${name}@${version}`)
  }
}

// The three workspaces use block catalogs with one scalar per line. Preserve unrelated settings,
// comments and overrides. Stop on unfamiliar Lumen entries instead of guessing at their structure.
const rewriteWorkspace = (source, consumer, version) => {
  let section = ''
  let patchHeader = -1
  let otherPatches = false
  let removePatch = false
  const lines = []
  for (const line of source.split('\n')) {
    const entry = line.trim()
    if (entry && !entry.startsWith('#') && !line.startsWith(' ')) {
      section = entry
      if (entry === 'patchedDependencies:') patchHeader = lines.length
    }
    if (entry.startsWith('#') || !line.includes('@santi020k/lumen')) {
      if (section === 'patchedDependencies:' && line.startsWith(' ') && entry && !entry.startsWith('#'))
        otherPatches = true
      lines.push(line)
      continue
    }
    const colon = line.indexOf(':')
    const key = line.slice(0, colon).trim().replaceAll(/['"]/gu, '')
    if (consumer === 'fenix' && section === 'patchedDependencies:' && key === '@santi020k/lumen-react@6.1.0') {
      assert.equal(line.slice(colon + 1).trim(), patch, 'Unexpected Fenix patch path')
      removePatch = true
      continue
    }
    assert.ok(['catalog:', 'catalogs:'].includes(section) && packages.has(key), `Review ${consumer} entry: ${entry}`)
    lines.push(`${line.slice(0, colon + 1)} ${version}`)
  }
  if (removePatch && !otherPatches) lines.splice(patchHeader, 1)
  return { removePatch, text: lines.join('\n') }
}

// Keep manifest and peer ranges on the exact version. Override resolution at the workspace
// root, including the transitive Core dependency, so a trial cannot mix local and registry builds.
export const withPackedOverrides = (text, archives) => {
  const lines = text.split('\n')
  const headers = lines.flatMap((line, index) => (line.trimEnd() === 'overrides:' ? [index] : []))
  assert.ok(headers.length <= 1, 'Multiple overrides sections')
  if (!headers.length) {
    assert.ok(!lines.some(line => line.startsWith('overrides:')), 'Expected block overrides')
    lines.push('overrides:')
  }
  const entries = archives.map(({ name, archive }) => `  ${JSON.stringify(name)}: ${JSON.stringify(`file:${archive}`)}`)
  lines.splice((headers[0] ?? lines.length - 1) + 1, 0, ...entries)
  return `${lines.join('\n')}\n`
}

const prepareCopy = async (source, directory, consumer, version, archives) => {
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_')))
  const git = async (...args) => (await execute('git', args, { cwd: source, env })).stdout.trimEnd()
  assert.equal(await git('rev-parse', '--show-prefix'), '', `Expected a Git root at ${source}`)
  const revision = await git('rev-parse', '--verify', 'HEAD')
  const archive = `${directory}.tar`
  await mkdir(directory)
  await git('archive', '--format=tar', `--output=${archive}`, revision)
  await execute('tar', ['-xf', archive, '-C', directory])
  await rm(archive)

  // Read the immutable tree listing so a tracked symlink cannot provide a parent directory.
  const files = new Set((await git('ls-tree', '-r', '-z', '--name-only', revision)).split('\0'))
  const file = async name => {
    const path = join(directory, name)
    assert.ok(files.has(name) && (await lstat(path)).isFile(), `Expected a regular file: ${consumer}/${name}`)
    return path
  }

  // The integration fix may still be uncommitted in Fenix. Apply only the two known
  // phone-only imports to its disposable copy and disclose each edit in the report.
  const migratedPhoneImports = []
  if (consumer === 'fenix') {
    for (const name of [
      'apps/cartera/shared/phone.ts',
      'apps/cuentas/shared/phone.ts',
      'apps/cartera/src/components/PhoneField.tsx'
    ]) {
      if (!files.has(name)) continue
      const path = await file(name)
      const source = await readFile(path, 'utf8')
      const lines = source.split('\n')
      const updated = lines
        .map(line => {
          const clean = line.trim()
          if (
            clean !== "import { getLumenPhoneCountry, resolveLumenPhoneNumber } from '@santi020k/lumen-core'" &&
            clean !==
              "import { getLumenPhoneCountry, resolveLumenPhoneNumber, sanitizeLumenPhoneInput } from '@santi020k/lumen-core'"
          )
            return line
          return line.replaceAll("'@santi020k/lumen-core'", "'@santi020k/lumen-core/phone'")
        })
        .join('\n')
      if (updated !== source) {
        await writeFile(path, updated)
        migratedPhoneImports.push(name)
      }
    }
  }

  const pinned = new Set()
  let packageManager
  for (const name of files) {
    if (name !== 'package.json' && !name.endsWith('/package.json')) continue
    const path = await file(name)
    const manifest = JSON.parse(await readFile(path, 'utf8'))
    if (name === 'package.json') packageManager = manifest.packageManager
    let changed = false
    for (const field of fields) {
      for (const dependency of Object.keys(manifest[field] ?? {})) {
        if (dependency !== '@santi020k/lumen' && !dependency.startsWith('@santi020k/lumen-')) continue
        assert.ok(packages.has(dependency), `Unverified dependency in ${consumer}/${name}: ${dependency}`)
        manifest[field][dependency] = version
        pinned.add(dependency)
        changed = true
      }
    }
    if (changed) await writeFile(path, `${JSON.stringify(manifest, null, 2)}\n`)
  }
  assert.match(packageManager, /^pnpm@\d+\.\d+\.\d+/u, `Missing pnpm version in ${consumer}`)
  for (const adapter of consumers[consumer]) {
    assert.ok(pinned.has(packageName(adapter)), `Missing ${adapter} in ${consumer}`)
  }

  const workspace = await file('pnpm-workspace.yaml')
  const { text, removePatch } = rewriteWorkspace(await readFile(workspace, 'utf8'), consumer, version)
  if (removePatch) await rm(await file(patch))
  const local = archives?.filter(({ name }) => pinned.has(name) || name === packageName('core'))
  await writeFile(workspace, local ? withPackedOverrides(text, local) : text)
  return {
    consumer,
    directory,
    migratedPhoneImports,
    packageManager,
    packages: [...pinned].sort(),
    removedPatch: removePatch,
    revision
  }
}

const stageCopies = async (version, siblings, archives) => {
  const root = await mkdtemp(join(tmpdir(), 'lumen-v7-consumers-'))
  try {
    const trials = []
    for (const name of Object.keys(consumers)) {
      trials.push(await prepareCopy(join(siblings, name), join(root, name), name, version, archives))
    }
    return { root, trials, version, source: archives ? 'local-tarballs' : 'npm' }
  } catch (error) {
    await rm(root, { force: true, recursive: true })
    throw error
  }
}

export const stageConsumers = async (version, siblings = resolve(import.meta.dirname, '../..'), request = fetch) => {
  await requirePublished(version, request)
  return stageCopies(version, siblings)
}

export const stagePackedConsumers = async (directory, siblings = resolve(import.meta.dirname, '../..')) => {
  const version = '7.0.0'
  const archives = []
  for (const name of packages) {
    const archive = resolve(directory, `${name.slice(1).replaceAll('/', '-')}-${version}.tgz`)
    assert.ok((await lstat(archive)).isFile(), `Missing archive for ${name}`)
    const { stdout } = await execute('tar', ['-xOf', archive, 'package/package.json'])
    const manifest = JSON.parse(stdout)
    assert.equal(manifest.name, name, `Unexpected package in ${archive}`)
    assert.equal(manifest.version, version, `Unexpected version in ${archive}`)
    archives.push({ archive, name })
  }
  return stageCopies(version, siblings, archives)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const packed = process.argv[2] === '--packed'
  assert.ok(
    packed ? process.argv.length === 4 : process.argv.length <= 3,
    'Usage: node scripts/stage-v7-consumers.mjs [7.0.0 | --packed <directory>]'
  )
  const report = packed ? await stagePackedConsumers(process.argv[3]) : await stageConsumers(process.argv[2] ?? '7.0.0')
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`)
}
