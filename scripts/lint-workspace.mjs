import { spawnSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'

// A single typed ESLint process exhausts its heap across all projects. Keep explicit
// targets intact for lint:affected and release the heap between full-workspace passes.
export const lintScopes = targets => (targets.length ? [targets] : [['--scope', 'root'], ['apps'], ['packages']])

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [action, ...targets] = process.argv.slice(2)
  if (action !== 'check' && action !== 'fix') throw new Error('Expected a Pawl check or fix action')

  for (const scope of lintScopes(targets)) {
    const result = spawnSync('pawl', [action, ...scope], { stdio: 'inherit' })
    if (result.error) throw result.error
    if (result.status !== 0) {
      process.exitCode = result.status ?? 1
      break
    }
  }
}
