import { createRequire } from 'node:module'

import type * as TypeScriptApi from 'typescript'

export type TypeScriptRuntime = typeof TypeScriptApi

export const missingTypeScriptMessage =
  'Lumen reads project sources with the typescript package, which is not installed. Add it as a development dependency, for example `npm install --save-dev typescript`, and run the command again.'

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

    if (!isTypeScriptRuntime(loaded)) throw new Error(missingTypeScriptMessage)

    runtime = loaded

    return runtime
  }
}

const requireFromLumen = createRequire(import.meta.url)

/** The project's TypeScript compiler API, loaded the first time Lumen parses a source file. */
export const ts = createTypeScriptLoader(() => requireFromLumen('typescript'))
