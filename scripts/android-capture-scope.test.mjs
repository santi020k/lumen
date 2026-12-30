import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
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
import { selectLocalCaptures } from './local-capture-scope.mjs'

const catalog = 'Button\nData table\nStat\n'
const image = slug => `apps/docs/public/native-components/android/${slug}.webp`
const entry = (slug, width = 900, platform = 'android') => ({ platform, slug, width })
const before = { version: 1, captures: [entry('button'), entry('data-table'), entry('button', 900, 'apple')] }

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
