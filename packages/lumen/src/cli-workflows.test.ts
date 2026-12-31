import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterEach, beforeEach, describe, expect, test as it } from 'vitest'

import { detectLumenFramework, resolveLumenAddNames, suggestLumenRegistryNames } from './cli-workflows.js'

describe('lumen add names', () => {
  it('resolves dashboard to the dashboard shell recipe and keeps exact names', () => {
    expect(resolveLumenAddNames(['dashboard'])).toEqual(['dashboard-shell'])
    expect(resolveLumenAddNames(['Dashboard', 'form-dialog'])).toEqual(['dashboard-shell', 'form-dialog'])
    expect(resolveLumenAddNames(['analytics-dashboard'])).toEqual(['analytics-dashboard'])
  })

  it('rejects every unknown name at once with suggestions', () => {
    expect(() => resolveLumenAddNames(['form-dialog', 'dash-shell'])).toThrow(
      /^Unknown Lumen registry item: dash-shell\. Did you mean .*dashboard-shell/u
    )
    expect(() => resolveLumenAddNames(['missing-one', 'missing-two'])).toThrow(
      'Unknown Lumen registry items: missing-one, missing-two.'
    )
  })

  it('suggests names that share words and ignores short fragments', () => {
    expect(suggestLumenRegistryNames('records')).toContain('records-workbench')
    expect(suggestLumenRegistryNames('a')).toEqual([])
    expect(suggestLumenRegistryNames('to')).toEqual([])
    expect(suggestLumenRegistryNames('')).toEqual([])
  })

  it('scores an adversarial-length name in linear time', () => {
    const started = performance.now()

    expect(() => resolveLumenAddNames(['-'.repeat(100_000)])).toThrow('Unknown Lumen registry item')
    expect(performance.now() - started).toBeLessThan(2000)
  })
})

describe('lumen init framework detection', () => {
  let cwd = ''

  beforeEach(async () => {
    cwd = await mkdtemp(join(tmpdir(), 'lumen-init-'))
  })

  afterEach(async () => {
    await rm(cwd, { force: true, recursive: true })
  })

  const manifest = (dependencies: Record<string, string>) =>
    writeFile(join(cwd, 'package.json'), JSON.stringify({ dependencies }))

  it.each([
    [{ '@santi020k/lumen-react': '^7.0.0', astro: '^5.0.0' }, 'react'],
    [{ astro: '^5.0.0' }, 'astro'],
    [{ next: '^16.0.0' }, 'react'],
    [{ vite: '^7.0.0' }, 'elements']
  ] as const)('detects %j as %s', async (dependencies, expected) => {
    await manifest(dependencies)

    expect(await detectLumenFramework(cwd)).toBe(expected)
  })

  it('returns undefined for two adapters, no manifest or invalid JSON', async () => {
    expect(await detectLumenFramework(cwd)).toBeUndefined()

    await manifest({ '@santi020k/lumen-astro': '^7.0.0', '@santi020k/lumen-react': '^7.0.0' })

    expect(await detectLumenFramework(cwd)).toBeUndefined()

    await writeFile(join(cwd, 'package.json'), '{')

    expect(await detectLumenFramework(cwd)).toBeUndefined()
  })
})
