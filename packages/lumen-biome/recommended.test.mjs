// Runs the installed Biome CLI with recommended.grit as its only active check, against fixture files in a
// temporary project, so the GritQL patterns are tested the way consumers load them.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'

const plugin = fileURLToPath(new URL('./recommended.grit', import.meta.url))
const biomeRequire = createRequire(createRequire(import.meta.url).resolve('@biomejs/biome/package.json'))
const biome = biomeRequire.resolve('@biomejs/biome/bin/biome')

const internal = 'is not a public entry point'
const notice = 'is deprecated since Lumen 7.1'

/** Fixture files and the diagnostics each must produce, as [severity, text] pairs. */
const fixtures = {
  'affix-export.ts': ["import { Affix } from '@santi020k/lumen-astro'\n", [['warn', `Affix ${notice}`]]],
  'direction-foundations.ts': [
    "import { LumenDirectionElement } from '@santi020k/lumen-elements/components/foundations'\n",
    [['warn', 'Set the dir attribute']]
  ],
  'internal-dist.ts': ["import { Button } from '@santi020k/lumen-react/dist/index.js'\n", [['error', internal]]],
  'internal-reexport.ts': ['export { tokens } from "@santi020k/lumen-core/src/tokens.ts"\n', [['error', internal]]],
  'internal-side-effect.ts': ["import '@santi020k/lumen-astro/internal/runtime.js'\n", [['error', internal]]],
  'note-alias.tsx': ["import { Note as Aside } from '@santi020k/lumen-react'\n", [['warn', 'Use Callout']]],
  'note-astro.ts': ["import Aside from '@santi020k/lumen-astro/components/Note.astro'\n", [['warn', `Note ${notice}`]]],
  'note-stylesheet.ts': ["import '@santi020k/lumen-elements/styles/components/note.css'\n", [['warn', 'Use Callout']]],
  'particles-stylesheet.ts': [
    "import '@santi020k/lumen-react/styles/components/particles.css'\n",
    [['warn', 'Import styles/components/dot-field.css']]
  ],
  'particles-url.ts': [
    'import href from "@santi020k/lumen/styles/components/particles.css?url"\n',
    [['warn', 'Import styles/components/dot-field.css']]
  ],
  'public-entries.ts': [
    [
      "import { Button as Note } from '@santi020k/lumen-react'",
      "import { Badge, Button, Callout, DotField, StatusDot } from '@santi020k/lumen-react'",
      "import { EighthNote, Menu } from '@santi020k/lumen-react/icons'",
      "import { Old as Aside } from '@santi020k/lumen-react/components/button'",
      "import Card from '@santi020k/lumen-astro/components/Card.astro'",
      "import Notes from '@santi020k/lumen-astro/components/NoteList'",
      "import UIPrimitives from '@santi020k/lumen-astro/runtime'",
      "import '@santi020k/lumen-react/styles/components/dot-field.css'",
      "import '@santi020k/lumen-react/styles/components/note-card.css'",
      "import '@santi020k/lumen-react/styles/components/build.css'",
      "import { Marker } from 'react-map-gl'",
      "import { Direction } from './compass'",
      "import local from './dist/local.js'",
      "import look from '@santi020k/lumens/dist/index.js'",
      ''
    ].join('\n'),
    []
  ]
}

let project
let diagnostics = []

/** Biome's JSON reporter nests the file path differently across versions, so match on the serialized entry. */
const diagnosticsFor = file =>
  diagnostics.filter(item => JSON.stringify(item).includes(file) && JSON.stringify(item).includes('Lumen'))

const severityOf = item => (item.severity === 'warning' ? 'warn' : item.severity)

before(() => {
  project = mkdtempSync(join(tmpdir(), 'lumen-biome-'))

  writeFileSync(
    join(project, 'biome.json'),
    JSON.stringify({
      assist: { enabled: false },
      formatter: { enabled: false },
      linter: { enabled: true, rules: { preset: 'none' } },
      plugins: [plugin],
      root: true
    })
  )

  for (const [file, [source]] of Object.entries(fixtures)) writeFileSync(join(project, file), source)

  const result = spawnSync(
    process.execPath,
    [biome, 'lint', '--reporter=json', '--max-diagnostics=none', '--colors=off', '.'],
    { cwd: project, encoding: 'utf8' }
  )

  const start = result.stdout.indexOf('{')

  assert.ok(start >= 0, `Biome printed no JSON report.\n${result.stdout}\n${result.stderr}`)

  diagnostics = JSON.parse(result.stdout.slice(start)).diagnostics ?? []
})

after(() => {
  if (project) rmSync(project, { force: true, recursive: true })
})

describe('recommended.grit', () => {
  for (const [file, [, expected]] of Object.entries(fixtures)) {
    it(`reports ${expected.length} Lumen diagnostic(s) in ${file}`, () => {
      const found = diagnosticsFor(file)

      assert.equal(found.length, expected.length, JSON.stringify(found, null, 2))

      for (const [index, [severity, text]] of expected.entries()) {
        const item = found[index]

        assert.equal(severityOf(item), severity)
        assert.ok(JSON.stringify(item).includes(text), `${file} should mention "${text}"`)
      }
    })
  }
})
