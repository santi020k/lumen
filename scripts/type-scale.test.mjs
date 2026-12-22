import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

import { assertFluidPreferred } from './lib/fluid.mjs'
import { generateTypeScaleCss, parseTypeScale, typeRoleNames } from './lib/type-scale.mjs'

const source = JSON.parse(await readFile(new URL('../tokens/lumen.tokens.json', import.meta.url), 'utf8'))
const styles = await readFile(new URL('../packages/lumen/styles.css', import.meta.url), 'utf8')

const withRole = (name, change) => {
  const copy = structuredClone(source)

  change(copy.typography['text-style'][name])

  return copy
}

test('type roles keep the rendered sizes of the slots they replaced', () => {
  const roles = Object.fromEntries(parseTypeScale(source).map(role => [role.name, role]))

  assert.deepEqual(Object.keys(roles), typeRoleNames)

  assert.deepEqual(Object.fromEntries(typeRoleNames.map(name => [name, roles[name].fontSize])), {
    display: 36,
    headline: 24,
    title: 18,
    'title-sm': 18,
    lead: 17,
    body: 16,
    'body-md': 15,
    'body-sm': 14,
    label: 13,
    caption: 12,
    micro: 11
  })

  assert.equal(roles.display.heading, true)

  assert.equal(roles.lead.heading, false)

  assert.deepEqual(roles.display.fluid, { max: 64, preferred: '1.5rem + 4cqi' })
})

test('generates size and leading variables, with clamp() for fluid roles', () => {
  const css = generateTypeScaleCss(parseTypeScale(source))

  assert.match(css, /--ui-text-display: clamp\(2\.25rem, 1\.5rem \+ 4cqi, 4rem\);/u)

  assert.match(css, /--ui-text-display-leading: 1\.05;/u)

  assert.match(css, /--ui-text-body-sm: 0\.875rem;/u)

  assert.match(css, /--ui-text-micro-leading: 1\.35;/u)

  assert.ok(styles.includes(css), 'packages/lumen/styles.css is out of date; run pnpm run generate:platform-tokens')
})

test('rejects roles out of order, missing or growing', () => {
  const reordered = structuredClone(source)
  const { display, ...rest } = reordered.typography['text-style']

  reordered.typography['text-style'] = { ...rest, display }

  assert.throws(() => parseTypeScale(reordered), /in that order/u)

  const missing = structuredClone(source)

  delete missing.typography['text-style'].micro

  assert.throws(() => parseTypeScale(missing), /in that order/u)

  assert.throws(
    () => parseTypeScale(withRole('caption', role => (role.$value.fontSize.value = 20))),
    /caption is larger than label/u
  )
})

test('rejects invalid role values', () => {
  const cases = [
    [role => (role.$value.fontFamily = '{typography.font-family.mono}'), /font family reference/u],
    [role => (role.$value.fontSize = { unit: 'rem', value: 1 }), /Invalid type dimension/u],
    [role => (role.$value.fontSize = { unit: 'px', value: 0 }), /Invalid type dimension/u],
    [role => (role.$value.fontWeight = 450.5), /Invalid font weight/u],
    [role => (role.$value.fontWeight = 1200), /Invalid font weight/u],
    [role => (role.$value.lineHeight = 0.5), /Invalid line height/u],
    [role => (role.$value.letterSpacing = { unit: 'px', value: -0.5 }), /0px letter spacing/u],
    [role => delete role.$description, /Missing description/u]
  ]

  for (const [change, message] of cases) {
    assert.throws(() => parseTypeScale(withRole('body', change)), message)
  }
})

test('rejects fluid sizes that shrink or inject CSS', () => {
  assert.throws(
    () =>
      parseTypeScale(
        withRole('display', role => (role.$extensions['com.santi020k.lumen'].fluid.max = { unit: 'px', value: 30 }))
      ),
    /Fluid maximum must exceed fontSize/u
  )

  for (const preferred of ['1rem + 4cqi); color: red', 'var(--x)', '4cqi + ', 'min(1rem, 2vw)']) {
    assert.throws(
      () =>
        parseTypeScale(
          withRole('display', role => (role.$extensions['com.santi020k.lumen'].fluid.preferred = preferred))
        ),
      /Invalid fluid preferred value/u
    )
  }
})

test('checks long fluid values in linear time', () => {
  const adversarial = `${'1.5 + '.repeat(100_000)}rem`
  const started = performance.now()

  assert.throws(() => assertFluidPreferred(adversarial, 'test'), /Invalid fluid preferred value/u)

  assert.throws(() => assertFluidPreferred(`1rem${' + 1rem'.repeat(20)}`, 'test'), /Invalid fluid preferred value/u)

  assert.throws(
    () => assertFluidPreferred('1rem + 2vw + 3cqi - 4px + 5svw + 6zz', 'test'),
    /Invalid fluid preferred value/u
  )

  assert.equal(assertFluidPreferred('1rem + 0.5cqi', 'test'), '1rem + 0.5cqi')

  assert.ok(performance.now() - started < 500)
})
