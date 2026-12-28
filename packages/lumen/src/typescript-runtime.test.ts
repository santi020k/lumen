import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, test as it, vi } from 'vitest'

import {
  createTypeScriptLoader,
  incompatibleTypeScriptMessage,
  loadTypeScriptFrom,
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
    expect(incompatibleTypeScriptMessage).toContain('typescript-7@npm:typescript@~7.1.2')
  })

  it('retries after a module without a callable parser is replaced', () => {
    const runtime = { createSourceFile: () => undefined }
    const load = vi.fn().mockReturnValueOnce({ createSourceFile: false }).mockReturnValue(runtime)
    const loader = createTypeScriptLoader(load)

    expect(loader).toThrow(incompatibleTypeScriptMessage)
    expect(loader()).toBe(runtime)
    expect(load).toHaveBeenCalledTimes(2)
  })

  describe('looking in more than one place', () => {
    const parser = 'exports.createSourceFile = () => undefined\n'

    const withInstalls = async (
      installs: Record<string, string>,
      check: (origin: (name: string) => string) => void
    ): Promise<void> => {
      const root = await mkdtemp(join(tmpdir(), 'lumen-typescript-'))

      try {
        for (const [name, source] of Object.entries(installs)) {
          const directory = join(root, name, 'node_modules', 'typescript')

          await mkdir(directory, { recursive: true })
          await writeFile(join(directory, 'package.json'), JSON.stringify({ main: 'index.js', name: 'typescript' }))
          await writeFile(join(directory, 'index.js'), `${source}exports.origin = '${name}'\n`)
        }

        check(name => join(root, name, 'package.json'))
      } finally {
        await rm(root, { force: true, recursive: true })
      }
    }

    it("falls back to the project's compiler when Lumen runs from the npx cache", async () => {
      await withInstalls({ project: parser }, origin => {
        const loader = createTypeScriptLoader(() => loadTypeScriptFrom([origin('npx'), origin('project')]))

        expect(loader()).toMatchObject({ origin: 'project' })
      })
    })

    it('finds a compiler installed at the workspace root', async () => {
      await withInstalls({ workspace: parser }, origin => {
        expect(loadTypeScriptFrom([origin('npx'), origin(join('workspace', 'apps', 'web'))])).toMatchObject({
          origin: 'workspace'
        })
      })
    })

    it('prefers the compiler beside Lumen and skips one that cannot parse', async () => {
      await withInstalls({ lumen: parser, project: parser }, origin => {
        expect(loadTypeScriptFrom([origin('lumen'), origin('project')])).toMatchObject({ origin: 'lumen' })
      })
      await withInstalls({ lumen: "exports.version = '7.0.0'\n", project: parser }, origin => {
        expect(loadTypeScriptFrom([origin('lumen'), origin('project')])).toMatchObject({ origin: 'project' })
      })
    })

    it('names the unusable version before the missing one, and the one-off command when neither exists', async () => {
      await withInstalls({ project: "exports.version = '7.0.0'\n" }, origin => {
        expect(createTypeScriptLoader(() => loadTypeScriptFrom([origin('npx'), origin('project')]))).toThrow(
          incompatibleTypeScriptMessage
        )
      })
      await withInstalls({}, origin => {
        expect(createTypeScriptLoader(() => loadTypeScriptFrom([origin('npx'), origin('project')]))).toThrow(
          missingTypeScriptMessage
        )
      })
      expect(missingTypeScriptMessage).toContain('npx -p @santi020k/lumen -p typescript@6 lumen doctor')
    })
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
