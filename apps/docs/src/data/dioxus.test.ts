import { readFileSync } from 'node:fs'

import { describe, expect, test as it } from 'vitest'

import registry from '../../../../registry/lumen.registry.json'
import { toSlug } from '../lib/routes'

import {
  dioxusBrandIconsToml,
  dioxusCargoToml,
  dioxusCrate,
  dioxusExampleCommands,
  dioxusGuideHref,
  dioxusInstallCommand,
  dioxusLinks,
  dioxusRenderers,
  dioxusThemePresets,
  getDioxusExample,
  groupDioxusCoverage
} from './dioxus'
import dioxusExampleData from './dioxus-examples.json'
import { componentDocs } from './docs'

const crateDirectory = new URL('../../../../packages/dioxus/', import.meta.url)
const cargoManifest = readFileSync(new URL('Cargo.toml', crateDirectory), 'utf8')

/** Lines of one `[section]` in a TOML file, read with a line scan. */
const tomlSection = (source: string, name: string): string[] => {
  const lines = source.split('\n')
  const start = lines.indexOf(`[${name}]`)

  if (start < 0) throw new Error(`Missing [${name}] in Cargo.toml`)

  const rest = lines.slice(start + 1)
  const end = rest.findIndex(line => line.startsWith('['))

  return end < 0 ? rest : rest.slice(0, end)
}

/** The first quoted string after `marker` on the line that starts with `key`. */
const quotedValue = (lines: string[], key: string, marker = '"'): string => {
  const line = lines.find(candidate => candidate.startsWith(key))
  const start = line === undefined ? -1 : line.indexOf(marker)

  if (line === undefined || start < 0) throw new Error(`Missing ${key} in Cargo.toml`)

  const valueStart = start + marker.length
  const valueEnd = line.indexOf('"', valueStart)

  return line.slice(valueStart, valueEnd)
}

const packageSection = tomlSection(cargoManifest, 'package')
const crateVersion = quotedValue(packageSection, 'version = ')
const dioxusDependency = quotedValue(tomlSection(cargoManifest, 'dependencies'), 'dioxus = ', 'version = "')
const featureNames = tomlSection(cargoManifest, 'features')
  .filter(line => line.length > 0 && !line.startsWith('#'))
  .map(line => line.slice(0, line.indexOf(' ')))

const presetVariants = (): string[] => {
  const source = readFileSync(new URL('src/theme.rs', crateDirectory), 'utf8')
  const start = source.indexOf('pub enum LumenPreset {')
  const body = source.slice(start, source.indexOf('\n}', start))

  return body
    .split('\n')
    .map(line => line.trim())
    .filter(line => line.endsWith(',') && /^[A-Z]/u.test(line))
    .map(line => line.slice(0, -1))
}

describe('Dioxus guide data', () => {
  it('installs the published crate with a semver-compatible requirement', () => {
    expect(dioxusInstallCommand).toBe('cargo add lumen-dioxus')
    expect(dioxusCargoToml.split('\n')).toContain('lumen-dioxus = "7.0"')
    expect(dioxusBrandIconsToml).toContain('features = ["brand-icons"]')
    expect(crateVersion.split('.').slice(0, 2).join('.')).toBe(dioxusCrate.requirement)
  })

  it('matches the crate manifest for MSRV, Dioxus version, and features', () => {
    expect(quotedValue(packageSection, 'rust-version = ')).toBe(dioxusCrate.msrv)
    expect(dioxusDependency).toBe(dioxusCrate.dioxusMinimum)
    expect(dioxusCrate.dioxusMinimum.startsWith(`${dioxusCrate.dioxusVersion}.`)).toBe(true)
    expect(dioxusCargoToml).toContain(`dioxus = { version = "${dioxusCrate.dioxusVersion}"`)
    expect(featureNames).toContain('brand-icons')
    expect(featureNames).toContain('locale-data')
    expect(featureNames).toContain('icon-names')
  })

  it('documents every LumenTheme preset in crate order', () => {
    expect(presetVariants()).toEqual([...dioxusThemePresets])
  })

  it('covers every Dioxus renderer with its feature flag and run command', () => {
    expect(dioxusRenderers.map(renderer => renderer.id)).toEqual(['web', 'desktop', 'mobile', 'native', 'ssr'])

    for (const renderer of dioxusRenderers) {
      expect(renderer.features).toBe(`["${renderer.id}"]`)
      expect(renderer.runCommands.length).toBeGreaterThan(0)
    }
  })

  it('runs only crate examples and features that exist', () => {
    const commands = [
      ...dioxusRenderers.flatMap(renderer => renderer.exampleCommand ?? []),
      ...dioxusExampleCommands.split('\n').filter(line => line.startsWith('cargo run') || line.startsWith('dx serve'))
    ]

    const flagValues = (flag: string): string[] =>
      commands.flatMap(command => {
        const words = command.split(' ')
        const index = words.indexOf(flag)

        return index < 0 ? [] : words.slice(index + 1, index + 2)
      })

    const examples = flagValues('--example')

    expect(examples).toHaveLength(commands.length)
    expect(featureNames).toEqual(expect.arrayContaining(flagValues('--features')))

    for (const example of examples) {
      expect(readFileSync(new URL(`examples/${example}.rs`, crateDirectory), 'utf8')).toContain('fn main()')
    }
  })

  it('links to docs.rs, crates.io, and the crate README', () => {
    expect(dioxusLinks.map(link => link.href)).toEqual([
      'https://docs.rs/lumen-dioxus',
      'https://crates.io/crates/lumen-dioxus',
      'https://github.com/santi020k/lumen/tree/main/packages/dioxus'
    ])

    expect(dioxusGuideHref).toBe('/docs/frameworks/dioxus')
    expect(cargoManifest).toContain(`homepage = "https://lumen.santi020k.com${dioxusGuideHref}"`)
  })
})

describe('Dioxus component examples', () => {
  it('returns the compiled example for a documented component', () => {
    expect(getDioxusExample('Button')).toBe(dioxusExampleData.Button.code)
    expect(getDioxusExample('Button')).toContain('use lumen_dioxus::prelude::*;')
    expect(getDioxusExample('NotAComponent')).toBeUndefined()
  })

  it('groups every registry component once under its registry category', () => {
    const groups = groupDioxusCoverage(registry.components)
    const listed = groups.flatMap(group => group.components.map(component => component.name))

    expect(listed.toSorted()).toEqual(registry.components.map(component => component.name).toSorted())
    expect(groups.map(group => group.category)).toEqual(
      [...new Set(registry.components.map(component => component.category))].toSorted((left, right) =>
        left.localeCompare(right)
      )
    )

    for (const group of groups) {
      const names = group.components.map(component => component.name)

      expect(names).toEqual(names.toSorted((left, right) => left.localeCompare(right)))

      for (const component of group.components) {
        expect(registry.components.find(entry => entry.name === component.name)?.category).toBe(group.category)
        expect(component.hasExample).toBe(getDioxusExample(component.name) !== undefined)
      }
    }
  })

  it('links every covered component to an existing component page', () => {
    const pages = new Set(componentDocs.map(component => `/docs/components/${toSlug(component.name)}`))

    for (const component of groupDioxusCoverage(registry.components).flatMap(group => group.components)) {
      expect(pages.has(component.href), `Missing component page: ${component.href}`).toBe(true)
    }
  })
})
