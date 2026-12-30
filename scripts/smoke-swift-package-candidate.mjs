import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { access, cp, mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, join, resolve, sep } from 'node:path'
import { pathToFileURL } from 'node:url'

import { copySwiftPackage, mirrorPackageUrl } from './stage-swift-package.mjs'
import { assertSwiftResourceBundles, createSwiftApiProducts } from './swift-api-products.mjs'
import {
  createSwiftDestinationState,
  createXcodebuildArguments,
  planSwiftDestinationBuilds,
  runBounded,
  runCommand
} from './swift-destination-builds.mjs'

const repositoryRoot = resolve(import.meta.dirname, '..')

const readOption = name => {
  const index = process.argv.indexOf(name)

  if (index === -1) return

  const value = process.argv[index + 1]

  assert.ok(value && !value.startsWith('--'), `${name} requires a value`)

  return value
}

const releaseUrl = readOption('--url')
const releaseVersion = readOption('--version')
const checkApiBaseline = process.argv.includes('--check-api-baseline')

assert.equal(Boolean(releaseUrl), Boolean(releaseVersion), '--url and --version must be provided together')

if (releaseVersion) {
  assert.match(
    releaseVersion,
    /^\d+\.\d+\.\d+(?:-[\da-z.-]+)?$/i,
    '--version must be a semantic version without a v prefix'
  )
}

const run = (command, arguments_, cwd = repositoryRoot) => {
  const result = spawnSync(command, arguments_, {
    cwd,
    encoding: 'utf8',
    env: { ...process.env, CI: '1' },
    maxBuffer: 50 * 1024 * 1024,
    stdio: 'pipe'
  })

  if (result.status !== 0) {
    process.stderr.write(result.stdout)

    process.stderr.write(result.stderr)

    throw new Error(`${command} ${arguments_.join(' ')} failed with status ${result.status}`)
  }

  return result.stdout
}

const resolveRemoteRevision = (url, version) => {
  const tag = `v${version}`

  const lines = run('git', ['ls-remote', '--tags', url, `refs/tags/${tag}*`])
    .trim()
    .split('\n')
    .filter(Boolean)

  const peeled = lines.find(line => line.endsWith(`refs/tags/${tag}^{}`))
  const direct = lines.find(line => line.endsWith(`refs/tags/${tag}`))
  const match = peeled ?? direct

  assert.ok(match, `Could not resolve ${tag} from ${url}`)

  return match.split(/\s+/)[0]
}

const temporaryRoot = await mkdtemp(join(tmpdir(), 'lumen-swift-candidate-'))
// SwiftPM derives the package identity and checkout name from the last URL segment.
const packageIdentity = basename(releaseUrl ?? mirrorPackageUrl)
  .replace(/\.git$/u, '')
  .toLowerCase()
const candidateDirectory = join(temporaryRoot, packageIdentity)
const consumerDirectory = join(temporaryRoot, 'consumer')

try {
  await Promise.all([
    mkdir(join(candidateDirectory, 'packages'), { recursive: true }),
    mkdir(join(consumerDirectory, 'Sources', 'SwiftTaggedConsumer'), { recursive: true }),
    mkdir(join(consumerDirectory, 'Sources', 'SwiftWidgetTaggedConsumer'), { recursive: true })
  ])

  let candidateLabel
  let candidateRevision
  let candidateUrl
  let candidateVersion

  if (releaseUrl && releaseVersion) {
    candidateLabel = `v${releaseVersion}`

    candidateRevision = resolveRemoteRevision(releaseUrl, releaseVersion)

    candidateUrl = releaseUrl

    candidateVersion = releaseVersion
  } else {
    candidateLabel = 'v999.0.0-rc.1'

    candidateVersion = candidateLabel.slice(1)

    // The candidate holds what the Swift package mirror publishes.
    await copySwiftPackage(repositoryRoot, candidateDirectory)

    run('git', ['init', '--initial-branch=main'], candidateDirectory)

    run('git', ['config', 'user.email', 'release-canary@santi020k.com'], candidateDirectory)

    run('git', ['config', 'user.name', 'Lumen Release Canary'], candidateDirectory)

    run('git', ['add', '--all'], candidateDirectory)

    run('git', ['commit', '--message', 'test: create disposable Swift candidate'], candidateDirectory)

    run('git', ['tag', candidateLabel], candidateDirectory)

    // SwiftPM performs a local clone for file URLs. Pack the disposable
    // repository first so concurrent object discovery cannot race with Git's
    // loose-object directory creation on current macOS runners.
    run('git', ['repack', '-a', '-d'], candidateDirectory)

    candidateRevision = run('git', ['rev-parse', 'HEAD'], candidateDirectory).trim()

    candidateUrl = pathToFileURL(candidateDirectory).href
  }

  await writeFile(
    join(consumerDirectory, 'Package.swift'),
    `// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "SwiftTaggedConsumer",
    platforms: [
        .iOS(.v16),
        .macOS(.v13),
        .tvOS(.v16),
        .visionOS(.v1),
        .watchOS(.v9)
    ],
    dependencies: [
        .package(url: ${JSON.stringify(candidateUrl)}, exact: "${candidateVersion}")
    ],
    targets: [
        .executableTarget(
            name: "SwiftTaggedConsumer",
            dependencies: [
                .product(name: "LumenUI", package: "${packageIdentity}"),
                .product(name: "LumenIcons", package: "${packageIdentity}"),
                .product(name: "LumenPhone", package: "${packageIdentity}"),
                .product(name: "LumenFonts", package: "${packageIdentity}")
            ]
        ),
        .executableTarget(
            name: "SwiftWidgetTaggedConsumer",
            dependencies: [
                .product(name: "LumenWidgetUI", package: "${packageIdentity}")
            ]
        )
    ]
)
`
  )

  await writeFile(
    join(consumerDirectory, 'Sources', 'SwiftWidgetTaggedConsumer', 'SwiftWidgetTaggedConsumer.swift'),
    `import LumenWidgetUI
import SwiftUI
import WidgetKit

@main
struct SwiftWidgetTaggedConsumer: App {
    var body: some Scene {
        WindowGroup {
            LumenWidgetCompactStat(
                label: .verbatim("Duration"),
                value: .verbatim("01:15"),
                iconSystemName: "timer"
            )
        }
    }
}
`
  )

  await writeFile(
    join(consumerDirectory, 'Sources', 'SwiftTaggedConsumer', 'SwiftTaggedConsumer.swift'),
    `import LumenFonts
import LumenIcons
import LumenPhone
import LumenUI
import SwiftUI

@main
struct SwiftTaggedConsumer: App {
    init() {
        LumenFonts.register()
    }

    var body: some Scene {
        WindowGroup {
            LumenSurface {
                LumenText("Tagged Lumen consumer", variant: .title)
                LumenIcon(name: .house, label: "Home")
                LumenIcon(systemName: "house", label: "Home")
                #if os(iOS) || os(macOS) || os(visionOS)
                LumenCountryFlag(regionCode: "CO")
                #endif
            }
            .lumenTheme(.light)
        }
    }
}
`
  )

  run('swift', ['package', 'resolve'], consumerDirectory)

  const resolved = JSON.parse(await readFile(join(consumerDirectory, 'Package.resolved'), 'utf8'))

  const candidatePins = resolved.pins.filter(pin => pin.identity === packageIdentity)

  assert.equal(candidatePins.length, 1, 'Expected one resolved Lumen package')

  const [candidatePin] = candidatePins

  assert.equal(candidatePin.state.version, candidateVersion)

  assert.equal(candidatePin.state.revision, candidateRevision)

  const checkouts = await readdir(join(consumerDirectory, '.build', 'checkouts'))

  assert.ok(checkouts.includes(packageIdentity), 'Expected the Lumen checkout')

  const checkoutDirectory = join(consumerDirectory, '.build', 'checkouts', packageIdentity)

  await Promise.all([
    access(join(checkoutDirectory, 'LICENSE')),
    access(join(checkoutDirectory, 'THIRD_PARTY_NOTICES.md')),
    access(join(checkoutDirectory, 'packages', 'swift', 'LICENSE')),
    access(join(checkoutDirectory, 'packages', 'swift', 'THIRD_PARTY_NOTICES.md')),
    access(join(checkoutDirectory, 'packages', 'swift-widget', 'README.md')),
    access(join(checkoutDirectory, 'packages', 'swift-widget', 'Sources', 'LumenWidgetUI', 'WidgetComponents.swift')),
    access(join(checkoutDirectory, 'packages', 'swift', 'Sources', 'LumenTokens', 'Tokens.generated.swift')),
    access(
      join(
        checkoutDirectory,
        'packages',
        'swift',
        'Sources',
        'LumenIcons',
        'Resources',
        'LumenIcons.xcassets',
        'Contents.json'
      )
    ),
    access(
      join(
        checkoutDirectory,
        'packages',
        'swift',
        'Sources',
        'LumenPhone',
        'Resources',
        'LumenFlags.xcassets',
        'Contents.json'
      )
    ),
    access(join(checkoutDirectory, 'packages', 'swift', 'Sources', 'LumenFonts', 'Resources', 'FONT_NOTICES.md'))
  ])

  run('swift', ['build'], consumerDirectory)

  const macProducts = run('swift', ['build', '--show-bin-path'], consumerDirectory).trim()

  assertSwiftResourceBundles(macProducts)

  const appProducts = { macOS: macProducts }
  const widgetProducts = { macOS: macProducts }

  const destinations = [
    ['iOS', 'generic/platform=iOS Simulator'],
    ['tvOS', 'generic/platform=tvOS Simulator'],
    ['visionOS', 'generic/platform=visionOS Simulator'],
    ['watchOS', 'generic/platform=watchOS Simulator']
  ]

  const widgetPlatforms = new Set(['iOS', 'watchOS'])
  const { concurrency, jobsPerBuild } = planSwiftDestinationBuilds({ destinationCount: destinations.length })
  const buildEnvironment = { ...process.env, CI: '1' }
  const consumerState = join(consumerDirectory, '.build')
  const consumerWorkspace = join(consumerDirectory, '.swiftpm')

  // Each destination builds from its own copy of the consumer, with the resolved pins, so Xcode's
  // package workspace and resolution files are never written by two builds at once.
  const states = await Promise.all(
    destinations.map(async ([platform]) => {
      const state = createSwiftDestinationState(temporaryRoot, platform)

      await cp(consumerDirectory, state.consumerDirectory, {
        filter: source =>
          !(source === consumerState || source.startsWith(`${consumerState}${sep}`)) &&
          !(source === consumerWorkspace || source.startsWith(`${consumerWorkspace}${sep}`)),
        recursive: true
      })

      return state
    })
  )

  const builtDestinations = await runBounded(
    destinations.map(([platform, destination], index) => async signal => {
      const state = states[index]

      // Both consumers of a platform share its derived data, so the second build reuses the
      // resolved package graph instead of fetching and planning it again.
      const buildConsumer = scheme =>
        runCommand('xcodebuild', createXcodebuildArguments({ destination, jobs: jobsPerBuild, scheme, state }), {
          cwd: state.consumerDirectory,
          env: buildEnvironment,
          signal
        })

      await buildConsumer('SwiftTaggedConsumer')

      if (widgetPlatforms.has(platform)) await buildConsumer('SwiftWidgetTaggedConsumer')

      return { platform, products: join(state.derivedData, 'Build/Products') }
    }),
    { concurrency }
  )

  for (const { platform, products } of builtDestinations) {
    appProducts[platform] = products

    if (widgetPlatforms.has(platform)) widgetProducts[platform] = products
  }

  if (checkApiBaseline) {
    const productsManifest = join(temporaryRoot, 'api-products.json')

    await writeFile(productsManifest, JSON.stringify(createSwiftApiProducts(appProducts, widgetProducts)))

    process.stdout.write(
      run(process.execPath, [
        join(repositoryRoot, 'scripts/check-swift-api-baseline.mjs'),
        '--products-manifest',
        productsManifest
      ])
    )
  }

  process.stdout.write(
    `Resolved Swift candidate ${candidateLabel} at ${candidateRevision.slice(0, 12)} and ` +
      'built LumenUI, LumenTokens, LumenIcons, LumenPhone and LumenFonts for macOS, iOS, tvOS, visionOS ' +
      'and watchOS plus LumenWidgetUI for ' +
      'macOS, iOS, and watchOS with notices and resources.\n'
  )
} finally {
  await rm(temporaryRoot, { force: true, recursive: true })
}
