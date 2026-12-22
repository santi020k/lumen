import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'

import { agentFixture, readAgentCatalog, requireOlderReact } from './evaluate-ai-agents.mjs'

const temporaryDirectory = async context => {
  const directory = await mkdtemp(join(tmpdir(), 'lumen-agent-fixtures-'))

  context.after(() => rm(directory, { force: true, recursive: true }))

  return directory
}

test('matches independent adapter and server versions and opts into the complete local catalog', async context => {
  const workspace = await temporaryDirectory(context)
  const adapters = { '@santi020k/lumen-elements': '7.0.0', '@santi020k/lumen-react': '7.1.0' }
  const serverVersion = '7.0.2'
  const packageVersions = { ...adapters, '@santi020k/lumen-mcp': serverVersion }
  const meta = { catalogHash: 'fixture', packageVersions, serverVersion }
  const snapshot = join(workspace, 'packages/mcp/data/lumen-data.json')

  for (const [name, version] of Object.entries(packageVersions)) {
    const directory = join(workspace, 'packages', name.slice('@santi020k/lumen-'.length))

    await mkdir(directory, { recursive: true })
    await writeFile(join(directory, 'package.json'), JSON.stringify({ name, version }))
  }

  await mkdir(join(workspace, 'packages/mcp/data'))
  await writeFile(snapshot, JSON.stringify({ meta }))

  const catalog = await readAgentCatalog(workspace)
  const connected = agentFixture({ kind: 'react', mcp: true }, catalog)

  assert.deepEqual(catalog, { adapters, catalogHash: 'fixture', serverVersion })
  assert.deepEqual(connected.dependencies, adapters)
  assert.deepEqual(connected.mcpServers.lumen.args.slice(1), ['--target', 'all'])
  assert.deepEqual(agentFixture({ kind: 'elements', mcp: false }, catalog).mcpServers, {})
  assert.deepEqual(agentFixture({ kind: 'review', mcp: true }, catalog).dependencies, {
    '@santi020k/lumen-react': '3.0.1'
  })

  await writeFile(snapshot, JSON.stringify({ meta: { ...meta, serverVersion: '6.0.0' } }))
  await assert.rejects(readAgentCatalog(workspace), /Stale MCP server version/u)

  packageVersions['@santi020k/lumen-react'] = '6.0.0'
  await writeFile(snapshot, JSON.stringify({ meta }))
  await assert.rejects(readAgentCatalog(workspace), /Regenerate the MCP snapshot/u)
})

test('requires the older React artifact only for reviews and rejects the wrong package or version', async context => {
  const directory = await temporaryDirectory(context)
  const writeManifest = (name, version) => writeFile(join(directory, 'package.json'), JSON.stringify({ name, version }))

  await assert.rejects(requireOlderReact(), /--older-package/u)
  await writeManifest('@santi020k/lumen-elements', '3.0.1')
  await assert.rejects(requireOlderReact(directory), /lumen-react/u)
  await writeManifest('@santi020k/lumen-react', '7.0.0')
  await assert.rejects(requireOlderReact(directory), /3\.0\.1/u)
  await writeManifest('@santi020k/lumen-react', '3.0.1')
  await requireOlderReact(directory)
})
