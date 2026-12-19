import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

import { generateSpacingCss, parseSpacingTokens } from './lib/spacing-tokens.mjs'

const source = JSON.parse(await readFile(new URL('../tokens/lumen.tokens.json', import.meta.url), 'utf8'))

test('layout roles resolve to canonical dimensions and scalable CSS', () => {
  const tokens = parseSpacingTokens(JSON.stringify(source))

  assert.equal(tokens.spacing[tokens.spacingRoles.related], 8)

  assert.equal(tokens.spacing[tokens.spacingRoles.group], 16)

  assert.equal(tokens.spacing[tokens.spacingRoles.section], 32)

  assert.equal(tokens.spacing[tokens.spacingRoles.inset], 24)

  assert.match(generateSpacingCss(tokens), /--ui-space-md: 0\.75rem;/u)

  assert.match(generateSpacingCss(tokens), /--ui-space-related: var\(--ui-space-sm\);/u)
})

test('rejects missing roles, unknown aliases and invalid dimensions', () => {
  const missing = structuredClone(source)

  delete missing.layout.related

  assert.throws(() => parseSpacingTokens(JSON.stringify(missing)), /Missing layout spacing role/u)

  for (const reference of ['{space.missing}', '{radius.sm}', '{space.sm}trailing']) {
    const invalid = structuredClone(source)

    invalid.layout.related.$value = reference

    assert.throws(() => parseSpacingTokens(JSON.stringify(invalid)), /spacing (token|reference)/u)
  }

  for (const value of [
    { unit: 'em', value: 8 },
    { unit: 'px', value: -1 },
    { unit: 'px', value: '8' }
  ]) {
    const invalid = structuredClone(source)

    invalid.space.sm.$value = value

    assert.throws(() => parseSpacingTokens(JSON.stringify(invalid)), /Invalid spacing dimension/u)
  }
})

test('the page role grows from 3xl to 5xl on the web', () => {
  const tokens = parseSpacingTokens(JSON.stringify(source))

  assert.equal(tokens.spacing['4xl'], 64)

  assert.equal(tokens.spacing['5xl'], 96)

  assert.equal(tokens.spacingRoles.page, '3xl')

  assert.deepEqual(tokens.fluidSpacingRoles, { page: { max: '5xl', preferred: '6vw' } })

  assert.match(
    generateSpacingCss(tokens),
    /--ui-space-page: clamp\(var\(--ui-space-3xl\), 6vw, var\(--ui-space-5xl\)\);/u
  )
})

test('rejects fluid roles that shrink or carry other CSS', () => {
  const shrinking = structuredClone(source)

  shrinking.layout.page.$extensions['com.santi020k.lumen'].fluid.max = '{space.sm}'

  assert.throws(() => parseSpacingTokens(JSON.stringify(shrinking)), /must exceed its minimum/u)

  for (const preferred of ['6vw; color: red', 'calc(6vw)', '6', '6vw +', `${'1'.repeat(70)}vw`, 42]) {
    const invalid = structuredClone(source)

    invalid.layout.page.$extensions['com.santi020k.lumen'].fluid.preferred = preferred

    assert.throws(() => parseSpacingTokens(JSON.stringify(invalid)), /Invalid fluid preferred value/u)
  }
})

test('rejects adversarial fluid values in linear time', () => {
  const invalid = structuredClone(source)

  invalid.layout.page.$extensions['com.santi020k.lumen'].fluid.preferred = `${'1 + '.repeat(50_000)}x`

  const started = performance.now()

  assert.throws(() => parseSpacingTokens(JSON.stringify(invalid)), /Invalid fluid preferred value/u)

  assert.ok(performance.now() - started < 500)
})
