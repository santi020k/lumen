import { execFile } from 'node:child_process'
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

export const mirrorRepository = 'santi020k/lumen-swift'
export const mirrorPackageUrl = `https://github.com/${mirrorRepository}`

// The license and the third-party notices SwiftPM consumers find at the package root.
const rootFiles = ['LICENSE', 'THIRD_PARTY_NOTICES.md']

// Targets the Swift Package Index documents, built for iOS so iOS-only components are included.
export const documentationTargets = [
  'LumenUI',
  'LumenTokens',
  'LumenIcons',
  'LumenPhone',
  'LumenFonts',
  'LumenWidgetUI'
]

const sourceRepository = 'santi020k/lumen'
const releaseTag = /^v(\d+)\.(\d+)\.(\d+)$/u
const execute = promisify(execFile)

// Collects the package folder of every `path: "…"` argument in Package.swift in one forward pass.
// Each path must sit inside one `packages/<name>/` folder, so the mirror copies only those folders.
export const readSwiftPackageRoots = manifest => {
  const roots = new Set()
  let position = 0

  for (;;) {
    const key = manifest.indexOf('path:', position)

    if (key === -1) break

    let start = key + 'path:'.length

    while (manifest[start] === ' ') start++

    if (manifest[start] !== '"') throw new Error('Package.swift paths must be string literals.')

    const end = manifest.indexOf('"', start + 1)

    if (end === -1) throw new Error('Package.swift has an unterminated path.')

    const path = manifest.slice(start + 1, end)
    const segments = path.split('/')

    if (segments[0] !== 'packages' || !segments[1] || segments.includes('..') || segments.includes('.')) {
      throw new Error(`Package.swift path "${path}" must stay inside packages/.`)
    }

    roots.add(`packages/${segments[1]}`)
    position = end + 1
  }

  if (roots.size === 0) throw new Error('Package.swift declares no target paths.')

  return [...roots].sort()
}

const mirrorReadme = tag => {
  const version = tag.slice(1)

  return `# Lumen for SwiftUI

[![Swift Package Manager ${version}](https://img.shields.io/badge/SwiftPM-${version}-e34c26?style=flat-square)](${mirrorPackageUrl}/tree/${tag})

This repository publishes the Swift package from [Lumen ${tag}](https://github.com/${sourceRepository}/releases/tag/${tag}).
It requires Swift 6. Open issues and pull requests in [${sourceRepository}](https://github.com/${sourceRepository}).

## Xcode

Choose **File → Add Package Dependencies** and paste the package URL.

\`\`\`text
${mirrorPackageUrl}
\`\`\`

Choose **Exact Version** \`${version}\` and add \`LumenUI\` to your app. Use \`import LumenUI\` in your
SwiftUI views. Choose [LumenWidgetUI](packages/swift-widget/README.md) for a widget extension.

## Package.swift

For compatible updates, add the package to your dependencies.

\`\`\`swift
.package(url: "${mirrorPackageUrl}", from: "${version}")
\`\`\`

Add the product to your app target's dependencies.

\`\`\`swift
.product(name: "LumenUI", package: "lumen-swift")
\`\`\`

The [package guide](packages/swift/README.md#install) covers optional icons, phone fields and fonts.
`
}

// Compare the tag object itself, including its annotation, with what a SwiftPM client can fetch.
export const swiftPackageSummary = async (stage, mirror, tag, remote = `${mirrorPackageUrl}.git`) => {
  if (!releaseTag.test(tag)) throw new Error(`Expected a stable release tag, received "${tag}".`)

  const git = async (...args) => (await execute('git', args, { cwd: mirror })).stdout
  const ref = `refs/tags/${tag}`
  const expected = (await git('rev-parse', '--verify', ref)).trim()
  const published = await git('ls-remote', '--exit-code', '--refs', remote, ref)

  if (published.trim() !== `${expected}\t${ref}`) throw new Error(`Unexpected public mirror tag for ${tag}.`)

  for (const file of ['Package.swift', '.spi.yml']) {
    const staged = await readFile(join(stage, file), 'utf8')
    const tagged = await git('show', `${ref}:${file}`)

    if (tagged !== staged) throw new Error(`${file} at ${tag} does not match the staged Swift package.`)
  }

  const summary = `## [Lumen ${tag} for SwiftPM](${mirrorPackageUrl}/tree/${tag})

Verified the public tag, \`Package.swift\` and \`.spi.yml\`.

\`\`\`swift
.package(url: "${mirrorPackageUrl}", exact: "${tag.slice(1)}")
\`\`\`
`

  if (tag !== 'v7.0.0') return summary

  const request = new URL('https://github.com/SwiftPackageIndex/PackageList/issues/new')
  request.searchParams.set('template', 'add_package.yml')
  request.searchParams.set('title', 'Add Lumen')
  request.searchParams.set('list', `${mirrorPackageUrl}.git`)

  return `${summary}
### Swift Package Index

If the mirror has no listing or pending request, [submit the prefilled form](${request})
in a browser. The [index requires the browser form](https://github.com/SwiftPackageIndex/PackageList#submitting-packages-using-an-ai-agent-or-script)
to apply its automation labels. Once listed, follow the [badge instructions](https://github.com/${sourceRepository}/blob/main/docs/native-release-runbook.md#swift-package-index).
`
}

const spiManifest = () => `version: 1
builder:
  configs:
    - platform: ios
      documentation_targets: [${documentationTargets.join(', ')}]
`

// The package as SwiftPM checks it out: the manifest, the root notices and every package folder the
// manifest names, without local build output. The release smoke check stages its candidate with it.
export const copySwiftPackage = async (sourceRoot, destination) => {
  const manifest = await readFile(join(sourceRoot, 'Package.swift'), 'utf8')
  const roots = readSwiftPackageRoots(manifest)
  const withoutBuildOutput = source => !source.split(sep).includes('.build')

  await mkdir(destination, { recursive: true })
  await writeFile(join(destination, 'Package.swift'), manifest)

  for (const file of rootFiles) await cp(join(sourceRoot, file), join(destination, file))

  for (const root of roots) {
    await cp(join(sourceRoot, root), join(destination, root), { filter: withoutBuildOutput, recursive: true })
  }

  return roots
}

export const stageSwiftPackage = async (sourceRoot, destination, tag) => {
  if (!releaseTag.test(tag)) throw new Error(`"${tag}" is not a stable release tag such as v7.0.0.`)

  await rm(destination, { force: true, recursive: true })

  const roots = await copySwiftPackage(sourceRoot, destination)

  await writeFile(join(destination, 'README.md'), mirrorReadme(tag))
  await writeFile(join(destination, '.gitignore'), '.build/\n.swiftpm/\n')
  await writeFile(join(destination, '.spi.yml'), spiManifest())

  return roots
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)

if (isMain) {
  const [mode, ...rest] = process.argv.slice(2)

  if (mode === '--roots') {
    process.stdout.write(`${readSwiftPackageRoots(await readFile(rest[0], 'utf8')).join('\n')}\n`)
  } else if (mode === '--summary') {
    const [stage, mirror, tag] = rest

    process.stdout.write(await swiftPackageSummary(stage, mirror, tag))
  } else {
    const [destination, tag] = rest

    if (!mode || !destination || !tag) {
      process.stderr.write(
        'Usage: stage-swift-package.mjs <source-root> <destination> <tag>\n' +
          '       stage-swift-package.mjs --roots <Package.swift>\n' +
          '       stage-swift-package.mjs --summary <staged-package> <mirror> <tag>\n'
      )
      process.exit(1)
    }

    await stageSwiftPackage(mode, destination, tag)
  }
}
