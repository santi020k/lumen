import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { check, exitCode } from '@santi020k/pawl'
import { BASELINE_FILE } from '@santi020k/pawl/internal'

// cspell:words baselined

// Biome lints and formats; ESLint runs the Pawl packs Biome can't cover. Both must run.
export const requiredEngines = Object.freeze(['biome', 'eslint'])

const rootDirectory = fileURLToPath(new URL('../', import.meta.url))
const setupFile = 'pawl.config.ts'
const workspaceDirectory = /^(?:apps|packages)\//u

// Typed rules read workspace packages through their built declarations. The Astro starter's scripts import
// @santi020k/lumen-core, so it is built before the check; a fresh checkout or CI has no dist yet.
export const repositoryWorkspaceImports = Object.freeze(['@santi020k/lumen-core'])

const diagnostic = (ruleId, message, severity = 2, line = 1, column = 1) => ({
  ruleId,
  message,
  severity,
  line,
  column
})

const reportsFor = entries =>
  [...Map.groupBy(entries, entry => entry.file)].map(([filePath, items]) => {
    const messages = items.map(item => item.message)

    return {
      filePath,
      messages,
      errorCount: messages.filter(message => message.severity === 2).length,
      warningCount: messages.filter(message => message.severity === 1).length
    }
  })

const validateFinding = finding => {
  assert.ok(finding && typeof finding === 'object', 'Invalid Pawl finding')

  for (const key of ['file', 'rule', 'message'])
    assert.ok(typeof finding[key] === 'string' && finding[key].length > 0, `Invalid Pawl ${key}`)

  assert.ok(['warn', 'error'].includes(finding.severity), 'Invalid Pawl severity')

  for (const key of ['line', 'column'])
    assert.ok(Number.isSafeInteger(finding[key]) && finding[key] >= 1, `Invalid Pawl ${key}`)
}

// Quality 2.1 understands ESLint JSON; preserve Pawl's locations, rules and severities.
export const evaluatePawl = result => {
  assert.ok(result && typeof result === 'object', 'Invalid Pawl result')

  assert.ok(Array.isArray(result.findings) && Array.isArray(result.setup), 'Invalid Pawl diagnostics')

  assert.equal(result.hasBaseline, false, 'Pawl baselines are not permitted')

  assert.equal(result.baselined, 0, 'Pawl findings must not be covered by a baseline')

  assert.equal(result.nothingToCheck, false, 'Pawl must check the repository files')

  assert.ok(Array.isArray(result.engines), 'Invalid Pawl engines')

  assert.deepEqual([...result.engines].sort(), [...requiredEngines], 'Pawl must run both Biome and ESLint')

  assert.equal(result.maxWarnings, 0, 'Pawl warnings must fail the check')

  const entries = result.findings.map(finding => {
    validateFinding(finding)

    return {
      file: finding.file,
      message: diagnostic(
        finding.rule,
        finding.message,
        finding.severity === 'error' ? 2 : 1,
        finding.line,
        finding.column
      )
    }
  })

  for (const issue of result.setup) {
    assert.ok(issue && typeof issue.code === 'string' && typeof issue.message === 'string', 'Invalid Pawl setup issue')

    entries.push({ file: setupFile, message: diagnostic(`pawl/${issue.code}`, issue.message) })
  }

  return { reports: reportsFor(entries), code: exitCode(result, true) }
}

// Repository-level files sit outside the workspace packages, so they check before the full build.
export const repositoryFiles = root =>
  execFileSync('git', ['ls-files', '-z', '--cached'], {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024
  })
    .split('\0')
    .filter(file => file.length > 0 && !workspaceDirectory.test(file) && existsSync(join(root, file)))

const setupFailure = (error, fallback) => {
  const message = error instanceof Error ? error.message : fallback

  return { reports: reportsFor([{ file: setupFile, message: diagnostic('pawl/setup', message) }]), code: 2 }
}

// Returns a setup failure when the build fails, and nothing when it succeeds.
export const buildRepositoryWorkspaceImports = (root = rootDirectory, packages = repositoryWorkspaceImports) => {
  // Without a filter Turbo would build the whole monorepo.
  if (packages.length === 0) return

  try {
    // Turbo prints progress on stdout, which carries the JSON report, so its output goes to stderr.
    execFileSync('pnpm', ['exec', 'turbo', 'run', 'build', ...packages.map(name => `--filter=${name}`)], {
      cwd: root,
      stdio: ['ignore', 2, 2]
    })
  } catch (error) {
    return setupFailure(error, `Could not build ${packages.join(', ')}`)
  }
}

export const runPawl = async (root = rootDirectory, files = repositoryFiles(root)) => {
  try {
    assert.equal(existsSync(join(root, BASELINE_FILE)), false, 'Remove the Pawl baseline; every finding must pass')

    assert.ok(files.length > 0, 'No repository files to check')

    return evaluatePawl(await check({ root, files, maxWarnings: 0 }))
  } catch (error) {
    return setupFailure(error, 'Pawl failed with an unknown error')
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = buildRepositoryWorkspaceImports() ?? (await runPawl())

  process.stdout.write(`${JSON.stringify(result.reports)}\n`)

  process.exitCode = result.code
}
