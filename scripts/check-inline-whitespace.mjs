// Reports, or with --fix repairs, line breaks that Astro 7's JSX whitespace rules remove between
// prose and an inline element in the repository's Astro templates. Usage:
//   node scripts/check-inline-whitespace.mjs [--fix] [directory...]
// With no directory it checks every tree below. Exclusions and reviewed layouts apply to any directory.
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

import { findInlineWhitespaceGaps, fixInlineWhitespaceGaps } from './lib/inline-whitespace.mjs'

const repoRoot = path.resolve(import.meta.dirname, '..')

// Every Astro source tree that renders prose for readers or ships to consumers.
const trees = ['apps/docs/src', 'examples/astro-starter/src', 'packages/templates/src', 'packages/lumen/templates']

// Docs example sources are shown to readers verbatim as sample code, and their layout comes from the
// component's own CSS, so they keep the markup a reader would write.
const excluded = ['apps/docs/src/examples']

// Line breaks whose spacing comes from CSS the scan can't see. Each one was checked in its stylesheet.
// `context` is part of the reported context; a changed line stops matching and is reported again for review.
const reviewedLayouts = [
  {
    context: 'npm and Bun work too.⏎<Link>',
    file: 'examples/astro-starter/src/components/Landing.astro',
    reason: '.starter-landing-closing-run p is a flex row with a column gap.'
  },
  {
    context: '</span>⏎Lumen Orbit',
    file: 'packages/templates/src/templates/AuthOnboarding.astro',
    reason: '.template-onboarding__brand is a flex row with a gap.'
  },
  {
    context: 'kickoff call.”⏎<cite>',
    file: 'packages/templates/src/templates/AuthOnboarding.astro',
    reason: '.template-onboarding__story cite is display: block.'
  },
  {
    context: '</span>⏎Atlas',
    file: 'packages/lumen/templates/astro/dashboard-shell/src/lumen/dashboard-shell.astro',
    reason: '.lumen-dashboard-shell__brand is a flex row with a gap.'
  }
]

const astroRequire = createRequire(createRequire(import.meta.url).resolve('astro/package.json'))
const { parse } = await import(pathToFileURL(astroRequire.resolve('@astrojs/compiler-rs')).href)
const fix = process.argv.includes('--fix')
const directories = process.argv.slice(2).filter(argument => argument !== '--fix')
const roots =
  directories.length > 0
    ? directories.map(directory => path.resolve(directory))
    : trees.map(tree => path.join(repoRoot, tree))
const excludedRoots = excluded.map(directory => path.join(repoRoot, directory, path.sep))
const isReviewed = (file, gap) =>
  reviewedLayouts.some(layout => layout.file === file && gap.context.includes(layout.context))

const astroFiles = async directory => {
  const entries = await readdir(directory, { recursive: true, withFileTypes: true })

  return entries
    .filter(entry => entry.isFile() && entry.name.endsWith('.astro'))
    .filter(entry => !excludedRoots.some(root => path.join(entry.parentPath, path.sep).startsWith(root)))
    .map(entry => path.join(entry.parentPath, entry.name))
    .sort()
}

let total = 0

for (const root of roots) {
  for (const file of await astroFiles(root)) {
    const source = await readFile(file, 'utf8')
    const repoFile = path.relative(repoRoot, file).split(path.sep).join('/')
    const gaps = findInlineWhitespaceGaps(source, parse(source).ast).filter(gap => !isReviewed(repoFile, gap))

    if (gaps.length === 0) continue

    total += gaps.length

    const relative = path.relative(process.cwd(), file)

    for (const gap of gaps) process.stdout.write(`${relative}:${gap.line}:${gap.column}  ${gap.context}\n`)
    if (fix) await writeFile(file, fixInlineWhitespaceGaps(source, gaps))
  }
}

if (total > 0 && !fix) {
  process.stderr.write(
    `\n${total} line breaks lose their space under Astro's JSX whitespace rules. Run \`pnpm run fix:inline-whitespace\` to add {' '}, or, when CSS already spaces them, record the layout in scripts/check-inline-whitespace.mjs.\n`
  )
  process.exitCode = 1
} else if (fix) {
  process.stdout.write(`\nAdded {' '} at ${total} line breaks.\n`)
}
