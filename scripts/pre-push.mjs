import { spawnSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'

import { runPushStep } from './lib/push-retry.mjs'
import { isValidated } from './lib/validation-stamp.mjs'

// The workspace stamp only covers pnpm run validate. Always restore build
// outputs for downstream consumers, including on a push retry.
export const workspaceCommand = validated => (validated ? 'build' : 'validate')

const run = (command, args) => {
  const result = spawnSync(command, args, { stdio: 'inherit' })

  if (result.error) throw result.error

  return result.status ?? 1
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2)

  if (args.length) {
    process.exitCode = runPushStep(process.cwd(), args, process.env, () => run('bash', args))
  } else {
    const command = workspaceCommand(isValidated(process.cwd()))

    process.stdout.write(`Running pnpm run ${command} before the remaining platform checks.\n`)

    process.exitCode = run('pnpm', ['run', command])
  }
}
