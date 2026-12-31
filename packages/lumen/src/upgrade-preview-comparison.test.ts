import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterEach, beforeEach, describe, expect, test as it } from 'vitest'
import type { LumenUpgradePreview } from './upgrade-preview.js'
import {
  formatLumenUpgradeComparison,
  maxComparisonImageBytes,
  prepareLumenUpgradeComparison,
  readComparisonImageSize,
  renderLumenUpgradeComparisonHtml,
  writeLumenUpgradeComparison
} from './upgrade-preview-comparison.js'

/** The header bytes the reader sniffs; enough for a size check, not a decodable image. */
const png = (width: number, height: number, fill = 0): Buffer => {
  const data = Buffer.alloc(64, fill)

  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(data, 0)
  data.writeUInt32BE(13, 8)
  data.write('IHDR', 12, 'latin1')
  data.writeUInt32BE(width, 16)
  data.writeUInt32BE(height, 20)

  return data
}

const jpeg = (width: number, height: number): Buffer =>
  Buffer.from([
    0xff,
    0xd8,
    0xff,
    0xe0,
    0x00,
    0x04,
    0x00,
    0x00,
    0xff,
    0xc0,
    0x00,
    0x11,
    0x08,
    height >> 8,
    height & 0xff,
    width >> 8,
    width & 0xff,
    0x03
  ])

const gif = (width: number, height: number): Buffer => {
  const data = Buffer.alloc(16)

  data.write('GIF89a', 0, 'latin1')
  data.writeUInt16LE(width, 6)
  data.writeUInt16LE(height, 8)

  return data
}

const webpExtended = (width: number, height: number): Buffer => {
  const data = Buffer.alloc(32)

  data.write('RIFF', 0, 'latin1')
  data.write('WEBP', 8, 'latin1')
  data.write('VP8X', 12, 'latin1')
  data.writeUIntLE(width - 1, 24, 3)
  data.writeUIntLE(height - 1, 27, 3)

  return data
}

const preview: LumenUpgradePreview = {
  next: [],
  packages: [{ file: 'package.json', from: '^6.0.0', packageName: '@santi020k/lumen', to: '^7.2.0' }],
  repository: '/private/consumer',
  reviews: [],
  source: [{ blocking: true, file: 'a.ts', message: 'moved', remediation: 'fix', rule: 'moved-x' }],
  targetVersion: '7.2.0'
}

describe('readComparisonImageSize', () => {
  it.each([
    ['png', png(320, 200), 320, 200],
    ['jpeg', jpeg(640, 480), 640, 480],
    ['gif', gif(12, 34), 12, 34],
    ['webp', webpExtended(1000, 2000), 1000, 2000]
  ])('reads %s dimensions from the bytes', (format, data, width, height) => {
    expect(readComparisonImageSize(data)).toEqual({ format, height, width })
  })

  it('refuses SVG and text, whatever the file is called', () => {
    expect(
      readComparisonImageSize(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script/></svg>'))
    ).toBeUndefined()
    expect(readComparisonImageSize(Buffer.from('not an image'))).toBeUndefined()
  })

  it('stops on truncated or looping JPEG segments in linear time', () => {
    expect(readComparisonImageSize(Buffer.from([0xff, 0xd8, 0xff]))).toBeUndefined()
    expect(readComparisonImageSize(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x00]))).toBeUndefined()

    const fill = Buffer.alloc(2_000_000, 0xff)

    fill[0] = 0xff
    fill[1] = 0xd8

    const started = performance.now()

    expect(readComparisonImageSize(fill)).toBeUndefined()
    expect(performance.now() - started).toBeLessThan(1000)
  })
})

describe('lumen upgrade --preview visual comparison', () => {
  let root: string

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'lumen-upgrade-compare-'))
  })

  afterEach(async () => {
    await rm(root, { force: true, recursive: true })
  })

  it('writes a self-contained, accessible report to a new file and summarizes it truthfully', async () => {
    await writeFile(join(root, 'before.png'), png(800, 600, 1))
    await writeFile(join(root, 'after.png'), png(800, 600, 2))

    const prepared = await prepareLumenUpgradeComparison({
      after: 'after.png',
      base: root,
      before: 'before.png',
      out: 'report.html'
    })

    const comparison = await writeLumenUpgradeComparison(prepared, preview)
    const html = await readFile(join(root, 'report.html'), 'utf8')

    expect(comparison).toMatchObject({
      after: { format: 'png', height: 600, name: 'after.png', width: 800 },
      before: { name: 'before.png' },
      identicalBytes: false,
      output: join(root, 'report.html'),
      sameDimensions: true
    })
    expect(comparison.notes[0]).toContain('did not capture them, compare pixels or judge visual changes')
    expect(JSON.stringify([comparison.before, comparison.after])).not.toContain(root)

    expect(html).toContain('<html lang="en">')
    expect(html).toContain("default-src 'none'; img-src data:")
    expect(html).toContain('<label for="split">Before and after split</label>')
    expect(html).toContain('type="range"')
    expect(html).toContain('alt="Before: before.png"')
    expect(html).toContain('src="data:image/png;base64,')
    expect(html).toContain('1 dependency change(s), 1 required source change(s), 0 review item(s)')
    expect(html).not.toMatch(/(?:src|href)="(?:https?:)?\/\//u)
    expect(html).not.toContain('/private/consumer')
    expect(html).not.toContain(root)

    const text = formatLumenUpgradeComparison(comparison)

    expect(text).toContain(`Visual comparison written to ${join(root, 'report.html')}.`)
    expect(text).toContain('Before: before.png (800x600, 64 bytes)')
  })

  it('escapes screenshot names and reports identical files and different sizes', async () => {
    const name = '"><img src=x onerror=alert(1)>.png'

    await writeFile(join(root, name), png(10, 10))
    await writeFile(join(root, 'after.png'), png(10, 10))

    const same = await prepareLumenUpgradeComparison({ after: 'after.png', base: root, before: name, out: 'a.html' })
    const html = renderLumenUpgradeComparisonHtml(same, preview)

    expect(html).not.toContain('<img src=x')
    expect(html).toContain('&quot;&gt;&lt;img src=x onerror=alert(1)&gt;.png')
    expect(html).toContain('byte-for-byte identical')

    await writeFile(join(root, 'wide.png'), png(20, 10))

    const sized = await prepareLumenUpgradeComparison({
      after: 'wide.png',
      base: root,
      before: 'after.png',
      out: 'b.html'
    })

    expect(renderLumenUpgradeComparisonHtml(sized, preview)).toContain('differ in size (10x10 and 20x10)')
  })

  it('never overwrites an existing report, including one created after the check', async () => {
    await writeFile(join(root, 'before.png'), png(4, 4, 1))
    await writeFile(join(root, 'after.png'), png(4, 4, 2))
    await writeFile(join(root, 'taken.html'), 'keep')

    await expect(
      prepareLumenUpgradeComparison({ after: 'after.png', base: root, before: 'before.png', out: 'taken.html' })
    ).rejects.toThrow('already exists')

    const prepared = await prepareLumenUpgradeComparison({
      after: 'after.png',
      base: root,
      before: 'before.png',
      out: 'late.html'
    })

    await writeFile(join(root, 'late.html'), 'keep')

    await expect(writeLumenUpgradeComparison(prepared, preview)).rejects.toThrow('already exists')
    expect(await readFile(join(root, 'taken.html'), 'utf8')).toBe('keep')
    expect(await readFile(join(root, 'late.html'), 'utf8')).toBe('keep')
  })

  it('writes nothing while preparing and refuses a missing output folder', async () => {
    await writeFile(join(root, 'before.png'), png(4, 4, 1))
    await writeFile(join(root, 'after.png'), png(4, 4, 2))

    const prepared = await prepareLumenUpgradeComparison({
      after: 'after.png',
      base: root,
      before: 'before.png',
      out: 'missing/report.html'
    })

    await expect(readFile(join(root, 'missing/report.html'))).rejects.toThrow()
    await expect(writeLumenUpgradeComparison(prepared, preview)).rejects.toThrow('does not exist')
  })

  it.each([
    ['a non-HTML output', { out: 'report.txt' }, 'must end in .html'],
    ['a missing screenshot', { before: 'nope.png' }, 'does not exist'],
    ['a directory', { before: 'folder' }, 'not a regular file'],
    ['an empty file', { before: 'empty.png' }, 'is empty'],
    ['an SVG', { before: 'image.svg' }, 'not a PNG, JPEG, GIF or WebP'],
    ['an oversized side', { after: 'huge.png' }, 'each side must be 1 to 16384'],
    ['a zero-sized image', { after: 'zero.png' }, 'each side must be 1 to 16384'],
    ['a file over the byte limit', { after: 'heavy.png' }, `the limit is ${maxComparisonImageBytes} bytes`]
  ])('rejects %s', async (_label, override, message) => {
    await writeFile(join(root, 'before.png'), png(4, 4, 1))
    await writeFile(join(root, 'after.png'), png(4, 4, 2))
    await mkdir(join(root, 'folder'))
    await writeFile(join(root, 'empty.png'), '')
    await writeFile(join(root, 'image.svg'), '<svg xmlns="http://www.w3.org/2000/svg"/>')
    await writeFile(join(root, 'huge.png'), png(16_385, 10))
    await writeFile(join(root, 'zero.png'), png(0, 10))
    await writeFile(join(root, 'heavy.png'), Buffer.concat([png(4, 4), Buffer.alloc(maxComparisonImageBytes)]))

    await expect(
      prepareLumenUpgradeComparison({
        after: 'after.png',
        base: root,
        before: 'before.png',
        out: 'report.html',
        ...override
      })
    ).rejects.toThrow(message)
  })
})
