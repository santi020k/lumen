import { execFileSync } from 'node:child_process'
import { appendFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

// Decides, before any secret or production step, what a docs, Dots or MCP deployment run may do with
// its checked-out revision. Every workflow runs it in its planning job and again right before
// delivery, because "Re-run failed jobs" repeats only the delivery job, possibly days later.
//
//   deploy  the revision is the head of main and the live target does not prove it serves it.
//   verify  the live target already reports this revision: skip the build and the upload and
//           only repeat the live checks. `--force` turns this into deploy.
//   stale   main has moved past the revision. Delivering it could replace a newer deployment, so
//           the run stops: `--on-stale skip` reports it, `--on-stale fail` fails the job.
//
// Missing, unreadable or malformed live evidence never selects `verify`; it falls back to deploy.

export const targets = ['docs', 'dots', 'mcp']

const fullRevision = /^[a-f0-9]{40}$/u
const timeout = 15_000

const assertRevision = (value, label) => {
  if (typeof value !== 'string' || !fullRevision.test(value))
    throw new Error(`${label} must be a full lowercase commit SHA, got ${JSON.stringify(value)}`)
}

/** Pure decision: which action this run may take for its revision. */
export const decideDelivery = ({ force = false, live, mainHead, revision, target }) => {
  if (!targets.includes(target)) throw new Error(`Unknown deployment target ${JSON.stringify(target)}`)

  assertRevision(revision, 'The deployment revision')

  assertRevision(mainHead, 'The main head')

  if (revision !== mainHead)
    return {
      action: 'stale',
      reason: `${target}: main moved from ${revision} to ${mainHead}; this run must not replace a newer delivery.`
    }

  const evidence = typeof live === 'string' && fullRevision.test(live) ? live : undefined

  if (evidence === revision && !force)
    return {
      action: 'verify',
      reason: `${target}: the live target already serves ${revision}; only live checks repeat.`
    }

  if (evidence === revision)
    return { action: 'deploy', reason: `${target}: forced redeployment of ${revision}, which is already live.` }

  return {
    action: 'deploy',
    reason: evidence
      ? `${target}: the live target serves ${evidence}; deploying ${revision}.`
      : `${target}: no live evidence for ${revision}; deploying it.`
  }
}

/** Read `{ "revision": "<sha>" }` from a live release record. Any failure means no evidence. */
export const readLiveRevision = async (url, fetcher = fetch) => {
  try {
    const response = await fetcher(url, {
      cache: 'no-store',
      headers: { Accept: 'application/json' },
      redirect: 'follow',
      signal: AbortSignal.timeout(timeout)
    })

    if (!response.ok) {
      await response.body?.cancel()

      return
    }

    const revision = JSON.parse(await response.text())?.revision

    return typeof revision === 'string' && fullRevision.test(revision) ? revision : undefined
  } catch {
    // An unreachable site or invalid JSON provides no evidence for reuse.
  }
}

const readArgument = (argv, name) => {
  const index = argv.indexOf(name)

  if (index === -1) return

  const value = argv[index + 1]

  if (!value || value.startsWith('--')) throw new Error(`${name} requires a value`)

  return value
}

export const parseArguments = argv => {
  const known = new Set(['--target', '--live-url', '--on-stale', '--force'])

  for (const [index, argument] of argv.entries()) {
    const previous = argv[index - 1]

    if (argument.startsWith('--') && !known.has(argument)) throw new Error(`Unknown option ${argument}`)

    if (!argument.startsWith('--') && !['--target', '--live-url', '--on-stale'].includes(previous))
      throw new Error(`Unexpected argument ${argument}`)
  }

  const target = readArgument(argv, '--target')
  const liveUrl = readArgument(argv, '--live-url')
  const onStale = readArgument(argv, '--on-stale') ?? 'fail'

  if (!targets.includes(target)) throw new Error(`--target must be one of ${targets.join(', ')}`)

  if (!['fail', 'skip'].includes(onStale)) throw new Error('--on-stale must be fail or skip')

  if (liveUrl) {
    const url = new URL(liveUrl)

    if (url.protocol !== 'https:' || url.username || url.password)
      throw new Error('--live-url must be an HTTPS URL without credentials')
  }

  return { force: argv.includes('--force'), liveUrl, onStale, target }
}

/** Run the guard for the checked-out revision and report the action to GitHub Actions. */
export const runGuard = async ({
  argv,
  fetcher = fetch,
  output = process.env.GITHUB_OUTPUT,
  readGit = args => execFileSync('git', args, { encoding: 'utf8' }).trim(),
  write = text => process.stdout.write(text)
}) => {
  const { force, liveUrl, onStale, target } = parseArguments(argv)
  const revision = readGit(['rev-parse', 'HEAD'])
  const mainHead = readGit(['rev-parse', 'refs/remotes/origin/main'])
  const live = liveUrl ? await readLiveRevision(liveUrl, fetcher) : undefined
  const decision = decideDelivery({ force, live, mainHead, revision, target })
  const staleLevel = onStale === 'fail' ? 'error' : 'warning'
  const annotation = decision.action === 'stale' ? staleLevel : 'notice'

  write(`::${annotation}::${decision.reason}\n`)

  if (output) await appendFile(output, `action=${decision.action}\nrevision=${revision}\n`)

  return { ...decision, exitCode: decision.action === 'stale' && onStale === 'fail' ? 1 : 0 }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { exitCode } = await runGuard({ argv: process.argv.slice(2) })

  process.exitCode = exitCode
}
