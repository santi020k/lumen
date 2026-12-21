import { readdir, readFile } from 'node:fs/promises'

import { describe, expect, test as it, vi } from 'vitest'

import {
  createTypeScriptLoader,
  incompatibleTypeScriptMessage,
  missingTypeScriptMessage,
  ts
} from './typescript-runtime.js'

describe('lazy TypeScript loading', () => {
  it.each(['5.9.3', '6.0.3'])('loads the TypeScript %s compiler API once and reuses it', version => {
    const runtime = { createSourceFile: () => undefined, version }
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
    expect(missingTypeScriptMessage).toContain('typescript@6')
    expect(() => loader()).toThrow(expect.objectContaining({ cause: missing }))
  })

  it('explains how to retain the TypeScript 7 compiler alongside the supported API', () => {
    const loader = createTypeScriptLoader(() => ({ version: '7.0.0' }))

    expect(loader).toThrow(incompatibleTypeScriptMessage)
    expect(incompatibleTypeScriptMessage).toContain('createSourceFile')
    expect(incompatibleTypeScriptMessage).toContain('typescript@6')
    expect(incompatibleTypeScriptMessage).toContain('separate alias')
    expect(incompatibleTypeScriptMessage).toContain('typescript@npm:@typescript/typescript6')
    expect(incompatibleTypeScriptMessage).toContain('typescript-7@npm:typescript@7')
  })

  it('retries after a module without a callable parser is replaced', () => {
    const runtime = { createSourceFile: () => undefined }
    const load = vi.fn().mockReturnValueOnce({ createSourceFile: false }).mockReturnValue(runtime)
    const loader = createTypeScriptLoader(load)

    expect(loader).toThrow(incompatibleTypeScriptMessage)
    expect(loader()).toBe(runtime)
    expect(load).toHaveBeenCalledTimes(2)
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
