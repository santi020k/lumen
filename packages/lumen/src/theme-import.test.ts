import { mkdir, mkdtemp, readdir, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterEach, beforeEach, describe, expect, test as it } from 'vitest'

import { brandPaletteName, formatLumenThemeImport, importLumenBrandTheme, readBrandSeeds } from './theme-import.js'

let root = ''

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'lumen-theme-import-'))
})

afterEach(async () => {
  await rm(root, { force: true, recursive: true })
})

const brand = (value: unknown) => writeFile(join(root, 'brand.json'), JSON.stringify(value))

describe('readBrandSeeds', () => {
  it('reads top-level fields and a colors object with common aliases', () => {
    expect(
      readBrandSeeds({ name: 'Acme Co.', primary: '#4f46e5', secondary: '#f59e0b', contrast: 'AAA' }, 'x')
    ).toEqual({
      name: 'acme-co',
      seeds: { accent: '#f59e0b', brand: '#4f46e5', contrast: 'AAA' }
    })
    expect(readBrandSeeds({ colors: { brand: '220 80% 40%' } }, 'fallback')).toEqual({
      name: 'fallback',
      seeds: { brand: '220 80% 40%' }
    })
  })

  it.each([
    [[], 'must contain an object'],
    [{ name: 'acme' }, 'needs a brand or primary color'],
    [{ brand: '#000', contrast: 'A' }, 'contrast must be'],
    [{ brand: '#000', actions: 'accent' }, 'actions must be'],
    [{ brand: '#000', neutralHue: '12' }, 'neutralHue must be a number'],
    [{ brand: '#000', brandGradient: {} }, 'brandGradient needs a "to" color']
  ])('rejects %j', (value, message) => {
    expect(() => readBrandSeeds(value, 'brand')).toThrow(message)
  })

  it('makes palette names safe and bounded', () => {
    expect(brandPaletteName('  9 Lives / Studio!! ')).toBe('lives-studio')
    expect(brandPaletteName('x'.repeat(200))).toHaveLength(48)
    expect(() => brandPaletteName('123')).toThrow('at least one letter')
  })
})

describe('importLumenBrandTheme', () => {
  it('previews the stylesheet with --dry-run and writes nothing', async () => {
    await brand({ name: 'acme', brand: '#4f46e5' })

    const report = await importLumenBrandTheme('brand.json', { cwd: root, dryRun: true })

    expect(report).toMatchObject({ name: 'acme', output: join('src', 'styles', 'lumen-acme.css'), status: 'planned' })
    expect(report.css).toContain('[data-lumen-palette="acme"]')
    expect(await readdir(root)).toEqual(['brand.json'])
    expect(formatLumenThemeImport(report)).toContain('Dry run: would write')
  })

  it('creates the stylesheet, then never overwrites it without --force', async () => {
    await brand({ name: 'acme', brand: '#4f46e5' })

    const created = await importLumenBrandTheme('brand.json', { cwd: root })
    const target = join(root, created.output)

    expect(created.status).toBe('created')
    expect(await readFile(target, 'utf8')).toBe(created.css)

    await writeFile(target, '/* edited by hand */\n')

    const repeated = await importLumenBrandTheme('brand.json', { cwd: root })

    expect(repeated.status).toBe('exists')
    expect(await readFile(target, 'utf8')).toBe('/* edited by hand */\n')

    const forced = await importLumenBrandTheme('brand.json', { cwd: root, force: true })

    expect(forced.status).toBe('overwritten')
    expect(await readFile(target, 'utf8')).toBe(forced.css)
  })

  it('overwrites with --force without touching a preexisting temporary file', async () => {
    await brand({ name: 'acme', brand: '#4f46e5' })
    await mkdir(join(root, 'src', 'styles'), { recursive: true })

    const stale = join(root, 'src', 'styles', `.lumen-acme.css.lumen-theme-${process.pid}.tmp`)

    await writeFile(join(root, 'src', 'styles', 'lumen-acme.css'), '/* old */\n')
    await writeFile(stale, 'not ours')

    const forced = await importLumenBrandTheme('brand.json', { cwd: root, force: true })

    expect(forced.status).toBe('overwritten')
    expect(await readFile(stale, 'utf8')).toBe('not ours')
    expect((await readdir(join(root, 'src', 'styles')))).toHaveLength(2)
  })

  it('refuses an output outside the project or through a symbolic link', async () => {
    const outside = await mkdtemp(join(tmpdir(), 'lumen-theme-outside-'))

    try {
      await brand({ name: 'acme', brand: '#4f46e5' })
      await mkdir(join(root, 'src'))
      await symlink(outside, join(root, 'src', 'linked'))

      await expect(importLumenBrandTheme('brand.json', { cwd: root, out: '../theme.css' })).rejects.toThrow(
        'inside the project'
      )
      await expect(importLumenBrandTheme('brand.json', { cwd: root, out: 'src/linked/theme.css' })).rejects.toThrow(
        'inside the project'
      )
      expect(await readdir(outside)).toEqual([])
    } finally {
      await rm(outside, { force: true, recursive: true })
    }
  })

  it('reports invalid JSON with the file name', async () => {
    await writeFile(join(root, 'brand.json'), '{')

    await expect(importLumenBrandTheme('brand.json', { cwd: root })).rejects.toThrow('brand.json is not valid JSON')
  })
})
