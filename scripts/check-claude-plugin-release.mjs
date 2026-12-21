import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'

import { verifyHostedMcp, verifyPublishedMcp } from './check-hosted-mcp.mjs'

// An umbrella release can regenerate the workspace snapshot without publishing a new MCP.
// Read the data shipped by the pinned package, using only the verifier from the current checkout.
export const readClaudeReleaseSnapshot = (tag, cwd = process.cwd()) => {
  assert.match(tag, /^v[1-9]\d*\.\d+\.\d+$/u, 'Expected a stable Lumen tag.')

  const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).trim()
  const commit = name => git('rev-parse', '--verify', `refs/tags/${name}^{commit}`)
  const read = (revision, path) => JSON.parse(git('show', `${revision}:${path}`))
  const release = commit(tag)
  const { version } = read(release, 'packages/mcp/package.json')
  const major = tag.slice(1).split('.')[0]

  assert.match(version, /^[1-9]\d*\.\d+\.\d+$/u, 'Expected a stable MCP version.')
  assert.equal(version.split('.')[0], major, 'The MCP and Lumen release majors differ.')

  const pin = `@santi020k/lumen-mcp@${version}`

  for (const file of ['mcp.json', '.mcp.json']) {
    const server = read(release, `plugins/lumen-ui/${file}`).mcpServers.lumen

    assert.equal(server.command, 'npx')
    assert.deepEqual(server.args, ['-y', pin], `${file} must pin ${pin}.`)
  }

  const published = commit(pin)

  git('merge-base', '--is-ancestor', published, release)
  assert.equal(read(published, 'packages/mcp/package.json').version, version, 'MCP tag version mismatch.')

  const snapshot = read(published, 'packages/mcp/data/lumen-data.json')

  assert.equal(snapshot.meta.serverVersion, version, 'MCP snapshot version mismatch.')
  assert.equal(snapshot[`migrationV${major}`]?.status, 'approved', 'MCP release contract must be approved.')

  return snapshot
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const snapshot = readClaudeReleaseSnapshot(process.argv[2])

  await verifyPublishedMcp(snapshot.meta.serverVersion)
  await verifyHostedMcp(snapshot)
}
