import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const quality = process.argv[2] ?? 'quality'
const policies = JSON.parse(readFileSync('quality-readiness.json', 'utf8'))
const revision = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim()
const directory = mkdtempSync(join(tmpdir(), 'lumen-readiness-'))
const path = join(directory, 'evidence.json')
const apple = '.github/workflows/apple-native.yml'
const docs = '.github/workflows/docs-performance.yml'
const runs = policies.map(({ workflow, jobs, tools }) => ({
  schema_version: 1,
  workflow,
  revision,
  created_at: new Date().toISOString(),
  tools: Object.fromEntries(tools.map(tool => [tool.name, tool.version])),
  jobs: jobs.map(({ name }) => ({ name, status: 'success' }))
}))

function check(command, evidence, expected) {
  writeFileSync(path, JSON.stringify(evidence))
  const result = spawnSync(quality, [...command, '--evidence', path, '--format', 'json'], { encoding: 'utf8' })
  if (result.error) throw result.error
  assert.equal(result.status, expected ? 0 : 1, result.stderr || result.stdout)
  const report = JSON.parse(result.stdout)
  assert.equal(report.ok, expected)
  return report.workflows
}

try {
  const doctor = ['release', 'doctor']
  check(doctor, runs, true)
  check(doctor, runs.slice(1), false)
  check(
    doctor,
    runs.map(run => ({ ...run, revision: '0'.repeat(40) })),
    false
  )
  check(
    doctor,
    runs.map(run => ({ ...run, created_at: '2000-01-01T00:00:00Z' })),
    false
  )
  const failures = new Map([
    ['Run Apple watch', 'Run the selected Swift checks'],
    ['Apple swift', 'Require Swift package and watch results'],
    ['Apple full qualification', 'Require every Apple surface before signing eligibility'],
    ['Mobile budgets (dots)', 'Build Dots and check its mobile budgets'],
    ['lighthouse', 'Require both mobile budget checks']
  ])
  for (const run of runs) {
    for (const job of run.jobs) {
      if (failures.has(job.name)) Object.assign(job, { status: 'failure', failing_step: failures.get(job.name) })
    }
  }
  check(doctor, runs, false)
  const reports = check(['ci', 'diagnose'], runs, false)
  assert.deepEqual(
    reports[apple].diagnosis.upstream.map(job => job.name),
    ['Run Apple watch']
  )
  assert.equal(reports[apple].diagnosis.downstream.length, 2)
  assert.deepEqual(
    reports[docs].diagnosis.upstream.map(job => job.name),
    ['Mobile budgets (dots)']
  )
  assert.deepEqual(
    reports[docs].diagnosis.downstream.map(job => job.name),
    ['lighthouse']
  )
  process.stdout.write('Lumen readiness fixtures passed. No hosted checks ran.\n')
} finally {
  rmSync(directory, { recursive: true, force: true })
}
