// Usage: node summarize.mjs > results.json ; combines usage metrics and host verification for both arms
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
const B = process.env.BENCH_DIR ?? process.cwd()
const arms = {}
for (const arm of process.argv.slice(2).length ? process.argv.slice(2) : ['vanilla', 'lumen', 'lumen-mcp']) {
  const usage = JSON.parse(execFileSync('node', [`${B}/metrics.mjs`, arm], { encoding: 'utf8' }))
  const verify = JSON.parse(fs.readFileSync(`${B}/verify-${arm}/verify.json`, 'utf8'))
  const protectedChanged = execFileSync('git', ['diff', '--name-only', 'HEAD', '--', 'package.json', 'pnpm-workspace.yaml', 'tsconfig.json', 'vite.config.ts', 'index.html', 'src/data.ts'], { cwd: `${B}/${arm}`, encoding: 'utf8' }).trim().split('\n').filter(Boolean)
  delete usage.modelUsage
  arms[arm] = { usage, protectedFilesChanged: protectedChanged, build: verify.build, code: verify.code, bundle: verify.bundle, summary: verify.summary, checks: verify.checks, axe: verify.axe, overflow: verify.overflow, runtimeErrors: verify.errors }
}
console.log(JSON.stringify({ arms }, null, 1))
