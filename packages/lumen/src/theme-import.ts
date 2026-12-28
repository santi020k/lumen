import { lstat, mkdir, readFile, realpath, stat, writeFile } from 'node:fs/promises'
import { basename, dirname, extname, join, relative, resolve, sep } from 'node:path'

import {
  auditLumenPalette,
  createLumenPalette,
  exportLumenPaletteCss,
  type LumenPaletteSeeds
} from '@santi020k/lumen-core'

import { replaceFileAtomically } from './atomic-write.js'
import { terminalLine } from './terminal-output.js'

export interface LumenThemeImportOptions {
  cwd?: string
  dryRun?: boolean
  force?: boolean
  /** Output stylesheet, relative to cwd. Defaults to src/styles/lumen-<name>.css. */
  out?: string
}

export interface LumenThemeImportReport {
  name: string
  source: string
  output: string
  seeds: LumenPaletteSeeds
  css: string
  healthy: boolean
  findings: { scheme: 'dark' | 'light'; rule: string; message: string }[]
  status: 'created' | 'overwritten' | 'planned' | 'exists'
  instructions: string[]
}

const maxBrandFileBytes = 1024 * 1024

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const stringField = (record: Record<string, unknown>, keys: readonly string[]): string | undefined => {
  for (const key of keys) {
    const value = record[key]

    if (typeof value === 'string' && value.trim()) return value.trim()
  }

  return undefined
}

const numberField = (record: Record<string, unknown>, key: string): number | undefined => {
  const value = record[key]

  if (value === undefined) return undefined

  if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error(`brand.json ${key} must be a number.`)

  return value
}

/** Lowercase letters, digits and hyphens, starting with a letter, as Lumen palette names require. */
export const brandPaletteName = (value: string): string => {
  let name = ''

  for (const character of value.toLowerCase()) {
    if (/[a-z0-9]/u.test(character)) name += character
    else if (!name.endsWith('-')) name += '-'
  }

  name = name.replace(/^[^a-z]+/u, '').slice(0, 48)

  while (name.endsWith('-')) name = name.slice(0, -1)

  if (!name) throw new Error('brand.json needs a name with at least one letter, such as "acme".')

  return name
}

/**
 * Reads the seeds from a brand file. Accepts top-level fields or a `colors` object, with common aliases:
 * brand or primary, accent or secondary.
 */
export const readBrandSeeds = (value: unknown, fallbackName: string): { name: string; seeds: LumenPaletteSeeds } => {
  if (!isRecord(value)) throw new Error('brand.json must contain an object.')

  const colors = isRecord(value.colors) ? value.colors : {}
  const brand = stringField(value, ['brand', 'primary']) ?? stringField(colors, ['brand', 'primary'])

  if (!brand) throw new Error('brand.json needs a brand or primary color, such as "#4f46e5".')

  const accent = stringField(value, ['accent', 'secondary']) ?? stringField(colors, ['accent', 'secondary'])
  const neutralHue = numberField(value, 'neutralHue')
  const neutralTint = numberField(value, 'neutralTint')
  const contrast = value.contrast

  if (contrast !== undefined && contrast !== 'AA' && contrast !== 'AAA')
    throw new Error('brand.json contrast must be "AA" or "AAA".')

  const actions = value.actions

  if (actions !== undefined && actions !== 'brand' && actions !== 'ink')
    throw new Error('brand.json actions must be "brand" or "ink".')

  const gradient = value.brandGradient
  let brandGradient: LumenPaletteSeeds['brandGradient']

  if (gradient !== undefined) {
    const to = isRecord(gradient) ? stringField(gradient, ['to']) : undefined

    if (!isRecord(gradient) || !to) throw new Error('brand.json brandGradient needs a "to" color.')

    const via = stringField(gradient, ['via'])
    const angle = numberField(gradient, 'angle')

    brandGradient = { to, ...(via ? { via } : {}), ...(angle === undefined ? {} : { angle }) }
  }

  return {
    name: brandPaletteName(stringField(value, ['name', 'id']) ?? fallbackName),
    seeds: {
      brand,
      ...(accent ? { accent } : {}),
      ...(actions ? { actions } : {}),
      ...(brandGradient ? { brandGradient } : {}),
      ...(contrast ? { contrast } : {}),
      ...(neutralHue === undefined ? {} : { neutralHue }),
      ...(neutralTint === undefined ? {} : { neutralTint })
    }
  }
}

const isInside = (root: string, path: string): boolean => path === root || path.startsWith(`${root}${sep}`)

const pathExists = async (path: string): Promise<boolean> => {
  try {
    await lstat(path)

    return true
  } catch {
    return false
  }
}

/** The nearest existing ancestor must resolve inside the project, so a symbolic link cannot redirect the write. */
const assertWritableInside = async (root: string, target: string): Promise<void> => {
  if (!isInside(root, target)) throw new Error('The theme output must stay inside the project directory.')

  const realRoot = await realpath(root)
  let current = target

  while (!(await pathExists(current))) current = dirname(current)

  const details = await lstat(current)

  if (current === target && (details.isSymbolicLink() || !details.isFile()))
    throw new Error(`${relative(root, target)} is not a regular file. Choose another --out path.`)

  if (!isInside(realRoot, await realpath(current)))
    throw new Error('The theme output must stay inside the project directory.')
}

/**
 * Generates a Lumen palette stylesheet from a brand file. Never overwrites an existing file unless force is
 * set, and dryRun prints the stylesheet without writing.
 */
export const importLumenBrandTheme = async (
  brandFile: string,
  options: LumenThemeImportOptions = {}
): Promise<LumenThemeImportReport> => {
  const root = resolve(options.cwd ?? process.cwd())
  const sourcePath = resolve(root, brandFile)
  const details = await stat(sourcePath)

  if (!details.isFile()) throw new Error(`${brandFile} is not a file.`)

  if (details.size > maxBrandFileBytes) throw new Error(`${brandFile} is larger than 1 MB.`)

  let value: unknown

  try {
    value = JSON.parse(await readFile(sourcePath, 'utf8'))
  } catch (error) {
    throw new Error(`${brandFile} is not valid JSON: ${error instanceof Error ? error.message : String(error)}`, {
      cause: error
    })
  }

  const { name, seeds } = readBrandSeeds(value, basename(sourcePath, extname(sourcePath)))
  const palette = createLumenPalette(seeds)
  const audit = auditLumenPalette(palette)
  const css = `/* Generated by lumen theme import from ${basename(sourcePath)}. Edit the brand file and rerun to update. */\n${exportLumenPaletteCss(name, palette)}\n`
  const target = resolve(root, options.out ?? join('src', 'styles', `lumen-${name}.css`))
  const output = relative(root, target)

  await assertWritableInside(root, target)

  const exists = await pathExists(target)

  let status: LumenThemeImportReport['status'] = 'planned'

  if (!options.dryRun) {
    if (exists && !options.force) status = 'exists'
    else {
      await mkdir(dirname(target), { recursive: true })

      if (exists) {
        await replaceFileAtomically(target, css, { label: 'lumen-theme' })

        status = 'overwritten'
      } else {
        await writeFile(target, css, { encoding: 'utf8', flag: 'wx' })

        status = 'created'
      }
    }
  }

  const findings = (['light', 'dark'] as const).flatMap(scheme =>
    audit[scheme].findings.map(item => ({ message: item.message, rule: item.rule, scheme }))
  )

  return {
    css,
    findings,
    healthy: audit.healthy,
    instructions: [
      `Import ${output} after the Lumen stylesheet.`,
      `Add data-lumen-palette="${name}" to <html>, or to any element to scope the palette.`,
      'Run lumen doctor to confirm the setup.'
    ],
    name,
    output,
    seeds,
    source: relative(root, sourcePath) || brandFile,
    status
  }
}

export const formatLumenThemeImport = (report: LumenThemeImportReport): string => {
  const heading = {
    created: `Created ${report.output} with the ${report.name} palette.`,
    exists: `${report.output} already exists. Nothing was written; pass --force to replace it or --out to choose another file.`,
    overwritten: `Replaced ${report.output} with the ${report.name} palette.`,
    planned: `Dry run: would write ${report.output} with the ${report.name} palette.`
  }[report.status]

  return [
    heading,
    report.healthy
      ? 'Contrast: every text and action pair passes in light and dark.'
      : 'Contrast: some pairs need review.',
    ...report.findings.map(item => `  [${item.scheme}] ${item.rule}: ${item.message}`),
    ...(report.status === 'planned' ? ['', report.css.trimEnd()] : []),
    '',
    'Next:',
    ...report.instructions.map((line, index) => `  ${index + 1}. ${line}`)
  ]
    .flatMap(line => line.split('\n'))
    .map(terminalLine)
    .join('\n')
}
