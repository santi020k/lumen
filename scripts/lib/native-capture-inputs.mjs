// cspell:words simctl getprop buildversion
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { release } from 'node:os'
import { join } from 'node:path'

import { captureOwners } from '../capture-references.mjs'

const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex')

// The Swift and Compose playgrounds do not render the websites or their JS adapters.
// Keep unrecognized paths, shared assets, catalogs, lockfiles and capture tooling in every key.
// The reference images and manifest are inputs to the live comparator, never to the renderer.
const independent = [
  'apps/docs/src/components/',
  'apps/docs/src/examples/',
  'apps/docs/src/layouts/',
  'apps/docs/src/pages/',
  'apps/docs/src/styles/',
  'apps/docs/src/lib/',
  'apps/docs/public/native-components/',
  'apps/dots/src/',
  'apps/dots/public/',
  'examples/astro-starter/src/',
  'packages/astro/components/',
  'packages/astro/runtime/',
  'packages/astro/styles/',
  'packages/core/src/',
  'packages/react/src/',
  'packages/elements/src/',
  'packages/lumen/templates/',
  'packages/lumen/src/',
  'packages/dioxus/src/',
  'packages/dioxus/assets/',
  'packages/gpui/src/',
  'packages/gpui-ce/src/',
  'tests/motion/',
  'tests/a11y/',
  '.github/workflows/',
  'scripts/quality/'
]

// Hosted workflow plans, web consumer fixtures and release prose cannot change the
// local playground binaries. Keep the local hook, its configuration and scripts keyed.
const independentFiles = new Set([
  'AGENTS.md',
  'CONTRIBUTING.md',
  'README.md',
  'SECURITY.md',
  'quality-readiness.json',
  'apps/docs/src/data/native-component-captures.json',
  '.github/scripts/figma-evidence.sh',
  'scripts/consumer-records-browser.mjs'
])

export function captureKeys(platform, appearance, catalog, tree, runtime) {
  if (tree.includes('\uFFFD') || !catalog.endsWith('\n')) return
  const slugs = catalog
    .slice(0, -1)
    .split('\n')
    .map(name => name.toLowerCase().replaceAll(' ', '-'))
  if (
    new Set(slugs).size !== slugs.length ||
    slugs.some(slug => slug === 'all' || slug === 'none' || !/^[a-z0-9]+(-[a-z0-9]+)*$/u.test(slug))
  )
    return
  const local = new Map(slugs.map(slug => [slug, []]))
  const common = []
  const unrelated =
    platform === 'apple'
      ? ['packages/compose/', 'apps/playground-android/']
      : ['packages/swift/', 'packages/swift-widget/', 'apps/playground-apple/']
  for (const entry of tree.split('\0')) {
    if (!entry) continue
    // Links, submodules or unrecognized modes may hide dependencies. Take live screenshots.
    if (!/^100(?:644|755) blob [a-f0-9]+\t/u.test(entry)) return
    const path = entry.slice(entry.indexOf('\t') + 1)
    if (/^(?:docs\/.+\.md|\.changeset\/[^/]+\.md|(?:apps|packages)\/[^/]+\/(?:README|CHANGELOG)\.md)$/u.test(path))
      continue
    if (independentFiles.has(path) || /^scripts\/(?:[^/]+\.test\.mjs|incremental-[a-z-]+\.json)$/u.test(path)) continue
    if (independent.some(prefix => path.startsWith(prefix)) || unrelated.some(prefix => path.startsWith(prefix)))
      continue

    // Only the reviewed ownership map may restrict a file to a single component.
    const owner = captureOwners(platform, [path])
    const inputs = local.get(owner) ?? common
    inputs.push(entry)
  }
  if (!common.length) return
  const shared = digest([platform, appearance, runtime, catalog, common])
  return new Map(slugs.map(slug => [slug, digest([shared, slug, local.get(slug)])]))
}

const command = (file, args, cwd, env) =>
  execFileSync(file, args, {
    cwd,
    env,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
    maxBuffer: 32 * 1024 * 1024,
    timeout: 15_000
  })

function deviceRuntime(platform, cwd, env) {
  const version = (file, ...args) => {
    const output = command(file, args, cwd, env).trim()
    if (!output) throw new Error('Missing native capture tool version')
    return output
  }
  if (platform === 'apple') {
    if (!env.LUMEN_SIMULATOR_UDID || !env.LUMEN_CAPTURE_PRODUCTS || !env.DEVELOPER_DIR) return
    const { devices } = JSON.parse(version('xcrun', 'simctl', 'list', 'devices', 'available', '--json'))
    const runtime = Object.keys(devices).find(id => devices[id].some(item => item.udid === env.LUMEN_SIMULATOR_UDID))
    const model = devices[runtime]?.find(item => item.udid === env.LUMEN_SIMULATOR_UDID)?.deviceTypeIdentifier
    if (!model) return
    const { runtimes } = JSON.parse(version('xcrun', 'simctl', 'list', 'runtimes', 'available', '--json'))
    const build = runtimes.find(item => item.identifier === runtime)?.buildversion
    if (!build) return
    return [env.DEVELOPER_DIR, version('xcodebuild', '-version'), model, runtime, build]
  }

  const sdk = env.ANDROID_HOME
  if (!sdk || !env.JAVA_HOME || sdk !== env.ANDROID_SDK_ROOT || !env.ANDROID_SERIAL) return
  const adb = join(sdk, 'platform-tools', 'adb')
  const abi = process.arch === 'arm64' ? 'arm64-v8a' : 'x86_64'
  const properties = ['emulator', 'platform-tools', `system-images/android-35/google_apis/${abi}`].map(name =>
    readFileSync(join(sdk, name, 'source.properties'), 'utf8')
  )
  return [
    sdk,
    ...properties,
    env.JAVA_HOME,
    version(join(env.JAVA_HOME, 'bin', 'java'), '--version'),
    version(adb, 'shell', 'getprop', 'ro.build.fingerprint'),
    version(adb, 'shell', 'wm', 'size'),
    version(adb, 'shell', 'wm', 'density')
  ]
}

// Called before restoration and after a successful comparison. Only a verified, clean
// fast-forward in the scheduled local hook can provide or consume captures.
export function captureInputs(
  platform,
  appearance,
  { cwd = process.cwd(), env = process.env, runtime = deviceRuntime } = {}
) {
  if (
    !['apple', 'android'].includes(platform) ||
    !['light', 'dark'].includes(appearance) ||
    env.QUALITY_HOOK !== 'pre-push' ||
    env.LUMEN_SCHEDULED_CAPTURES !== '1' ||
    env.GITHUB_ACTIONS ||
    env.CI_XCODE_CLOUD ||
    env.LUMEN_CAPTURE_COMPONENTS ||
    env.LUMEN_CAPTURE_APP ||
    env.LUMEN_CAPTURE_THEME ||
    env.LUMEN_CAPTURE_TEXT ||
    env.LUMEN_CAPTURE_SETTLE_SECONDS ||
    env.ORG_GRADLE_PROJECT_lumenComposeRepository ||
    env.XCODE_XCCONFIG_FILE
  )
    return
  const head = env.QUALITY_PUSH_HEAD
  const base = env.QUALITY_PUSH_BASE
  if (!head || !base || !/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/u.test(base) || head.length !== base.length) return
  const git = (...args) => command('git', ['--no-optional-locks', ...args], cwd, env)
  try {
    if (git('rev-parse', 'HEAD').trim() !== head) return
    git('merge-base', '--is-ancestor', base, head)
    const branch = git('symbolic-ref', 'HEAD').trim()
    if (!branch.startsWith('refs/heads/')) return
    if (git('status', '--porcelain=v1', '--untracked-files=all', '--ignore-submodules=none')) return
    if (
      git('ls-files', '-v', '-z')
        .split('\0')
        .some(entry => entry && !entry.startsWith('H '))
    )
      return

    const device = runtime(platform, cwd, env)
    if (!device) return
    // The UDID is random on each run. The device model and configuration are in the
    // tracked launch scripts. The selected OS build and capture settings are keyed here.
    const settings = Object.keys(env)
      .filter(name => name.startsWith('LUMEN_') && name !== 'LUMEN_SIMULATOR_UDID')
      .sort()
      .map(name => [name, env[name]])
    const catalog = readFileSync(
      join(cwd, 'apps', `playground-${platform}`, 'scripts/component-capture-catalog.generated.txt'),
      'utf8'
    )
    const tree = git('ls-tree', '--full-tree', '-rz', head)
    const keys = captureKeys(platform, appearance, catalog, tree, [
      branch,
      process.version,
      process.platform,
      process.arch,
      release(),
      device,
      settings,
      env.PATH,
      env.NODE_OPTIONS,
      env.LANG,
      env.LC_ALL,
      env.TZ,
      env.CI
    ])
    if (keys && git('rev-parse', 'HEAD').trim() === head) return { head, keys }
  } catch {
    // Missing tools, an unknown push range or an unreadable checkout require a live run.
  }
}
