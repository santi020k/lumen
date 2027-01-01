// Runs the lumen-biome command as a child process so argument parsing, output and exit codes are tested
// the way consumers invoke it.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { checkFiles } from './coverage.mjs'

const bin = fileURLToPath(new URL('./bin.mjs', import.meta.url))

let project
let privateSelector
let clean
let dashed

const run = args => spawnSync(process.execPath, [bin, ...args], { cwd: project, encoding: 'utf8' })

before(() => {
  project = mkdtempSync(join(tmpdir(), 'lumen-biome-bin-'))
  privateSelector = join(project, 'private.css')
  clean = join(project, 'clean.css')
  dashed = join(project, '--json.css')
  writeFileSync(privateSelector, '.ui-button__icon { color: red; }\n')
  writeFileSync(clean, '.card { display: block; }\n')
  writeFileSync(dashed, '.ui-button__icon { color: red; }\n')
})

after(() => {
  if (project) rmSync(project, { force: true, recursive: true })
})

describe('lumen-biome command', () => {
  it('prints text findings by default and exits with 1 for errors', () => {
    const result = run([privateSelector])

    assert.equal(result.status, 1, result.stderr)
    assert.match(result.stdout, /private\.css:1:\d+ error \[lumen\/no-internal-selectors\] /u)
    assert.doesNotMatch(result.stdout, /^\{/u)
  })

  it('emits exactly JSON.stringify({ findings }) with --json', () => {
    const result = run(['--json', privateSelector])

    assert.equal(result.status, 1, result.stderr)
    assert.equal(result.stdout, JSON.stringify({ findings: checkFiles([privateSelector], 'recommended') }))
  })

  it('accepts --json alongside --preset strict in either order', () => {
    const expected = JSON.stringify({ findings: checkFiles([privateSelector], 'strict') })

    for (const args of [
      ['--preset', 'strict', '--json', privateSelector],
      ['--json', '--preset', 'strict', privateSelector]
    ]) {
      const result = run(args)

      assert.equal(result.status, 1, result.stderr)
      assert.equal(result.stdout, expected)
    }
  })

  it('exits with 0 for warnings only', () => {
    const result = run(['--preset', 'migration', '--json', privateSelector])
    const { findings } = JSON.parse(result.stdout)

    assert.equal(result.status, 0, result.stderr)
    assert.ok(findings.length > 0)
    assert.ok(findings.every(finding => finding.severity !== 2))
  })

  it('emits an empty findings list for clean files', () => {
    const result = run(['--json', clean])

    assert.equal(result.status, 0, result.stderr)
    assert.equal(result.stdout, JSON.stringify({ findings: [] }))
  })

  it('treats arguments after -- as files', () => {
    const result = run(['--json', '--', dashed])

    assert.equal(result.status, 1, result.stderr)
    assert.equal(result.stdout, JSON.stringify({ findings: checkFiles([dashed], 'recommended') }))
  })

  it('treats a relative path that looks like an option as a file after --', () => {
    const result = run(['--json', '--', '--json.css'])

    assert.equal(result.status, 1, result.stderr)
    assert.equal(JSON.parse(result.stdout).findings[0].file, '--json.css')
  })

  it('exits with 2 for usage and setup failures', () => {
    for (const args of [
      [],
      ['--json'],
      ['--json', '--'],
      ['--preset'],
      ['--preset', 'unknown', '--json', clean],
      ['--unknown', clean],
      ['--json', join(project, 'missing.css')],
      ['--json', join(project, 'file.txt')]
    ]) {
      const result = run(args)

      assert.equal(result.status, 2, `${args.join(' ')}\n${result.stdout}`)
      assert.equal(result.stdout, '')
      assert.notEqual(result.stderr, '')
    }
  })
})
