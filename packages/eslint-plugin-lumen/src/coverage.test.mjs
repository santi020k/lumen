import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'

import * as astro from 'astro-eslint-parser'
import { Linter } from 'eslint'

import { checkFiles } from '../../lumen-biome/coverage.mjs'
import plugin from './index.js'
import { migration, recommended, strict } from './styles.js'

const styles = { migration, recommended, strict }
const css = [
  '@import "@santi020k/lumen/styles.css";',
  '@import "@santi020k/lumen/styles.css";',
  '.ui-button__private { color: #fff; padding: 16px; }',
  '.ui-button { transition-duration: 120ms; }',
  '/* .ui-hidden { margin: 16px } */',
  '[data-slot="button"] { color: var(--ui-color-ink); }',
  '.brand { --swatch: #123; background: url("image.svg#fff"); }'
].join('\n')

const template = [
  '---',
  "import { Note } from '@santi020k/lumen-astro'",
  "import '@santi020k/lumen/styles.css'",
  "import '@santi020k/lumen/styles.css'",
  "document.querySelector('.ui-button__icon')",
  '---',
  '<!-- skip <div role="button"/> -->',
  '<div role="switch" />',
  '<p style="padding: 16px">Hello</p>',
  '<button class="bg-surface" aria-label="Open" />',
  '<p class="grid hover:bg-[#fff]">Hello</p>',
  '<Button class="rounded-full">Save</Button>',
  '<Button size="icon"><Icon name="save" /></Button>',
  '<Button aria-label="Save"><Icon /></Button>',
  '<p class:list={["grid", "text-red-500"]} />',
  '<p style={{ transitionDuration: "120ms" }} />',
  '<p class={dynamic} />',
  '<Button {...props}><Icon /></Button>',
  '<p class="bg-[var(--ui-color-ink)]" />',
  '<button><span class="sr-only">Save</span><Icon /></button>',
  '<div class="rounded-full" />',
  '<Button shape="pill" class="rounded-full">Save</Button>',
  '<p class="p-[16px]" />',
  '<div className="bg-[#fff]" />',
  '<p className={color} />',
  '<p style={{ transitionDuration: "var(--ui-duration)" }} />',
  '<Button aria-labelledby="label"><Icon /></Button>'
].join('\n')

function summary(diagnostics) {
  return diagnostics.map(({ line, ruleId, severity }) => [line, ruleId, severity]).sort()
}

for (const preset of ['recommended', 'strict', 'migration']) {
  test(`${preset} matches CSS and Astro findings across both engines at the original lines`, t => {
    const directory = mkdtempSync(join(tmpdir(), 'lumen-consumer-'))
    t.after(() => rmSync(directory, { recursive: true, force: true }))
    const page = join(directory, 'Page.astro')
    const sheet = join(directory, 'app.css')
    writeFileSync(page, template)
    writeFileSync(sheet, css)
    const linter = new Linter()
    const config = { ...plugin.configs[preset], files: ['**/*.astro'], languageOptions: { parser: astro } }
    const error = preset === 'migration' ? 1 : 2
    const sheetExpected = [
      [2, 'lumen/no-duplicate-styles', error],
      [3, 'lumen/no-internal-selectors', error],
      [3, 'lumen/prefer-design-tokens', 1],
      [3, 'lumen/prefer-design-tokens', 1]
    ]
    if (preset !== 'recommended') sheetExpected.push([4, 'lumen/prefer-motion-tokens', 1])
    const pageExpected = [
      [2, 'lumen/no-deprecated-imports', 1],
      [4, 'lumen/no-duplicate-styles', error],
      [5, 'lumen/no-internal-selectors', error],
      [8, 'lumen/prefer-primitives', 1],
      [9, 'lumen/prefer-design-tokens', 1],
      [13, 'lumen/require-accessible-name', error]
    ]
    if (preset !== 'recommended')
      pageExpected.push(
        [11, 'lumen/prefer-token-classes', 1],
        [12, 'lumen/prefer-variants', 1],
        [15, 'lumen/prefer-semantic-colors', 1],
        [16, 'lumen/prefer-motion-tokens', 1],
        [23, 'lumen/prefer-token-classes', 1],
        [24, 'lumen/prefer-token-classes', 1]
      )
    pageExpected.sort()
    assert.deepEqual(summary(linter.verify(css, [styles[preset]], 'app.css')), sheetExpected.sort())
    assert.deepEqual(summary(linter.verify(template, [config], 'Page.astro')), pageExpected)
    const diagnostics = checkFiles([page, sheet], preset)
    assert.deepEqual(summary(diagnostics.filter(item => item.file === page)), pageExpected)
    assert.deepEqual(summary(diagnostics.filter(item => item.file === sheet)), sheetExpected)
  })
}

test('ESLint safely removes only repeated side-effect imports', () => {
  const cssImport = "import '@santi020k/lumen/styles.css'"
  const other = "import '@santi020k/lumen-astro/styles.css'"
  const asset = "import href from '@santi020k/lumen/styles.css?url'"
  const config = [plugin.configs.recommended]
  const linter = new Linter()
  const code = [cssImport, other, asset, cssImport].join('\n')
  const result = linter.verifyAndFix(code, config, 'entry.js')
  assert.equal(result.output, [cssImport, other, asset, ''].join('\n'))
  assert.equal(linter.verifyAndFix(result.output, config, 'entry.js').fixed, false)
  const comment = "import /* keep explanation */ '@santi020k/lumen/styles.css'"
  assert.equal(linter.verifyAndFix(`${cssImport}\n${comment}`, config, 'entry.js').fixed, false)
})
