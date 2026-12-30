import { execFileSync } from 'node:child_process'
import { mkdirSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import { beginValidation, recordValidation, validationStart } from './lib/validation-stamp.mjs'

// `pnpm run validate` calls `begin` before its checks and `record` after they all pass.
const [command] = process.argv.slice(2)

// Release timing is observational: any failure here leaves the gate and the stamp unchanged.
const keptTimes = 20
const timingName = /^[1-9]\d{0,15}\.json$/u

const git = arguments_ =>
  execFileSync('git', arguments_, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()

// The start marker's modification time, in whole milliseconds, read before `record` removes it.
const startTime = () => {
  try {
    const time = Math.floor(validationStart(process.cwd())?.time)

    return Number.isSafeInteger(time) && time > 0 && time <= Date.now() ? time : undefined
  } catch {
    // An unreadable marker leaves the timing unknown. The validation gate still runs.
  }
}

const pruneTimes = directory => {
  try {
    const timings = readdirSync(directory)
      .filter(name => timingName.test(name))
      .sort((a, b) => Number.parseInt(a, 10) - Number.parseInt(b, 10))

    for (const name of timings.slice(0, -keptTimes)) rmSync(join(directory, name), { force: true })
  } catch {
    // A later run prunes again.
  }
}

// Save only the commit and the timing of a run that produced an exact stamp. No environment, commands or logs.
const saveTiming = (tree, start) => {
  try {
    const finished = Date.now()

    if (start === undefined || start > finished) return false

    const head = git(['rev-parse', '--verify', 'HEAD'])

    if (!/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/u.test(head) || git(['rev-parse', `${head}^{tree}`]) !== tree) return false

    const directory = git(['rev-parse', '--path-format=absolute', '--git-path', 'lumen/validation-times'])
    const file = join(directory, `${start}.json`)
    const temporary = `${file}.${process.pid}.tmp`

    mkdirSync(directory, { recursive: true })

    try {
      writeFileSync(
        temporary,
        `${JSON.stringify({ head, started_at_unix_ms: start, duration_ms: finished - start })}\n`
      )

      renameSync(temporary, file)
    } finally {
      rmSync(temporary, { force: true })
    }

    pruneTimes(directory)

    return true
  } catch {
    return false
  }
}

if (command === 'begin') {
  if (!beginValidation(process.cwd())) {
    process.stdout.write('The checkout has local changes, so the pre-push hook will repeat workspace validation.\n')
  }
} else if (command === 'record') {
  const start = startTime()
  const tree = recordValidation(process.cwd())

  if (tree) {
    process.stdout.write(`Validated tree ${tree.slice(0, 12)}. Platform checks still run on push.\n`)

    if (saveTiming(tree, start)) process.stdout.write(`Release timing for this run: --validation ${start}\n`)
  }
} else {
  process.stderr.write('Usage: node scripts/validation-stamp.mjs begin|record\n')

  process.exitCode = 2
}
