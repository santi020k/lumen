import * as path from 'node:path'

import { describe, expect, test as it } from 'vitest'

import { loadLumenData, lumenSetupTargets } from './data.js'
import {
  detectLumenScope,
  parseScopeTargets,
  resolveLumenScope,
  type ScopeFileSystem,
  scopeFrameworks,
  scopeFromSearchParams,
  scopeInstructions,
  scopePlatforms,
  structuredOption,
  targetOption
} from './scope.js'

const project = '/work/app'
const currentMajor = Number.parseInt(loadLumenData().meta.serverVersion, 10)
const currentVersion = `${currentMajor}.0.0`
const currentRange = `^${currentVersion}`
const previousRange = `^${currentMajor - 1}.0.0`

/** A project directory held in memory: paths relative to the project to contents. */
const filesOf = (files: Record<string, string>): ScopeFileSystem => ({
  readDirectory: directory => (directory === project ? Object.keys(files).filter(name => !name.includes('/')) : []),
  readText: file => files[path.relative(project, file)]
})

const packageJson = (dependencies: Record<string, string>, devDependencies: Record<string, string> = {}) =>
  JSON.stringify({ dependencies, devDependencies, name: 'app' })

const detect = (files: Record<string, string>) => detectLumenScope(project, currentMajor, filesOf(files))

describe('detectLumenScope', () => {
  it('scopes a project to the Lumen adapters it installs', () => {
    const scope = detect({ 'package.json': packageJson({ '@santi020k/lumen-react': currentRange, react: '^19.0.0' }) })

    expect(scope).toEqual({ migration: false, source: 'detected', targets: ['react'] })
    expect(scope && scopeFrameworks(scope)).toEqual(['react'])
    expect(scope && scopePlatforms(scope)).toEqual([])
  })

  it('falls back to framework packages before Lumen is installed', () => {
    expect(detect({ 'package.json': packageJson({ react: '^19.0.0' }) })?.targets).toEqual(['react'])
    expect(detect({ 'package.json': packageJson({}, { astro: '^6.0.0' }) })?.targets).toEqual(['astro'])
    expect(detect({ 'package.json': packageJson({ expo: '^55.0.0', react: '^19.0.0' }) })?.targets).toEqual([
      'react-native'
    ])
  })

  it('reads Rust, Swift, Gradle and ArkUI manifests', () => {
    const cargo = `[dependencies]\nlumen-dioxus = "${currentMajor}"\ndioxus = "0.7"`
    expect(detect({ 'Cargo.toml': cargo })?.targets).toEqual(['dioxus'])
    expect(detect({ 'App.xcodeproj': '' })?.targets).toEqual(['swiftui'])
    expect(detect({ 'Package.swift': '// swift-tools-version: 6.0' })?.targets).toEqual(['swiftui'])
    expect(detect({ 'build.gradle.kts': 'buildFeatures { compose = true }' })?.targets).toEqual(['compose'])
    expect(detect({ 'build.gradle.kts': 'plugins { java }' })).toBeUndefined()
    expect(detect({ 'oh-package.json5': '{}' })?.targets).toEqual(['harmonyos'])
  })

  it('keeps every tool when nothing is recognized or package.json is malformed', () => {
    expect(detect({})).toBeUndefined()
    expect(detect({ 'package.json': '{ not json' })).toBeUndefined()
    expect(detect({ 'package.json': packageJson({ lit: '^3.0.0' }) })).toBeUndefined()
  })

  it('keeps the migration tool only for an older or unreadable Lumen range', () => {
    const scopeFor = (range: string) =>
      detect({ 'package.json': packageJson({ '@santi020k/lumen-react': range, react: '^19.0.0' }) })

    expect(scopeFor(previousRange)?.migration).toBe(true)
    expect(scopeFor('workspace:*')?.migration).toBe(true)
    expect(scopeFor('catalog:')?.migration).toBe(true)
    expect(scopeFor(`~${currentMajor}.1.0`)?.migration).toBe(false)
    expect(detect({ 'package.json': packageJson({ react: '^19.0.0' }) })?.migration).toBe(false)
    expect(detect({ 'Package.swift': '' })?.migration).toBe(true)
  })

  it('reads the installed version when the range names none', () => {
    const scopeWith = (range: string, installed?: string) =>
      detect({
        'package.json': packageJson({ '@santi020k/lumen-react': range }),
        ...(installed === undefined ? {} : { 'node_modules/@santi020k/lumen-react/package.json': installed })
      })?.migration

    expect(scopeWith('workspace:*', JSON.stringify({ version: currentVersion }))).toBe(false)
    const tarball = `file:../lumen-react-${currentMajor - 1}.0.0.tgz`
    expect(scopeWith(tarball, JSON.stringify({ version: `${currentMajor}.2.1` }))).toBe(false)
    expect(scopeWith('catalog:', JSON.stringify({ version: `${currentMajor - 1}.9.0` }))).toBe(true)
    expect(scopeWith('catalog:', '{ not json')).toBe(true)
    expect(scopeWith('catalog:', JSON.stringify({ name: 'no-version' }))).toBe(true)
  })

  it('reads a long version range in linear time', () => {
    const range = `${'>'.repeat(50_000)}5`
    const started = performance.now()
    const scope = detect({ 'package.json': packageJson({ '@santi020k/lumen-react': range }) })

    expect(scope?.migration).toBe(true)
    expect(performance.now() - started).toBeLessThan(1000)
  })
})

describe('parseScopeTargets and resolveLumenScope', () => {
  it('parses a target list and keeps every tool for all', () => {
    expect(parseScopeTargets('React, swiftui')).toEqual({
      migration: true,
      source: 'option',
      targets: ['react', 'swiftui']
    })
    expect(parseScopeTargets('all')).toBeUndefined()
    expect(parseScopeTargets(' ')).toBeUndefined()
    expect(() => parseScopeTargets('preact')).toThrow('Unknown Lumen MCP target "preact"')
  })

  it('maps WidgetKit and Wear OS to their native component platforms', () => {
    const scope = parseScopeTargets('widgetkit,wearos')

    expect(scope && scopePlatforms(scope)).toEqual(['swiftui', 'compose'])
    expect(scope && scopeFrameworks(scope)).toEqual([])
  })

  it('reads --target in both forms', () => {
    expect(targetOption(['--target', 'astro'])).toBe('astro')
    expect(targetOption(['--target=react'])).toBe('react')
    expect(targetOption(['--other'])).toBeUndefined()
  })

  it('prefers --target, then the environment, then the manifests', () => {
    const files = filesOf({ 'package.json': packageJson({ '@santi020k/lumen-react': currentRange }) })
    const resolve = (argv: string[], envTarget?: string) =>
      resolveLumenScope({ argv, currentMajor, cwd: project, envTarget, files })

    expect(resolve(['--target', 'astro'], 'elements')?.targets).toEqual(['astro'])
    expect(resolve([], 'elements')?.targets).toEqual(['elements'])
    expect(resolve([])?.targets).toEqual(['react'])
    expect(resolve(['--target', 'all'])).toBeUndefined()
  })

  it('decides the migration tool from the package.json even with an explicit target', () => {
    const resolveIn = (manifest: Record<string, string>) =>
      resolveLumenScope({
        argv: ['--target', 'react'],
        currentMajor,
        cwd: project,
        files: filesOf({ 'package.json': packageJson(manifest) })
      })?.migration

    expect(resolveIn({ '@santi020k/lumen-react': currentRange })).toBe(false)
    expect(resolveIn({ '@santi020k/lumen-react': previousRange })).toBe(true)
    expect(
      resolveLumenScope({ argv: ['--target', 'react'], currentMajor, cwd: project, files: filesOf({}) })?.migration
    ).toBe(true)
  })

  it('names the scope and how to widen it', () => {
    const detected = detect({ 'package.json': packageJson({ '@santi020k/lumen-react': currentRange }) })

    expect(detected && scopeInstructions(detected)).toBe(
      'This server is scoped to react (detected from the project manifests); framework defaults to react. ' +
        'Start it with --target all for every tool.'
    )
  })
})

describe('scopeFromSearchParams', () => {
  const fromQuery = (query: string) => scopeFromSearchParams(new URLSearchParams(query))

  it('reads ?target= lists, keeps lumen_get_migration and records the URL as the source', () => {
    expect(fromQuery('target=React,%20swiftui')).toEqual({
      scope: { migration: true, source: 'url', targets: ['react', 'swiftui'] }
    })
    expect(fromQuery('target=react&target=swiftui&target=react')).toEqual({
      scope: { migration: true, source: 'url', targets: ['react', 'swiftui'] }
    })
  })

  it('keeps every tool for all, an empty value or no parameter', () => {
    for (const query of ['', 'target=', 'target=all', 'target=react,all', 'other=react']) {
      expect(fromQuery(query)).toEqual({ scope: undefined })
    }
  })

  it('returns the valid targets for an unknown name and bounds the echoed value', () => {
    const errorOf = (query: string) => {
      const requested = fromQuery(query)

      return 'error' in requested ? requested : undefined
    }

    expect(errorOf('target=preact')).toEqual({
      error: `Unknown Lumen MCP target "preact". Use all or one of: ${lumenSetupTargets.join(', ')}.`,
      validTargets: ['all', ...lumenSetupTargets]
    })

    const long = errorOf(`target=${'x'.repeat(10_000)}`)

    expect(long?.error).toMatch(/^Unknown Lumen MCP target "x{80}…"\. Use all/u)
    expect(long?.error.length).toBeLessThan(300)
  })

  it('tells the model how a URL scope is widened', () => {
    const requested = fromQuery('target=react')
    const scope = 'scope' in requested ? requested.scope : undefined

    expect(scope && scopeInstructions(scope)).toBe(
      'This server is scoped to react (set by ?target= in the server URL); framework defaults to react. ' +
        'Remove ?target= from the server URL for every tool.'
    )
  })
})

describe('structuredOption', () => {
  it('reads the flag, the environment and the URL', () => {
    expect(structuredOption({})).toBe(false)
    expect(structuredOption({ argv: ['--target', 'react', '--structured'] })).toBe(true)
    expect(structuredOption({ env: 'TRUE' })).toBe(true)
    expect(structuredOption({ env: '0' })).toBe(false)
    expect(structuredOption({ searchParams: new URLSearchParams('target=react&structured=1') })).toBe(true)
    expect(structuredOption({ searchParams: new URLSearchParams('structured=no') })).toBe(false)
  })
})
