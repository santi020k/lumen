import assert from 'node:assert/strict'
import { test } from 'node:test'

import { documentedRequirement, readCrateVersion, syncRequirements } from './sync-gpui-version.mjs'

test('reads the package version and ignores dependency versions', () => {
  const manifest = '[package]\nname = "lumen-gpui-theme"\nversion = "6.0.0"\n\n[dependencies]\nversion = "9.9.9"\n'

  assert.equal(readCrateVersion(manifest), '6.0.0')
})

test('rejects manifests without a package version', () => {
  assert.throws(() => readCrateVersion('[dependencies]\nversion = "6.0.0"\n'), /must define/u)
})

test('documents the caret requirement for the major and minor version', () => {
  assert.equal(documentedRequirement('6.0.0'), '6.0')

  assert.equal(documentedRequirement('6.14.2'), '6.14')

  assert.throws(() => documentedRequirement('six.zero.zero'), /Invalid/u)
})

test('rewrites every crate requirement and leaves other text alone', () => {
  const source = 'lumen-gpui-theme = "0.1"\nother = "0.1"\n[deps]\nlumen-gpui-theme = "5.9.2"\n'

  assert.equal(
    syncRequirements(source, '6.0'),
    'lumen-gpui-theme = "6.0"\nother = "0.1"\n[deps]\nlumen-gpui-theme = "6.0"\n'
  )
})

test('handles unterminated and adversarially long input in linear time', () => {
  assert.equal(syncRequirements('lumen-gpui-theme = "6.0', '7.0'), 'lumen-gpui-theme = "6.0')

  const long = 'lumen-gpui-theme = "'.repeat(20_000)
  const started = performance.now()

  syncRequirements(long, '6.0')

  assert.ok(performance.now() - started < 1000)
})

test('rewrites escaped requirements inside string literals', () => {
  const source = 'snippet("lumen-gpui-theme = \\"0.1\\"")'

  assert.equal(syncRequirements(source, '6.0'), 'snippet("lumen-gpui-theme = \\"6.0\\"")')
})

test('rewrites the version of an inline table requirement', () => {
  assert.equal(
    syncRequirements('lumen-gpui-theme = { version = "0.1", features = ["fonts", "icons"] }', '6.0'),
    'lumen-gpui-theme = { version = "6.0", features = ["fonts", "icons"] }'
  )

  assert.equal(
    syncRequirements('lumen-gpui-theme = { path = "../..", features = ["fonts", "icons"] }', '6.0'),
    'lumen-gpui-theme = { path = "../..", features = ["fonts", "icons"] }'
  )
})
