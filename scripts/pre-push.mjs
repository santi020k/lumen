import { spawnSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'

import { isValidated } from './lib/validation-stamp.mjs'

// The stamp covers only pnpm run validate. Restore build outputs even on a hit:
// the independent consumer and browser checks in quality.yml need them.
export const workspaceCommand = validated => (validated ? 'build' : 'validate')

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const command = workspaceCommand(isValidated(process.cwd()))

  process.stdout.write(`Running pnpm run ${command} before the remaining platform checks.\n`)

  const result = spawnSync('pnpm', ['run', command], { stdio: 'inherit' })

  if (result.error) throw result.error

  process.exitCode = result.status ?? 1
}
