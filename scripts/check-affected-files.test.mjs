import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

import { lintScopes } from './lint-workspace.mjs'
import { sourceChecks } from './validation-source-checks.mjs'

const scriptPath = fileURLToPath(new URL('./check-affected-files.mjs', import.meta.url))

const run = (command, args, cwd, env = process.env) => {
  const result = spawnSync(command, args, { cwd, encoding: 'utf8', env })

  assert.equal(result.status, 0, result.stderr || result.stdout)

  return result.stdout
}

test('only splits lint passes when no affected paths were supplied', () => {
  assert.deepEqual(lintScopes([]), [['--scope', 'root'], ['apps'], ['packages']])
  const files = ['scripts/check-pawl.mjs', 'packages/core', 'apps/docs']
  assert.deepEqual(lintScopes(files), [files])
})

test('lints through the lint script, which carries the heap a whole-repository check needs', () => {
  const source = readFileSync(scriptPath, 'utf8')
  const { scripts } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))

  assert.match(scripts.lint, /--max-old-space-size=\d+ node scripts\/lint-workspace\.mjs check$/u)
  assert.match(source, /run\('pnpm', \['run', 'lint'\]\)/u)
  assert.match(source, /run\('pnpm', \['run', 'lint', \.\.\.repositoryFiles, \.\.\.workspaces\]\)/u)
  assert.doesNotMatch(source, /'exec', 'pawl'/u)
})

test('ignores committed affected files that were deleted during local version preparation', () => {
  const repository = mkdtempSync(join(tmpdir(), 'lumen-affected-files-'))

  try {
    run('git', ['init', '--quiet'], repository)

    run('git', ['config', 'user.email', 'lumen@example.com'], repository)

    run('git', ['config', 'user.name', 'Lumen Test'], repository)

    run('git', ['commit', '--allow-empty', '--quiet', '-m', 'base'], repository)

    const changeset = join(repository, 'version-preparation.md')

    writeFileSync(changeset, '# Version preparation\n')

    run('git', ['add', 'version-preparation.md'], repository)

    run('git', ['commit', '--quiet', '-m', 'add changeset'], repository)

    rmSync(changeset)

    const output = run(process.execPath, [scriptPath], repository, {
      ...process.env,
      TURBO_SCM_BASE: 'HEAD^'
    })

    assert.match(output, /No affected files require linting or spelling checks/u)
  } finally {
    rmSync(repository, { force: true, recursive: true })
  }
})

test('a release diff larger than one MiB runs full checks without passing all paths as arguments', () => {
  const repository = mkdtempSync(join(tmpdir(), 'lumen-affected-release-'))
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_')))
  const git = args => run('git', args, repository, env)

  try {
    git(['init', '--quiet'])
    git(['config', 'user.email', 'lumen@example.com'])
    git(['config', 'user.name', 'Lumen Test'])
    git(['commit', '--allow-empty', '--quiet', '-m', 'base'])

    const section = 'a'.repeat(180)
    const docs = join(repository, 'docs', section, section, section, section)

    mkdirSync(docs, { recursive: true })
    for (let index = 0; index < 1500; index += 1) writeFileSync(join(docs, `${index}.md`), '')

    git(['add', 'docs'])
    git(['commit', '--quiet', '-m', 'release'])
    writeFileSync(join(repository, 'pnpm'), '#!/bin/sh\necho "$@"\n', { mode: 0o755 })

    const output = run(process.execPath, [scriptPath], repository, {
      ...env,
      PATH: `${repository}:${env.PATH}`,
      TURBO_SCM_BASE: 'HEAD^',
      TURBO_SCM_HEAD: git(['rev-parse', 'HEAD']).trim()
    })

    assert.deepEqual(output.trim().split('\n'), ['run lint', 'run lint:spell'])
  } finally {
    rmSync(repository, { force: true, recursive: true })
  }
})

test('runs Astro Doctor through the docs script when docs templates or its settings change', () => {
  const source = readFileSync(scriptPath, 'utf8')
  const { scripts } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
  const docs = JSON.parse(readFileSync(new URL('../apps/docs/package.json', import.meta.url), 'utf8'))

  assert.equal(
    scripts['lint:astro'],
    'pnpm --filter @santi020k/lumen-docs --filter @santi020k/lumen-dots-site run doctor'
  )
  assert.match(docs.scripts.doctor, /--fail-on warning --baseline \.astro-doctor-baseline\.json$/u)
  assert.match(source, /run\('pnpm', \['run', 'lint:astro'\]\)/u)
  assert.ok(sourceChecks.includes('lint:astro'))
  assert.ok(scripts['validate:repo'].split(' && ').includes('node scripts/validation-source-checks.mjs'))
})
