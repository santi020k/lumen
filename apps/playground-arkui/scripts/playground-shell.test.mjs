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

const localeEntries = (source, name) => {
  const entries = new Map()

  for (const line of block(source, `const ${name}: PlaygroundCopy = {`).split('\n')) {
    const match = /^ {2}(\w+): '([^']*)',?$/u.exec(line)

    if (match) {
      assert.equal(entries.has(match[1]), false, `${name} repeats ${match[1]}`)
      entries.set(match[1], match[2])
    }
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

test('English and Spanish define every copy key with matching placeholders', async () => {
  const source = await read('playground/PlaygroundCopy.ets')
  const keys = block(source, 'export interface PlaygroundCopy {')
    .split('\n')
    .map(line => /^ {2}(\w+): string$/u.exec(line)?.[1])
    .filter(Boolean)
  const english = localeEntries(source, 'english')
  const spanish = localeEntries(source, 'spanish')

  assert.ok(keys.length > 100)
  assert.deepEqual([...english.keys()].sort(), [...keys].sort())
  assert.deepEqual([...spanish.keys()].sort(), [...keys].sort())

  for (const key of keys) {
    assert.notEqual(english.get(key).trim(), '', `empty English ${key}`)
    assert.notEqual(spanish.get(key).trim(), '', `empty Spanish ${key}`)
    assert.equal(english.get(key).includes('{value}'), spanish.get(key).includes('{value}'), `placeholder in ${key}`)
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
