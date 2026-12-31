import { randomBytes } from 'node:crypto'
import { open, rename, rm } from 'node:fs/promises'
import { basename, dirname, join } from 'node:path'

export interface ReplaceFileOptions {
  /** Distinguishes the temporary file, such as `lumen-fix`. */
  label: string
  /** Permission bits for the new file. */
  mode?: number
  /** Overrides the random temporary suffix. Tests use it to force a name collision. */
  suffix?: () => string
}

const attempts = 5

const isCollision = (error: unknown): boolean => error instanceof Error && 'code' in error && error.code === 'EEXIST'

/**
 * Replaces a file through an exclusively created sibling temporary file and a rename. A temporary
 * name that already exists is never touched: another name is tried, and only a file this call
 * created is removed on failure.
 */
export const replaceFileAtomically = async (
  target: string,
  content: string,
  options: ReplaceFileOptions
): Promise<void> => {
  const suffix = options.suffix ?? (() => randomBytes(8).toString('hex'))
  const mode = options.mode === undefined ? 0o666 : options.mode & 0o777

  for (let attempt = 1; ; attempt += 1) {
    const temporary = join(dirname(target), `.${basename(target)}.${options.label}-${suffix()}.tmp`)
    let created = false

    try {
      const handle = await open(temporary, 'wx', mode)

      created = true

      try {
        await handle.writeFile(content, 'utf8')
      } finally {
        await handle.close()
      }

      await rename(temporary, target)

      return
    } catch (error) {
      if (created) await rm(temporary, { force: true })
      else if (isCollision(error) && attempt < attempts) continue

      throw error
    }
  }
}
