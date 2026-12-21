import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { copyFile, lstat, mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

import { packagePlugin, readCandidateSource } from '../apps/figma-plugin/scripts/package.mjs'

import { archiveStagedPlugin } from './lib/plugin-archive.mjs'

const execute = promisify(execFile)
const root = resolve(import.meta.dirname, '..')
const readJson = async path => JSON.parse(await readFile(join(root, path), 'utf8'))

// Hash the whole handoff, including hidden Claude metadata and the exact listing images.
const writeChecksums = async directory => {
  const lines = []

  for (const name of (await readdir(directory, { recursive: true })).sort()) {
    const path = join(directory, name)
    const entry = await lstat(path)

    if (entry.isDirectory()) continue

    assert.ok(entry.isFile(), `Unexpected candidate entry: ${name}`)

    const hash = createHash('sha256')
      .update(await readFile(path))
      .digest('hex')

    lines.push(`${hash}  ${name}\n`)
  }

  await writeFile(join(directory, 'SHA256SUMS'), lines.join(''), { flag: 'wx' })
}

const packageLibraryInstaller = async (figma, directory) => {
  const staging = await mkdtemp(join(tmpdir(), 'lumen-figma-library-'))

  try {
    for (const name of ['manifest.json', 'code.js', 'README.md']) {
      await copyFile(join(figma, 'library-v7', name), join(staging, name))
    }

    await mkdir(directory)
    await archiveStagedPlugin(staging, join(directory, 'lumen-figma-library-v7.zip'))
  } finally {
    await rm(staging, { recursive: true, force: true })
  }
}

// The public ZIP, local marketplace and directory mirror each use different transports or skills.
// Package the tested Figma build separately from its one-time, write-capable library installer.
export const assemblePluginRelease = async (output, figma, source) => {
  await execute(process.execPath, [join(root, 'scripts/package-plugin.mjs'), '--output', output])
  await execute(process.execPath, [
    join(root, 'scripts/stage-claude-plugin.mjs'),
    root,
    join(output, 'claude-directory')
  ])

  const { metadata } = await packagePlugin(figma, source, join(output, 'figma'))
  const { version } = await readJson('plugins/lumen-ui/plugin.json')
  const { release } = await readJson('registry/release-manifest.json')
  const { meta } = await readJson('packages/mcp/data/lumen-data.json')
  const major = version.split('.')[0]
  const contract = await readJson(`registry/lumen-${major}-contract.json`)

  assert.equal(metadata.version.split('.')[0], major, 'Figma and agent plugin majors differ.')
  assert.equal(release.version.split('.')[0], major, 'Lumen and plugin majors differ.')
  assert.equal(meta.serverVersion, release.npm.packages['@santi020k/lumen-mcp'].version, 'Stale MCP catalog.')

  const listing = join(output, 'figma-community')

  await mkdir(join(listing, 'assets'), { recursive: true })

  const files = ['LISTING.md', 'assets/icon.png', 'assets/thumbnail.png', 'assets/themes.png', 'assets/workflow.png']

  for (const name of files) {
    await copyFile(join(figma, 'community', name), join(listing, name))
  }

  if (major === '7') await packageLibraryInstaller(figma, join(output, 'maintainers'))

  const candidate = {
    ...source,
    version: release.version,
    contractStatus: contract.status,
    agentPluginVersion: version,
    figmaPluginVersion: metadata.version,
    figmaPluginId: metadata.pluginId,
    mcpVersion: meta.serverVersion,
    catalogHash: meta.catalogHash
  }

  await writeFile(join(output, 'candidate.json'), `${JSON.stringify(candidate, null, 2)}\n`)
  await writeChecksums(output)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const source = await readCandidateSource(root)
  const parent = join(root, 'dist/plugins')
  const prefix = `candidate-${source.revision.slice(0, 12)}${source.dirty ? '-dirty' : ''}-`

  await mkdir(parent, { recursive: true })

  const output = await mkdtemp(join(parent, prefix))

  try {
    await assemblePluginRelease(output, join(root, 'apps/figma-plugin'), source)
    process.stdout.write(`Prepared local plugin candidates at ${output}. Nothing was published.\n`)
  } catch (error) {
    await rm(output, { recursive: true, force: true })
    throw error
  }
}
