import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import test from 'node:test'

// cspell:words keyevent

const repositoryRoot = resolve(import.meta.dirname, '..')
const scriptPath = join(repositoryRoot, 'apps/playground-android/scripts/capture-component-screenshots.sh')
const catalogPath = join(repositoryRoot, 'apps/playground-android/scripts/component-capture-catalog.generated.txt')

test('Android default captures cover the generated catalog and focused arguments override it', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'lumen-capture-catalog-'))
  const sdk = join(directory, 'sdk')
  const shellSetup = join(directory, 'capture-fixture.bash')
  const log = join(directory, 'components.log')
  const output = join(directory, 'screenshots')

  try {
    await mkdir(join(sdk, 'platform-tools'), { recursive: true })

    // Avoid spawning a new shell for each simulated device delay across the full catalog.
    await writeFile(shellSetup, 'sleep() { :; }\n')

    await writeFile(
      join(sdk, 'platform-tools/adb'),
      `#!/bin/sh
if [ "$1" = "devices" ]; then
    printf 'List of devices attached\\nfixture-device\\tdevice\\n'
elif [ "$1 $2 $3 $4" = "shell pm list features" ]; then
    printf 'feature:android.hardware.camera\\n'
elif [ "$1 $2 $3" = "shell settings get" ]; then
    printf '1'
elif [ "$1 $2 $3" = "shell am start" ]; then
    printf '%s\\n' "$*" >> "$LUMEN_CAPTURE_TEST_ARGS"
    while [ "$#" -gt 0 ]; do
        if [ "$1" = "component" ]; then
            shift
            printf '%s\\n' "$1" >> "$LUMEN_CAPTURE_TEST_LOG"
            break
        fi
        shift
    done
elif [ "$1" = "exec-out" ]; then
    printf 'fixture image'
fi
`,
      { mode: 0o755 }
    )

    const capture = async (components, { dark = 'false', theme = '' } = {}) => {
      await writeFile(log, '')

      const result = spawnSync('bash', [scriptPath, output, ...components], {
        encoding: 'utf8',
        env: {
          ...process.env,
          ANDROID_SDK_ROOT: sdk,
          LUMEN_CAPTURE_TEST_LOG: log,
          LUMEN_CAPTURE_TEST_ARGS: join(directory, 'args.log'),
          LUMEN_CAPTURE_DARK: dark,
          LUMEN_CAPTURE_THEME: theme,
          BASH_ENV: shellSetup
        },
        timeout: 30_000
      })

      assert.equal(result.status, 0, result.stderr || result.error?.message)

      return (await readFile(log, 'utf8'))
        .trim()
        .split('\n')
        .map(line => {
          const component = JSON.parse(line)

          assert.equal(typeof component, 'string')

          return component
        })
    }

    const catalog = (await readFile(catalogPath, 'utf8')).trim().split('\n')

    assert.deepEqual(await capture([]), catalog)

    for (const addition of [
      'Mentions',
      'Tour',
      'Data table',
      'Timeline',
      'Command',
      'Calendar',
      'Kanban board',
      'QR code'
    ]) {
      assert.ok(catalog.includes(addition), `Missing v4 component ${addition}`)
    }

    assert.deepEqual(await capture(['Timeline', 'QR code']), ['Timeline', 'QR code'])
    assert.deepEqual(await capture(['Stat'], { dark: 'true', theme: 'classic' }), ['Stat'])
    const argumentsLog = await readFile(join(directory, 'args.log'), 'utf8')
    assert.match(argumentsLog, /--ez darkTheme true/u)
    assert.match(argumentsLog, /--es theme classic/u)
    const invalid = spawnSync('bash', [scriptPath, output, 'Stat'], {
      encoding: 'utf8',
      env: { ...process.env, ANDROID_SDK_ROOT: sdk, LUMEN_CAPTURE_DARK: 'invalid' }
    })
    assert.notEqual(invalid.status, 0)
    assert.match(invalid.stderr, /LUMEN_CAPTURE_DARK/u)
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})

test('Android captures disable transient animations and restore settings even after capture failure', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'lumen-capture-motion-'))
  const sdk = join(directory, 'sdk')
  const bin = join(directory, 'bin')
  const keys = ['window_animation_scale', 'transition_animation_scale', 'animator_duration_scale']
  const values = ['0.5', '1', '10']

  try {
    await mkdir(join(sdk, 'platform-tools'), { recursive: true })

    await mkdir(bin)

    await writeFile(join(bin, 'sleep'), '#!/usr/bin/env bash\nexit 0\n', { mode: 0o755 })

    await writeFile(
      join(sdk, 'platform-tools/adb'),
      `#!/usr/bin/env bash
if [[ "$1" == devices ]]; then
  printf 'List of devices attached\\nfixture-device\\tdevice\\n'
elif [[ "$1 $2 $3" == 'shell settings get' ]]; then
  cat "$LUMEN_CAPTURE_MOTION_STATE/$5"
elif [[ "$1 $2 $3" == 'shell settings put' ]]; then
  printf '%s' "$6" > "$LUMEN_CAPTURE_MOTION_STATE/$5"
elif [[ "$1 $2 $3" == 'shell am start' ]]; then
  for key in window_animation_scale transition_animation_scale animator_duration_scale; do
    if [[ "$(cat "$LUMEN_CAPTURE_MOTION_STATE/$key")" != 0 ]]; then
      echo 'Capture launched before animations were disabled' >&2
      exit 12
    fi
  done
elif [[ "$1" == exec-out ]]; then
  if [[ "$LUMEN_CAPTURE_FAIL_SCREENSHOT" == true ]]; then exit 13; fi
  printf 'fixture image'
fi
`,
      { mode: 0o755 }
    )

    for (const fail of [false, true]) {
      for (const [index, key] of keys.entries()) await writeFile(join(directory, key), values[index])

      const result = spawnSync('bash', [scriptPath, join(directory, 'screenshots'), 'Sheet'], {
        encoding: 'utf8',
        env: {
          ...process.env,
          ANDROID_SDK_ROOT: sdk,
          PATH: `${bin}:${process.env.PATH}`,
          LUMEN_CAPTURE_MOTION_STATE: directory,
          LUMEN_CAPTURE_FAIL_SCREENSHOT: String(fail)
        },
        timeout: 30_000
      })

      assert.equal(result.status, fail ? 13 : 0, result.stderr)

      for (const [index, key] of keys.entries()) {
        assert.equal(await readFile(join(directory, key), 'utf8'), values[index])
      }
    }
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})

for (const scenario of [
  { name: 'clear windows', mode: 'clear', dismissals: 0, dumps: 1, error: null },
  { name: 'recovery on the final attempt', mode: 'recover', dismissals: 5, dumps: 6, error: null },
  {
    name: 'a persistent dialog',
    mode: 'persistent',
    dismissals: 5,
    dumps: 6,
    error: /not-responding dialog still covers Stat/u
  },
  {
    name: 'a failed window inspection',
    mode: 'dump-failure',
    dismissals: 0,
    dumps: 1,
    error: /Could not inspect Android windows before capturing Stat/u
  },
  {
    name: 'a failed dismissal',
    mode: 'back-failure',
    dismissals: 1,
    dumps: 1,
    error: /Could not dismiss the not-responding dialog before capturing Stat/u
  }
]) {
  test(`Android phone capture handles ${scenario.name} and restores animation settings`, async () => {
    const directory = await mkdtemp(join(tmpdir(), 'lumen-capture-recovery-'))
    const sdk = join(directory, 'sdk')
    const shellSetup = join(directory, 'capture-fixture.bash')
    const output = join(directory, 'screenshots')
    const settings = [
      ['window_animation_scale', '0.5'],
      ['transition_animation_scale', '1'],
      ['animator_duration_scale', 'null']
    ]

    try {
      await mkdir(join(sdk, 'platform-tools'), { recursive: true })
      await writeFile(shellSetup, 'sleep() { :; }\n')
      await writeFile(join(directory, 'dismissals'), '0')
      await writeFile(join(directory, 'dumps'), '0')
      await writeFile(join(directory, 'screenshots.log'), '')

      for (const [key, value] of settings) await writeFile(join(directory, key), value)

      await writeFile(
        join(sdk, 'platform-tools/adb'),
        `#!/usr/bin/env bash
set -e
state="$LUMEN_CAPTURE_RECOVERY_STATE"
mode="$LUMEN_CAPTURE_RECOVERY_MODE"
if [[ "$1" == devices ]]; then
  printf 'List of devices attached\\nfixture-device\\tdevice\\n'
elif [[ "$1 $2 $3 $4" == 'shell pm list features' ]]; then
  printf 'feature:android.hardware.camera\\n'
elif [[ "$1 $2 $3" == 'shell settings get' ]]; then
  cat "$state/$5"
elif [[ "$1 $2 $3" == 'shell settings put' ]]; then
  printf '%s' "$6" > "$state/$5"
elif [[ "$1 $2 $3" == 'shell settings delete' ]]; then
  printf 'null' > "$state/$5"
elif [[ "$1 $2 $3" == 'shell dumpsys window' ]]; then
  dumps=$(cat "$state/dumps")
  printf '%s' "$((dumps + 1))" > "$state/dumps"
  dismissals=$(cat "$state/dismissals")
  if [[ "$mode" == dump-failure ]]; then
    printf 'Incomplete window data without a dialog title\\n'
    echo 'Device window inspection failed' >&2
    exit 17
  fi
  if [[ "$mode" == persistent || "$mode" == back-failure || ( "$mode" == recover && "$dismissals" -lt 5 ) ]]; then
    printf 'Application Not Responding: fixture-app\\n'
  else
    printf 'Window: Lumen playground\\n'
  fi
  # A long dump after the dialog title exposes early pipe closure under pipefail.
  for ((line = 0; line < 2048; line += 1)); do
    printf 'Window diagnostics continue after the title and must be consumed completely.\\n'
  done
elif [[ "$1 $2 $3 $4" == 'shell input keyevent KEYCODE_BACK' ]]; then
  dismissals=$(cat "$state/dismissals")
  printf '%s' "$((dismissals + 1))" > "$state/dismissals"
  if [[ "$mode" == back-failure ]]; then exit 18; fi
elif [[ "$1" == exec-out ]]; then
  printf 'capture\\n' >> "$state/screenshots.log"
  printf 'fixture image'
fi
`,
        { mode: 0o755 }
      )

      const result = spawnSync('bash', [scriptPath, output, 'Stat'], {
        encoding: 'utf8',
        env: {
          ...process.env,
          ANDROID_SDK_ROOT: sdk,
          BASH_ENV: shellSetup,
          LUMEN_CAPTURE_DARK: 'false',
          LUMEN_CAPTURE_RECOVERY_STATE: directory,
          LUMEN_CAPTURE_RECOVERY_MODE: scenario.mode
        },
        timeout: 30_000
      })

      assert.equal(result.error, undefined)
      assert.equal(result.status, scenario.error === null ? 0 : 1, result.stderr)
      assert.equal(await readFile(join(directory, 'dismissals'), 'utf8'), String(scenario.dismissals))
      assert.equal(await readFile(join(directory, 'dumps'), 'utf8'), String(scenario.dumps))

      if (scenario.error === null) {
        assert.equal(await readFile(join(output, 'phone/stat.png'), 'utf8'), 'fixture image')
        assert.equal(await readFile(join(directory, 'screenshots.log'), 'utf8'), 'capture\n')
      } else {
        assert.match(result.stderr, scenario.error)
        assert.deepEqual(await readdir(join(output, 'phone')), [])
        assert.equal(await readFile(join(directory, 'screenshots.log'), 'utf8'), '')
      }

      for (const [key, value] of settings) {
        assert.equal(await readFile(join(directory, key), 'utf8'), value)
      }
    } finally {
      await rm(directory, { recursive: true, force: true })
    }
  })
}
