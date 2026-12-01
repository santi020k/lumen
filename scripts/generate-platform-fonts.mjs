// Copies the canonical OFL font catalog in fonts/ into every package that ships theme fonts.
// Web packages receive the subset woff2 files; native packages receive the variable TrueType file.
// Run `pnpm run generate:platform-fonts` after changing fonts/lumen.fonts.json or a font binary.
import { createHash } from 'node:crypto'
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const repositoryRoot = resolve(fileURLToPath(new URL('..', import.meta.url)))
const check = process.argv.includes('--check')
const catalog = JSON.parse(await readFile(join(repositoryRoot, 'fonts/lumen.fonts.json'), 'utf8'))
// Android resource names allow only lowercase letters, digits and underscores.
const androidFontResource = id => `lumen_${id.replaceAll('-', '_')}`
const webDirectories = ['packages/lumen/fonts', 'packages/core/fonts']

const nativeDirectories = {
  swift: { directory: 'packages/swift/Sources/LumenUI/Resources/Fonts', name: (_id, font) => font.variable },
  compose: { directory: 'packages/compose/src/main/res/font', name: id => `${androidFontResource(id)}.ttf` },
  reactNative: { directory: 'packages/react-native/fonts', name: (_id, font) => font.variable }
}

const noticeTargets = [
  'packages/lumen/FONT_NOTICES.md',
  'packages/core/FONT_NOTICES.md',
  // SwiftPM processes Resources, so the notice ships inside the LumenUI resource bundle.
  'packages/swift/Sources/LumenUI/Resources/FONT_NOTICES.md',
  'packages/compose/FONT_NOTICES.md',
  // Ships inside the AAR beside the icon notices.
  'packages/compose/src/main/resources/META-INF/FONT_NOTICES.md',
  'packages/react-native/FONT_NOTICES.md',
  // The crate's bundled stylesheet embeds the web font subsets as data URLs.
  'packages/dioxus/FONT_NOTICES.md'
]

const outputs = new Map()
const read = path => readFile(join(repositoryRoot, path))

// Vendored binaries must match the reviewed checksums recorded in the catalog.
const readVerified = async (id, font, file) => {
  const bytes = await read(`fonts/${id}/${file}`)
  const digest = createHash('sha256').update(bytes).digest('hex')

  if (font.sha256?.[file] !== digest) throw new Error(`Checksum mismatch for fonts/${id}/${file}`)

  return bytes
}

const notice = [
  '# Lumen theme fonts',
  '',
  'Lumen redistributes these fonts under the SIL Open Font License 1.1. The variable TrueType files are unmodified.',
  'The web WOFF2 files are latin and latin-ext unicode-range subsets of the same fonts; each entry names its subset source. No Reserved Font Names are declared.',
  ''
]

for (const [id, font] of Object.entries(catalog.fonts)) {
  if (font.license !== 'OFL-1.1') throw new Error(`Unsupported license for ${id}: ${font.license}`)

  for (const file of Object.values(font.web)) {
    const bytes = await readVerified(id, font, file)

    for (const directory of webDirectories) outputs.set(`${directory}/${file}`, bytes)
  }

  const variable = await readVerified(id, font, font.variable)

  for (const { directory, name } of Object.values(nativeDirectories))
    outputs.set(`${directory}/${name(id, font)}`, variable)

  const license = (await read(`fonts/${id}/OFL.txt`))
    .toString('utf8')
    .split('\n')
    .map(line => line.trimEnd())
    .join('\n')
    .trim()

  notice.push(
    `## ${font.family}`,
    '',
    `- Source: ${font.source}`,
    `- Web subsets: ${font.webSource}`,
    `- ${font.copyright}`,
    '',
    '```text',
    license,
    '```',
    ''
  )
}

for (const target of noticeTargets) outputs.set(target, Buffer.from(`${notice.join('\n').trimEnd()}\n`))

// Generated directories hold only catalog fonts, so a removed font cannot linger.
const ownedDirectories = [...webDirectories, ...Object.values(nativeDirectories).map(({ directory }) => directory)]
const stale = []

for (const directory of ownedDirectories) {
  const entries = await readdir(join(repositoryRoot, directory)).catch(() => [])

  for (const entry of entries) {
    const path = `${directory}/${entry}`

    if (/\.(?:woff2|ttf)$/u.test(entry) && !outputs.has(path)) stale.push(path)
  }
}

if (check) {
  const drift = [...stale]

  for (const [path, bytes] of outputs) {
    const current = await read(path).catch(() => null)

    if (!current?.equals(bytes)) drift.push(path)
  }

  if (drift.length > 0)
    throw new Error(`Platform fonts are stale (${drift.join(', ')}). Run pnpm run generate:platform-fonts.`)
} else {
  for (const path of stale) await rm(join(repositoryRoot, path))

  for (const [path, bytes] of outputs) {
    await mkdir(dirname(join(repositoryRoot, path)), { recursive: true })

    await writeFile(join(repositoryRoot, path), bytes)
  }

  process.stdout.write(`lumen-platform-fonts: generated ${outputs.size} outputs\n`)
}
