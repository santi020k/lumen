import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

// cspell:words bunx pipx

const endpoint = 'https://mcp.lumen.santi020k.com/mcp'
const asJson = value => `${JSON.stringify(value, null, 2)}\n`

// Visits each complete inline link `[label](target)` in one forward pass. A `](` counts only when it
// closes the latest `[` with a non-empty label, so stray delimiters never produce a target.
const forEachMarkdownLink = (source, visit) => {
  let open = -1

  for (let position = 0; position < source.length; position++) {
    if (source[position] === '[') {
      open = position
    } else if (source[position] === ']' && source[position + 1] !== '(') {
      // A bracket that closes without a target ends the label, as in `[text] then ](url)`.
      open = -1
    } else if (source[position] === ']' && open !== -1 && position > open + 1) {
      const close = source.indexOf(')', position + 2)

      if (close === -1) return

      visit({ close, label: position, open, target: source.slice(position + 2, close) })
      position = close
      open = -1
    }
  }
}

// Returns the exact targets of Markdown links, so a disclosure check can't match part of another URL.
export const markdownLinkTargets = source => {
  const targets = new Set()

  forEachMarkdownLink(source, ({ target }) => targets.add(target))

  return targets
}

// Keeps Markdown links whose target is in `kept` and turns every other link into its text, so a
// staged reference never points at the hosted site or at a reference the bundle leaves out.
export const keepMarkdownLinks = (source, kept) => {
  let output = ''
  let index = 0

  forEachMarkdownLink(source, ({ close, label, open, target }) => {
    output += kept.has(target)
      ? source.slice(index, close + 1)
      : source.slice(index, open) + source.slice(open + 1, label)
    index = close + 1
  })

  return output + source.slice(index)
}

// Catch known directory findings in the final text, including examples and negative instructions.
// Only the listing and structured link fields should contain external addresses.
export const assertDirectoryText = (path, source) => {
  const commands =
    /\b(?:install|download|npm|npx|pnpm|bunx?|yarn|pipx?|uvx|curl|wget|bash|zsh|sh|powershell|git clone|lumen (?:doctor|context|migrate v\d))\b/iu
  const localOnly =
    /\b(?:SessionStart|lumen_get_project|projectPath)\b|\$[{\w(]|\.mcp\.json|\b(?:AGENTS|CLAUDE)\.md\b|\b(?:settings|credentials|hooks)\.json\b|--allowedTools|&#/iu

  for (const [index, line] of source.split('\n').entries()) {
    const label = `${path}:${index + 1} contains unsupported directory text`

    assert.doesNotMatch(line, commands, label)
    assert.doesNotMatch(line, localOnly, label)

    // The only links in skill text point to bundled Markdown references.
    if (path !== 'README.md') {
      const text = line.replaceAll(/\]\((?:references\/)?[a-z-]+\.md\)/gu, ']')

      assert.doesNotMatch(text, /:\/\/|\b\.[a-z]{2,}\b/iu, label)
    }
  }
}

// Share specific sections with the local skills. New sections (especially setup instructions)
// require an explicit decision before they become part of the hosted plugin.
const sections = (source, headings) => {
  const lines = source.split('\n')

  return headings
    .map(heading => {
      const start = lines.indexOf(`## ${heading}`)

      assert.ok(start >= 0, `Missing Lumen skill section: ${heading}`)

      let end = start + 1

      while (end < lines.length && !lines[end].startsWith('## ')) end++

      return lines.slice(start, end).join('\n').trimEnd()
    })
    .join('\n\n')
}

export const claudeDirectoryFiles = async root => {
  const plugin = join(root, 'plugins/lumen-ui')
  const listing = id => readFile(join(root, 'plugins/claude-directory', `${id}.md`), 'utf8')
  const skill = id => readFile(join(plugin, 'skills', id, 'SKILL.md'), 'utf8')
  const reference = id => readFile(join(plugin, 'skills/lumen-ui/references', `${id}.md`), 'utf8')
  const portable = JSON.parse(await readFile(join(plugin, 'plugin.json'), 'utf8'))
  const { name, version, description, author, homepage, repository, license, keywords } = portable
  const { displayName, privacyPolicyURL } = portable.extensions['com.openai'].interface

  assert.equal(name, 'lumen-ui')
  assert.match(version, /^\d+\.\d+\.\d+$/u)
  assert.equal(privacyPolicyURL, 'https://lumen.santi020k.com/privacy')

  const metadata = { name, version, displayName, description, author: { name: author.name }, license, keywords }

  assertDirectoryText('.claude-plugin/plugin.json', asJson(metadata))

  // Claude discovers skills, agents and the root MCP configuration at their standard locations.
  const manifest = {
    ...metadata,
    homepage,
    repository,
    icon: './.claude-plugin/icon.png',
    privacyPolicyUrl: privacyPolicyURL
  }
  const files = new Map()
  const addText = (path, text) => {
    assertDirectoryText(path, text)
    files.set(path, text)
  }

  files.set('.claude-plugin/plugin.json', asJson(manifest))
  files.set('.claude-plugin/icon.png', await readFile(join(plugin, 'assets/icon.png')))
  files.set('.mcp.json', asJson({ mcpServers: { lumen: { type: 'http', url: endpoint } } }))
  files.set('LICENSE', await readFile(join(root, 'LICENSE'), 'utf8'))

  const readme = await listing('README')
  const readmeLinks = markdownLinkTargets(readme)

  assert.ok(
    readmeLinks.has(endpoint) && readmeLinks.has(privacyPolicyURL),
    'Link the hosted catalog and privacy policy.'
  )
  addText('README.md', readme)

  const review = await listing('lumen-review')
  const verification = await reference('verification')

  // The optional reviewer can inspect local evidence only. Catalog queries belong to the review skill.
  addText(
    'agents/lumen-reviewer.md',
    `---
name: lumen-reviewer
description: Review the requested Lumen interface using project files and supplied evidence without making edits.
tools: Read, Glob, Grep
model: inherit
---

${sections(review, ['Inspect the requested surface'])}

Use only available project files and supplied evidence. Identify interactions that still
need an on-device or browser check.
`
  )

  const build = await skill('lumen-ui')
  const instructions = (await listing('lumen-ui'))
    .trimEnd()
    .replaceAll('](../lumen-ui/skills/lumen-ui/references/', '](references/')
  const bodies = {
    'lumen-ui': [instructions, sections(build, ['Rules']), sections(verification, ['Rendered Evidence'])].join('\n\n'),
    'lumen-review': `${review.trimEnd()}\n\n${sections(verification, ['Interactions'])}`,
    'lumen-migrate': await listing('lumen-migrate')
  }

  for (const [id, body] of Object.entries(bodies)) {
    const source = id === 'lumen-ui' ? build : await skill(id)
    const end = source.indexOf('\n---\n')

    assert.ok(source.startsWith('---\n') && end > 0, `Missing front matter for ${id}`)
    addText(`skills/${id}/SKILL.md`, `${source.slice(0, end)}\n---\n\n${body.trimEnd()}\n`)
  }

  const guides = {
    'component-selection': ['Choose by Intent', 'Common Product Compositions', 'Selection Tests'],
    'data-visualization': ['Choose by Question'],
    'design-system': [
      'Choose a web composition',
      'Semantic Color Contract',
      'Content flow',
      'Borders and rounded compositions'
    ]
  }
  const stagedReferences = new Set(Object.keys(guides).map(id => `${id}.md`))

  for (const [id, headings] of Object.entries(guides)) {
    const source = await reference(id)
    const body = keepMarkdownLinks(sections(source, headings), stagedReferences)

    addText(`skills/lumen-ui/references/${id}.md`, `${source.split('\n')[0]}\n\n${body}\n`)
  }

  return files
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [, , root, destination] = process.argv
  const files = await claudeDirectoryFiles(root)

  await mkdir(destination)

  for (const [path, content] of files) {
    const output = join(destination, path)

    await mkdir(dirname(output), { recursive: true })
    await writeFile(output, content)
  }
}
