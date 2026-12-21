import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { copyFile, cp, mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, relative, resolve } from 'node:path'
import test from 'node:test'
import { promisify } from 'node:util'

import { assemblePluginRelease } from './package-plugin-release.mjs'
import { assertDirectoryText, keepMarkdownLinks, markdownLinkTargets } from './stage-claude-plugin.mjs'

const execute = promisify(execFile)
const root = resolve(import.meta.dirname, '..')
const source = join(root, 'plugins/lumen-ui')
const manifest = JSON.parse(await readFile(join(source, 'plugin.json'), 'utf8'))
const readArchive = async (archive, path) => JSON.parse((await execute('unzip', ['-p', archive, path])).stdout)

test('the Claude directory stages only hosted workflows, public metadata and reviewed references', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'lumen-claude-directory-'))
  const output = join(directory, 'plugin')
  const read = path => readFile(join(output, path), 'utf8')

  try {
    await execute(process.execPath, [join(root, 'scripts/stage-claude-plugin.mjs'), root, output])

    const listing = JSON.parse(await read('.claude-plugin/plugin.json'))

    assert.equal(listing.version, manifest.version)
    assert.equal(listing.privacyPolicyUrl, manifest.extensions['com.openai'].interface.privacyPolicyURL)
    assert.equal(listing.icon, './.claude-plugin/icon.png')
    assert.deepEqual(await readFile(join(output, listing.icon)), await readFile(join(source, 'assets/icon.png')))
    assert.doesNotMatch(JSON.stringify(listing), /\$schema|\.mcp\.json|agents\//u)
    assert.deepEqual(JSON.parse(await read('.mcp.json')), {
      mcpServers: { lumen: { type: 'http', url: 'https://mcp.lumen.santi020k.com/mcp' } }
    })
    assert.match(await read('README.md'), /https:\/\/mcp\.lumen\.santi020k\.com\/mcp/u)
    assert.equal(await read('LICENSE'), await readFile(join(root, 'LICENSE'), 'utf8'))

    const reviewer = await read('agents/lumen-reviewer.md')

    assert.match(reviewer, /^tools: Read, Glob, Grep$/mu)
    assert.doesNotMatch(reviewer, /mcp__|\$|^skills:/mu)

    const entries = await readdir(output, { recursive: true, withFileTypes: true })
    const files = entries
      .filter(entry => entry.isFile())
      .map(entry => relative(output, join(entry.parentPath, entry.name)).replaceAll('\\', '/'))

    assert.deepEqual(files.sort(), [
      '.claude-plugin/icon.png',
      '.claude-plugin/plugin.json',
      '.mcp.json',
      'LICENSE',
      'README.md',
      'agents/lumen-reviewer.md',
      'skills/lumen-migrate/SKILL.md',
      'skills/lumen-review/SKILL.md',
      'skills/lumen-ui/SKILL.md',
      'skills/lumen-ui/references/component-selection.md',
      'skills/lumen-ui/references/data-visualization.md',
      'skills/lumen-ui/references/design-system.md'
    ])

    const build = await read('skills/lumen-ui/SKILL.md')
    const review = await read('skills/lumen-review/SKILL.md')

    assert.match(build, /lumen_get_native_components/u)
    assert.match(build, /\]\(references\/component-selection\.md\)/u)
    assert.match(review, /lumen_check_compatibility/u)
    assert.doesNotMatch(review, /fix them before handoff/u)
    assert.match(await read('skills/lumen-migrate/SKILL.md'), /lumen_get_migration/u)

    const designSystem = await read('skills/lumen-ui/references/design-system.md')

    assert.match(designSystem, /^## Choose a web composition$/mu)
    assert.match(designSystem, /The design playground lets you compare/u)
    assert.doesNotMatch(designSystem, /\]\((?!(?:component-selection|data-visualization|design-system)\.md\))/u)
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})

test('README disclosure matches whole Markdown link targets only', () => {
  const endpoint = 'https://mcp.lumen.santi020k.com/mcp'
  const links = markdownLinkTargets(
    `Queries go to [Lumen MCP](${endpoint}). See [privacy](https://lumen.santi020k.com/privacy).`
  )

  assert.deepEqual([...links], [endpoint, 'https://lumen.santi020k.com/privacy'])
  assert.equal(markdownLinkTargets(`[Lookalike](https://evil.example/?next=${endpoint})`).has(endpoint), false)
  assert.equal(markdownLinkTargets(`Plain text ${endpoint} is not a link.`).size, 0)
  assert.equal(markdownLinkTargets('[unterminated](https://example.com').size, 0)
  assert.equal(markdownLinkTargets(`Missing opening bracket](${endpoint})`).size, 0)
  assert.equal(markdownLinkTargets(`](${endpoint})`).size, 0)
  assert.equal(markdownLinkTargets(`Empty label [](${endpoint})`).size, 0)
  assert.equal(markdownLinkTargets(`[text] then ](${endpoint})`).size, 0)
  assert.equal(markdownLinkTargets(`[](x ](${endpoint})`).size, 0)

  const adversarial = `${'](['.repeat(50_000)}${'('.repeat(50_000)}`
  const started = performance.now()

  markdownLinkTargets(adversarial)
  assert.ok(performance.now() - started < 1_000, 'Link scanning stays linear on adversarial input.')
})

test('staged references keep links to staged references and unlink everything else', () => {
  const kept = new Set(['design-system.md'])

  assert.equal(
    keepMarkdownLinks('See [colors](design-system.md) and [a brief](design-brief.md).', kept),
    'See [colors](design-system.md) and a brief.'
  )
  assert.equal(keepMarkdownLinks('The [playground](https://example.org/guide) helps.', kept), 'The playground helps.')
  assert.equal(keepMarkdownLinks('Keep [x] and a [link](x.md', kept), 'Keep [x] and a [link](x.md')
  assert.equal(keepMarkdownLinks('Nested [outer [inner](x.md) text', kept), 'Nested [outer inner text')
  assert.equal(keepMarkdownLinks('[text] then ](x.md)', kept), '[text] then ](x.md)')
  assert.equal(keepMarkdownLinks('[](x ](x.md)', kept), '[](x ](x.md)')

  const adversarial = `${'](a)'.repeat(50_000)}${'[b]('.repeat(50_000)}`
  const started = performance.now()

  keepMarkdownLinks(adversarial, kept)
  assert.ok(performance.now() - started < 1_000, 'Link filtering stays linear on adversarial input.')
})

test('directory text rejects local instructions even in examples and keeps bundled Markdown links', () => {
  for (const text of [
    'Read AGENTS.md',
    './.mcp.json',
    '$TOKEN',
    `\${CLAUDE_PLUGIN_ROOT}`,
    'pnpm add example',
    'npx example',
    '/plugin install lumen-ui',
    'Use lumen_get_project',
    'Pass projectPath'
  ]) {
    for (const path of ['README.md', 'skills/lumen-ui/SKILL.md']) {
      assert.throws(() => assertDirectoryText(path, `Example\n${text}`), /:2 contains unsupported directory text/u)
    }
  }

  for (const text of ['https://example.org', 'example.org', 'hello@example.org', 'window.top']) {
    assert.throws(() => assertDirectoryText('guide.md', text), /guide\.md:1/u)
  }

  assertDirectoryText('README.md', '[Privacy](https://example.org/privacy)')
  assertDirectoryText('guide.md', '[Components](references/component-selection.md)')
  assert.throws(() => assertDirectoryText('guide.md', `](${'x'.repeat(100_000)}.com)`), /guide\.md:1/u)
})

test('builds a hosted Codex upload and a version-pinned Claude package with the same skills', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'lumen-plugin-test-'))

  try {
    await execute(process.execPath, [join(root, 'scripts/package-plugin.mjs'), '--output', directory])

    const codex = join(directory, `lumen-ui-${manifest.version}-codex.zip`)
    const claude = join(directory, `lumen-ui-${manifest.version}-claude.zip`)

    assert.deepEqual(await readArchive(codex, 'plugin.json'), manifest)

    const readme = (await execute('unzip', ['-p', codex, 'README.md'])).stdout

    assert.ok(readme.startsWith(`# Lumen UI ${manifest.version}\n`))

    assert.match(readme, /lumen_get_meta/u)

    assert.doesNotMatch(readme, /Publish the tested Lumen/u)

    assert.deepEqual(await readArchive(codex, 'mcp.json'), {
      $schema: 'https://agent-plugins.org/schemas/1.0.0/mcp.schema.json',
      mcpServers: { lumen: { type: 'streamable-http', url: 'https://mcp.lumen.santi020k.com/mcp' } }
    })

    assert.deepEqual(
      await readArchive(claude, '.mcp.json'),
      JSON.parse(await readFile(join(source, '.mcp.json'), 'utf8'))
    )

    assert.equal((await readArchive(claude, '.claude-plugin/plugin.json')).version, manifest.version)

    const paths = (await execute('unzip', ['-Z', '-1', codex])).stdout.split('\n').filter(Boolean)

    assert.ok(
      paths.every(
        path =>
          ['plugin.json', 'mcp.json', 'README.md'].includes(path) ||
          path.startsWith('skills/') ||
          path.startsWith('assets/')
      )
    )

    for (const skill of ['lumen-ui', 'lumen-review', 'lumen-migrate']) {
      const path = `skills/${skill}/SKILL.md`
      const expected = await readFile(join(source, path), 'utf8')

      assert.equal((await execute('unzip', ['-p', codex, path])).stdout, expected)

      assert.equal((await execute('unzip', ['-p', claude, path])).stdout, expected)
    }
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})

test('never replaces an existing distribution archive', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'lumen-plugin-preserve-'))
  const archive = join(directory, `lumen-ui-${manifest.version}-claude.zip`)

  try {
    await mkdir(directory, { recursive: true })

    await writeFile(archive, 'existing release evidence')

    await assert.rejects(
      execute(process.execPath, [join(root, 'scripts/package-plugin.mjs'), '--output', directory]),
      /Archive already exists/u
    )

    assert.equal(await readFile(archive, 'utf8'), 'existing release evidence')

    assert.deepEqual(await readdir(directory), [`lumen-ui-${manifest.version}-claude.zip`])
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})

test('release candidates keep tools separate, preserve the Git identity and reproduce the checksums', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'lumen-plugin-candidate-'))

  t.after(() => rm(directory, { recursive: true, force: true }))

  const app = join(root, 'apps/figma-plugin')
  const figma = join(directory, 'app')
  const sourceRevision = { revision: 'a'.repeat(40), dirty: true }

  await mkdir(join(figma, 'dist'), { recursive: true })

  for (const name of ['package.json', 'manifest.json']) await copyFile(join(app, name), join(figma, name))
  for (const name of ['community', 'library-v7']) await cp(join(app, name), join(figma, name), { recursive: true })

  await copyFile(join(app, 'manifest.json'), join(figma, 'dist/manifest.json'))
  await writeFile(join(figma, 'dist/code.js'), 'figma.showUI(__html__)')
  await writeFile(join(figma, 'dist/ui.html'), '<!doctype html><title>Preview</title>')

  const first = join(directory, 'first')
  const second = join(directory, 'second')

  await assemblePluginRelease(first, figma, sourceRevision)
  await assemblePluginRelease(second, figma, sourceRevision)

  const sums = await readFile(join(first, 'SHA256SUMS'), 'utf8')
  const candidate = JSON.parse(await readFile(join(first, 'candidate.json'), 'utf8'))

  assert.equal(candidate.dirty, true)
  assert.equal(candidate.revision, sourceRevision.revision)
  assert.equal(candidate.agentPluginVersion, manifest.version)
  assert.equal(sums, await readFile(join(second, 'SHA256SUMS'), 'utf8'))
  assert.match(sums, /claude-directory\/\.mcp\.json/u)
  assert.match(sums, /figma-community\/assets\/thumbnail\.png/u)
  assert.doesNotMatch(sums, /assets\/source\//u)

  for (const line of sums.trimEnd().split('\n')) {
    const [hash, file] = line.split('  ')

    assert.equal(
      createHash('sha256')
        .update(await readFile(join(first, file)))
        .digest('hex'),
      hash
    )
  }

  const installer = join(first, 'maintainers/lumen-figma-library-v7.zip')
  const { stdout } = await execute('unzip', ['-Z1', installer])

  assert.deepEqual(stdout.trim().split('\n'), ['README.md', 'code.js', 'manifest.json'])

  const archive = (await readdir(join(first, 'figma'))).find(name => name.endsWith('.zip'))
  const release = await readArchive(join(first, 'figma', archive), 'release.json')

  assert.equal(release.revision, sourceRevision.revision)
  assert.equal(release.dirty, true)
  assert.equal(release.pluginId, candidate.figmaPluginId)
})
