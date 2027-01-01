import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { lumenActionGroups, lumenButtonLinkPresets, lumenButtonPresets } from '@santi020k/lumen-core'
import { strFromU8, unzipSync } from 'fflate'
import { expect, test } from 'vitest'

import { buttons, hero, links } from '../../../../examples/astro-starter/src/lib/buttons'
import { astroThemesUrl, starterSetupCommands, starterTemplate } from '../../../../examples/astro-starter/src/lib/setup'
import { appearanceModes, brandingModes, templateIds } from '../../../../examples/astro-starter/src/lib/site-config'
import { starterThemes } from '../../../../examples/astro-starter/src/scripts/themes'
import { buildAstroStarterArchive } from './astro-starter-archive'

test('the standalone starter matches shared button and link presets on Lumen 7.1', () => {
  expect(lumenActionGroups.hero).toMatchObject(hero)
  expect(lumenButtonLinkPresets).toMatchObject(links)
  expect(lumenButtonPresets).toMatchObject(buttons)
})

// Use the Git index independently of the download allowlist. New files must be
// reviewed for inclusion, including binary assets that cannot go through ?raw.
test('the ZIP matches every tracked starter file byte for byte', () => {
  const root = fileURLToPath(new URL('../../../../examples/astro-starter/', import.meta.url))
  const paths = execFileSync('git', ['ls-files', '-z', '--', '.'], { cwd: root, encoding: 'utf8' })
    .split('\0')
    .filter(Boolean)
  const archive = unzipSync(buildAstroStarterArchive())
  const prefix = 'lumen-astro-starter/'

  expect(Object.keys(archive).sort()).toEqual(paths.map(path => prefix + path).sort())
  const mismatches = paths.filter(path => {
    const bytes = archive[prefix + path]
    return !bytes || !readFileSync(join(root, path)).equals(bytes)
  })
  expect(mismatches).toEqual([])
})

test('the downloaded config references a local schema with the current starter options', () => {
  const archive = unzipSync(buildAstroStarterArchive())
  const json = (file: string): unknown => {
    const bytes = archive[`lumen-astro-starter/${file}`]
    if (!bytes) throw new Error(`Missing ${file}`)
    return JSON.parse(strFromU8(bytes))
  }
  const schema = json('site.config.schema.json')
  expect(json('site.config.json')).toHaveProperty('$schema', './site.config.schema.json')
  expect(schema).toHaveProperty('$defs.templateId.enum', templateIds)
  expect(schema).toHaveProperty('properties.branding.enum', brandingModes)
  expect(schema).toHaveProperty('properties.appearance.properties.mode.enum', appearanceModes)
  expect(schema).toHaveProperty(
    'properties.appearance.properties.theme.enum',
    starterThemes.map(theme => theme.value)
  )
})

test('ships a standalone source project with every route, its content, and installable dependencies', () => {
  const archive = unzipSync(buildAstroStarterArchive())
  const prefix = 'lumen-astro-starter/'

  for (const file of [
    'AGENTS.md',
    'CLAUDE.md',
    '.env.example',
    'env.mjs',
    'ci/verify.yml',
    'pawl.config.ts',
    'quality.yml',
    '.quality-version',
    'tilde.toml',
    'LICENSE',
    'README.md',
    'package.json',
    'pnpm-lock.yaml',
    'pnpm-workspace.yaml',
    'astro.config.mjs',
    'audit.mjs',
    'site.config.json',
    'site.config.schema.json',
    'setup.mjs',
    'production-check.mjs',
    'src/lib/site-config.ts',
    'src/lib/site-settings.ts',
    'src/lib/site-metadata.ts',
    'src/lib/site-config-file.ts',
    'src/lib/starter-routes.ts',
    'src/pages/apple-touch-icon.png.ts',
    'src/pages/og/[...slug].png.ts',
    'src/env.d.ts',
    'src/Starter.astro',
    'src/routes/home.astro',
    'src/routes/landing.astro',
    'src/routes/product.astro',
    'src/routes/project.astro',
    'src/content/projects/form.md',
    'src/lib/projects.ts',
    'src/lib/project-order.ts',
    'src/scripts/cart-store.ts',
    'src/scripts/product.ts',
    'src/scripts/palette-model.ts',
    'src/routes/ecommerce.astro',
    'src/routes/dashboard.astro',
    'src/routes/portfolio.astro',
    'src/routes/blog/index.astro',
    'src/routes/blog/[slug].astro',
    'src/pages/404.astro',
    'src/routes/rss.xml.ts',
    'src/pages/robots.txt.ts',
    'src/content.config.ts',
    'src/site.ts',
    'src/lib/lumen-styles.ts',
    'src/lib/setup.ts',
    'src/layouts/StarterLayout.astro',
    'src/components/NotFound.astro',
    'src/components/landing/BrandPalette.astro',
    'src/components/landing/HeroPreview.astro',
    'src/components/landing/Lighthouse.astro',
    'src/scripts/landing.ts',
    'src/scripts/palette.ts',
    'src/scripts/theme.ts',
    'src/scripts/themes.ts',
    'src/scripts/route-motion.ts',
    'src/styles/harbor.css',
    'src/styles/route-motion.css',
    'src/styles/theme-picker.css'
  ]) {
    expect(archive[`${prefix}${file}`]?.length).toBeGreaterThan(0)
  }

  const manifest = archive[`${prefix}package.json`]
  expect(manifest).toBeDefined()
  if (!manifest) throw new Error('The starter manifest is missing from its download.')
  // Plain version ranges let npm and Bun install the download as well as pnpm.
  const source = strFromU8(manifest)
  expect(source).not.toMatch(/(?:workspace|catalog|file|link):/u)
  const metadata: unknown = JSON.parse(source)
  for (const script of [
    'setup',
    'build:production',
    'check:production',
    'check',
    'lint',
    'format',
    'doctor',
    'spell',
    'quality:doctor',
    'validate:changed',
    'validate'
  ]) {
    expect(metadata).toHaveProperty(['scripts', script], expect.any(String))
  }
  for (const tool of ['astro-doctor', 'pawl', 'quality', 'tilde']) {
    expect(metadata).toHaveProperty(['devDependencies', `@santi020k/${tool}`], expect.any(String))
  }
  const pin = archive[`${prefix}.quality-version`]
  if (!pin) throw new Error('Missing Quality version pin.')
  const qualityVersion = strFromU8(pin).trim()
  expect(qualityVersion).toMatch(/^6\.\d+\.\d+$/u)
  expect(metadata).toHaveProperty(['devDependencies', '@santi020k/quality'], qualityVersion)
  const lockfile = archive[`${prefix}pnpm-lock.yaml`]

  if (!lockfile) throw new Error('The starter lockfile is missing from its download.')

  const lock = strFromU8(lockfile)

  expect(lock).toContain(`'@santi020k/quality@${qualityVersion}':`)
  for (const name of ['@santi020k/lumen-astro', '@santi020k/lumen-core']) {
    const specifier = lock.split(`      '${name}':\n        specifier: `)[1]?.split('\n')[0]

    expect(specifier).toMatch(/^\^7\.[1-9]\d*\./u)
    expect(metadata).toHaveProperty(['dependencies', name], specifier)
  }
  const barrelImports = Object.entries(archive)
    .filter(
      ([path, content]) => path.endsWith('.astro') && strFromU8(content).includes("from '@santi020k/lumen-astro'")
    )
    .map(([path]) => path)
  expect(barrelImports).toEqual([])
  expect(Object.keys(archive).some(path => path.startsWith(`${prefix}src/content/blog/`) && path.endsWith('.md'))).toBe(
    true
  )
  expect(Object.keys(archive).every(path => path.startsWith(prefix))).toBe(true)
  const paths = Object.keys(archive)
  expect(paths.filter(path => path.includes('.env'))).toEqual([`${prefix}.env.example`])
  expect(paths.some(path => /(?:node_modules|\/dist\/|\.astro\/|\.github\/workflows\/)/u.test(path))).toBe(false)
  expect(buildAstroStarterArchive()).toEqual(buildAstroStarterArchive())
})

test('distributed instructions match the shared CLI commands and Astro Themes listing', () => {
  const archive = unzipSync(buildAstroStarterArchive())
  const readme = archive['lumen-astro-starter/README.md']

  if (!readme) throw new Error('The starter README is missing from its download.')

  const instructions = strFromU8(readme)
  const agents = archive['lumen-astro-starter/AGENTS.md']
  const claude = archive['lumen-astro-starter/CLAUDE.md']
  if (!agents || !claude) throw new Error('Missing starter agent guidance.')

  expect(strFromU8(claude).trim()).toBe('@AGENTS.md')
  for (const manager of ['npm', 'pnpm']) {
    expect(instructions.split('\n')).toContain(`${manager} outdated`)
    expect(strFromU8(agents)).toContain(`\`${manager} run validate\``)
  }

  expect(instructions).toContain(astroThemesUrl)
  expect(starterTemplate).toBe('santi020k/lumen/examples/astro-starter')

  for (const command of starterSetupCommands) {
    expect(command.code).toContain(`--template ${starterTemplate} --install`)
    expect(instructions).toContain(command.code)
  }
})
