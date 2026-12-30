// cspell:words RUSTDOCFLAGS
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { copyFile, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { delimiter, dirname, resolve } from 'node:path'
import test from 'node:test'
import { isDeepStrictEqual } from 'node:util'

import { captureShard } from '../.github/scripts/apple-capture-shard.mjs'
import { pushKey } from './lib/parallel-hooks.mjs'
import { independentDirectories, runPushStep, sourceInputs } from './lib/push-retry.mjs'
import {
  coverageStep,
  coveredByValidation,
  groupJobs,
  groupMembers,
  memberCommand,
  memberOutcome,
  workspaceCommand
} from './pre-push.mjs'

const root = resolve(import.meta.dirname, '..')
const read = path => readFileSync(resolve(root, path), 'utf8')
// Inspect expanded steps so the assertions work for compact and inherited policies.
const policy = execFileSync(process.env.QUALITY_BIN || 'quality', ['config', 'show', '--format', 'json'], {
  cwd: root,
  encoding: 'utf8'
})
const hook = JSON.parse(policy).config.hooks['pre-push']
const steps = hook.steps.map(({ command, args = [] }) => [command, ...args])
const stepIndex = argv => steps.findIndex(step => isDeepStrictEqual(step, argv))
const containsSequence = (argv, sequence) =>
  argv.some((_, start) => sequence.every((value, offset) => argv[start + offset] === value))
const sequenceIndex = sequence => steps.findIndex(step => containsSequence(step, sequence))
const textIndex = text => steps.findIndex(step => step.some(value => value.includes(text)))

const validateStep = ['node', 'scripts/pre-push.mjs']
const quickStep = ['sh', '-ec', 'pnpm run check:format && pnpm run lint:spell']
const installStep = ['pnpm', 'install', '--frozen-lockfile']
// The order of `bash scripts/pre-push-web.sh` with no mode, and of its hook steps.
const webModes = ['motion', 'mcp', 'coverage', 'interactions', 'frameworks', 'accessibility']
const nativeOnlyWebModes = ['motion', 'interactions', 'frameworks']

test('pre-push requires full validation on a miss and restores outputs on a clean stamp hit', () => {
  assert.equal(workspaceCommand(false), 'validate')

  assert.equal(workspaceCommand(true), 'build')

  assert.equal(JSON.parse(read('package.json')).scripts['pre-push'], 'quality ci local')

  assert.ok(stepIndex(validateStep) >= 0)

  for (const step of steps) {
    assert.ok(!step.some(value => /check:affected|--changed/u.test(value)), step.join(' '))

    assert.ok(!containsSequence(step, ['run', 'pre-push']), step.join(' '))
  }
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

test('only successful checks of the same verified clean push can be reused', async t => {
  const cwd = await mkdtemp(resolve(tmpdir(), 'lumen-retry-'))

  t.after(() => rm(cwd, { force: true, recursive: true }))

  const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim()

  git('init', '--quiet', '--initial-branch=main')
  git('config', 'user.email', 'push@example.com')
  git('config', 'user.name', 'Push Test')
  await writeFile(resolve(cwd, '.gitignore'), 'node_modules/\n')
  git('add', '.gitignore')
  git('commit', '-qm', 'base')

  const base = git('rev-parse', 'HEAD')

  git('commit', '--allow-empty', '-qm', 'head')

  const head = git('rev-parse', 'HEAD')
  const env = { ...process.env, QUALITY_HOOK: 'pre-push', QUALITY_PUSH_BASE: base, QUALITY_PUSH_HEAD: head }
  const args = ['scripts/pre-push-web.sh']
  const run = (status, overrides = {}, step = args) => runPushStep(cwd, step, { ...env, ...overrides }, () => status)

  assert.equal(run(17), 17)
  assert.equal(run(21), 21)
  assert.equal(run(0), 0)
  assert.equal(run(1), 0)
  assert.equal(run(1, {}, [...args, 'compatibility']), 1)
  assert.equal(run(2, { QUALITY_PUSH_BASE: head }), 2)
  assert.equal(run(0), 0)
  assert.equal(run(3, { LUMEN_PLAYWRIGHT_WORKERS: '99' }), 3)
  assert.equal(run(0), 0)
  assert.equal(run(4, { LUMEN_INTERACTION_BROWSERS: 'chromium' }), 4)
  assert.equal(run(0, { LUMEN_FRAMEWORK_CONFORMANCE_PROJECTS: 'chromium' }), 0)
  assert.equal(run(5), 5)
  assert.equal(run(0), 0)
  assert.equal(run(4, { QUALITY_HOOK: undefined }), 4)
  assert.equal(run(5), 5)
  assert.equal(run(0), 0)
  assert.equal(run(6, { QUALITY_PUSH_HEAD: undefined }), 6)
  assert.equal(run(0), 0)
  assert.equal(run(7, { QUALITY_PUSH_HEAD: base }), 7)

  const dirty = resolve(cwd, 'dirty.txt')

  assert.equal(run(0), 0)
  await writeFile(dirty, 'edit')
  assert.equal(run(8), 8)
  await rm(dirty)
  const editedDuringRun = runPushStep(cwd, args, env, () => {
    writeFileSync(dirty, 'edit')

    return 0
  })

  assert.equal(editedDuringRun, 0)
  await rm(dirty)
  assert.equal(run(9), 9)

  const now = Date.now()

  assert.equal(run(0), 0)
  t.mock.method(Date, 'now', () => now + 5 * 60 * 60 * 1000)
  assert.equal(run(10), 10)
})

test('the push range is verified and live checks remain outside the retry cache', () => {
  assert.equal(hook.expose_push_range, true)

  const groups = steps
    .filter(step => Object.hasOwn(groupJobs, step[2]))
    .map(step => [step[2], ...groupMembers(step.slice(3))])
  assert.deepEqual(groups, [
    ['--sequential', ['scripts/pre-push-performance.sh', 'docs'], ['scripts/pre-push-performance.sh', 'dots']],
    ['--parallel', ['scripts/pre-push-rust.sh', 'tests'], ['scripts/pre-push-web.sh', 'compatibility']],
    ['--parallel', ['scripts/pre-push-android.sh', 'packages'], ['scripts/pre-push-apple.sh', 'watch']],
    ['--parallel', ['scripts/pre-push-apple.sh', 'captures'], ['scripts/pre-push-android.sh', 'device']]
  ])

  assert.ok(stepIndex(['bash', 'scripts/pre-push-apple.sh', 'visual']) >= 0)

  assert.ok(stepIndex(['bash', 'scripts/pre-push-rust.sh', 'preflight']) >= 0)

  // Deployment preparation stays live and separate from the reusable mobile audits after it.
  const deployment = textIndex('pnpm --filter @santi020k/lumen-docs run prepare:cloudflare')
  const performance = sequenceIndex(['--sequential', 'scripts/pre-push-performance.sh', 'docs'])

  assert.ok(deployment >= 0 && !steps[deployment].includes('scripts/pre-push.mjs'))

  assert.ok(!steps[deployment].some(value => /performance|dots-site/u.test(value)))

  assert.equal(performance, deployment + 1)

  for (const mode of ['--parallel', '--sequential']) assert.ok(Object.hasOwn(groupJobs, mode), mode)

  assert.equal(groupJobs['--sequential'], 1)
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
    ['quality', 'stack', 'check'],
    installStep,
    ['quality', 'check', '--only', 'actionlint', '--require-checks']
  ])
    assert.ok(stepIndex(required) >= 0, required.join(' '))

  for (const required of [
    'quality release status --since origin/main',
    'node scripts/release-scope.mjs --github-output',
    '.github/scripts/docs-deployment-artifact.test.mjs',
    'pnpm --filter @santi020k/lumen-docs exec astro build',
    'pnpm --filter @santi020k/lumen-docs run prepare:cloudflare',
    'node "$artifact" verify',
    'scripts/pre-push-react-native.sh'
  ])
    assert.ok(textIndex(required) >= 0, required)

  const performance = read('scripts/pre-push-performance.sh')

  for (const required of [
    'pnpm run check:docs-performance',
    'pnpm --filter @santi020k/lumen-dots-site run build',
    'pnpm run check:dots-performance'
  ])
    assert.ok(performance.includes(required), required)

  for (const required of [
    ['scripts/pre-push-performance.sh', 'docs'],
    ['scripts/pre-push-performance.sh', 'dots'],
    ['scripts/pre-push-rust.sh', 'preflight'],
    ['scripts/pre-push-rust.sh', 'lint'],
    ['scripts/pre-push-rust.sh', 'tests'],
    ['scripts/pre-push-web.sh'],
    ['scripts/pre-push-web.sh', 'compatibility'],
    ['scripts/pre-push-android.sh', 'packages'],
    ['scripts/pre-push-android.sh', 'device']
  ])
    assert.ok(sequenceIndex(required) >= 0, required.join(' '))

  for (const mode of ['swift-package', 'consumers', 'watch', 'visual', 'captures'])
    assert.ok(sequenceIndex(['scripts/pre-push-apple.sh', mode]) >= 0, mode)

  const swiftPackage = sequenceIndex(['scripts/pre-push-apple.sh', 'swift-package'])
  const validate = stepIndex(validateStep)

  assert.ok(validate >= 0)

  assert.ok(swiftPackage < validate)

  // Inexpensive formatting and spelling checks run live, after setup and before any costly test.
  const quick = stepIndex(quickStep)

  assert.ok(quick >= 0)

  assert.ok(quick > stepIndex(installStep))

  for (const costly of [sequenceIndex(['scripts/pre-push-rust.sh', 'preflight']), swiftPackage, validate])
    assert.ok(quick < costly, String(costly))

  assert.ok(validate < sequenceIndex(['scripts/pre-push-apple.sh', 'visual']))

  // Rust lint reports right after the preflight, before Swift and the workspace. The Rust tests
  // stay paired with Node compatibility, after the workspace build.
  const preflight = stepIndex(['bash', 'scripts/pre-push-rust.sh', 'preflight'])
  const rustLint = stepIndex([...validateStep, 'scripts/pre-push-rust.sh', 'lint'])
  const rustTests = sequenceIndex(['--parallel', 'scripts/pre-push-rust.sh', 'tests'])

  assert.equal(rustLint, preflight + 1)

  assert.ok(rustLint < swiftPackage && swiftPackage < validate && validate < rustTests)

  assert.equal(sequenceIndex(['scripts/pre-push-rust.sh', 'crates']), -1, 'the hook runs each phase once')
})

// Runs the Rust gate with a logging Cargo stub, so no toolchain is needed.
async function rustGate(t) {
  const cwd = await mkdtemp(resolve(tmpdir(), 'lumen-rust-'))

  t.after(() => rm(cwd, { force: true, recursive: true }))

  const bin = resolve(cwd, 'bin')
  const log = resolve(cwd, 'log')

  await mkdir(bin)
  await mkdir(resolve(cwd, 'packages/gpui-theme'), { recursive: true })
  await writeFile(resolve(cwd, 'packages/gpui-theme/Cargo.lock'), '')
  await writeFile(resolve(cwd, 'stub'), 'x')
  // Report Linux so no Xcode lookup runs, and archive a fixture instead of the checkout.
  await writeFile(resolve(bin, 'uname'), '#!/bin/sh\necho Linux\n', { mode: 0o755 })
  // The git stub lists one lockfile and answers the advisory review with the reviewed trees.
  await writeFile(
    resolve(bin, 'git'),
    [
      '#!/bin/sh',
      'case $1 in',
      '  archive) cd "$STUB_DIR" && tar -cf - packages ;;',
      "  ls-files) printf '%s\\0' packages/gpui-theme/Cargo.lock ;;",
      `  --git-dir=*) for last; do :; done; crate=\${last#HEAD:crates/}`,
      '    sed -n "s/^  $crate=\\([0-9a-f]*\\).*/\\1/p" "$ROOT/scripts/check-zbus-backports.sh" ;;',
      '  *) exit 1 ;;',
      'esac',
      ''
    ].join('\n'),
    { mode: 0o755 }
  )
  const audit = resolve(cwd, 'cache/lumen/cargo-audit-0.23.0/bin')

  await mkdir(audit, { recursive: true })
  await writeFile(
    resolve(audit, 'cargo-audit'),
    [
      '#!/bin/sh',
      'if [ "$1" = --version ]; then echo "cargo-audit 0.23.0"; exit; fi',
      `printf 'cargo-audit|%s\\n' "$*" >> "$LOG"`,
      ''
    ].join('\n'),
    { mode: 0o755 }
  )
  await writeFile(
    resolve(bin, 'cargo'),
    [
      '#!/bin/sh',
      `case $PWD in "$ROOT") dir=. ;; "$ROOT"/*) dir=\${PWD#"$ROOT"/} ;; *) dir=workspace ;; esac`,
      `printf '%s|%s|%s\\n' "$dir" "\${CARGO_PROFILE_RELEASE_STRIP:-}" "$*" >> "$LOG"`,
      'case "$*" in *--workspace*) mkdir -p target/package && cp "$STUB_DIR/stub" lib.rs && tar -czf target/package/lumen-gpui-theme-0.crate lib.rs ;; esac',
      'if [ "$*" = "$FAIL" ]; then exit 9; fi',
      ''
    ].join('\n'),
    { mode: 0o755 }
  )

  return (mode, fail = '') => {
    writeFileSync(log, '')

    const result = spawnSync('bash', ['scripts/pre-push-rust.sh', mode], {
      cwd: root,
      encoding: 'utf8',
      env: {
        ...process.env,
        FAIL: fail,
        LOG: log,
        ROOT: root,
        STUB_DIR: cwd,
        LUMEN_TEST_SECRET: 'do-not-print',
        XDG_CACHE_HOME: resolve(cwd, 'cache'),
        PATH: `${bin}${delimiter}${process.env.PATH}`
      }
    })

    return { ...result, calls: readFileSync(log, 'utf8').split('\n').filter(Boolean) }
  }
}

test('the Rust lint and test phases together run every Cargo command of the full run', async t => {
  const rust = await rustGate(t)
  const lint = rust('lint')
  const tests = rust('tests')
  const crates = rust('crates')

  for (const result of [lint, tests, crates]) assert.equal(result.status, 0, result.stderr)

  assert.deepEqual(crates.calls, [...lint.calls, ...tests.calls])

  const command = call => call.split('|')[2]

  for (const call of lint.calls) assert.match(command(call), /^(clippy |\+\d+\.\d+\.\d+ check )/u, call)

  assert.ok(tests.calls.every(call => !command(call).startsWith('clippy')))

  for (const crate of ['gpui-fonts', 'gpui-theme', 'gpui', 'gpui-ce', 'dioxus']) {
    assert.ok(
      lint.calls.some(call => call.startsWith(`packages/${crate}|`)),
      crate
    )

    assert.ok(
      tests.calls.some(call => call.includes(crate)),
      crate
    )
  }

  for (const required of [
    'packages/gpui-ce||clippy --locked --all-targets --all-features -- -D warnings',
    'packages/dioxus||clippy --locked --lib --no-default-features -- -D warnings',
    '.||package --manifest-path packages/gpui-fonts/Cargo.toml --locked',
    'packages/gpui-theme||+1.85.0 test --locked --manifest-path ../gpui-fonts/Cargo.toml --ignore-rust-version',
    '.||doc --manifest-path packages/gpui/Cargo.toml --locked --no-deps',
    'packages/dioxus|symbols|run --locked --release --example feature_size --no-default-features',
    'packages/dioxus||package --locked',
    'workspace||package --locked --workspace --all-features'
  ])
    assert.equal(tests.calls.concat(lint.calls).filter(call => call === required).length, 1, required)

  assert.equal(tests.calls.at(-1), 'workspace||package --locked --workspace --all-features')

  // Every feature-size run strips symbols, and only those runs do.
  const featureSize = 'packages/dioxus|symbols|run --locked --release --example feature_size --no-default-features'

  assert.deepEqual(
    tests.calls.filter(call => call.includes('feature_size')),
    ['', ' --features icon-names', ' --features locale-data', ' --features default'].map(flags => featureSize + flags)
  )

  assert.ok(crates.calls.every(call => call.includes('feature_size') === call.split('|')[1].length > 0))

  for (const required of ['test --locked', 'doc --locked --no-deps --all-features'])
    assert.ok(
      tests.calls.some(call => command(call) === required),
      required
    )

  for (const mode of ['', 'unknown']) assert.equal(rust(mode).status, 2, mode)
})

test('the Rust preflight checks formatting, audits each lockfile and reviews the D-Bus advisories', async t => {
  const rust = await rustGate(t)
  const preflight = rust('preflight')

  assert.equal(preflight.status, 0, preflight.stderr)

  const crates = [
    'gpui-fonts',
    'gpui-theme',
    'gpui',
    'gpui-ce',
    'dioxus',
    'gpui-theme/examples/showcase',
    'gpui-theme/examples/gpui-ce'
  ]

  assert.deepEqual(preflight.calls, [
    ...crates.map(crate => `.||fmt --manifest-path packages/${crate}/Cargo.toml --check`),
    'cargo-audit|audit --file packages/gpui-theme/Cargo.lock',
    '.||+stable test --locked --manifest-path vendor/zbus/checks/Cargo.toml'
  ])

  const failing = 'fmt --manifest-path packages/gpui/Cargo.toml --check'
  const failed = rust('preflight', failing)

  assert.equal(failed.status, 9)

  assert.equal(failed.calls.at(-1), `.||${failing}`, 'later checks do not run')

  assert.ok(failed.stderr.includes(`Reproduce: (cd . && cargo ${failing})`), failed.stderr)
})

test('a failed Cargo command names its crate, line, status and rerun without the environment', async t => {
  const rust = await rustGate(t)
  const failing = 'test --locked --features brand-icons'
  const result = rust('tests', failing)

  assert.equal(result.status, 9)

  assert.equal(result.calls.at(-1), `packages/dioxus||${failing}`, 'later commands do not run')

  assert.match(result.stderr, /Rust check failed: dioxus \(line \d+, exit status 9\)/u)

  assert.ok(result.stderr.includes(`Reproduce: (cd packages/dioxus && cargo ${failing})`), result.stderr)

  for (const leaked of ['do-not-print', 'CARGO_TARGET_DIR', 'RUSTDOCFLAGS', 'PATH='])
    assert.ok(!result.stderr.includes(leaked), leaked)

  const script = read('scripts/pre-push-rust.sh').split('\n')
  const line = Number(/line (\d+)/u.exec(result.stderr)?.[1])

  assert.ok(script[line - 1]?.includes(failing), 'the reported line is the failing check')

  const lint = rust('lint', 'clippy --locked --all-targets -- -D warnings')

  assert.equal(lint.status, 9)

  assert.equal(lint.calls.length, 1)

  assert.ok(lint.stderr.includes('Rust check failed: gpui-fonts'), lint.stderr)

  // A feature-size failure reruns with its constant strip setting and nothing else.
  const size = 'run --locked --release --example feature_size --no-default-features --features icon-names'
  const sized = rust('tests', size)

  assert.equal(sized.status, 9)

  assert.ok(
    sized.stderr.includes(`Reproduce: (cd packages/dioxus && CARGO_PROFILE_RELEASE_STRIP=symbols cargo ${size})`),
    sized.stderr
  )

  // The temporary workspace is gone after the run, so the rerun is the tests phase itself.
  const workspace = rust('tests', 'package --locked --workspace --all-features')

  assert.equal(workspace.status, 9)

  assert.match(workspace.stderr, /Rust check failed: gpui-fonts and gpui-theme workspace \(line \d+, exit status 9\)/u)

  assert.ok(workspace.stderr.includes('Reproduce: bash scripts/pre-push-rust.sh tests'), workspace.stderr)

  for (const result of [sized, workspace]) {
    assert.doesNotMatch(result.stderr, /\(cd \. &&|mktemp|tmp/u)

    for (const leaked of ['do-not-print', 'CARGO_TARGET_DIR', 'RUSTDOCFLAGS', 'PATH='])
      assert.ok(!result.stderr.includes(leaked), leaked)
  }
})

test('local platform checks use the canonical tests and never update baselines or deploy', () => {
  const apple = read('scripts/pre-push-apple.sh')
  const rust = read('scripts/pre-push-rust.sh')
  const web = read('scripts/pre-push-web.sh')

  // Local Apple checks select the newest stable Xcode and its matching simulator runtime, and
  // report whether that toolchain is also the verified App Store release toolchain.
  assert.ok(apple.includes('DEVELOPER_DIR=$(node scripts/apple-toolchain.mjs developer-dir)'))

  assert.ok(apple.includes('node scripts/apple-toolchain.mjs runtime "$2"'))

  assert.ok(apple.includes('apps/playground-apple/scripts/check-app-store-toolchain.sh'))

  assert.doesNotMatch(apple, /Xcode_\d|SimRuntime\.\$2-\d/u)

  assert.ok(web.includes('QUALITY_TASK_RUNTIME'))

  assert.ok(web.includes('tasks=(build typecheck test)'))

  for (const name of ['MOZ_APP_DATA', 'MOZ_LOCAL_APP_DATA']) {
    const setup = web.indexOf(`${name}=`)

    assert.ok(setup >= 0 && setup < web.indexOf('pnpm run test:interactions'))

    assert.ok(setup < web.indexOf('pnpm run test:framework-conformance'))
  }

  assert.ok(web.includes('pnpm --filter @santi020k/lumen-figma-plugin run package'))

  // Local coverage shares the machine. Keep Vitest's bounded default and explicit worker overrides.
  assert.doesNotMatch(web, /LUMEN_VITEST_MAX_WORKERS=\d/u)

  assert.ok(rust.includes('bash scripts/check-zbus-backports.sh'))

  assert.ok(rust.includes('for features in none icon-names locale-data default'))

  for (const mode of ['swift-package', 'watch', 'react-native', 'visual', 'framework-visual', 'captures'])
    assert.ok(apple.includes(`"$gate" ${mode}`), mode)

  // The Rust gate's Cargo calls and flags are checked through the Cargo stub above.
  for (const required of ['-D warnings', 'cargo-audit 0.23.0', 'examples/showcase'])
    assert.ok(rust.includes(required), required)

  for (const name of ['android', 'apple', 'performance', 'react-native', 'rust', 'web']) {
    const path = `scripts/pre-push-${name}.sh`

    assert.ok(textIndex(path) >= 0, path)

    const script = read(path)

    assert.match(script, /^set -euo pipefail$/mu)

    assert.doesNotMatch(script, /--update-snapshots|visual:update|cargo publish|wrangler deploy|--remote\b/u)

    const syntax = spawnSync('bash', ['-n', path], { cwd: root, encoding: 'utf8' })

    assert.equal(syntax.status, 0, syntax.stderr)
  }
})

test('a local Apple group captures and compares the hosted assignment in both appearances', async t => {
  const cwd = await mkdtemp(resolve(tmpdir(), 'lumen-group-'))
  t.after(() => rm(cwd, { force: true, recursive: true }))
  const script = 'scripts/verify-phone-captures.sh'
  const playground = 'apps/playground-apple/scripts'
  await mkdir(resolve(cwd, playground), { recursive: true })
  await mkdir(resolve(cwd, 'scripts'))
  await mkdir(resolve(cwd, '.github/scripts'), { recursive: true })
  for (const file of [
    script,
    'scripts/native-capture-retry.sh',
    '.github/scripts/apple-capture-shard.mjs',
    `${playground}/component-capture-catalog.generated.txt`
  ])
    await copyFile(resolve(root, file), resolve(cwd, file))
  await writeFile(
    resolve(cwd, playground, 'capture-component-screenshots.sh'),
    '#!/bin/sh\nshift\nprintf "%s\\n" "$@" > "$LUMEN_CAPTURE_APPEARANCE"\n',
    { mode: 0o755 }
  )
  await writeFile(resolve(cwd, 'pnpm'), '#!/bin/sh\necho "$*" >> compare\n', { mode: 0o755 })
  const run = (...args) =>
    spawnSync('bash', [script, ...args], {
      cwd,
      encoding: 'utf8',
      env: { ...process.env, QUALITY_HOOK: '', COMPONENTS: 'ignored', PATH: `${cwd}${delimiter}${process.env.PATH}` }
    })
  for (const args of [
    ['apple', '4'],
    ['apple', '0', '1'],
    ['android', '2']
  ])
    assert.equal(run(...args).status, 2)

  const result = run('apple', '2')
  assert.equal(result.status, 0, result.stderr)
  const group = captureShard(read(`${playground}/component-capture-catalog.generated.txt`), 2, 4)
  const slugs = group.map(name => name.toLowerCase().replaceAll(' ', '-')).join(',')
  const comparisons = readFileSync(resolve(cwd, 'compare'), 'utf8').trim().split('\n')
  assert.equal(comparisons.length, 2)
  for (const [index, appearance] of ['light', 'dark'].entries()) {
    assert.deepEqual(readFileSync(resolve(cwd, appearance), 'utf8').trim().split('\n'), group)
    assert.ok(comparisons[index].includes(`--components=${slugs} `))
    assert.equal(comparisons[index].includes('--compare-dark'), index === 1)
    assert.ok(comparisons[index].includes('--tolerance=0.12'))
  }
})

test('an Android lane captures one appearance and narrows only to known catalog slugs', async t => {
  const cwd = await mkdtemp(resolve(tmpdir(), 'lumen-android-lane-'))
  t.after(() => rm(cwd, { force: true, recursive: true }))
  const script = 'scripts/verify-phone-captures.sh'
  const playground = 'apps/playground-android/scripts'
  const catalogFile = `${playground}/component-capture-catalog.generated.txt`
  await mkdir(resolve(cwd, playground), { recursive: true })
  await mkdir(resolve(cwd, 'scripts'))
  for (const file of [script, 'scripts/native-capture-retry.sh', catalogFile])
    await copyFile(resolve(root, file), resolve(cwd, file))
  // Record the requested components per appearance and leave one capture to move.
  await writeFile(
    resolve(cwd, playground, 'capture-component-screenshots.sh'),
    '#!/bin/sh\nout="$1"; shift\nmkdir -p "$out/phone"\n: > "$out/phone/fixture.png"\nprintf "%s\\n" "$@" > "dark-$LUMEN_CAPTURE_DARK"\n',
    { mode: 0o755 }
  )
  await writeFile(resolve(cwd, 'pnpm'), '#!/bin/sh\necho "$*" >> compare\n', { mode: 0o755 })
  const run = (args, components = '') =>
    spawnSync('bash', [script, ...args], {
      cwd,
      encoding: 'utf8',
      env: {
        ...process.env,
        QUALITY_HOOK: '',
        LUMEN_CAPTURE_COMPONENTS: components,
        PATH: `${cwd}${delimiter}${process.env.PATH}`
      }
    })
  const reset = () => rm(resolve(cwd, 'compare'), { force: true })

  for (const [args, components] of [
    [['android', 'sepia'], ''],
    [['android', 'light', 'dark'], ''],
    [['android', 'light'], 'not-a-component'],
    [['android', 'light'], 'Button'],
    [['android', 'light'], 'button;rm'],
    [['apple', '0'], 'button'],
    [['react-native'], 'bad/slug']
  ])
    assert.equal(run(args, components).status, 2, `${args.join(' ')} ${components}`)

  for (const appearance of ['light', 'dark']) {
    await reset()
    const result = run(['android', appearance])
    assert.equal(result.status, 0, result.stderr)
    const comparisons = readFileSync(resolve(cwd, 'compare'), 'utf8').trim().split('\n')
    assert.equal(comparisons.length, 1)
    assert.equal(comparisons[0].includes('--compare-dark'), appearance === 'dark')
    assert.doesNotMatch(comparisons[0], /--components=/u)
    // No arguments: the capture script falls back to the complete generated catalog.
    assert.equal(readFileSync(resolve(cwd, `dark-${appearance === 'dark'}`), 'utf8').trim(), '')
  }

  const catalog = read(catalogFile).trim().split('\n')
  const chosen = [catalog.find(name => name.includes(' ')), catalog[0]]
  const slugs = chosen.map(name => name.toLowerCase().replaceAll(' ', '-')).join(',')
  await reset()
  const focused = run(['android', 'dark'], slugs)
  assert.equal(focused.status, 0, focused.stderr)
  assert.deepEqual(readFileSync(resolve(cwd, 'dark-true'), 'utf8').trim().split('\n'), chosen)
  const comparison = readFileSync(resolve(cwd, 'compare'), 'utf8').trim()
  assert.ok(comparison.includes(`--platform=android --source=default --compare-dark --components=${slugs} `))

  // Without an appearance, a local run still checks both.
  await reset()
  assert.equal(run(['android']).status, 0)
  assert.equal(readFileSync(resolve(cwd, 'compare'), 'utf8').trim().split('\n').length, 2)
})

test('only reviewed source checks can reuse passes across revisions', () => {
  assert.ok(independentDirectories(['scripts/pre-push-rust.sh', 'crates']).includes('packages/swift/Tests'))
  assert.deepEqual(independentDirectories(['scripts/pre-push-web.sh']), [])
  assert.throws(() => groupMembers(['one', '--and']))

  // Only native and built-site checks that never start the motion suite may ignore its specs.
  for (const source of [
    ['scripts/pre-push-rust.sh', 'lint'],
    ['scripts/pre-push-rust.sh', 'tests'],
    ['scripts/pre-push-rust.sh', 'crates'],
    ['scripts/pre-push-apple.sh', 'swift-package'],
    ['scripts/pre-push-apple.sh', 'watch'],
    ['scripts/pre-push-apple.sh', 'captures'],
    ['scripts/pre-push-android.sh', 'packages'],
    ['scripts/pre-push-android.sh', 'device'],
    ['scripts/pre-push-react-native.sh'],
    ['scripts/pre-push-performance.sh', 'docs'],
    ['scripts/pre-push-performance.sh', 'dots']
  ]) {
    assert.ok(independentDirectories(source).includes('tests/motion'), source.join(' '))

    assert.deepEqual(independentDirectories([...source, 'extra']), [], source.join(' '))
  }

  // Each check keys the sources of its own platform and every shared input.
  const own = {
    'scripts/pre-push-apple.sh': [
      'packages/swift/Sources',
      'packages/swift/Tests',
      'apps/playground-apple/project.yml'
    ],
    'scripts/pre-push-android.sh': ['packages/compose/src', 'packages/swift/Sources', 'apps/playground-android'],
    'scripts/pre-push-react-native.sh': ['packages/react-native', 'packages/swift/Sources', 'apps/docs'],
    'scripts/pre-push-performance.sh': [
      'packages/swift/Sources',
      'packages/dioxus/src',
      'apps/docs/src/components',
      'apps/dots/src/components'
    ]
  }
  for (const [script, mode] of [
    ['scripts/pre-push-apple.sh', 'watch'],
    ['scripts/pre-push-apple.sh', 'captures'],
    ['scripts/pre-push-android.sh', 'device'],
    ['scripts/pre-push-react-native.sh'],
    ['scripts/pre-push-performance.sh', 'docs'],
    ['scripts/pre-push-performance.sh', 'dots']
  ]) {
    const omitted = independentDirectories(mode ? [script, mode] : [script])

    for (const kept of [...own[script], 'packages/core', 'registry', 'scripts'])
      assert.ok(
        !omitted.some(
          directory => directory === kept || directory.startsWith(`${kept}/`) || kept.startsWith(`${directory}/`)
        ),
        `${mode} ${kept}`
      )
  }

  for (const gate of [
    ['scripts/pre-push-rust.sh', 'preflight'],
    ['scripts/pre-push-apple.sh', 'visual'],
    ['scripts/pre-push-apple.sh', 'consumers'],
    ['scripts/pre-push-apple.sh', 'capture-group'],
    ['scripts/pre-push-android.sh', 'instrumentation'],
    ['scripts/pre-push-react-native.sh', 'extra'],
    ['scripts/pre-push-performance.sh'],
    ['scripts/pre-push-performance.sh', 'unknown'],
    ['scripts/pre-push-web.sh', 'compatibility'],
    ...['mcp', 'coverage', 'accessibility'].map(mode => ['scripts/pre-push-web.sh', mode])
  ])
    assert.deepEqual(independentDirectories(gate), [], gate.join(' '))

  // Three browser suites may skip only the native-only Swift tests and Compose library sources.
  for (const mode of nativeOnlyWebModes) {
    assert.deepEqual(independentDirectories(['scripts/pre-push-web.sh', mode]), [
      'packages/swift/Tests',
      'packages/compose/src'
    ])

    assert.deepEqual(independentDirectories(['scripts/pre-push-web.sh', mode, 'extra']), [], mode)
  }
})

test('the native-only directories skipped by three web suites are never read by them', () => {
  // The browser builds, servers and specs of these suites. A reference to a skipped directory
  // here means the suite reads it and must key it again.
  const sources = [
    'playwright.motion.config.ts',
    'playwright.interactions.config.ts',
    'playwright.conformance.config.ts',
    'playwright.figma.config.ts',
    'scripts/measure-route-delivery.mjs',
    'scripts/smoke-consumer-packages.mjs',
    'apps/docs/astro.config.ts',
    'apps/docs/scripts/prepare-native-live-previews.mjs',
    'apps/figma-plugin/scripts/build.mjs',
    'apps/figma-plugin/scripts/package.mjs',
    'apps/figma-plugin/scripts/verify-generated.mjs',
    'apps/figma-plugin/scripts/verify-web-consumers.mjs'
  ]

  for (const path of sources) assert.doesNotMatch(read(path), /swift\/Tests|compose\/src\b/u, path)

  // No JavaScript workspace or Turbo task depends on the native packages.
  assert.doesNotMatch(read('turbo.json'), /compose|swift/iu)
})

test('the directories skipped by native captures, watchOS and performance audits are never read by them', () => {
  // A reference to a skipped directory here means the check reads it and must key it again.
  const rust = /(?:dioxus|gpui|gpui-ce)\/src\b/u
  const swiftTests = /swift\/Tests/u
  const compose = /compose\/src\b/u
  const motion = /tests\/motion/u
  const reads = [
    [
      [
        'apps/playground-apple/scripts/test-watch-playground.sh',
        'apps/playground-apple/scripts/capture-component-screenshots.sh',
        '.github/scripts/apple-capture-products.mjs',
        '.github/scripts/apple-capture-shard.mjs'
      ],
      [rust, compose, motion]
    ],
    [['apps/playground-android/scripts/capture-component-screenshots.sh'], [rust, swiftTests, motion]],
    [
      [
        'scripts/pre-push-react-native.sh',
        'scripts/prepare-packed-react-native-canary.mjs',
        'scripts/smoke-react-native-native-package.mjs'
      ],
      [rust, swiftTests, compose, motion]
    ],
    [
      [
        'scripts/verify-phone-captures.sh',
        'apps/docs/scripts/sync-native-component-captures.mjs',
        'scripts/pre-push-performance.sh',
        'scripts/check-docs-performance.mjs',
        'scripts/lib/docs-performance.mjs',
        'apps/docs/astro.config.ts',
        'apps/docs/scripts/prepare-native-live-previews.mjs',
        'apps/dots/astro.config.ts',
        ...['card', 'component-art', 'generate-og'].map(name => `apps/dots/scripts/${name}.mjs`)
      ],
      [rust, swiftTests, compose, motion]
    ]
  ]

  for (const [paths, patterns] of reads)
    for (const path of paths) for (const pattern of patterns) assert.doesNotMatch(read(path), pattern, path)

  // The Apple and Android checks run their platform sections only.
  const apple = read('scripts/pre-push-apple.sh')
  const android = read('scripts/pre-push-android.sh')

  for (const pattern of [rust, compose, motion]) assert.doesNotMatch(apple, pattern)

  for (const pattern of [rust, swiftTests, motion]) assert.doesNotMatch(android, pattern)
})

test('platform-only edits keep native captures, watchOS and performance passes, and shared edits do not', async t => {
  const cwd = await mkdtemp(resolve(tmpdir(), 'lumen-native-independent-'))

  t.after(() => rm(cwd, { force: true, recursive: true }))

  const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim()
  const commit = async (path, content) => {
    await mkdir(dirname(resolve(cwd, path)), { recursive: true })
    await writeFile(resolve(cwd, path), content)
    git('add', path)
    git('commit', '-qm', path)

    return git('rev-parse', 'HEAD')
  }

  git('init', '--quiet', '--initial-branch=main')
  git('config', 'user.email', 'push@example.com')
  git('config', 'user.name', 'Push Test')

  const base = await commit('scripts/shared.mjs', 'one')
  const checks = [
    ['scripts/pre-push-apple.sh', 'watch'],
    ['scripts/pre-push-apple.sh', 'captures'],
    ['scripts/pre-push-android.sh', 'device'],
    ['scripts/pre-push-react-native.sh'],
    ['scripts/pre-push-performance.sh', 'docs'],
    ['scripts/pre-push-performance.sh', 'dots']
  ]
  const keys = head =>
    checks.map(
      args =>
        pushKey({
          cwd,
          args,
          env: { QUALITY_HOOK: 'pre-push', QUALITY_PUSH_BASE: base, QUALITY_PUSH_HEAD: head },
          runtime: () => [],
          ...sourceInputs(args)
        })?.key
    )
  const omitted = (args, path) => independentDirectories(args).some(directory => path.startsWith(`${directory}/`))

  // Reuse across revisions needs every advisory file as a tracked regular file.
  for (const path of sourceInputs(checks[0]).independentFiles) await commit(path, 'first')

  let previous = keys(await commit('tests/motion/first.spec.ts', 'first'))

  for (const value of previous) assert.ok(value)

  for (const path of [
    'packages/dioxus/src/a.rs',
    'packages/gpui/src/b.rs',
    'packages/gpui-ce/src/c.rs',
    'packages/swift/Tests/LumenUITests/D.swift',
    'packages/compose/src/main/E.kt',
    'tests/motion/docs-navigation.spec.ts',
    // Shared and look-alike paths stay keyed for every check.
    'packages/swift/Sources/LumenUI/F.swift',
    'packages/compose/phone/src/main/G.kt',
    'packages/dioxus/Cargo.toml',
    'packages/gpui/src-extra/H.rs',
    'apps/playground-apple/I.swift',
    'apps/playground-android/J.kt',
    'apps/docs/src/pages/docs/button.astro',
    'apps/dots/src/pages/showcase.astro',
    'apps/playground-apple/WatchUITests/Watch.swift',
    'apps/playground-apple/Sources/LumenApplePlayground/Home.swift',
    'apps/docs/src/K.astro',
    'apps/dots/src/L.astro',
    'registry/lumen.registry.json',
    'scripts/shared.mjs'
  ]) {
    const next = keys(await commit(path, 'edit'))

    for (const [index, args] of checks.entries()) {
      assert.ok(next[index])

      if (omitted(args, path)) assert.equal(next[index], previous[index], `${args.join(' ')} ${path}`)
      else assert.notEqual(next[index], previous[index], `${args.join(' ')} ${path}`)
    }

    previous = next
  }

  // Each check keeps its own platform keyed.
  for (const [args, path] of [
    [checks[0], 'packages/swift/Tests/LumenUITests/D.swift'],
    [checks[2], 'packages/compose/src/main/E.kt']
  ])
    assert.ok(!omitted(args, path), args.join(' '))
})

// A clean committed repository whose hook steps write only to ignored files.
async function groupRepository(t) {
  const cwd = await mkdtemp(resolve(tmpdir(), 'lumen-group-retry-'))

  t.after(() => rm(cwd, { force: true, recursive: true }))

  const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim()

  git('init', '--quiet', '--initial-branch=main')
  git('config', 'user.email', 'push@example.com')
  git('config', 'user.name', 'Push Test')
  await writeFile(resolve(cwd, '.gitignore'), 'node_modules/\n')
  // Each member counts its runs and fails while its fail marker exists.
  for (const name of ['one', 'two'])
    await writeFile(
      resolve(cwd, `${name}.sh`),
      `mkdir -p node_modules\necho run >> node_modules/${name}.log\n[ ! -e node_modules/${name}.fail ]\n`
    )
  git('add', '.')
  git('commit', '-qm', 'base')

  const base = git('rev-parse', 'HEAD')

  git('commit', '--allow-empty', '-qm', 'head')

  const env = {
    ...process.env,
    QUALITY_HOOK: 'pre-push',
    QUALITY_PUSH_BASE: base,
    QUALITY_PUSH_HEAD: git('rev-parse', 'HEAD')
  }
  const runs = name => {
    try {
      return readFileSync(resolve(cwd, `node_modules/${name}.log`), 'utf8')
        .split('\n')
        .filter(Boolean).length
    } catch {
      return 0
    }
  }
  const hook = mode =>
    spawnSync(process.execPath, [resolve(root, 'scripts/pre-push.mjs'), mode, 'one.sh', '--and', 'two.sh'], {
      cwd,
      encoding: 'utf8',
      env
    })

  return { cwd, runs, hook }
}

for (const mode of ['--parallel', '--sequential'])
  test(`a ${mode} retry reruns only the members that did not pass`, async t => {
    const { cwd, runs, hook } = await groupRepository(t)
    const fail = resolve(cwd, 'node_modules/one.fail')

    await mkdir(dirname(fail), { recursive: true })
    await writeFile(fail, '')

    const first = hook(mode)

    assert.equal(first.status, 1, first.stderr)
    assert.deepEqual([runs('one'), runs('two')], [1, 1], 'the second member runs after the first fails')

    const retry = hook(mode)

    assert.equal(retry.status, 1, retry.stderr)
    assert.deepEqual([runs('one'), runs('two')], [2, 1])
    assert.ok(retry.stdout.includes('Reusing passed two.sh'), retry.stdout)

    await rm(fail)

    const fixed = hook(mode)

    assert.equal(fixed.status, 0, fixed.stderr)
    assert.deepEqual([runs('one'), runs('two')], [3, 1])

    const again = hook(mode)

    assert.equal(again.status, 0, again.stderr)
    assert.deepEqual([runs('one'), runs('two')], [3, 1], 'both passes are reused')
  })

test('the sequential group never overlaps its members', async t => {
  const cwd = await mkdtemp(resolve(tmpdir(), 'lumen-sequential-'))

  t.after(() => rm(cwd, { force: true, recursive: true }))

  for (const name of ['one', 'two'])
    await writeFile(
      resolve(cwd, `${name}.sh`),
      `if ! mkdir busy 2>/dev/null; then echo overlap > overlap; exit 1; fi\nsleep 0.3\nrmdir busy\necho ${name} >> order\n`
    )

  const result = spawnSync(
    process.execPath,
    [resolve(root, 'scripts/pre-push.mjs'), '--sequential', 'one.sh', '--and', 'two.sh'],
    { cwd, encoding: 'utf8' }
  )

  assert.equal(result.status, 0, result.stderr)
  assert.equal(readFileSync(resolve(cwd, 'order'), 'utf8'), 'one\ntwo\n')
})

test('the performance script runs exactly one audit per mode', async t => {
  const cwd = await mkdtemp(resolve(tmpdir(), 'lumen-performance-'))

  t.after(() => rm(cwd, { force: true, recursive: true }))

  const log = resolve(cwd, 'log')

  await writeFile(resolve(cwd, 'pnpm'), `#!/bin/sh\necho "$*" >> "$LOG"\n`, { mode: 0o755 })

  const audit = (...args) => {
    writeFileSync(log, '')

    const result = spawnSync('bash', ['scripts/pre-push-performance.sh', ...args], {
      cwd: root,
      encoding: 'utf8',
      env: { ...process.env, LOG: log, PATH: `${cwd}${delimiter}${process.env.PATH}` }
    })

    return { ...result, calls: readFileSync(log, 'utf8').split('\n').filter(Boolean) }
  }

  assert.deepEqual(audit('docs').calls, ['run check:docs-performance'])

  assert.deepEqual(audit('dots').calls, ['--filter @santi020k/lumen-dots-site run build', 'run check:dots-performance'])

  for (const args of [[], ['unknown'], ['docs', 'dots'], ['']]) {
    const rejected = audit(...args)

    assert.equal(rejected.status, 2, args.join(' '))

    assert.deepEqual(rejected.calls, [], args.join(' '))
  }
})

test('a change confined to the browser motion specs keeps only native source passes', async t => {
  const cwd = await mkdtemp(resolve(tmpdir(), 'lumen-independent-'))

  t.after(() => rm(cwd, { force: true, recursive: true }))

  const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim()
  const commit = async (path, content) => {
    await mkdir(dirname(resolve(cwd, path)), { recursive: true })
    await writeFile(resolve(cwd, path), content)
    git('add', path)
    git('commit', '-qm', path)

    return git('rev-parse', 'HEAD')
  }

  git('init', '--quiet', '--initial-branch=main')
  git('config', 'user.email', 'push@example.com')
  git('config', 'user.name', 'Push Test')

  const base = await commit('scripts/shared.mjs', 'one')
  const spec = 'tests/motion/docs-navigation.spec.ts'
  const reporting = sourceInputs(['scripts/pre-push-web.sh', 'motion']).independentFiles
  for (const path of reporting) await commit(path, 'first')
  const key = (args, head) =>
    pushKey({
      cwd,
      args,
      env: { QUALITY_HOOK: 'pre-push', QUALITY_PUSH_BASE: base, QUALITY_PUSH_HEAD: head },
      runtime: () => [],
      ...sourceInputs(args)
    })?.key
  const checks = [
    ['scripts/pre-push-rust.sh', 'crates'],
    ['scripts/pre-push-apple.sh', 'swift-package'],
    ['scripts/pre-push-android.sh', 'packages'],
    ['scripts/pre-push-web.sh', 'motion'],
    ['scripts/pre-push-web.sh', 'accessibility'],
    ['scripts/pre-push-apple.sh', 'visual'],
    ['scripts/pre-push-apple.sh', 'consumers']
  ]
  const keys = head => checks.map(args => key(args, head))

  const first = keys(await commit(spec, 'first'))
  const motionOnly = keys(await commit(spec, 'second'))
  const advisory = keys(await commit('scripts/ci-retries.json', 'second'))
  const shared = keys(await commit('scripts/shared.mjs', 'two'))

  for (const value of [...first, ...motionOnly, ...shared]) assert.ok(value)

  assert.deepEqual(motionOnly.slice(0, 3), first.slice(0, 3))

  for (const [index, args] of checks.entries()) {
    if (index >= 3) assert.notEqual(motionOnly[index], first[index], args.join(' '))

    if (index < 4) assert.equal(advisory[index], motionOnly[index], args.join(' '))
    else assert.notEqual(advisory[index], motionOnly[index], args.join(' '))
    assert.notEqual(shared[index], advisory[index], args.join(' '))
  }
})

test('native-only edits keep three web passes and every shared edit invalidates them', async t => {
  const cwd = await mkdtemp(resolve(tmpdir(), 'lumen-web-independent-'))

  t.after(() => rm(cwd, { force: true, recursive: true }))

  const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim()
  const commit = async (path, content) => {
    await mkdir(dirname(resolve(cwd, path)), { recursive: true })
    await writeFile(resolve(cwd, path), content)
    git('add', path)
    git('commit', '-qm', path)

    return git('rev-parse', 'HEAD')
  }

  git('init', '--quiet', '--initial-branch=main')
  git('config', 'user.email', 'push@example.com')
  git('config', 'user.name', 'Push Test')

  const base = await commit('scripts/shared.mjs', 'one')
  const checks = webModes.map(mode => ['scripts/pre-push-web.sh', mode])
  const keys = head =>
    checks.map(
      args =>
        pushKey({
          cwd,
          args,
          env: { QUALITY_HOOK: 'pre-push', QUALITY_PUSH_BASE: base, QUALITY_PUSH_HEAD: head },
          runtime: () => [],
          independent: independentDirectories(args)
        })?.key
    )
  const reused = index => nativeOnlyWebModes.includes(webModes[index])

  let previous = keys(await commit('packages/swift/Tests/LumenUITests/A.swift', 'first'))

  for (const path of ['packages/swift/Tests/LumenUITests/A.swift', 'packages/compose/src/main/B.kt']) {
    const next = keys(await commit(path, 'native only'))

    for (const [index, value] of next.entries()) {
      assert.ok(value)

      if (reused(index)) assert.equal(value, previous[index], `${webModes[index]} ${path}`)
      else assert.notEqual(value, previous[index], `${webModes[index]} ${path}`)
    }

    previous = next
  }

  // Shared and look-alike paths stay keyed for every web suite, including the motion specs.
  for (const path of [
    'packages/swift/Sources/LumenUI/C.swift',
    'packages/compose/phone/src/main/D.kt',
    'packages/compose/build.gradle.kts',
    'packages/compose/src-extra/E.kt',
    'tests/motion/docs-navigation.spec.ts',
    'scripts/shared.mjs'
  ]) {
    const next = keys(await commit(path, 'shared'))

    for (const [index, value] of next.entries()) assert.notEqual(value, previous[index], `${webModes[index]} ${path}`)

    previous = next
  }
})

test('only the coverage step of a validated clean tree reuses the coverage that validation enforced', () => {
  const scripts = JSON.parse(read('package.json')).scripts
  const asked = []
  const validated = value => () => {
    asked.push(value)

    return value
  }

  assert.deepEqual(coverageStep, ['scripts/pre-push-web.sh', 'coverage'])

  assert.ok(stepIndex([...validateStep, ...coverageStep]) >= 0)

  assert.equal(coveredByValidation(coverageStep, validated(true)), true)

  assert.equal(coveredByValidation(coverageStep, validated(false)), false)

  // Other suites, extra arguments and the full web run never consult the stamp.
  for (const args of [
    ['scripts/pre-push-web.sh'],
    ['scripts/pre-push-web.sh', 'coverage', 'extra'],
    ['scripts/pre-push-web.sh', 'motion'],
    ['scripts/pre-push-web.sh', 'compatibility'],
    ['scripts/pre-push-apple.sh', 'coverage']
  ])
    assert.equal(coveredByValidation(args, validated(true)), false, args.join(' '))

  assert.deepEqual(asked, [true, false])

  // Validation runs the same coverage script the step runs, inside the stamped chain.
  assert.ok(scripts['validate:repo'].split(' && ').includes('pnpm run test:validate'))

  assert.ok(scripts['test:validate'].startsWith('pnpm run test:web-coverage && '))

  assert.ok(read('scripts/pre-push-web.sh').includes('pnpm run test:web-coverage'))
})

test('a failed parallel member reports its exit status and a direct rerun command', () => {
  const member = ['scripts/pre-push-rust.sh', 'tests']

  assert.equal(memberCommand(member), 'bash scripts/pre-push-rust.sh tests')

  assert.deepEqual(memberOutcome(member, 0, null), {
    status: 0,
    message: 'Passed bash scripts/pre-push-rust.sh tests\n'
  })

  assert.deepEqual(memberOutcome(member, 9, null), {
    status: 9,
    message:
      'Failed bash scripts/pre-push-rust.sh tests with exit status 9.\nReproduce: bash scripts/pre-push-rust.sh tests\n'
  })

  const signalled = memberOutcome(member, null, 'SIGTERM')

  assert.equal(signalled.status, 1)

  assert.ok(signalled.message.includes('with signal SIGTERM.'))
})

test('each web suite is a retryable step and the legacy run still covers all of them', async t => {
  const webStep = mode => stepIndex(['node', 'scripts/pre-push.mjs', 'scripts/pre-push-web.sh', mode])
  const indexes = webModes.map(webStep)

  for (const [index, mode] of webModes.entries()) assert.ok(indexes[index] >= 0, mode)

  assert.deepEqual(
    [...indexes].sort((a, b) => a - b),
    indexes,
    'web suites run in the documented order'
  )

  // Motion reports right after the browsers are ready, before the other costly gates.
  const motion = webStep('motion')

  assert.equal(motion, stepIndex(['pnpm', 'exec', 'playwright', 'install', 'chromium', 'firefox', 'webkit']) + 1)

  for (const later of [
    stepIndex(['bash', 'scripts/pre-push-apple.sh', 'visual']),
    sequenceIndex(['scripts/pre-push-performance.sh', 'docs']),
    sequenceIndex(['scripts/pre-push-web.sh', 'compatibility'])
  ])
    assert.ok(motion < later, String(later))

  // The hook runs the suites one by one, never the whole web script as one cached step.
  assert.equal(stepIndex([...validateStep, 'scripts/pre-push-web.sh']), -1)

  const cwd = await mkdtemp(resolve(tmpdir(), 'lumen-web-modes-'))

  t.after(() => rm(cwd, { force: true, recursive: true }))

  const log = resolve(cwd, 'log')
  const node = resolve(cwd, 'mcp-node')

  await writeFile(
    resolve(cwd, 'pnpm'),
    `#!/bin/sh\nprintf '%s|%s\\n' "\${MOZ_APP_DATA:+firefox}" "$*" >> "$LOG"\ncase "$*" in *dlx*) printf '%s\\n' "$STUB_NODE" ;; esac\n`,
    { mode: 0o755 }
  )
  await writeFile(node, `#!/bin/sh\nprintf '|node %s\\n' "$*" >> "$LOG"\n`, { mode: 0o755 })

  const web = (...args) => {
    writeFileSync(log, '')

    const result = spawnSync('bash', ['scripts/pre-push-web.sh', ...args], {
      cwd: root,
      encoding: 'utf8',
      env: {
        ...process.env,
        MOZ_APP_DATA: undefined,
        LOG: log,
        STUB_NODE: node,
        PATH: `${cwd}${delimiter}${process.env.PATH}`
      }
    })

    return { ...result, calls: readFileSync(log, 'utf8').split('\n').filter(Boolean) }
  }

  const full = web()

  assert.equal(full.status, 0, full.stderr)

  assert.deepEqual(
    full.calls,
    webModes.flatMap(mode => web(mode).calls)
  )

  for (const shard of [1, 2]) {
    const interactions = web(`interactions-${shard}`)
    assert.equal(interactions.status, 0, interactions.stderr)
    assert.deepEqual(interactions.calls, [
      `${process.platform === 'darwin' ? 'firefox' : ''}|run test:interactions --shard=${shard}/2`
    ])
    const accessibility = web(`accessibility-${shard}`)
    assert.equal(accessibility.status, 0, accessibility.stderr)
    const recipes = ['editorial', 'product-workflows', 'portable-editorial', 'rendered-audit']
    assert.deepEqual(accessibility.calls, [
      `|run test:a11y --shard=${shard}/2`,
      ...(shard === 1 ? recipes.map(suite => `|run test:${suite} --project=chromium`) : [])
    ])
  }
  const commands = full.calls.map(call => call.slice(call.indexOf('|') + 1))

  for (const required of [
    'node packages/mcp/scripts/smoke-package.mjs',
    'exec turbo run build --filter=@santi020k/lumen-core',
    'run test:web-coverage',
    'run test:interactions',
    'run test:framework-conformance',
    'run test:figma-plugin',
    '--filter @santi020k/lumen-figma-plugin run package',
    '--filter @santi020k/lumen-motion run test:browser',
    'run test:motion',
    'run check:route-delivery',
    'run measure:subscribe-form',
    ...['a11y', 'editorial', 'product-workflows', 'portable-editorial', 'rendered-audit'].map(
      suite => `run test:${suite} --max-failures=1`
    )
  ])
    assert.equal(commands.filter(command => command === required).length, 1, required)

  assert.ok(commands.indexOf('run test:motion') < commands.indexOf('run test:web-coverage'))
  assert.deepEqual(web('coverage').calls, [
    '|exec turbo run build --filter=@santi020k/lumen-core',
    '|run test:web-coverage'
  ])

  // Only the Firefox suites get the private macOS profile.
  const firefox = full.calls.filter(call => call.startsWith('firefox|')).map(call => call.slice('firefox|'.length))

  assert.deepEqual(
    firefox,
    process.platform === 'darwin' ? ['run test:interactions', 'run test:framework-conformance'] : []
  )

  for (const args of [['unknown'], [''], ['motion', 'extra']]) {
    const rejected = web(...args)

    assert.equal(rejected.status, 2, args.join(' '))

    assert.deepEqual(rejected.calls, [], args.join(' '))
  }
})

test('a failed parallel member blocks the hook and its sibling finishes', async t => {
  const cwd = await mkdtemp(resolve(tmpdir(), 'lumen-group-'))
  t.after(() => rm(cwd, { force: true, recursive: true }))
  await writeFile(resolve(cwd, 'one.sh'), 'exit 23\n')
  await writeFile(resolve(cwd, 'two.sh'), 'echo done > result\n')
  const result = spawnSync(
    process.execPath,
    [resolve(root, 'scripts/pre-push.mjs'), '--parallel', 'one.sh', '--and', 'two.sh'],
    { cwd, encoding: 'utf8' }
  )
  assert.equal(result.status, 23, result.stderr)
  assert.equal(readFileSync(resolve(cwd, 'result'), 'utf8').trim(), 'done')
  assert.ok(result.stderr.includes('Failed bash one.sh with exit status 23.\nReproduce: bash one.sh\n'), result.stderr)
  assert.ok(result.stdout.includes('Passed bash two.sh'), result.stdout)
  assert.ok(result.stderr.endsWith('Failed parallel checks: bash one.sh (exit 23)\n'), result.stderr)
})
