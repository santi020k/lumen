import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { delimiter, resolve } from 'node:path'
import test from 'node:test'

import { workspaceCommand } from './pre-push.mjs'

const root = resolve(import.meta.dirname, '..')
const read = path => readFileSync(resolve(root, path), 'utf8')
const hook = read('quality.yml').split('\n  pre-push:\n')[1]

test('pre-push requires full validation on a miss and restores outputs on a clean stamp hit', () => {
  assert.equal(workspaceCommand(false), 'validate')

  assert.equal(workspaceCommand(true), 'build')

  assert.equal(JSON.parse(read('package.json')).scripts['pre-push'], 'quality ci local')

  assert.ok(hook.includes('args: [scripts/pre-push.mjs]'))

  assert.doesNotMatch(hook, /check:affected|--changed|run, pre-push/u)
})

test('a workspace validation failure reaches the hook with its exit code', async () => {
  const cwd = await mkdtemp(resolve(tmpdir(), 'lumen-push-'))

  try {
    execFileSync('git', ['init', '--quiet', '--initial-branch=main'], { cwd })

    // The untracked executable also makes this a dirty checkout with no reusable stamp.
    await writeFile(resolve(cwd, 'pnpm'), '#!/bin/sh\n[ "$*" = "run validate" ] || exit 2\nexit 17\n', { mode: 0o755 })

    const result = spawnSync(process.execPath, [resolve(root, 'scripts/pre-push.mjs')], {
      cwd,
      encoding: 'utf8',
      env: { ...process.env, PATH: `${cwd}${delimiter}${process.env.PATH}` }
    })

    assert.equal(result.status, 17, result.stderr)
  } finally {
    await rm(cwd, { force: true, recursive: true })
  }
})

test('Android instrumentation requires a successful nonempty result for each test APK', () => {
  const android = read('scripts/pre-push-android.sh')

  assert.ok(android.includes('packages/compose/src/androidTest packages/compose/*/src/androidTest'))

  assert.ok(android.includes('shell am instrument -w'))

  assert.ok(android.includes('| node scripts/check-android-instrumentation.mjs'))

  const check = input =>
    spawnSync(process.execPath, ['scripts/check-android-instrumentation.mjs'], { cwd: root, encoding: 'utf8', input })

  for (const output of ['OK (1 test)\n', 'Time: 5.404\r\n\r\nOK (25 tests)\r\n\r\n']) {
    const result = check(output)

    assert.equal(result.status, 0, result.stderr)

    assert.equal(result.stdout, output)
  }

  for (const output of ['', 'OK (0 tests)', 'FAILURES!!!', 'OK (3 tests)\nINSTRUMENTATION_FAILED']) {
    assert.equal(check(output).status, 1)
  }
})

test('the workspace stamp cannot skip the CI-only failures seen on release pushes', () => {
  for (const required of [
    'stack, check',
    'args: [install, --frozen-lockfile]',
    'actionlint',
    'quality release status --since origin/main',
    'node scripts/release-scope.mjs --github-output',
    '.github/scripts/docs-deployment-artifact.test.mjs',
    'scripts/pre-push-rust.sh, preflight',
    'scripts/pre-push-rust.sh, crates',
    'pnpm --filter @santi020k/lumen-docs exec astro build',
    'pnpm --filter @santi020k/lumen-docs run prepare:cloudflare',
    'node "$artifact" verify',
    'pnpm run check:docs-performance',
    'scripts/pre-push-web.sh',
    'scripts/pre-push-web.sh, compatibility',
    'scripts/pre-push-react-native.sh',
    'scripts/pre-push-android.sh, packages',
    'scripts/pre-push-android.sh, device'
  ])
    assert.ok(hook.includes(required), required)

  for (const mode of ['swift-package', 'consumers', 'watch', 'visual', 'captures'])
    assert.ok(hook.includes(`scripts/pre-push-apple.sh, ${mode}`), mode)

  assert.ok(hook.indexOf('swift-package') < hook.indexOf('scripts/pre-push.mjs'))

  assert.ok(hook.indexOf('scripts/pre-push.mjs') < hook.indexOf('scripts/pre-push-apple.sh, visual'))
})

test('local platform checks use the canonical tests and never update baselines or deploy', () => {
  const apple = read('scripts/pre-push-apple.sh')
  const rust = read('scripts/pre-push-rust.sh')
  const web = read('scripts/pre-push-web.sh')

  assert.ok(apple.includes('check-app-store-toolchain.sh'))

  assert.ok(web.includes('QUALITY_TASK_RUNTIME'))

  assert.ok(web.includes('tasks=(build typecheck test)'))

  for (const name of ['MOZ_APP_DATA', 'MOZ_LOCAL_APP_DATA']) {
    const setup = web.indexOf(`${name}=`)

    assert.ok(setup >= 0 && setup < web.indexOf('pnpm run test:interactions'))

    assert.ok(setup < web.indexOf('pnpm run test:framework-conformance'))
  }

  assert.ok(web.includes('pnpm --filter @santi020k/lumen-figma-plugin run package'))

  assert.ok(rust.includes('for features in none icon-names locale-data default'))

  assert.ok(rust.includes('cargo run --locked --release --example feature_size'))

  for (const mode of ['swift-package', 'watch', 'react-native', 'visual', 'framework-visual', 'captures'])
    assert.ok(apple.includes(`"$gate" ${mode}`), mode)

  for (const required of ['cargo fmt', 'cargo clippy', '-D warnings', 'cargo test', 'cargo-audit', 'examples/showcase'])
    assert.ok(rust.includes(required), required)

  for (const name of ['android', 'apple', 'react-native', 'rust', 'web']) {
    const path = `scripts/pre-push-${name}.sh`

    assert.ok(hook.includes(path))

    const script = read(path)

    assert.match(script, /^set -euo pipefail$/mu)

    assert.doesNotMatch(script, /--update-snapshots|visual:update|cargo publish|wrangler deploy|--remote\b/u)

    const syntax = spawnSync('bash', ['-n', path], { cwd: root, encoding: 'utf8' })

    assert.equal(syntax.status, 0, syntax.stderr)
  }
})
