import { readdir, readFile } from 'node:fs/promises'

import { describe, expect, test as it, vi } from 'vitest'

import { createTypeScriptLoader, missingTypeScriptMessage, ts } from './typescript-runtime.js'

describe('lazy TypeScript loading', () => {
  it('loads TypeScript once and reuses it', () => {
    const runtime = { createSourceFile: () => undefined }
    const load = vi.fn(() => runtime)
    const loader = createTypeScriptLoader(load)

    expect(load).not.toHaveBeenCalled()
    expect(loader()).toBe(runtime)
    expect(loader()).toBe(runtime)
    expect(load).toHaveBeenCalledTimes(1)
  })

  it('explains how to install TypeScript when it cannot be resolved', () => {
    const missing = new Error("Cannot find module 'typescript'")
    const loader = createTypeScriptLoader(() => {
      throw missing
    })

    expect(loader).toThrow(missingTypeScriptMessage)
    expect(() => loader()).toThrow(expect.objectContaining({ cause: missing }))
  })

  it('rejects a module that is not the TypeScript compiler API', () => {
    expect(createTypeScriptLoader(() => ({}))).toThrow(missingTypeScriptMessage)
  })

  it('resolves the installed compiler', () => {
    expect(typeof ts().createSourceFile).toBe('function')
  })

  it('keeps every other module free of runtime typescript imports', async () => {
    const directory = new URL('./', import.meta.url)
    const files = (await readdir(directory)).filter(
      file => file.endsWith('.ts') && !file.endsWith('.test.ts') && file !== 'typescript-runtime.ts'
    )
    // Quotes end each import's specifier, so the clause match stays within one statement even
    // in files without semicolons.
    const runtimeImport = /^import\s+(?!type\b)[^'"]*?from\s+'typescript'/mu

    const offenders: string[] = []

    for (const file of files) {
      if (runtimeImport.test(await readFile(new URL(file, directory), 'utf8'))) offenders.push(file)
    }

    expect(offenders).toEqual([])
  })
})
