// cspell:words rustc rustup RUSTFLAGS
import { execFileSync } from 'node:child_process'
import { release } from 'node:os'
import { join } from 'node:path'
import { selectXcode } from '../apple-toolchain.mjs'
import { cachedCheck, pushKey } from './parallel-hooks.mjs'

// A full local run can exceed 90 minutes. Never extend the lifetime on a hit.
const retryWindow = 4 * 60 * 60 * 1000

const runtime = (script, env) => {
  const version = (command, args, environment = env) =>
    execFileSync(command, args, { encoding: 'utf8', env: environment, stdio: ['ignore', 'pipe', 'ignore'] }).trim()
  const tools = [process.version, process.platform, process.arch, release(), version('pnpm', ['--version'])]

  if (script === 'scripts/pre-push-rust.sh')
    tools.push(version('rustc', ['+stable', '--version']), version('rustup', ['toolchain', 'list', '-v']))

  if (process.platform === 'darwin' && ['scripts/pre-push-apple.sh', 'scripts/pre-push-rust.sh'].includes(script)) {
    // The same selection as the hook: an explicit stable DEVELOPER_DIR or the newest stable Xcode.
    // Installing a newer Xcode changes the identity, so an earlier pass is never reused.
    const { developerDirectory } = selectXcode({ env })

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

  return [...tools, env.PATH, env.NODE_OPTIONS, env.CI, env.RUSTFLAGS, env.CARGO_BUILD_TARGET, settings]
}

// Omit only platform sources that these checks cannot read. All shared inputs,
// fixture data, build scripts, dependency pins and generated files remain keyed.
// The browser motion specs run only in Playwright, which none of these native checks start.
const browserMotionSpecs = 'tests/motion'

export function independentDirectories([script, mode, ...rest]) {
  if (rest.length) return []
  if (script === 'scripts/pre-push-rust.sh' && mode === 'crates')
    return ['packages/swift/Sources', 'packages/swift/Tests', 'packages/compose/src', browserMotionSpecs]
  if (script === 'scripts/pre-push-apple.sh' && mode === 'swift-package')
    return [
      'packages/dioxus/src',
      'packages/gpui/src',
      'packages/gpui-ce/src',
      'packages/compose/src',
      browserMotionSpecs
    ]
  if (script === 'scripts/pre-push-android.sh' && mode === 'packages')
    return [
      'packages/dioxus/src',
      'packages/gpui/src',
      'packages/gpui-ce/src',
      'packages/swift/Tests',
      browserMotionSpecs
    ]
  return []
}

export function runPushStep(cwd, args, env, run, record) {
  const directory = join(cwd, 'node_modules', '.cache', 'lumen', 'pre-push')
  const identity = () =>
    pushKey({
      cwd,
      args,
      env,
      record,
      runtime: () => runtime(args[0], env),
      independent: independentDirectories(args)
    })

  return cachedCheck({ directory, args, identity, maxAge: retryWindow }, run)
}
