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
import { independentDirectories, runPushStep } from './lib/push-retry.mjs'
import { groupMembers, workspaceCommand } from './pre-push.mjs'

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

  const groups = steps.filter(step => step[2] === '--parallel').map(step => groupMembers(step.slice(3)))
  assert.deepEqual(groups, [
    [
      ['scripts/pre-push-rust.sh', 'crates'],
      ['scripts/pre-push-web.sh', 'compatibility']
    ],
    [
      ['scripts/pre-push-android.sh', 'packages'],
      ['scripts/pre-push-apple.sh', 'watch']
    ]
  ])

  assert.ok(stepIndex(['bash', 'scripts/pre-push-apple.sh', 'visual']) >= 0)

  assert.ok(stepIndex(['bash', 'scripts/pre-push-rust.sh', 'preflight']) >= 0)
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
    'pnpm run check:docs-performance',
    'pnpm run check:dots-performance',
    'scripts/pre-push-react-native.sh'
  ])
    assert.ok(textIndex(required) >= 0, required)

  for (const required of [
    ['scripts/pre-push-rust.sh', 'preflight'],
    ['scripts/pre-push-rust.sh', 'crates'],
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

  assert.ok(rust.includes('bash scripts/check-zbus-backports.sh'))

  assert.ok(rust.includes('for features in none icon-names locale-data default'))

  assert.ok(rust.includes('cargo run --locked --release --example feature_size'))

  for (const mode of ['swift-package', 'watch', 'react-native', 'visual', 'framework-visual', 'captures'])
    assert.ok(apple.includes(`"$gate" ${mode}`), mode)

  for (const required of ['cargo fmt', 'cargo clippy', '-D warnings', 'cargo test', 'cargo-audit', 'examples/showcase'])
    assert.ok(rust.includes(required), required)

  for (const name of ['android', 'apple', 'react-native', 'rust', 'web']) {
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
      env: { ...process.env, COMPONENTS: 'ignored', PATH: `${cwd}${delimiter}${process.env.PATH}` }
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

test('only reviewed source checks can reuse passes across revisions', () => {
  assert.ok(independentDirectories(['scripts/pre-push-rust.sh', 'crates']).includes('packages/swift/Tests'))
  assert.deepEqual(independentDirectories(['scripts/pre-push-apple.sh', 'captures']), [])
  assert.deepEqual(independentDirectories(['scripts/pre-push-web.sh']), [])
  assert.throws(() => groupMembers(['one', '--and']))

  // Only the native source checks may ignore the browser motion specs.
  for (const source of [
    ['scripts/pre-push-rust.sh', 'crates'],
    ['scripts/pre-push-apple.sh', 'swift-package'],
    ['scripts/pre-push-android.sh', 'packages']
  ]) {
    assert.ok(independentDirectories(source).includes('tests/motion'), source.join(' '))

    assert.deepEqual(independentDirectories([...source, 'extra']), [], source.join(' '))
  }

  for (const gate of [
    ['scripts/pre-push-rust.sh', 'preflight'],
    ['scripts/pre-push-apple.sh', 'visual'],
    ['scripts/pre-push-apple.sh', 'consumers'],
    ['scripts/pre-push-apple.sh', 'watch'],
    ['scripts/pre-push-android.sh', 'device'],
    ['scripts/pre-push-react-native.sh'],
    ['scripts/pre-push-web.sh', 'compatibility'],
    ...webModes.map(mode => ['scripts/pre-push-web.sh', mode])
  ])
    assert.deepEqual(independentDirectories(gate), [], gate.join(' '))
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
  const key = (args, head) =>
    pushKey({
      cwd,
      args,
      env: { QUALITY_HOOK: 'pre-push', QUALITY_PUSH_BASE: base, QUALITY_PUSH_HEAD: head },
      runtime: () => [],
      independent: independentDirectories(args)
    })?.key
  const checks = [
    ['scripts/pre-push-rust.sh', 'crates'],
    ['scripts/pre-push-apple.sh', 'swift-package'],
    ['scripts/pre-push-android.sh', 'packages'],
    ['scripts/pre-push-web.sh', 'motion'],
    ['scripts/pre-push-web.sh', 'accessibility'],
    ['scripts/pre-push-apple.sh', 'visual'],
    ['scripts/pre-push-android.sh', 'device']
  ]
  const keys = head => checks.map(args => key(args, head))

  const first = keys(await commit(spec, 'first'))
  const motionOnly = keys(await commit(spec, 'second'))
  const shared = keys(await commit('scripts/shared.mjs', 'two'))

  for (const value of [...first, ...motionOnly, ...shared]) assert.ok(value)

  assert.deepEqual(motionOnly.slice(0, 3), first.slice(0, 3))

  for (const [index, args] of checks.entries()) {
    if (index >= 3) assert.notEqual(motionOnly[index], first[index], args.join(' '))

    assert.notEqual(shared[index], motionOnly[index], args.join(' '))
  }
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
    textIndex('pnpm run check:docs-performance'),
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

  const commands = full.calls.map(call => call.slice(call.indexOf('|') + 1))

  for (const required of [
    'node packages/mcp/scripts/smoke-package.mjs',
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
})
