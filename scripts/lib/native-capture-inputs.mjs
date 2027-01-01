// cspell:words simctl getprop buildversion
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { release } from 'node:os'
import { isAbsolute, join, resolve } from 'node:path'

import { selectXcode } from '../apple-toolchain.mjs'
import {
  androidUnitTests,
  browserOnlySuites,
  captureOwners,
  comparisonFiles,
  watchOnly
} from '../capture-references.mjs'
import { portablePath } from './shared-cache.mjs'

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
  ...[...watchOnly, ...androidUnitTests].map(directory => `${directory}/`),
  ...browserOnlySuites.map(directory => `${directory}/`),
  '.github/workflows/'
]

// Hosted workflow plans, web consumer fixtures and release prose cannot change the
// local playground binaries. Keep the local hook, its configuration and scripts keyed.
const independentFiles = new Set([
  'AGENTS.md',
  'CONTRIBUTING.md',
  'README.md',
  'SECURITY.md',
  'quality-readiness.json',
  ...comparisonFiles,
  '.github/scripts/figma-evidence.sh',
  'scripts/consumer-focus-browser.mjs',
  'scripts/consumer-linters.mjs',
  'scripts/consumer-records-browser.mjs'
])

export const playgroundCatalogPath = 'registry/native-playground-catalog.json'

// Playground previews appear in the Android capture catalog but have no Android references, so the
// comparator cannot check them on their own. Returns undefined for any unexpected shape.
export function previewSlugs(text) {
  try {
    const { categories, schemaVersion } = JSON.parse(text)
    if (schemaVersion !== 1 || !Array.isArray(categories)) return
    const slugs = []
    for (const category of categories) {
      if (!category || typeof category !== 'object' || Array.isArray(category)) return
      const ids = category.previewIds ?? []
      if (!Array.isArray(ids) || ids.some(id => typeof id !== 'string' || !/^[a-z0-9]+(-[a-z0-9]+)*$/u.test(id))) return
      slugs.push(...ids)
    }
    return new Set(slugs).size === slugs.length ? slugs : undefined
  } catch {
    // Unreadable catalogs require a live run.
  }
}

// Android keys only documented captures: a cached group or missing list never names a preview,
// while the unscoped final comparison still checks the complete manifest.
export function captureKeys(platform, appearance, catalog, tree, runtime, previews = []) {
  if (tree.includes('\uFFFD') || !catalog.endsWith('\n') || !Array.isArray(previews)) return
  const slugs = catalog
    .slice(0, -1)
    .split('\n')
    .map(name => name.toLowerCase().replaceAll(' ', '-'))
  if (
    new Set(slugs).size !== slugs.length ||
    slugs.some(slug => slug === 'all' || slug === 'none' || !/^[a-z0-9]+(-[a-z0-9]+)*$/u.test(slug))
  )
    return
  // A preview missing from the catalog means the generated files disagree.
  if (previews.some(slug => !slugs.includes(slug))) return
  const excluded = new Set(platform === 'android' ? previews : [])
  const keyed = slugs.filter(slug => !excluded.has(slug))
  if (!keyed.length) return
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
  return new Map(keyed.map(slug => [slug, digest([shared, slug, local.get(slug)])]))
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

const host = {
  run: command,
  read: path => readFileSync(path, 'utf8'),
  // Throws unless DEVELOPER_DIR names a stable, full Xcode.
  xcode: env => selectXcode({ env }).developerDirectory
}

// scripts/pre-push-apple.sh builds into this folder inside the checkout. Key it by its
// repository-relative path so task worktrees share entries. Any other folder stays keyed as is.
const standardProducts = 'apps/playground-apple/.build/pre-push/Build/Products'

// The device the tracked launch scripts create. A pre-boot key assumes exactly this
// device, so the scripts must still contain these lines and the booted device must report it.
const appleModel = 'com.apple.CoreSimulator.SimDeviceType.iPhone-18-Pro-Max'
const androidSize = 'Physical size: 448x997'
const androidDensity = 'Physical density: 160'
const launchContracts = {
  apple: [
    'derived="$PWD/apps/playground-apple/.build/pre-push"\n',
    'export LUMEN_CAPTURE_PRODUCTS="$derived/Build/Products"\n',
    'runtime=$(node scripts/apple-toolchain.mjs runtime "$2")\n',
    'device=$(xcrun simctl create "Lumen pre-push $$" "com.apple.CoreSimulator.SimDeviceType.$1" "$runtime")\n',
    'create_device iPhone-18-Pro-Max iOS\n'
  ],
  android: [
    'image="system-images;android-35;google_apis;$abi"\n',
    'printf \'\\nhw.lcd.width=448\\nhw.lcd.height=997\\nhw.lcd.density=160\\n\' >> "$work/display.ini"\n',
    'export ANDROID_SERIAL=emulator-5678\n'
  ]
}

const versions =
  (cwd, env, tools) =>
  (file, ...args) => {
    const output = tools.run(file, args, cwd, env).trim()
    if (!output) throw new Error('Missing native capture tool version')
    return output
  }

function appleToolchain(env, tools, version) {
  if (!env.DEVELOPER_DIR || tools.xcode(env) !== env.DEVELOPER_DIR) return
  return [env.DEVELOPER_DIR, version('xcodebuild', '-version')]
}

function runtimeBuild(version, runtime) {
  const { runtimes } = JSON.parse(version('xcrun', 'simctl', 'list', 'runtimes', 'available', '--json'))
  return runtimes.find(item => item.identifier === runtime)?.buildversion
}

// One line per property; a repeated or empty value is ambiguous.
function buildProperty(text, name) {
  const values = text
    .split('\n')
    .filter(line => line.startsWith(`${name}=`))
    .map(line => line.slice(name.length + 1).trim())
  return values.length === 1 && values[0] ? values[0] : undefined
}

function androidImage(env, tools, version) {
  const sdk = env.ANDROID_HOME
  if (!sdk || !env.JAVA_HOME || sdk !== env.ANDROID_SDK_ROOT) return
  const abi = process.arch === 'arm64' ? 'arm64-v8a' : 'x86_64'
  const image = `system-images/android-35/google_apis/${abi}`
  const properties = ['emulator', 'platform-tools', image].map(name => tools.read(join(sdk, name, 'source.properties')))
  const fingerprint = buildProperty(tools.read(join(sdk, image, 'build.prop')), 'ro.system.build.fingerprint')
  if (!fingerprint) return
  return {
    sdk,
    fingerprint,
    base: [sdk, ...properties, env.JAVA_HOME, version(join(env.JAVA_HOME, 'bin', 'java'), '--version'), fingerprint]
  }
}

// Reads the booted device. Each value must equal what beforeBootRuntime predicts, or the keys differ.
export function deviceRuntime(platform, cwd, env, tools = host) {
  const version = versions(cwd, env, tools)
  if (platform === 'apple') {
    if (!env.LUMEN_SIMULATOR_UDID || !env.LUMEN_CAPTURE_PRODUCTS) return
    const toolchain = appleToolchain(env, tools, version)
    if (!toolchain) return
    const { devices } = JSON.parse(version('xcrun', 'simctl', 'list', 'devices', 'available', '--json'))
    const runtime = Object.keys(devices).find(id => devices[id].some(item => item.udid === env.LUMEN_SIMULATOR_UDID))
    const model = devices[runtime]?.find(item => item.udid === env.LUMEN_SIMULATOR_UDID)?.deviceTypeIdentifier
    if (!model) return
    const build = runtimeBuild(version, runtime)
    if (!build) return
    return [...toolchain, model, runtime, build]
  }

  if (!env.ANDROID_SERIAL) return
  const image = androidImage(env, tools, version)
  if (!image) return
  const adb = join(image.sdk, 'platform-tools', 'adb')
  return [
    ...image.base,
    version(adb, 'shell', 'getprop', 'ro.build.fingerprint'),
    version(adb, 'shell', 'wm', 'size'),
    version(adb, 'shell', 'wm', 'density')
  ]
}

// Predicts deviceRuntime from the installed toolchain and the tracked launch script, before
// any device exists. A booted device that reports anything else produces different keys.
export function beforeBootRuntime(platform, cwd, env, tools = host) {
  const script = tools.read(join(cwd, 'scripts', `pre-push-${platform}.sh`))
  if (!launchContracts[platform].every(line => script.includes(line))) return
  const version = versions(cwd, env, tools)
  if (platform === 'apple') {
    const toolchain = appleToolchain(env, tools, version)
    if (!toolchain) return
    const runtime = version(process.execPath, join(cwd, 'scripts', 'apple-toolchain.mjs'), 'runtime', 'iOS')
    if (!/^com\.apple\.CoreSimulator\.SimRuntime\.iOS-\d+(?:-\d+)*$/u.test(runtime)) return
    const build = runtimeBuild(version, runtime)
    if (!build) return
    return [...toolchain, appleModel, runtime, build]
  }

  const image = androidImage(env, tools, version)
  if (!image) return
  return [...image.base, image.fingerprint, androidSize, androidDensity]
}

// The UDID changes on each boot. The creation head verifies the checkout, while the tree supplies render inputs.
function captureSettings(platform, cwd, env, beforeBoot) {
  const values = new Map(
    Object.keys(env)
      .filter(
        name => name.startsWith('LUMEN_') && name !== 'LUMEN_SIMULATOR_UDID' && name !== 'LUMEN_CAPTURE_CREATE_HEAD'
      )
      .map(name => [name, env[name]])
  )
  if (platform === 'apple') {
    const products = values.get('LUMEN_CAPTURE_PRODUCTS')
    const standard =
      typeof products === 'string' && isAbsolute(products) && resolve(products) === resolve(cwd, standardProducts)
    if (standard || (beforeBoot && products === undefined)) values.set('LUMEN_CAPTURE_PRODUCTS', standardProducts)
    else if (beforeBoot) return
  }
  return [...values].sort(([left], [right]) => left.localeCompare(right))
}

// Called before restoration and after a successful comparison. Only a verified, clean
// branch creation or fast-forward in the scheduled local hook can provide or consume captures.
export function captureInputs(
  platform,
  appearance,
  { cwd = process.cwd(), env = process.env, runtime = deviceRuntime } = {}
) {
  return keyedInputs(platform, appearance, { cwd, env, runtime, beforeBoot: false })
}

// Called by scripts/pre-push-{apple,android}.sh before it creates a device, with the same
// environment except the product folder, UDID and serial. Equal keys mean the live run would
// compute these keys if the booted device matches the launch script.
export function beforeBootInputs(
  platform,
  appearance,
  { cwd = process.cwd(), env = process.env, runtime = beforeBootRuntime } = {}
) {
  return keyedInputs(platform, appearance, { cwd, env, runtime, beforeBoot: true })
}

function keyedInputs(platform, appearance, { cwd, env, runtime, beforeBoot }) {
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
  const base = env.QUALITY_PUSH_BASE
  const creation = !base && !env.QUALITY_PUSH_HEAD && env.LUMEN_CAPTURE_TARGET?.startsWith('refs/heads/')
  const head = creation ? env.LUMEN_CAPTURE_CREATE_HEAD : env.QUALITY_PUSH_HEAD
  if (!head || (!creation && (!base || !/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/u.test(base) || head.length !== base.length)))
    return
  const git = (...args) => command('git', ['--no-optional-locks', ...args], cwd, env)
  try {
    if (git('rev-parse', 'HEAD').trim() !== head) return
    if (creation) git('check-ref-format', env.LUMEN_CAPTURE_TARGET)
    else git('merge-base', '--is-ancestor', base, head)
    const branch = git('symbolic-ref', 'HEAD').trim()
    if (!branch.startsWith('refs/heads/')) return
    if (git('status', '--porcelain=v1', '--untracked-files=all', '--ignore-submodules=none')) return
    if (
      git('ls-files', '-v', '-z')
        .split('\0')
        .some(entry => entry && !entry.startsWith('H '))
    )
      return

    // The device configuration is in the tracked launch scripts. The selected OS build,
    // device model and capture settings are keyed here.
    const settings = captureSettings(platform, cwd, env, beforeBoot)
    if (!settings) return
    const device = runtime(platform, cwd, env)
    if (!device) return
    const catalog = readFileSync(
      join(cwd, 'apps', `playground-${platform}`, 'scripts/component-capture-catalog.generated.txt'),
      'utf8'
    )
    const previews = platform === 'android' ? previewSlugs(readFileSync(join(cwd, playgroundCatalogPath), 'utf8')) : []
    if (!previews) return
    const tree = git('ls-tree', '--full-tree', '-rz', head)
    const keys = captureKeys(
      platform,
      appearance,
      catalog,
      tree,
      [
        env.LUMEN_CAPTURE_TARGET || branch,
        process.version,
        process.platform,
        process.arch,
        release(),
        device,
        settings,
        portablePath(cwd, env.PATH),
        env.NODE_OPTIONS,
        env.LANG,
        env.LC_ALL,
        env.TZ,
        env.CI
      ],
      previews
    )
    if (keys && git('rev-parse', 'HEAD').trim() === head) return { head, keys }
  } catch {
    // Missing tools, an unknown push range or an unreadable checkout require a live run.
  }
}
