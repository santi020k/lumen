import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import test from 'node:test'

// cspell:words dumpsys keyevent keyguard nexuslauncher

const repositoryRoot = resolve(import.meta.dirname, '..')
const scriptPath = join(repositoryRoot, 'apps/playground-android/scripts/capture-component-screenshots.sh')
const catalogPath = join(repositoryRoot, 'apps/playground-android/scripts/component-capture-catalog.generated.txt')
const playgroundWindowTitle =
  'com.santi020k.lumen.playground.compose/com.santi020k.lumen.playground.compose.MainActivity'
const launcherWindowTitle =
  'com.google.android.apps.nexuslauncher/com.google.android.apps.nexuslauncher.NexusLauncherActivity'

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
elif [ "$1 $2 $3 $4" = "shell dumpsys window visible" ]; then
    printf '  Window #0 Window{abc u0 ${playgroundWindowTitle}}:\\n'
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
elif [[ "$1 $2 $3 $4" == 'shell dumpsys window visible' ]]; then
  printf '  Window #0 Window{abc u0 ${playgroundWindowTitle}}:\\n'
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
  { name: 'clear windows', mode: 'clear', error: null },
  { name: 'historical and auxiliary dialog titles', mode: 'history', error: null },
  {
    name: 'a visible dialog',
    mode: 'visible-dialog',
    error: /visible not-responding dialog covers Stat\. Choose Wait.*retry/u
  },
  {
    name: 'a failed window inspection',
    mode: 'dump-failure',
    error: /Could not inspect Android windows before capturing Stat/u
  },
  {
    name: 'a visible dialog followed by a long dump',
    mode: 'long-visible-dialog',
    error: /visible not-responding dialog covers Stat\. Choose Wait.*retry/u
  }
]) {
  test(`Android phone capture handles ${scenario.name} and restores animation settings`, async () => {
    const directory = await mkdtemp(join(tmpdir(), 'lumen-capture-window-guard-'))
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
      await writeFile(join(directory, 'back.log'), '')
      await writeFile(join(directory, 'dumps.log'), '')
      await writeFile(join(directory, 'completed-dumps.log'), '')
      await writeFile(join(directory, 'screenshots.log'), '')

      for (const [key, value] of settings) await writeFile(join(directory, key), value)

      await writeFile(
        join(sdk, 'platform-tools/adb'),
        `#!/usr/bin/env bash
set -e
state="$LUMEN_CAPTURE_WINDOW_STATE"
mode="$LUMEN_CAPTURE_WINDOW_MODE"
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
  printf '%s\\n' "$*" >> "$state/dumps.log"
  if [[ "$4" != visible ]]; then
    printf 'WINDOW MANAGER LAST ANR\\n  Window #0 Window{abc u0 Application Not Responding: fixture-app}:\\n'
    exit 0
  fi
  if [[ "$mode" == dump-failure ]]; then
    printf '  Window #0 Window{abc u0 ${playgroundWindowTitle}}:\\n'
    echo 'Device window inspection failed' >&2
    exit 17
  fi
  if [[ "$mode" == visible-dialog || "$mode" == long-visible-dialog ]]; then
    printf '  Window #0 Window{abc u0 Application Not Responding: fixture-app}:\\n'
  else
    printf '  Window #0 Window{abc u0 ${playgroundWindowTitle}}:\\n'
  fi
  if [[ "$mode" == history ]]; then
    printf '  Last ANR: Application Not Responding: fixture-app\\n'
    printf '  mCurrentFocus=Window{def u0 Application Not Responding: fixture-app}\\n'
    printf '    savedTitle=Window #1 Window{def u0 Application Not Responding: fixture-app}:\\n'
  fi
  if [[ "$mode" == long-visible-dialog ]]; then
    # An early title match must not close the device-output pipe before it finishes.
    for ((line = 0; line < 2048; line += 1)); do
      printf 'Window diagnostics continue after the title and must be consumed completely.\\n'
    done
  fi
  printf 'complete\\n' >> "$state/completed-dumps.log"
elif [[ "$1 $2 $3 $4" == 'shell input keyevent KEYCODE_BACK' ]]; then
  printf 'back\\n' >> "$state/back.log"
  echo 'System dialogs must not be dismissed by the capture script' >&2
  exit 18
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
          LUMEN_CAPTURE_WINDOW_STATE: directory,
          LUMEN_CAPTURE_WINDOW_MODE: scenario.mode
        },
        timeout: 30_000
      })

      assert.equal(result.error, undefined)
      assert.equal(result.status, scenario.error === null ? 0 : 1, result.stderr)
      assert.equal(await readFile(join(directory, 'back.log'), 'utf8'), '')
      assert.equal(await readFile(join(directory, 'dumps.log'), 'utf8'), 'shell dumpsys window visible\n')
      assert.equal(
        await readFile(join(directory, 'completed-dumps.log'), 'utf8'),
        scenario.mode === 'dump-failure' ? '' : 'complete\n'
      )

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

for (const scenario of [
  { name: 'a transient launcher', mode: 'launcher-once', launches: 2, error: null },
  {
    name: 'a transient launcher before a component without scrolling',
    mode: 'launcher-once',
    component: 'Stat',
    file: 'stat.png',
    scrolls: 0,
    launches: 2,
    error: null
  },
  {
    name: 'a persistent launcher',
    mode: 'launcher-always',
    launches: 2,
    error:
      /No visible Lumen playground window was in front for Data table \(found: com\.google\.android\.apps\.nexuslauncher\//u
  },
  {
    name: 'no visible app window',
    mode: 'system-only',
    launches: 2,
    error: /No visible Lumen playground window was in front for Data table \(found: no app window\)/u
  },
  {
    name: 'a not-responding dialog over the launcher',
    mode: 'dialog',
    launches: 1,
    error: /visible not-responding dialog covers Data table/u
  }
]) {
  test(`Android phone capture checks the foreground package with ${scenario.name}`, async () => {
    const directory = await mkdtemp(join(tmpdir(), 'lumen-capture-foreground-'))
    const sdk = join(directory, 'sdk')
    const shellSetup = join(directory, 'capture-fixture.bash')
    const output = join(directory, 'screenshots')
    const component = scenario.component ?? 'Data table'
    const scrolls = scenario.scrolls ?? 1
    const settings = [
      ['window_animation_scale', '0.5'],
      ['transition_animation_scale', '1'],
      ['animator_duration_scale', '1']
    ]

    try {
      await mkdir(join(sdk, 'platform-tools'), { recursive: true })
      // Record simulated delays in command order instead of waiting.
      await writeFile(
        shellSetup,
        'sleep() { printf \'sleep %s\\n\' "$1" >> "$LUMEN_CAPTURE_WINDOW_STATE/sequence.log"; }\n'
      )

      for (const name of ['starts.log', 'swipes.log', 'dumps.log', 'screenshots.log', 'sequence.log']) {
        await writeFile(join(directory, name), '')
      }

      for (const [key, value] of settings) await writeFile(join(directory, key), value)

      await writeFile(
        join(sdk, 'platform-tools/adb'),
        `#!/usr/bin/env bash
set -e
state="$LUMEN_CAPTURE_WINDOW_STATE"
mode="$LUMEN_CAPTURE_WINDOW_MODE"
if [[ "$1" == devices ]]; then
  printf 'List of devices attached\\nfixture-device\\tdevice\\n'
elif [[ "$1 $2 $3 $4" == 'shell pm list features' ]]; then
  printf 'feature:android.hardware.camera\\n'
elif [[ "$1 $2 $3" == 'shell settings get' ]]; then
  cat "$state/$5"
elif [[ "$1 $2 $3" == 'shell settings put' ]]; then
  printf '%s' "$6" > "$state/$5"
elif [[ "$1 $2 $3 $4" == 'shell input keyevent 224' ]]; then
  printf 'wake\\n' >> "$state/sequence.log"
elif [[ "$1 $2 $3" == 'shell wm dismiss-keyguard' ]]; then
  printf 'unlock\\n' >> "$state/sequence.log"
elif [[ "$1 $2 $3" == 'shell am force-stop' ]]; then
  printf 'stop\\n' >> "$state/sequence.log"
elif [[ "$1 $2 $3" == 'shell am start' ]]; then
  printf '%s\\n' "$*" >> "$state/starts.log"
  printf 'start\\n' >> "$state/sequence.log"
elif [[ "$1 $2 $3" == 'shell input swipe' ]]; then
  printf 'swipe\\n' >> "$state/swipes.log"
  printf 'swipe\\n' >> "$state/sequence.log"
elif [[ "$1 $2 $3 $4" == 'shell dumpsys window visible' ]]; then
  printf 'dump\\n' >> "$state/dumps.log"
  printf 'dump\\n' >> "$state/sequence.log"
  dumps="$(wc -l < "$state/dumps.log" | tr -d ' ')"
  printf '  Window #0 Window{aaa u0 StatusBar}:\\n'
  printf '    mAttrs={title=${playgroundWindowTitle}}\\n'
  if [[ "$mode" == dialog ]]; then
    printf '  Window #1 Window{bbb u0 Application Not Responding: fixture-app}:\\n'
  fi
  if [[ "$mode" == launcher-always || "$mode" == dialog || ( "$mode" == launcher-once && "$dumps" == 1 ) ]]; then
    printf '  Window #2 Window{ccc u0 ${launcherWindowTitle}}:\\n'
  fi
  if [[ "$mode" != system-only ]]; then
    printf '  Window #3 Window{ddd u0 ${playgroundWindowTitle}}:\\n'
  fi
  printf '  Window #4 Window{eee u0 NavigationBar0}:\\n'
elif [[ "$1" == exec-out ]]; then
  printf 'capture\\n' >> "$state/screenshots.log"
  printf 'capture\\n' >> "$state/sequence.log"
  printf 'fixture image'
fi
`,
        { mode: 0o755 }
      )

      const result = spawnSync('bash', [scriptPath, output, component], {
        encoding: 'utf8',
        env: {
          ...process.env,
          ANDROID_SDK_ROOT: sdk,
          BASH_ENV: shellSetup,
          LUMEN_CAPTURE_DARK: 'false',
          LUMEN_CAPTURE_SETTLE_SECONDS: '2',
          LUMEN_CAPTURE_WINDOW_STATE: directory,
          LUMEN_CAPTURE_WINDOW_MODE: scenario.mode
        },
        timeout: 30_000
      })

      assert.equal(result.error, undefined)
      assert.equal(result.status, scenario.error === null ? 0 : 1, result.stderr)

      const starts = (await readFile(join(directory, 'starts.log'), 'utf8')).trim().split('\n')

      assert.equal(starts.length, scenario.launches)

      for (const start of starts) assert.ok(start.includes(`--es component "${component}"`), start)

      assert.equal(await readFile(join(directory, 'swipes.log'), 'utf8'), 'swipe\n'.repeat(scrolls * scenario.launches))
      assert.equal(await readFile(join(directory, 'dumps.log'), 'utf8'), 'dump\n'.repeat(scenario.launches))

      // Each launch, including a retry, waits for the app and for any subsequent scroll.
      const launch = [
        'wake',
        'unlock',
        'sleep 0.5',
        'stop',
        'start',
        'sleep 2',
        ...Array.from({ length: scrolls }, () => ['swipe', 'sleep 0.3']).flat(),
        ...(scrolls > 0 ? ['sleep 2'] : []),
        'dump'
      ]
      const sequence = Array.from({ length: scenario.launches }, () => launch).flat()

      if (scenario.error === null) sequence.push('capture')

      assert.deepEqual((await readFile(join(directory, 'sequence.log'), 'utf8')).trim().split('\n'), sequence)

      if (scenario.error === null) {
        assert.ok(
          result.stderr.includes(`not in front for ${component} (found: com.google.android.apps.nexuslauncher/`),
          result.stderr
        )
        assert.match(result.stderr, /relaunching once/u)
        assert.equal(
          await readFile(join(output, `phone/${scenario.file ?? 'data-table.png'}`), 'utf8'),
          'fixture image'
        )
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
