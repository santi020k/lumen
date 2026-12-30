import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { copyFile, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { delimiter, dirname, join, resolve } from 'node:path'
import test from 'node:test'

const root = resolve(import.meta.dirname, '..')
const helper = 'scripts/native-capture-retry.sh'
const appleCatalog = 'apps/playground-apple/scripts/component-capture-catalog.generated.txt'

// The pnpm stub replays one planned comparator result per call and records every call. A planned
// `require` passes only when each compared PNG exists, which is how a stale success would show.
const pnpmStub = `#!/usr/bin/env node
const { appendFileSync, existsSync, readFileSync, writeFileSync } = require('node:fs')
const { join } = require('node:path')
const args = process.argv.slice(2)
const option = name => args.find(argument => argument.startsWith('--' + name + '='))?.slice(name.length + 3)
const record = entry => appendFileSync(process.env.STUB_LOG, JSON.stringify(entry) + '\\n')
if (args[0] === 'run') {
  record({ kind: 'capture', args })
  if (!process.env.STUB_SKIP_WRITE)
    for (const slug of option('components').split(',')) writeFileSync(join(args[2], slug + '.png'), 'retaken')
  process.exit(0)
}
const failures = process.env.LUMEN_CAPTURE_FAILURES
const directory = process.env.LUMEN_COMPARE_DIRECTORY
record({ kind: 'compare', args, directory, failures, existed: existsSync(failures) })
if (existsSync(failures)) process.exit(9)
const [step, ...rest] = JSON.parse(readFileSync(process.env.STUB_PLAN, 'utf8'))
writeFileSync(process.env.STUB_PLAN, JSON.stringify(rest))
if (step.result === 'pass') process.exit(0)
if (step.result === 'hard') process.exit(1)
if (step.result === 'fail') writeFileSync(failures, step.slugs.join('\\n') + '\\n')
if (step.result === 'raw') writeFileSync(failures, step.text)
if (step.result === 'require') {
  const folder = args.includes('--compare-dark') ? join(directory, 'dark') : directory
  const slugs = option('components')?.split(',') ?? ['button', 'date-picker', 'card']
  process.exit(slugs.every(slug => existsSync(join(folder, slug + '.png'))) ? 0 : 1)
}
process.exit(1)
`

const appleCaptureStub = `#!/bin/sh
out="$1"; shift
printf '%s|%s|%s\\n' "$LUMEN_CAPTURE_APPEARANCE" "$out" "$*" >> "$STUB_CAPTURES"
[ -n "\${STUB_SKIP_WRITE:-}" ] && exit 0
for name in "$@"; do
  slug=$(printf '%s' "$name" | tr '[:upper:] ' '[:lower:]-')
  printf retaken > "$out/$slug.png"
done
`

const fixture = async t => {
  const cwd = await mkdtemp(join(tmpdir(), 'lumen-capture-retry-'))
  t.after(() => rm(cwd, { force: true, recursive: true }))
  await mkdir(join(cwd, 'scripts'))
  await mkdir(join(cwd, 'bin'))
  await mkdir(join(cwd, dirname(appleCatalog)), { recursive: true })
  await copyFile(join(root, helper), join(cwd, helper))
  await writeFile(join(cwd, appleCatalog), 'Button\nDate picker\nCard\n')
  await writeFile(join(cwd, 'bin/pnpm'), pnpmStub, { mode: 0o755 })
  await writeFile(join(cwd, dirname(appleCatalog), 'capture-component-screenshots.sh'), appleCaptureStub, {
    mode: 0o755
  })
  const captures = join(cwd, 'captures')
  for (const directory of [captures, join(captures, 'dark'), join(captures, 'differences')])
    await mkdir(directory, { recursive: true })
  for (const slug of ['button', 'date-picker', 'card']) {
    await writeFile(join(captures, `${slug}.png`), 'initial')
    await writeFile(join(captures, 'dark', `${slug}.png`), 'initial')
  }
  await writeFile(join(captures, 'differences/date-picker-diff.png'), 'diff')

  const run = (args, plan = [], env = {}) => {
    const log = join(cwd, `log-${Math.random().toString(36).slice(2)}`)
    const plans = join(cwd, 'plan.json')
    const captureLog = `${log}-captures`
    writeFileSync(plans, JSON.stringify(plan))
    const status = spawnSync(
      'bash',
      ['-c', `set -euo pipefail; source ${helper}; retry_native_capture "$@"`, 'retry', ...args],
      {
        cwd,
        encoding: 'utf8',
        env: {
          ...process.env,
          PATH: `${join(cwd, 'bin')}${delimiter}${process.env.PATH}`,
          STUB_CAPTURES: captureLog,
          STUB_LOG: log,
          STUB_PLAN: plans,
          ...env
        }
      }
    )
    const lines = path => (existsSync(path) ? readFileSync(path, 'utf8').trim().split('\n') : [])
    const calls = lines(log).map(line => JSON.parse(line))

    return {
      ...status,
      compares: calls.filter(call => call.kind === 'compare'),
      pnpmCaptures: calls.filter(call => call.kind === 'capture'),
      captures: lines(captureLog)
    }
  }

  return { captures, cwd, run }
}

test('a passing first comparison reads the existing PNGs and never captures', async t => {
  const { captures, run } = await fixture(t)
  const result = run(['apple', 'captures', 'light', '0.12', ''], [{ result: 'pass' }])
  assert.equal(result.status, 0, result.stderr)
  assert.equal(result.compares.length, 1)
  assert.deepEqual(result.compares[0].args.slice(0, 4), ['--filter', '@santi020k/lumen-docs', 'exec', 'node'])
  assert.ok(result.compares[0].args.includes('--tolerance=0.12'))
  assert.ok(!result.compares[0].args.some(argument => argument.startsWith('--components=')))
  // The comparator runs from the docs package, so the helper passes an absolute directory.
  assert.ok(result.compares[0].directory.startsWith('/'))
  assert.equal(result.captures.length, 0)
  assert.equal(existsSync(join(captures, 'retry-initial')), false)
})

test('a pixel mismatch retakes only those slugs once and compares the whole scope again', async t => {
  const { captures, run } = await fixture(t)
  const scope = 'button,date-picker,card'
  const result = run(
    ['apple', 'captures', 'light', '0.12', scope],
    [{ result: 'fail', slugs: ['date-picker'] }, { result: 'require' }]
  )
  assert.equal(result.status, 0, result.stderr)
  assert.equal(result.captures.length, 1)
  const [appearance, output, names] = result.captures[0].split('|')
  assert.equal(appearance, 'light')
  assert.equal(output, result.compares[0].directory)
  assert.equal(names, 'Date picker')
  assert.equal(result.compares.length, 2)
  for (const call of result.compares) {
    assert.ok(call.args.includes(`--components=${scope}`))
    assert.equal(call.existed, false)
    assert.ok(!call.args.includes('--compare-dark'))
  }
  assert.notEqual(result.compares[0].failures, result.compares[1].failures)
  assert.equal(readFileSync(join(captures, 'date-picker.png'), 'utf8'), 'retaken')
  assert.equal(readFileSync(join(captures, 'retry-initial/date-picker.png'), 'utf8'), 'initial')
  assert.equal(readFileSync(join(captures, 'retry-initial/differences/date-picker-diff.png'), 'utf8'), 'diff')
  assert.equal(readFileSync(join(captures, 'button.png'), 'utf8'), 'initial')
  assert.equal(readFileSync(join(captures, 'dark/date-picker.png'), 'utf8'), 'initial')
})

test('a persistent dark mismatch fails after exactly one retake in the dark directory', async t => {
  const { captures, run } = await fixture(t)
  const result = run(
    ['apple', 'captures', 'dark', '0.12', ''],
    [
      { result: 'fail', slugs: ['card', 'button'] },
      { result: 'fail', slugs: ['card'] }
    ]
  )
  assert.notEqual(result.status, 0)
  assert.match(result.stderr, /still differ after one retry: card/u)
  assert.equal(result.compares.length, 2)
  assert.ok(result.compares.every(call => call.args.includes('--compare-dark')))
  assert.deepEqual(result.captures, [`dark|${result.compares[0].directory}/dark|Card Button`])
  assert.equal(readFileSync(join(captures, 'dark/retry-initial/card.png'), 'utf8'), 'initial')
  assert.equal(readFileSync(join(captures, 'card.png'), 'utf8'), 'initial')
})

test('infrastructure failures and invalid mismatch lists never retry', async t => {
  const { captures, run } = await fixture(t)
  const cases = [
    [{ result: 'hard' }, 'card'],
    [{ result: 'raw', text: 'card\n../escape\n' }, ''],
    [{ result: 'raw', text: 'card\ncard\n' }, ''],
    [{ result: 'raw', text: '' }, ''],
    [{ result: 'fail', slugs: ['button'] }, 'card'],
    [{ result: 'fail', slugs: ['unknown'] }, '']
  ]
  for (const [step, scope] of cases) {
    const result = run(['apple', 'captures', 'light', '0.12', scope], [step])
    assert.notEqual(result.status, 0, JSON.stringify(step))
    assert.equal(result.captures.length, 0, JSON.stringify(step))
    assert.equal(result.compares.length, 1, JSON.stringify(step))
  }
  assert.equal(readFileSync(join(captures, 'card.png'), 'utf8'), 'initial')
})

test('a retake that writes nothing cannot pass on the first attempt PNG', async t => {
  const { captures, run } = await fixture(t)
  const result = run(
    ['apple', 'captures', 'light', '0.12', 'card'],
    [{ result: 'fail', slugs: ['card'] }, { result: 'require' }],
    { STUB_SKIP_WRITE: '1' }
  )
  assert.notEqual(result.status, 0)
  assert.equal(result.compares.length, 2)
  assert.equal(existsSync(join(captures, 'card.png')), false)
  assert.equal(readFileSync(join(captures, 'retry-initial/card.png'), 'utf8'), 'initial')
})

test('React Native retakes through its capture command in the same appearance', async t => {
  const { run } = await fixture(t)
  const result = run(
    ['react-native', 'captures', 'dark', '0.06', 'button,card'],
    [{ result: 'fail', slugs: ['card'] }, { result: 'require' }]
  )
  assert.equal(result.status, 0, result.stderr)
  assert.equal(result.pnpmCaptures.length, 1)
  assert.deepEqual(result.pnpmCaptures[0].args, [
    'run',
    'playground:react-native:capture',
    `${result.compares[0].directory}/dark`,
    '--scheme=dark',
    '--components=card'
  ])
})

test('invalid arguments stop before any comparison', async t => {
  const { run } = await fixture(t)
  for (const args of [
    ['apple', 'captures', 'light', '0.12'],
    ['wear', 'captures', 'light', '0.12', ''],
    ['apple', 'captures', 'sepia', '0.12', ''],
    ['apple', 'captures', 'light', '2', ''],
    ['apple', 'captures', 'light', '0.12', 'Card'],
    ['apple', 'captures', 'light', '0.12', 'card,'],
    ['apple', 'missing', 'light', '0.12', '']
  ]) {
    const result = run(args)
    assert.equal(result.status, 2, args.join(' '))
    assert.equal(result.compares.length, 0, args.join(' '))
  }
})

test('Android retakes just the failed dark component before comparing both again', async t => {
  const { cwd, captures, run } = await fixture(t)
  const folder = join(cwd, 'apps/playground-android/scripts')
  await mkdir(folder, { recursive: true })
  await writeFile(join(folder, 'component-capture-catalog.generated.txt'), 'Button\nCard\n')
  await writeFile(
    join(folder, 'capture-component-screenshots.sh'),
    `#!/bin/sh
set -eu
test "$LUMEN_CAPTURE_DARK" = true
test "$#" = 2
test "$2" = Card
mkdir -p "$1/phone"
printf retaken > "$1/phone/card.png"
`,
    { mode: 0o755 }
  )
  const result = run(
    ['android', 'captures', 'dark', '0.12', 'button,card'],
    [{ result: 'fail', slugs: ['card'] }, { result: 'require' }]
  )
  assert.equal(result.status, 0, result.stderr)
  assert.equal(result.compares.length, 2)
  assert.equal(readFileSync(join(captures, 'dark/card.png'), 'utf8'), 'retaken')
  assert.equal(readFileSync(join(captures, 'dark/button.png'), 'utf8'), 'initial')
})
