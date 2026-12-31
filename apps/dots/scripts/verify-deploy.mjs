// Checks that the public Dots site serves the build in `dist`, then runs the bounded post-deploy checks
// in `deploy-checks.mjs`: every page, internal link and social image. Read-only: it only sends GET requests.
// Usage: node apps/dots/scripts/verify-deploy.mjs [--origin https://dots.santi020k.com] [--dist apps/dots/dist]
//   [--pages-project lumen-dots] [--max-requests 800] [--concurrency 6]
import assert from 'node:assert/strict'
import { resolve } from 'node:path'

import { checkDeployment } from './deploy-checks.mjs'
import { planLiveBuild, waitForLiveBuild } from './live-build.mjs'

const readArgument = (name, fallback) => {
  const index = process.argv.indexOf(name)

  if (index === -1) return fallback

  const value = process.argv[index + 1]

  assert.ok(value && !value.startsWith('--'), `${name} requires a value`)

  return value
}

const origin = new URL(readArgument('--origin', 'https://dots.santi020k.com')).origin
const dist = resolve(readArgument('--dist', resolve(import.meta.dirname, '../dist')))
const pagesProject = readArgument('--pages-project', '')
const maxRequests = Number(readArgument('--max-requests', '800'))
const concurrency = Number(readArgument('--concurrency', '6'))

assert.ok(origin.startsWith('https://'), `${origin} must use HTTPS`)
assert.ok(Number.isInteger(maxRequests) && maxRequests > 0, '--max-requests must be a positive integer')
assert.ok(
  pagesProject === '' || /^[a-z0-9-]{1,58}$/u.test(pagesProject),
  '--pages-project must be a Pages project name'
)
assert.ok(Number.isInteger(concurrency) && concurrency >= 1 && concurrency <= 16, '--concurrency must be 1 to 16')

const attempts = 10
const checks = await planLiveBuild({ dist })

// Every attempt requests each planned path once, so the retries stay within attempts × checks requests.
const live = await waitForLiveBuild(checks, {
  origin,
  concurrency,
  attempts,
  retryDelay: 6_000,
  maxRequests: attempts * checks.length,
  log: message => process.stdout.write(`${message}\n`)
})

process.stdout.write(
  `${origin} serves the build in ${dist} (${live.requests} requests in ${live.attempts} attempts).\n`
)

// Runs once, after the retries above confirm that this build is live.
const report = await checkDeployment({
  origin,
  dist,
  maxRequests,
  concurrency,
  ...(pagesProject ? { pagesOrigin: `https://${pagesProject}.pages.dev` } : {})
})

if (report.failures.length > 0) {
  const shown = report.failures.slice(0, 50)

  process.stderr.write(`Post-deploy checks failed:\n${shown.map(failure => `- ${failure}`).join('\n')}\n`)

  if (report.failures.length > shown.length) {
    process.stderr.write(`…and ${report.failures.length - shown.length} more.\n`)
  }

  process.exitCode = 1
} else {
  process.stdout.write(
    `Post-deploy checks passed: ${report.pages} pages, ${report.links} other internal links and ${report.images} social images in ${report.requests} requests.\n`
  )
}
