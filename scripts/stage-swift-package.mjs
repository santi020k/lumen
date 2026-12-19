import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const mirrorRepository = 'santi020k/lumen-swift'

const sourceRepository = 'santi020k/lumen'
const releaseTag = /^v(\d+)\.(\d+)\.(\d+)$/u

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
  const [, major, minor] = releaseTag.exec(tag)

  return `# Lumen for SwiftUI

This repository publishes the \`LumenUI\` Swift package from Lumen ${tag}. Every Lumen release
regenerates it from [${sourceRepository}](https://github.com/${sourceRepository}), so open issues
and pull requests there.

\`\`\`swift
.package(url: "https://github.com/${mirrorRepository}", from: "${major}.${minor}.0")
\`\`\`

The [package guide](packages/swift/README.md) lists the products and their setup.
`
}

export const stageSwiftPackage = async (sourceRoot, destination, tag) => {
  if (!releaseTag.test(tag)) throw new Error(`"${tag}" is not a stable release tag such as v7.0.0.`)

  const manifest = await readFile(join(sourceRoot, 'Package.swift'), 'utf8')
  const roots = readSwiftPackageRoots(manifest)

  await rm(destination, { force: true, recursive: true })
  await mkdir(destination, { recursive: true })
  await writeFile(join(destination, 'Package.swift'), manifest)
  await cp(join(sourceRoot, 'LICENSE'), join(destination, 'LICENSE'))

  for (const root of roots) await cp(join(sourceRoot, root), join(destination, root), { recursive: true })

  await writeFile(join(destination, 'README.md'), mirrorReadme(tag))
  await writeFile(join(destination, '.gitignore'), '.build/\n.swiftpm/\n')

  return roots
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)

if (isMain) {
  const [mode, ...rest] = process.argv.slice(2)

  if (mode === '--roots') {
    process.stdout.write(`${readSwiftPackageRoots(await readFile(rest[0], 'utf8')).join('\n')}\n`)
  } else {
    const [destination, tag] = rest

    if (!mode || !destination || !tag) {
      process.stderr.write(
        'Usage: stage-swift-package.mjs <source-root> <destination> <tag>\n' +
          '       stage-swift-package.mjs --roots <Package.swift>\n'
      )
      process.exit(1)
    }

    await stageSwiftPackage(mode, destination, tag)
  }
}
