import { execFileSync, spawn, spawnSync } from 'node:child_process'
import { appendFileSync, fstatSync, readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

import { parallelChecks, verifiedPush } from './lib/parallel-hooks.mjs'
import { runPushStep } from './lib/push-retry.mjs'
import { memberCommand, platformJobs, platformPlan, scheduleEnvironment } from './lib/push-schedule.mjs'
import { isValidated } from './lib/validation-stamp.mjs'

export { memberCommand }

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

// Runs a check live unless validation already enforced its coverage, alone or in a group.
export function liveCheck(args, validated, execute) {
  if (!coveredByValidation(args, validated)) return execute()

  process.stdout.write('pnpm run validate enforced web unit coverage on this tree and runtime.\n')

  return 0
}

// Quality replays Git's finite update stream from a separate file for each step.
// Never wait for interactive stdin on a manual invocation.
function pushRecord() {
  if (process.env.QUALITY_HOOK !== 'pre-push') return
  const input = fstatSync(0)
  if (input.isFile() && input.size <= 65536) return readFileSync(0, 'utf8')
}

export function formatDuration(milliseconds) {
  const seconds = Math.round(milliseconds / 1000)
  const minutes = Math.floor(seconds / 60)
  return minutes ? `${minutes}m ${String(seconds % 60).padStart(2, '0')}s` : `${seconds}s`
}

// Output is inherited, so nothing here repeats it.
export function memberOutcome(member, code, signal, milliseconds) {
  const command = memberCommand(member)
  const took = milliseconds === undefined ? '' : formatDuration(milliseconds)
  if (code === 0) return { status: 0, message: `Passed ${command}${took && ` in ${took}`}\n` }
  const reason = signal ? `signal ${signal}` : `exit status ${code ?? 1}`
  return {
    status: code || 1,
    message: `Failed ${command} with ${reason}${took && ` after ${took}`}.\nReproduce: ${command}\n`
  }
}

function runMember(args, env, compareCached) {
  process.stdout.write(`Starting ${memberCommand(args)}\n`)
  const started = Date.now()
  return new Promise((resolve, reject) => {
    const child = spawn('bash', compareCached ? [...args, '--cached'] : args, {
      env,
      stdio: ['ignore', 'inherit', 'inherit']
    })
    child.once('error', reject)
    child.once('close', (code, signal) => {
      const { status, message } = memberOutcome(args, code, signal, Date.now() - started)
      ;(status ? process.stderr : process.stdout).write(message)
      resolve(status)
    })
  })
}

export function groupMembers(args) {
  const members = [[]]
  for (const value of args) {
    if (value === '--and') members.push([])
    else members.at(-1).push(value)
  }
  if (members.length < 2 || members.some(member => !member.length))
    throw new Error('Expected independent commands separated by --and')
  return members
}

// `--parallel` runs members two at a time. `--sequential` runs them one at a time, for checks
// that measure the machine, and still runs the next after one fails. Either way each member
// keeps its own retry record, so a retry reruns only the members that did not pass.
export const groupJobs = { '--parallel': undefined, '--sequential': 1 }

function memberState(entry) {
  if (!entry) return 'skipped'
  if (entry.status !== 0) return 'failed'
  if (entry.ran) return 'passed'
  return 'reused'
}

// One line per member, in quality.yml order, each ending with the command that reruns it. A member
// without an entry never started because a prerequisite did not pass. A pass without a run was
// reused from an earlier verified push or attempt.
export function groupSummary(members, report, milliseconds) {
  let complete = true
  const lines = members.map(member => {
    const command = memberCommand(member)
    const entry = report.get(command)
    const took = entry?.ran ? formatDuration(entry.milliseconds) : ''
    const state = memberState(entry)
    if (state === 'skipped' || state === 'failed') complete = false
    return `  ${state.padEnd(8)}${took.padEnd(9)}${command}`
  })
  return [
    `Checks finished in ${formatDuration(milliseconds)}:`,
    ...lines,
    ...(complete
      ? []
      : [
          'Retry the same push to rerun only the failed and skipped checks.',
          'A verified clean push can reuse passing checks while their inputs and runtime match.'
        ]),
    ''
  ].join('\n')
}

// Quality can buffer a whole group until it exits. This worktree-local log is diagnostic only.
function progressLog() {
  try {
    const path = execFileSync('git', ['rev-parse', '--git-path', 'lumen-pre-push.log'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore']
    }).trimEnd()
    return (member, state) => {
      try {
        appendFileSync(path, `${new Date().toISOString()} ${process.pid} ${state} ${memberCommand(member)}\n`)
      } catch {
        // Missing diagnostics must never change the outcome of a check.
      }
    }
  } catch {
    // Outside a Git worktree there is no local progress log.
  }
}

async function runGroup(members, jobs, options, runOne) {
  const log = process.env.QUALITY_HOOK === 'pre-push' ? progressLog() : undefined
  const report = new Map()
  const started = Date.now()
  const status = await parallelChecks(
    members,
    async member => {
      const entry = { ran: false, status: undefined, milliseconds: 0 }
      const begun = Date.now()
      report.set(memberCommand(member), entry)
      try {
        entry.status = await runOne(member, () => {
          entry.ran = true
          log?.(member, 'started')
        })
        return entry.status
      } finally {
        entry.milliseconds = Date.now() - begun
        log?.(member, memberState(entry))
      }
    },
    jobs,
    { name: memberCommand, ...options }
  )
  process.stdout.write(groupSummary(members, report, Date.now() - started))
  return status
}

// `--schedule` runs the platform checks named in scripts/lib/push-schedule.mjs with their
// resources and prerequisites, up to three at a time. Only its members get scheduleEnvironment,
// which keeps native capture roots out of test-results/. The retry key still reads the hook's own
// environment, so the same check run directly or in the schedule keeps one record.
export function group(mode, args, env = process.env) {
  const members = groupMembers(args)
  if (mode !== '--schedule') return { members, jobs: groupJobs[mode], options: {}, env }
  const options = platformPlan(members)
  const jobs = platformJobs()
  process.stdout.write(`Running ${members.length} platform checks, up to ${jobs} at a time.\n`)
  return { members, jobs, options, env: { ...env, ...scheduleEnvironment } }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2)
  const validated = () => isValidated(process.cwd())

  if (args.length && (Object.hasOwn(groupJobs, args[0]) || args[0] === '--schedule')) {
    const { members, jobs, options, env } = group(args[0], args.slice(1))
    const record = pushRecord()
    if (args[0] === '--schedule') {
      const push = verifiedPush(process.cwd(), process.env, record)
      env.LUMEN_CAPTURE_TARGET = push?.target ?? ''
      // A creation has no remote base. Keep Quality's range empty so selection still covers every component.
      env.LUMEN_CAPTURE_CREATE_HEAD = push && !env.QUALITY_PUSH_BASE ? push.head : ''
    }
    process.exitCode = await runGroup(members, jobs, options, (member, started) =>
      runPushStep(
        process.cwd(),
        member,
        process.env,
        compareCached => {
          started()
          return liveCheck(member, validated, () => runMember(member, env, args[0] === '--schedule' && compareCached))
        },
        record
      )
    )
  } else if (args.length) {
    process.exitCode = runPushStep(
      process.cwd(),
      args,
      process.env,
      () => liveCheck(args, validated, () => run('bash', args)),
      pushRecord()
    )
  } else {
    const command = workspaceCommand(isValidated(process.cwd()))

    process.stdout.write(`Running pnpm run ${command} before the remaining platform checks.\n`)

    process.exitCode = run('pnpm', ['run', command])
  }
}
