import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

import { preProcessFile } from 'typescript'
import { describe, expect, test as it } from 'vitest'

const sourceDirectory = dirname(fileURLToPath(import.meta.url))

// Relative specifiers name the compiled `.js` file; the source is `.ts` or `.tsx`.
const resolveSource = (from: string, specifier: string): string | null => {
  const base = join(dirname(from), specifier.replace(/\.js$/u, ''))

  for (const candidate of [`${base}.ts`, `${base}.tsx`]) if (existsSync(candidate)) return candidate

  return null
}

interface EntryGraph {
  files: string[]
  packages: string[]
}

/** Every source module and package an entry reaches through static and dynamic imports. */
const readEntryGraph = (entry: string): EntryGraph => {
  const files = new Set<string>()
  const packages = new Set<string>()
  const pending = [join(sourceDirectory, entry)]

  for (let file = pending.pop(); file !== undefined; file = pending.pop()) {
    if (files.has(file)) continue

    files.add(file)

    const { importedFiles } = preProcessFile(readFileSync(file, 'utf8'), true, true)

    for (const { fileName } of importedFiles) {
      if (!fileName.startsWith('.')) {
        packages.add(fileName)
        continue
      }

      const resolved = resolveSource(file, fileName)

      if (resolved) pending.push(resolved)
      else files.add(join(dirname(file), fileName))
    }
  }

  return { files: [...files].map(file => relative(sourceDirectory, file)).sort(), packages: [...packages].sort() }
}

describe('React Native entry graphs', () => {
  const root = readEntryGraph('index.ts')

  it('keeps the icon catalog out of the root entry', () => {
    expect(root.files).not.toContain('icons.generated.tsx')
    expect(root.files).not.toContain('icon-catalog.tsx')
    expect(root.files).not.toContain('icons.ts')
    expect(root.files).not.toContain('static-icon-exports.generated.ts')
  })

  it('keeps phone code and libphonenumber-js out of the root entry', () => {
    expect(root.files.filter(file => file.includes('phone'))).toEqual([])
    expect(root.packages.filter(name => name.includes('phone'))).toEqual([])
  })

  it('keeps bundled font assets out of the root entry', () => {
    expect(root.files).not.toContain('theme-fonts.ts')
    expect(root.files.filter(file => file.endsWith('.ttf'))).toEqual([])
  })

  it('keeps the dot components out of the smaller entries', () => {
    const isDots = (name: string): boolean => name.startsWith('dot-') || name.includes('dot-model')

    for (const entry of ['foundations.ts', 'graphics.ts']) {
      const { files, packages } = readEntryGraph(entry)

      expect([...files, ...packages].filter(isDots)).toEqual([])
    }

    expect(root.files.filter(isDots)).not.toEqual([])
  })

  it('exposes the shared dot model to Metro even when it classifies an import as a require', () => {
    const manifest = JSON.parse(readFileSync(join(sourceDirectory, '../../core/package.json'), 'utf8')) as {
      exports: Record<string, { import?: string; 'react-native'?: string }>
    }

    const model = manifest.exports['./dot-model']

    expect(root.packages).toContain('@santi020k/lumen-core/dot-model')
    expect(model?.import).toBe('./dist/dot-model.js')
    expect(model?.['react-native']).toBe(model?.import)
  })

  it('serves the catalog from /icons and phone code from /phone', () => {
    const manifest = JSON.parse(readFileSync(join(sourceDirectory, '../package.json'), 'utf8')) as {
      exports: Record<string, { import?: string }>
    }

    expect(manifest.exports['./icons']?.import).toBe('./dist/icons.js')
    expect(manifest.exports['./phone']?.import).toBe('./dist/phone.js')

    expect(readEntryGraph('icons.ts').files).toEqual(
      expect.arrayContaining(['icon-catalog.tsx', 'icons.generated.tsx'])
    )

    const phone = readEntryGraph('phone.ts')

    expect(phone.files).toContain('phone-components.tsx')
    // React Native web is browser code: flags and the phone engine load on demand.
    expect(phone.packages).toEqual(
      expect.arrayContaining(['@santi020k/lumen-core/phone-flags', '@santi020k/lumen-core/phone-loader'])
    )
    expect(phone.packages).not.toContain('@santi020k/lumen-core/phone')
    expect(phone.packages).not.toContain('@santi020k/lumen-core/phone-flag-sources')
    expect(phone.packages).not.toContain('libphonenumber-js')
  })
})
