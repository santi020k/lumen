// cspell:words rustc
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { release } from 'node:os'
import { join } from 'node:path'

import { cleanTree } from './validation-stamp.mjs'

// A full local run can exceed 90 minutes. Never extend the lifetime on a hit.
const retryWindow = 4 * 60 * 60 * 1000
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex')

const runtime = (script, env) => {
  const version = (command, args, environment = env) =>
    execFileSync(command, args, { encoding: 'utf8', env: environment, stdio: ['ignore', 'pipe', 'ignore'] }).trim()
  const tools = [process.version, process.platform, process.arch, release(), version('pnpm', ['--version'])]

  if (script === 'scripts/pre-push-rust.sh') tools.push(version('rustc', ['+stable', '--version']))

  if (script === 'scripts/pre-push-apple.sh' && process.platform === 'darwin') {
    const developer = '/Applications/Xcode_27.2.app/Contents/Developer'
    const selected = existsSync(developer) ? developer : version('xcode-select', ['-p'])
    const developerDirectory =
      env.DEVELOPER_DIR ||
      (selected === '/Library/Developer/CommandLineTools' ? '/Applications/Xcode.app/Contents/Developer' : selected)

    tools.push(developerDirectory, version('xcodebuild', ['-version'], { ...env, DEVELOPER_DIR: developerDirectory }))
  }

  if (script === 'scripts/pre-push-android.sh') {
    const home = env.JAVA_HOME || (process.platform === 'darwin' ? version('/usr/libexec/java_home', ['-v', '21']) : '')
    const java = home ? join(home, 'bin', 'java') : 'java'

    tools.push(env.ANDROID_HOME, env.ANDROID_SDK_ROOT, home, version(java, ['--version']))
  }

  // A run restricted to a subset of browsers or devices must never satisfy a full run.
  const settings = Object.keys(env)
    .filter(name => name.startsWith('LUMEN_') || name.startsWith('PLAYWRIGHT_'))
    .sort()
    .map(name => [name, env[name]])

  return [...tools, env.PATH, settings]
}

const identity = (cwd, args, env) => {
  // Quality supplies these only for a single verified, clean fast-forward push.
  // Manual step runs, new branches and unverified updates must always run live.
  if (env.QUALITY_HOOK !== 'pre-push' || !env.QUALITY_PUSH_BASE || !env.QUALITY_PUSH_HEAD) return

  try {
    const head = execFileSync('git', ['rev-parse', 'HEAD'], { cwd, encoding: 'utf8' }).trim()

    if (head !== env.QUALITY_PUSH_HEAD || !cleanTree(cwd)) return

    return digest([env.QUALITY_PUSH_BASE, head, args, runtime(args[0], env)])
  } catch {
    // Missing tools or an unreadable checkout must never turn into a cache hit.
  }
}

const fresh = (file, key) => {
  try {
    const [saved, timestamp] = readFileSync(file, 'utf8').split(' ')
    const age = Date.now() - Number(timestamp)

    return key === saved && age >= 0 && age < retryWindow
  } catch {
    return false
  }
}

/** Keep just the most recent successful run of each independent local gate. */
export const runPushStep = (cwd, args, env, run) => {
  const directory = join(cwd, 'node_modules', '.cache', 'lumen', 'pre-push')
  const file = join(directory, digest(args))
  const key = identity(cwd, args, env)

  if (key && fresh(file, key)) {
    process.stdout.write(`Reusing passed ${args.join(' ')} for the same clean push.\n`)

    return 0
  }

  // Invalidate before starting, including when a manual rerun fails or is interrupted.
  rmSync(file, { force: true })

  const status = run()

  if (status === 0 && key && identity(cwd, args, env) === key) {
    mkdirSync(directory, { recursive: true })

    writeFileSync(file, `${key} ${Date.now()}\n`)
  }

  return status
}
