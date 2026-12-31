import { appendFileSync, readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const policy = JSON.parse(readFileSync(new URL('./incremental-release-canary.json', import.meta.url), 'utf8'))
const lanes = Object.entries(policy.jobs.browser.lanes).sort(([, a], [, b]) => a.matrix.shard - b.matrix.shard)

// CI covers accessibility on ordinary PRs. The other runs split it four ways.
// Outside CI, shard one also runs the framework, motion and delivery checks.
/** @param {Record<string, string | undefined>} env */
export const canaryBrowserMatrix = env => {
  const pr = env.GITHUB_EVENT_NAME === 'pull_request'
  const total = pr && env.CI_ACCESSIBILITY === 'true' ? 2 : 4
  const standalone = total === 4 && (!pr || env.CI_BROWSER !== 'true')
  const applicable = lanes.filter(([id, { matrix }]) => {
    if (matrix.total !== total) return false
    return total !== 4 || matrix.shard !== 1 || (id === 'standalone') === standalone
  })
  const rows = applicable.map(([, { name, matrix }]) => ({ name, ...matrix }))
  if (!pr || !env.PLANNED_JOBS) return rows
  const { browser } = JSON.parse(env.PLANNED_JOBS)
  if (browser === false) return []
  const selected = JSON.parse(env.PLANNED_MATRIX || '{}').browser?.include
  if (browser !== true || !Array.isArray(selected) || !selected.length) return rows
  const ids = new Set(selected.map(row => row.lane))
  if ([...ids].some(id => !Object.hasOwn(policy.jobs.browser.lanes, id))) return rows
  return rows.filter((_, index) => ids.has(applicable[index][0]))
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (!process.env.GITHUB_OUTPUT) throw new Error('Missing GITHUB_OUTPUT')
  const include = canaryBrowserMatrix(process.env)
  appendFileSync(process.env.GITHUB_OUTPUT, `run=${include.length > 0}\nmatrix=${JSON.stringify({ include })}\n`)
}
