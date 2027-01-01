import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, readFile, rm, stat, symlink, utimes, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

import sharp from 'sharp'
import { expect, test } from 'vitest'

const execute = promisify(execFile)
const digest = (contents: Buffer): string => createHash('sha256').update(contents).digest('hex')
const nativeComponentsFixture = [
  "import { readFileSync } from 'node:fs'",
  '',
  "const components = JSON.parse(readFileSync(new URL('./native-components.json', import.meta.url), 'utf8'))",
  '',
  "export const getNativeComponentsForPlatform = (platform: string) => (platform === 'apple' ? components : [])",
  ''
].join('\n')

// The script derives playground-only previews from the canonical catalog and Apple capture list.
const writePlaygroundCatalogs = async (
  root: string,
  previewIds: readonly string[] = [],
  appleCaptures: readonly string[] = []
): Promise<void> => {
  const catalog = join(root, 'registry/native-playground-catalog.json')
  const captures = join(root, 'apps/playground-apple/scripts/component-capture-catalog.generated.txt')
  await mkdir(dirname(catalog), { recursive: true })
  await mkdir(dirname(captures), { recursive: true })
  await writeFile(
    catalog,
    JSON.stringify({ schemaVersion: 1, categories: [{ id: 'data', componentIds: [], previewIds }] })
  )
  await writeFile(captures, appleCaptures.map(name => `${name}\n`).join(''))
}

test('widget sync requires every WidgetKit host capture instead of standalone previews', async () => {
  const slugs = ['widget-badge', 'widget-compact-stat', 'widget-icon', 'widget-text']
  const root = await mkdtemp(join(tmpdir(), 'lumen-widget-host-'))
  const docs = join(root, 'apps/docs')
  const script = join(docs, 'scripts/sync-native-component-captures.mjs')
  const manifest = join(docs, 'src/data/native-component-captures.json')
  const previewDirectory = join(root, 'apps/playground-apple/Screenshots/widgets')
  const hostDirectory = join(root, 'apps/playground-apple/Screenshots/widget-host')

  try {
    for (const directory of [dirname(script), dirname(manifest), previewDirectory, hostDirectory]) {
      await mkdir(directory, { recursive: true })
    }
    await writeFile(
      script,
      await readFile(new URL('../../scripts/sync-native-component-captures.mjs', import.meta.url))
    )
    await symlink(fileURLToPath(new URL('../../node_modules', import.meta.url)), join(docs, 'node_modules'), 'dir')
    await writePlaygroundCatalogs(root)
    // The fixture module is fixed code; the component list it returns is data in a JSON file.
    await writeFile(
      join(dirname(manifest), 'native-components.json'),
      JSON.stringify(slugs.map(slug => ({ name: 'Widget', slug })))
    )
    await writeFile(join(dirname(manifest), 'native-components.ts'), nativeComponentsFixture)
    await writeFile(manifest, JSON.stringify({ schemaVersion: 1, captures: [] }))
    const preview = await sharp({ create: { width: 40, height: 20, channels: 3, background: '#ffffff' } })
      .png()
      .toBuffer()
    for (const slug of slugs) await writeFile(join(previewDirectory, `${slug}.png`), preview)
    const arguments_ = [script, '--platform=apple', `--components=${slugs.join(',')}`]
    const missing = execute(process.execPath, arguments_)
    await expect(missing).rejects.toThrow('Native component capture coverage is incomplete')
    for (const slug of slugs) await expect(missing).rejects.toThrow(`widget-host/${slug}.png`)

    const host = await sharp({ create: { width: 80, height: 40, channels: 3, background: '#223344' } })
      .png()
      .toBuffer()
    for (const slug of slugs) await writeFile(join(hostDirectory, `${slug}.png`), host)
    await execute(process.execPath, arguments_)
    const updated: unknown = JSON.parse(await readFile(manifest, 'utf8'))
    expect(updated).toMatchObject({
      captures: slugs.map(slug => ({ slug, device: 'iPhone simulator (WidgetKit Home Screen)', width: 80, height: 40 }))
    })
    for (const slug of slugs) expect(await readFile(join(previewDirectory, `${slug}.png`))).toEqual(preview)
  } finally {
    await rm(root, { force: true, recursive: true })
  }
})

test('Apple playground previews sync, check, and compare both modes without documentation pages', {
  timeout: 30_000
}, async () => {
  const root = await mkdtemp(join(tmpdir(), 'lumen-playground-preview-'))
  const docs = join(root, 'apps/docs')
  const script = join(docs, 'scripts/sync-native-component-captures.mjs')
  const manifest = join(docs, 'src/data/native-component-captures.json')
  const sourceDirectory = join(root, 'apps/playground-apple/Screenshots')
  const png = (background: string): Promise<Buffer> =>
    sharp({ create: { width: 60, height: 90, channels: 3, background } })
      .png()
      .toBuffer()

  try {
    for (const directory of [dirname(script), dirname(manifest), join(sourceDirectory, 'dark')]) {
      await mkdir(directory, { recursive: true })
    }
    await writeFile(
      script,
      await readFile(new URL('../../scripts/sync-native-component-captures.mjs', import.meta.url))
    )
    await symlink(fileURLToPath(new URL('../../node_modules', import.meta.url)), join(docs, 'node_modules'), 'dir')
    await writePlaygroundCatalogs(root, ['waffle-chart', 'treemap'], ['Stat', 'Waffle chart', 'Treemap'])
    await writeFile(join(dirname(manifest), 'native-components.json'), '[]')
    await writeFile(join(dirname(manifest), 'native-components.ts'), nativeComponentsFixture)
    await writeFile(manifest, JSON.stringify({ schemaVersion: 1, captures: [] }))
    const sources = new Map([
      ['waffle-chart.png', '#ffffff'],
      ['treemap.png', '#ddeeff'],
      ['dark/waffle-chart.png', '#111111'],
      ['dark/treemap.png', '#112233']
    ])
    for (const [path, background] of sources) await writeFile(join(sourceDirectory, path), await png(background))

    const selection = '--components=waffle-chart,treemap'
    await execute(process.execPath, [script, '--platform=apple', selection])
    const synced: unknown = JSON.parse(await readFile(manifest, 'utf8'))
    expect(synced).toMatchObject({
      captures: [
        { slug: 'treemap', dark: { src: '/native-components/apple/treemap-dark.webp' } },
        {
          alt: 'Waffle chart rendered in the iPhone simulator Lumen playground',
          device: 'iPhone simulator',
          slug: 'waffle-chart',
          src: '/native-components/apple/waffle-chart.webp',
          dark: { src: '/native-components/apple/waffle-chart-dark.webp' }
        }
      ]
    })

    expect((await execute(process.execPath, [script, '--check'])).stdout).toContain('Checked 2')
    const compare = [script, '--compare', '--platform=apple', '--source=default', '--tolerance=0.12', selection]
    expect((await execute(process.execPath, compare)).stdout).toContain('Compared 2')
    expect((await execute(process.execPath, [...compare, '--compare-dark'])).stdout).toContain('Compared 2')
    // A small change passes the pixel comparison but must still fail exact comparison.
    await writeFile(join(sourceDirectory, 'waffle-chart.png'), await png('#eeeeee'))
    expect((await execute(process.execPath, compare)).stdout).toContain('Compared 2')
    await expect(
      execute(
        process.execPath,
        compare.filter(arg => !arg.startsWith('--tolerance='))
      )
    ).rejects.toThrow('Native capture changed: apple:waffle-chart')
    await writeFile(join(sourceDirectory, 'waffle-chart.png'), await png('#ffffff'))
    await writeFile(join(sourceDirectory, 'dark/treemap.png'), await png('#ffffff'))
    const failures = join(root, 'mismatches')
    const options = { env: { ...process.env, LUMEN_CAPTURE_FAILURES: failures } }
    await expect(execute(process.execPath, [...compare, '--compare-dark'], options)).rejects.toThrow('beyond tolerance')
    expect(await readFile(failures, 'utf8')).toBe('treemap\n')
    const diff = sharp(join(sourceDirectory, 'dark/differences/treemap-diff.png'))
    expect(await diff.metadata()).toMatchObject({ width: 360, height: 800, channels: 4 })
    await rm(failures)
    await writeFile(join(sourceDirectory, 'dark/waffle-chart.png'), await png('#eeeeee'))
    await expect(execute(process.execPath, [...compare, '--compare-dark'], options)).rejects.toThrow('beyond tolerance')
    expect((await readFile(failures, 'utf8')).trim().split('\n').sort()).toEqual(['treemap', 'waffle-chart'])
    await rm(failures)
    await rm(join(sourceDirectory, 'treemap.png'))
    await expect(execute(process.execPath, compare, options)).rejects.toThrow('coverage is incomplete')
    await expect(stat(failures)).rejects.toMatchObject({ code: 'ENOENT' })

    // Previews join the distinctness check, so a duplicated gallery frame cannot pass as a reference.
    await writeFile(join(sourceDirectory, 'treemap.png'), await png('#ffffff'))
    await execute(process.execPath, [script, '--platform=apple', '--components=treemap'])
    await expect(execute(process.execPath, [script, '--check'])).rejects.toThrow('must be visually distinct')

    await writeFile(manifest, JSON.stringify({ schemaVersion: 1, captures: [] }))
    await expect(execute(process.execPath, [script, '--check'])).rejects.toThrow('does not match')
    await expect(execute(process.execPath, [...compare.slice(0, -1), '--components=slope-chart'])).rejects.toThrow(
      'Unknown native component slug: slope-chart'
    )
    await writePlaygroundCatalogs(root, ['waffle-chart', 'treemap'], ['Stat', 'Waffle chart'])
    await expect(execute(process.execPath, compare)).rejects.toThrow('missing playground previews: treemap')
  } finally {
    await rm(root, { force: true, recursive: true })
  }
})

test.each([
  { name: 'focused', arguments: ['--platform=android', '--components=stat'] },
  { name: 'full', arguments: [] }
])(
  '$name light sync preserves a committed dark capture until a new dark PNG exists',
  { timeout: 30_000 },
  async fixture => {
    // Each case runs seven clean Node processes to exercise on-disk cache and comparison behavior.
    const root = await mkdtemp(join(tmpdir(), 'lumen-light-capture-'))
    const docs = join(root, 'apps/docs')
    const script = join(docs, 'scripts/sync-native-component-captures.mjs')
    const manifest = join(docs, 'src/data/native-component-captures.json')
    const publicDirectory = join(docs, 'public/native-components/android')
    const sourceDirectory = join(root, 'apps/playground-android/build/screenshots/phone')
    const darkPath = join(publicDirectory, 'stat-dark.webp')

    try {
      for (const directory of [dirname(script), dirname(manifest), publicDirectory, sourceDirectory]) {
        await mkdir(directory, { recursive: true })
      }
      await writeFile(
        script,
        await readFile(new URL('../../scripts/sync-native-component-captures.mjs', import.meta.url))
      )
      await symlink(fileURLToPath(new URL('../../node_modules', import.meta.url)), join(docs, 'node_modules'), 'dir')
      await writePlaygroundCatalogs(root)
      await writeFile(
        join(dirname(manifest), 'native-components.ts'),
        "export const getNativeComponentsForPlatform = (platform: string) => platform === 'android' ? [{ name: 'Stat', slug: 'stat' }] : []\n"
      )

      const previousLight = await sharp({ create: { width: 40, height: 60, channels: 3, background: '#ffffff' } })
        .webp()
        .toBuffer()
      const previousDark = await sharp({ create: { width: 40, height: 60, channels: 3, background: '#223344' } })
        .webp()
        .toBuffer()
      const capture = {
        alt: 'Stat rendered in the Android phone emulator Lumen playground',
        device: 'Android phone emulator',
        height: 60,
        platform: 'android',
        sha256: digest(previousLight),
        slug: 'stat',
        src: '/native-components/android/stat.webp',
        width: 40,
        dark: {
          src: '/native-components/android/stat-dark.webp',
          sha256: digest(previousDark),
          width: 40,
          height: 60
        }
      }
      await writeFile(join(publicDirectory, 'stat.webp'), previousLight)
      await writeFile(darkPath, previousDark)
      await utimes(darkPath, 0, 0)
      await writeFile(join(publicDirectory, 'unreferenced.webp'), previousLight)
      await writeFile(manifest, JSON.stringify({ schemaVersion: 1, captures: [capture] }))
      await sharp({ create: { width: 48, height: 72, channels: 3, background: '#eeffee' } })
        .png()
        .toFile(join(sourceDirectory, 'stat.png'))

      await execute(process.execPath, [script, ...fixture.arguments])
      const light = await readFile(join(publicDirectory, 'stat.webp'))
      const refreshed = { ...capture, sha256: digest(light), width: 48, height: 72 }
      const updated: unknown = JSON.parse(await readFile(manifest, 'utf8'))
      expect(updated).toEqual({ schemaVersion: 1, captures: [refreshed] })
      expect(await readFile(darkPath)).toEqual(previousDark)
      expect((await stat(darkPath)).mtimeMs).toBe(0)
      await expect(readFile(join(publicDirectory, 'unreferenced.webp'))).rejects.toMatchObject({ code: 'ENOENT' })

      await mkdir(join(sourceDirectory, 'dark'))
      await sharp({ create: { width: 48, height: 72, channels: 3, background: '#111111' } })
        .png()
        .toFile(join(sourceDirectory, 'dark/stat.png'))
      await execute(process.execPath, [script, ...fixture.arguments])
      const dark = await readFile(darkPath)
      const updatedDark: unknown = JSON.parse(await readFile(manifest, 'utf8'))
      expect(updatedDark).toEqual({
        schemaVersion: 1,
        captures: [{ ...refreshed, dark: { ...capture.dark, sha256: digest(dark), width: 48, height: 72 } }]
      })
      expect(dark).not.toEqual(previousDark)
      await utimes(darkPath, 0, 0)
      await execute(process.execPath, [script, ...fixture.arguments])
      expect((await stat(darkPath)).mtimeMs).toBe(0)
      await writeFile(darkPath, previousDark)
      await execute(process.execPath, [script, ...fixture.arguments])
      expect(await readFile(darkPath)).toEqual(dark)
      const compare = [script, '--compare', '--compare-dark', '--platform=android', '--source=default', '--tolerance=0']
      expect((await execute(process.execPath, compare)).stdout).toContain('Compared 1')
      await writeFile(join(sourceDirectory, 'dark/stat.png'), previousLight)
      await expect(execute(process.execPath, compare)).rejects.toThrow('beyond tolerance')
      expect((await stat(join(sourceDirectory, 'dark/differences/stat-diff.png'))).size).toBeGreaterThan(0)
      await rm(join(sourceDirectory, 'dark/stat.png'))
      await expect(execute(process.execPath, compare)).rejects.toThrow('coverage is incomplete')
    } finally {
      await rm(root, { force: true, recursive: true })
    }
  }
)

test('dark-only sync preserves the light gallery and requires a real dark capture', async () => {
  const root = await mkdtemp(join(tmpdir(), 'lumen-dark-capture-'))
  const docs = join(root, 'apps/docs')
  const script = join(docs, 'scripts/sync-native-component-captures.mjs')
  const manifest = join(docs, 'src/data/native-component-captures.json')
  const publicDirectory = join(docs, 'public/native-components/android')
  const darkDirectory = join(root, 'apps/playground-android/build/screenshots/phone/dark')

  try {
    for (const directory of [dirname(script), dirname(manifest), publicDirectory, darkDirectory]) {
      await mkdir(directory, { recursive: true })
    }
    await writeFile(
      script,
      await readFile(new URL('../../scripts/sync-native-component-captures.mjs', import.meta.url))
    )
    await symlink(fileURLToPath(new URL('../../node_modules', import.meta.url)), join(docs, 'node_modules'), 'dir')
    await writePlaygroundCatalogs(root)
    await writeFile(
      join(dirname(manifest), 'native-components.ts'),
      "export const getNativeComponentsForPlatform = (platform: string) => platform === 'android' ? [{ name: 'Stat', slug: 'stat' }] : []\n"
    )

    const light = await sharp({ create: { width: 40, height: 60, channels: 3, background: '#ffffff' } })
      .webp()
      .toBuffer()
    const capture = {
      alt: 'Stat light fixture',
      device: 'Android phone emulator',
      height: 60,
      platform: 'android',
      sha256: digest(light),
      slug: 'stat',
      src: '/native-components/android/stat.webp',
      width: 40
    }
    await writeFile(join(publicDirectory, 'stat.webp'), light)
    await writeFile(manifest, JSON.stringify({ schemaVersion: 1, captures: [capture] }))
    await sharp({ create: { width: 40, height: 60, channels: 3, background: '#111111' } })
      .png()
      .toFile(join(darkDirectory, 'stat.png'))

    const arguments_ = [script, '--dark-only', '--platform=android', '--components=stat']
    await execute(process.execPath, arguments_)
    const updated: unknown = JSON.parse(await readFile(manifest, 'utf8'))
    const dark = await readFile(join(publicDirectory, 'stat-dark.webp'))
    expect(updated).toEqual({
      schemaVersion: 1,
      captures: [
        {
          ...capture,
          dark: {
            src: '/native-components/android/stat-dark.webp',
            sha256: digest(dark),
            width: 40,
            height: 60
          }
        }
      ]
    })
    expect(await readFile(join(publicDirectory, 'stat.webp'))).toEqual(light)

    await rm(join(darkDirectory, 'stat.png'))
    await expect(execute(process.execPath, arguments_)).rejects.toThrow(
      'Native component capture coverage is incomplete'
    )
    const unchanged: unknown = JSON.parse(await readFile(manifest, 'utf8'))
    expect(unchanged).toEqual(updated)
    await expect(execute(process.execPath, [script, '--dark-only', '--components=stat'])).rejects.toThrow(
      '--dark-only requires --components and --platform'
    )
  } finally {
    await rm(root, { force: true, recursive: true })
  }
})

test('metadata-only sync repairs selected metadata without writing images or changing other captures', async () => {
  const root = await mkdtemp(join(tmpdir(), 'lumen-capture-metadata-'))
  const docs = join(root, 'apps/docs')
  const script = join(docs, 'scripts/sync-native-component-captures.mjs')
  const manifest = join(docs, 'src/data/native-component-captures.json')
  const publicDirectory = join(docs, 'public/native-components/android')

  try {
    for (const directory of [dirname(script), dirname(manifest), publicDirectory]) {
      await mkdir(directory, { recursive: true })
    }
    await writeFile(
      script,
      await readFile(new URL('../../scripts/sync-native-component-captures.mjs', import.meta.url))
    )
    await symlink(fileURLToPath(new URL('../../node_modules', import.meta.url)), join(docs, 'node_modules'), 'dir')
    await writePlaygroundCatalogs(root)
    await writeFile(
      join(dirname(manifest), 'native-components.ts'),
      "export const getNativeComponentsForPlatform = (platform: string) => platform === 'react-native' ? [] : [{ name: 'Card', slug: 'card' }, { name: 'Stat', slug: 'stat' }]\n"
    )

    const light = await sharp({ create: { width: 40, height: 60, channels: 3, background: '#ffffff' } })
      .webp()
      .toBuffer()
    const dark = await sharp({ create: { width: 32, height: 48, channels: 3, background: '#111111' } })
      .webp()
      .toBuffer()
    const capture = {
      alt: 'Keep the authored description',
      device: 'Android phone emulator',
      height: 2,
      platform: 'android',
      sha256: 'stale-light',
      slug: 'stat',
      src: '/native-components/android/stat.webp',
      width: 1
    }
    const darkCapture = {
      src: '/native-components/android/stat-dark.webp',
      sha256: 'stale-dark',
      width: 3,
      height: 4
    }
    const cardCapture = { ...capture, slug: 'card', src: '/native-components/android/card.webp' }
    const appleCapture = {
      ...capture,
      platform: 'apple',
      device: 'iPhone simulator',
      src: '/native-components/apple/stat.webp'
    }
    const images = new Map([
      [join(publicDirectory, 'stat.webp'), light],
      [join(publicDirectory, 'stat-dark.webp'), dark],
      [join(publicDirectory, 'card.webp'), light],
      [join(docs, 'public/native-components/apple/stat.webp'), light],
      [join(publicDirectory, 'unreferenced.webp'), dark]
    ])
    for (const [path, contents] of images) {
      await mkdir(dirname(path), { recursive: true })
      await writeFile(path, contents)
      await utimes(path, 0, 0)
    }
    await writeFile(
      manifest,
      JSON.stringify({
        schemaVersion: 1,
        captures: [cardCapture, { ...capture, dark: darkCapture }, appleCapture]
      })
    )

    const arguments_ = [script, '--metadata-only', '--platform=android', '--components=stat']
    const result = await execute(process.execPath, arguments_)
    expect(result.stdout).toContain('Refreshed metadata for 1 native component captures.')
    const refreshed = { ...capture, sha256: digest(light), width: 40, height: 60, dark: darkCapture }
    const updated: unknown = JSON.parse(await readFile(manifest, 'utf8'))
    expect(updated).toEqual({ schemaVersion: 1, captures: [cardCapture, refreshed, appleCapture] })

    await execute(process.execPath, [...arguments_, '--dark-only'])
    const updatedDark: unknown = JSON.parse(await readFile(manifest, 'utf8'))
    expect(updatedDark).toEqual({
      schemaVersion: 1,
      captures: [
        cardCapture,
        { ...refreshed, dark: { ...darkCapture, sha256: digest(dark), width: 32, height: 48 } },
        appleCapture
      ]
    })
    for (const [path, contents] of images) {
      expect(await readFile(path)).toEqual(contents)
      expect((await stat(path)).mtimeMs).toBe(0)
    }

    await rm(join(publicDirectory, 'stat-dark.webp'))
    await expect(execute(process.execPath, [...arguments_, '--dark-only'])).rejects.toThrow('ENOENT')
    const unchanged: unknown = JSON.parse(await readFile(manifest, 'utf8'))
    expect(unchanged).toEqual(updatedDark)
  } finally {
    await rm(root, { force: true, recursive: true })
  }
})

test.each([
  ['--components=stat'],
  ['--platform=android'],
  ['--platform=android', '--components=stat', '--compare'],
  ['--platform=android', '--components=stat', '--check'],
  ['--platform=android', '--components=stat', '--charts'],
  ['--platform=android', '--components=stat', '--source=default'],
  ['--platform=android', '--components=stat', '--tolerance=0.1']
])('metadata-only sync rejects incompatible arguments %j', async (...arguments_) => {
  const script = fileURLToPath(new URL('../../scripts/sync-native-component-captures.mjs', import.meta.url))
  await expect(execute(process.execPath, [script, '--metadata-only', ...arguments_])).rejects.toThrow(
    '--metadata-only requires --components and --platform'
  )
})
