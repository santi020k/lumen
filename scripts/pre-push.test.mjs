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
import { cachedCheck, parallelChecks, pushKey, verifiedPush } from './lib/parallel-hooks.mjs'
import {
  captureInputs,
  deviceTestInputs,
  independentDirectories,
  runPushStep,
  sourceInputs
} from './lib/push-retry.mjs'
import { platformChecks, platformJobs, platformPlan, scheduleEnvironment } from './lib/push-schedule.mjs'
import { selectLocalCaptures } from './local-capture-scope.mjs'
import {
  coverageStep,
  coveredByValidation,
  formatDuration,
  group,
  groupJobs,
  groupMembers,
  groupSummary,
  liveCheck,
  memberCommand,
  memberOutcome,
  workspaceCommand
} from './pre-push.mjs'
import { sourceChecks } from './validation-source-checks.mjs'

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
const scheduleIndex = sequenceIndex(['node', 'scripts/pre-push.mjs', '--schedule'])
const scheduled = scheduleIndex >= 0 ? groupMembers(steps[scheduleIndex].slice(3)) : []
const scheduledIndex = member => scheduled.findIndex(other => isDeepStrictEqual(other, member))

const validateStep = ['node', 'scripts/pre-push.mjs']
const quickStep = ['sh', '-ec', 'pnpm run check:format && pnpm run lint:spell']
const installStep = ['pnpm', 'install', '--frozen-lockfile']
// The standalone accessibility mode runs the five suites that the hook schedules separately.
const auditSuites = ['a11y', 'editorial', 'product-workflows', 'portable-editorial', 'rendered-audit']
const webModes = ['motion', 'mcp', 'coverage', 'interactions', 'frameworks', ...auditSuites]
// The hook runs the standalone motion mode as these retryable members, in this order.
const motionModes = [
  'motion-primitives',
  'motion-chromium',
  'motion-mobile-chromium',
  'motion-webkit',
  'route-delivery',
  'subscribe-form'
]
const motionMembers = motionModes.map(mode => ['scripts/pre-push-web.sh', mode])
const nativeOnlyWebModes = ['motion', ...motionModes, 'interactions', 'frameworks', ...auditSuites]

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

async function installFixture(cwd) {
  await mkdir(resolve(cwd, 'node_modules'), { recursive: true })
  await writeFile(resolve(cwd, 'node_modules/.modules.yaml'), 'layoutVersion: 1\n')
  await writeFile(resolve(cwd, '.gitignore'), 'node_modules/\n.cache/\n.env*\n')
}

test('only successful checks of the same verified clean push can be reused', async t => {
  const cwd = await mkdtemp(resolve(tmpdir(), 'lumen-retry-'))

  t.after(() => rm(cwd, { force: true, recursive: true }))

  const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim()

  git('init', '--quiet', '--initial-branch=main')
  git('config', 'user.email', 'push@example.com')
  git('config', 'user.name', 'Push Test')
  await installFixture(cwd)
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

  assert.equal(run(0), 0)
  const now = Date.now()
  t.mock.method(Date, 'now', () => now + 21 * 24 * 60 * 60 * 1000)
  assert.equal(run(10), 0)
  await writeFile(resolve(cwd, 'node_modules/.modules.yaml'), 'layoutVersion: 2\n')
  assert.equal(run(11), 11)
  assert.equal(run(0), 0)
  await writeFile(resolve(cwd, '.env.local'), 'PUBLIC_EXAMPLE=changed\n')
  assert.equal(run(12), 12)
  assert.equal(run(0), 0)
  assert.equal(run(13, { PUBLIC_EXAMPLE: 'other' }), 13)
  assert.equal(run(0), 0)
  t.mock.restoreAll()
  assert.equal(run(14), 14, 'a future result is never evidence')
})

test('linked worktrees share step passes only for the same installation, and a missing Git directory still runs', async t => {
  const cwd = await mkdtemp(resolve(tmpdir(), 'lumen-shared-retry-'))
  const other = `${cwd}-other`
  const outside = await mkdtemp(resolve(tmpdir(), 'lumen-no-git-'))
  t.after(async () => {
    for (const path of [other, cwd, outside]) await rm(path, { force: true, recursive: true })
  })
  const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim()
  git('init', '--quiet', '--initial-branch=main')
  git('config', 'user.email', 'push@example.com')
  git('config', 'user.name', 'Push Test')
  await installFixture(cwd)
  git('add', '.gitignore')
  git('commit', '-qm', 'base')
  const base = git('rev-parse', 'HEAD')
  git('commit', '--allow-empty', '-qm', 'head')
  const head = git('rev-parse', 'HEAD')
  git('worktree', 'add', '--quiet', '-b', 'other', other)
  await mkdir(resolve(other, 'node_modules'))
  await writeFile(resolve(other, 'node_modules/.modules.yaml'), 'layoutVersion: 1\n')
  const top = directory =>
    execFileSync('git', ['rev-parse', '--show-toplevel'], { cwd: directory, encoding: 'utf8' }).trim()
  // Each worktree puts its own package binaries first, as pnpm does.
  const env = (directory, bin = top(directory)) => ({
    ...process.env,
    PATH: `${bin}/node_modules/.bin${delimiter}${process.env.PATH}`,
    QUALITY_HOOK: 'pre-push',
    QUALITY_PUSH_BASE: base,
    QUALITY_PUSH_HEAD: head
  })
  const run = (directory, status, step = ['scripts/pre-push-web.sh'], settings = env(directory)) =>
    runPushStep(directory, step, settings, () => status)

  assert.equal(run(cwd, 0), 0)
  assert.equal(run(other, 1), 0, 'the same inputs and installation in another worktree')
  const record = `refs/heads/other ${head} refs/heads/release ${base}\n`
  const expected = { head, target: 'refs/heads/release' }
  assert.deepEqual(verifiedPush(other, env(other), record), expected)
  const creation = `refs/heads/other ${head} refs/heads/release ${'0'.repeat(head.length)}\n`
  const hook = { QUALITY_HOOK: 'pre-push' }
  assert.deepEqual(verifiedPush(other, hook, creation), expected)
  assert.equal(verifiedPush(other, env(other), creation), undefined)
  assert.equal(verifiedPush(other, hook, creation + creation), undefined)
  assert.equal(verifiedPush(other, {}, creation), undefined)
  assert.equal(verifiedPush(cwd, env(cwd), record), undefined)
  assert.equal(verifiedPush(other, env(other), record + record), undefined)
  // Another checkout's binaries on PATH are an external difference.
  assert.equal(run(other, 2, undefined, env(other, top(cwd))), 2)
  assert.equal(run(other, 0), 0)
  // A failure in one worktree is never evidence in another.
  assert.equal(run(cwd, 3, ['scripts/pre-push-web.sh', 'compatibility']), 3)
  assert.equal(run(other, 4, ['scripts/pre-push-web.sh', 'compatibility']), 4)
  await writeFile(resolve(other, 'node_modules/.modules.yaml'), 'layoutVersion: 2\n')
  assert.equal(run(other, 5), 5, 'a different installation')

  // Without a Git directory every step runs and decides the result.
  assert.equal(run(outside, 0, undefined, env(cwd)), 0)
  assert.equal(run(outside, 6, undefined, env(cwd)), 6)
})

test('a web edit reuses verified native results only for the same catalog and toolchain', async t => {
  const cwd = await mkdtemp(resolve(tmpdir(), 'lumen-push-evidence-'))
  t.after(() => rm(cwd, { force: true, recursive: true }))
  const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim()
  git('init', '--quiet', '--initial-branch=topic')
  git('config', 'user.email', 'push@example.com')
  git('config', 'user.name', 'Push Test')
  const member = ['scripts/pre-push-react-native.sh']
  const put = async (name, content) => {
    await mkdir(dirname(resolve(cwd, name)), { recursive: true })
    await writeFile(resolve(cwd, name), content)
    git('add', name)
  }
  const commit = subject => {
    git('commit', '-qm', subject)
    return git('rev-parse', 'HEAD')
  }
  await installFixture(cwd)
  git('add', '.gitignore')
  for (const path of sourceInputs(member).independentFiles) await put(path, 'advisory')
  const main = commit('main')
  git('update-ref', 'refs/remotes/origin/main', main)
  await put('apps/playground-react-native/src/AgendaParityExample.tsx', 'one')
  const focused = commit('one screen')
  const environment = (base, head) => ({
    ...process.env,
    QUALITY_HOOK: 'pre-push',
    QUALITY_PUSH_BASE: base,
    QUALITY_PUSH_HEAD: head
  })
  let calls = 0
  const attempt = (base, head, settings = {}) => {
    const record = `refs/heads/topic ${head} refs/heads/topic ${base}\n`
    return runPushStep(
      cwd,
      member,
      { ...environment(base, head), ...settings },
      () => {
        calls++
        return 0
      },
      record
    )
  }
  assert.deepEqual(captureInputs(cwd, member, environment(main, focused)), [main, 'agenda'])
  assert.equal(attempt(main, focused), 0)
  const view = 'apps/docs/src/components/FrameworkExample.astro'
  await put(view, 'one')
  const full = commit('full catalog needed')
  assert.deepEqual(captureInputs(cwd, member, environment(focused, full)), [main, ''])
  assert.equal(attempt(focused, full), 0)
  assert.equal(calls, 2, 'a focused pass cannot cover the full catalog')
  await put(view, 'two')
  const page = commit('web follow-up')
  const later = Date.now() + 14 * 24 * 60 * 60 * 1000
  t.mock.method(Date, 'now', () => later)
  assert.equal(attempt(full, page), 0)
  assert.equal(calls, 2, 'same catalog and native inputs on the next verified push')
  assert.equal(attempt(full, page, { PLAYWRIGHT_BROWSERS_PATH: 'different' }), 0)
  assert.equal(calls, 3)
  assert.equal(attempt(full, page), 0)
  assert.equal(calls, 3, 'a different runtime keeps the original verified pass')
  const other = `refs/heads/topic ${page} refs/heads/other ${full}\n`
  assert.equal(
    runPushStep(cwd, member, environment(full, page), () => 1, other),
    1
  )
  assert.equal(attempt(full, page), 0)
  assert.equal(calls, 3, 'a failed push to another branch cannot erase this pass')
  await put('registry/native-components.json', '[]')
  const shared = commit('shared native catalog')
  assert.equal(attempt(page, shared, { PLAYWRIGHT_BROWSERS_PATH: 'different' }), 0)
  assert.equal(calls, 4)

  const chrome = resolve(cwd, 'node_modules/chrome')
  const measure = status =>
    runPushStep(
      cwd,
      ['scripts/pre-push-performance.sh', 'docs'],
      { ...environment(page, shared), CHROME_PATH: chrome },
      () => status,
      `refs/heads/topic ${shared} refs/heads/topic ${page}\n`
    )
  await writeFile(chrome, 'first')
  assert.equal(measure(0), 0)
  assert.equal(measure(1), 0)
  await writeFile(chrome, 'new browser')
  assert.equal(measure(2), 2)
})

test('device test evidence alone permits a gallery comparison before boot, never a skipped comparison', async t => {
  const cwd = await mkdtemp(resolve(tmpdir(), 'lumen-device-tests-'))
  t.after(() => rm(cwd, { force: true, recursive: true }))
  const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim()
  git('init', '--quiet', '--initial-branch=topic')
  git('config', 'user.email', 'push@example.com')
  git('config', 'user.name', 'Push Test')
  await installFixture(cwd)
  const put = async (file, value, mode = 0o644) => {
    await mkdir(dirname(resolve(cwd, file)), { recursive: true })
    await writeFile(resolve(cwd, file), value, { mode })
  }
  const args = ['scripts/pre-push-android.sh', 'device']
  assert.ok(deviceTestInputs(['scripts/pre-push-apple.sh', 'captures']))
  assert.equal(deviceTestInputs(['scripts/pre-push-android.sh', 'packages']), undefined)
  assert.equal(deviceTestInputs([...args, 'extra']), undefined)
  for (const file of deviceTestInputs(args).independentFiles) await put(file, 'fixture')
  const abi = process.arch === 'arm64' ? 'arm64-v8a' : 'x86_64'
  const sdk = resolve(cwd, 'node_modules/sdk')
  for (const folder of ['platform-tools', 'emulator', `system-images/android-35/google_apis/${abi}`])
    await put(`${sdk}/${folder}/source.properties`, 'revision one')
  await put(`${sdk}/bin/java`, '#!/bin/sh\necho fixture\n', 0o755)
  const commit = async (file, value) => {
    await put(file, value)
    git('add', '--all')
    git('commit', '-qm', file)
    return git('rev-parse', 'HEAD')
  }
  const calls = []
  const check = (base, head, status = 0) =>
    runPushStep(
      cwd,
      args,
      {
        ...process.env,
        QUALITY_HOOK: 'pre-push',
        QUALITY_PUSH_BASE: base,
        QUALITY_PUSH_HEAD: head,
        JAVA_HOME: sdk,
        ANDROID_HOME: sdk,
        ANDROID_SDK_ROOT: sdk
      },
      async (cached = false) => {
        calls.push(cached)
        return status
      },
      `refs/heads/topic ${head} refs/heads/topic ${base}\n`
    )
  const gallery = 'apps/docs/public/native-components/android/card.webp'
  const source = 'packages/compose/src/androidTest/Navigation.kt'
  const base = await commit(source, 'one')
  git('update-ref', 'refs/remotes/origin/main', base)
  const initial = await commit(gallery, 'one')
  assert.equal(await check(base, initial), 0)
  assert.equal(await check(base, initial), 0)
  assert.deepEqual(calls, [false])
  const update = await commit(gallery, 'two')
  assert.equal(await check(initial, update), 0)
  assert.deepEqual(calls, [false, true])
  // A new comparator still checks the pixels. A playground edit needs fresh pixels,
  // but neither change rebuilds or runs the separate Compose instrumentation APKs.
  const comparator = await commit('apps/docs/scripts/sync-native-component-captures.mjs', 'new comparison')
  assert.equal(await check(update, comparator), 0)
  const playground = await commit('apps/playground-android/app/src/main/App.kt', 'new UI')
  assert.equal(await check(comparator, playground), 0)
  assert.deepEqual(calls, [false, true, true, true])
  calls.length = 0
  const failed = await commit(gallery, 'three')
  assert.equal(await check(playground, failed, 1), 1)
  assert.equal(await check(playground, failed), 0)
  const changed = await commit(source, 'two')
  assert.equal(await check(failed, changed), 0)
  assert.deepEqual(calls, [true, false, false])
})

test('the push range is verified and live checks remain outside the retry cache', () => {
  assert.equal(hook.expose_push_range, true)

  const groups = steps
    .filter(step => Object.hasOwn(groupJobs, step[2]))
    .map(step => [step[2], ...groupMembers(step.slice(3))])
  assert.deepEqual(groups, [
    ['--sequential', ['scripts/pre-push-performance.sh', 'docs'], ['scripts/pre-push-performance.sh', 'dots']],
    ['--sequential', ...motionMembers]
  ])

  // Every platform check is present once. Audit suites have separate retry records.
  assert.deepEqual(scheduled.map(memberCommand).sort(), [
    'bash scripts/pre-push-android.sh device',
    'bash scripts/pre-push-android.sh packages',
    'bash scripts/pre-push-apple.sh captures',
    'bash scripts/pre-push-apple.sh consumers',
    'bash scripts/pre-push-apple.sh watch',
    'bash scripts/pre-push-react-native.sh',
    'bash scripts/pre-push-rust.sh tests',
    ...['compatibility', 'coverage', 'frameworks', 'interactions', 'mcp', ...auditSuites]
      .sort()
      .map(mode => `bash scripts/pre-push-web.sh ${mode}`)
  ])

  assert.equal(scheduleIndex, steps.length - 1)

  for (const member of scheduled) {
    assert.equal(stepIndex([...validateStep, ...member]), -1, `${member.join(' ')} runs only in the schedule`)
  }

  assert.ok(stepIndex(['bash', 'scripts/pre-push-apple.sh', 'visual']) >= 0)

  assert.ok(stepIndex(['bash', 'scripts/pre-push-rust.sh', 'preflight']) >= 0)

  // Deployment preparation stays live and separate from the reusable mobile audits after it.
  const deployment = textIndex('pnpm --filter @santi020k/lumen-docs run prepare:cloudflare')
  const performance = sequenceIndex(['--sequential', 'scripts/pre-push-performance.sh', 'docs'])

  assert.ok(deployment >= 0 && !steps[deployment].includes('scripts/pre-push.mjs'))

  assert.ok(!steps[deployment].some(value => /performance|dots-site/u.test(value)))

  assert.equal(performance, deployment + 1)

  // Hosted Docs Performance fails most often, so the live preparation and both audits follow
  // the workspace step and the browser installation, before every expensive native or browser step.
  const browsers = stepIndex(['pnpm', 'exec', 'playwright', 'install', 'chromium', 'firefox', 'webkit'])

  assert.equal(browsers, stepIndex(validateStep) + 1)

  assert.equal(deployment, browsers + 1)

  assert.equal(stepIndex(['bash', 'scripts/pre-push-rust.sh', 'preflight']), performance + 1)

  for (const later of [
    sequenceIndex(['scripts/pre-push-apple.sh', 'swift-package']),
    sequenceIndex(motionMembers[0]),
    stepIndex(['bash', 'scripts/pre-push-apple.sh', 'visual']),
    scheduleIndex
  ])
    assert.ok(performance < later, String(later))

  // Lighthouse stays alone: no step runs beside the sequential audits.
  assert.ok(!steps[performance].includes('--schedule') && !steps[performance].includes('--parallel'))

  // Only one deployment preparation, so the audits never wait for another docs build.
  assert.equal(steps.filter(step => step.some(value => value.includes('lumen-docs exec astro build'))).length, 1)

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
  assert.doesNotMatch(performance, /diagnose-mobile-performance/u, 'the extra mobile diagnosis is opt-in')

  for (const required of [
    'pnpm run check:docs-performance',
    'pnpm exec turbo run build --filter=@santi020k/lumen-dots-site',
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

  assert.ok(validate > stepIndex(installStep))
  assert.equal(stepIndex(quickStep), -1, 'workspace validation already checks formatting and spelling')

  assert.ok(validate < sequenceIndex(['scripts/pre-push-apple.sh', 'visual']))

  // Rust lint reports right after the preflight, before Swift. The Rust tests
  // run in the platform schedule, after the workspace build.
  const preflight = stepIndex(['bash', 'scripts/pre-push-rust.sh', 'preflight'])
  const rustLint = stepIndex([...validateStep, 'scripts/pre-push-rust.sh', 'lint'])
  const rustTests = sequenceIndex(['--and', 'scripts/pre-push-rust.sh', 'tests'])

  assert.equal(rustTests, scheduleIndex)

  assert.equal(rustLint, preflight + 1)

  assert.ok(validate < preflight && rustLint < swiftPackage && swiftPackage < rustTests)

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
    '#!/bin/sh\nout="$1"; shift\nmkdir -p "$out/phone"\n: > "$out/phone/fixture.png"\nprintf "%s\\n" "$@" > "dark-$LUMEN_CAPTURE_DARK"\necho "$out" >> outputs\n',
    { mode: 0o755 }
  )
  await writeFile(resolve(cwd, 'pnpm'), '#!/bin/sh\necho "$*" >> compare\n', { mode: 0o755 })
  const run = (args, components, scheduled) =>
    spawnSync('bash', [script, ...args], {
      cwd,
      encoding: 'utf8',
      env: {
        ...process.env,
        QUALITY_HOOK: '',
        LUMEN_CAPTURE_COMPONENTS: components,
        LUMEN_SCHEDULED_CAPTURES: scheduled,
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

  // Standalone and GitHub runs keep the uploaded test-results/ root. Only the push schedule's
  // fixed flag moves it beside other ignored caches, and any other value is rejected.
  await rm(resolve(cwd, 'outputs'), { force: true })
  assert.equal(run(['android', 'light'], '', '1').status, 0)
  for (const value of ['0', 'yes', '../elsewhere', '/tmp'])
    assert.equal(run(['android', 'light'], '', value).status, 2, value)
  const outputs = () => readFileSync(resolve(cwd, 'outputs'), 'utf8').trim().split('\n')
  assert.equal(outputs().length, 1)
  assert.match(outputs()[0], /\/\.cache\/native-captures\/android-captures\.[A-Za-z0-9]{8}$/u)
  await rm(resolve(cwd, 'outputs'))
  assert.equal(run(['android', 'light']).status, 0)
  assert.match(outputs()[0], /\/test-results\/android-captures\.[A-Za-z0-9]{8}$/u)

  // The Apple, Android and React Native checks reach this script with the inherited flag intact.
  for (const path of [
    'scripts/pre-push-apple.sh',
    'scripts/pre-push-android.sh',
    'scripts/pre-push-react-native.sh',
    'apps/playground-apple/ci_scripts/run-native-checks.sh'
  ]) {
    const source = read(path)
    assert.ok(source.includes('scripts/verify-phone-captures.sh'), path)
    assert.doesNotMatch(source, /LUMEN_SCHEDULED_CAPTURES=|unset\b.*LUMEN_SCHEDULED_CAPTURES|env -i/u, path)
  }
})

test('a scheduled device-test hit retakes screenshots live without repeating proven device tests', () => {
  const env = {
    PATH: process.env.PATH,
    QUALITY_HOOK: 'pre-push',
    LUMEN_SCHEDULED_CAPTURES: '1',
    GITHUB_ACTIONS: '',
    CI_XCODE_CLOUD: ''
  }
  for (const path of ['scripts/pre-push-apple.sh', 'scripts/pre-push-android.sh']) {
    const source = read(path)
    const guard = source.split('\n').find(line => line.startsWith('scheduled_hook() {'))
    assert.ok(guard, path)
    const scheduled = overrides =>
      spawnSync('bash', ['-c', `${guard}\nscheduled_hook`], { env: { ...env, ...overrides } }).status === 0
    assert.equal(scheduled({}), true, path)
    // Manual, unscheduled and hosted runs never skip a device test.
    for (const overrides of [
      { QUALITY_HOOK: '' },
      { LUMEN_SCHEDULED_CAPTURES: '' },
      { LUMEN_SCHEDULED_CAPTURES: 'yes' },
      { GITHUB_ACTIONS: 'true' },
      { CI_XCODE_CLOUD: 'TRUE' }
    ])
      assert.equal(scheduled(overrides), false, `${path} ${JSON.stringify(overrides)}`)
    // Only exit 79 reaches the guard; every other comparison result still exits first.
    const miss = source.indexOf('if [[ $status != 79 ]]; then exit "$status"; fi')
    const proven = source.indexOf('if scheduled_hook; then proven=true; fi')
    assert.ok(miss >= 0 && miss < proven, path)
    assert.equal(source.match(/proven=true/gu)?.length, 1, path)
  }

  // Apple still builds and captures live, then skips only navigation and the iPad pass.
  const apple = read('scripts/pre-push-apple.sh')
  const skip = apple.indexOf('if [[ $proven == true ]]; then')
  const live = apple.indexOf('LUMEN_SIMULATOR_UDID="$device" "$gate" captures')
  assert.ok(live >= 0 && live < skip)
  assert.ok(skip < apple.indexOf('open_components; fi') && skip < apple.indexOf('iPad-Air-11-inch-M4'))

  // Android skips instrumentation but still installs the playground and captures live.
  const android = read('scripts/pre-push-android.sh')
  const skipped = android.indexOf('if [[ $proven == true ]]; then')
  assert.ok(skipped >= 0 && skipped < android.indexOf('assembleDebugAndroidTest\n'))
  assert.ok(android.indexOf('elif [[ $1 != captures* ]]; then') > skipped)
  assert.ok(android.indexOf(':app:installDebug') > skipped)
  assert.ok(android.lastIndexOf('bash scripts/verify-phone-captures.sh android ;;') > skipped)
})

test('a cached check rejects a reuse handler that is not a function before it runs', () => {
  let ran = false

  assert.throws(
    () =>
      cachedCheck({ directory: tmpdir(), args: ['check'], identity: {}, onReuse: true }, () => {
        ran = true

        return 0
      }),
    /Invalid cached check onReuse/
  )
  assert.equal(ran, false)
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
    ['scripts/pre-push-apple.sh', 'consumers'],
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
      'apps/playground-apple/project.yml',
      // The consumers check builds the Figma plugin export and the packed React Native package.
      'apps/figma-plugin/src',
      'packages/react-native'
    ],
    'scripts/pre-push-android.sh': [
      'packages/compose/src/main',
      'packages/compose/src/androidTest',
      'packages/swift/Sources',
      'apps/playground-android'
    ],
    'scripts/pre-push-react-native.sh': [
      'packages/react-native',
      'packages/swift/Sources',
      'apps/docs/src/data',
      'apps/docs/public'
    ],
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
    ['scripts/pre-push-apple.sh', 'consumers'],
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
    ['scripts/pre-push-apple.sh', 'capture-group'],
    ['scripts/pre-push-android.sh', 'instrumentation'],
    ['scripts/pre-push-react-native.sh', 'extra'],
    ['scripts/pre-push-performance.sh'],
    ['scripts/pre-push-performance.sh', 'unknown'],
    ['scripts/pre-push-web.sh', 'compatibility'],
    ...['mcp', 'coverage', 'accessibility'].map(mode => ['scripts/pre-push-web.sh', mode])
  ])
    assert.deepEqual(independentDirectories(gate), [], gate.join(' '))

  // Browser suites do not build the Dots site, but must keep its shared redirect and helpers.
  for (const mode of nativeOnlyWebModes) {
    assert.deepEqual(independentDirectories(['scripts/pre-push-web.sh', mode]), [
      'packages/swift/Tests',
      'packages/compose/src',
      'apps/playground-apple/Sources',
      'apps/playground-apple/UITests',
      'apps/playground-apple/WatchUITests',
      'apps/playground-android/app/src',
      'apps/dots/src/pages',
      'apps/dots/src/data',
      'apps/dots/public'
    ])

    assert.deepEqual(independentDirectories(['scripts/pre-push-web.sh', mode, 'extra']), [], mode)
  }
})

test('the native-only directories excluded by browser suites are never read by them', () => {
  // The browser builds, servers and specs of these suites. A reference to a skipped directory
  // here means the suite reads it and must key it again.
  const sources = [
    ...auditSuites.map(suite => `playwright.${suite}.config.ts`),
    'playwright.motion.config.ts',
    'apps/motion/playwright.config.ts',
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

  for (const path of sources)
    assert.doesNotMatch(
      read(path),
      /swift\/Tests|compose\/src\b|playground-apple\/(?:Sources|UITests|WatchUITests)|playground-android\/app\/src\b/u,
      path
    )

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
        '.github/scripts/apple-capture-shard.mjs',
        // The Apple consumers check.
        'apps/playground-apple/ci_scripts/run-native-checks.sh',
        'apps/figma-plugin/scripts/verify-native.mjs',
        'Package.swift'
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
    ['scripts/pre-push-apple.sh', 'consumers'],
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

  // Reuse across revisions needs every omitted file as a tracked regular file.
  for (const path of sourceInputs(checks[0]).independentFiles) await commit(path, 'first')

  let previous = keys(await commit('tests/motion/first.spec.ts', 'first'))

  for (const value of previous) assert.ok(value)

  // Only watch, captures and Android device in this fixture run independently of Turbo and CI preflight.
  // The Apple consumers check runs pnpm workspace builds, so both stay keyed for it.
  for (const file of ['turbo.json', 'scripts/check-release-workflows.test.mjs']) {
    const next = keys(await commit(file, 'edit'))
    assert.deepEqual(next.slice(0, 3), previous.slice(0, 3))
    for (const index of [3, 4, 5, 6]) assert.notEqual(next[index], previous[index])
    for (const args of checks.slice(1, 3)) assert.ok(deviceTestInputs(args).independentFiles.includes(file))
    for (const platform of ['apple', 'android']) assert.equal(selectLocalCaptures(platform, [file]), '')
    previous = next
  }

  for (const path of [
    'packages/dioxus/src/a.rs',
    'packages/gpui/src/b.rs',
    'packages/gpui-ce/src/c.rs',
    'packages/swift/Tests/LumenUITests/D.swift',
    'packages/compose/src/main/E.kt',
    'tests/motion/docs-navigation.spec.ts',
    'tests/visual/components.spec.ts',
    'tests/frameworks/framework-visual-hosts.spec.ts',
    'tests/fixtures/shared.json',
    // Shared and look-alike paths stay keyed for every check.
    'apps/docs/turbo.json',
    'scripts/check-release-workflows.mjs',
    'packages/swift/Sources/LumenUI/F.swift',
    'packages/compose/phone/src/main/G.kt',
    'packages/dioxus/Cargo.toml',
    'packages/gpui/src-extra/H.rs',
    'apps/playground-apple/I.swift',
    'apps/playground-android/J.kt',
    'apps/docs/src/pages/docs/button.astro',
    'apps/dots/src/pages/showcase.astro',
    'apps/dots/src/lib/studio-links.ts',
    'apps/docs/src/components/FrameworkExample.astro',
    'apps/docs/src/data/native-components.ts',
    'apps/playground-apple/WatchUITests/Watch.swift',
    'apps/playground-apple/Sources/LumenApplePlayground/Home.swift',
    'apps/docs/src/K.astro',
    'apps/dots/src/L.astro',
    'apps/figma-plugin/src/convert.ts',
    'packages/react-native/src/M.tsx',
    'Package.swift',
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

  for (const args of checks.slice(0, 5)) {
    assert.ok(omitted(args, 'apps/docs/src/components/FrameworkExample.astro'))
    for (const input of [
      'apps/docs/src/data/native-components.ts',
      'apps/docs/public/native-components/apple/button.webp',
      'registry/native-components.json'
    ])
      assert.ok(!omitted(args, input))
  }
  for (const args of checks.slice(5)) assert.ok(!omitted(args, 'apps/dots/src/lib/studio-links.ts'))
  for (const args of checks.slice(0, 3)) {
    assert.ok(omitted(args, 'tests/visual/components.spec.ts'))
    assert.ok(omitted(args, 'tests/frameworks/framework-visual-hosts.spec.ts'))
    assert.ok(!omitted(args, 'tests/fixtures/shared.json'))
  }
  const watch = 'apps/playground-apple/Sources/LumenWatchPlayground/App.swift'
  const android = 'apps/playground-android/app/src/main/App.kt'
  const unit = 'packages/compose/phone/src/test/kotlin/PhoneTest.kt'
  assert.ok(!omitted(checks[0], watch))
  assert.ok(omitted(checks[1], watch))
  assert.ok(omitted(checks[1], android))
  assert.ok(!omitted(checks[2], android))
  for (const args of checks.slice(5)) {
    assert.ok(omitted(args, android))
    assert.ok(omitted(args, watch))
    assert.ok(!omitted(args, 'apps/playground-apple/Store/example.png'))
  }
  assert.ok(omitted(checks[2], unit))
  assert.ok(!omitted(['scripts/pre-push-android.sh', 'packages'], unit))
  assert.ok(omitted(checks[2], 'apps/playground-apple/Sources/LumenApplePlayground/App.swift'))
  assert.ok(!omitted(checks[2], 'apps/playground-apple/scripts/component-capture-catalog.generated.txt'))
  // Each check keeps its own platform keyed.
  for (const [args, path] of [
    [checks[0], 'packages/swift/Tests/LumenUITests/D.swift'],
    [checks[2], 'packages/compose/src/main/E.kt'],
    [checks[3], 'packages/swift/Tests/LumenUITests/D.swift'],
    [checks[3], 'apps/playground-apple/WatchUITests/Watch.swift']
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
  await installFixture(cwd)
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
    const progress = readFileSync(resolve(cwd, '.git/lumen-pre-push.log'), 'utf8')
    assert.match(progress, /started bash one\.sh/)
    assert.match(progress, /failed bash one\.sh/)
    assert.match(progress, /passed bash two\.sh/)
    assert.match(progress, /reused bash two\.sh/)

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

  assert.deepEqual(audit('dots').calls, [
    'exec turbo run build --filter=@santi020k/lumen-dots-site',
    'run check:dots-performance'
  ])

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
  const reporting = sourceInputs(['scripts/pre-push-apple.sh', 'swift-package']).independentFiles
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
    ['scripts/pre-push-apple.sh', 'consumers'],
    ['scripts/pre-push-web.sh', 'motion'],
    ['scripts/pre-push-web.sh', 'accessibility'],
    ['scripts/pre-push-apple.sh', 'visual']
  ]
  const keys = head => checks.map(args => key(args, head))

  const first = keys(await commit(spec, 'first'))
  const motionOnly = keys(await commit(spec, 'second'))
  const advisory = keys(await commit('scripts/ci-retries.json', 'second'))
  const turbo = keys(await commit('turbo.json', 'second'))
  const shared = keys(await commit('scripts/shared.mjs', 'two'))

  for (const value of [...first, ...motionOnly, ...shared]) assert.ok(value)

  assert.deepEqual(motionOnly.slice(0, 4), first.slice(0, 4))

  for (const [index, args] of checks.entries()) {
    if (index >= 4) assert.notEqual(motionOnly[index], first[index], args.join(' '))

    if (index < 5) assert.equal(advisory[index], motionOnly[index], args.join(' '))
    else assert.notEqual(advisory[index], motionOnly[index], args.join(' '))
    if (index === 1) assert.equal(turbo[index], advisory[index], args.join(' '))
    else assert.notEqual(turbo[index], advisory[index], args.join(' '))
    assert.notEqual(shared[index], turbo[index], args.join(' '))
  }
})

test('native-only edits keep browser passes and every shared edit invalidates them', async t => {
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
  const modes = [...webModes, ...motionModes]
  const checks = modes.map(mode => ['scripts/pre-push-web.sh', mode])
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
  const reused = index => nativeOnlyWebModes.includes(modes[index])

  let previous = keys(await commit('packages/swift/Tests/LumenUITests/A.swift', 'first'))

  for (const path of [
    'packages/swift/Tests/LumenUITests/A.swift',
    'packages/compose/src/main/B.kt',
    'apps/playground-apple/Sources/LumenApplePlayground/Example.swift',
    'apps/playground-android/app/src/main/Example.kt'
  ]) {
    const next = keys(await commit(path, 'native only'))

    for (const [index, value] of next.entries()) {
      assert.ok(value)

      if (reused(index)) assert.equal(value, previous[index], `${modes[index]} ${path}`)
      else assert.notEqual(value, previous[index], `${modes[index]} ${path}`)
    }

    previous = next
  }

  // Shared and look-alike paths stay keyed for every web suite, including the motion specs.
  for (const path of [
    'packages/swift/Sources/LumenUI/C.swift',
    'packages/compose/phone/src/main/D.kt',
    'packages/compose/build.gradle.kts',
    'packages/compose/src-extra/E.kt',
    'apps/playground-apple/Store/example.png',
    'apps/playground-android/scripts/component-capture-catalog.generated.txt',
    'tests/motion/docs-navigation.spec.ts',
    'scripts/shared.mjs'
  ]) {
    const next = keys(await commit(path, 'shared'))

    for (const [index, value] of next.entries()) assert.notEqual(value, previous[index], `${modes[index]} ${path}`)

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

  assert.ok(scheduledIndex(coverageStep) >= 0)

  assert.equal(coveredByValidation(coverageStep, validated(true)), true)

  assert.equal(coveredByValidation(coverageStep, validated(false)), false)

  // Other suites, extra arguments and the full web run never consult the stamp.
  for (const args of [
    ['scripts/pre-push-web.sh'],
    ['scripts/pre-push-web.sh', 'coverage', 'extra'],
    ['scripts/pre-push-web.sh', 'motion'],
    ...motionMembers,
    ['scripts/pre-push-web.sh', 'compatibility'],
    ['scripts/pre-push-apple.sh', 'coverage']
  ])
    assert.equal(coveredByValidation(args, validated(true)), false, args.join(' '))

  assert.deepEqual(asked, [true, false])

  // Steps and schedule members take the same path: only validated coverage skips the live run.
  const executed = []
  const execute = args => () => {
    executed.push(args.join(' '))

    return 7
  }

  assert.equal(
    liveCheck(coverageStep, () => true, execute(coverageStep)),
    0
  )
  assert.equal(
    liveCheck(coverageStep, () => false, execute(coverageStep)),
    7
  )
  assert.equal(
    liveCheck(['scripts/pre-push-web.sh', 'mcp'], () => true, execute(['mcp'])),
    7
  )
  assert.deepEqual(executed, [coverageStep.join(' '), 'mcp'])

  // Validation runs the same coverage script the step runs, inside the stamped chain.
  assert.ok(sourceChecks.includes('test:validate'))

  assert.ok(scripts['validate:repo'].split(' && ').includes('node scripts/validation-source-checks.mjs'))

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

  // A timed member reports how long it took.
  assert.deepEqual(memberOutcome(member, 0, null, 125_000), {
    status: 0,
    message: 'Passed bash scripts/pre-push-rust.sh tests in 2m 05s\n'
  })

  assert.equal(
    memberOutcome(member, 9, null, 45_000).message,
    'Failed bash scripts/pre-push-rust.sh tests with exit status 9 after 45s.\nReproduce: bash scripts/pre-push-rust.sh tests\n'
  )

  assert.deepEqual([0, 59_400, 59_600, 31 * 60_000 + 2000].map(formatDuration), ['0s', '59s', '1m 00s', '31m 02s'])
})

test('the group summary lists every member with its state, duration and rerun command', () => {
  const members = [['one.sh'], ['two.sh'], ['three.sh'], ['four.sh']]
  const report = new Map([
    ['bash one.sh', { ran: true, status: 0, milliseconds: 61_000 }],
    ['bash two.sh', { ran: false, status: 0, milliseconds: 5 }],
    ['bash three.sh', { ran: true, status: 4, milliseconds: 3000 }]
  ])

  assert.equal(
    groupSummary(members, report, 62_000),
    [
      'Checks finished in 1m 02s:',
      '  passed  1m 01s   bash one.sh',
      '  reused           bash two.sh',
      '  failed  3s       bash three.sh',
      '  skipped          bash four.sh',
      'Retry the same push to rerun only the failed and skipped checks.',
      'A verified clean push can reuse passing checks while their inputs and runtime match.',
      ''
    ].join('\n')
  )

  const passed = new Map(members.map(member => [memberCommand(member), { ran: true, status: 0, milliseconds: 0 }]))

  assert.doesNotMatch(groupSummary(members, passed, 0), /Retry/u)
})

test('recipe suites restore the same package builds and still run preparation and Playwright live', () => {
  const { scripts } = JSON.parse(read('package.json'))
  const turbo = JSON.parse(read('turbo.json'))
  assert.ok(turbo.globalEnv.includes('QUALITY_TASK_RUNTIME'))
  assert.ok(turbo.tasks.build.dependsOn.includes('^build'))
  for (const [suite, packages, prepare] of [
    ['editorial', ['lumen', 'lumen-astro...'], 'editorial'],
    ['product-workflows', ['lumen-astro...', 'lumen...'], 'product-workflow'],
    ['portable-editorial', ['lumen', 'lumen-react...', 'lumen-elements...'], 'portable-editorial'],
    ['rendered-audit', ['lumen...']]
  ]) {
    const filters = packages.map(name => `--filter=@santi020k/${name}`)
    assert.deepEqual(scripts[`test:${suite}`].split(' && '), [
      ['turbo run build', ...filters].join(' '),
      ...(prepare ? [`node packages/lumen/scripts/prepare-${prepare}-consumer.mjs`] : []),
      `playwright test -c playwright.${suite}.config.ts`
    ])
  }
})

test('the subscribe form measurement restores the rendered audit package builds and still measures live', () => {
  const { scripts } = JSON.parse(read('package.json'))
  const [build] = scripts['test:rendered-audit'].split(' && ')

  assert.deepEqual(scripts['measure:subscribe-form'].split(' && '), [
    build,
    'node scripts/smoke-consumer-packages.mjs --subscribe-form'
  ])
})

test('each web suite is a retryable step or schedule member and the legacy run still covers all of them', async t => {
  const webStep = mode => stepIndex(['node', 'scripts/pre-push.mjs', 'scripts/pre-push-web.sh', mode])
  const members = webModes.slice(1).map(mode => scheduledIndex(['scripts/pre-push-web.sh', mode]))

  for (const [index, mode] of webModes.slice(1).entries()) assert.ok(members[index] >= 0, mode)

  assert.deepEqual(
    [...members].sort((a, b) => a - b),
    members,
    'scheduled web suites keep the documented order'
  )

  // Motion reports right after the Swift package tests, before screenshots and the schedule. Its
  // checks run one at a time as one sequential group, so WebKit never shares the machine. The
  // mobile audits run earlier, so they never share it either.
  const motion = stepIndex([
    ...validateStep,
    '--sequential',
    ...motionMembers.flatMap((member, index) => (index ? ['--and', ...member] : member))
  ])

  assert.ok(motion > stepIndex(['pnpm', 'exec', 'playwright', 'install', 'chromium', 'firefox', 'webkit']))

  assert.equal(motion, stepIndex([...validateStep, 'scripts/pre-push-apple.sh', 'swift-package']) + 1)

  assert.ok(motion > sequenceIndex(['scripts/pre-push-performance.sh', 'docs']))

  assert.equal(webStep('motion'), -1, 'the hook retries each motion check on its own')

  for (const member of motionMembers) {
    assert.equal(stepIndex([...validateStep, ...member]), -1, member.join(' '))

    assert.equal(scheduledIndex(member), -1, member.join(' '))

    assert.equal(
      steps.filter(step => containsSequence(step, member)).length,
      1,
      `${member.join(' ')} runs once in the hook`
    )
  }

  for (const later of [
    stepIndex(['bash', 'scripts/pre-push-apple.sh', 'visual']),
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
    `#!/bin/sh
if [ "$*" = --version ]; then echo 12.30.1; exit; fi
case "$*" in
  "run test:editorial "*|"run test:portable-editorial "*|"run test:product-workflows "*|"run test:rendered-audit "*)
    [ "$QUALITY_TASK_RUNTIME" = 'v22.23.5-12.30.1-linux/x64' ] || exit 4 ;;
  "run test:motion"|"run test:motion "*|*"lumen-motion run test:browser"|"run check:route-delivery"|"run measure:subscribe-form")
    [ "$QUALITY_TASK_RUNTIME" = 'v22.23.5-12.30.1-linux/x64' ] || exit 4 ;;
esac
printf '%s|%s\\n' "\${MOZ_APP_DATA:+firefox}" "$*" >> "$LOG"\ncase "$*" in *dlx*) printf '%s\\n' "$STUB_NODE" ;; esac\n`,
    { mode: 0o755 }
  )
  await writeFile(node, `#!/bin/sh\nprintf '|node %s\\n' "$*" >> "$LOG"\n`, { mode: 0o755 })

  // Keep these command-routing tests independent of real builds and checkout state.
  await writeFile(
    resolve(cwd, 'node'),
    `#!/bin/sh
case "$*" in
  --version) echo v22.23.5 ;;
  "-p process.platform"*) echo linux/x64 ;;
  *shared-docs-build.mjs*) echo "$*" >> "$LOG.docs"; exit 1 ;;
  *) exit 2 ;;
esac
`,
    { mode: 0o755 }
  )

  const sharedDocs = () => readFileSync(`${log}.docs`, 'utf8').split('\n').filter(Boolean)
  const web = (...args) => {
    writeFileSync(log, '')
    writeFileSync(`${log}.docs`, '')

    const result = spawnSync('bash', ['scripts/pre-push-web.sh', ...args], {
      cwd: root,
      encoding: 'utf8',
      env: {
        ...process.env,
        MOZ_APP_DATA: undefined,
        LOG: log,
        STUB_NODE: node,
        QUALITY_TASK_RUNTIME: 'unrelated-runtime',
        PATH: `${cwd}${delimiter}${process.env.PATH}`
      }
    })

    return { ...result, calls: readFileSync(log, 'utf8').split('\n').filter(Boolean), docs: sharedDocs() }
  }

  const full = web()

  assert.equal(full.status, 0, full.stderr)

  assert.deepEqual(
    full.calls,
    webModes.flatMap(mode => web(mode).calls)
  )

  assert.deepEqual(
    web('accessibility').calls,
    auditSuites.flatMap(mode => web(mode).calls)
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

  // The standalone and full runs start one Playwright motion run with every project.
  const standalone = web('motion')

  assert.equal(standalone.status, 0, standalone.stderr)
  assert.deepEqual(standalone.calls, [
    '|--filter @santi020k/lumen-motion run test:browser',
    '|run test:motion',
    '|run check:route-delivery',
    `${process.platform === 'darwin' ? 'firefox' : ''}|run measure:subscribe-form`
  ])
  assert.deepEqual(standalone.docs, ['scripts/shared-docs-build.mjs dir'])
  for (const mode of ['interactions', 'interactions-1', 'accessibility-1', ...auditSuites])
    assert.ok(web(mode).docs.includes('scripts/shared-docs-build.mjs dir'), `${mode} probes the shared docs`)
  assert.ok(!commands.some(command => command.includes('--project=')), 'the full run never narrows motion')

  // Each retryable motion member runs exactly one check with the runtime setup. Only the
  // browser projects serve the shared docs; the other members never read them.
  const projects = ['chromium', 'mobile-chromium', 'webkit']
  const split = motionModes.map(mode => {
    const result = web(mode)

    assert.equal(result.status, 0, `${mode} ${result.stderr}`)
    assert.equal(result.calls.length, 1, mode)
    assert.deepEqual(
      result.docs,
      projects.includes(mode.replace(/^motion-/u, '')) ? ['scripts/shared-docs-build.mjs dir'] : [],
      mode
    )

    return result.calls[0]
  })

  assert.deepEqual(split, [
    '|--filter @santi020k/lumen-motion run test:browser',
    ...projects.map(project => `|run test:motion --project=${project} --output=test-results/motion-${project}`),
    '|run check:route-delivery',
    `${process.platform === 'darwin' ? 'firefox' : ''}|run measure:subscribe-form`
  ])

  // Together the members cover every motion project once; a new or renamed project fails here.
  const configured = [...read('playwright.motion.config.ts').matchAll(/\{ name: '([^']+)'/gu)].map(match => match[1])

  assert.ok(configured.length > 0, 'the motion config lists its projects')
  assert.deepEqual([...configured].sort(), projects)
  assert.deepEqual(
    split.flatMap(call => /--project=(\S+)/u.exec(call)?.[1] ?? []).sort(),
    projects,
    'no motion project is omitted or run twice'
  )

  // Members run one after another even after a failure, so each project keeps its own traces.
  const outputs = split.flatMap(call => /--output=(\S+)/u.exec(call)?.[1] ?? [])

  assert.equal(outputs.length, projects.length)
  assert.equal(new Set(outputs).size, projects.length, 'motion projects never share a trace directory')

  // Apart from the project split, the members run exactly the standalone motion commands.
  assert.deepEqual([...new Set(split.map(call => call.replace(/ --project=\S+ --output=\S+$/u, '')))], standalone.calls)

  // The hook group lists exactly these modes, and the script accepts no other motion mode.
  assert.deepEqual(groupMembers(steps[motion].slice(3)), motionMembers)
  const script = read('scripts/pre-push-web.sh')

  assert.deepEqual(/^motion_modes=\(([^)]*)\)$/mu.exec(script)?.[1].split(' '), motionModes)

  // Only the Firefox suites get the private macOS profile.
  const firefox = full.calls.filter(call => call.startsWith('firefox|')).map(call => call.slice('firefox|'.length))

  assert.deepEqual(
    firefox,
    process.platform === 'darwin'
      ? ['run measure:subscribe-form', 'run test:interactions', 'run test:framework-conformance']
      : []
  )

  for (const args of [
    ['unknown'],
    [''],
    ['motion', 'extra'],
    ['motion-webkit', 'extra'],
    ['motion-firefox'],
    ['motion-'],
    ['route-delivery', 'extra']
  ]) {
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
  assert.match(result.stderr, /Failed bash one\.sh with exit status 23 after \d+s\.\nReproduce: bash one\.sh\n/u)
  assert.match(result.stdout, /Passed bash two\.sh in \d+s\n/u)
  assert.ok(result.stderr.endsWith('Failed parallel checks: bash one.sh (exit 23)\n'), result.stderr)
  assert.match(
    result.stdout,
    /Checks finished in \d+s:\n {2}failed {2}\d+s +bash one\.sh\n {2}passed {2}\d+s +bash two\.sh\n/u
  )
})

// Schedule properties, checked with the policy that the hook uses.
const holds = Object.fromEntries(platformChecks.map(check => [memberCommand(check.member), check.resources ?? []]))
const conflict = (left, right) => holds[left].some(resource => holds[right].includes(resource))
const webMember = mode => `bash scripts/pre-push-web.sh ${mode}`
const browserSuites = ['interactions', 'frameworks', ...auditSuites].map(webMember)
const workspaceMembers = [
  ...['compatibility', 'mcp', 'coverage'].map(webMember),
  ...browserSuites,
  'bash scripts/pre-push-apple.sh consumers',
  'bash scripts/pre-push-android.sh packages',
  'bash scripts/pre-push-react-native.sh'
]
const captures = 'bash scripts/pre-push-apple.sh captures'
const device = 'bash scripts/pre-push-android.sh device'
const compatibility = webMember('compatibility')

test('the platform schedule lists exactly the hook members and fails closed on any difference', async t => {
  assert.doesNotThrow(() => platformPlan(scheduled))

  assert.deepEqual(scheduled.map(memberCommand).sort(), Object.keys(holds).sort())

  for (const members of [
    scheduled.slice(1),
    [...scheduled, ['scripts/pre-push-web.sh', 'extra']],
    [...scheduled, scheduled[0]],
    scheduled.map(member => (member[1] === 'tests' ? [...member, 'extra'] : member))
  ])
    assert.throws(() => platformPlan(members), /list different checks/u)

  // The hook rejects a mismatched schedule before any member starts.
  const cwd = await mkdtemp(resolve(tmpdir(), 'lumen-schedule-'))
  t.after(() => rm(cwd, { force: true, recursive: true }))
  await writeFile(resolve(cwd, 'one.sh'), 'echo ran > ran\n')
  const result = spawnSync(
    process.execPath,
    [resolve(root, 'scripts/pre-push.mjs'), '--schedule', 'one.sh', '--and', 'one.sh'],
    { cwd, encoding: 'utf8' }
  )

  assert.notEqual(result.status, 0)
  assert.match(result.stderr, /list different checks/u)
  assert.throws(() => readFileSync(resolve(cwd, 'ran')))
})

test('scheduled checks that share builds, devices or output directories never overlap', () => {
  const resources = new Set(Object.values(holds).flat())

  assert.deepEqual([...resources].sort(), ['figma', 'gradle', 'simulator', 'workspace'])

  // A resource held by a single check would exclude nothing, which hides a typo.
  for (const resource of resources)
    assert.ok(Object.values(holds).filter(list => list.includes(resource)).length > 1, resource)

  // Package builds and their readers run one at a time. This also keeps the React Native check,
  // which still writes under test-results/, away from the browser suites that clear it.
  for (const [index, left] of workspaceMembers.entries())
    for (const right of workspaceMembers.slice(index + 1)) assert.ok(conflict(left, right), `${left} | ${right}`)

  // Scheduled captures keep their roots in .cache/native-captures/, so the browser suites may run
  // beside the device checks.
  for (const suite of browserSuites)
    for (const other of [captures, device]) assert.ok(!conflict(suite, other), `${suite} | ${other}`)

  for (const [left, right] of [
    [device, 'bash scripts/pre-push-android.sh packages'],
    [captures, 'bash scripts/pre-push-apple.sh watch']
  ])
    assert.ok(conflict(left, right), `${left} | ${right}`)

  for (const member of [
    webMember('frameworks'),
    'bash scripts/pre-push-apple.sh consumers',
    'bash scripts/pre-push-android.sh packages'
  ])
    assert.ok(holds[member].includes('figma'), member)

  // Separate simulators, emulators, build directories and capture roots may overlap.
  for (const [left, right] of [
    [captures, device],
    [captures, compatibility],
    [device, compatibility],
    [captures, 'bash scripts/pre-push-react-native.sh'],
    [device, 'bash scripts/pre-push-react-native.sh'],
    ['bash scripts/pre-push-apple.sh watch', webMember('a11y')]
  ])
    assert.ok(!conflict(left, right), `${left} | ${right}`)

  assert.deepEqual(holds['bash scripts/pre-push-rust.sh tests'], [])
})

test('only schedule members get the fixed capture root flag', t => {
  t.mock.method(process.stdout, 'write', () => true)
  const args = scheduled.flatMap((member, index) => (index ? ['--and', ...member] : member))
  const env = { PATH: '/bin', LUMEN_PLAYWRIGHT_WORKERS: '2' }

  assert.deepEqual(scheduleEnvironment, { LUMEN_SCHEDULED_CAPTURES: '1' })
  assert.deepEqual(group('--schedule', args, env).env, { ...env, LUMEN_SCHEDULED_CAPTURES: '1' })
  assert.deepEqual(env, { PATH: '/bin', LUMEN_PLAYWRIGHT_WORKERS: '2' }, 'the hook environment is unchanged')

  for (const mode of ['--parallel', '--sequential'])
    assert.equal(group(mode, ['one.sh', '--and', 'two.sh'], env).env, env, mode)
})

test('only the readers of the rebuilt packages wait for compatibility', () => {
  const plan = platformPlan(scheduled)

  for (const member of scheduled) {
    const command = memberCommand(member)
    const needs = plan.needs(member) ?? []

    if (workspaceMembers.includes(command) && command !== compatibility)
      assert.deepEqual(needs, [compatibility], command)
    else assert.deepEqual(needs, [], command)
  }
})

test('the platform schedule runs at most three checks and two on smaller machines', () => {
  const GiB = 1024 ** 3

  for (const [cores, memory, jobs] of [
    [15, 24 * GiB, 3],
    [64, 256 * GiB, 3],
    [11, 64 * GiB, 2],
    [15, 16 * GiB, 2],
    [2, 4 * GiB, 2],
    [1, 4 * GiB, 1]
  ])
    assert.equal(platformJobs(cores, memory), jobs, `${cores} cores, ${memory / GiB} GiB`)
})

// Runs the schedule on a virtual clock where each check takes its estimate in minutes.
async function simulate({ jobs = 3, fail = [] } = {}) {
  const plan = platformPlan(scheduled)
  const timers = []
  const runs = new Map()
  const running = new Set()
  const problems = []
  let now = 0
  let peak = 0
  const run = member =>
    new Promise(resolve => {
      const name = memberCommand(member)
      for (const other of running) if (conflict(name, other)) problems.push(`${name} overlapped ${other}`)
      for (const need of plan.needs(member) ?? [])
        if (runs.get(need)?.status !== 0) problems.push(`${name} started before ${need} passed`)
      const entry = { start: now }
      runs.set(name, entry)
      running.add(name)
      peak = Math.max(peak, running.size)
      timers.push({
        at: now + plan.estimate(member),
        finish: () => {
          running.delete(name)
          entry.end = now
          entry.status = fail.includes(name) ? 1 : 0
          resolve(entry.status)
        }
      })
    })
  let finished = false
  const result = parallelChecks(scheduled, run, jobs, plan).finally(() => {
    finished = true
  })

  while (!finished) {
    // Let the helper start every check that the last finish released.
    await new Promise(setImmediate)
    if (finished) break
    timers.sort((left, right) => left.at - right.at)
    const next = timers.shift()
    assert.ok(next, 'the schedule stalled')
    now = next.at
    next.finish()
  }

  return { status: await result, runs, problems, peak, minutes: now }
}

test('the platform schedule starts both device checks first and finishes well before the old order', async () => {
  const { status, runs, problems, peak, minutes } = await simulate()

  assert.equal(status, 0)
  assert.deepEqual(problems, [])
  assert.equal(peak, 3)
  assert.deepEqual([...runs.keys()].sort(), Object.keys(holds).sort(), 'every check runs once')
  assert.equal(runs.get(captures).start, 0)
  assert.equal(runs.get(device).start, 0)
  assert.equal(runs.get(compatibility).start, 0)

  // The earlier pairs and single steps took 68.5 minutes with these estimates. Leave room
  // for the device checks and their dependents while keeping the workspace busy.
  assert.ok(minutes <= 40, `${minutes} minutes`)
  assert.ok(runs.get(webMember('a11y')).start < runs.get(captures).end, 'browser suites overlap captures')

  for (const jobs of [1, 2]) {
    const smaller = await simulate({ jobs })

    assert.equal(smaller.status, 0)
    assert.deepEqual(smaller.problems, [], `${jobs} jobs`)
    assert.ok(smaller.peak <= jobs)
    assert.equal(smaller.runs.size, scheduled.length)
  }
})

test('a failed compatibility build skips only its readers and a failed device check skips nothing', async () => {
  const failed = await simulate({ fail: [compatibility] })

  assert.equal(failed.status, 1)
  assert.deepEqual(failed.problems, [])
  assert.deepEqual(
    [...failed.runs.keys()].sort(),
    [
      device,
      captures,
      'bash scripts/pre-push-apple.sh watch',
      'bash scripts/pre-push-rust.sh tests',
      compatibility
    ].sort()
  )

  const capture = await simulate({ fail: [captures] })

  assert.equal(capture.status, 1)
  assert.equal(capture.runs.size, scheduled.length)
})
