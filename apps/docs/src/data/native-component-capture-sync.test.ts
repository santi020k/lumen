import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

import sharp from 'sharp'
import { expect, test } from 'vitest'

const execute = promisify(execFile)
const digest = (contents: Buffer): string => createHash('sha256').update(contents).digest('hex')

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
