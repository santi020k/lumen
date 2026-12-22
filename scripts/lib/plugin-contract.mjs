import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

import Ajv2020 from 'ajv/dist/2020.js'

const validator = new Ajv2020({ allErrors: true })
const readSchema = async name => JSON.parse(await readFile(new URL(`../schemas/${name}.json`, import.meta.url), 'utf8'))
const validateManifest = validator.compile(await readSchema('agent-plugin.schema'))
const validateMcp = validator.compile(await readSchema('agent-mcp.schema'))

export const validatePluginContracts = ({
  portable,
  portableMcp,
  openai,
  claude,
  legacyMcp,
  mcpVersion,
  buildSkill
}) => {
  assert.ok(validateManifest(portable), validator.errorsText(validateManifest.errors))

  assert.ok(validateMcp(portableMcp), validator.errorsText(validateMcp.errors))

  assert.match(portable.version, /^[1-9]\d*\.\d+\.\d+$/u)

  const major = portable.version.split('.')[0]
  const guidance = frontMatterLines(buildSkill, 'lumen-ui').find(line => line.startsWith('  guidance-version:'))

  assert.equal(major, mcpVersion.split('.')[0], 'Plugin and MCP majors differ.')

  assert.equal(
    guidance?.match(/^ {2}guidance-version: (["']?)(\d+)\.\d+\.\d+\1$/u)?.[2],
    major,
    'The lumen-ui skill must target the plugin major.'
  )

  for (const prompt of portable.extensions['com.openai'].interface.defaultPrompt) {
    const target = /migration to Lumen (\d+)/iu.exec(prompt)

    if (target) assert.equal(target[1], major, 'The migration starter must target the plugin major.')
  }

  for (const fallback of [openai, claude]) {
    assert.equal(fallback.name, portable.name, 'Plugin identities differ.')

    assert.equal(fallback.version, portable.version, 'Plugin versions differ.')
  }

  assert.deepEqual(
    portableMcp.mcpServers,
    {
      lumen: { args: ['-y', `@santi020k/lumen-mcp@${mcpVersion}`], command: 'npx', type: 'stdio' }
    },
    'The portable plugin must pin the tested MCP version.'
  )

  assert.deepEqual(
    legacyMcp.mcpServers.lumen,
    {
      args: portableMcp.mcpServers.lumen.args,
      command: portableMcp.mcpServers.lumen.command
    },
    'MCP configurations differ.'
  )

  assert.deepEqual(openai.interface, portable.extensions['com.openai'].interface)

  assert.deepEqual(claude.agents, ['./agents/lumen-reviewer.md'])
}

// Code points that render as nothing. Pawl's no-hidden-characters scan skips the skill and agent
// files it is told to ignore (their front matter would otherwise be reformatted), so the plugin
// check scans them itself: hidden text in a skill can carry instructions an agent follows and a
// reviewer cannot see.
const hiddenCodePoints = new Set([
  0x00ad, 0x061c, 0x115f, 0x1160, 0x180e, 0x200b, 0x200c, 0x200d, 0x200e, 0x200f, 0x202a, 0x202b, 0x202c, 0x202d,
  0x202e, 0x2060, 0x2061, 0x2062, 0x2063, 0x2064, 0x2066, 0x2067, 0x2068, 0x2069, 0x3164, 0xfeff, 0xffa0, 0xfff9,
  0xfffa, 0xfffb
])

// Unicode tag characters (U+E0000 to U+E007F) spell invisible ASCII.
const isHiddenCodePoint = codePoint => hiddenCodePoints.has(codePoint) || (codePoint >= 0xe0000 && codePoint <= 0xe007f)

export const assertNoHiddenCharacters = (source, label) => {
  let line = 1
  let column = 1

  for (const character of source) {
    const codePoint = character.codePointAt(0) ?? 0

    assert.ok(
      !isHiddenCodePoint(codePoint),
      `${label} contains the hidden character U+${codePoint.toString(16).toUpperCase().padStart(4, '0')} at ${line}:${column}.`
    )

    if (character === '\n') {
      line++

      column = 1
    } else {
      column++
    }
  }
}

// YAML reads an unquoted value containing ": " or " #", or starting with an indicator character, as
// structure or a comment. Clients that parse strictly then reject or truncate the field.
const yamlIndicators = new Set(['[', ']', '{', '}', '&', '*', '!', '|', '>', '%', '@', '`', '#', ',', '?', '-'])

const assertPlainScalar = (value, label) => {
  if (value === '') return

  const first = value[0] ?? ''
  const last = value.at(-1) ?? ''

  if ((first === '"' || first === "'") && last === first && value.length > 1) return

  assert.ok(
    !value.includes(': ') && !value.includes(' #') && !yamlIndicators.has(first),
    `${label} must quote a value that YAML would read as structure: ${value}`
  )
}

// Returns the front matter lines between the opening and closing `---`. A blank line or a nested key
// that lost its indentation means a Markdown formatter rewrote the YAML, which changes what clients read.
const frontMatterLines = (source, label) => {
  const lines = source.split('\n')
  const end = lines.indexOf('---', 1)

  assert.equal(lines[0], '---', `${label} must start with YAML front matter.`)

  assert.ok(end > 1, `Missing ${label} front matter.`)

  const block = lines.slice(1, end)

  assert.ok(
    block.every(line => line.trim() !== ''),
    `${label} front matter must not contain blank lines; a Markdown formatter may have rewritten it.`
  )

  return block
}

// The Agent Skills specification's top-level fields. Anything else, such as a `metadata` child that
// lost its indentation, makes strict skill validators reject the skill.
const skillFields = new Set(['name', 'description', 'license', 'compatibility', 'metadata', 'allowed-tools'])
const skillName = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u

export const validateSkill = (source, directoryName) => {
  assertNoHiddenCharacters(source, `Skill ${directoryName}`)

  const block = frontMatterLines(source, `Skill ${directoryName}`)
  const fields = new Map()
  let parent = ''

  for (const line of block) {
    const nested = /^ {2}([A-Za-z0-9-]+): \S/u.exec(line)

    if (nested) {
      assert.equal(parent, 'metadata', `Skill ${directoryName} nests "${nested[1]}" under "${parent}".`)

      assertPlainScalar(line.slice(line.indexOf(': ') + 2).trim(), `Skill ${directoryName} metadata ${nested[1]}`)

      continue
    }

    const field = /^([A-Za-z0-9-]+):(?: (.*))?$/u.exec(line)

    assert.ok(field, `Skill ${directoryName} has an unreadable front matter line: ${line}`)

    const [, key, value = ''] = field

    assert.ok(skillFields.has(key), `Skill ${directoryName} has the unsupported top-level field "${key}".`)

    assert.ok(!fields.has(key), `Skill ${directoryName} repeats the "${key}" field.`)

    assertPlainScalar(value.trim(), `Skill ${directoryName} ${key}`)

    fields.set(key, value.trim())

    parent = key
  }

  assert.equal(fields.get('name'), directoryName, `Skill ${directoryName} must be named after its directory.`)

  assert.ok(skillName.test(directoryName) && directoryName.length <= 64, `Skill name ${directoryName} is invalid.`)

  const description = fields.get('description') ?? ''

  assert.ok(
    description.length > 0 && description.length <= 1024,
    `Skill ${directoryName} needs a 1-1024 character description.`
  )

  if (fields.has('metadata')) assert.equal(fields.get('metadata'), '', `Skill ${directoryName} metadata must be a map.`)
}

export const validateReviewer = source => {
  assertNoHiddenCharacters(source, 'Reviewer')

  const block = frontMatterLines(source, 'Reviewer')

  assert.ok(
    block.includes('skills:') && block.includes('  - lumen-ui:lumen-review'),
    'Reviewer must preload lumen-review.'
  )

  const tools = block.find(line => line.startsWith('tools: '))

  assert.equal(tools, 'tools: Read, Glob, Grep, mcp__lumen__*', 'Reviewer must retain the read-only tool allowlist.')
}
