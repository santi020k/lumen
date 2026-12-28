import { describe, expect, test as it } from 'vitest'

import { crc32, exportArchive } from './archive.js'

interface Entry {
  name: string
  contents: string
  crc: number
}

const decoder = new TextDecoder()

/** Reads a stored archive through its central directory, as unzip tools do. */
const readArchive = async (blob: Blob): Promise<Entry[]> => {
  const bytes = new Uint8Array(await blob.arrayBuffer())
  const view = new DataView(bytes.buffer)
  const end = bytes.length - 22
  expect(view.getUint32(end, true)).toBe(0x06_05_4b_50)
  const count = view.getUint16(end + 10, true)
  let cursor = view.getUint32(end + 16, true)
  const entries: Entry[] = []
  for (let index = 0; index < count; index += 1) {
    expect(view.getUint32(cursor, true)).toBe(0x02_01_4b_50)
    expect(view.getUint16(cursor + 10, true)).toBe(0)
    const crc = view.getUint32(cursor + 16, true)
    const size = view.getUint32(cursor + 20, true)
    const nameLength = view.getUint16(cursor + 28, true)
    const local = view.getUint32(cursor + 42, true)
    const name = decoder.decode(bytes.subarray(cursor + 46, cursor + 46 + nameLength))
    expect(view.getUint32(local, true)).toBe(0x04_03_4b_50)
    expect(view.getUint32(local + 14, true)).toBe(crc)
    const start = local + 30 + view.getUint16(local + 26, true)
    const data = bytes.subarray(start, start + size)
    expect(crc32(data)).toBe(crc)
    entries.push({ name, contents: decoder.decode(data), crc })
    cursor += 46 + nameLength
  }
  return entries
}

describe('offline export archive', () => {
  it('computes the standard CRC-32', () => {
    expect(crc32(new TextEncoder().encode('The quick brown fox jumps over the lazy dog'))).toBe(0x41_4f_a3_39)
    expect(crc32(new Uint8Array())).toBe(0)
  })

  it('stores every file with UTF-8 names and contents', async () => {
    const blob = exportArchive([
      { name: 'src/Selection.astro', contents: '<Button>Continue →</Button>\n' },
      { name: 'handoff/lumen-handoff.json', contents: '{"schemaVersion":1}' },
      { name: 'notes/→.md', contents: '' }
    ])
    expect(blob.type).toBe('application/zip')
    const entries = await readArchive(blob)
    expect(entries.map(entry => entry.name)).toEqual([
      'src/Selection.astro',
      'handoff/lumen-handoff.json',
      'notes/→.md'
    ])
    expect(entries[0]?.contents).toBe('<Button>Continue →</Button>\n')
    expect(entries[2]?.contents).toBe('')
  })

  it('produces identical bytes for identical files', async () => {
    const files = [{ name: 'a.txt', contents: 'same' }]
    const first = new Uint8Array(await exportArchive(files).arrayBuffer())
    const second = new Uint8Array(await exportArchive(files).arrayBuffer())
    expect(first).toEqual(second)
  })

  it('creates a valid empty archive', async () => {
    expect(await readArchive(exportArchive([]))).toEqual([])
  })

  it('rejects names that escape the folder, collide, or contain control characters', () => {
    for (const name of [
      '',
      '/etc/passwd',
      '../escape.txt',
      'src/../../escape.txt',
      'src/./file.txt',
      'src//file.txt',
      'folder/',
      'C:/file.txt',
      'src\\file.txt',
      'line\nbreak.txt',
      'x'.repeat(256)
    ]) {
      expect(() => exportArchive([{ name, contents: '' }])).toThrow()
    }
    expect(() =>
      exportArchive([
        { name: 'Readme.md', contents: '' },
        { name: 'README.md', contents: '' }
      ])
    ).toThrow(/Duplicate/u)
  })

  it('handles long adversarial names and contents in linear time', async () => {
    const contents = '\\'.repeat(200_000)
    const entries = await readArchive(exportArchive([{ name: `${'a/'.repeat(100)}b`, contents }]))
    expect(entries[0]?.contents.length).toBe(200_000)
    expect(() => exportArchive([{ name: '.'.repeat(50_000), contents: '' }])).toThrow()
  })
})
