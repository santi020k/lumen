import { readdir } from 'node:fs/promises'
import process from 'node:process'

import { auditBuiltSite } from '@santi020k/site/verify'

import { basePath, publicOrigin } from './env.mjs'
import { siteSettings } from './src/lib/site-settings.ts'

const origin = publicOrigin || siteSettings.url
const siteUrl = process.argv[2] || (origin && new URL(basePath, origin).href)
if (!siteUrl)
  throw new Error('Pass the production URL including any base path, e.g. npm run audit:site -- https://example.org/')

const distDir = 'dist'
const requiredRoutes = (await readdir(distDir, { recursive: true }))
  .filter(file => file.endsWith('.html'))
  .map(file => `/${file.replaceAll('\\', '/').replace(/(^|\/)index\.html$/u, '$1')}`)

if (!requiredRoutes.includes('/')) throw new Error('Build the starter before auditing dist.')

const result = await auditBuiltSite({ distDir, requiredRoutes, siteUrl })
for (const finding of result.findings) {
  process.stderr.write(`${finding.route} ${finding.code} ${finding.message}\n`)
}
process.stdout.write(`Checked ${result.checkedRoutes} pages. Found ${result.findings.length} issues.\n`)
if (!result.ok) process.exitCode = 1
