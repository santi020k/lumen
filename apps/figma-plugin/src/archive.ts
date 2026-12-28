/**
 * A dependency-free, offline ZIP writer for the panel's "Export all" download. Entries are stored
 * without compression: starters are small text files, and storing keeps the writer short and linear.
 */
export interface ArchiveFile {
  name: string
  contents: string
}

const maxEntries = 0xff_ff
const maxBytes = 0xff_ff_ff_ff
const maxNameBytes = 0xff_ff

const crcTable = (() => {
  const table = new Uint32Array(256)

  for (let index = 0; index < 256; index += 1) {
    let value = index

    for (let bit = 0; bit < 8; bit += 1) value = value & 1 ? 0xed_b8_83_20 ^ (value >>> 1) : value >>> 1

    table[index] = value >>> 0
  }

  return table
})()

export const crc32 = (bytes: Uint8Array) => {
  let crc = 0xff_ff_ff_ff

  for (const byte of bytes) crc = (crcTable[(crc ^ byte) & 0xff] ?? 0) ^ (crc >>> 8)

  return (crc ^ 0xff_ff_ff_ff) >>> 0
}

/** Rejects names that could escape the extraction folder or that unzip tools read differently. */
const isSafeName = (name: string) => {
  if (name.length === 0 || name.length > 255 || name.startsWith('/') || name.endsWith('/')) return false

  for (const character of name) {
    const code = character.codePointAt(0) ?? 0

    if (code < 0x20 || code === 0x7f || character === '\\' || character === ':') return false
  }

  return name.split('/').every(part => part !== '' && part !== '.' && part !== '..')
}

// 1980-01-01 00:00, the earliest DOS date, so the same files always produce the same archive.
const dosTime = 0
const dosDate = (1 << 5) | 1
// Bit 11 marks UTF-8 names.
const utf8Flag = 0x08_00

export const exportArchive = (files: ArchiveFile[]): Blob => {
  if (files.length > maxEntries) throw new Error('Too many files for one archive.')

  const encoder = new TextEncoder()
  const seen = new Set<string>()
  const parts: Uint8Array<ArrayBuffer>[] = []
  const central: Uint8Array<ArrayBuffer>[] = []
  let offset = 0
  let centralSize = 0

  for (const file of files) {
    if (!isSafeName(file.name)) throw new Error(`Unsafe archive file name: ${JSON.stringify(file.name.slice(0, 80))}`)

    const key = file.name.toLowerCase()

    if (seen.has(key)) throw new Error(`Duplicate archive file name: ${file.name}`)

    seen.add(key)

    const name = encoder.encode(file.name)
    const data = encoder.encode(file.contents)

    if (name.length > maxNameBytes || data.length > maxBytes || offset > maxBytes)
      throw new Error('The archive is too large.')

    const crc = crc32(data)
    const local = new Uint8Array(30 + name.length)
    const localView = new DataView(local.buffer)

    localView.setUint32(0, 0x04_03_4b_50, true)
    localView.setUint16(4, 20, true)
    localView.setUint16(6, utf8Flag, true)
    localView.setUint16(8, 0, true)
    localView.setUint16(10, dosTime, true)
    localView.setUint16(12, dosDate, true)
    localView.setUint32(14, crc, true)
    localView.setUint32(18, data.length, true)
    localView.setUint32(22, data.length, true)
    localView.setUint16(26, name.length, true)
    localView.setUint16(28, 0, true)
    local.set(name, 30)

    const header = new Uint8Array(46 + name.length)
    const headerView = new DataView(header.buffer)

    headerView.setUint32(0, 0x02_01_4b_50, true)
    headerView.setUint16(4, 20, true)
    headerView.setUint16(6, 20, true)
    headerView.setUint16(8, utf8Flag, true)
    headerView.setUint16(10, 0, true)
    headerView.setUint16(12, dosTime, true)
    headerView.setUint16(14, dosDate, true)
    headerView.setUint32(16, crc, true)
    headerView.setUint32(20, data.length, true)
    headerView.setUint32(24, data.length, true)
    headerView.setUint16(28, name.length, true)
    headerView.setUint32(42, offset, true)
    header.set(name, 46)

    parts.push(local, data)
    central.push(header)
    offset += local.length + data.length
    centralSize += header.length
  }

  if (offset > maxBytes || centralSize > maxBytes) throw new Error('The archive is too large.')

  const end = new Uint8Array(22)
  const endView = new DataView(end.buffer)

  endView.setUint32(0, 0x06_05_4b_50, true)
  endView.setUint16(8, files.length, true)
  endView.setUint16(10, files.length, true)
  endView.setUint32(12, centralSize, true)
  endView.setUint32(16, offset, true)

  return new Blob([...parts, ...central, end], { type: 'application/zip' })
}
