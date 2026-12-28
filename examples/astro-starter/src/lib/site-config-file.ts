import { Buffer } from 'node:buffer'
import { link, lstat, readFile, rename, unlink, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import process from 'node:process'

import { type ResolvedSiteConfig, resolveSiteConfig, SiteConfigError } from './site-config.ts'

/** Node-only helpers for `site.config.json`, shared by `setup.mjs` and `production-check.mjs`. */

export const siteConfigFileName = 'site.config.json'

const maxBytes = 256 * 1024

export interface SiteConfigFile {
  path: string
  /** Exact file contents, or `undefined` when the file does not exist yet. */
  text: string | undefined
  /** Parsed JSON with every key, including ones this starter does not know. */
  raw: Record<string, unknown>
  config: ResolvedSiteConfig
}

const parse = (path: string, text: string | undefined): SiteConfigFile => {
  if (text !== undefined && Buffer.byteLength(text) > maxBytes) {
    throw new SiteConfigError([`The file is larger than ${maxBytes / 1024} KB.`])
  }

  let raw: unknown = {}

  if (text !== undefined) {
    try {
      raw = JSON.parse(text)
    } catch (error) {
      throw new SiteConfigError(
        [`The file is not valid JSON: ${error instanceof Error ? error.message : String(error)}`],
        { cause: error }
      )
    }
  }

  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    throw new SiteConfigError(['The file must contain one JSON object.'])
  }

  const record: Record<string, unknown> = { ...raw }

  return {
    path,
    text,
    raw: record,
    config: resolveSiteConfig(record)
  }
}

const isMissing = (error: unknown): boolean => error instanceof Error && 'code' in error && error.code === 'ENOENT'

/** Reads and validates the file. A missing file resolves to the shipped defaults; anything invalid throws. */
export const readSiteConfigFile = async (root: string): Promise<SiteConfigFile> => {
  const path = join(root, siteConfigFileName)
  let text: string | undefined

  try {
    text = await readFile(path, 'utf8')
  } catch (error) {
    if (!isMissing(error)) throw error
  }

  return parse(path, text)
}

export class SiteConfigConflictError extends Error {
  constructor(path: string, options?: ErrorOptions) {
    super(`${path} changed while setup was running. Run setup again to start from the new file.`, options)
    this.name = 'SiteConfigConflictError'
  }
}

/**
 * Writes the file only if it still matches what was read. The new contents go to a temporary file first and
 * are validated, and a new file is created with an exclusive hard link, so an interrupted write
 * never leaves a half-written config.
 */
export const writeSiteConfigFile = async (previous: SiteConfigFile, next: Record<string, unknown>): Promise<void> => {
  const text = `${JSON.stringify(next, null, 2)}\n`

  parse(previous.path, text)
  const metadata = previous.text === undefined ? undefined : await lstat(previous.path)
  if (metadata && (!metadata.isFile() || metadata.nlink > 1)) {
    throw new Error('Setup cannot safely replace a linked configuration file. Edit it directly.')
  }

  const temporary = join(dirname(previous.path), `.${siteConfigFileName}.${process.pid}.${Date.now()}.tmp`)

  await writeFile(temporary, text, { encoding: 'utf8', flag: 'wx', mode: metadata?.mode ?? 0o600 })

  try {
    if (previous.text === undefined) {
      // `link` fails if someone created the file in the meantime.
      try {
        await link(temporary, previous.path)
      } catch (error) {
        if (error instanceof Error && 'code' in error && error.code === 'EEXIST') {
          throw new SiteConfigConflictError(previous.path, { cause: error })
        }

        throw error
      }

      return
    }

    let current: string | undefined

    try {
      current = await readFile(previous.path, 'utf8')
    } catch (error) {
      if (!isMissing(error)) throw error
    }

    if (current !== previous.text) throw new SiteConfigConflictError(previous.path)

    // Same-directory rename replaces the file in one step.
    await rename(temporary, previous.path)
  } finally {
    await unlink(temporary).catch(() => undefined)
  }
}
