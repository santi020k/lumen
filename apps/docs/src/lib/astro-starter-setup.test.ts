import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import process from 'node:process'

import { unzipSync } from 'fflate'
import { expect, test } from 'vitest'

import { buildAstroStarterArchive } from './astro-starter-archive'

// Exercise the actual distribution without relying on the monorepo's dependencies.
const unpackStarter = () => {
  const directory = mkdtempSync(join(tmpdir(), 'lumen-astro-'))
  const cwd = join(directory, 'lumen-astro-starter')
  for (const [name, contents] of Object.entries(unzipSync(buildAstroStarterArchive()))) {
    const path = join(directory, name)
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, contents)
  }

  return {
    cleanup: () => {
      rmSync(directory, { recursive: true, force: true })
    },
    read: (file: string) => readFileSync(join(cwd, file), 'utf8'),
    write: (file: string, contents: string) => {
      writeFileSync(join(cwd, file), contents)
    },
    run: (script: string, input = '') =>
      spawnSync(process.execPath, [script], {
        cwd,
        env: { ...process.env, PUBLIC_SITE_URL: '', PUBLIC_BASE_PATH: '' },
        encoding: 'utf8',
        input,
        timeout: 5000
      })
  }
}

const portfolioSetup = (confirmation: string) =>
  [
    'portfolio',
    'Acacia',
    ...Array<string>(7).fill(''),
    '',
    '', // Branding and promotion
    '', // Header logo
    '',
    '',
    '',
    'n', // Images and metadata
    '',
    '',
    '',
    '', // Footer
    '',
    'paper',
    'dark',
    'n',
    confirmation,
    ''
  ].join('\n')

test('setup previews the selection, waits for confirmation and preserves custom data on reruns', ({
  onTestFinished
}) => {
  const starter = unpackStarter()
  onTestFinished(starter.cleanup)
  const file = 'site.config.json'
  const custom = {
    pages: { portfolio: { title: 'Our work', custom: true }, about: { title: 'About us' } },
    footer: { text: 'none', credit: false },
    brand: { extra: 'keep', author: { name: 'Acacia team' } },
    navigation: { labels: { portfolio: 'My projects' } },
    social: [{ label: 'Profile', href: 'https://acacia.test/a,b', extra: true }],
    custom: { analytics: false }
  }
  const before = JSON.stringify(custom)
  starter.write(file, before)
  starter.write('src/routes/dashboard.astro', 'My custom dashboard')

  const declined = starter.run('setup.mjs', portfolioSetup('no'))
  expect(declined.status).toBe(0)
  expect(declined.stdout).toContain('Preview')
  expect(declined.stdout).toContain('  /  Portfolio (home)')
  expect(declined.stdout).toContain('/work/[slug]')
  expect(declined.stdout).not.toContain('/portfolio')
  expect(declined.stdout).not.toContain('redirects to')
  expect(starter.read(file)).toBe(before)
  const accepted = starter.run('setup.mjs', portfolioSetup('yes'))
  expect(accepted.status).toBe(0)
  const saved = starter.read(file)
  expect(JSON.parse(saved)).toMatchObject({
    ...custom,
    brand: { ...custom.brand, name: 'Acacia' },
    templates: ['portfolio'],
    home: 'portfolio',
    appearance: { theme: 'paper', mode: 'dark' },
    features: { search: false }
  })
  expect(starter.run('setup.mjs', '\n'.repeat(40)).stdout).toContain('No changes')
  expect(starter.read(file)).toBe(saved)
  expect(starter.read('src/routes/dashboard.astro')).toBe('My custom dashboard')
})

// Templates, then name, short name, description, author, author URL, credit, locale, URL, branding, promotion.
const productionSetup = (logo: string, clear: string) =>
  [
    ...Array<string>(11).fill(''),
    logo, // Header logo
    '',
    '',
    '',
    '', // Icons, social image and page metadata
    '',
    '',
    '',
    '', // Footer
    '',
    '',
    '',
    '', // Social, theme, mode, search
    clear,
    'yes',
    ''
  ].join('\n')

test('setup picks a header logo and clears remaining Lumen branding only on request', ({ onTestFinished }) => {
  const starter = unpackStarter()
  onTestFinished(starter.cleanup)
  const file = 'site.config.json'
  const custom = {
    $schema: './site.config.schema.json',
    branding: 'production',
    templates: ['landing'],
    brand: { name: 'Acacia', extra: 'keep' },
    custom: { keep: true }
  }
  const before = JSON.stringify(custom)
  starter.write(file, before)

  const kept = starter.run('setup.mjs', '\n'.repeat(40))
  expect(kept.status).toBe(0)
  expect(kept.stdout).toContain('Lumen documentation')
  expect(kept.stdout).toContain('No changes')
  expect(starter.read(file)).toBe(before)

  const declined = starter.run('setup.mjs', productionSetup('', 'y').replace('\nyes\n', '\nno\n'))
  expect(declined.stdout).toContain('navigation.footerLinks')
  expect(starter.read(file)).toBe(before)

  const accepted = starter.run('setup.mjs', productionSetup('/logo.svg', 'y'))
  expect(accepted.status).toBe(0)
  expect(accepted.stdout).toContain('public/logo.svg does not exist yet')
  expect(accepted.stdout).toContain('Header logo: /logo.svg')
  const saved = starter.read(file)
  expect(JSON.parse(saved)).toEqual({
    ...custom,
    brand: { ...custom.brand, logo: '/logo.svg' },
    navigation: { footerLinks: [] },
    footer: { credit: false, colophon: false }
  })
  expect(() => starter.read('public/logo.svg')).toThrow()

  const rerun = starter.run('setup.mjs', '\n'.repeat(40))
  expect(rerun.stdout).not.toContain('Clear them?')
  expect(rerun.stdout).toContain('No changes')
  expect(starter.read(file)).toBe(saved)
})

test('setup leaves malformed files and interrupted sessions untouched', ({ onTestFinished }) => {
  const starter = unpackStarter()
  onTestFinished(starter.cleanup)
  const before = starter.read('site.config.json')
  expect(starter.run('setup.mjs', 'portfolio\n').status).not.toBe(0)
  expect(starter.read('site.config.json')).toBe(before)
  starter.write('site.config.json', '{')
  expect(starter.run('setup.mjs', portfolioSetup('yes')).status).not.toBe(0)
  expect(starter.read('site.config.json')).toBe('{')
})

test('readiness flags demo data and links only for selected templates', ({ onTestFinished }) => {
  const starter = unpackStarter()
  onTestFinished(starter.cleanup)
  starter.write('site.config.json', JSON.stringify({ templates: ['ecommerce'], url: 'https://example.org' }))
  const result = starter.run('production-check.mjs')
  expect(result.status).toBe(1)
  for (const value of ['example.org', 'products.ts', 'Newsletter.astro', 'Checkout'])
    expect(result.stdout).toContain(value)
  expect(result.stdout).not.toContain('ContactForm.astro')
  expect(result.stdout).not.toContain('src/content/blog')
})

test('production checks rendered metadata and local files without flagging hidden landing demos', ({
  onTestFinished
}) => {
  const starter = unpackStarter()
  onTestFinished(starter.cleanup)
  const config = {
    templates: ['landing'],
    branding: 'production',
    url: 'https://acacia.studio',
    brand: {
      name: 'Acacia',
      shortName: 'Studio',
      description: 'Architecture studio in Bogotá',
      author: { name: 'Acacia team', url: 'https://acacia.studio' }
    },
    navigation: { footerLinks: [] },
    footer: { credit: false },
    pages: { landing: { title: 'Free Astro Landing Page Template', image: '/missing.png' } }
  }
  starter.write('site.config.json', JSON.stringify(config))
  const result = starter.run('production-check.mjs')
  expect(result.status).toBe(1)
  expect(result.stdout).toContain('Free Astro Landing Page Template')
  expect(result.stdout).toContain('/missing.png')
  starter.write('site.config.json', JSON.stringify({ ...config, pages: {} }))
  expect(starter.run('production-check.mjs').status).toBe(0)
})
