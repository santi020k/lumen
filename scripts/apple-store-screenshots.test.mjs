import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdir, mkdtemp, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import test from 'node:test'

// cspell:words simctl udid

const script = resolve(import.meta.dirname, '../apps/playground-apple/scripts/capture-store-screenshots.sh')

// Raw RGBA captures of the blank launch screen pass 100 KB; after the alpha strip they measured 35 KB,
// while rendered store frames stayed at 275 KB or more.
const rawBlankFrameBytes = 150_000
const blankFrameBytes = 35_000
const renderedFrameBytes = 300_000

const defaultDevices = {
  'com.apple.CoreSimulator.SimRuntime.iOS-26-5': [
    { name: 'iPhone 17 Pro Max', udid: 'PHONE-26', state: 'Shutdown' },
    { name: 'iPad Pro 13-inch (M5)', udid: 'TABLET-26', state: 'Shutdown' }
  ],
  'com.apple.CoreSimulator.SimRuntime.iOS-27-0': [
    { name: 'iPhone 18 Pro Max', udid: 'PHONE-27', state: 'Booted' },
    { name: 'iPad Pro 13-inch (M5)', udid: 'TABLET-27', state: 'Shutdown' }
  ]
}

const mocks = {
  sleep: 'exit 0',
  xcodebuild: 'exit 0',
  ffmpeg: `input=""
previous=""
for argument in "$@"; do
  if [[ "$previous" == -i ]]; then input="$argument"; fi
  previous="$argument"
done
# Like the real alpha strip, the opaque blank frame is far smaller than its raw capture.
if [[ "$(head -c 1 "$input")" == b ]]; then bytes=${blankFrameBytes}; else bytes=${renderedFrameBytes}; fi
head -c "$bytes" "$input" > "\${!#}"`,
  xcrun: `[[ "$1" == simctl ]] || exit 1
shift
printf '%s\\n' "$*" >> "$MOCK_LOG"
case "$1" in
  list) cat "$MOCK_DEVICES" ;;
  launch) echo 0 > "$MOCK_CAPTURES"; echo "$3: $MOCK_APP_PID" ;;
  io)
    count="$(($(cat "$MOCK_CAPTURES") + 1))"
    echo "$count" > "$MOCK_CAPTURES"
    if ((count <= MOCK_BLANK_CAPTURES)); then cp "$MOCK_BLANK_FRAME" "$4"; else cp "$MOCK_RENDERED_FRAME" "$4"; fi
    ;;
esac`
}

const deadProcessId = () => spawnSync('true').pid

const runCapture = async ({ devices = defaultDevices, blankCaptures = 0, appPid = process.pid, env = {} } = {}) => {
  const root = await mkdtemp(join(tmpdir(), 'lumen-apple-store-screenshots-test-'))
  const bin = join(root, 'bin')
  const output = join(root, 'output')

  await mkdir(bin)

  await mkdir(output)

  for (const [name, body] of Object.entries(mocks))
    await writeFile(join(bin, name), `#!/bin/bash\n${body}\n`, { mode: 0o755 })

  await writeFile(join(root, 'devices.json'), JSON.stringify({ devices }))

  await writeFile(join(root, 'blank.png'), 'b'.repeat(rawBlankFrameBytes))

  await writeFile(join(root, 'rendered.png'), 'r'.repeat(renderedFrameBytes * 2))

  await writeFile(join(output, 'iphone-01-home-light.png'), 'previous store frame')

  try {
    const result = spawnSync('bash', [script, output], {
      encoding: 'utf8',
      env: {
        HOME: root,
        PATH: `${bin}:/usr/bin:/bin`,
        TMPDIR: root,
        MOCK_LOG: join(root, 'simctl.log'),
        MOCK_DEVICES: join(root, 'devices.json'),
        MOCK_CAPTURES: join(root, 'captures'),
        MOCK_BLANK_FRAME: join(root, 'blank.png'),
        MOCK_RENDERED_FRAME: join(root, 'rendered.png'),
        MOCK_BLANK_CAPTURES: String(blankCaptures),
        MOCK_APP_PID: String(appPid),
        ...env
      }
    })

    const log = await readFile(join(root, 'simctl.log'), 'utf8').catch(() => '')
    const files = (await readdir(output)).sort()
    const sizes = await Promise.all(files.map(async file => (await stat(join(output, file))).size))

    return { result, log: log.trim().split('\n'), files, sizes }
  } finally {
    await rm(root, { recursive: true, force: true })
  }
}

test('store capture waits past blank launch frames and labels the simulators it used', async () => {
  const { result, log, files, sizes } = await runCapture({ blankCaptures: 3 })

  assert.equal(result.status, 0, result.stderr)

  assert.equal(files.length, 12)

  assert.ok(files.includes('iphone-01-home-light.png') && files.includes('ipad-06-examples-dark.png'))

  assert.deepEqual(new Set(sizes), new Set([renderedFrameBytes]))

  assert.match(result.stdout, /Capturing iphone store screenshots on iPhone 18 Pro Max \(iOS 27\.0\), PHONE-27\./u)

  assert.match(result.stdout, /Captured six ipad store screenshots from iPad Pro 13-inch \(M5\) \(iOS 27\.0\)\./u)

  assert.ok(log.includes('boot TABLET-27') && log.includes('shutdown TABLET-27'))

  assert.ok(
    !log.includes('boot PHONE-27') && !log.includes('shutdown PHONE-27'),
    'only devices the script booted shut down'
  )
})

test('store capture rejects a launch screen that never renders and keeps the existing set', async () => {
  const { result, log, files, sizes } = await runCapture({ blankCaptures: Number.MAX_SAFE_INTEGER })

  assert.equal(result.status, 1)

  assert.match(
    result.stderr,
    /Rejected a blank launch frame for iphone-01-home-light\.png: the last stable frame was 35000 bytes, under the 100000-byte minimum after 30 attempts\./u
  )

  assert.equal(log.filter(line => line.startsWith('io PHONE-27 screenshot ')).length, 30)

  assert.deepEqual(files, ['iphone-01-home-light.png'])

  assert.deepEqual(sizes, ['previous store frame'.length])
})

test('store capture rejects a rendered frame once the app has stopped', async () => {
  const { result, files } = await runCapture({ appPid: deadProcessId() })

  assert.equal(result.status, 1)

  assert.match(
    result.stderr,
    /com\.santi020k\.lumen\.playground\.apple stopped before iphone-01-home-light\.png was captured/u
  )

  assert.deepEqual(files, ['iphone-01-home-light.png'])
})

test('store capture falls back to older simulators and reports missing ones', async () => {
  const olderDevices = {
    'com.apple.CoreSimulator.SimRuntime.iOS-26-5': defaultDevices['com.apple.CoreSimulator.SimRuntime.iOS-26-5']
  }
  const fallback = await runCapture({ devices: olderDevices })

  assert.equal(fallback.result.status, 0, fallback.result.stderr)

  assert.match(fallback.result.stdout, /on iPhone 17 Pro Max \(iOS 26\.5\), PHONE-26\./u)

  const missing = await runCapture({ devices: { 'com.apple.CoreSimulator.SimRuntime.iOS-27-0': [] } })

  assert.equal(missing.result.status, 1)

  assert.match(
    missing.result.stderr,
    /No available iOS simulator is named "iPhone 18 Pro Max" or "iPhone 17 Pro Max"\. Set LUMEN_IPHONE_STORE_UDID/u
  )

  const unknown = await runCapture({ env: { LUMEN_IPAD_STORE_UDID: 'UNKNOWN' } })

  assert.equal(unknown.result.status, 1)

  assert.match(unknown.result.stderr, /LUMEN_IPAD_STORE_UDID=UNKNOWN is not an available iOS simulator\./u)

  assert.ok(!unknown.log.some(line => line.startsWith('boot ')), 'an unknown UDID stops before booting a simulator')
})
