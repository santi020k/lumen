import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

import { planRetries } from './retry-deployments.mjs'

const head = 'a'.repeat(40)
const repository = 'example/lumen'
const failure = {
  id: 21,
  run_attempt: 2,
  head_sha: head,
  head_branch: 'main',
  head_repository: { full_name: repository },
  status: 'completed',
  conclusion: 'failure'
}
const plan = (history, options = {}) =>
  planRetries({
    head,
    revision: head,
    repository,
    target: 'all',
    report: line => assert.match(line, /selected|skipped/u),
    read(path) {
      if (path === 'commits/main') return { sha: head }
      const name = path.split('/')[2].split('.')[0].slice(7)
      assert.equal(path, `actions/workflows/deploy-${name}.yml/runs?branch=main&head_sha=${head}&per_page=1`)
      return {
        workflow_runs: (history[name] ?? []).map(run => ({ path: `.github/workflows/deploy-${name}.yml`, ...run }))
      }
    },
    ...options
  })

test('request only failed targets and never fall back past a newer success or active run', () => {
  const history = {
    docs: [{ ...failure, conclusion: 'success' }, failure],
    dots: [failure],
    mcp: [{ ...failure, status: 'in_progress', conclusion: null }, failure]
  }
  assert.deepEqual(plan(history), [{ target: 'dots', id: 21, attempt: 2 }])
  assert.deepEqual(plan(history, { target: 'docs' }), [])
  assert.deepEqual(plan({}), [])
  assert.deepEqual(plan({ docs: [failure], mcp: [{ ...failure, id: 22 }] }), [
    { target: 'docs', id: 21, attempt: 2 },
    { target: 'mcp', id: 22, attempt: 2 }
  ])
})

test('reject stale, unrelated and incomplete deployment evidence', () => {
  for (const patch of [
    { head_sha: 'b'.repeat(40) },
    { head_repository: null },
    { path: 'release.yml' },
    { id: -1 },
    { run_attempt: null }
  ])
    assert.throws(() => plan({ docs: [{ ...failure, ...patch }] }), /Invalid deployment evidence/u)
  assert.throws(() => plan({}, { target: 'release' }), /Unknown deployment target/u)
  assert.throws(() => plan({}, { revision: 'b'.repeat(40) }), /current main/u)
  assert.throws(() => plan({}, { read: () => ({ sha: 'b'.repeat(40) }) }), /current main/u)
})

test('the write job verifies the attempt and never checks out code or starts a new deployment', () => {
  const workflow = readFileSync(new URL('../workflows/retry-deployments.yml', import.meta.url), 'utf8')
  const retry = workflow.split('\n  retry:\n')[1]
  assert.match(retry, /fail-fast: false/u)
  assert.match(retry, /\.run_attempt \| tostring/u)
  assert.match(retry, /rerun-failed-jobs/u)
  assert.doesNotMatch(retry, /actions\/checkout|dispatches|secrets\./u)
})
