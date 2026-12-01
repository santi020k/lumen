import { existsSync, readdirSync, readFileSync } from 'node:fs'

import { expect, test } from 'vitest'

import { packageGroups, packageGuides } from './package-guides'

test('lists every public npm package once and groups it with a usage guide', () => {
  const packages = new URL('../../../../packages/', import.meta.url)
  const names = readdirSync(packages, { withFileTypes: true }).filter(entry => entry.isDirectory()).flatMap(entry => {
    const manifest = new URL(`${entry.name}/package.json`, packages)
    if (!existsSync(manifest)) return []
    const value: unknown = JSON.parse(readFileSync(manifest, 'utf8'))
    if (typeof value !== 'object' || value === null || !('name' in value) || typeof value.name !== 'string') return []
    return 'private' in value && value.private === true ? [] : [value.name]
  })
  const npmGuides = packageGuides.filter(pkg => pkg.registry === 'npm')
  expect(npmGuides.map(pkg => pkg.packageName).sort()).toEqual(names.sort())
  for (const pkg of npmGuides) {
    expect(pkg.install).toBe(`pnpm add ${pkg.packageName}`)
    expect(pkg.registryHref).toBe(`https://www.npmjs.com/package/${pkg.packageName}`)
  }
  const groups = new Set(packageGroups.map(group => group.id))
  for (const pkg of packageGuides) {
    expect(groups.has(pkg.group)).toBe(true)
    expect(pkg.href).toMatch(/^\/docs/)
  }
  expect(new Set(packageGuides.map(pkg => pkg.slug)).size).toBe(packageGuides.length)
})

test('lists the Dioxus crate with Cargo beside the framework adapters', () => {
  const manifest = readFileSync(new URL('../../../../packages/dioxus/Cargo.toml', import.meta.url), 'utf8')
  const crates = packageGuides.filter(pkg => pkg.registry === 'crates.io')

  expect(crates).toEqual([{
    group: 'frameworks',
    href: '/docs/frameworks/dioxus',
    install: 'cargo add lumen-dioxus',
    name: 'Lumen Dioxus',
    packageName: 'lumen-dioxus',
    registry: 'crates.io',
    registryHref: 'https://crates.io/crates/lumen-dioxus',
    slug: 'lumen-dioxus'
  }])
  expect(manifest).toContain('name = "lumen-dioxus"')
})
