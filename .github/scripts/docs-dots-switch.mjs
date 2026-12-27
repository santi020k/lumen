import { appendFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

// Gates the docs switch to the Dots site, driven by the PUBLIC_DOTS_URL repository variable.
// `verify` refuses to build a forwarding /dots page unless the destination already answers.
// `plan` reports whether the live /dots page disagrees with the variable. The deploy plan only
// compares commits, so changing the variable alone would otherwise never reach the site.
// `check` fails when the live page still disagrees after a deployment.

const timeout = 15_000

/** Return the bare HTTP(S) origin, undefined for an empty value, or throw. Mirrors apps/docs/src/lib/dots-site.ts. */
export const parseDotsOrigin = value => {
  const trimmed = value?.trim()
  if (!trimmed) return
  let url
  try {
    url = new URL(trimmed)
  } catch (cause) {
    throw new Error('PUBLIC_DOTS_URL needs an HTTP or HTTPS origin.', { cause })
  }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password)
    throw new Error('PUBLIC_DOTS_URL needs an HTTP or HTTPS origin.')
  if (url.pathname !== '/' || url.search || url.hash)
    throw new Error('PUBLIC_DOTS_URL must be an origin without a path, query or fragment.')
  return url.origin
}

const get = async (fetcher, url) => {
  const response = await fetcher(url, { redirect: 'follow', signal: AbortSignal.timeout(timeout) })
  return { body: await response.text(), ok: response.ok, status: response.status, url: response.url || url }
}

/** Confirm the Dots site is deployed: a release record and the pages legacy links forward to. */
export const verifyDestination = async (origin, fetcher = fetch) => {
  const release = await get(fetcher, `${origin}/release.json`)
  if (!release.ok) throw new Error(`${origin}/release.json answered ${release.status}`)
  let revision
  try {
    revision = JSON.parse(release.body).revision
  } catch (cause) {
    throw new Error(`${origin}/release.json is not JSON`, { cause })
  }
  if (typeof revision !== 'string' || !/^[a-f0-9]{40}$/u.test(revision))
    throw new Error(`${origin}/release.json has no deployed revision`)

  for (const path of ['/studio', '/explore']) {
    const page = await get(fetcher, `${origin}${path}`)
    if (!page.ok) throw new Error(`${origin}${path} answered ${page.status}`)
    if (new URL(page.url).origin !== origin) throw new Error(`${origin}${path} redirected to ${page.url}`)
  }
  return revision
}

/** Whether the live docs /dots page already matches the wanted state. Any failure counts as a mismatch. */
export const liveMatches = async (site, origin, fetcher = fetch) => {
  try {
    const page = await get(fetcher, `${new URL(site).origin}/dots`)
    if (!page.ok) return false
    const forwards = page.body.includes('data-studio-destination')
    if (!origin) return !forwards
    return forwards && page.body.includes(`"${origin}/studio"`)
  } catch {
    return false
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, ...extra] = process.argv.slice(2)
  const origin = parseDotsOrigin(process.env.PUBLIC_DOTS_URL)

  if (mode === 'verify' && extra.length === 0) {
    if (origin) process.stdout.write(`Dots site ${origin} serves revision ${await verifyDestination(origin)}\n`)
    else process.stdout.write('PUBLIC_DOTS_URL is empty; the docs keep their own /dots page.\n')
  } else if ((mode === 'plan' || mode === 'check') && extra.length === 1) {
    const changed = !(await liveMatches(extra[0], origin))
    process.stdout.write(`Live /dots ${changed ? 'differs from' : 'matches'} PUBLIC_DOTS_URL.\n`)
    if (mode === 'check' && changed) process.exitCode = 1
    if (mode === 'plan' && process.env.GITHUB_OUTPUT)
      await appendFile(process.env.GITHUB_OUTPUT, `changed=${changed}\n`)
  } else {
    throw new Error('Usage: docs-dots-switch.mjs verify | plan <docs-site-url> | check <docs-site-url>')
  }
}
