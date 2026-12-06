import assert from 'node:assert/strict'
import { test } from 'node:test'

import { documentedRequirement, readCrateVersion, syncRequirements } from './sync-dioxus-version.mjs'

test('reads the package version and ignores dependency versions', () => {
  const manifest = '[package]\nname = "lumen-dioxus"\nversion = "1.2.3"\n\n[dependencies]\nversion = "9.9.9"\n'

  assert.equal(readCrateVersion(manifest), '1.2.3')
})

test('rejects manifests without a package version', () => {
  assert.throws(() => readCrateVersion('[dependencies]\nversion = "1.0.0"\n'), /must define/u)
})

test('documents the caret requirement for the major and minor version', () => {
  assert.equal(documentedRequirement('1.0.0'), '1.0')

  assert.equal(documentedRequirement('2.14.7'), '2.14')

  assert.throws(() => documentedRequirement('one.two.three'), /Invalid/u)
})

test('rewrites every crate requirement and leaves other text alone', () => {
  const source = 'lumen-dioxus = "0.1"\nother = "0.1"\n[deps]\nlumen-dioxus = "0.9.2"\n'

  assert.equal(syncRequirements(source, '1.0'), 'lumen-dioxus = "1.0"\nother = "0.1"\n[deps]\nlumen-dioxus = "1.0"\n')
})

test('handles unterminated and adversarially long input in linear time', () => {
  assert.equal(syncRequirements('lumen-dioxus = "1.0', '2.0'), 'lumen-dioxus = "1.0')

  const long = 'lumen-dioxus = "'.repeat(20_000)
  const started = performance.now()

  syncRequirements(long, '1.0')

  assert.ok(performance.now() - started < 1000)
})

test('rewrites escaped requirements inside Rust string literals', () => {
  const source = 'CodeTabsItem::new("toml", "lumen-dioxus = \\"0.1\\"")'

  assert.equal(syncRequirements(source, '1.0'), 'CodeTabsItem::new("toml", "lumen-dioxus = \\"1.0\\"")')
})

test('rewrites the version of an inline table requirement', () => {
  assert.equal(
    syncRequirements('lumen-dioxus = { version = "1.0", default-features = false }', '2.0'),
    'lumen-dioxus = { version = "2.0", default-features = false }'
  )

  assert.equal(
    syncRequirements('lumen-dioxus = { path = "../dioxus" }', '2.0'),
    'lumen-dioxus = { path = "../dioxus" }'
  )
})
