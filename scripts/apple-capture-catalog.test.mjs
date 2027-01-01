// cspell:words xctestrun

import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import test from 'node:test'

// cspell:words simctl bootstatus

const repositoryRoot = resolve(import.meta.dirname, '..')
const scriptPath = join(repositoryRoot, 'apps/playground-apple/scripts/capture-component-screenshots.sh')
const catalogPath = join(repositoryRoot, 'apps/playground-apple/scripts/component-capture-catalog.generated.txt')

test('Apple default captures cover phone components and focused arguments override them', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'lumen-apple-capture-catalog-project-'))
  const bin = join(directory, 'bin')
  const log = join(directory, 'components.log')
  const output = join(directory, 'screenshots')

  try {
    await mkdir(bin)

    const shellSetup = join(directory, 'capture-fixture.bash')

    await writeFile(shellSetup, 'sleep() { :; }\n')

    await writeFile(
      join(bin, 'xcodebuild'),
      '#!/usr/bin/env bash\nprintf "%s\\n" "$*" >> "$LUMEN_CAPTURE_TEST_BUILD_LOG"\n',
      { mode: 0o755 }
    )

    await writeFile(
      join(bin, 'xcrun'),
      `#!/usr/bin/env bash
if [[ "$1 $2" == "simctl launch" ]]; then
  mkdir -p "$LUMEN_CAPTURE_TEST_CONTAINER/tmp"
  if [[ "$LUMEN_CAPTURE_TEST_MISSING_READY" != true ]]; then
    printf 'ready' > "$LUMEN_CAPTURE_TEST_CONTAINER/tmp/lumen-component-capture-ready"
  fi
  printf 'launch %s\\n' "$*" >> "$LUMEN_CAPTURE_TEST_BUILD_LOG"
  while (( $# > 0 )); do
    if [[ "$1" == --component ]]; then
      shift
      printf '%s\\n' "$1" >> "$LUMEN_CAPTURE_TEST_LOG"
      break
    fi
    shift
  done
fi
if [[ "$1 $2" == "simctl terminate" ]]; then
  printf 'terminate %s\\n' "$*" >> "$LUMEN_CAPTURE_TEST_BUILD_LOG"
fi
if [[ "$1 $2" == "simctl get_app_container" ]]; then
  printf '%s\\n' "$LUMEN_CAPTURE_TEST_CONTAINER"
fi
if [[ "$1 $2" == "simctl ui" ]]; then
  if (( $# == 4 )); then printf 'light\\n'; else printf 'appearance %s\\n' "$5" >> "$LUMEN_CAPTURE_TEST_BUILD_LOG"; fi
fi
if [[ "$1 $2 $3" == "xcresulttool export attachments" ]]; then
  directory="\${@: -1}"
  mkdir -p "$directory"
  if [[ "$LUMEN_CAPTURE_TEST_MISSING_ATTACHMENT" == "true" ]]; then
    printf '[]' > "$directory/manifest.json"
  else
    printf '[{"attachments":[{"suggestedHumanReadableName":"tour-light-ready_0_fixture.png","exportedFileName":"tour-attachment.png"},{"suggestedHumanReadableName":"kanban-board-light-ready_0_fixture.png","exportedFileName":"board-attachment.png"},{"suggestedHumanReadableName":"kanban-column-light-ready_0_fixture.png","exportedFileName":"kanban-attachment.png"},{"suggestedHumanReadableName":"tour-dark-ready_0_fixture.png","exportedFileName":"tour-dark-attachment.png"},{"suggestedHumanReadableName":"kanban-board-dark-ready_0_fixture.png","exportedFileName":"board-dark-attachment.png"},{"suggestedHumanReadableName":"kanban-column-dark-ready_0_fixture.png","exportedFileName":"kanban-dark-attachment.png"}]}]' > "$directory/manifest.json"
    printf 'verified tour' > "$directory/tour-attachment.png"
    printf 'verified kanban' > "$directory/kanban-attachment.png"
    printf 'verified board' > "$directory/board-attachment.png"
    printf 'verified dark tour' > "$directory/tour-dark-attachment.png"
    printf 'verified dark kanban' > "$directory/kanban-dark-attachment.png"
    printf 'verified dark board' > "$directory/board-dark-attachment.png"
  fi
fi
`,
      { mode: 0o755 }
    )

    const buildLog = join(directory, 'build.log')

    const capture = async (
      components,
      { missingAttachment = false, missingReady = false, products, app, appearance = 'light', theme = 'lumen' } = {}
    ) => {
      await writeFile(log, '')

      await writeFile(buildLog, '')

      const result = spawnSync('bash', [scriptPath, output, ...components], {
        encoding: 'utf8',
        env: {
          ...process.env,
          CI: 'true',
          LUMEN_CAPTURE_SETTLE_SECONDS: '0',
          ...(products ? { LUMEN_CAPTURE_PRODUCTS: products } : {}),
          ...(app ? { LUMEN_CAPTURE_APP: app } : {}),
          LUMEN_SIMULATOR_UDID: 'fixture-device',
          LUMEN_CAPTURE_APPEARANCE: appearance,
          LUMEN_CAPTURE_THEME: theme,
          BASH_ENV: shellSetup,
          LUMEN_CAPTURE_TEST_LOG: log,
          LUMEN_CAPTURE_TEST_BUILD_LOG: buildLog,
          LUMEN_CAPTURE_TEST_CONTAINER: join(directory, 'container'),
          LUMEN_CAPTURE_TEST_MISSING_ATTACHMENT: String(missingAttachment),
          LUMEN_CAPTURE_TEST_MISSING_READY: String(missingReady),
          PATH: `${bin}:${process.env.PATH}`
        },
        timeout: 30_000
      })

      if (missingReady) {
        assert.notEqual(result.status, 0)

        assert.match(result.stderr, /component view did not become ready for capture/)

        return []
      }

      if (missingAttachment) {
        assert.notEqual(result.status, 0)

        assert.match(result.stderr, /Expected exactly one verified native interaction screenshot/)

        return []
      }

      assert.equal(result.status, 0, result.stderr)

      return (await readFile(log, 'utf8')).trim().split('\n').filter(Boolean)
    }

    const catalog = (await readFile(catalogPath, 'utf8')).trim().split('\n')

    assert.deepEqual(
      await capture([]),
      catalog.filter(name => !['Tour', 'Kanban board', 'Kanban column'].includes(name))
    )

    assert.match(await readFile(buildLog, 'utf8'), /testTourCaptureMatchesDocumentation/)

    // The last simctl-launched app must be stopped before XCTest starts its own instance.
    assert.match(
      await readFile(buildLog, 'utf8'),
      /^terminate simctl terminate fixture-device com\.santi020k\.lumen\.playground\.apple\n[^\n]*testTourCaptureMatchesDocumentation/mu
    )

    assert.equal(await readFile(join(output, 'tour.png'), 'utf8'), 'verified tour')

    assert.match(await readFile(buildLog, 'utf8'), /testKanbanColumnCaptureMatchesDocumentation/)

    assert.equal(await readFile(join(output, 'kanban-column.png'), 'utf8'), 'verified kanban')

    const manifest = JSON.parse(
      await readFile(join(repositoryRoot, 'apps/docs/src/data/native-component-captures.json'), 'utf8')
    )

    // Playground previews are captured and compared alongside documented components before they
    // have docs pages, so every captured phone entry needs a committed reference.
    const playground = JSON.parse(
      await readFile(join(repositoryRoot, 'registry/native-playground-catalog.json'), 'utf8')
    )
    const previewSlugs = playground.categories.flatMap(category => category.previewIds ?? [])
    const expectedPhoneSlugs = manifest.captures
      .filter(capture => capture.platform === 'apple' && capture.device === 'iPhone simulator')
      .map(capture => capture.slug)
      .sort()

    const capturedSlugs = catalog.map(name => name.toLowerCase().replaceAll(' ', '-')).sort()

    assert.deepEqual(capturedSlugs, expectedPhoneSlugs)

    for (const slug of previewSlugs) {
      assert.ok(capturedSlugs.includes(slug), `Missing Apple playground preview capture ${slug}`)
    }

    for (const addition of [
      'Tooltip',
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

    assert.ok(!catalog.includes('Shortcut recorder'))

    assert.ok(!catalog.includes('Symbol picker'))

    assert.deepEqual(await capture(['Timeline', 'QR code']), ['Timeline', 'QR code'])

    const launches = await readFile(buildLog, 'utf8')
    assert.equal(launches.match(/^launch simctl launch --terminate-running-process fixture-device /gmu)?.length, 2)
    assert.doesNotMatch(launches, /^terminate /mu)

    assert.doesNotMatch(await readFile(buildLog, 'utf8'), /testTourCaptureMatchesDocumentation/)

    assert.deepEqual(await capture(['Tour']), [])

    await capture(['Tour'], { missingAttachment: true })

    assert.deepEqual(await capture(['Kanban board']), [])

    assert.match(await readFile(buildLog, 'utf8'), /testKanbanBoardCaptureMatchesDocumentation/)

    assert.equal(await readFile(join(output, 'kanban-board.png'), 'utf8'), 'verified board')

    assert.deepEqual(await capture(['Kanban column']), [])

    assert.doesNotMatch(await readFile(buildLog, 'utf8'), /testTourCaptureMatchesDocumentation/)

    await capture(['Kanban column'], { missingAttachment: true })

    assert.deepEqual(await capture(['Sheet', 'Kanban board'], { appearance: 'dark' }), ['Sheet'])

    const darkLog = await readFile(buildLog, 'utf8')

    assert.match(darkLog, /appearance dark/)

    assert.match(darkLog, /launch .* --dark/)

    assert.match(darkLog, /launch .* --capture-ready/)

    assert.match(darkLog, /appearance light\s*$/u)

    assert.doesNotMatch(darkLog, /testKanbanBoardCaptureMatchesDocumentation/)

    assert.match(darkLog, /testKanbanBoardDarkCaptureMatchesDocumentation/)

    assert.equal(await readFile(join(output, 'kanban-board.png'), 'utf8'), 'verified dark board')

    assert.deepEqual(await capture(['Tour', 'Kanban column'], { appearance: 'dark' }), [])

    assert.match(await readFile(buildLog, 'utf8'), /testTourDarkCaptureMatchesDocumentation/)

    assert.match(await readFile(buildLog, 'utf8'), /testKanbanColumnDarkCaptureMatchesDocumentation/)

    assert.equal(await readFile(join(output, 'tour.png'), 'utf8'), 'verified dark tour')

    assert.equal(await readFile(join(output, 'kanban-column.png'), 'utf8'), 'verified dark kanban')

    assert.deepEqual(await capture(['Card'], { theme: 'classic' }), ['Card'])

    assert.match(await readFile(buildLog, 'utf8'), /--theme classic/)

    assert.deepEqual(await capture(['Kanban board'], { theme: 'classic' }), ['Kanban board'])

    assert.doesNotMatch(await readFile(buildLog, 'utf8'), /CaptureMatchesDocumentation/)

    const app = join(directory, 'Local.app')

    await mkdir(app)

    assert.deepEqual(await capture(['Stat'], { app }), ['Stat'])

    assert.doesNotMatch(await readFile(buildLog, 'utf8'), /-project/)

    await capture(['Stat'], { app, missingReady: true })

    const products = join(directory, 'products')

    await mkdir(join(products, 'Debug-iphonesimulator', 'LumenApplePlayground.app'), { recursive: true })

    await mkdir(join(products, 'Debug-iphonesimulator', 'LumenApplePlaygroundUITests-Runner.app'))

    await writeFile(join(products, 'capture.xctestrun'), '')

    const revision = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: repositoryRoot, encoding: 'utf8' }).stdout.trim()

    await writeFile(join(products, 'lumen-capture-build.json'), JSON.stringify({ revision, toolchain: '' }))

    assert.deepEqual(await capture(['Tour', 'Kanban column'], { products }), [])

    const sharedBuildLog = await readFile(buildLog, 'utf8')

    assert.match(sharedBuildLog, /test-without-building/)

    assert.doesNotMatch(sharedBuildLog, /(?:^|\s)-(?:project|scheme)(?:\s|$)/u)

    assert.equal(await readFile(join(output, 'tour.png'), 'utf8'), 'verified tour')

    assert.equal(await readFile(join(output, 'kanban-column.png'), 'utf8'), 'verified kanban')
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})

test('a stalled screenshot reboots only the GitHub Actions workflow simulator, once per component', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'lumen-apple-capture-stall-'))
  const bin = join(directory, 'bin')
  const log = join(directory, 'events.log')
  const counter = join(directory, 'captures.count')
  const output = join(directory, 'screenshots')
  const container = join(directory, 'container')
  const shellSetup = join(directory, 'capture-fixture.bash')

  try {
    await mkdir(bin)

    await writeFile(shellSetup, 'sleep() { :; }\n')

    await writeFile(join(bin, 'xcodebuild'), '#!/usr/bin/env bash\n', { mode: 0o755 })

    await writeFile(
      join(bin, 'xcrun'),
      `#!/usr/bin/env bash
case "$1 $2" in
  "simctl boot"|"simctl shutdown"|"simctl bootstatus") printf '%s\\n' "$2" >> "$LUMEN_CAPTURE_TEST_LOG" ;;
  "simctl get_app_container") printf '%s\\n' "$LUMEN_CAPTURE_TEST_CONTAINER" ;;
  "simctl ui")
    if (( $# == 4 )); then printf 'light\\n'; else printf 'appearance %s\\n' "$5" >> "$LUMEN_CAPTURE_TEST_LOG"; fi ;;
  "simctl launch")
    mkdir -p "$LUMEN_CAPTURE_TEST_CONTAINER/tmp"
    printf 'ready' > "$LUMEN_CAPTURE_TEST_CONTAINER/tmp/lumen-component-capture-ready"
    printf 'launch %s\\n' "$7" >> "$LUMEN_CAPTURE_TEST_LOG" ;;
esac
`,
      { mode: 0o755 }
    )

    // Stands in for capture-stable-frame.mjs with a scripted exit status per call.
    await writeFile(
      join(bin, 'node'),
      `#!/usr/bin/env bash
if [[ "$1" == */capture-stable-frame.mjs ]]; then
  count=$(( $(cat "$LUMEN_CAPTURE_TEST_COUNTER" 2>/dev/null || printf 0) + 1 ))
  printf '%s' "$count" > "$LUMEN_CAPTURE_TEST_COUNTER"
  read -r -a statuses <<< "$LUMEN_CAPTURE_TEST_STATUSES"
  status="\${statuses[count - 1]:-0}"
  printf 'capture %s %s\\n' "\${3##*/}" "$status" >> "$LUMEN_CAPTURE_TEST_LOG"
  if (( status == 0 )); then printf 'frame' > "$3"; fi
  exit "$status"
fi
exec "$LUMEN_CAPTURE_TEST_NODE" "$@"
`,
      { mode: 0o755 }
    )

    const products = join(directory, 'products')

    await mkdir(join(products, 'Debug-iphonesimulator', 'LumenApplePlayground.app'), { recursive: true })

    await mkdir(join(products, 'Debug-iphonesimulator', 'LumenApplePlaygroundUITests-Runner.app'))

    await writeFile(join(products, 'capture.xctestrun'), '')

    const revision = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: repositoryRoot, encoding: 'utf8' }).stdout.trim()

    await writeFile(join(products, 'lumen-capture-build.json'), JSON.stringify({ revision, toolchain: '' }))

    const app = join(directory, 'Local.app')

    await mkdir(app)

    const capture = async (components, statuses, { githubActions = true, shared = true } = {}) => {
      await writeFile(log, '')

      await rm(counter, { force: true })

      await rm(output, { recursive: true, force: true })

      const result = spawnSync('bash', [scriptPath, output, ...components], {
        encoding: 'utf8',
        env: {
          ...process.env,
          CI: 'true',
          GITHUB_ACTIONS: githubActions ? 'true' : '',
          LUMEN_CAPTURE_SETTLE_SECONDS: '',
          LUMEN_CAPTURE_APP: shared ? '' : app,
          LUMEN_CAPTURE_PRODUCTS: shared ? products : '',
          LUMEN_SIMULATOR_UDID: 'fixture-device',
          LUMEN_CAPTURE_APPEARANCE: 'light',
          LUMEN_CAPTURE_THEME: 'lumen',
          LUMEN_CAPTURE_TEXT: '',
          BASH_ENV: shellSetup,
          LUMEN_CAPTURE_TEST_LOG: log,
          LUMEN_CAPTURE_TEST_COUNTER: counter,
          LUMEN_CAPTURE_TEST_CONTAINER: container,
          LUMEN_CAPTURE_TEST_STATUSES: statuses,
          LUMEN_CAPTURE_TEST_NODE: process.execPath,
          PATH: `${bin}:${process.env.PATH}`
        },
        timeout: 30_000
      })

      return { status: result.status, stderr: result.stderr, events: (await readFile(log, 'utf8')).trim().split('\n') }
    }

    const setup = ['boot', 'bootstatus', 'appearance light']
    const reboot = ['shutdown', 'boot', 'bootstatus', 'appearance light']

    // A stall reboots the disposable simulator, relaunches the same component and captures it again.
    const recovered = await capture(['Card'], '75 0')

    assert.equal(recovered.status, 0, recovered.stderr)

    assert.deepEqual(recovered.events, [
      ...setup,
      'launch Card',
      'capture card.png 75',
      ...reboot,
      'launch Card',
      'capture card.png 0',
      'appearance light'
    ])

    assert.equal(await readFile(join(output, 'card.png'), 'utf8'), 'frame')

    // A second stall after the reboot still fails with the stall status.
    const stalledAgain = await capture(['Card'], '75 75')

    assert.equal(stalledAgain.status, 75)

    assert.equal(stalledAgain.events.filter(event => event === 'shutdown').length, 1)

    // A later, distinct component that stalls gets its own reboot.
    const laterStall = await capture(['Card', 'Badge'], '75 0 75 0')

    assert.equal(laterStall.status, 0, laterStall.stderr)

    assert.equal(laterStall.events.filter(event => event === 'shutdown').length, 2)

    assert.equal(await readFile(join(output, 'badge.png'), 'utf8'), 'frame')

    // A later component that stalls again after its own reboot still fails.
    const laterStalledAgain = await capture(['Card', 'Badge'], '75 0 75 75')

    assert.equal(laterStalledAgain.status, 75)

    assert.equal(laterStalledAgain.events.filter(event => event === 'shutdown').length, 2)

    assert.equal(laterStalledAgain.events.at(-2), 'capture badge.png 75')

    // The run stops rebooting after three stalls.
    const exhausted = await capture(['Card', 'Badge', 'Stat', 'Sheet'], '75 0 75 0 75 0 75')

    assert.equal(exhausted.status, 75)

    assert.equal(exhausted.events.filter(event => event === 'shutdown').length, 3)

    assert.equal(exhausted.events.at(-2), 'capture sheet.png 75')

    // Unstable frames and other failures never trigger a reboot.
    const unstable = await capture(['Card'], '1')

    assert.equal(unstable.status, 1)

    assert.ok(!unstable.events.includes('shutdown'))

    // Outside GitHub Actions or without the shared workflow products, a stall fails as is.
    for (const options of [{ githubActions: false }, { shared: false }]) {
      const local = await capture(['Card'], '75 0', options)

      assert.equal(local.status, 75)

      assert.ok(!local.events.includes('shutdown'))
    }
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})

test('an interaction capture that never starts restarts the GitHub Actions simulator once', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'lumen-apple-capture-startup-'))
  const bin = join(directory, 'bin')
  const log = join(directory, 'events.log')
  const counter = join(directory, 'tests.count')
  const output = join(directory, 'screenshots')
  const shellSetup = join(directory, 'capture-fixture.bash')

  try {
    await mkdir(bin)

    await writeFile(shellSetup, 'sleep() { :; }\n')

    // Each test call prints the scripted output and exits with the scripted status.
    await writeFile(
      join(bin, 'xcodebuild'),
      `#!/usr/bin/env bash
if [[ "$1" == -version ]]; then echo "Xcode fixture"; exit 0; fi
count=$(( $(cat "$LUMEN_CAPTURE_TEST_COUNTER" 2>/dev/null || printf 0) + 1 ))
printf '%s' "$count" > "$LUMEN_CAPTURE_TEST_COUNTER"
read -r -a outcomes <<< "$LUMEN_CAPTURE_TEST_OUTCOMES"
outcome="\${outcomes[count - 1]:-pass}"
printf 'test %s\\n' "$outcome" >> "$LUMEN_CAPTURE_TEST_LOG"
case "$outcome" in
  timeout) echo "Timed out while launching application via Xcode."; exit 65 ;;
  connection) echo "crashed with signal term before establishing connection"; exit 65 ;;
  started) echo "Test Case '-[Fixture testTour]' started."; echo "Timed out while launching application via Xcode."; exit 65 ;;
esac
`,
      { mode: 0o755 }
    )

    await writeFile(
      join(bin, 'xcrun'),
      `#!/usr/bin/env bash
case "$1 $2" in
  "simctl boot"|"simctl shutdown"|"simctl bootstatus") printf '%s\\n' "$2" >> "$LUMEN_CAPTURE_TEST_LOG" ;;
  "simctl get_app_container") printf '%s\\n' "$LUMEN_CAPTURE_TEST_CONTAINER" ;;
  "simctl ui") if (( $# == 4 )); then printf 'light\\n'; fi ;;
  "xcresulttool export")
    directory="\${@: -1}"
    mkdir -p "$directory"
    printf '[{"attachments":[{"suggestedHumanReadableName":"tour-light-ready_0_fixture.png","exportedFileName":"tour.png"}]}]' > "$directory/manifest.json"
    printf 'verified tour' > "$directory/tour.png" ;;
esac
`,
      { mode: 0o755 }
    )

    const products = join(directory, 'products')

    await mkdir(join(products, 'Debug-iphonesimulator', 'LumenApplePlayground.app'), { recursive: true })

    await mkdir(join(products, 'Debug-iphonesimulator', 'LumenApplePlaygroundUITests-Runner.app'))

    await writeFile(join(products, 'capture.xctestrun'), '')

    const revision = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: repositoryRoot, encoding: 'utf8' }).stdout.trim()

    await writeFile(
      join(products, 'lumen-capture-build.json'),
      JSON.stringify({ revision, toolchain: 'Xcode fixture' })
    )

    const capture = async (outcomes, { githubActions = true } = {}) => {
      await writeFile(log, '')

      await rm(counter, { force: true })

      await rm(output, { recursive: true, force: true })

      const result = spawnSync('bash', [scriptPath, output, 'Tour'], {
        encoding: 'utf8',
        env: {
          ...process.env,
          CI: 'true',
          GITHUB_ACTIONS: githubActions ? 'true' : '',
          LUMEN_CAPTURE_APP: '',
          LUMEN_CAPTURE_PRODUCTS: products,
          LUMEN_SIMULATOR_UDID: 'fixture-device',
          LUMEN_CAPTURE_APPEARANCE: 'light',
          LUMEN_CAPTURE_THEME: 'lumen',
          LUMEN_CAPTURE_TEXT: '',
          BASH_ENV: shellSetup,
          LUMEN_CAPTURE_TEST_LOG: log,
          LUMEN_CAPTURE_TEST_COUNTER: counter,
          LUMEN_CAPTURE_TEST_CONTAINER: join(directory, 'container'),
          LUMEN_CAPTURE_TEST_OUTCOMES: outcomes,
          PATH: `${bin}:${process.env.PATH}`
        },
        timeout: 30_000
      })

      return { status: result.status, stderr: result.stderr, events: (await readFile(log, 'utf8')).trim().split('\n') }
    }

    for (const failure of ['timeout', 'connection']) {
      const recovered = await capture(`${failure} pass`)

      assert.equal(recovered.status, 0, recovered.stderr)

      assert.deepEqual(recovered.events, [
        'boot',
        'bootstatus',
        `test ${failure}`,
        'shutdown',
        'boot',
        'bootstatus',
        'test pass'
      ])

      assert.equal(await readFile(join(output, 'tour.png'), 'utf8'), 'verified tour')
    }

    // A second startup failure, a started test or a local run keeps the failure.
    for (const [outcomes, options] of [
      ['timeout timeout', {}],
      ['started pass', {}],
      ['timeout pass', { githubActions: false }]
    ]) {
      const failed = await capture(outcomes, options)

      assert.equal(failed.status, 65)

      assert.ok(failed.events.filter(event => event === 'shutdown').length <= 1)

      if (outcomes !== 'timeout timeout') assert.ok(!failed.events.includes('shutdown'))
    }
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})

test('motion readiness accepts a small moving region but rejects blank frames and layout shifts', async () => {
  const { hasContinuousMotion, isSettled } = await import('../apps/docs/scripts/frame-stability.mjs')
  const first = Buffer.alloc(10000, 220)
  assert.equal(isSettled(first, first, true), false)
  first.fill(30, 300, 900)
  assert.equal(isSettled(first, undefined, true), false)
  assert.equal(isSettled(first, first, false), true)
  const moving = Buffer.from(first).fill(200, 1000, 1500)
  assert.equal(isSettled(moving, first, hasContinuousMotion('dark/dot-field.png')), true)
  assert.equal(isSettled(moving, first, hasContinuousMotion('button.png')), false)
  assert.equal(isSettled(Buffer.from(first).fill(0, 1000, 1500), first, true), false)
  assert.equal(isSettled(Buffer.from(first).fill(200, 1000, 1950), first, true), false)
})

test('frame capture treats an expired deadline after a screenshot timeout as stalled, never as stable', async () => {
  const { captureOutcome } = await import('../apps/docs/scripts/frame-stability.mjs')
  assert.equal(captureOutcome({ stable: 2, stalled: false, timeoutRetries: 0 }), 'stable')
  assert.equal(captureOutcome({ stable: 2, stalled: false, timeoutRetries: 1 }), 'stable')
  assert.equal(captureOutcome({ stable: 0, stalled: true, timeoutRetries: 2 }), 'stalled')
  // A timeout followed by an expired deadline uses the bounded hosted recovery.
  assert.equal(captureOutcome({ stable: 0, stalled: false, timeoutRetries: 1 }), 'stalled-deadline')
  assert.equal(captureOutcome({ stable: 1, stalled: false, timeoutRetries: 2 }), 'stalled-deadline')
  // Pure instability without any timeout still fails.
  assert.equal(captureOutcome({ stable: 0, stalled: false, timeoutRetries: 0 }), 'unstable')
  assert.equal(captureOutcome({ stable: 1, stalled: false, timeoutRetries: 0 }), 'unstable')
})
