// Reports, or with --fix repairs, line breaks that Astro 7's JSX whitespace rules remove between
// prose and an inline element in the docs templates. Usage:
//   node --experimental-strip-types scripts/check-inline-whitespace.mjs [--fix] [directory...]
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

import { findInlineWhitespaceGaps, fixInlineWhitespaceGaps } from '../src/lib/inline-whitespace.ts'

const docsRoot = path.resolve(import.meta.dirname, '..')
const astroRequire = createRequire(createRequire(import.meta.url).resolve('astro/package.json'))
const { parse } = await import(pathToFileURL(astroRequire.resolve('@astrojs/compiler-rs')).href)
const fix = process.argv.includes('--fix')
const directories = process.argv.slice(2).filter(argument => argument !== '--fix')
const roots =
  directories.length > 0 ? directories.map(directory => path.resolve(directory)) : [path.join(docsRoot, 'src')]

// Example sources are shown to readers verbatim as sample code, and their layout comes from the
// component's own CSS, so they keep the markup a reader would write.
const excluded = path.join(docsRoot, 'src', 'examples') + path.sep

const astroFiles = async directory => {
  const entries = await readdir(directory, { recursive: true, withFileTypes: true })

  return entries
    .filter(entry => entry.isFile() && entry.name.endsWith('.astro'))
    .filter(entry => !path.join(entry.parentPath, path.sep).startsWith(excluded))
    .map(entry => path.join(entry.parentPath, entry.name))
    .sort()
}

let total = 0

for (const root of roots) {
  for (const file of await astroFiles(root)) {
    const source = await readFile(file, 'utf8')
    const gaps = findInlineWhitespaceGaps(source, parse(source).ast)

    if (gaps.length === 0) continue

    total += gaps.length

    const relative = path.relative(process.cwd(), file)

    for (const gap of gaps) process.stdout.write(`${relative}:${gap.line}:${gap.column}  ${gap.context}\n`)
    if (fix) await writeFile(file, fixInlineWhitespaceGaps(source, gaps))
  }
}

if (total > 0 && !fix) {
  process.stderr.write(
    `\n${total} line breaks lose their space under Astro's JSX whitespace rules. Run \`pnpm --filter @santi020k/lumen-docs run fix:inline-whitespace\` to add {' '}.\n`
  )
  process.exitCode = 1
} else if (fix) {
  process.stdout.write(`\nAdded {' '} at ${total} line breaks.\n`)
}
