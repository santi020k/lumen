import assert from 'node:assert/strict'
import test from 'node:test'

import { createPublicEfficiencyReport } from './lib/ai-efficiency-report.mjs'
import { compareEfficiencyTrend, createTrendSnapshot, formatTrendMarkdown } from './lib/ai-efficiency-trend.mjs'

const fixture = () => {
  const usage = { inputTokens: 100, cachedInputTokens: 50, outputTokens: 20, totalTokens: 120, toolCalls: 1 }

  return {
    schemaVersion: 1,
    model: 'test-model',
    effort: 'high',
    cli: 'test-cli',
    revision: 'a'.repeat(40),
    createdAt: '2026-10-04T00:00:00Z',
    repetitions: 3,
    maxAttempts: 2,
    hashes: Object.fromEntries(
      ['harness', 'verifier', 'metrics', 'stylesheet', 'react', 'catalog', 'skill'].map(key => [key, 'b'.repeat(64)])
    ),
    scenarios: ['profile-dialog', 'notification-settings'].map(id => ({ id, prompt: 'A synthetic test prompt.' })),
    summary: [{ totalTokens: 0 }],
    runs: ['profile-dialog', 'notification-settings'].flatMap(scenario =>
      ['scratch', 'docs', 'skill-mcp'].flatMap(mode =>
        [1, 2, 3].map(repetition => ({
          case: scenario,
          mode,
          repetition,
          status: 'failed',
          durationMs: 1000,
          usage,
          attempts: [{ attempt: 1, usage, diagnostic: 'Private local diagnostic path.' }]
        }))
      )
    )
  }
}

test('recomputes summaries, includes failures, and strips local diagnostics', () => {
  const report = createPublicEfficiencyReport(fixture())

  assert.equal(report.runs.length, 18)

  assert.equal(report.revisionRole, 'checkout-base')

  assert.ok(report.summary.every(group => group.passed === 0 && group.totalTokens === 360))

  assert.equal(JSON.stringify(report).includes('Private local'), false)
})

test('rejects missing runs, duplicate repetitions, and incorrect usage accounting', () => {
  const missing = fixture()

  missing.runs.pop()

  assert.throws(() => createPublicEfficiencyReport(missing), /complete matrix/)

  const duplicate = fixture()

  duplicate.runs[1] = duplicate.runs[0]

  assert.throws(() => createPublicEfficiencyReport(duplicate), /Duplicate runs/)

  const invalid = fixture()

  invalid.runs[0].usage.totalTokens = 200

  assert.throws(() => createPublicEfficiencyReport(invalid), /Token total/)
})

test('exports the complete expanded matrix without pooling it with the original experiment', () => {
  const report = fixture()

  report.schemaVersion = 2

  const cases = ['profile-dialog', 'notification-settings', 'workspace-settings', 'elements-notification-settings']

  report.hashes.scenarios = 'c'.repeat(64)

  report.hashes.elements = 'd'.repeat(64)

  report.scenarios = cases.map(id => ({
    id,
    framework: id.startsWith('elements-') ? 'elements' : 'react',
    prompt: 'A synthetic test prompt.'
  }))

  report.runs = cases.flatMap(id =>
    fixture()
      .runs.filter(run => run.case === 'profile-dialog')
      .map(run => ({ ...run, case: id }))
  )

  const result = createPublicEfficiencyReport(report)

  assert.equal(result.schemaVersion, 2)

  assert.equal(result.runs.length, 36)

  assert.equal(result.scenarios.at(-1).framework, 'elements')

  report.runs.pop()

  assert.throws(() => createPublicEfficiencyReport(report), /complete matrix/)
})

const improved = () => {
  const report = fixture()
  const usage = { inputTokens: 60, cachedInputTokens: 30, outputTokens: 30, totalTokens: 90, toolCalls: 1 }

  for (const run of report.runs.filter(item => item.case === 'profile-dialog' && item.mode === 'docs')) {
    Object.assign(run, {
      status: 'passed',
      durationMs: 500,
      usage,
      attempts: [{ attempt: 1, usage, diagnostic: null }]
    })
  }

  return report
}

const group = (step, scenario, mode) => step.groups.find(item => item.case === scenario && item.mode === mode)

test('trend compares duration, tokens, errors and visual evidence for matching groups', () => {
  const review = { runs: [1, 2, 3].map(repetition => ({ case: 'profile-dialog', mode: 'docs', repetition, score: 8 })) }
  const screenshots = new Map([['profile-dialog/docs/1', 4]])
  const trend = compareEfficiencyTrend([
    createTrendSnapshot(fixture(), 'baseline'),
    createTrendSnapshot(improved(), 'candidate', { review, screenshots })
  ])
  const docs = group(trend.steps[0], 'profile-dialog', 'docs')

  assert.equal(docs.status, 'compared')

  assert.deepEqual(docs.passed, { before: 0, after: 3 })

  assert.equal(docs.errors.before.failedRuns, 3)

  assert.equal(docs.errors.after.failedAttempts, 0)

  assert.deepEqual({ change: docs.durationMs.change, percent: docs.durationMs.percent }, { change: -500, percent: -50 })

  assert.equal(docs.totalTokens.change, -30)

  assert.deepEqual(docs.visualScore, { status: 'missing', before: 'missing', after: 'measured' })

  assert.deepEqual(docs.screenshots, { before: 0, after: 1 })

  assert.equal(group(trend.steps[0], 'notification-settings', 'scratch').totalTokens.change, 0)
})

test('trend keeps missing token usage explicit instead of treating it as zero', () => {
  const partial = fixture()

  partial.runs[0].usage = null

  partial.runs[0].attempts[0].usage = null

  const trend = compareEfficiencyTrend([createTrendSnapshot(fixture(), 'a'), createTrendSnapshot(partial, 'b')])
  const tokens = group(trend.steps[0], 'profile-dialog', 'scratch').totalTokens

  assert.deepEqual(tokens, { status: 'missing', before: 'measured', after: 'partial' })
})

test('trend refuses deltas across protocols, prompts, or unmatched groups', () => {
  const verifier = fixture()

  verifier.hashes.verifier = 'e'.repeat(64)

  const protocol = compareEfficiencyTrend([createTrendSnapshot(fixture(), 'a'), createTrendSnapshot(verifier, 'b')])

  assert.ok(protocol.steps[0].groups.every(item => item.status === 'not-comparable'))

  assert.match(protocol.steps[0].groups[0].reasons.join(), /verifier hash/)

  const prompt = fixture()

  prompt.scenarios[0].prompt = 'A changed prompt.'

  prompt.runs.push({ ...prompt.runs[0], case: 'workspace-settings' })

  const steps = compareEfficiencyTrend([createTrendSnapshot(fixture(), 'a'), createTrendSnapshot(prompt, 'b')]).steps

  assert.equal(group(steps[0], 'profile-dialog', 'docs').status, 'not-comparable')

  assert.equal(group(steps[0], 'notification-settings', 'docs').status, 'compared')

  assert.deepEqual(group(steps[0], 'workspace-settings', 'scratch'), {
    case: 'workspace-settings',
    mode: 'scratch',
    status: 'unmatched',
    missingIn: 'a'
  })

  const duplicate = fixture()

  duplicate.runs[1] = duplicate.runs[0]

  assert.throws(() => createTrendSnapshot(duplicate, 'dup'), /duplicate run/)

  assert.throws(() => compareEfficiencyTrend([createTrendSnapshot(fixture(), 'only')]), /at least two/)
})

test('trend Markdown labels compared, missing and diagnostic-free rows', () => {
  const markdown = formatTrendMarkdown(
    compareEfficiencyTrend([createTrendSnapshot(fixture(), 'baseline'), createTrendSnapshot(improved(), 'candidate')])
  )

  assert.match(markdown, /## baseline → candidate/)

  assert.match(markdown, /\| profile-dialog \| docs \| 0\/3 → 3\/3 \| 3 → 0 \| 1000 → 500 \(-500, -50%\)/)

  assert.match(markdown, /missing \(missing → missing\)/)

  assert.equal(markdown.includes('Private local'), false)
})

test('rejects expanded evidence without hashes for its scenario definitions and Elements adapter', () => {
  const report = fixture()

  report.schemaVersion = 2

  assert.throws(() => createPublicEfficiencyReport(report), /string/)
})
