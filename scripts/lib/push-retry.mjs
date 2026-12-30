// cspell:words rustc rustup RUSTFLAGS
import { execFileSync } from 'node:child_process'
import { release } from 'node:os'
import { join } from 'node:path'
import { selectXcode } from '../apple-toolchain.mjs'
import { cachedCheck, pushKey } from './parallel-hooks.mjs'

// A full local run can exceed 90 minutes. Never extend the lifetime on a hit.
const retryWindow = 4 * 60 * 60 * 1000

const runtime = ([script, mode], env) => {
  const version = (command, args, environment = env) =>
    execFileSync(command, args, { encoding: 'utf8', env: environment, stdio: ['ignore', 'pipe', 'ignore'] }).trim()
  const tools = [process.version, process.platform, process.arch, release(), version('pnpm', ['--version'])]

  if (script === 'scripts/pre-push-rust.sh')
    tools.push(version('rustc', ['+stable', '--version']), version('rustup', ['toolchain', 'list', '-v']))

  if (process.platform === 'darwin' && ['scripts/pre-push-apple.sh', 'scripts/pre-push-rust.sh'].includes(script)) {
    // The same selection as the hook: an explicit stable DEVELOPER_DIR or the newest stable Xcode.
    // Installing a newer Xcode changes the identity, so an earlier pass is never reused.
    const { developerDirectory } = selectXcode({ env })

    const selected = { ...env, DEVELOPER_DIR: developerDirectory }
    tools.push(developerDirectory, version('xcodebuild', ['-version'], selected))
    if (script === 'scripts/pre-push-apple.sh' && ['watch', 'captures'].includes(mode)) {
      const platform = mode === 'watch' ? 'watchOS' : 'iOS'
      tools.push(version(process.execPath, ['scripts/apple-toolchain.mjs', 'runtime', platform], selected))
    }
  }

  if (script === 'scripts/pre-push-android.sh') {
    const home = env.JAVA_HOME || (process.platform === 'darwin' ? version('/usr/libexec/java_home', ['-v', '21']) : '')
    const java = home ? join(home, 'bin', 'java') : 'java'

    tools.push(env.ANDROID_HOME, env.ANDROID_SDK_ROOT, home, version(java, ['--version']))
  }

  // A browser path override changes what the performance audits measure.
  if (script === 'scripts/pre-push-performance.sh') tools.push(env.CHROME_PATH)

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
const rustSources = ['packages/dioxus/src', 'packages/gpui/src', 'packages/gpui-ce/src']
const rustModes = ['lint', 'tests', 'crates']
// These browser suites build the docs, React, Elements, Next.js smoke app and Figma plugin. None
// of those builds, servers or specs reads the Swift tests or the Compose library sources, and no
// JavaScript workspace depends on them. The Swift sources, the Compose phone module, the MCP
// generator inputs and every other suite stay keyed. Recheck the reads before adding a mode.
const nativeOnlyWebModes = ['motion', 'interactions', 'frameworks']
// The docs and dots audits serve built sites with Lighthouse. Neither Astro build reads the Swift
// tests, the Compose library sources or the Playwright motion specs. The deployment preparation
// that writes the docs output never reuses a pass, so it always rebuilds what the docs audit reads.
const performanceModes = ['docs', 'dots']
// Swift package tests, the watchOS UI tests and the iPhone and iPad captures build only the Swift
// package and the Apple playground, then compare captures with the docs tooling. The Swift tests
// stay keyed: the root Package.swift declares them.
const appleModes = ['swift-package', 'watch', 'captures']
// The Compose packages, instrumentation and captures build only Compose, the Android playground and
// the React Native Android package. The Swift sources stay keyed for the Figma and React Native
// native consumers.
const androidModes = ['packages', 'device']

export function independentDirectories([script, mode, ...rest]) {
  if (rest.length) return []
  if (script === 'scripts/pre-push-rust.sh' && rustModes.includes(mode))
    return ['packages/swift/Sources', 'packages/swift/Tests', 'packages/compose/src', browserMotionSpecs]
  if (script === 'scripts/pre-push-web.sh' && nativeOnlyWebModes.includes(mode))
    return ['packages/swift/Tests', 'packages/compose/src']
  if (script === 'scripts/pre-push-performance.sh' && performanceModes.includes(mode)) {
    // Keep the shared docs components and the Studio redirect in both keys.
    const otherSite =
      mode === 'docs'
        ? ['apps/dots/src/pages', 'apps/dots/src/data', 'apps/dots/src/lib', 'apps/dots/public']
        : [
            'examples/astro-starter',
            'apps/docs/src/pages/docs',
            'apps/docs/src/pages/guides',
            'apps/docs/src/pages/starters'
          ]
    return ['packages/swift/Tests', 'packages/compose/src', browserMotionSpecs, ...otherSite]
  }
  if (script === 'scripts/pre-push-apple.sh' && appleModes.includes(mode)) {
    const independent = [...rustSources, 'packages/compose/src', browserMotionSpecs]
    // Neither simulator builds a website. The phone comparator still reads docs data and references.
    if (mode !== 'swift-package') independent.push('apps/dots/src', 'apps/docs/src/pages', 'apps/docs/src/styles')
    if (mode === 'watch')
      independent.push('apps/playground-apple/Sources/LumenApplePlayground', 'apps/playground-apple/UITests')
    if (mode === 'captures') independent.push('apps/playground-apple/WatchUITests')
    return independent
  }
  if (script === 'scripts/pre-push-android.sh' && androidModes.includes(mode)) {
    const independent = [...rustSources, 'packages/swift/Tests', browserMotionSpecs]
    if (mode === 'device')
      independent.push(
        'apps/dots/src',
        'apps/docs/src/pages',
        'apps/docs/src/styles',
        'apps/playground-apple/WatchUITests'
      )
    return independent
  }
  // The packed React Native captures run the Expo web build of the packed packages. Nothing they
  // pack or serve contains the Rust crates, Swift tests or Compose library sources.
  if (script === 'scripts/pre-push-react-native.sh' && mode === undefined)
    return [...rustSources, 'packages/swift/Tests', 'packages/compose/src', browserMotionSpecs]
  return []
}

// Only the advisory readiness workflow reads these files. Keep their exact paths here
// so edits to other workflows and policy files still invalidate every pass.
export function sourceInputs(args) {
  const independent = independentDirectories(args)
  if (!independent.length) return {}
  return {
    independent,
    independentFiles: [
      '.github/workflows/release-readiness.yml',
      'quality-readiness.json',
      'scripts/ci-retries.json',
      'docs/release-readiness.md'
    ]
  }
}

export function runPushStep(cwd, args, env, run, record) {
  const directory = join(cwd, 'node_modules', '.cache', 'lumen', 'pre-push')
  const identity = () =>
    pushKey({
      cwd,
      args,
      env,
      record,
      runtime: () => runtime(args, env),
      ...sourceInputs(args)
    })

  return cachedCheck({ directory, args, identity, maxAge: retryWindow }, run)
}
