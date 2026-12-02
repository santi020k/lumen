import { existsSync, readdirSync, readFileSync } from 'node:fs'

import { expect, test } from 'vitest'

import releaseManifest from '../../../../registry/release-manifest.json'

import { nativePackages, packageChoices, packageGroups, packageGuides } from './package-guides'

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
  expect(nativePackages.map(pkg => pkg.version)).toEqual([
    releaseManifest.release.swift.tag.replace(/^v/u, ''),
    releaseManifest.release.compose.version,
    releaseManifest.release.dioxus.version
  ])
  for (const pkg of nativePackages) {
    expect(pkg.href).toMatch(/^\/docs\/(?:(?:apple|android)\/installation|frameworks\/dioxus)$/u)
  }
})

test('points every package choice at a section on the packages page', () => {
  const anchors = new Set([...packageGuides.map(pkg => `#${pkg.slug}`), '#native-packages'])

  for (const choice of packageChoices) expect(anchors.has(choice.href)).toBe(true)
})
