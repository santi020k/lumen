// cspell:words simctl xcrun getprop buildversion udid openjdk
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { delimiter, dirname, join } from 'node:path'
import test from 'node:test'

import {
  androidCaptureComponents,
  androidReferenceSlugs,
  catalogPath,
  chromiumOnly,
  manifest,
  reactNativeReferenceSlugs
} from './android-capture-scope.mjs'
import { captureOwners, visualExamples } from './capture-references.mjs'
import { classifyCiPaths } from './classify-workflow-paths.mjs'
import {
  beforeBootInputs,
  beforeBootRuntime,
  captureInputs,
  captureKeys,
  deviceRuntime,
  playgroundCatalogPath,
  previewSlugs
} from './lib/native-capture-inputs.mjs'
import { selectLocalCaptures } from './local-capture-scope.mjs'

const catalog = 'Button\nData table\nStat\n'
const image = slug => `apps/docs/public/native-components/android/${slug}.webp`
const entry = (slug, width = 900, platform = 'android') => ({ platform, slug, width })
const before = { version: 1, captures: [entry('button'), entry('data-table'), entry('button', 900, 'apple')] }
// Stat stands in for a playground preview that has an Apple reference but no Android one.
const playgroundCatalog = `${JSON.stringify({ schemaVersion: 1, categories: [{ previewIds: ['stat'] }, { label: 'Other' }] })}\n`

test('only reference refreshes for known Android catalog components narrow the captures', () => {
  assert.equal(androidReferenceSlugs([image('button')], catalog), 'button')
  assert.equal(androidReferenceSlugs([image('data-table-dark'), image('button')], catalog), 'button,data-table')
  for (const paths of [
    [],
    [manifest],
    [image('unknown')],
    [image('button'), 'apps/playground-android/app/src/main/Main.kt'],
    [image('button'), 'apps/docs/public/native-components/apple/button.webp'],
    ['apps/docs/public/native-components/android/button.png'],
    // Wear captures come from another emulator and aren't phone catalog slugs.
    [image('wearable-action')]
  ])
    assert.equal(androidReferenceSlugs(paths, catalog), '', paths.join(' '))
})

test('a manifest edit narrows only when it touches the selected Android entries', () => {
  const resized = { ...before, captures: [entry('button', 910), entry('data-table'), entry('button', 900, 'apple')] }
  assert.equal(androidReferenceSlugs([image('button'), manifest], catalog, before, resized), 'button')
  const other = { ...before, captures: [entry('button'), entry('data-table', 910), entry('button', 900, 'apple')] }
  const apple = { ...before, captures: [entry('button'), entry('data-table'), entry('button', 910, 'apple')] }
  const duplicate = { ...before, captures: [...before.captures, entry('button', 910)] }
  const version = { ...before, version: 2 }
  for (const after of [other, apple, duplicate, version])
    assert.equal(androidReferenceSlugs([image('button'), manifest], catalog, before, after), '')
  assert.equal(androidReferenceSlugs([image('button'), manifest], catalog), '')
})

test('the pull request scope falls back to the full catalog unless git proves a pure refresh', () => {
  const git =
    ({ diff = '', fail = false } = {}) =>
    (...args) => {
      if (fail) throw new Error('missing blob')
      if (args[0] === 'diff') return diff
      if (args[0] === 'merge-base') return 'base\n'
      if (args[0] === 'show' && args[1] === `head:${catalogPath}`) return catalog
      if (args[0] === 'show' && args[1].endsWith(`:${manifest}`))
        return JSON.stringify({ ...before, captures: [...before.captures, entry('stat')] })
      throw new Error(`unexpected git ${args.join(' ')}`)
    }
  const paths = [image('stat-dark'), image('button'), manifest]
  assert.equal(androidCaptureComponents(paths, 'base', 'head', { git: git() }), 'button,stat')
  assert.equal(androidCaptureComponents(paths, 'base', 'head', { git: git(), full: true }), '')
  assert.equal(androidCaptureComponents(paths, 'base', 'head', { git: git({ diff: `${image('button')}\n` }) }), '')
  assert.equal(androidCaptureComponents(paths, 'base', 'head', { git: git({ fail: true }) }), '')
  assert.equal(androidCaptureComponents([...paths, 'pnpm-lock.yaml'], 'base', 'head', { git: git() }), '')
})

test('the committed catalog maps every slug back to one component name', () => {
  const names = readFileSync(catalogPath, 'utf8').trim().split('\n')
  const slugs = names.map(name => name.toLowerCase().replaceAll(' ', '-'))
  assert.equal(new Set(slugs).size, slugs.length)
  for (const slug of slugs) assert.match(slug, /^[a-z0-9-]+$/u)
})

test('editing the scope reruns the Android capture lanes', () => {
  assert.equal(classifyCiPaths(['scripts/android-capture-scope.mjs']).android, true)
})

test('React Native narrows only existing reference updates and Chromium alone never covers code edits', () => {
  const data = { captures: [entry('button', 900, 'react-native'), entry('stat')] }
  const path = 'apps/docs/public/native-components/react-native/button-dark.webp'
  assert.equal(reactNativeReferenceSlugs([path], data, data), 'button')
  assert.equal(reactNativeReferenceSlugs([path, manifest], data, { captures: [data.captures[0]] }), '')
  assert.equal(reactNativeReferenceSlugs([path, 'packages/core/src/index.ts'], data, data), '')
  assert.equal(chromiumOnly([path, 'docs/usage.md']), true)
  assert.equal(chromiumOnly([]), false)
  assert.equal(chromiumOnly([path, 'apps/docs/src/pages/index.astro']), false)
})

test('isolated phone examples and library implementations select known consumers only', () => {
  const folders = [
    ['apple', 'apps/playground-apple/Sources/LumenApplePlayground', 'swift'],
    ['android', 'apps/playground-android/app/src/main/kotlin/com/santi020k/lumen/playground/compose', 'kt'],
    ['react-native', 'apps/playground-react-native/src', 'tsx']
  ]
  for (const [platform, folder, extension] of folders) {
    const files = ['TreeGrid', 'DataTable', 'QRCode'].map(name => `${folder}/${name}ParityExample.${extension}`)
    assert.equal(captureOwners(platform, files), 'data-table,qr-code,tree-grid')
    assert.equal(captureOwners(platform, [...files, 'tokens/lumen.tokens.json']), '')
    assert.equal(captureOwners(platform, [`${folder}/SharedParityExample.${extension}`]), '')
  }
  const carousel = 'packages/compose/src/main/kotlin/com/santi020k/lumen/CarouselComponents.kt'
  assert.equal(androidCaptureComponents([carousel], 'base', 'head'), 'carousel')
  assert.equal(androidCaptureComponents([carousel], 'base', 'head', { full: true }), '')
  assert.equal(captureOwners('react-native', ['packages/react-native/src/breadcrumb-components.tsx']), 'breadcrumb')
  assert.equal(captureOwners('react-native', ['packages/react-native/src/button-components.tsx']), '')
})

test('visual scope keeps shared code and templates on the complete suite', () => {
  const example = 'apps/docs/src/examples/Select.astro'
  assert.equal(visualExamples([example, 'apps/docs/src/components/ButtonMixer.astro']), 'Button,Select')
  assert.equal(visualExamples(['packages/astro/components/Carousel.astro']), 'Carousel,DeviceFrame')
  assert.equal(visualExamples(['apps/docs/src/examples/glass/Carousel.astro']), 'Carousel')
  for (const shared of [
    'packages/lumen/styles.css',
    'apps/docs/src/layouts/Docs.astro',
    'packages/astro/components/Button.astro'
  ])
    assert.equal(visualExamples([example, shared]), '')
})

test('local phone selection keeps other platforms out of isolated changes', () => {
  const example = 'apps/playground-react-native/src/CarouselParityExample.tsx'
  assert.equal(selectLocalCaptures('react-native', [example]), 'carousel')
  assert.equal(selectLocalCaptures('android', [example]), 'unaffected')
  assert.equal(selectLocalCaptures('apple', ['apps/docs/src/examples/Select.astro']), 'unaffected')
  assert.equal(selectLocalCaptures('apple', [example, 'tokens/lumen.tokens.json']), '')
  assert.equal(selectLocalCaptures('android', []), '')
})

test('only reviewed component owners can invalidate a single local screenshot', () => {
  const names = 'Button\nCarousel\nTree grid\n'
  const blob = path => `100644 blob ${'a'.repeat(40)}\t${path}\0`
  const common = blob('pnpm-lock.yaml')
  for (const [platform, isolated, slug, other] of [
    [
      'apple',
      'apps/playground-apple/Sources/LumenApplePlayground/TreeGridParityExample.swift',
      'tree-grid',
      'packages/compose/src/Shared.kt'
    ],
    [
      'android',
      'packages/compose/src/main/kotlin/com/santi020k/lumen/CarouselComponents.kt',
      'carousel',
      'packages/swift/Sources/Shared.swift'
    ]
  ]) {
    const keys = (extra = '', runtime = 'device', appearance = 'light', catalogText = names) =>
      captureKeys(platform, appearance, catalogText, common + extra, runtime)
    const initial = keys()
    assert.equal(initial.size, 3)
    for (const path of [
      other,
      'apps/docs/scripts/sync-native-component-captures.mjs',
      'apps/playground-apple/Sources/LumenWatchPlayground/App.swift',
      'apps/playground-apple/WatchUITests/Navigation.swift',
      'packages/compose/src/test/kotlin/WidgetTest.kt',
      'packages/compose/phone/src/test/kotlin/PhoneTest.kt',
      'tests/visual/components.spec.ts',
      'tests/frameworks/framework-visual-hosts.spec.ts',
      'tests/product-workflows/forms.spec.ts',
      'apps/docs/src/pages/index.astro',
      'docs/playgrounds.md',
      'packages/compose/CHANGELOG.md',
      '.changeset/update.md',
      'README.md',
      image('button'),
      manifest
    ])
      assert.deepEqual(keys(blob(path)), initial, path)
    const changed = next => [...initial].filter(([name, key]) => key !== next.get(name)).map(([name]) => name)
    assert.deepEqual(changed(keys(blob(isolated))), [slug])
    for (const next of [
      keys(blob('tokens/lumen.tokens.json')),
      keys(blob('new-source')),
      keys(
        blob(
          platform === 'apple'
            ? 'apps/playground-apple/UITests/CatalogParityInteractionTests.swift'
            : 'packages/compose/src/androidTest/Navigation.kt'
        )
      ),
      keys(
        blob(
          platform === 'apple'
            ? 'apps/playground-apple/Sources/LumenApplePlayground/App.swift'
            : 'apps/playground-android/app/src/main/App.kt'
        )
      ),
      keys(blob('tests/fixtures/shared.json')),
      keys(blob('tests/visual-extra/check.mjs')),
      keys(blob('scripts/verify-phone-captures.sh')),
      keys('', 'another device'),
      keys('', 'device', 'dark'),
      keys('', 'device', 'light', `${names}Card\n`)
    ])
      assert.deepEqual(changed(next), [...initial.keys()])
    assert.equal(keys(blob('link').replace('100644', '120000')), undefined)
    for (const invalid of ['Button\nbutton\n', '../bad\n', 'None\n', 'All\n', ''])
      assert.equal(keys('', 'device', 'light', invalid), undefined)
  }
})

test('Android cache plans key only documented captures while Apple keeps its previews', () => {
  const tree = `100644 blob ${'a'.repeat(40)}\tpnpm-lock.yaml\0`
  const keyed = (platform, previews) => [...(captureKeys(platform, 'light', catalog, tree, 'device', previews) ?? [])]
  assert.deepEqual(
    keyed('android', ['stat']).map(([slug]) => slug),
    ['button', 'data-table']
  )
  assert.deepEqual(
    keyed('apple', ['stat']).map(([slug]) => slug),
    ['button', 'data-table', 'stat']
  )
  // Excluding a preview leaves every other key unchanged.
  assert.deepEqual(keyed('android', ['stat']), keyed('android', []).slice(0, 2))
  // Catalogs that disagree, or leave nothing to key, fall back to a live run.
  assert.deepEqual(keyed('android', ['unknown']), [])
  assert.deepEqual(keyed('android', ['button', 'data-table', 'stat']), [])
  assert.equal(captureKeys('android', 'light', catalog, tree, 'device', undefined)?.size, 3)
  assert.equal(captureKeys('android', 'light', catalog, tree, 'device', null), undefined)
  assert.deepEqual(previewSlugs(playgroundCatalog), ['stat'])
  for (const invalid of [
    '',
    '{}',
    '{"schemaVersion":1,"categories":{}}',
    '{"schemaVersion":1,"categories":[{"previewIds":"stat"}]}',
    '{"schemaVersion":1,"categories":[{"previewIds":["Stat"]}]}',
    '{"schemaVersion":1,"categories":[{"previewIds":["stat"]},{"previewIds":["stat"]}]}'
  ])
    assert.equal(previewSlugs(invalid), undefined, invalid)
})

test('committed Android cache plans cover exactly the committed Android phone references', () => {
  const previews = previewSlugs(readFileSync(playgroundCatalogPath, 'utf8'))
  assert.ok(previews?.length, 'the playground catalog lists previews')
  const captures = JSON.parse(readFileSync(manifest, 'utf8')).captures
  const devices = { android: 'Android phone emulator', apple: 'iPhone simulator' }
  const phone = platform =>
    captures
      .filter(capture => capture.platform === platform && capture.device === devices[platform])
      .map(capture => capture.slug)
      .sort()
  const tree = `100644 blob ${'a'.repeat(40)}\tpnpm-lock.yaml\0`
  const planned = (platform, path) =>
    [...captureKeys(platform, 'light', readFileSync(path, 'utf8'), tree, 'device', previews).keys()].sort()
  const android = planned('android', catalogPath)
  // Every cached group, checkpoint and missing list draws from these keys, so none can name a
  // capture the Android comparator has no reference for.
  assert.deepEqual(android, phone('android'))
  for (const slug of previews) assert.ok(!android.includes(slug), `Android plan keys preview ${slug}`)
  // Apple compares previews against its own references and keeps them in every plan.
  const apple = planned('apple', 'apps/playground-apple/scripts/component-capture-catalog.generated.txt')
  assert.deepEqual(apple, phone('apple'))
  for (const slug of previews) assert.ok(apple.includes(slug), `Apple plan drops preview ${slug}`)
})

test('only a clean scheduled push at the pushed revision can use device images', async t => {
  const cwd = await mkdtemp(join(tmpdir(), 'lumen-capture-inputs-'))
  t.after(() => rm(cwd, { force: true, recursive: true }))
  const env = { PATH: process.env.PATH, HOME: cwd, QUALITY_HOOK: 'pre-push', LUMEN_SCHEDULED_CAPTURES: '1' }
  const git = (...args) => execFileSync('git', args, { cwd, env, encoding: 'utf8' }).trim()
  git('init', '--quiet', '--initial-branch=topic')
  git('config', 'user.name', 'Capture fixture')
  git('config', 'user.email', 'capture@example.com')
  await mkdir(join(cwd, dirname(catalogPath)), { recursive: true })
  await writeFile(join(cwd, catalogPath), catalog)
  await mkdir(join(cwd, dirname(playgroundCatalogPath)), { recursive: true })
  await writeFile(join(cwd, playgroundCatalogPath), playgroundCatalog)
  git('add', catalogPath, playgroundCatalogPath)
  git('commit', '-qm', 'catalog')
  env.QUALITY_PUSH_BASE = git('rev-parse', 'HEAD')
  await writeFile(join(cwd, 'shared'), 'one')
  git('add', 'shared')
  git('commit', '-qm', 'shared')
  env.QUALITY_PUSH_HEAD = git('rev-parse', 'HEAD')
  const inputs = (changes = {}, runtime = () => ['device']) =>
    captureInputs('android', 'light', { cwd, env: { ...env, ...changes }, runtime })
  assert.equal(inputs().head, env.QUALITY_PUSH_HEAD)
  assert.deepEqual([...inputs().keys.keys()], ['button', 'data-table'])
  const creation = {
    QUALITY_PUSH_HEAD: undefined,
    QUALITY_PUSH_BASE: undefined,
    LUMEN_CAPTURE_TARGET: 'refs/heads/release',
    LUMEN_CAPTURE_CREATE_HEAD: env.QUALITY_PUSH_HEAD
  }
  const first = inputs(creation)
  assert.equal(first.head, env.QUALITY_PUSH_HEAD)
  assert.deepEqual(inputs(creation), first)
  assert.notDeepEqual(inputs({ ...creation, LUMEN_CAPTURE_TARGET: 'refs/heads/other' }).keys, first.keys)
  assert.equal(inputs({ ...creation, LUMEN_CAPTURE_CREATE_HEAD: env.QUALITY_PUSH_BASE }), undefined)
  assert.equal(inputs({ ...creation, LUMEN_CAPTURE_TARGET: '' }), undefined)
  assert.equal(inputs({ ...creation, LUMEN_CAPTURE_CREATE_HEAD: '' }), undefined)
  for (const changes of [
    { QUALITY_HOOK: '' },
    { LUMEN_SCHEDULED_CAPTURES: '' },
    { GITHUB_ACTIONS: 'true' },
    { QUALITY_PUSH_HEAD: env.QUALITY_PUSH_BASE },
    { QUALITY_PUSH_BASE: '0'.repeat(40) },
    { LUMEN_CAPTURE_COMPONENTS: 'button' },
    { LUMEN_CAPTURE_SETTLE_SECONDS: '0' }
  ])
    assert.equal(inputs(changes), undefined)
  assert.equal(
    inputs({}, () => undefined),
    undefined
  )
  await writeFile(join(cwd, 'untracked'), 'extra')
  assert.equal(inputs(), undefined)
  assert.equal(inputs(creation), undefined)
  await rm(join(cwd, 'untracked'))
  await writeFile(join(cwd, 'shared'), 'two')
  assert.equal(inputs(), undefined)
  git('update-index', '--assume-unchanged', 'shared')
  assert.equal(inputs(), undefined)
  git('update-index', '--no-assume-unchanged', 'shared')
  await writeFile(join(cwd, 'shared'), 'one')
  assert.ok(inputs())
  // An unreadable playground catalog cannot prove which captures have references.
  git('rm', '-q', playgroundCatalogPath)
  git('commit', '-qm', 'drop playground catalog')
  assert.equal(inputs({ QUALITY_PUSH_HEAD: git('rev-parse', 'HEAD') }), undefined)
})

// The fixtures stand in for Xcode, simctl, the SDK and adb. Nothing boots or captures.
const launchScript = platform => readFileSync(new URL(`./pre-push-${platform}.sh`, import.meta.url), 'utf8')
const developer = '/Applications/Xcode.app/Contents/Developer'
const iosRuntime = 'com.apple.CoreSimulator.SimRuntime.iOS-27-2'
const phone = 'com.apple.CoreSimulator.SimDeviceType.iPhone-18-Pro-Max'
const appleProducts = 'apps/playground-apple/.build/pre-push/Build/Products'
const sdk = '/fixture/android-sdk'
const jdk = '/fixture/jdk'
const fingerprint = 'google/sdk/emulator:15/build/1:user/release-keys'

const fakeTools = ({
  script = launchScript,
  stable = developer,
  selected = iosRuntime,
  booted = iosRuntime,
  model = phone,
  image = fingerprint,
  device = fingerprint,
  size = 'Physical size: 448x997',
  density = 'Physical density: 160'
} = {}) => ({
  xcode: () => stable,
  read: path => {
    for (const platform of ['apple', 'android'])
      if (path.endsWith(`/scripts/pre-push-${platform}.sh`)) return script(platform)
    if (path.startsWith(`${sdk}/`) && path.endsWith('/build.prop'))
      return `ro.product.system.name=sdk\nro.system.build.fingerprint=${image}\n`
    if (path.startsWith(`${sdk}/`) && path.endsWith('/source.properties')) return `Pkg.Revision=35.1\n# ${path}\n`
    throw new Error(`unexpected read ${path}`)
  },
  run: (file, args) => {
    const call = [file, ...args].join(' ')
    if (call === 'xcodebuild -version') return 'Xcode 27.2\nBuild version 27B42\n'
    if (call === 'xcrun simctl list runtimes available --json')
      return JSON.stringify({
        runtimes: [
          { identifier: iosRuntime, buildversion: '24C5' },
          { identifier: 'com.apple.CoreSimulator.SimRuntime.iOS-27-1', buildversion: '24B3' }
        ]
      })
    if (call === 'xcrun simctl list devices available --json')
      return JSON.stringify({ devices: { [booted]: [{ udid: 'FIXTURE-UDID', deviceTypeIdentifier: model }] } })
    if (
      file === process.execPath &&
      args[0].endsWith('/scripts/apple-toolchain.mjs') &&
      args.slice(1).join(' ') === 'runtime iOS'
    )
      return `${selected}\n`
    if (file === join(jdk, 'bin', 'java') && call.endsWith(' --version')) return 'openjdk 21.0.5 2024-10-15\n'
    const adb = `${join(sdk, 'platform-tools', 'adb')} shell `
    if (call === `${adb}getprop ro.build.fingerprint`) return `${device}\n`
    if (call === `${adb}wm size`) return `${size}\n`
    if (call === `${adb}wm density`) return `${density}\n`
    throw new Error(`unexpected command ${call}`)
  }
})

async function captureFixture(t) {
  const cwd = await mkdtemp(join(tmpdir(), 'lumen-capture-inputs-'))
  t.after(() => rm(cwd, { force: true, recursive: true }))
  const env = {
    PATH: [join(cwd, 'node_modules', '.bin'), process.env.PATH].join(delimiter),
    HOME: cwd,
    QUALITY_HOOK: 'pre-push',
    LUMEN_SCHEDULED_CAPTURES: '1',
    LUMEN_NATIVE_SETUP_READY: '1',
    CI: 'true',
    DEVELOPER_DIR: developer,
    ANDROID_HOME: sdk,
    ANDROID_SDK_ROOT: sdk,
    JAVA_HOME: jdk
  }
  const git = (...args) => execFileSync('git', args, { cwd, env, encoding: 'utf8' }).trim()
  git('init', '--quiet', '--initial-branch=topic')
  git('config', 'user.name', 'Capture fixture')
  git('config', 'user.email', 'capture@example.com')
  for (const [path, text] of [
    [catalogPath, catalog],
    ['apps/playground-apple/scripts/component-capture-catalog.generated.txt', catalog],
    [playgroundCatalogPath, playgroundCatalog]
  ]) {
    await mkdir(join(cwd, dirname(path)), { recursive: true })
    await writeFile(join(cwd, path), text)
  }
  git('add', '-A')
  git('commit', '-qm', 'catalogs')
  env.QUALITY_PUSH_BASE = git('rev-parse', 'HEAD')
  await writeFile(join(cwd, 'shared'), 'one')
  git('add', 'shared')
  git('commit', '-qm', 'shared')
  env.QUALITY_PUSH_HEAD = git('rev-parse', 'HEAD')
  return { cwd, env }
}

const liveDevice = (platform, cwd) =>
  platform === 'apple'
    ? { LUMEN_CAPTURE_PRODUCTS: join(cwd, appleProducts), LUMEN_SIMULATOR_UDID: 'FIXTURE-UDID' }
    : { ANDROID_SERIAL: 'emulator-5678' }

const keysOf = inputs => inputs && [...inputs.keys]

test('pre-boot keys equal the live keys of the device the launch scripts dictate', async t => {
  const first = await captureFixture(t)
  const second = await captureFixture(t)
  for (const platform of ['apple', 'android']) {
    const live = ({ cwd, env } = first, options = {}, changes = {}) =>
      keysOf(
        captureInputs(platform, 'light', {
          cwd,
          env: { ...env, ...liveDevice(platform, cwd), ...changes },
          runtime: (name, folder, values) => deviceRuntime(name, folder, values, fakeTools(options))
        })
      )
    const beforeBoot = ({ cwd, env } = first, options = {}, changes = {}) =>
      keysOf(
        beforeBootInputs(platform, 'light', {
          cwd,
          env: { ...env, ...changes },
          runtime: (name, folder, values) => beforeBootRuntime(name, folder, values, fakeTools(options))
        })
      )
    const expected = beforeBoot()
    assert.equal(expected.length, platform === 'apple' ? 3 : 2, platform)
    assert.deepEqual(live(), expected, platform)
    // Another task worktree of the same tree, with its own bin folder and product path.
    assert.deepEqual(beforeBoot(second), expected, platform)
    assert.deepEqual(live(second), expected, platform)
    assert.notDeepEqual(
      beforeBoot(first, {}, { PATH: `/elsewhere/node_modules/.bin${delimiter}${process.env.PATH}` }),
      expected
    )
    assert.notDeepEqual(beforeBoot(first, {}, { LUMEN_CAPTURE_EXTRA: '1' }), expected)
    assert.notDeepEqual(
      keysOf(
        beforeBootInputs(platform, 'dark', {
          cwd: first.cwd,
          env: first.env,
          runtime: (...args) => beforeBootRuntime(...args, fakeTools())
        })
      ),
      expected
    )
    for (const changes of [
      { QUALITY_HOOK: '' },
      { GITHUB_ACTIONS: 'true' },
      { CI_XCODE_CLOUD: '1' },
      { LUMEN_CAPTURE_COMPONENTS: 'button' },
      { LUMEN_CAPTURE_SETTLE_SECONDS: '0' },
      { XCODE_XCCONFIG_FILE: '/tmp/override.config' }
    ])
      assert.equal(beforeBoot(first, {}, changes), undefined, JSON.stringify(changes))
    // A launch script that no longer creates the dictated device cannot predict it.
    const edited = name => launchScript(name).replace('iPhone-18-Pro-Max', 'iPhone-18').replace('448', '480')
    assert.equal(beforeBoot(first, { script: edited }), undefined, platform)
  }
})

test('a booted iPhone runtime or model that differs from the prediction changes every key', async t => {
  const fixture = await captureFixture(t)
  const keys = (inputs, runtime, options, changes = {}) =>
    keysOf(
      inputs('apple', 'light', {
        cwd: fixture.cwd,
        env: { ...fixture.env, ...changes },
        runtime: (name, folder, values) => runtime(name, folder, values, fakeTools(options))
      })
    )
  const device = liveDevice('apple', fixture.cwd)
  const expected = keys(beforeBootInputs, beforeBootRuntime, {})
  const differs = actual =>
    assert.ok(actual.every(([slug, key], index) => slug === expected[index][0] && key !== expected[index][1]))
  differs(keys(captureInputs, deviceRuntime, { booted: 'com.apple.CoreSimulator.SimRuntime.iOS-27-1' }, device))
  differs(
    keys(captureInputs, deviceRuntime, { model: 'com.apple.CoreSimulator.SimDeviceType.iPad-Air-11-inch-M4' }, device)
  )
  differs(keys(beforeBootInputs, beforeBootRuntime, { selected: 'com.apple.CoreSimulator.SimRuntime.iOS-27-1' }))
  // Products outside the standard folder stay keyed by their absolute path.
  differs(keys(captureInputs, deviceRuntime, {}, { ...device, LUMEN_CAPTURE_PRODUCTS: '/tmp/Products' }))
  assert.equal(keys(beforeBootInputs, beforeBootRuntime, {}, { LUMEN_CAPTURE_PRODUCTS: '/tmp/Products' }), undefined)
  assert.deepEqual(
    keys(beforeBootInputs, beforeBootRuntime, {}, { LUMEN_CAPTURE_PRODUCTS: device.LUMEN_CAPTURE_PRODUCTS }),
    expected
  )
  // Unstable or unknown toolchains and runtimes never produce keys.
  assert.equal(
    keys(beforeBootInputs, beforeBootRuntime, { stable: '/Applications/Xcode-beta.app/Contents/Developer' }),
    undefined
  )
  assert.equal(
    keys(captureInputs, deviceRuntime, { stable: '/Applications/Xcode-beta.app/Contents/Developer' }, device),
    undefined
  )
  assert.equal(
    keys(beforeBootInputs, beforeBootRuntime, { selected: 'com.apple.CoreSimulator.SimRuntime.iOS-26-0' }),
    undefined
  )
  assert.equal(keys(beforeBootInputs, beforeBootRuntime, { selected: '' }), undefined)
  assert.equal(keys(captureInputs, deviceRuntime, {}, { ...device, LUMEN_SIMULATOR_UDID: 'OTHER' }), undefined)
})

test('an Android emulator that differs from its system image or display changes every key', async t => {
  const fixture = await captureFixture(t)
  const keys = (inputs, runtime, options, changes = {}) =>
    keysOf(
      inputs('android', 'light', {
        cwd: fixture.cwd,
        env: { ...fixture.env, ...changes },
        runtime: (name, folder, values) => runtime(name, folder, values, fakeTools(options))
      })
    )
  const device = liveDevice('android', fixture.cwd)
  const expected = keys(beforeBootInputs, beforeBootRuntime, {})
  const differs = actual =>
    assert.ok(actual.every(([slug, key], index) => slug === expected[index][0] && key !== expected[index][1]))
  for (const options of [
    { device: `${fingerprint}-other` },
    { size: 'Physical size: 1080x2400' },
    { size: 'Physical size: 448x997\nOverride size: 480x997' },
    { density: 'Physical density: 420' }
  ])
    differs(keys(captureInputs, deviceRuntime, options, device))
  // A new system image changes both predictions alike, so old entries stop matching.
  differs(keys(beforeBootInputs, beforeBootRuntime, { image: `${fingerprint}-next`, device: `${fingerprint}-next` }))
  assert.equal(keys(captureInputs, deviceRuntime, {}, {}), undefined)
  assert.equal(keys(beforeBootInputs, beforeBootRuntime, { image: '' }), undefined)
  assert.equal(keys(beforeBootInputs, beforeBootRuntime, {}, { ANDROID_SDK_ROOT: '/other/sdk' }), undefined)
  assert.equal(keys(beforeBootInputs, beforeBootRuntime, {}, { JAVA_HOME: '' }), undefined)
})
