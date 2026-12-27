import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

// The ArkTS shell can't run under Node, so these checks read its source contracts.

const ets = fileURLToPath(new URL('../harmony/entry/src/main/ets/', import.meta.url))
const shell = join(ets, 'playground')
const read = path => readFile(join(ets, path), 'utf8')

const block = (source, opening) => {
  const start = source.indexOf(opening)

  assert.notEqual(start, -1, `missing ${opening}`)

  const end = source.indexOf('\n}', start)

  return source.slice(start + opening.length, end)
}

const localeEntries = async path => {
  const entries = new Map()

  for (const { name, value } of JSON.parse(await read(path)).string) {
    assert.equal(entries.has(name), false, `${path} repeats ${name}`)
    assert.ok(value.trim(), `empty ${name} in ${path}`)
    entries.set(name, value)
  }

  return entries
}

const staticStrings = (source, className) => {
  const values = new Map()

  for (const line of block(source, `export class ${className} {`).split('\n')) {
    const match = /static readonly (\w+): string = '([^']+)'/u.exec(line)

    if (match) values.set(match[1], match[2])
  }

  return values
}

test('every language defines all copy keys with matching placeholders', async () => {
  const source = await read('playground/PlaygroundCopy.ets')
  const keys = block(source, 'export interface PlaygroundCopy {')
    .split('\n')
    .map(line => /^ {2}(\w+): string$/u.exec(line)?.[1])
    .filter(Boolean)
    .sort()
  const strings = locale => localeEntries(`../resources/${locale}/element/string.json`)
  const english = await strings('base')

  assert.ok(keys.length > 100)
  assert.deepEqual([...english.keys()].sort(), keys)
  for (const key of keys) assert.ok(source.includes(`${key}: t($r('app.string.${key}'))`), key)

  for (const locale of ['en_US', 'es_ES', 'zh_CN']) {
    const entries = await strings(locale)

    assert.deepEqual([...entries.keys()].sort(), keys)
    for (const key of keys) {
      assert.equal(entries.get(key).split('{value}').length, english.get(key).split('{value}').length, key)
    }
    if (locale === 'en_US') assert.deepEqual(entries, english)
    if (locale === 'zh_CN') assert.match(entries.get('settingsTitle'), /\p{Script=Han}/u)
  }

  assert.equal(english.get('appName'), 'Lumen')
  assert.equal(english.get('releaseMark'), '7.2')
  assert.equal(english.get('studiosTitle'), 'Studios')

  for (const [key, title] of [
    ['dotsTitle', 'Dots'],
    ['motionTitle', 'Motion'],
    ['photosTitle', 'Photos'],
    ['dataTitle', 'Data'],
    ['appearanceTitle', 'Appearance']
  ]) {
    assert.equal(english.get(key), title)
  }
})

test('every route has a title and a page, and Home opens all five studios', async () => {
  const routes = staticStrings(await read('playground/PlaygroundState.ets'), 'PlaygroundRoutes')
  const destination = await read('playground/PlaygroundDestination.ets')
  const home = await read('playground/HomePage.ets')

  assert.equal(routes.size, 9)

  for (const name of routes.keys()) {
    const check = `PlaygroundRoutes.${name})`

    assert.ok(destination.split(check).length - 1 >= 2 || name === 'verification', `route ${name} is not handled`)
  }

  for (const name of ['dots', 'motion', 'photos', 'data', 'appearance']) {
    assert.match(home, new RegExp(`route: PlaygroundRoutes\\.${name},`, 'u'))
  }
})

test('storage decorators use only the declared keys', async () => {
  const keys = new Set(staticStrings(await read('playground/PlaygroundState.ets'), 'PlaygroundKeys').values())
  const files = (await readdir(shell)).filter(name => name.endsWith('.ets')).map(name => `playground/${name}`)
  const used = new Set()

  for (const path of [...files, 'pages/Index.ets']) {
    const source = await read(path)

    for (const match of source.matchAll(/@(?:StorageProp|StorageLink|Provide|Consume)\('(\w+)'\)/gu)) {
      if (match[1] !== 'lumenTheme') used.add(match[1])
    }
    for (const match of source.matchAll(/persistProp<string>\('(\w+)'/gu)) used.add(match[1])
  }

  assert.ok(used.size > 5)
  for (const key of used) assert.ok(keys.has(key), `${key} is not a PlaygroundKeys value`)
})

test('curated and linked components exist in the generated catalog', async () => {
  const catalog = await read('examples/ArkUICatalog.ets')
  const ids = new Set([...catalog.matchAll(/\{ value: '([\w-]+)', label: '\w+' \}/gu)].map(match => match[1]))
  const state = await read('playground/PlaygroundState.ets')
  const curated = /newIn72: string\[\] = \[([^\]]*)\]/u.exec(state)[1].match(/[\w-]+/gu)
  const linked = []

  for (const name of ['PhotosStudio.ets', 'DataStudio.ets']) {
    const source = await read(`playground/${name}`)

    for (const match of source.matchAll(/openComponent\(this\.stack, '([\w-]+)'\)/gu)) linked.push(match[1])
  }

  assert.ok(ids.size > 100)
  assert.deepEqual(curated, ['floating-badge', 'steps', 'change-summary'])
  for (const id of [...curated, ...linked]) assert.ok(ids.has(id), `${id} is not a catalog example`)
  assert.match(state, /arkuiCatalogOptions\.map/u)
})

test('keeps the single Index entry route and uses only the public Lumen package', async () => {
  const pages = JSON.parse(await read('../resources/base/profile/main_pages.json'))
  const files = (await readdir(shell)).map(name => `playground/${name}`)

  assert.deepEqual(pages.src, ['pages/Index'])

  for (const path of files) {
    const source = await read(path)

    assert.doesNotMatch(source, /@Entry/u, `${path} must not declare another entry`)
    assert.doesNotMatch(source, /@santi020k\/lumen-arkui\//u, `${path} reaches into package internals`)
  }

  const index = await read('pages/Index.ets')

  assert.match(index, /@Entry/u)
  assert.match(index, /namedTheme: LumenNamedThemes\.Dots/u)
  assert.match(index, /\.navDestination\(this\.destination\)/u)
})

test('launcher names match the offline AppGallery listings and project versions agree', async () => {
  const harmony = '../../../..'
  const listings = JSON.parse(await read(`${harmony}/../Store/listing.json`))
  const app = JSON.parse((await read(`${harmony}/AppScope/app.json5`)).split('\n').slice(1).join('\n')).app

  for (const path of ['oh-package.json5', 'entry/oh-package.json5']) {
    assert.equal(JSON.parse(await read(`${harmony}/${path}`)).version, app.versionName)
  }

  for (const [locale, folder] of [
    ['en-US', 'base'],
    ['es-ES', 'es'],
    ['zh-CN', 'zh']
  ]) {
    const entries = await localeEntries(`${harmony}/AppScope/resources/${folder}/element/string.json`)

    assert.equal(entries.get('app_name'), listings[locale].name)
    assert.ok(entries.get('playground_description'))
  }

  assert.doesNotMatch(await read('../module.json5'), /requestPermissions/u)
})

test('the Chinese search labels and offline examples cover the same components', async () => {
  const catalog = await read('examples/ArkUICatalog.ets')
  const labels = [...catalog.matchAll(/label: '(\w+)'/gu)].map(match => match[1])
  const chinese = JSON.parse(await read('../resources/rawfile/catalog-zh.json'))
  const files = new Set(await readdir(join(ets, 'examples')))

  assert.deepEqual(Object.keys(chinese).sort(), labels.sort())
  for (const label of labels) {
    assert.match(chinese[label], /\p{Script=Han}/u)
    assert.ok(files.has(`ArkUI${label}Example.ets`))
  }
  assert.doesNotMatch(catalog, /LumenPicker\(\{ label: 'Component example'/u)
  assert.match(await read('playground/CatalogPages.ets'), /ExampleSource\(\{ componentId: this.componentId \}\)/u)
})

test('keeps translations outside the ArkTS shell and diagnostics out of release settings', async () => {
  for (const file of await readdir(shell)) {
    assert.doesNotMatch(await read(`playground/${file}`), /\p{Script=Han}/u, file)
  }

  const settings = await read('playground/SettingsPage.ets')

  assert.match(settings, /languageChinese/u)
  assert.match(settings, /applicationInfo\.debug/u)
  assert.match(settings, /PlaygroundLinks\(\)/u)
})
