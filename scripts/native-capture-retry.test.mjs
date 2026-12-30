import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  existsSync,
  mkdirSync,
  readFileSync,
  statSync,
  symlinkSync,
  unlinkSync,
  utimesSync,
  writeFileSync
} from 'node:fs'
import { copyFile, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { delimiter, dirname, join, resolve } from 'node:path'
import test from 'node:test'
import {
  main as cacheMain,
  captureGroups,
  encodeEntry,
  restoreCaptures,
  saveCaptures,
  sidecarName
} from './lib/native-capture-cache.mjs'
import { sharedCacheDirectory } from './lib/shared-cache.mjs'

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
  const slugs = option('components')?.split(',') ?? process.env.STUB_ALL?.split(',') ?? ['button', 'date-picker', 'card']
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

  const run = (args, plan = [], env = {}, script = helper) => {
    const log = join(cwd, `log-${Math.random().toString(36).slice(2)}`)
    const plans = join(cwd, 'plan.json')
    const captureLog = `${log}-captures`
    writeFileSync(plans, JSON.stringify(plan))
    const command =
      script === helper ? ['-c', `set -euo pipefail; source ${helper}; retry_native_capture "$@"`, 'retry'] : [script]
    const status = spawnSync('bash', [...command, ...args], {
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
    })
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

const cacheCatalog = ['button', 'date-picker', 'card']
const pngBytes = text =>
  Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.from(text)])
const sha = text => createHash('sha256').update(text).digest('hex')
// The PNG that an entry would restore: everything after the digest and header lines.
const pixels = path => {
  const data = readFileSync(path)
  return data.subarray(data.indexOf(10, 65) + 1)
}
const weeksAgo = new Date(Date.now() - 6 * 7 * 24 * 60 * 60 * 1000)

// Each run gets its own output directory; the cache folder and inputs are shared and injectable.
const cacheFixture = async t => {
  const base = await mkdtemp(join(tmpdir(), 'lumen-capture-cache-'))
  t.after(() => rm(base, { force: true, recursive: true }))
  const cacheRoot = join(base, 'cache')
  const state = { eligible: true, head: 'a'.repeat(40), keys: {} }
  let runs = 0
  const run = (extra = {}) => {
    runs += 1
    return {
      appearance: 'light',
      cacheRoot,
      captureInputs: () =>
        state.eligible
          ? { head: state.head, keys: new Map(cacheCatalog.map(slug => [slug, state.keys[slug] ?? sha(slug)])) }
          : undefined,
      log: () => undefined,
      output: join(base, `run-${runs}`),
      platform: 'apple',
      ...extra
    }
  }
  const capture = (settings, slugs, label = 'live') => {
    for (const slug of slugs) writeFileSync(join(settings.output, `${slug}.png`), pngBytes(`${label} ${slug}`))
  }
  const entry = (slug, platform = 'apple', appearance = 'light') => join(cacheRoot, platform, appearance, `${slug}.bin`)
  const seed = async () => {
    await rm(cacheRoot, { force: true, recursive: true })
    const settings = run()
    assert.equal(restoreCaptures(settings), 'all')
    capture(settings, cacheCatalog)
    assert.equal(saveCaptures(settings), cacheCatalog.length)
  }

  return { cacheRoot, capture, entry, run, seed, state }
}

test('an empty cache captures everything, then a later run restores every live PNG', async t => {
  const { capture, entry, run } = await cacheFixture(t)
  const first = run()
  assert.equal(restoreCaptures(first), 'all')
  assert.ok(existsSync(join(first.output, sidecarName)))
  capture(first, cacheCatalog)
  assert.equal(saveCaptures(first), 3)
  assert.equal(existsSync(join(first.output, sidecarName)), false)
  assert.deepEqual(pixels(entry('card')), pngBytes('live card'))

  const second = run()
  assert.equal(restoreCaptures(second), 'none')
  for (const slug of cacheCatalog)
    assert.deepEqual(readFileSync(join(second.output, `${slug}.png`)), pngBytes(`live ${slug}`))
})

test('changed keys leave only those slugs to capture, in catalog order, and save only them', async t => {
  const { capture, entry, run, seed, state } = await cacheFixture(t)
  await seed()
  state.keys = { button: sha('changed button'), card: sha('changed card') }
  const settings = run()
  assert.equal(restoreCaptures(settings), 'button,card')
  assert.equal(existsSync(join(settings.output, 'button.png')), false)
  assert.deepEqual(readFileSync(join(settings.output, 'date-picker.png')), pngBytes('live date-picker'))
  capture(settings, ['button', 'card'], 'second')
  assert.equal(saveCaptures(settings), 2)
  assert.deepEqual(pixels(entry('button')), pngBytes('second button'))
  assert.deepEqual(pixels(entry('date-picker')), pngBytes('live date-picker'))
})

test('entries weeks old still restore, stay untouched by reuse and give way only to changed inputs', async t => {
  const { capture, entry, run, seed, state } = await cacheFixture(t)
  await seed()
  // Even a legacy savedAt field must have no effect on reuse.
  writeFileSync(
    entry('card'),
    encodeEntry({
      appearance: 'light',
      bytes: pngBytes('old card'),
      key: sha('card'),
      platform: 'apple',
      savedAt: weeksAgo.getTime(),
      slug: 'card'
    })
  )
  for (const slug of cacheCatalog) utimesSync(entry(slug), weeksAgo, weeksAgo)
  const before = Object.fromEntries(
    cacheCatalog.map(slug => [slug, { bytes: readFileSync(entry(slug)), stat: statSync(entry(slug)) }])
  )

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const hit = run()
    assert.equal(restoreCaptures(hit), 'none')
    assert.deepEqual(readFileSync(join(hit.output, 'card.png')), pngBytes('old card'))
    assert.equal(saveCaptures(hit), 0)
  }
  for (const slug of cacheCatalog) {
    const now = statSync(entry(slug))
    assert.deepEqual(readFileSync(entry(slug)), before[slug].bytes, slug)
    assert.equal(now.ino, before[slug].stat.ino, slug)
    assert.equal(now.mtimeMs, before[slug].stat.mtimeMs, slug)
  }

  state.keys = { card: sha('changed card') }
  const changed = run()
  assert.equal(restoreCaptures(changed), 'card')
  capture(changed, ['card'], 'fresh')
  assert.equal(saveCaptures(changed), 1)
  assert.deepEqual(pixels(entry('card')), pngBytes('fresh card'))
  assert.deepEqual(readFileSync(entry('button')), before.button.bytes)
})

test('corrupt, foreign, missing or symlinked entries are captured again', async t => {
  const { cacheRoot, entry, run, seed } = await cacheFixture(t)
  const rewrite = fields => path =>
    writeFileSync(
      path,
      encodeEntry({
        appearance: 'light',
        bytes: pngBytes('other'),
        key: sha('card'),
        platform: 'apple',
        slug: 'card',
        ...fields
      })
    )
  const cases = {
    digest: path => {
      const bytes = readFileSync(path)
      bytes[bytes.length - 1] ^= 1
      writeFileSync(path, bytes)
    },
    header: path => {
      const bytes = readFileSync(path)
      bytes[bytes.indexOf(sha('card'))] ^= 1
      writeFileSync(path, bytes)
    },
    malformed: path => writeFileSync(path, 'broken\n{not json\n'),
    missing: path => unlinkSync(path),
    'not a PNG': rewrite({ bytes: Buffer.from('plain text') }),
    symlink: path => {
      writeFileSync(`${path}.copy`, readFileSync(path))
      unlinkSync(path)
      symlinkSync(`${path}.copy`, path)
    },
    truncated: path => writeFileSync(path, readFileSync(path).subarray(0, 60)),
    'wrong key': rewrite({ key: sha('other') }),
    'wrong platform': rewrite({ platform: 'android' }),
    'wrong slug': rewrite({ slug: 'button' })
  }
  for (const [name, mutate] of Object.entries(cases)) {
    await seed()
    mutate(entry('card'))
    assert.equal(restoreCaptures(run()), 'card', name)
  }

  await seed()
  // A valid entry behind a symlinked cache folder would otherwise restore card.
  const folder = join(cacheRoot, 'apple', 'light')
  mkdirSync(join(cacheRoot, 'elsewhere'))
  await copyFile(entry('card'), join(cacheRoot, 'elsewhere', 'card.bin'))
  await rm(folder, { force: true, recursive: true })
  symlinkSync(join(cacheRoot, 'elsewhere'), folder)
  assert.equal(restoreCaptures(run()), 'all')
})

test('save stores nothing without a matching plan and every live PNG', async t => {
  const { cacheRoot, capture, run, state } = await cacheFixture(t)
  const attempt = (change, slugs = cacheCatalog) => {
    const settings = run()
    assert.equal(restoreCaptures(settings), 'all')
    capture(settings, slugs)
    const restore = change(settings) ?? (() => undefined)
    assert.equal(saveCaptures(settings), 0)
    assert.equal(existsSync(join(settings.output, sidecarName)), false)
    restore()
  }
  attempt(() => {
    state.head = 'b'.repeat(40)
    return () => {
      state.head = 'a'.repeat(40)
    }
  })
  attempt(() => {
    state.keys = { card: sha('changed') }
    return () => {
      state.keys = {}
    }
  })
  attempt(() => {
    state.eligible = false
    return () => {
      state.eligible = true
    }
  })
  attempt(settings => unlinkSync(join(settings.output, sidecarName)))
  attempt(settings => writeFileSync(join(settings.output, sidecarName), '{"version":1}'))
  attempt(settings => {
    const sidecar = join(settings.output, sidecarName)
    const { snapshot } = JSON.parse(readFileSync(sidecar, 'utf8'))
    writeFileSync(sidecar, JSON.stringify({ snapshot }))
  })
  attempt(() => undefined, ['button', 'card'])
  assert.equal(existsSync(cacheRoot), false)

  const unplanned = run()
  mkdirSync(unplanned.output)
  capture(unplanned, cacheCatalog)
  assert.equal(saveCaptures(unplanned), 0)
  assert.equal(existsSync(cacheRoot), false)
})

test('a run that never saves, or inputs that are ineligible or fail, leave the cache unseeded', async t => {
  const { cacheRoot, capture, run, state } = await cacheFixture(t)
  const failed = run()
  assert.equal(restoreCaptures(failed), 'all')
  capture(failed, cacheCatalog)
  assert.equal(restoreCaptures(run()), 'all')

  state.eligible = false
  const ineligible = run()
  assert.equal(restoreCaptures(ineligible), 'all')
  assert.equal(existsSync(join(ineligible.output, sidecarName)), false)

  for (const captureInputs of [
    () => {
      throw new Error('no Git')
    },
    () => ({ head: 'not a hash', keys: new Map() }),
    () => ({ head: 'a'.repeat(40), keys: new Map([['../escape', sha('x')]]) }),
    () => ({ head: 'a'.repeat(40), keys: new Map([['card', 'short']]) })
  ]) {
    const settings = run({ captureInputs })
    assert.equal(restoreCaptures(settings), 'all')
    assert.equal(existsSync(join(settings.output, sidecarName)), false)
  }
  assert.equal(existsSync(cacheRoot), false)
})

test('restore refuses an output that already holds catalog PNGs and writes nothing there', async t => {
  const { run, seed } = await cacheFixture(t)
  await seed()
  const settings = run()
  mkdirSync(settings.output)
  writeFileSync(join(settings.output, 'card.png'), 'stale')
  assert.equal(restoreCaptures(settings), 'all')
  assert.equal(readFileSync(join(settings.output, 'card.png'), 'utf8'), 'stale')
  assert.equal(existsSync(join(settings.output, 'button.png')), false)
  assert.equal(existsSync(join(settings.output, sidecarName)), false)
})

test('platforms and appearances never share entries', async t => {
  const { entry, run, seed } = await cacheFixture(t)
  await seed()
  assert.equal(restoreCaptures(run({ platform: 'android' })), 'all')
  assert.equal(restoreCaptures(run({ appearance: 'dark' })), 'all')
  assert.equal(existsSync(entry('card', 'android')), false)
  assert.equal(existsSync(entry('card', 'apple', 'dark')), false)
})

test('a successful retake of a restored PNG replaces that entry with the live capture', async t => {
  const { entry, run, seed } = await cacheFixture(t)
  await seed()
  const button = readFileSync(entry('button'))
  const settings = run()
  assert.equal(restoreCaptures(settings), 'none')
  mkdirSync(join(settings.output, 'retry-initial'))
  writeFileSync(join(settings.output, 'retry-initial', 'card.png'), readFileSync(join(settings.output, 'card.png')))
  writeFileSync(join(settings.output, 'card.png'), pngBytes('retaken card'))
  assert.equal(saveCaptures(settings), 1)
  assert.deepEqual(pixels(entry('card')), pngBytes('retaken card'))
  assert.deepEqual(readFileSync(entry('button')), button)

  const next = run()
  assert.equal(restoreCaptures(next), 'none')
  assert.deepEqual(readFileSync(join(next.output, 'card.png')), pngBytes('retaken card'))
})

test('checkpoints store only a strict subset of missing live PNGs under the same plan', async t => {
  const { capture, entry, run, seed, state } = await cacheFixture(t)
  const cold = run()
  assert.equal(restoreCaptures(cold), 'all')
  assert.deepEqual(captureGroups(cold), [])
  for (const size of [0, -1, 0.5, Number.NaN]) assert.deepEqual(captureGroups(cold, size), [])
  assert.deepEqual(captureGroups(cold, 1), [['button'], ['date-picker'], ['card']])
  assert.equal(saveCaptures(cold, ['button']), 0)
  capture(cold, ['button'])
  for (const group of [[], ['button', 'button'], ['unknown'], cacheCatalog])
    assert.equal(saveCaptures(cold, group), 0, group.join(','))
  assert.equal(existsSync(entry('button')), false)
  assert.equal(saveCaptures(cold, ['button']), 1)
  assert.deepEqual(pixels(entry('button')), pngBytes('live button'))
  // The sidecar survives for later groups, and the final save still stores every live capture.
  assert.ok(existsSync(join(cold.output, sidecarName)))
  capture(cold, ['date-picker', 'card'])
  assert.equal(saveCaptures(cold), 3)

  await seed()
  state.keys = { button: sha('changed button'), card: sha('changed card') }
  const partial = run()
  assert.equal(restoreCaptures(partial), 'button,card')
  capture(partial, ['button', 'card'], 'second')
  assert.equal(saveCaptures(partial, ['date-picker']), 0)
  state.head = 'b'.repeat(40)
  assert.equal(saveCaptures(partial, ['card']), 0)
  assert.deepEqual(captureGroups(partial, 1), [])
  state.head = 'a'.repeat(40)
  mkdirSync(join(partial.output, 'retry-initial'))
  assert.equal(saveCaptures(partial, ['card']), 0)
  assert.deepEqual(pixels(entry('card')), pngBytes('live card'))
  await rm(join(partial.output, 'retry-initial'), { recursive: true })
  assert.equal(saveCaptures(partial, ['card']), 1)
  assert.deepEqual(pixels(entry('card')), pngBytes('second card'))
  assert.deepEqual(pixels(entry('button')), pngBytes('live button'))
})

test('the cache command rejects unsupported arguments before reading inputs', () => {
  const sink = { write: () => undefined }
  for (const argv of [
    [],
    ['restore', 'react-native', 'light', '/tmp/out'],
    ['restore', 'apple', 'sepia', '/tmp/out'],
    ['restore', 'apple', 'light', 'relative/out'],
    ['prune', 'apple', 'light', '/tmp/out'],
    ['save', 'apple', 'light', '/tmp/out', 'extra'],
    ['groups', 'apple', 'light', '/tmp/out', 'card'],
    ['checkpoint', 'apple', 'light', '/tmp/out'],
    ['checkpoint', 'apple', 'light', '/tmp/out', 'Card'],
    ['checkpoint', 'apple', 'light', '/tmp/out', 'card,']
  ])
    assert.equal(cacheMain(argv, { stderr: sink, stdout: sink }), 2, argv.join(' '))
})

test('native results survive worktree removal and never leak to a separate repository', async t => {
  const parent = await mkdtemp(join(tmpdir(), 'lumen-shared-captures-'))
  t.after(() => rm(parent, { force: true, recursive: true }))
  const primary = join(parent, 'primary')
  const linked = join(parent, 'linked')
  const other = join(parent, 'other')
  const git = (...args) => execFileSync('git', args, { cwd: parent, stdio: 'ignore' })
  assert.equal(sharedCacheDirectory(parent), undefined)
  git('init', '--quiet', primary)
  git('init', '--quiet', other)
  git(
    '-C',
    primary,
    '-c',
    'user.email=test@example.com',
    '-c',
    'user.name=Fixture',
    'commit',
    '--allow-empty',
    '-qm',
    'one'
  )
  git('-C', primary, 'worktree', 'add', '--detach', '--quiet', linked)
  const shared = sharedCacheDirectory(linked)
  assert.ok(shared)
  assert.equal(shared, sharedCacheDirectory(primary))
  assert.notEqual(shared, sharedCacheDirectory(other))
  const { run, capture } = await cacheFixture(t)
  const live = run({ cacheRoot: join(shared, 'native-captures') })
  assert.equal(restoreCaptures(live), 'all')
  capture(live, cacheCatalog)
  assert.equal(saveCaptures(live), cacheCatalog.length)
  git('-C', primary, 'worktree', 'remove', linked)
  const restore = cwd => restoreCaptures(run({ cacheRoot: join(sharedCacheDirectory(cwd), 'native-captures') }))
  assert.equal(restore(primary), 'none')
  assert.equal(restore(other), 'all')
})

test('scheduled captures reuse pixels, still compare both full appearances and save only successful runs', async t => {
  const { cwd, run } = await fixture(t)
  const verify = 'scripts/verify-phone-captures.sh'
  const cache = 'scripts/lib/native-capture-cache.mjs'
  await mkdir(join(cwd, 'scripts/lib'))
  execFileSync('git', ['init', '--quiet'], { cwd })
  for (const file of [verify, cache, 'scripts/lib/shared-cache.mjs']) await copyFile(join(root, file), join(cwd, file))
  await writeFile(join(cwd, 'scripts/local-capture-scope.mjs'), '')
  await writeFile(
    join(cwd, 'scripts/lib/native-capture-inputs.mjs'),
    `
    export function captureInputs() {
      const key = process.env.STUB_CHANGED ? 'b' : 'a'
      const keys = new Map([['button', '1'.repeat(64)], ['date-picker', key.repeat(64)], ['card', '3'.repeat(64)]])
      return { head: 'a'.repeat(40), keys }
    }
    export const beforeBootInputs = captureInputs
  `
  )
  for (const platform of ['apple', 'android']) {
    const folder = join(cwd, 'apps', `playground-${platform}`, 'scripts')
    await mkdir(folder, { recursive: true })
    await writeFile(join(folder, 'component-capture-catalog.generated.txt'), 'Button\nDate picker\nCard\n')
    await writeFile(
      join(folder, 'capture-component-screenshots.sh'),
      `#!/bin/sh
out="$1"; shift
if [ -n "$LUMEN_CAPTURE_DARK" ]; then out="$out/phone"; fi
mkdir -p "$out"
echo "captured $*" >> "$STUB_CAPTURES"
if [ "$#" = 0 ]; then set -- Button "Date picker" Card; fi
for name in "$@"; do
  slug=$(printf '%s' "$name" | tr '[:upper:] ' '[:lower:]-')
  printf '\\211PNG\\r\\n\\032\\nexample' > "$out/$slug.png"
done
`,
      { mode: 0o755 }
    )

    const scheduled = (changes = {}, plan = [{ result: 'require' }, { result: 'require' }], beforeBoot = false) =>
      run(
        beforeBoot ? [platform, '--cached'] : [platform],
        plan,
        {
          QUALITY_HOOK: 'pre-push',
          LUMEN_SCHEDULED_CAPTURES: '1',
          LUMEN_CAPTURE_COMPONENTS: '',
          GITHUB_ACTIONS: '',
          CI_XCODE_CLOUD: '',
          LUMEN_CAPTURE_DARK: '',
          ...changes
        },
        verify
      )
    const probe = (changes, plan) => scheduled(changes, plan, true)
    const empty = probe()
    assert.equal(empty.status, 79, empty.stderr)
    assert.deepEqual(empty.captures, [])
    assert.deepEqual(empty.compares, [])
    const cold = scheduled()
    assert.equal(cold.status, 0, cold.stderr)
    assert.equal(cold.captures.length, 2)
    // Simulate another push weeks later in the same checkout.
    for (const appearance of ['light', 'dark'])
      for (const slug of cacheCatalog) {
        const file = join(sharedCacheDirectory(cwd), 'native-captures', platform, appearance, `${slug}.bin`)
        utimesSync(file, weeksAgo, weeksAgo)
      }
    const complete = probe()
    assert.equal(complete.status, 0, complete.stderr)
    assert.deepEqual(complete.captures, [])
    assert.equal(probe({}, [{ result: 'hard' }]).status, 1)
    const mismatch = probe({}, [{ result: 'pass' }, { result: 'fail', slugs: ['card'] }])
    assert.equal(mismatch.status, 79)
    assert.deepEqual(mismatch.captures, [])
    const warm = scheduled()
    assert.equal(warm.status, 0, warm.stderr)
    assert.deepEqual(warm.captures, [])
    const changed = { STUB_CHANGED: '1' }
    const incomplete = probe(changed)
    assert.equal(incomplete.status, 79, incomplete.stderr)
    assert.deepEqual(incomplete.compares, [])
    assert.deepEqual(incomplete.captures, [])
    const failure = scheduled(changed, [{ result: 'hard' }])
    assert.notEqual(failure.status, 0)
    assert.deepEqual(failure.captures, ['captured Date picker'])
    const partial = scheduled(changed)
    assert.equal(partial.status, 0, partial.stderr)
    assert.deepEqual(partial.captures, ['captured Date picker', 'captured Date picker'])
    for (const result of [complete, warm, partial]) {
      assert.deepEqual(
        result.compares.map(call => call.args.includes('--compare-dark')),
        [false, true]
      )
      assert.ok(result.compares.every(call => !call.args.some(arg => arg.startsWith('--components='))))
    }
    for (const manual of [{ QUALITY_HOOK: '' }, { GITHUB_ACTIONS: 'true' }]) {
      const fresh = scheduled({ ...changed, ...manual })
      assert.equal(fresh.status, 0, fresh.stderr)
      assert.equal(fresh.captures.length, 2)
    }
  }
})

test('long scheduled captures save compared groups, resume after an interruption and keep the full check', async t => {
  const { cwd, run } = await fixture(t)
  const verify = 'scripts/verify-phone-captures.sh'
  const cache = 'scripts/lib/native-capture-cache.mjs'
  await mkdir(join(cwd, 'scripts/lib'))
  execFileSync('git', ['init', '--quiet'], { cwd })
  for (const file of [verify, cache, 'scripts/lib/shared-cache.mjs']) await copyFile(join(root, file), join(cwd, file))
  await writeFile(join(cwd, 'scripts/local-capture-scope.mjs'), '')
  // Every key changes once STUB_FLIP exists, as when a source edit lands during the run.
  await writeFile(
    join(cwd, 'scripts/lib/native-capture-inputs.mjs'),
    `
    import { existsSync, readFileSync } from 'node:fs'
    export function captureInputs(platform) {
      const catalog = new URL('../../apps/playground-' + platform + '/scripts/component-capture-catalog.generated.txt', import.meta.url)
      const key = process.env.STUB_FLIP && existsSync(process.env.STUB_FLIP) ? 'b' : 'a'
      const slugs = readFileSync(catalog, 'utf8').trim().split('\\n').map(name => name.toLowerCase().replace(' ', '-'))
      return { head: 'a'.repeat(40), keys: new Map(slugs.map(slug => [slug, key.repeat(64)])) }
    }
    export const beforeBootInputs = captureInputs
  `
  )
  const names = Array.from({ length: 90 }, (_, index) => `Part ${index + 1}`)
  const slugs = names.map(name => name.toLowerCase().replace(' ', '-'))
  const captured = (start, end) => `captured ${names.slice(start, end).join('|')}`
  const scope = (start, end) => slugs.slice(start, end).join(',')
  const scopeOf = call => call.args.find(arg => arg.startsWith('--components='))?.slice('--components='.length)
  for (const platform of ['apple', 'android']) {
    const folder = join(cwd, 'apps', `playground-${platform}`, 'scripts')
    await mkdir(folder, { recursive: true })
    await writeFile(join(folder, 'component-capture-catalog.generated.txt'), `${names.join('\n')}\n`)
    await writeFile(
      join(folder, 'capture-component-screenshots.sh'),
      `#!/bin/sh
out="$1"; shift
if [ -n "$LUMEN_CAPTURE_DARK" ]; then out="$out/phone"; fi
mkdir -p "$out"
(IFS='|'; echo "captured $*") >> "$STUB_CAPTURES"
if [ -n "\${STUB_FLIP:-}" ]; then : > "$STUB_FLIP"; fi
for name in "$@"; do
  if [ "$name" = "\${STUB_FAIL_NAME:-}" ]; then exit 1; fi
  slug=$(printf '%s' "$name" | tr '[:upper:] ' '[:lower:]-')
  printf '\\211PNG\\r\\n\\032\\nexample' > "$out/$slug.png"
done
`,
      { mode: 0o755 }
    )
    const cacheRoot = join(sharedCacheDirectory(cwd), 'native-captures', platform)
    const cached = appearance => slugs.filter(slug => existsSync(join(cacheRoot, appearance, `${slug}.bin`)))
    const passes = count => Array.from({ length: count }, () => ({ result: 'require' }))
    const scheduled = (plan, changes = {}) =>
      run(
        [platform],
        plan,
        {
          QUALITY_HOOK: 'pre-push',
          LUMEN_SCHEDULED_CAPTURES: '1',
          LUMEN_CAPTURE_COMPONENTS: '',
          GITHUB_ACTIONS: '',
          CI_XCODE_CLOUD: '',
          LUMEN_CAPTURE_DARK: '',
          STUB_ALL: slugs.join(','),
          ...changes
        },
        verify
      )
    const evidence = result => /Failure evidence stays in (.+)/u.exec(result.stdout)?.[1] ?? 'missing'

    // A capture failure in group 2 fails the run and keeps only the compared group 1.
    const interrupted = scheduled(passes(1), { STUB_FAIL_NAME: 'Part 60' })
    assert.notEqual(interrupted.status, 0)
    assert.match(interrupted.stderr, /capture of group 2 of 3 failed/u)
    assert.deepEqual(interrupted.captures, [captured(0, 40), captured(40, 80)])
    assert.deepEqual(interrupted.compares.map(scopeOf), [scope(0, 40)])
    assert.ok(interrupted.compares[0].args.includes('--tolerance=0.12'))
    assert.deepEqual(cached('light'), slugs.slice(0, 40))
    assert.deepEqual(cached('dark'), [])
    assert.ok(existsSync(join(evidence(interrupted), 'part-1.png')))

    // The retry restores group 1, skips the comparison of its last group and still compares everything.
    const resumed = scheduled(passes(5))
    assert.equal(resumed.status, 0, resumed.stderr)
    assert.deepEqual(resumed.captures, [
      captured(40, 80),
      captured(80, 90),
      captured(0, 40),
      captured(40, 80),
      captured(80, 90)
    ])
    assert.deepEqual(resumed.compares.map(scopeOf), [scope(40, 80), undefined, scope(0, 40), scope(40, 80), undefined])
    assert.deepEqual(
      resumed.compares.map(call => call.args.includes('--compare-dark')),
      [false, false, true, true, true]
    )
    assert.ok(resumed.compares.every(call => call.args.includes('--tolerance=0.12') && !call.existed))
    assert.deepEqual(cached('light'), slugs)
    assert.deepEqual(cached('dark'), slugs)

    // Inputs that change after the restore keep every light group out of the cache.
    await rm(cacheRoot, { force: true, recursive: true })
    const flip = join(cwd, `flip-${platform}`)
    const changed = scheduled(passes(6), { STUB_FLIP: flip })
    unlinkSync(flip)
    assert.equal(changed.status, 0, changed.stderr)
    assert.equal(changed.compares.length, 6)
    assert.deepEqual(cached('light'), [])

    // A broken comparator or a mismatch outside the group stops the run before another capture.
    await rm(cacheRoot, { force: true, recursive: true })
    for (const issue of [{ result: 'hard' }, { result: 'fail', slugs: ['part-45'] }]) {
      const broken = scheduled([issue])
      assert.notEqual(broken.status, 0)
      assert.match(broken.stderr, /Group 1 of \S+ light could not be compared/u)
      assert.deepEqual(broken.captures, [captured(0, 40)])
      assert.deepEqual(cached('light'), [])
    }
    // Scoped mismatches save nothing. The full check keeps its single retake.
    const mismatch = scheduled([
      { result: 'fail', slugs: ['part-3'] },
      { result: 'fail', slugs: ['part-48'] },
      { result: 'fail', slugs: ['part-3'] },
      { result: 'fail', slugs: ['part-3'] }
    ])
    assert.notEqual(mismatch.status, 0)
    assert.match(mismatch.stderr, /Group 1 of \S+ light differs and stays unsaved: part-3/u)
    assert.match(mismatch.stderr, /Group 2 of \S+ light differs and stays unsaved: part-48/u)
    assert.match(mismatch.stderr, /still differ after one retry: part-3/u)
    assert.deepEqual(mismatch.captures, [captured(0, 40), captured(40, 80), captured(80, 90), 'captured Part 3'])
    assert.deepEqual(mismatch.compares.map(scopeOf), [scope(0, 40), scope(40, 80), undefined, undefined])
    assert.deepEqual(cached('light'), [])
    assert.ok(existsSync(join(evidence(mismatch), 'retry-initial/part-3.png')))
    assert.ok(existsSync(join(evidence(mismatch), 'part-3.png')))
  }
})
