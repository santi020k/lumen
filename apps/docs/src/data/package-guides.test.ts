import { existsSync, readdirSync, readFileSync } from 'node:fs'

import { expect, test } from 'vitest'

import releaseManifest from '../../../../registry/release-manifest.json'

import {
  allPackageGuides,
  getNativePackageGuides,
  getPackageGuide,
  nativePackages,
  packageChoices,
  packageGroups,
  packageGuides
} from './package-guides'
import { getPlatformGuide } from './platforms'

test('lists every public npm package once and groups it with a usage guide', () => {
  const packages = new URL('../../../../packages/', import.meta.url)
  const names = readdirSync(packages, { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .flatMap(entry => {
      const manifest = new URL(`${entry.name}/package.json`, packages)
      if (!existsSync(manifest)) return []
      const value: unknown = JSON.parse(readFileSync(manifest, 'utf8'))
      if (typeof value !== 'object' || value === null || !('name' in value) || typeof value.name !== 'string') return []
      return 'private' in value && value.private === true ? [] : [value.name]
    })
  expect(packageGuides.map(pkg => pkg.packageName).sort()).toEqual(names.sort())
  const groups = new Set(packageGroups.map(group => group.id))
  for (const pkg of packageGuides) {
    expect(groups.has(pkg.group)).toBe(true)
    expect(pkg.href).toMatch(/^\/docs/)
  }
})

test('describes every package and takes its version from the release manifest', () => {
  const npmVersions: Readonly<Record<string, { version: string }>> = releaseManifest.release.npm.packages

  for (const pkg of packageGuides) {
    expect(pkg.description.length).toBeGreaterThan(20)
    expect(pkg.version).toBe(npmVersions[pkg.packageName]?.version)
  }
  const { compose, dioxus, gpui, gpuiCe, gpuiFonts, gpuiTheme, swift } = releaseManifest.release
  const apple = getPackageGuide('LumenUI')

  expect(apple.command).toBe(swift.package.replace(/\.git$/u, ''))
  expect(apple.version).toBe(swift.tag.slice(1))
  expect(apple.command).toBe(getPlatformGuide('apple').codeExamples.find(item => item.value === 'xcode')?.code)
  expect(nativePackages.filter(pkg => pkg.manager === 'Maven Central').map(pkg => pkg.packageName)).toEqual(
    compose.artifacts
  )
  for (const artifact of compose.artifacts) {
    const guide = getPackageGuide(artifact)

    expect(guide.version).toBe(compose.version)
    expect(guide.command).toBe(`implementation("${artifact}:${compose.version}")`)
  }
  for (const { crate, version } of [dioxus, gpui, gpuiCe, gpuiFonts, gpuiTheme]) {
    const guide = getPackageGuide(crate)

    expect(guide.version).toBe(version)
    expect(guide.command).toBe(`cargo add ${crate}`)
    const published = getNativePackageGuides(true).find(pkg => pkg.packageName === crate)

    expect(published?.registry).toBe(`https://crates.io/crates/${crate}`)
  }
})

test('keeps the published OHPM pilot independent of the v7 release', () => {
  const pilot = getPackageGuide('@santi020k/lumen-arkui')
  const readme = readFileSync(new URL('../../../../packages/arkui/README.md', import.meta.url), 'utf8')

  expect(pilot.command).toBe(`ohpm install ${pilot.packageName}@${pilot.version}`)
  expect(readme).toContain(pilot.command)
  expect(pilot.registry).toBe(`https://ohpm.openharmony.cn/ohpm/${pilot.packageName}`)
  expect(getNativePackageGuides(true).find(pkg => pkg.manager === 'OHPM')).toEqual(pilot)
})

test('keeps v6 installs available during preview and switches to the mirror and new artifacts on release', () => {
  const preview = getNativePackageGuides(false)
  const published = getNativePackageGuides(true)
  const apple = preview.find(pkg => pkg.packageName === 'LumenUI')

  expect(apple?.stable).toEqual({ command: 'https://github.com/santi020k/lumen', version: '6.1.0' })
  expect(apple?.registry).toBe(apple?.stable?.command)
  for (const artifact of ['lumen-compose', 'lumen-compose-wear']) {
    const guide = preview.find(pkg => pkg.slug === artifact)

    expect(guide?.stable?.command).toBe(`implementation("com.santi020k:${artifact}:6.1.0")`)
  }
  expect(preview.find(pkg => pkg.packageName === 'lumen-gpui-fonts')).toMatchObject({
    manager: 'crates.io',
    previewSource: 'GitHub',
    registry: 'https://github.com/santi020k/lumen/tree/release/v7.0.0/packages/gpui-fonts'
  })
  expect(published.every(pkg => !pkg.previewSource)).toBe(true)
  expect(preview.filter(pkg => pkg.stable)).toHaveLength(3)
  expect(published.every(pkg => !pkg.stable)).toBe(true)
  expect(published.find(pkg => pkg.packageName === 'LumenUI')?.registry).toBe(apple?.command)
  for (const pkg of published.filter(pkg => pkg.manager === 'Maven Central')) {
    expect(pkg.registry).toBe(`https://central.sonatype.com/artifact/com.santi020k/${pkg.slug}`)
  }
})

test('includes required npm peers and keeps the optional native picker separate', () => {
  const rn = getPackageGuide('@santi020k/lumen-react-native')
  const forms = getPackageGuide('@santi020k/lumen-react-hook-form')
  const examples = getPlatformGuide('react-native').codeExamples

  expect(rn.command).toBe('@santi020k/lumen-react-native react-native-svg')
  expect(examples.find(item => item.value === 'pnpm')?.code).toBe(`pnpm add ${rn.command}`)
  expect(examples.find(item => item.value === 'npm')?.code).toBe(`npm install ${rn.command}`)
  expect(forms.command.split(' ')).toEqual([
    '@santi020k/lumen-react-hook-form',
    '@santi020k/lumen-react',
    'react-hook-form@^7.76.0'
  ])
})

test('installs the lint integrations as development dependencies with their tools', () => {
  for (const [name, tool] of [
    ['@santi020k/eslint-plugin-lumen', 'eslint'],
    ['@santi020k/lumen-biome', '@biomejs/biome']
  ] as const) {
    expect(getPackageGuide(name)).toMatchObject({
      command: `${name} ${tool}`,
      devDependency: true,
      href: '/docs/packages#lint-setup'
    })
  }
})

test('gives every install a unique anchor, a registry link, a README and a setup guide', () => {
  const anchors = new Set(allPackageGuides.map(pkg => `#${pkg.slug}`))

  expect(anchors.size).toBe(allPackageGuides.length)
  for (const pkg of allPackageGuides) {
    expect(pkg.registry).toMatch(/^https:\/\//u)
    expect(pkg.href).toMatch(/^(?:\/docs|https:\/\/github\.com\/santi020k\/lumen\/)/u)
    expect(existsSync(new URL(`../../../../packages/${pkg.directory}/README.md`, import.meta.url))).toBe(true)
    expect(packageGroups.some(group => group.id === pkg.group)).toBe(true)
  }
  for (const choice of packageChoices) expect(anchors.has(choice.href)).toBe(true)
})
