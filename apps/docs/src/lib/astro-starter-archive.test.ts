import { strFromU8, unzipSync } from 'fflate'
import { expect, test } from 'vitest'

import { buildAstroStarterArchive } from './astro-starter-archive'

test('ships a standalone source project with every route, its content, and installable dependencies', () => {
  const archive = unzipSync(buildAstroStarterArchive())
  const prefix = 'lumen-astro-starter/'

  for (const file of [
    'LICENSE',
    'README.md',
    'package.json',
    'pnpm-lock.yaml',
    'astro.config.mjs',
    'src/env.d.ts',
    'src/Starter.astro',
    'src/pages/index.astro',
    'src/pages/ecommerce.astro',
    'src/pages/dashboard.astro',
    'src/pages/portfolio.astro',
    'src/pages/blog/index.astro',
    'src/pages/blog/[slug].astro',
    'src/pages/404.astro',
    'src/pages/rss.xml.ts',
    'src/pages/robots.txt.ts',
    'src/content.config.ts',
    'src/site.ts'
  ]) {
    expect(archive[`${prefix}${file}`]?.length).toBeGreaterThan(0)
  }

  const manifest = archive[`${prefix}package.json`]
  expect(manifest).toBeDefined()
  if (!manifest) throw new Error('The starter manifest is missing from its download.')
  // Plain version ranges let npm and Bun install the download as well as pnpm.
  expect(strFromU8(manifest)).not.toMatch(/(?:workspace|catalog):/u)
  expect(Object.keys(archive).some(path => path.startsWith(`${prefix}src/content/blog/`) && path.endsWith('.md'))).toBe(
    true
  )
  expect(Object.keys(archive).every(path => path.startsWith(prefix))).toBe(true)
  expect(Object.keys(archive).some(path => /(?:node_modules|\.env|\/dist\/|\.astro\/)/u.test(path))).toBe(false)
  expect(buildAstroStarterArchive()).toEqual(buildAstroStarterArchive())
})
