// cspell:words bplist simctl iphonesimulator watchsimulator plutil
// Selects the Xcode for Apple checks: the newest installed stable release, never a beta,
// release candidate or Command Line Tools. Signed App Store delivery keeps its own pinned,
// verified toolchain in apps/playground-apple/scripts/check-app-store-toolchain.sh.
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, realpathSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const developerSuffix = '/Contents/Developer'
const prereleaseName = /beta|preview|seed|(?:^|[^a-z])rc(?:[^a-z]|$)|release[ _-]?candidate/iu
const numericVersion = /^\d+(?:\.\d+)*$/u

/** Read one string value from an XML property list with a linear scan. */
export const readPlistString = (text, key) => {
  const marker = `<key>${key}</key>`
  const keyIndex = text.indexOf(marker)

  if (keyIndex === -1) return

  const valueStart = text.indexOf('<string>', keyIndex + marker.length)

  if (valueStart === -1) return

  // The value must be the next element after the key.
  if (text.slice(keyIndex + marker.length, valueStart).trim() !== '') return

  const contentStart = valueStart + '<string>'.length
  const valueEnd = text.indexOf('</string>', contentStart)

  return valueEnd === -1 ? undefined : text.slice(contentStart, valueEnd).trim()
}

const readPlist = file => {
  if (!existsSync(file)) return ''

  const raw = readFileSync(file)

  if (raw.subarray(0, 6).toString('latin1') !== 'bplist') return raw.toString('utf8')

  if (process.platform !== 'darwin') return ''

  return execFileSync('plutil', ['-convert', 'xml1', '-o', '-', file], { encoding: 'utf8' })
}

/** Compare dotted numeric versions; missing components count as zero. */
export const compareVersions = (left, right) => {
  const a = left.split('.').map(Number)
  const b = right.split('.').map(Number)

  for (let index = 0; index < Math.max(a.length, b.length); index += 1) {
    const difference = (a[index] ?? 0) - (b[index] ?? 0)

    if (difference !== 0) return difference
  }

  return 0
}

/** Describe an Xcode bundle, or return undefined when it is not one. */
const describeXcode = application => {
  if (!existsSync(join(application, developerSuffix))) return

  const versionPlist = readPlist(join(application, 'Contents/version.plist'))
  const version = readPlistString(versionPlist, 'CFBundleShortVersionString')
  const build = readPlistString(versionPlist, 'ProductBuildVersion')

  if (!version || !build || !/^[A-Za-z0-9]+$/u.test(build) || /[\r\n]/u.test(application)) return

  const licenseType = readPlistString(
    readPlist(join(application, 'Contents/Resources/LicenseInfo.plist')),
    'licenseType'
  )
  let resolved = application

  try {
    resolved = realpathSync(application)
  } catch {
    // Keep the listed path when the bundle cannot be resolved.
  }

  // GitHub's xcode-27 image links the stable 27.3 alias to a candidate-named folder.
  // Apple shipped that exact build on December 14. Never infer this for other candidates.
  const releasedAlias =
    version === '27.3' && build === '27C47' && basename(resolved) === 'Xcode_27.3_Release_Candidate.app'
  const stable =
    licenseType === 'GM' &&
    numericVersion.test(version) &&
    !prereleaseName.test(basename(application)) &&
    (releasedAlias || !prereleaseName.test(basename(resolved)))

  return { application, resolved, version, build, licenseType, stable }
}

/** List Xcode bundles under a directory, one entry per real bundle. */
export const listXcodeBundles = (root = '/Applications') => {
  let entries = []

  try {
    entries = readdirSync(root)
  } catch {
    return []
  }

  const seen = new Map()

  for (const name of entries.filter(entry => /^Xcode.*\.app$/u.test(entry)).sort()) {
    const xcode = describeXcode(join(root, name))

    if (!xcode) continue

    // Hosted images link aliases such as Xcode.app to versioned bundles. Prefer the versioned name.
    const previous = seen.get(xcode.resolved)

    if (!previous || (xcode.stable && (!previous.stable || previous.application.endsWith('/Xcode.app')))) {
      seen.set(xcode.resolved, xcode)
    }
  }

  return [...seen.values()]
}

const applicationFor = developerDirectory => {
  const directory = resolve(developerDirectory)
  return directory.endsWith(developerSuffix) ? directory.slice(0, -developerSuffix.length) : undefined
}

/**
 * Select the Xcode for Apple checks. An explicit DEVELOPER_DIR is honored only when it names a
 * stable Xcode; otherwise the newest stable bundle under the search root wins.
 */
export const selectXcode = ({ env = process.env, root = env.LUMEN_XCODE_SEARCH_ROOT || '/Applications' } = {}) => {
  if (env.DEVELOPER_DIR) {
    const application = applicationFor(env.DEVELOPER_DIR)
    const xcode = application && describeXcode(application)

    if (!xcode) throw new Error(`DEVELOPER_DIR does not name a full Xcode installation: ${env.DEVELOPER_DIR}`)

    if (!xcode.stable) {
      throw new Error(
        `Apple checks require a stable Xcode release; ${application} is Xcode ${xcode.version} (${xcode.build}, license ${xcode.licenseType ?? 'unknown'}).`
      )
    }

    return { ...xcode, developerDirectory: `${application}${developerSuffix}` }
  }

  const stable = listXcodeBundles(root)
    .filter(xcode => xcode.stable)
    .sort(
      (left, right) =>
        compareVersions(right.version, left.version) ||
        right.build.localeCompare(left.build, 'en') ||
        left.application.localeCompare(right.application, 'en')
    )

  if (stable.length === 0) throw new Error(`No stable Xcode release is installed in ${root}. Betas are never selected.`)

  return { ...stable[0], developerDirectory: `${stable[0].application}${developerSuffix}` }
}

/**
 * Choose the newest available simulator runtime that the selected SDK can run: same major
 * version, no newer than the SDK.
 */
export const selectRuntime = (runtimes, platform, sdkVersion) => {
  const sdkMajor = sdkVersion.split('.')[0]
  const candidates = runtimes
    .filter(runtime => runtime.isAvailable !== false)
    // A hardware-specific download cannot run the whole phone and tablet matrix.
    .filter(runtime =>
      /^com\.apple\.CoreSimulator\.SimRuntime\.(?:iOS|watchOS)-\d+(?:-\d+)*$/u.test(runtime.identifier)
    )
    .filter(runtime => (runtime.platform ?? runtime.name?.split(' ')[0]) === platform)
    .filter(runtime => typeof runtime.version === 'string' && numericVersion.test(runtime.version))
    .filter(runtime => runtime.version.split('.')[0] === sdkMajor && compareVersions(runtime.version, sdkVersion) <= 0)
    .sort((left, right) => compareVersions(right.version, left.version))

  if (candidates.length === 0) {
    throw new Error(
      `No available ${platform} ${sdkMajor}.x simulator runtime matches SDK ${sdkVersion}. Run xcodebuild -downloadPlatform ${platform}.`
    )
  }

  return candidates[0].identifier
}

const sdkNames = { iOS: 'iphonesimulator', watchOS: 'watchsimulator' }

const main = args => {
  const [command, platform] = args

  if (command === 'developer-dir') {
    process.stdout.write(`${selectXcode().developerDirectory}\n`)

    return
  }

  if (command === 'github-env') {
    // Hosted images may export their default Xcode. Discover the newest stable one independently.
    const xcode = selectXcode({ env: {}, root: process.env.LUMEN_XCODE_SEARCH_ROOT || '/Applications' })

    process.stdout.write(
      [
        `DEVELOPER_DIR=${xcode.developerDirectory}`,
        `LUMEN_XCODE_VERSION=${xcode.version}`,
        `LUMEN_XCODE_BUILD=${xcode.build}`,
        ''
      ].join('\n')
    )

    process.stderr.write(`Selected stable Xcode ${xcode.version} (${xcode.build}) at ${xcode.application}\n`)

    return
  }

  if (command === 'runtime' && Object.hasOwn(sdkNames, platform)) {
    const sdk = execFileSync('xcrun', ['--sdk', sdkNames[platform], '--show-sdk-version'], { encoding: 'utf8' }).trim()
    const { runtimes } = JSON.parse(
      execFileSync('xcrun', ['simctl', 'list', 'runtimes', 'available', '--json'], { encoding: 'utf8' })
    )

    process.stdout.write(`${selectRuntime(runtimes, platform, sdk)}\n`)

    return
  }

  throw new Error('Usage: apple-toolchain.mjs developer-dir | github-env | runtime iOS|watchOS')
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  try {
    main(process.argv.slice(2))
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`)
    process.exitCode = 1
  }
}
