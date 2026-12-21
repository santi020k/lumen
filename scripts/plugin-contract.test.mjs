import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

import { validatePluginContracts, validateReviewer, validateSkill } from './lib/plugin-contract.mjs'

const readJson = async path => JSON.parse(await readFile(new URL(`../${path}`, import.meta.url), 'utf8'))

const fixture = {
  buildSkill: await readFile(new URL('../skills/lumen-ui/SKILL.md', import.meta.url), 'utf8'),
  claude: await readJson('plugins/lumen-ui/.claude-plugin/plugin.json'),
  legacyMcp: await readJson('plugins/lumen-ui/.mcp.json'),
  mcpVersion: (await readJson('packages/mcp/package.json')).version,
  openai: await readJson('plugins/lumen-ui/.codex-plugin/plugin.json'),
  portable: await readJson('plugins/lumen-ui/plugin.json'),
  portableMcp: await readJson('plugins/lumen-ui/mcp.json')
}

test('portable manifests validate against the official offline schemas and client overlays', () => {
  validatePluginContracts(fixture)
})

test('guidance may use any YAML string style for the plugin major', () => {
  for (const quote of ['"', "'", '']) {
    const buildSkill = fixture.buildSkill.replaceAll(
      /^ {2}guidance-version: .+$/gmu,
      `  guidance-version: ${quote}${fixture.portable.version}${quote}`
    )

    validatePluginContracts({ ...fixture, buildSkill })
  }
})

test('rejects stale guidance and migration starters even when both client manifests agree', () => {
  const stale = structuredClone(fixture)

  stale.buildSkill = stale.buildSkill.replaceAll(/^ {2}guidance-version: .+$/gmu, '  guidance-version: "1.0.0"')

  assert.throws(() => validatePluginContracts(stale), /skill must target the plugin major/u)

  const prompts = structuredClone(fixture)
  const previous = ['Plan and verify my migration to Lumen 1.']

  prompts.portable.extensions['com.openai'].interface.defaultPrompt = previous
  prompts.openai.interface.defaultPrompt = previous

  assert.throws(() => validatePluginContracts(prompts), /migration starter must target the plugin major/u)
})

test('rejects divergent client versions and unpinned MCP configuration', () => {
  assert.throws(() => validatePluginContracts({ ...fixture, mcpVersion: '1.0.0' }), /Plugin and MCP majors differ/u)

  for (const client of ['openai', 'claude']) {
    const changed = structuredClone(fixture)

    changed[client].version = '0.1.0'

    assert.throws(() => validatePluginContracts(changed), /versions differ/u)
  }

  const changed = structuredClone(fixture)

  changed.portableMcp.mcpServers.lumen.args = ['-y', '@santi020k/lumen-mcp@latest']

  assert.throws(() => validatePluginContracts(changed), /pin the tested/u)
})

test('rejects invalid portable transports and unsupported metadata', () => {
  const changed = structuredClone(fixture)

  changed.portableMcp.mcpServers.lumen.type = 'http'

  assert.throws(() => validatePluginContracts(changed))

  const manifest = structuredClone(fixture)

  manifest.portable.skills = '../outside'

  assert.throws(() => validatePluginContracts(manifest))
})

test('the optional reviewer rejects mutation and execution tools', async () => {
  const source = await readFile(new URL('../plugins/lumen-ui/agents/lumen-reviewer.md', import.meta.url), 'utf8')

  validateReviewer(source)

  for (const tool of ['Write', 'Edit', 'Bash', 'Agent']) {
    assert.throws(() => validateReviewer(source.replace('tools: Read,', `tools: ${tool},`)), /read-only/u)
  }
})

test('the reviewer front matter keeps its preloaded skill list', async () => {
  const source = await readFile(new URL('../plugins/lumen-ui/agents/lumen-reviewer.md', import.meta.url), 'utf8')

  assert.throws(() => validateReviewer(source.replace('---\n', '---\n\n')), /blank lines/u)

  assert.throws(
    () => validateReviewer(source.replace('  - lumen-ui:lumen-review', '- lumen-ui:lumen-review')),
    /lumen-review/u
  )
})

test('every canonical skill has spec-compliant front matter', async () => {
  for (const name of ['lumen-ui', 'lumen-review', 'lumen-migrate']) {
    validateSkill(await readFile(new URL(`../skills/${name}/SKILL.md`, import.meta.url), 'utf8'), name)
  }
})

test('skill validation rejects front matter a Markdown formatter flattened', () => {
  const valid = '---\nname: demo\nmetadata:\n  guidance-version: "6.0.0"\ndescription: Build demos.\n---\n\n# Demo\n'

  validateSkill(valid, 'demo')

  assert.throws(() => validateSkill(valid.replace('---\nname', '---\n\nname'), 'demo'), /blank lines/u)

  assert.throws(
    () => validateSkill(valid.replace('  guidance-version', 'guidance-version'), 'demo'),
    /unsupported top-level/u
  )

  assert.throws(() => validateSkill(valid.replace('name: demo', 'name: other'), 'demo'), /named after its directory/u)

  assert.throws(() => validateSkill(valid.replace('description: Build demos.', 'description:'), 'demo'), /description/u)

  assert.throws(() => validateSkill(valid.replace('metadata:\n', 'metadata: x\n'), 'demo'), /map/u)

  assert.throws(() => validateSkill('# Demo\n', 'demo'), /front matter/u)
})

test('skill and reviewer validation rejects hidden characters and unquoted YAML structure', async () => {
  const valid = '---\nname: demo\nmetadata:\n  guidance-version: "6.0.0"\ndescription: Build demos.\n---\n\n# Demo\n'
  const reviewer = await readFile(new URL('../plugins/lumen-ui/agents/lumen-reviewer.md', import.meta.url), 'utf8')

  for (const hidden of ['\u200b', '\u202e', '\u{e0041}', '\ufeff']) {
    assert.throws(() => validateSkill(valid.replace('# Demo', `# Demo${hidden}`), 'demo'), /hidden character/u)
    assert.throws(
      () => validateSkill(valid.replace('Build demos.', `Build${hidden} demos.`), 'demo'),
      /hidden character/u
    )
    assert.throws(
      () => validateReviewer(reviewer.replace('Use the preloaded', `Use${hidden} the preloaded`)),
      /hidden/u
    )
  }

  assert.throws(
    () => validateSkill(valid.replace('Build demos.', 'Use when: building demos.'), 'demo'),
    /quote a value/u
  )
  assert.throws(() => validateSkill(valid.replace('Build demos.', 'Build demos #today'), 'demo'), /quote a value/u)
  assert.throws(() => validateSkill(valid.replace('Build demos.', '[Build] demos.'), 'demo'), /quote a value/u)
  assert.throws(() => validateSkill(valid.replace('"6.0.0"', 'version: 6'), 'demo'), /quote a value/u)

  validateSkill(valid.replace('Build demos.', '"Use when: building demos."'), 'demo')
  validateSkill(valid.replace('Build demos.', "'Build demos #today'"), 'demo')
  validateSkill(valid.replace('# Demo', '# Demo — café, naïve, 日本語'), 'demo')
})
