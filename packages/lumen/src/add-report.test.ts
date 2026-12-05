import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

import { afterEach, beforeEach, describe, expect, test as it, test } from 'vitest'

import { addLumenRegistryItems, type LumenAddReport, reactCompanionStyles } from './add-report.js'
import type { LumenRegistry, LumenRegistryFile } from './registry-types.js'

const execFileAsync = promisify(execFile)
const binPath = fileURLToPath(new URL('../bin/lumen.mjs', import.meta.url))
const distCliPath = fileURLToPath(new URL('../dist/cli.js', import.meta.url))
const reactPackageRoot = fileURLToPath(new URL('../../react/', import.meta.url))
const appRecipes = ['dashboard-shell', 'records-workbench', 'form-dialog'] as const

let cwd = ''

const inlineRegistry = (items: { files: LumenRegistryFile[]; name: string }[]): LumenRegistry => ({
  description: 'Inline test registry',
  items: items.map(({ files, name }) => ({ files, name, type: 'recipe' })),
  name: 'inline',
  packages: ['@santi020k/lumen-react'],
  version: 1
})

beforeEach(async () => {
  cwd = await mkdtemp(join(tmpdir(), 'lumen-add-report-'))
})

afterEach(async () => {
  await rm(cwd, { force: true, recursive: true })
})

const listFiles = async (directory: string): Promise<string[]> =>
  (await readdir(directory, { recursive: true, withFileTypes: true }))
    .filter(entry => entry.isFile())
    .map(entry => join(entry.parentPath, entry.name).slice(directory.length + 1))
    .sort()

// Every package stylesheet must be a real file behind a public React export.
const reactStylesheetExists = (specifier: string): boolean => {
  const prefix = '@santi020k/lumen-react/'

  if (!specifier.startsWith(prefix)) return false

  return existsSync(join(reactPackageRoot, specifier.slice(prefix.length)))
}

describe('lumen add with several items', () => {
  it('installs several recipes in one run and reports each one', async () => {
    const report = await addLumenRegistryItems([...appRecipes], { cwd, target: 'react' })

    expect(report.items.map(item => item.name)).toEqual([...appRecipes])
    expect(report.items.every(item => item.conflicts.length === 0 && item.skipped.length === 0)).toBe(true)
    expect(await listFiles(cwd)).toEqual([
      'src/lumen/dashboard-shell.css',
      'src/lumen/dashboard-shell.tsx',
      'src/lumen/form-dialog.tsx',
      'src/lumen/records-workbench.tsx'
    ])
    expect(report.items.flatMap(item => item.added).sort()).toEqual(await listFiles(cwd))
  })

  it('installs a repeated name once', async () => {
    const report = await addLumenRegistryItems(['form-dialog', 'FormDialog', 'form-dialog'], {
      cwd,
      dryRun: true,
      target: 'react'
    })

    expect(report.items.map(item => item.name)).toEqual(['form-dialog'])
  })

  it('writes one copy of a file that several recipes share', async () => {
    const report = await addLumenRegistryItems(['saas-admin', 'analytics-dashboard'], { cwd, target: 'react' })
    const [saasAdmin, analytics] = report.items

    expect(saasAdmin?.added).toContain('src/lumen/lumen-template.css')
    expect(analytics?.files).toContain('src/lumen/lumen-template.css')
    expect(analytics?.added).not.toContain('src/lumen/lumen-template.css')
    // Both templates import the shared stylesheet themselves.
    expect(report.cssImports).not.toContain('./lumen/lumen-template.css')
  })
})

describe('all-or-nothing validation', () => {
  it.each([
    [['dashboard-shell', 'missing-recipe', 'form-dialog'], 'Unknown Lumen registry item: missing-recipe.'],
    [['missing-one', 'form-dialog', 'missing-two'], 'Unknown Lumen registry items: missing-one, missing-two.']
  ])('writes nothing when %j names an unknown item', async (names, message) => {
    await expect(addLumenRegistryItems(names, { cwd, target: 'react' })).rejects.toThrow(message)
    await expect(addLumenRegistryItems(names, { cwd, target: 'react' })).rejects.toThrow('lumen list recipes')
    expect(await listFiles(cwd)).toEqual([])
  })

  it('writes nothing when one recipe has no starter for the target', async () => {
    await expect(addLumenRegistryItems(['form-dialog', 'editorial'], { cwd, target: 'react' })).rejects.toThrow(
      'Registry recipe "editorial" does not have react starter files yet.'
    )
    expect(await listFiles(cwd)).toEqual([])
  })

  it('writes nothing when two items install different files at one path', async () => {
    const registry = inlineRegistry([
      { files: [{ path: 'src/lumen/shared.ts', source: 'export const a = 1\n' }], name: 'first' },
      { files: [{ path: 'src/lumen/shared.ts', source: 'export const b = 2\n' }], name: 'second' }
    ])

    await expect(addLumenRegistryItems(['first', 'second'], { cwd, registry, target: 'react' })).rejects.toThrow(
      'first and second install different versions of src/lumen/shared.ts.'
    )
    expect(await listFiles(cwd)).toEqual([])
  })

  it('checks every existing file before writing with --fail-on-conflict', async () => {
    await mkdir(join(cwd, 'src/lumen'), { recursive: true })
    await writeFile(join(cwd, 'src/lumen/form-dialog.tsx'), 'local edit\n')

    await expect(
      addLumenRegistryItems(['dashboard-shell', 'form-dialog'], { conflict: 'error', cwd, target: 'react' })
    ).rejects.toThrow('Refusing to overwrite existing file: src/lumen/form-dialog.tsx')
    expect(await listFiles(cwd)).toEqual(['src/lumen/form-dialog.tsx'])
  })

  it('keeps per-file skip and merge behavior for each item', async () => {
    await mkdir(join(cwd, 'src/lumen'), { recursive: true })
    await writeFile(join(cwd, 'src/lumen/form-dialog.tsx'), 'local edit\n')

    const skipped = await addLumenRegistryItems(['dashboard-shell', 'form-dialog'], { cwd, target: 'react' })

    expect(skipped.items[1]?.skipped).toEqual(['src/lumen/form-dialog.tsx'])
    expect(skipped.items[0]?.added).toContain('src/lumen/dashboard-shell.tsx')

    const merged = await addLumenRegistryItems(['dashboard-shell', 'form-dialog'], {
      conflict: 'merge',
      cwd,
      target: 'react'
    })

    expect(merged.items[0]?.skipped).toEqual(['src/lumen/dashboard-shell.css', 'src/lumen/dashboard-shell.tsx'])
    expect(merged.items[1]?.conflicts.map(conflict => conflict.path)).toEqual(['src/lumen/form-dialog.tsx'])
    expect(await readFile(join(cwd, 'src/lumen/form-dialog.tsx'), 'utf8')).toBe('local edit\n')
  })
})

describe('next steps', () => {
  it('deduplicates packages, stylesheets and module imports across recipes', async () => {
    const report = await addLumenRegistryItems([...appRecipes], { cwd, dryRun: true, target: 'react' })

    expect(await listFiles(cwd)).toEqual([])
    expect(report.dryRun).toBe(true)
    expect(report.importBase).toBe('src')
    expect(report.dependencies).toEqual(['@santi020k/lumen-react', '@santi020k/lumen-core'])
    expect(report.installCommand).toBe('npm install @santi020k/lumen-react @santi020k/lumen-core')

    expect(report.cssImports[0]).toBe('@santi020k/lumen-react/styles/foundation.css')
    expect(report.cssImports.at(-1)).toBe('./lumen/dashboard-shell.css')
    expect(new Set(report.cssImports).size).toBe(report.cssImports.length)
    expect(report.cssImports.filter(sheet => sheet.endsWith('/button.css'))).toHaveLength(1)
    expect(report.cssImports).toEqual(
      expect.arrayContaining([
        '@santi020k/lumen-react/styles/components/sidebar.css',
        '@santi020k/lumen-react/styles/components/dialog-form.css',
        '@santi020k/lumen-react/styles/components/native-select.css',
        '@santi020k/lumen-react/styles/data-table-view.css'
      ])
    )

    expect(
      report.cssImports.filter(specifier => !specifier.startsWith('./') && !reactStylesheetExists(specifier))
    ).toEqual([])

    expect(report.moduleImports).toEqual([
      {
        exports: ['DashboardShell'],
        item: 'dashboard-shell',
        path: 'src/lumen/dashboard-shell.tsx',
        specifier: './lumen/dashboard-shell.js',
        typeExports: ['DashboardShellProps']
      },
      {
        exports: ['RecordsWorkbench', 'RecordsWorkbenchDemo'],
        item: 'records-workbench',
        path: 'src/lumen/records-workbench.tsx',
        specifier: './lumen/records-workbench.js',
        typeExports: ['WorkbenchRecord', 'RecordsWorkbenchProps']
      },
      {
        exports: ['FormDialogRecipe'],
        item: 'form-dialog',
        path: 'src/lumen/form-dialog.tsx',
        specifier: './lumen/form-dialog.js',
        typeExports: ['FormDialogRecipeProps']
      }
    ])
    expect(report.instructions.find(entry => entry.text.includes('DashboardShell'))?.items).toEqual(['dashboard-shell'])
  })

  it('merges identical setup instructions and lists only entry modules', async () => {
    const report = await addLumenRegistryItems(['records-workbench', 'ai-workbench'], {
      cwd,
      dryRun: true,
      target: 'react'
    })

    const texts = report.instructions.map(entry => entry.text)

    expect(new Set(texts).size).toBe(texts.length)
    expect(report.instructions[0]?.items).toEqual(['records-workbench', 'ai-workbench'])
    // conversation.ts and conversation-attachments.tsx are imported by ai-workbench.tsx.
    expect(report.moduleImports.map(entry => entry.path)).toEqual([
      'src/lumen/records-workbench.tsx',
      'src/lumen/ai-workbench.tsx'
    ])
  })

  it('leaves out stylesheets an installed module already imports', async () => {
    const wrapper = await addLumenRegistryItems(['Button'], { cwd, dryRun: true, target: 'react' })

    expect(wrapper.cssImports).toEqual([])
    expect(wrapper.moduleImports).toEqual([
      expect.objectContaining({ exports: ['Button'], specifier: './lumen/button.js', typeExports: ['ButtonProps'] })
    ])

    const search = await addLumenRegistryItems(['site-search-dialog'], { cwd, dryRun: true, target: 'react' })

    expect(search.cssImports).not.toContain('./lumen/site-search-dialog.css')
    expect(search.cssImports).not.toContain('@santi020k/lumen-react/styles/components/dialog.css')
    expect(search.cssImports[0]).toBe('@santi020k/lumen-react/styles/foundation.css')
  })

  it('follows stylesheet @import rules between installed files', async () => {
    const report = await addLumenRegistryItems(['media-workspace'], { cwd, dryRun: true, target: 'react' })

    // media-workspace.css imports the layout stylesheet and the core glass effect itself.
    expect(report.cssImports).toContain('./lumen/media-workspace.css')
    expect(report.cssImports).not.toContain('./lumen/media-workspace-layout.css')
    expect(report.dependencies).toContain('@santi020k/lumen-core')
  })

  it('reports default imports for Astro and component tags for Elements', async () => {
    const astro = await addLumenRegistryItems(['dashboard-shell'], { cwd, dryRun: true, target: 'astro' })

    expect(astro.dependencies[0]).toBe('@santi020k/lumen-astro')
    expect(astro.cssImports.some(sheet => sheet.startsWith('@santi020k/'))).toBe(false)
    expect(astro.moduleImports).toEqual([
      expect.objectContaining({ defaultExport: 'DashboardShell', specifier: './lumen/dashboard-shell.astro' })
    ])

    const elements = await addLumenRegistryItems(['dashboard-shell'], { cwd, dryRun: true, target: 'elements' })

    expect(elements.cssImports).toContain('@santi020k/lumen-elements/styles/components/sidebar.css')
    // The markup links its own stylesheet.
    expect(elements.cssImports).not.toContain('./lumen/dashboard-shell.css')
  })

  it('reads adversarial sources in linear time without failing the install', async () => {
    const registry = inlineRegistry([
      {
        files: [
          { path: 'src/lumen/deep.tsx', source: `${'('.repeat(20_000)}0${')'.repeat(20_000)}` },
          { path: 'src/lumen/tags.html', source: `${'<lumen-'.repeat(50_000)}<lumen-${'a'.repeat(100_000)}` },
          { path: 'src/lumen/page.astro', source: `---\n${'import x\n'.repeat(20_000)}` },
          { path: 'src/lumen/page.css', source: `${'@import url( '.repeat(50_000)}"${'a'.repeat(100_000)}` }
        ],
        name: 'adversarial'
      }
    ])

    const started = performance.now()
    const report = await addLumenRegistryItems(['adversarial'], { cwd, dryRun: true, registry, target: 'elements' })

    expect(performance.now() - started).toBeLessThan(5000)
    expect(report.cssImports).toEqual(['@santi020k/lumen-elements/styles/foundation.css', './lumen/page.css'])
    expect(report.moduleImports).toEqual([
      expect.objectContaining({ defaultExport: 'Page', path: 'src/lumen/page.astro' })
    ])
  })

  it('uses the package manager of the nearest lockfile', async () => {
    await writeFile(join(cwd, 'pnpm-lock.yaml'), "lockfileVersion: '9.0'\n")

    const report = await addLumenRegistryItems(['metric-card'], { cwd, dryRun: true, target: 'react' })

    expect(report.installCommand).toBe('pnpm add @santi020k/lumen-react')
  })

  it('keeps the documented JSON shape', async () => {
    const report = await addLumenRegistryItems(['form-dialog'], { cwd, dryRun: true, target: 'react' })
    const parsed: unknown = JSON.parse(JSON.stringify(report))

    expect(Object.keys(report).sort()).toEqual([
      'cssImports',
      'dependencies',
      'dryRun',
      'importBase',
      'installCommand',
      'instructions',
      'items',
      'moduleImports',
      'target'
    ])
    expect(parsed).toEqual<LumenAddReport>({
      ...report,
      items: [
        {
          added: ['src/lumen/form-dialog.tsx'],
          conflicts: [],
          files: ['src/lumen/form-dialog.tsx'],
          merged: [],
          name: 'form-dialog',
          skipped: [],
          type: 'recipe'
        }
      ],
      target: 'react'
    })
  })
})

test('declares the controls each React companion renders', async () => {
  const sources = {
    DataTableSavedViews: ['data-table-saved-views.tsx'],
    DataTableView: ['data-table-view.tsx', 'data-table-layout.tsx', 'data-table-range.tsx', 'data-table-selection.tsx'],
    RecordEditor: ['record-editor.tsx']
  } as const

  const readBindings = (source: string, from: string): string[] => {
    const end = source.indexOf(`} from '${from}'`)

    if (end < 0) return []

    return source
      .slice(source.lastIndexOf('import {', end) + 8, end)
      .split(',')
      .map(binding => binding.trim())
      .filter(binding => binding && !binding.startsWith('type '))
  }

  const declared: Record<string, string[]> = {}
  const renderedByName: Record<string, string[]> = {}

  for (const [name, files] of Object.entries(sources)) {
    const rendered = new Set<string>()

    for (const file of files) {
      const source = await readFile(join(reactPackageRoot, 'src', file), 'utf8')

      const bindings = [...readBindings(source, './components.js'), ...readBindings(source, './change-summary.js')]

      for (const binding of bindings) rendered.add(binding)
    }

    declared[name] = [...(reactCompanionStyles[name]?.components ?? [])].sort()
    renderedByName[name] = [...rendered].sort()
  }

  expect(declared).toEqual(renderedByName)

  // ToastProvider renders the toast viewport markup itself.
  const toastProvider = await readFile(join(reactPackageRoot, 'src/toast-provider.tsx'), 'utf8')

  expect(toastProvider).toContain('className="ui-tvp"')
  expect(reactCompanionStyles.ToastProvider?.components).toEqual(['ToastViewport'])
})

describe.skipIf(!existsSync(distCliPath))('lumen CLI', () => {
  test('adds several recipes and prints the next steps as text and JSON', async () => {
    const { stdout } = await execFileAsync(process.execPath, [
      binPath,
      'add',
      ...appRecipes,
      '--target',
      'react',
      '--cwd',
      cwd,
      '--dry-run'
    ])

    expect(stdout).toContain('Would add dashboard-shell')
    expect(stdout).toContain('Next\n1. Install packages:')
    expect(stdout).toContain("import '@santi020k/lumen-react/styles/foundation.css'")
    expect(stdout).toContain("import { DashboardShell } from './lumen/dashboard-shell.js'")

    const json = await execFileAsync(process.execPath, [
      binPath,
      'add',
      ...appRecipes,
      '--target',
      'react',
      '--cwd',
      cwd,
      '--json'
    ])

    const report: unknown = JSON.parse(json.stdout)

    expect(report).toMatchObject({ dryRun: false, target: 'react' })
    expect(await listFiles(cwd)).toContain('src/lumen/records-workbench.tsx')
  }, 30_000)

  test.each([
    [['form-dialog', 'not-a-recipe', '--target', 'react'], 'Unknown Lumen registry item: not-a-recipe'],
    [['form-dialog', '--target', 'vue'], 'Unknown Lumen add target: vue']
  ])(
    'exits with an error and writes nothing for add %j',
    async (args, message) => {
      const failure = execFileAsync(process.execPath, [binPath, 'add', ...args, '--cwd', cwd])

      await expect(failure).rejects.toMatchObject({ code: 1 })
      await expect(failure).rejects.toHaveProperty('stderr', expect.stringContaining(message))
      expect(await listFiles(cwd)).toEqual([])
    },
    30_000
  )

  test('lists React recipes as text and JSON and rejects an unknown filter', async () => {
    const text = await execFileAsync(process.execPath, [binPath, 'list', 'recipes', '--target', 'react'])

    expect(text.stdout).toContain('lumen add <recipe> [<recipe>...] --target react')
    expect(text.stdout).toContain('\nform-dialog: ')

    const json = await execFileAsync(process.execPath, [binPath, 'list', 'recipes', '--target', 'react', '--json'])
    const recipes: unknown = JSON.parse(json.stdout)

    expect(recipes).toEqual(expect.arrayContaining([expect.objectContaining({ name: 'metric-card' })]))

    const failure = execFileAsync(process.execPath, [binPath, 'list', 'widgets'])

    await expect(failure).rejects.toMatchObject({ code: 1 })
    await expect(failure).rejects.toHaveProperty('stderr', expect.stringContaining('Unknown list filter: widgets'))
  }, 30_000)
})
