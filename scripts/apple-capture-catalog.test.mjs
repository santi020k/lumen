// cspell:words xctestrun

import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import test from 'node:test'

// cspell:words simctl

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

    // Playground previews are captured alongside documented components before they have docs pages.
    const playground = JSON.parse(
      await readFile(join(repositoryRoot, 'registry/native-playground-catalog.json'), 'utf8')
    )
    const previewSlugs = playground.categories.flatMap(category => category.previewIds ?? [])
    const expectedPhoneSlugs = manifest.captures
      .filter(capture => capture.platform === 'apple' && capture.device === 'iPhone simulator')
      .map(capture => capture.slug)
      .concat(previewSlugs)
      .sort()

    const capturedSlugs = catalog.map(name => name.toLowerCase().replaceAll(' ', '-')).sort()

    assert.deepEqual(capturedSlugs, expectedPhoneSlugs)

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
