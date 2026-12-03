import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

import { readCssNodes } from './lib/css-source.mjs'
import { generatePresetCss, readThemePresets } from './lib/theme-presets.mjs'

const source = JSON.parse(await readFile(new URL('../tokens/lumen.tokens.json', import.meta.url), 'utf8'))

test('preset dimensions follow canonical radius and spacing tokens', () => {
  const changed = structuredClone(source)

  changed.radius.md.$value.value = 20

  changed.space.lg.$value.value = 32

  const css = generatePresetCss(changed, readThemePresets(changed))
  const rules = readCssNodes(readCssNodes(css)[0].body)

  for (const [preset, radius] of [
    ['default', '1.25rem'],
    ['glass', '1.75rem']
  ]) {
    const rule = rules.find(candidate => candidate.header === `[data-lumen-preset="${preset}"]`)

    assert.ok(rule, `Missing ${preset} preset`)
    assert.ok(rule.body.includes(`--ui-radius: ${radius};`))
    assert.match(rule.body, /--ui-space-lg: 2rem;/u)
  }

  assert.match(css, /data-lumen-scheme="light"/u)

  assert.match(css, /data-lumen-scheme="dark"/u)
})

test('glass keeps the bundled default foundation font', () => {
  const presets = readThemePresets(source)
  const foundationFont = source.typography['font-family'].sans.$value

  assert.deepEqual(presets.default.fontFamily, foundationFont)

  assert.deepEqual(presets.glass.fontFamily, foundationFont)

  assert.doesNotMatch(generatePresetCss(source, presets), /Montserrat/u)
})

test('rejects incomplete presets, invalid appearance values and unknown color roles', () => {
  const missing = structuredClone(source)

  delete missing.$extensions['com.santi020k.lumen'].themePresets.glass

  assert.throws(() => readThemePresets(missing), /define default and glass/u)

  for (const value of [-1, Number.POSITIVE_INFINITY, '1']) {
    const changed = structuredClone(source)

    changed.$extensions['com.santi020k.lumen'].themePresets.glass.radiusScale = value

    assert.throws(() => readThemePresets(changed), /Invalid theme preset/u)
  }

  const invalid = structuredClone(source)

  invalid.$extensions['com.santi020k.lumen'].themePresets.glass.colors.light.missing = {
    hex: '#000000',
    css: '0 0% 0%'
  }

  assert.throws(() => readThemePresets(invalid), /Invalid glass.light.missing/u)
})

test('private color mappings survive a different dark palette property order', () => {
  const changed = structuredClone(source)

  changed.color.dark = Object.fromEntries(Object.entries(changed.color.dark).reverse())

  const css = generatePresetCss(changed, readThemePresets(changed))
  const rules = readCssNodes(readCssNodes(css)[0].body)
  const mapping = rules.find(rule => rule.header === '[data-lumen-preset="default"]')
  const dark = rules.find(rule => rule.header.includes(':is([data-theme="dark"]'))

  for (const role of ['canvas', 'ink', 'brand', 'danger']) {
    const variable = new RegExp(`--${role}: var\\(([^)]+)\\)`, 'u').exec(mapping.body)?.[1]

    assert.ok(variable)

    assert.ok(
      dark.body.includes(`${variable}: ${changed.color.dark[role].$extensions['com.santi020k.lumen'].cssValue};`)
    )
  }
})
