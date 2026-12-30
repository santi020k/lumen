import { spawn, spawnSync } from 'node:child_process'
import { fstatSync, readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

import { parallelChecks } from './lib/parallel-hooks.mjs'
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

// `pnpm run validate` runs `test:web-coverage` with its thresholds, so the hook's coverage step
// reuses a clean tree that passed validation with this runtime. A direct run of the mode still runs.
export const coverageStep = ['scripts/pre-push-web.sh', 'coverage']

export const coveredByValidation = (args, validated) =>
  args.length === coverageStep.length && args.every((value, index) => value === coverageStep[index]) && validated()

// Quality replays Git's finite update stream from a separate file for each step.
// Never wait for interactive stdin on a manual invocation.
function pushRecord() {
  if (process.env.QUALITY_HOOK !== 'pre-push' || process.env.QUALITY_PUSH_HEAD) return
  const input = fstatSync(0)
  if (input.isFile() && input.size <= 65536) return readFileSync(0, 'utf8')
}

// Members come from quality.yml as fixed script paths and modes, so a plain join is the
// command to rerun. Output is inherited, so nothing here repeats it.
export const memberCommand = member => ['bash', ...member].join(' ')

export function memberOutcome(member, code, signal) {
  const command = memberCommand(member)
  if (code === 0) return { status: 0, message: `Passed ${command}\n` }
  const reason = signal ? `signal ${signal}` : `exit status ${code ?? 1}`
  return {
    status: code || 1,
    message: `Failed ${command} with ${reason}.\nReproduce: ${command}\n`
  }
}

function runMember(args) {
  process.stdout.write(`Starting ${memberCommand(args)}\n`)
  return new Promise((resolve, reject) => {
    const child = spawn('bash', args, { stdio: ['ignore', 'inherit', 'inherit'] })
    child.once('error', reject)
    child.once('close', (code, signal) => {
      const { status, message } = memberOutcome(args, code, signal)
      ;(status ? process.stderr : process.stdout).write(message)
      resolve(status)
    })
  })
}

export function groupMembers(args) {
  const separator = args.indexOf('--and')
  if (separator < 1 || separator >= args.length - 1 || args.lastIndexOf('--and') !== separator)
    throw new Error('Expected two independent commands')
  return [args.slice(0, separator), args.slice(separator + 1)]
}

// `--parallel` runs two members side by side. `--sequential` runs them one at a time, for checks
// that measure the machine, and still runs the second after the first fails. Either way each
// member keeps its own retry record, so a retry reruns only the members that did not pass.
export const groupJobs = { '--parallel': undefined, '--sequential': 1 }

export function runGroup(mode, members, runOne) {
  return parallelChecks(groupMembers(members), runOne, groupJobs[mode], { name: memberCommand })
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2)

  if (args.length) {
    const record = pushRecord()
    process.exitCode = Object.hasOwn(groupJobs, args[0])
      ? await runGroup(args[0], args.slice(1), member =>
          runPushStep(process.cwd(), member, process.env, () => runMember(member), record)
        )
      : runPushStep(
          process.cwd(),
          args,
          process.env,
          () => {
            if (!coveredByValidation(args, () => isValidated(process.cwd()))) return run('bash', args)

            process.stdout.write('pnpm run validate enforced web unit coverage on this tree and runtime.\n')

            return 0
          },
          record
        )
  } else {
    const command = workspaceCommand(isValidated(process.cwd()))

    process.stdout.write(`Running pnpm run ${command} before the remaining platform checks.\n`)

    process.exitCode = run('pnpm', ['run', command])
  }
}
