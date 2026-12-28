import { createHash } from 'node:crypto'
import { lstat, open, stat, writeFile } from 'node:fs/promises'
import { basename, extname, resolve } from 'node:path'

import { terminalLine } from './terminal-output.js'
import type { LumenUpgradePreview } from './upgrade-preview.js'

/** Largest screenshot the report embeds. Base64 grows it by a third inside the HTML. */
export const maxComparisonImageBytes = 8 * 1024 * 1024
/** Largest width or height accepted for a screenshot. */
export const maxComparisonImageSide = 16_384

export type LumenComparisonImageFormat = 'gif' | 'jpeg' | 'png' | 'webp'

const mimeTypes: Record<LumenComparisonImageFormat, string> = {
  gif: 'image/gif',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp'
}

export interface LumenComparisonImageInfo {
  /** File name only; the report never records the local directory. */
  name: string
  format: LumenComparisonImageFormat
  bytes: number
  width: number
  height: number
  sha256: string
}

interface LoadedComparisonImage extends LumenComparisonImageInfo {
  path: string
  data: Buffer
}

export interface PreparedLumenUpgradeComparison {
  before: LoadedComparisonImage
  after: LoadedComparisonImage
  output: string
}

export interface LumenUpgradeVisualComparison {
  output: string
  before: LumenComparisonImageInfo
  after: LumenComparisonImageInfo
  identicalBytes: boolean
  sameDimensions: boolean
  notes: string[]
}

interface ImageSize {
  format: LumenComparisonImageFormat
  width: number
  height: number
}

const startsWith = (data: Buffer, bytes: readonly number[], offset = 0): boolean =>
  data.length >= offset + bytes.length && bytes.every((byte, index) => data[offset + index] === byte)

const ascii = (data: Buffer, offset: number, length: number): string =>
  data.length >= offset + length ? data.toString('latin1', offset, offset + length) : ''

const pngSize = (data: Buffer): ImageSize | undefined => {
  if (!startsWith(data, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]) || ascii(data, 12, 4) !== 'IHDR')
    return undefined

  if (data.length < 24) return undefined

  return { format: 'png', height: data.readUInt32BE(20), width: data.readUInt32BE(16) }
}

const gifSize = (data: Buffer): ImageSize | undefined => {
  const signature = ascii(data, 0, 6)

  if ((signature !== 'GIF87a' && signature !== 'GIF89a') || data.length < 10) return undefined

  return { format: 'gif', height: data.readUInt16LE(8), width: data.readUInt16LE(6) }
}

const jpegFrameMarkers = new Set([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf])

/** Walks JPEG segments once, front to back, until the first frame header. */
const jpegSize = (data: Buffer): ImageSize | undefined => {
  if (!startsWith(data, [0xff, 0xd8])) return undefined

  let offset = 2

  while (offset + 1 < data.length) {
    if (data[offset] !== 0xff) return undefined

    let markerAt = offset + 1

    while (markerAt < data.length && data[markerAt] === 0xff) markerAt += 1

    const marker = data[markerAt]

    if (marker === undefined) return undefined

    const segment = markerAt + 1

    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      offset = segment

      continue
    }

    if (marker === 0xd9 || marker === 0xda || segment + 2 > data.length) return undefined

    const length = data.readUInt16BE(segment)

    if (length < 2) return undefined

    if (jpegFrameMarkers.has(marker)) {
      if (segment + 7 > data.length) return undefined

      return { format: 'jpeg', height: data.readUInt16BE(segment + 3), width: data.readUInt16BE(segment + 5) }
    }

    offset = segment + length
  }

  return undefined
}

const webpSize = (data: Buffer): ImageSize | undefined => {
  if (ascii(data, 0, 4) !== 'RIFF' || ascii(data, 8, 4) !== 'WEBP') return undefined

  const chunk = ascii(data, 12, 4)

  if (chunk === 'VP8 ' && data.length >= 30) {
    return { format: 'webp', height: data.readUInt16LE(28) & 0x3f_ff, width: data.readUInt16LE(26) & 0x3f_ff }
  }

  if (chunk === 'VP8L' && data.length >= 25 && data[20] === 0x2f) {
    const b0 = data[21] ?? 0
    const b1 = data[22] ?? 0
    const b2 = data[23] ?? 0
    const b3 = data[24] ?? 0

    return {
      format: 'webp',
      height: 1 + (((b3 & 0x0f) << 10) | (b2 << 2) | ((b1 & 0xc0) >> 6)),
      width: 1 + (((b1 & 0x3f) << 8) | b0)
    }
  }

  if (chunk === 'VP8X' && data.length >= 30) {
    return { format: 'webp', height: 1 + data.readUIntLE(27, 3), width: 1 + data.readUIntLE(24, 3) }
  }

  return undefined
}

/** Detects PNG, JPEG, GIF and WebP by their bytes, never by file name. SVG is refused because it can run script. */
export const readComparisonImageSize = (data: Buffer): ImageSize | undefined =>
  pngSize(data) ?? jpegSize(data) ?? gifSize(data) ?? webpSize(data)

const loadImage = async (base: string, input: string, label: 'after' | 'before'): Promise<LoadedComparisonImage> => {
  const path = resolve(base, input)
  const info = await stat(path).catch(() => undefined)

  if (!info) throw new Error(`The --${label} screenshot ${input} does not exist or cannot be read.`)

  // Check before opening so a FIFO or device never blocks the read.
  if (!info.isFile()) throw new Error(`The --${label} screenshot ${input} is not a regular file.`)

  const handle = await open(path, 'r')
  let data: Buffer

  try {
    const opened = await handle.stat()

    if (!opened.isFile()) throw new Error(`The --${label} screenshot ${input} is not a regular file.`)

    if (opened.size === 0) throw new Error(`The --${label} screenshot ${input} is empty.`)

    if (opened.size > maxComparisonImageBytes) {
      throw new Error(
        `The --${label} screenshot ${input} is ${opened.size} bytes; the limit is ${maxComparisonImageBytes} bytes.`
      )
    }

    // Read at most one byte past the limit, in case the file grew after stat.
    const buffer = Buffer.alloc(maxComparisonImageBytes + 1)
    let length = 0

    while (length < buffer.length) {
      const { bytesRead } = await handle.read(buffer, length, buffer.length - length, length)

      if (bytesRead === 0) break

      length += bytesRead
    }

    if (length > maxComparisonImageBytes) {
      throw new Error(`The --${label} screenshot ${input} grew past ${maxComparisonImageBytes} bytes while reading.`)
    }

    data = buffer.subarray(0, length)
  } finally {
    await handle.close()
  }

  const size = readComparisonImageSize(data)

  if (!size) throw new Error(`The --${label} screenshot ${input} is not a PNG, JPEG, GIF or WebP image.`)

  if (
    size.width < 1 ||
    size.height < 1 ||
    size.width > maxComparisonImageSide ||
    size.height > maxComparisonImageSide
  ) {
    throw new Error(
      `The --${label} screenshot ${input} is ${size.width}x${size.height}; each side must be 1 to ${maxComparisonImageSide} pixels.`
    )
  }

  return {
    ...size,
    bytes: data.length,
    data,
    name: basename(path),
    path,
    sha256: createHash('sha256').update(data).digest('hex')
  }
}

/**
 * Reads and checks both screenshots and the output path before the slower upgrade preview runs.
 * Relative paths resolve against `base`. Nothing is written here.
 */
export const prepareLumenUpgradeComparison = async (options: {
  base: string
  before: string
  after: string
  out: string
}): Promise<PreparedLumenUpgradeComparison> => {
  const output = resolve(options.base, options.out)
  const extension = extname(output).toLowerCase()

  if (extension !== '.html' && extension !== '.htm') throw new Error('The comparison --out file must end in .html.')

  const exists = await lstat(output).then(
    () => true,
    () => false
  )

  if (exists) throw new Error(`${options.out} already exists. Choose a new --out path; the report never overwrites.`)

  const before = await loadImage(options.base, options.before, 'before')
  const after = await loadImage(options.base, options.after, 'after')

  return { after, before, output }
}

const escapeHtml = (value: string): string => {
  let result = ''

  for (const character of value) {
    if (character === '&') result += '&amp;'
    else if (character === '<') result += '&lt;'
    else if (character === '>') result += '&gt;'
    else if (character === '"') result += '&quot;'
    else if (character === "'") result += '&#39;'
    else result += character
  }

  return result
}

const dataUri = (image: LoadedComparisonImage): string =>
  `data:${mimeTypes[image.format]};base64,${image.data.toString('base64')}`

const describeComparison = (
  prepared: PreparedLumenUpgradeComparison
): Pick<LumenUpgradeVisualComparison, 'identicalBytes' | 'notes' | 'sameDimensions'> => {
  const { after, before } = prepared
  const identicalBytes = before.sha256 === after.sha256
  const sameDimensions = before.width === after.width && before.height === after.height

  const notes = [
    'The report embeds the two screenshots you provided. Lumen did not capture them, compare pixels or judge visual changes.'
  ]

  if (identicalBytes) notes.push('The two files are byte-for-byte identical.')

  if (!sameDimensions) {
    notes.push(
      `The screenshots differ in size (${before.width}x${before.height} and ${after.width}x${after.height}); the slider scales both to the same box.`
    )
  }

  return { identicalBytes, notes, sameDimensions }
}

const script = `(() => {
  const range = document.getElementById('split');
  const frame = document.getElementById('frame');
  if (!range || !frame) return;
  const update = () => {
    const value = Number(range.value);
    frame.style.setProperty('--split', value + '%');
    range.setAttribute('aria-valuetext', value + '% before, ' + (100 - value) + '% after');
  };
  range.addEventListener('input', update);
  update();
})();`

const style = `:root { color-scheme: light dark; font-family: system-ui, sans-serif; line-height: 1.5; }
body { overflow-wrap: anywhere; margin: 0 auto; max-width: 72rem; padding: 1.5rem; }
h1 { font-size: 1.5rem; margin: 0 0 0.5rem; }
h2 { font-size: 1.125rem; margin: 2rem 0 0.5rem; }
.frame { --split: 50%; position: relative; margin: 0; border: 1px solid currentColor; overflow: hidden; }
.frame img { display: block; width: 100%; height: 100%; object-fit: contain; }
.frame .before { position: absolute; inset: 0; clip-path: inset(0 calc(100% - var(--split)) 0 0); }
.frame .divider { position: absolute; top: 0; bottom: 0; left: var(--split); width: 2px; margin-left: -1px; background: Highlight; pointer-events: none; }
.controls { display: flex; flex-wrap: wrap; gap: 0.5rem 1rem; align-items: center; margin: 0.75rem 0; }
.controls input { flex: 1 1 16rem; }
.controls input:focus-visible { outline: 3px solid Highlight; outline-offset: 2px; }
.pair { display: grid; gap: 1rem; grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr)); }
.pair figure { margin: 0; }
.pair img { box-sizing: border-box; display: block; max-width: 100%; height: auto; border: 1px solid currentColor; }
.files { overflow-x: auto; }
table { border-collapse: collapse; }
th, td { overflow-wrap: normal; }
td:nth-child(2) { overflow-wrap: anywhere; min-width: 8rem; }
th, td { border: 1px solid currentColor; padding: 0.25rem 0.5rem; text-align: left; }
@media (prefers-reduced-motion: reduce) { * { transition: none !important; animation: none !important; } }`

const hash = (source: string): string => `'sha256-${createHash('sha256').update(source).digest('base64')}'`

/** Builds a self-contained report. Its CSP allows only the inline style, the inline script and data: images. */
export const renderLumenUpgradeComparisonHtml = (
  prepared: PreparedLumenUpgradeComparison,
  preview: Pick<LumenUpgradePreview, 'packages' | 'reviews' | 'source' | 'targetVersion'>
): string => {
  const { after, before } = prepared
  const { notes } = describeComparison(prepared)
  const required = preview.source.filter(step => step.blocking).length

  const csp = [
    "default-src 'none'",
    'img-src data:',
    `style-src ${hash(style)}`,
    `script-src ${hash(script)}`,
    "base-uri 'none'",
    "form-action 'none'"
  ].join('; ')

  const row = (label: string, image: LoadedComparisonImage) =>
    `<tr><th scope="row">${label}</th><td>${escapeHtml(image.name)}</td><td>${image.format.toUpperCase()}</td><td>${image.width}x${image.height}</td><td>${image.bytes}</td></tr>`

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${csp}">
<meta name="referrer" content="no-referrer">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Lumen upgrade visual comparison: ${escapeHtml(preview.targetVersion)}</title>
<style>${style}</style>
</head>
<body>
<main>
<h1>Visual comparison for the Lumen ${escapeHtml(preview.targetVersion)} upgrade</h1>
<p>Upgrade preview: ${preview.packages.length} dependency change(s), ${required} required source change(s), ${preview.source.length - required + preview.reviews.length} review item(s).</p>
<ul>
${notes.map(note => `<li>${escapeHtml(note)}</li>`).join('\n')}
</ul>
<h2 id="slider-heading">Slider</h2>
<figure class="frame" id="frame" aria-labelledby="slider-heading">
<img class="after" src="${dataUri(after)}" alt="After: ${escapeHtml(after.name)}" width="${after.width}" height="${after.height}">
<img class="before" src="${dataUri(before)}" alt="Before: ${escapeHtml(before.name)}" width="${before.width}" height="${before.height}">
<span class="divider" aria-hidden="true"></span>
</figure>
<div class="controls">
<label for="split">Before and after split</label>
<input id="split" type="range" min="0" max="100" step="1" value="50" aria-controls="frame" aria-valuetext="50% before, 50% after">
</div>
<p>Before is on the left of the divider and after is on the right. Use the arrow keys, Page Up, Page Down, Home or End to move it.</p>
<h2>Side by side</h2>
<div class="pair">
<figure><img src="${dataUri(before)}" alt="Before: ${escapeHtml(before.name)}" width="${before.width}" height="${before.height}"><figcaption>Before</figcaption></figure>
<figure><img src="${dataUri(after)}" alt="After: ${escapeHtml(after.name)}" width="${after.width}" height="${after.height}"><figcaption>After</figcaption></figure>
</div>
<h2 id="files-title">Files</h2>
<div class="files" role="region" aria-labelledby="files-title" tabindex="0">
<table>
<thead><tr><th scope="col">Side</th><th scope="col">File</th><th scope="col">Format</th><th scope="col">Pixels</th><th scope="col">Bytes</th></tr></thead>
<tbody>
${row('Before', before)}
${row('After', after)}
</tbody>
</table>
</div>
</main>
<script>${script}</script>
</body>
</html>
`
}

/** Writes the report to a new file. It fails rather than replace anything already at the output path. */
export const writeLumenUpgradeComparison = async (
  prepared: PreparedLumenUpgradeComparison,
  preview: LumenUpgradePreview
): Promise<LumenUpgradeVisualComparison> => {
  const html = renderLumenUpgradeComparisonHtml(prepared, preview)

  try {
    await writeFile(prepared.output, html, { encoding: 'utf8', flag: 'wx' })
  } catch (error) {
    const code = error instanceof Error && 'code' in error ? error.code : undefined

    if (code === 'EEXIST')
      throw new Error(`${prepared.output} already exists. The report never overwrites.`, { cause: error })

    if (code === 'ENOENT') throw new Error(`The folder for ${prepared.output} does not exist.`, { cause: error })

    throw error
  }

  const info = (image: LoadedComparisonImage): LumenComparisonImageInfo => ({
    bytes: image.bytes,
    format: image.format,
    height: image.height,
    name: image.name,
    sha256: image.sha256,
    width: image.width
  })

  return {
    after: info(prepared.after),
    before: info(prepared.before),
    output: prepared.output,
    ...describeComparison(prepared)
  }
}

export const formatLumenUpgradeComparison = (comparison: LumenUpgradeVisualComparison): string =>
  [
    `Visual comparison written to ${comparison.output}.`,
    `  Before: ${comparison.before.name} (${comparison.before.width}x${comparison.before.height}, ${comparison.before.bytes} bytes)`,
    `  After: ${comparison.after.name} (${comparison.after.width}x${comparison.after.height}, ${comparison.after.bytes} bytes)`,
    ...comparison.notes.map(note => `  ${note}`)
  ]
    .map(terminalLine)
    .join('\n')
