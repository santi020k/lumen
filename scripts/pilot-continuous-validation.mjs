import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const quality = process.argv[2] ?? 'quality'
const directory = mkdtempSync(join(tmpdir(), 'lumen-validation-'))
const history = join(directory, 'history.json')
const graph = JSON.parse(readFileSync('quality-validation.json', 'utf8'))
const suite = 'release-contract-tests'

function analyze(samples, expected) {
  writeFileSync(history, JSON.stringify(samples))
  const result = spawnSync(quality, ['ci', 'flaky', '--history', history, '--format', 'json'], { encoding: 'utf8' })
  if (result.error) throw result.error
  assert.equal(result.status, expected, result.stderr || result.stdout)
  return JSON.parse(result.stdout)
}

try {
  const samples = []
  const file = join(directory, 'release.test.mjs')
  for (const attempt of ['first', 'second']) {
    const output = join(directory, attempt)
    writeFileSync(
      file,
      `import test from 'node:test'
      test('contract', () => { if ('${attempt}' === 'first') throw Error('fixture') })
      test('stable', () => {})
      test.skip('pending', () => {})
    `
    )
    const { command, args } = graph.nodes[suite]
    const result = spawnSync(command, [...args.slice(0, 2), file], {
      encoding: 'utf8',
      env: { ...process.env, QUALITY_TEST_RESULTS: output }
    })
    if (result.error) throw result.error
    assert.equal(result.status, attempt === 'first' ? 1 : 0, result.stderr || result.stdout)
    for (const line of readFileSync(output, 'utf8').trim().split('\n')) {
      samples.push({ ...JSON.parse(line), suite, attempt, revision: 'a'.repeat(40), environment: 'fixture' })
    }
  }

  const report = analyze(samples, 1)
  assert.equal(report.counts.flaky, 1)
  assert.equal(report.counts.skipped, 2)
  assert.match(report.flaky[0].test, /contract$/)
  assert.equal(
    analyze(
      samples.filter(row => row.attempt === 'second'),
      0
    ).counts.flaky,
    0
  )
  assert.equal(
    analyze(
      samples.map(row => ({ ...row, environment: row.attempt })),
      1
    ).counts.flaky,
    0
  )
  process.stdout.write('Lumen test reporter and flaky detection passed.\n')
} finally {
  rmSync(directory, { recursive: true, force: true })
}
