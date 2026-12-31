import { createHash } from 'node:crypto'
import { appendFileSync } from 'node:fs'
import { relative } from 'node:path'

// The same adapter records a Node test or an individual Lighthouse route.
// Quality assigns the revision, suite, environment and attempt outside the child.
export function recordResult(test, status, elapsed) {
  const path = process.env.QUALITY_TEST_RESULTS
  if (!path) return

  const name =
    test.length > 200 ? `${test.slice(0, 170)} #${createHash('sha256').update(test).digest('hex').slice(0, 16)}` : test
  const duration = Number.isFinite(elapsed) ? Math.round(elapsed) : undefined
  appendFileSync(path, `${JSON.stringify({ test: name, status, duration_ms: duration })}\n`)
}

export default async function* reporter(events) {
  for await (const { type, data } of events) {
    if (type !== 'test:pass' && type !== 'test:fail') continue
    const { error, duration_ms: duration } = data.details
    if (error?.failureType === 'subtestsFailed') continue

    const file = data.file ? relative(process.cwd(), data.file) : 'node'
    const test = `${file} / ${data.name}`
    let status = type === 'test:pass' ? 'passed' : 'failed'
    if (error?.failureType === 'cancelledByParent') status = 'cancelled'
    if (data.skip || data.todo) status = 'skipped'
    recordResult(test, status, duration)

    if (status === 'failed') yield `${test}\n${error?.cause?.stack ?? error?.message ?? 'Test failed'}\n`
  }
}
