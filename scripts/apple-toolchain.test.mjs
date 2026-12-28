import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

import { compareVersions, listXcodeBundles, readPlistString, selectRuntime, selectXcode } from './apple-toolchain.mjs'

// cspell:words plist simctl

const selector = fileURLToPath(new URL('./apple-toolchain.mjs', import.meta.url))

const plist = entries =>
  `<?xml version="1.0" encoding="UTF-8"?>\n<plist version="1.0">\n<dict>\n${Object.entries(entries)
    .map(([key, value]) => `\t<key>${key}</key>\n\t<string>${value}</string>`)
    .join('\n')}\n</dict>\n</plist>\n`

const installXcode = (root, name, { version, build, license = 'GM' }) => {
  const application = join(root, name)

  mkdirSync(join(application, 'Contents/Resources'), { recursive: true })
  mkdirSync(join(application, 'Contents/Developer'), { recursive: true })
  writeFileSync(
    join(application, 'Contents/version.plist'),
    plist({ CFBundleShortVersionString: version, ProductBuildVersion: build })
  )

  if (license) writeFileSync(join(application, 'Contents/Resources/LicenseInfo.plist'), plist({ licenseType: license }))

  return application
}

const withApplications = (context, setup) => {
  const root = mkdtempSync(join(tmpdir(), 'lumen-xcode-'))

  context.after(() => rmSync(root, { recursive: true, force: true }))
  setup(root)

  return root
}

test('selects the newest installed stable Xcode and never a beta or release candidate', context => {
  const root = withApplications(context, directory => {
    installXcode(directory, 'Xcode_27.0.app', { version: '27.0', build: '27A266a' })
    installXcode(directory, 'Xcode_27.2.app', { version: '27.2', build: '27B52' })
    installXcode(directory, 'Xcode_27.10.app', { version: '27.10', build: '27K12' })
    installXcode(directory, 'Xcode-beta.app', { version: '28.0', build: '28A5000a', license: 'Beta' })
    installXcode(directory, 'Xcode_27.11_Release_Candidate.app', { version: '27.11', build: '27L20' })
    installXcode(directory, 'Xcode_27.12_RC.app', { version: '27.12', build: '27M20' })
    installXcode(directory, 'Xcode_27.13.app', { version: '27.13', build: '27N20', license: '' })
  })

  const selected = selectXcode({ env: {}, root })

  assert.equal(selected.version, '27.10')

  assert.equal(selected.build, '27K12')

  assert.equal(selected.developerDirectory, join(root, 'Xcode_27.10.app/Contents/Developer'))
})

test('recognizes the published 27C47 build behind the GitHub runner alias', context => {
  const root = withApplications(context, directory => {
    const published = installXcode(directory, 'Xcode_27.3_Release_Candidate.app', { version: '27.3', build: '27C47' })
    symlinkSync(published, join(directory, 'Xcode_27.3.app'))
    const candidate = installXcode(directory, 'Xcode_27.4_Release_Candidate.app', { version: '27.4', build: '27D11' })
    symlinkSync(candidate, join(directory, 'Xcode_27.4.app'))
  })

  assert.equal(selectXcode({ env: {}, root }).build, '27C47')
})

test('prefers a versioned bundle over the Xcode.app alias on hosted images', context => {
  const root = withApplications(context, directory => {
    const application = installXcode(directory, 'Xcode_27.2.app', { version: '27.2', build: '27B52' })

    symlinkSync(application, join(directory, 'Xcode.app'))
  })

  const bundles = listXcodeBundles(root)

  assert.equal(bundles.length, 1)

  assert.equal(selectXcode({ env: {}, root }).developerDirectory, join(root, 'Xcode_27.2.app/Contents/Developer'))
})

test('honors an explicit stable DEVELOPER_DIR and rejects a beta or Command Line Tools', context => {
  const root = withApplications(context, directory => {
    installXcode(directory, 'Xcode_27.0.app', { version: '27.0', build: '27A266a' })
    installXcode(directory, 'Xcode_27.2.app', { version: '27.2', build: '27B52' })
    installXcode(directory, 'Xcode-beta.app', { version: '28.0', build: '28A5000a', license: 'Beta' })
  })

  const pinned = selectXcode({ env: { DEVELOPER_DIR: join(root, 'Xcode_27.0.app/Contents/Developer') }, root })

  assert.equal(pinned.version, '27.0')

  assert.throws(
    () => selectXcode({ env: { DEVELOPER_DIR: join(root, 'Xcode-beta.app/Contents/Developer') }, root }),
    /require a stable Xcode release/u
  )

  assert.throws(
    () => selectXcode({ env: { DEVELOPER_DIR: '/Library/Developer/CommandLineTools' }, root }),
    /full Xcode installation/u
  )
})

test('fails closed when only prerelease Xcode is installed', context => {
  const root = withApplications(context, directory => {
    installXcode(directory, 'Xcode-beta.app', { version: '28.0', build: '28A5000a', license: 'Beta' })
  })

  assert.throws(() => selectXcode({ env: {}, root }), /No stable Xcode release/u)

  const result = spawnSync(process.execPath, [selector, 'github-env'], {
    encoding: 'utf8',
    env: { ...process.env, DEVELOPER_DIR: '', LUMEN_XCODE_SEARCH_ROOT: root }
  })

  assert.equal(result.status, 1)

  assert.equal(result.stdout, '')
})

test('writes the selected toolchain for GitHub Actions', context => {
  const root = withApplications(context, directory => {
    installXcode(directory, 'Xcode_27.2.app', { version: '27.2', build: '27B52' })
  })

  const result = spawnSync(process.execPath, [selector, 'github-env'], {
    encoding: 'utf8',
    env: { ...process.env, DEVELOPER_DIR: '/Library/Developer/CommandLineTools', LUMEN_XCODE_SEARCH_ROOT: root }
  })

  assert.equal(result.status, 0, result.stderr)

  assert.equal(
    result.stdout,
    `DEVELOPER_DIR=${join(root, 'Xcode_27.2.app/Contents/Developer')}\nLUMEN_XCODE_VERSION=27.2\nLUMEN_XCODE_BUILD=27B52\n`
  )
})

test('chooses the newest compatible simulator runtime for the selected SDK', () => {
  const runtimes = [
    { identifier: 'com.apple.CoreSimulator.SimRuntime.iOS-27-3-iPhone19-4', version: '27.3', platform: 'iOS' },
    { identifier: 'com.apple.CoreSimulator.SimRuntime.iOS-26-5', version: '26.5', platform: 'iOS' },
    { identifier: 'com.apple.CoreSimulator.SimRuntime.iOS-27-0', version: '27.0', platform: 'iOS' },
    { identifier: 'com.apple.CoreSimulator.SimRuntime.iOS-27-2', version: '27.2', platform: 'iOS' },
    { identifier: 'com.apple.CoreSimulator.SimRuntime.iOS-27-4', version: '27.4', platform: 'iOS' },
    { identifier: 'com.apple.CoreSimulator.SimRuntime.iOS-27-3', version: '27.3', platform: 'iOS', isAvailable: false },
    { identifier: 'com.apple.CoreSimulator.SimRuntime.watchOS-27-2', version: '27.2', platform: 'watchOS' }
  ]

  assert.equal(selectRuntime(runtimes, 'iOS', '27.2'), 'com.apple.CoreSimulator.SimRuntime.iOS-27-2')

  // A newer Xcode still runs the newest installed runtime of its major release.
  assert.equal(selectRuntime(runtimes, 'iOS', '27.3'), 'com.apple.CoreSimulator.SimRuntime.iOS-27-2')

  assert.equal(selectRuntime(runtimes, 'watchOS', '27.2'), 'com.apple.CoreSimulator.SimRuntime.watchOS-27-2')

  assert.throws(() => selectRuntime(runtimes, 'watchOS', '28.0'), /downloadPlatform watchOS/u)
})

test('compares versions numerically and parses property lists linearly', () => {
  assert.ok(compareVersions('27.10', '27.2') > 0)

  assert.equal(compareVersions('27', '27.0'), 0)

  assert.equal(readPlistString(plist({ licenseType: 'GM' }), 'licenseType'), 'GM')

  assert.equal(readPlistString('<key>licenseType</key><integer>1</integer>', 'licenseType'), undefined)

  // Adversarial input must not hang the scanner.
  const long = `${'<key>'.repeat(50_000)}licenseType</key>`

  assert.equal(readPlistString(long, 'licenseType'), undefined)
})
