import assert from 'node:assert/strict'
import { readdir, readFile, stat, writeFile } from 'node:fs/promises'
import { basename, join, resolve } from 'node:path'
import { parseArgs } from 'node:util'

import { createPublicEfficiencyReport, validRunIdentity } from './lib/ai-efficiency-report.mjs'
import { compareEfficiencyTrend, createTrendSnapshot, formatTrendMarkdown } from './lib/ai-efficiency-trend.mjs'

const { values } = parseArgs({
  options: {
    input: { type: 'string' },
    output: { type: 'string' },
    compare: { type: 'string', multiple: true }
  }
})

const readJson = async path => JSON.parse(await readFile(path, 'utf8'))

/** A saved evidence directory adds screenshot counts and an optional `visual-review.json`. */
const loadSnapshot = async path => {
  const location = resolve(path)

  if (!(await stat(location)).isDirectory()) return createTrendSnapshot(await readJson(location), basename(location))

  const report = await readJson(join(location, 'results.json'))
  const screenshots = new Map()

  // Only inspect actual run directories in this evidence folder. A missing directory carries no evidence.
  const directories = new Set(
    (await readdir(location, { withFileTypes: true })).filter(entry => entry.isDirectory()).map(entry => entry.name)
  )
  for (const run of report.runs ?? []) {
    assert.ok(validRunIdentity(run), 'Invalid run identity.')
    const directory = `${run.case}-${run.mode}-${run.repetition}`
    if (!directories.has(directory)) continue
    const files = await readdir(join(location, directory), { withFileTypes: true })
    screenshots.set(
      `${run.case}/${run.mode}/${run.repetition}`,
      files.filter(file => file.isFile() && file.name.endsWith('.png')).length
    )
  }

  const review = await readJson(join(location, 'visual-review.json')).catch(error => {
    if (error?.code === 'ENOENT') return

    throw error
  })

  return createTrendSnapshot(report, basename(location), { screenshots, review })
}

assert.ok(values.output, 'Pass --output for the new report.')

if (values.compare) {
  assert.ok(values.compare.length >= 2, 'Pass --compare at least twice, oldest first.')

  assert.ok(
    values.compare.every(path => resolve(path) !== resolve(values.output)),
    'Preserve the original evidence.'
  )

  const trend = compareEfficiencyTrend(await Promise.all(values.compare.map(loadSnapshot)))
  const markdown = values.output.endsWith('.md')

  await writeFile(
    resolve(values.output),
    markdown ? formatTrendMarkdown(trend) : `${JSON.stringify(trend, null, 2)}\n`,
    {
      flag: 'wx'
    }
  )

  process.stdout.write(`Wrote ${trend.steps.length} trend comparison(s) from saved local evidence.\n`)
} else {
  assert.ok(values.input, 'Pass --input results.json and --output for the sanitized report.')

  assert.notEqual(resolve(values.input), resolve(values.output), 'Preserve the original evidence.')

  const report = createPublicEfficiencyReport(await readJson(resolve(values.input)))

  await writeFile(resolve(values.output), `${JSON.stringify(report, null, 2)}\n`, { flag: 'wx' })

  process.stdout.write(`Wrote ${report.runs.length} recorded outcomes without local transcripts or diagnostics.\n`)
}
