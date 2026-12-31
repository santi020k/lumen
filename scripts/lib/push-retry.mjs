// cspell:words rustc rustup RUSTFLAGS RUSTDOCFLAGS
import { execFileSync } from 'node:child_process'
import { readFileSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { selectXcode } from '../apple-toolchain.mjs'
import { androidUnitTests, browserOnlySuites, comparisonFiles, watchOnly } from '../capture-references.mjs'
import { changedPaths } from '../classify-workflow-paths.mjs'
import { selectLocalCaptures } from '../local-capture-scope.mjs'
import { cachedCheck, pushKey } from './parallel-hooks.mjs'
import { pushChecksDirectory, toolRuntime, workspaceKey } from './validation-stamp.mjs'

// A previous pass for one component must never satisfy a full capture. Verify the same
// selection as verify-phone-captures.sh, including the main revision it compared against.
// A new branch has no verified push range and always checks the full catalog.
export function captureInputs(cwd, [script, mode], env) {
  let platform
  if (script === 'scripts/pre-push-apple.sh' && mode === 'captures') platform = 'apple'
  if (script === 'scripts/pre-push-android.sh' && mode === 'device') platform = 'android'
  if (script === 'scripts/pre-push-react-native.sh' && !mode) platform = 'react-native'
  if (!platform || !env.QUALITY_PUSH_BASE) return []
  const main = execFileSync('git', ['rev-parse', '--verify', 'refs/remotes/origin/main^{commit}'], {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore']
  }).trim()
  return [main, selectLocalCaptures(platform, changedPaths(main, env.QUALITY_PUSH_HEAD, cwd))]
}

const runtime = (cwd, [script, mode], env, deviceTestsOnly = false) => {
  const version = (command, args, environment = env) =>
    execFileSync(command, args, { encoding: 'utf8', env: environment, stdio: ['ignore', 'pipe', 'ignore'] }).trim()
  // Include the installed dependency layout and ignored environment files as well as
  // the tracked pins. The same commit can see different tools on a later push.
  const workspace = workspaceKey(cwd, env)
  const local = toolRuntime(cwd, env)
  if (!workspace || !local) return
  const tools = [workspace, local]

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
    // The packed iOS consumer installs its pods with the CocoaPods on PATH, which can update in place.
    if (script === 'scripts/pre-push-apple.sh' && mode === 'consumers') tools.push(version('pod', ['--version']))
  }

  if (script === 'scripts/pre-push-android.sh') {
    const home = env.JAVA_HOME || (process.platform === 'darwin' ? version('/usr/libexec/java_home', ['-v', '21']) : '')
    const java = home ? join(home, 'bin', 'java') : 'java'

    const sdk =
      env.ANDROID_HOME ||
      env.ANDROID_SDK_ROOT ||
      join(env.HOME, process.platform === 'darwin' ? 'Library/Android/sdk' : 'Android/Sdk')
    tools.push(sdk, env.ANDROID_SDK_ROOT, home, version(java, ['--version']))
    if (mode === 'device') {
      const abi = process.arch === 'arm64' ? 'arm64-v8a' : 'x86_64'
      for (const source of ['platform-tools', 'emulator', `system-images/android-35/google_apis/${abi}`])
        tools.push(readFileSync(join(sdk, source, 'source.properties'), 'utf8'))
    }
  }

  // An installed browser can be updated in place while its configured path stays the same.
  if (script === 'scripts/pre-push-performance.sh') {
    const chrome = env.CHROME_PATH ?? createRequire(import.meta.url)('@playwright/test').chromium.executablePath()
    const binary = statSync(chrome)
    tools.push(chrome, binary.size, binary.mtimeMs, binary.ino)
  }

  return [
    ...tools,
    ...(deviceTestsOnly ? [] : captureInputs(cwd, [script, mode], env)),
    env.RUSTFLAGS,
    env.RUSTDOCFLAGS,
    env.RUSTUP_TOOLCHAIN,
    env.CARGO_BUILD_TARGET,
    env.JAVA_TOOL_OPTIONS,
    env.GRADLE_OPTS
  ]
}

// Omit only platform sources that these checks cannot read. All shared inputs,
// fixture data, build scripts, dependency pins and generated files remain keyed.
// The browser motion specs run only in Playwright, which none of these native checks start.
const browserMotionSpecs = 'tests/motion'
// The native comparators read docs data, shared assets and reference captures, never the
// presentation code of either website. Keep the catalogs, build scripts and data keyed.
const sitePresentation = [
  'apps/docs/src/components',
  'apps/docs/src/layouts',
  'apps/docs/src/pages',
  'apps/docs/src/styles',
  'apps/dots/src',
  'examples/astro-starter/src'
]
// Docs embeds StudioRedirect, which imports lib/studio-links. Both remain inputs.
const dotsOnly = ['apps/dots/src/pages', 'apps/dots/src/data', 'apps/dots/public']
// Browser builds consume published previews, catalogs and store assets, not the
// Swift or Kotlin playground implementations. Never omit the entire app directory.
const playgroundSources = [
  'apps/playground-apple/Sources',
  'apps/playground-apple/UITests',
  'apps/playground-apple/WatchUITests',
  'apps/playground-android/app/src'
]
const rustSources = ['packages/dioxus/src', 'packages/gpui/src', 'packages/gpui-ce/src']
const rustModes = ['lint', 'tests', 'crates']
// These browser suites build the docs, React, Elements, Next.js smoke app and Figma plugin. None
// of those builds, servers or specs reads the Swift tests or the Compose library sources, and no
// JavaScript workspace depends on them. The Swift sources, the Compose phone module, the MCP
// generator inputs and every other suite stay keyed. Recheck the reads before adding a mode.
const nativeOnlyWebModes = [
  'motion',
  'motion-primitives',
  'motion-chromium',
  'motion-mobile-chromium',
  'motion-webkit',
  'route-delivery',
  'subscribe-form',
  'interactions',
  'frameworks',
  'a11y',
  'editorial',
  'product-workflows',
  'portable-editorial',
  'rendered-audit'
]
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
    return [
      'packages/swift/Sources',
      'packages/swift/Tests',
      'packages/compose/src',
      browserMotionSpecs,
      ...sitePresentation
    ]
  if (script === 'scripts/pre-push-web.sh' && nativeOnlyWebModes.includes(mode))
    return ['packages/swift/Tests', 'packages/compose/src', ...playgroundSources, ...dotsOnly]
  if (script === 'scripts/pre-push-performance.sh' && performanceModes.includes(mode)) {
    // Keep the shared docs components and the Studio redirect in both keys.
    const otherSite =
      mode === 'docs'
        ? dotsOnly
        : [
            'examples/astro-starter',
            'apps/docs/src/pages/docs',
            'apps/docs/src/pages/guides',
            'apps/docs/src/pages/starters'
          ]
    return ['packages/swift/Tests', 'packages/compose/src', browserMotionSpecs, ...playgroundSources, ...otherSite]
  }
  if (script === 'scripts/pre-push-apple.sh' && appleModes.includes(mode)) {
    const independent = [
      ...rustSources,
      'packages/compose/src',
      browserMotionSpecs,
      ...browserOnlySuites,
      ...sitePresentation
    ]
    if (mode === 'watch')
      independent.push('apps/playground-apple/Sources/LumenApplePlayground', 'apps/playground-apple/UITests')
    if (mode !== 'swift-package') independent.push('apps/playground-android/app/src')
    if (mode === 'captures') independent.push(...watchOnly)
    return independent
  }
  // The Figma plugin's SwiftUI export builds a copy of the
  // Apple playground against the root Package.swift, and the packed React Native package builds a
  // clean iOS consumer. Neither reads the Rust crates, Compose library sources, motion specs or site
  // presentation. The Swift sources and tests, the playground, the plugin, Turbo and the workflow
  // test stay keyed, because these builds run pnpm workspace tasks.
  if (script === 'scripts/pre-push-apple.sh' && mode === 'consumers')
    return [...rustSources, 'packages/compose/src', browserMotionSpecs, ...sitePresentation]
  if (script === 'scripts/pre-push-android.sh' && androidModes.includes(mode)) {
    const independent = [...rustSources, 'packages/swift/Tests', browserMotionSpecs, ...sitePresentation]
    if (mode === 'device')
      independent.push(
        'apps/playground-apple/Sources',
        'apps/playground-apple/UITests',
        'apps/playground-apple/WatchUITests',
        ...androidUnitTests,
        ...browserOnlySuites
      )
    return independent
  }
  // The packed React Native captures run the Expo web build of the packed packages. Nothing they
  // pack or serve contains the Rust crates, Swift tests or Compose library sources.
  if (script === 'scripts/pre-push-react-native.sh' && mode === undefined)
    return [...rustSources, 'packages/swift/Tests', 'packages/compose/src', browserMotionSpecs, ...sitePresentation]
  return []
}

// These native checks invoke Xcode, Gradle and the capture tools directly. They neither
// run Turbo nor execute the release workflow test. captureInputs still keys the selection.
function nativeIndependentFiles([script, mode, ...rest]) {
  if (rest.length) return []
  const apple = script === 'scripts/pre-push-apple.sh' && appleModes.includes(mode)
  const android = script === 'scripts/pre-push-android.sh' && mode === 'device'
  return apple || android ? ['turbo.json', 'scripts/check-release-workflows.test.mjs'] : []
}

export function sourceInputs(args) {
  const independent = independentDirectories(args)
  if (!independent.length) return {}
  return {
    independent,
    independentFiles: [
      '.github/workflows/release-readiness.yml',
      'quality-readiness.json',
      'scripts/ci-retries.json',
      'docs/release-readiness.md',
      ...nativeIndependentFiles(args)
    ]
  }
}

// A change to the gallery must run the comparator, but does not change the iPhone
// and iPad navigation tests or the Android instrumentation suite. Both records
// still require a successful job on this destination with the same toolchain.
export function deviceTestInputs(args) {
  const [script, mode] = args
  if (
    args.length !== 2 ||
    !(
      (script === 'scripts/pre-push-apple.sh' && mode === 'captures') ||
      (script === 'scripts/pre-push-android.sh' && mode === 'device')
    )
  )
    return
  const { independent, independentFiles } = sourceInputs(args)
  return {
    independent: [
      ...independent,
      'apps/docs/public/native-components',
      'packages/astro/components',
      'packages/react/src',
      // Compose instrumentation builds its own APKs before the playground is installed.
      ...(script === 'scripts/pre-push-android.sh' ? ['apps/playground-android/app/src/main'] : [])
    ],
    independentFiles: [...independentFiles, ...comparisonFiles, 'CONTRIBUTING.md', 'docs/playgrounds.md']
  }
}

export function runPushStep(cwd, args, env, run, record) {
  let directory
  try {
    // Shared by every worktree. Each key still names its runtime, installation and push scope.
    directory = pushChecksDirectory(cwd)
  } catch {
    process.stdout.write(`Running ${args.join(' ')}: the Git directory could not be read\n`)
    return run()
  }
  const inputs = sourceInputs(args)
  // Only reviewed source checks opt into reuse across consecutive pushes. The
  // workspace build, deployment and live release checks do not use this path.
  const lineage = Boolean(inputs.independent)
  const identity = (files, deviceTestsOnly) => explain =>
    pushKey({
      cwd,
      args,
      env,
      record,
      explain,
      lineage,
      runtime: () => runtime(cwd, args, env, deviceTestsOnly),
      ...files
    })

  const options = { directory, args, identity: identity(inputs, false), maxAge: null, explain: true }
  const device = deviceTestInputs(args)
  if (!device || !env.QUALITY_PUSH_BASE) return cachedCheck(options, run)

  // On a full hit both records advance to this head. Only the combination of a
  // device-test hit and a comparison miss asks the launcher to try cached images.
  return cachedCheck(
    {
      ...options,
      args: [...args, 'device-tests'],
      identity: identity(device, true),
      onReuse: () => cachedCheck(options, () => run(true))
    },
    () => cachedCheck(options, run)
  )
}
