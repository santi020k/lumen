import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'

import type * as TypeScriptApi from 'typescript'

export type TypeScriptRuntime = typeof TypeScriptApi

const installHint =
  'Lumen needs the TypeScript 5.9 or 6 compiler API. If missing, run `npm install --save-dev typescript@6`. ' +
  'For a single check without installing it, run `npx -p @santi020k/lumen -p typescript@6 lumen doctor`. ' +
  'For tsc 7, keep the compiler under a separate alias with `npm install --save-dev typescript@npm:@typescript/typescript6@~6.0.2 typescript-7@npm:typescript@~7.1.2`.'

export const missingTypeScriptMessage = `Lumen could not load the typescript package. ${installHint}`
export const incompatibleTypeScriptMessage = `The installed typescript package lacks createSourceFile. ${installHint}`

const isTypeScriptRuntime = (value: unknown): value is TypeScriptRuntime =>
  typeof value === 'object' &&
  value !== null &&
  'createSourceFile' in value &&
  typeof value.createSourceFile === 'function'

/**
 * Returns a function that loads TypeScript on its first call and reuses it afterwards. `typescript`
 * is an optional peer dependency: commands that never parse a source file never load it.
 */
export const createTypeScriptLoader = (load: () => unknown): (() => TypeScriptRuntime) => {
  let runtime: TypeScriptRuntime | undefined

  return () => {
    if (runtime) return runtime

    let loaded: unknown

    try {
      loaded = load()
    } catch (error: unknown) {
      throw new Error(missingTypeScriptMessage, { cause: error })
    }

    if (!isTypeScriptRuntime(loaded)) throw new Error(incompatibleTypeScriptMessage)

    runtime = loaded

    return runtime
  }
}

/**
 * Loads `typescript` as each module path or URL would import it, and returns the first compiler
 * API that can parse. When none can, an unusable package wins over a missing one, because its
 * message tells the reader which version is in the way.
 */
export const loadTypeScriptFrom = (origins: readonly (string | URL)[]): unknown => {
  const failures: unknown[] = []
  const unusable: unknown[] = []

  for (const origin of origins) {
    try {
      const loaded: unknown = createRequire(origin)('typescript')

      if (isTypeScriptRuntime(loaded)) return loaded

      unusable.push(loaded)
    } catch (error: unknown) {
      failures.push(error)
    }
  }

  if (unusable.length > 0) return unusable[0]

  throw failures[0]
}

let projectDirectory: string | undefined

/**
 * Names the project the CLI works on. Run through npx or a global install, Lumen lives outside
 * the project, so its own location cannot resolve the project's `typescript`.
 */
export const setTypeScriptProject = (directory: string): void => {
  projectDirectory = resolve(directory)
}

/** The project's TypeScript compiler API, loaded the first time Lumen parses a source file. */
export const ts = createTypeScriptLoader(() =>
  loadTypeScriptFrom([import.meta.url, ...(projectDirectory ? [join(projectDirectory, 'package.json')] : [])])
)
