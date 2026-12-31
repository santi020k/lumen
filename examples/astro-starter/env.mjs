import { existsSync, readFileSync } from 'node:fs'
import process from 'node:process'
import { parseEnv } from 'node:util'

import { isSiteOrigin } from './src/lib/site-config.ts'

// Astro evaluates its config before loading .env. Share just these two public values with the CLI.
const file = new URL('.env', import.meta.url)
const local = existsSync(file) ? parseEnv(readFileSync(file, 'utf8')) : {}

export const publicOrigin = (process.env.PUBLIC_SITE_URL ?? local.PUBLIC_SITE_URL)?.trim()
export const basePath = (process.env.PUBLIC_BASE_PATH ?? local.PUBLIC_BASE_PATH)?.trim() || '/'

if (publicOrigin && !isSiteOrigin(publicOrigin)) {
  throw new Error('PUBLIC_SITE_URL must be an HTTP or HTTPS origin. Put the site path in PUBLIC_BASE_PATH.')
}

if (
  basePath !== '/' &&
  (!basePath.startsWith('/') ||
    !basePath.endsWith('/') ||
    basePath.includes('//') ||
    new URL(basePath, 'https://site.invalid').pathname !== basePath)
) {
  throw new Error('PUBLIC_BASE_PATH must be a path like /my-repo/ or / for the domain root.')
}
