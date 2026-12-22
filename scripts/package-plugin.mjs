import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { cp, lstat, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { promisify } from 'node:util'

import { archiveStagedPlugin } from './lib/plugin-archive.mjs'

const execute = promisify(execFile)
const root = resolve(import.meta.dirname, '..')
const source = join(root, 'plugins/lumen-ui')
const index = process.argv.indexOf('--output')

assert.ok(
  index < 0 || (process.argv[index + 1] && !process.argv[index + 1].startsWith('--')),
  '--output requires a directory.'
)

const output = index < 0 ? join(root, 'dist/plugins') : resolve(process.argv[index + 1])

await execute(process.execPath, [join(root, 'scripts/generate-plugin-package.mjs'), '--check'])

await execute(process.execPath, [join(root, 'scripts/check-plugin-package.mjs')])

const manifest = JSON.parse(await readFile(join(source, 'plugin.json'), 'utf8'))
const endpoint = 'https://mcp.lumen.santi020k.com/mcp'
const staging = await mkdtemp(join(tmpdir(), 'lumen-plugin-package-'))

await mkdir(output, { recursive: true })

try {
  const targets = ['codex', 'claude'].map(target => ({
    target,
    archive: join(output, `lumen-ui-${manifest.version}-${target}.zip`)
  }))

  for (const { archive } of targets) {
    await assert.rejects(lstat(archive), { code: 'ENOENT' }, `Archive already exists: ${archive}`)
  }

  for (const { target, archive } of targets) {
    const directory = join(staging, target)

    await mkdir(directory)

    for (const name of ['skills', 'assets']) await cp(join(source, name), join(directory, name), { recursive: true })

    if (target === 'codex') {
      await cp(join(source, 'plugin.json'), join(directory, 'plugin.json'))

      const configuration = {
        $schema: 'https://agent-plugins.org/schemas/1.0.0/mcp.schema.json',
        mcpServers: { lumen: { type: 'streamable-http', url: endpoint } }
      }

      await writeFile(join(directory, 'mcp.json'), `${JSON.stringify(configuration, null, 2)}\n`)

      await writeFile(
        join(directory, 'README.md'),
        `# Lumen UI ${manifest.version}\n\nThis plugin includes the build, review, and migration skills and connects to the public, read-only Lumen catalog at ${endpoint}. No Lumen account or API key is required. Run lumen_get_meta to check the current catalog version.\n`
      )
    } else {
      for (const name of [
        'plugin.json',
        'mcp.json',
        '.codex-plugin',
        '.claude-plugin',
        '.mcp.json',
        'agents',
        'README.md'
      ]) {
        await cp(join(source, name), join(directory, name), { recursive: true })
      }
    }

    await archiveStagedPlugin(directory, archive)

    process.stdout.write(`${target}: ${archive}\n`)
  }
} finally {
  await rm(staging, { recursive: true, force: true })
}
