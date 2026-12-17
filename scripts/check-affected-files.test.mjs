import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const scriptPath = fileURLToPath(new URL('./check-affected-files.mjs', import.meta.url))

const run = (command, args, cwd, env = process.env) => {
  const result = spawnSync(command, args, { cwd, encoding: 'utf8', env })

  assert.equal(result.status, 0, result.stderr || result.stdout)

  return result.stdout
}

test('lints through the lint script, which carries the heap a whole-repository check needs', () => {
  const source = readFileSync(scriptPath, 'utf8')
  const { scripts } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))

  assert.match(scripts.lint, /--max-old-space-size=\d+ pawl check$/u)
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

test('runs Astro Doctor through the docs script when docs templates or its settings change', () => {
  const source = readFileSync(scriptPath, 'utf8')
  const { scripts } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
  const docs = JSON.parse(readFileSync(new URL('../apps/docs/package.json', import.meta.url), 'utf8'))

  assert.equal(scripts['lint:astro'], 'pnpm --filter @santi020k/lumen-docs run doctor')
  assert.match(docs.scripts.doctor, /--fail-on warning --baseline \.astro-doctor-baseline\.json$/u)
  assert.match(source, /run\('pnpm', \['run', 'lint:astro'\]\)/u)
  assert.match(scripts['validate:repo'], /pnpm run lint:astro/u)
})
