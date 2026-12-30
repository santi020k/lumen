// Fast local mobile feedback before a push. It audits the routes that miss CI budgets most often
// (Docs Button guide, Astro starter and Dots home) with a CPU slowdown calibrated to a GitHub
// runner. It never replaces `check:docs-performance` or `check:dots-performance`, which audit
// every route at Lighthouse's standard profile. The push hook runs it first in each mode of
// scripts/pre-push-performance.sh, so a likely hosted miss fails early. See docs/continuous-validation.md.
import { spawn } from 'node:child_process'
import { stat } from 'node:fs/promises'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

import { buildCommands, parseDiagnosticArgs } from './lib/docs-performance.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const outputs = { docs: 'apps/docs/cloudflare/dist/index.html', dots: 'apps/dots/dist/index.html' }
const runs = parseDiagnosticArgs(process.argv.slice(2))

/**
 * @param {string} command
 * @param {string[]} args
 * @returns {Promise<number>}
 */
const run = (command, args) =>
  new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd: root, stdio: 'inherit' })

    child.once('error', reject)

    child.once('exit', code => resolve(code ?? 1))
  })

/** @type {{ site: string, outcome: string, command: string }[]} */
const summary = []

for (const { args, build, site } of runs) {
  const command = `node scripts/check-docs-performance.mjs ${args.join(' ')}`

  if (build) {
    const [executable, ...buildArgs] = buildCommands[site].split(' ')
    process.stdout.write(`Building ${site}: ${buildCommands[site]}\n`)
    if ((await run(executable, buildArgs)) !== 0) {
      summary.push({ command: buildCommands[site], outcome: 'build failed', site })
      continue
    }
  }

  try {
    await stat(path.join(root, outputs[site]))
  } catch {
    summary.push({ command: `${buildCommands[site]} && ${command}`, outcome: 'not built', site })
    continue
  }

  const code = await run(process.execPath, ['scripts/check-docs-performance.mjs', ...args])
  summary.push({ command, outcome: code === 0 ? 'passed' : 'failed', site })
}

process.stdout.write('\nMobile performance diagnosis (early feedback; the standard audits stay required):\n')
for (const { command, outcome, site } of summary) {
  process.stdout.write(`  ${outcome === 'passed' ? 'PASS' : 'FAIL'} ${site}: ${outcome}\n`)
  if (outcome !== 'passed') process.stdout.write(`    Rerun: ${command}\n`)
}

if (summary.some(({ outcome }) => outcome !== 'passed')) process.exitCode = 1
