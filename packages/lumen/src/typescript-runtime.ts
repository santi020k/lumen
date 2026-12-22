import { createRequire } from 'node:module'

import type * as TypeScriptApi from 'typescript'

export type TypeScriptRuntime = typeof TypeScriptApi

const installHint =
  'Lumen needs the TypeScript 5.9 or 6 compiler API. If missing, run `npm install --save-dev typescript@6`. ' +
  'For tsc 7, keep the compiler under a separate alias with `npm install --save-dev typescript@npm:@typescript/typescript6@~6.0.2 typescript-7@npm:typescript@7`.'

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

const requireFromLumen = createRequire(import.meta.url)

/** The project's TypeScript compiler API, loaded the first time Lumen parses a source file. */
export const ts = createTypeScriptLoader(() => requireFromLumen('typescript'))
