import assert from 'node:assert/strict'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

import { formatGenerated, formatGeneratedFiles, isBiomeFormatted } from './format-generated.mjs'

const repositoryRoot = fileURLToPath(new URL('..', import.meta.url))

test('formats CSS with the repository Biome configuration', () => {
  assert.equal(formatGenerated('packages/example/generated.css', '.a{color:red}'), '.a {\n  color: red;\n}\n')
})

test('formats JSON and TypeScript by output path', () => {
  assert.equal(
    formatGenerated('registry/example.json', '{"a":[1,2],"b":{"c":true}}'),
    '{ "a": [1, 2], "b": { "c": true } }\n'
  )

  assert.equal(
    formatGenerated('packages/example/generated.ts', 'export const value = {"a": "b"};\n'),
    "export const value = { a: 'b' }\n"
  )
})

test('accepts absolute paths inside the repository', () => {
  assert.equal(formatGenerated(`${repositoryRoot}packages/example/generated.css`, 'a{b:c}'), 'a {\n  b: c;\n}\n')
})

test('formatting is idempotent', () => {
  const once = formatGenerated('packages/example/generated.css', '@layer x{.a{color:red}.b{color:blue}}')

  assert.equal(formatGenerated('packages/example/generated.css', once), once)
})

test('returns files Biome does not format unchanged', () => {
  const swift = 'struct  Tokens{let a=1}'

  assert.equal(isBiomeFormatted('Tokens.generated.swift'), false)

  assert.equal(isBiomeFormatted('Tokens.generated.kt'), false)

  assert.equal(isBiomeFormatted('NOTICE.md'), false)

  assert.equal(formatGenerated('packages/swift/Tokens.generated.swift', swift), swift)
})

test('leaves generated names that Biome ignores unformatted, whether or not they exist', () => {
  const source = 'export const value = {"a": "b"};\n'

  assert.equal(isBiomeFormatted('packages/arkui/src/main/ets/icons/IconNames.generated.ts'), false)

  assert.equal(isBiomeFormatted('packages/example/schema.gen.json'), false)

  assert.equal(isBiomeFormatted('packages/example/__generated__/types.ts'), false)

  assert.equal(isBiomeFormatted('packages/example/generated.ts'), true)

  assert.equal(isBiomeFormatted('packages/example/regenerated.ts'), true)

  // An existing file and a missing one with the same kind of name must come back identical.
  assert.equal(formatGenerated('packages/core/src/foundations.generated.ts', source), source)

  assert.equal(formatGenerated('packages/example/missing.generated.ts', source), source)
})

test('reports invalid input with the output path', () => {
  assert.throws(() => formatGenerated('packages/example/broken.json', '{"a":'), /packages\/example\/broken\.json/u)
})

test('formats batches concurrently and keeps entry order', async () => {
  const entries = [
    ['packages/example/b.css', 'b{c:d}'],
    ['packages/example/a.json', '{"x":1}'],
    ['packages/example/c.swift', 'let  x = 1']
  ]

  const formatted = await formatGeneratedFiles(entries, 2)

  assert.deepEqual(
    [...formatted],
    [
      ['packages/example/b.css', 'b {\n  c: d;\n}\n'],
      ['packages/example/a.json', '{ "x": 1 }\n'],
      ['packages/example/c.swift', 'let  x = 1']
    ]
  )
})

test('batch formatting rejects invalid input', async () => {
  await assert.rejects(
    formatGeneratedFiles([['packages/example/broken.css', '.a {']]),
    /packages\/example\/broken\.css/u
  )
})

test('empty batches resolve to an empty map', async () => {
  assert.equal((await formatGeneratedFiles([])).size, 0)
})
