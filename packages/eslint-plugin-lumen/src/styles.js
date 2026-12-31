import { cssFindings } from './css.js'

// CSS has no JavaScript blocks. Return the stylesheet diagnostics directly in postprocess.
function config(preset) {
  const pending = new Map()
  return {
    name: `lumen/css/${preset}`,
    files: ['**/*.css'],
    processor: {
      meta: { name: `@santi020k/eslint-plugin-lumen/css/${preset}` },
      preprocess(source, filename) {
        pending.set(filename, cssFindings(source, preset))
        return []
      },
      postprocess(_blocks, filename) {
        const messages = pending.get(filename)
        pending.delete(filename)
        return messages
      }
    }
  }
}

export const recommended = config('recommended')
export const strict = config('strict')
export const migration = config('migration')
