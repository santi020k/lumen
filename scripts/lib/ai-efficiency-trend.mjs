import assert from 'node:assert/strict'

import { median } from './ai-efficiency-metrics.mjs'
import { normalizeEfficiencyRun, validRunIdentity } from './ai-efficiency-report.mjs'

const record = value => value !== null && typeof value === 'object' && !Array.isArray(value)
const count = value => Number.isSafeInteger(value) && value >= 0
const runKey = run => `${run.case}/${run.mode}/${run.repetition}`

/** Fields that must match before two snapshots measure the same thing. */
const provenance = ['schemaVersion', 'model', 'effort', 'cli', 'maxAttempts', 'repetitions']
const protocolHashes = ['harness', 'metrics', 'verifier', 'scenarios']

const visualScore = value => (typeof value === 'number' && value >= 0 && value <= 10 ? value : null)

const reviewMap = review => {
  const scores = new Map()

  if (review === undefined || review === null) return scores

  assert.ok(record(review) && Array.isArray(review.runs), 'Visual review needs a runs array.')

  for (const entry of review.runs) {
    assert.ok(validRunIdentity(entry) && visualScore(entry.score) !== null, 'Visual review scores are 0–10.')

    assert.ok(!scores.has(runKey(entry)), 'Duplicate visual review score.')
    scores.set(runKey(entry), entry.score)
  }

  return scores
}

/**
 * Normalize one saved local report (raw `results.json` or a public export) for trend comparison.
 * `evidence.screenshots` maps `case/mode/repetition` to a saved screenshot count; `evidence.review`
 * holds optional blind visual scores. Nothing is fetched or rerun.
 */
export const createTrendSnapshot = (report, label, evidence = {}) => {
  assert.ok(record(report) && [1, 2].includes(report.schemaVersion), `${label}: unsupported report.`)

  assert.ok(typeof label === 'string' && label.length > 0, 'Name each snapshot.')

  assert.ok(Array.isArray(report.runs) && Array.isArray(report.scenarios), `${label}: missing runs or scenarios.`)

  assert.ok(report.runs.length > 0, `${label}: no recorded runs.`)
  const scores = reviewMap(evidence.review)
  const screenshots = evidence.screenshots ?? new Map()
  const seen = new Set()

  const prompts = new Map()
  for (const scenario of report.scenarios) {
    assert.ok(record(scenario) && typeof scenario.id === 'string', 'Invalid scenario.')
    assert.ok(!prompts.has(scenario.id), 'Duplicate scenario ID.')
    prompts.set(scenario.id, { prompt: scenario.prompt, framework: scenario.framework ?? 'react' })
  }

  const runs = report.runs.map(source => {
    // Trends accept incomplete groups, but each recorded attempt still needs consistent usage.
    const run = normalizeEfficiencyRun(source, report.repetitions ?? 10, { allowPublished: true })
    const key = runKey(run)
    assert.ok(!seen.has(key), `${label}: duplicate run ${key}.`)
    seen.add(key)

    if (count(report.maxAttempts)) assert.ok(run.attempts.length <= report.maxAttempts, 'Retry limit exceeded.')
    const visual = source.visual ?? {}
    assert.ok(record(visual), 'Invalid visual evidence.')
    const score = visual.score ?? scores.get(key) ?? null
    const images = visual.screenshots ?? screenshots.get(key) ?? null
    assert.ok(score === null || visualScore(score) !== null, 'Invalid visual score.')
    assert.ok(images === null || count(images), 'Invalid screenshot count.')
    if (scores.has(key)) assert.equal(scores.get(key), score, 'Conflicting visual scores.')

    return {
      case: run.case,
      mode: run.mode,
      status: run.status,
      durationMs: run.durationMs,
      totalTokens: run.usage?.totalTokens ?? null,
      failedAttempts: run.attempts.filter(attempt => attempt.status === 'failed').length,
      repaired: run.attempts.length > 1 && run.status === 'passed',
      visualScore: score,
      screenshots: images
    }
  })

  for (const key of scores.keys()) assert.ok(seen.has(key), 'Visual review references an unknown run.')

  return {
    label,
    createdAt: report.createdAt ?? null,
    revision: report.revision ?? null,
    ...Object.fromEntries(provenance.map(key => [key, report[key] ?? null])),
    hashes: Object.fromEntries(protocolHashes.map(key => [key, report.hashes?.[key] ?? null])),
    prompts: Object.fromEntries(prompts),
    groups: summarizeTrendGroups(runs)
  }
}

const measuredMedian = (entries, read) => {
  const values = entries.map(read).filter(value => value !== null)
  let status = 'partial'

  if (values.length === 0) status = 'missing'
  else if (values.length === entries.length) status = 'measured'

  return {
    status,
    measured: values.length,
    runs: entries.length,
    median: values.length === entries.length ? median(values) : null
  }
}

/** Per case/approach: duration, tokens, errors and visual evidence, with missing kept explicit. */
export const summarizeTrendGroups = runs => {
  const groups = new Map()

  for (const run of runs) {
    const key = `${run.case}/${run.mode}`

    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(run)
  }

  return Object.fromEntries(
    [...groups].map(([key, entries]) => [
      key,
      {
        case: entries[0].case,
        mode: entries[0].mode,
        runs: entries.length,
        passed: entries.filter(entry => entry.status === 'passed').length,
        errors: {
          failedRuns: entries.filter(entry => entry.status === 'failed').length,
          failedAttempts: entries.reduce((total, entry) => total + entry.failedAttempts, 0),
          repairedRuns: entries.filter(entry => entry.repaired).length
        },
        durationMs: measuredMedian(entries, entry => entry.durationMs),
        totalTokens: measuredMedian(entries, entry => entry.totalTokens),
        visualScore: measuredMedian(entries, entry => entry.visualScore),
        screenshots: measuredMedian(entries, entry =>
          count(entry.screenshots) && entry.screenshots > 0 ? entry.screenshots : null
        )
      }
    ])
  )
}

const comparability = (before, after, scenario) => {
  const reasons = []

  for (const key of provenance) {
    const valid = ['model', 'effort', 'cli'].includes(key)
      ? typeof before[key] === 'string' && before[key].trim().length > 0
      : count(before[key]) && before[key] > 0
    if (!valid || before[key] !== after[key]) reasons.push(`${key} differs or is missing`)
  }

  for (const key of protocolHashes) {
    // The original two-case experiment predates the separate scenarios module.
    if (key === 'scenarios' && before.schemaVersion === 1 && after.schemaVersion === 1) continue
    const hash = before.hashes[key]
    if (typeof hash !== 'string' || !/^[a-f0-9]{64}$/u.test(hash) || hash !== after.hashes[key])
      reasons.push(`${key} hash differs or is missing`)
  }

  const left = Object.hasOwn(before.prompts, scenario) ? before.prompts[scenario] : undefined
  const right = Object.hasOwn(after.prompts, scenario) ? after.prompts[scenario] : undefined
  if (typeof left?.prompt !== 'string' || !left.prompt.trim() || left.prompt !== right?.prompt)
    reasons.push('scenario prompt differs or is missing')
  if (left?.framework !== right?.framework) reasons.push('scenario framework differs')

  return reasons
}

const delta = (before, after) => {
  if (before.status !== 'measured' || after.status !== 'measured')
    return { status: 'missing', before: before.status, after: after.status }

  const change = after.median - before.median

  return {
    status: 'measured',
    before: before.median,
    after: after.median,
    change,
    percent: before.median === 0 ? null : Math.round((change / before.median) * 1000) / 10
  }
}

/** Compare each snapshot with the previous one; only matching scenario/approach groups get deltas. */
export const compareEfficiencyTrend = snapshots => {
  assert.ok(Array.isArray(snapshots) && snapshots.length >= 2, 'Compare at least two saved reports.')

  const steps = snapshots.slice(1).map((after, index) => {
    const before = snapshots[index]
    const keys = [...new Set([...Object.keys(before.groups), ...Object.keys(after.groups)])].sort()

    return {
      from: before.label,
      to: after.label,
      groups: keys.map(key => {
        const [scenario, mode] = key.split('/')
        const left = before.groups[key]
        const right = after.groups[key]

        if (!left || !right)
          return { case: scenario, mode, status: 'unmatched', missingIn: left ? after.label : before.label }

        const reasons = comparability(before, after, scenario)

        if (left.runs !== before.repetitions || right.runs !== after.repetitions) reasons.push('incomplete repetitions')

        if (reasons.length > 0) return { case: scenario, mode, status: 'not-comparable', reasons }

        return {
          case: scenario,
          mode,
          status: 'compared',
          runs: { before: left.runs, after: right.runs },
          passed: { before: left.passed, after: right.passed },
          errors: { before: left.errors, after: right.errors },
          durationMs: delta(left.durationMs, right.durationMs),
          totalTokens: delta(left.totalTokens, right.totalTokens),
          visualScore: delta(left.visualScore, right.visualScore),
          screenshots: { before: left.screenshots.measured, after: right.screenshots.measured }
        }
      })
    }
  })

  return {
    generatedBy: 'pnpm run report:ai-efficiency --compare',
    evidence: 'saved local reports; no live runs',
    snapshots: snapshots.map(({ label, createdAt, revision, model, effort, schemaVersion }) => ({
      label,
      createdAt,
      revision,
      model,
      effort,
      schemaVersion
    })),
    steps
  }
}

const cell = value => {
  if (value.status !== 'measured') return `missing (${value.before} → ${value.after})`

  const sign = value.change > 0 ? '+' : ''

  return `${value.before} → ${value.after} (${sign}${value.change}${value.percent === null ? '' : `, ${sign}${value.percent}%`})`
}

/** Render a short Markdown table per comparison step. */
export const formatTrendMarkdown = trend => {
  const lines = ['# AI efficiency trend', '', `Evidence: ${trend.evidence}.`]

  for (const step of trend.steps) {
    lines.push(
      '',
      `## ${step.from} → ${step.to}`,
      '',
      '| Case | Approach | Passed | Failed runs | Median ms | Median tokens | Visual score | Runs with screenshots | Failed attempts | Successful repairs |',
      '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |'
    )

    for (const group of step.groups) {
      if (group.status === 'unmatched') {
        lines.push(`| ${group.case} | ${group.mode} | unmatched: absent in ${group.missingIn} | | | | | | | |`)

        continue
      }

      if (group.status === 'not-comparable') {
        lines.push(`| ${group.case} | ${group.mode} | not comparable: ${group.reasons.join('; ')} | | | | | | | |`)

        continue
      }

      lines.push(
        `| ${group.case} | ${group.mode} | ${group.passed.before}/${group.runs.before} → ${group.passed.after}/${group.runs.after} | ${group.errors.before.failedRuns} → ${group.errors.after.failedRuns} | ${cell(group.durationMs)} | ${cell(group.totalTokens)} | ${cell(group.visualScore)} | ${group.screenshots.before} → ${group.screenshots.after} | ${group.errors.before.failedAttempts} → ${group.errors.after.failedAttempts} | ${group.errors.before.repairedRuns} → ${group.errors.after.repairedRuns} |`
      )
    }
  }

  return `${lines.join('\n')}\n`
}
