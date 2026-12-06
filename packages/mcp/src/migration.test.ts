import { describe, expect, test as it, test } from 'vitest'

import { loadLumenData } from './data.js'
import { getMigration, lumenMigrationTargets } from './migration.js'

const v6Removals = [
  'removed-web-component-aliases',
  'removed-icon-aliases',
  'removed-core-aliases',
  'removed-compose-4-1-overloads',
  'retired-legacy-migrations'
]

describe('migration inventory', () => {
  it('defaults to the latest v6 contract', () => {
    const result = getMigration()

    expect(lumenMigrationTargets).toEqual(['5.0.0', '6.0.0'])
    expect(result.data.targetVersion).toBe('6.0.0')
    expect(result.data.contractSource).toBe('registry/lumen-6-contract.json')
    expect(result.data.status).toBe(loadLumenData().migrationV6.status)
    expect(result.data.publication).toBe('unverified')
    expect(result.data.changes.map(change => change.id)).toEqual(expect.arrayContaining(v6Removals))
    expect(result.text).toContain('lumen doctor')
    expect(result.text).toContain('lumen audit-consumer . --version 6.0.0')
    expect(result.text).toContain('npx @santi020k/lumen@5 migrate')
    expect(result.text).not.toContain('migrate v6')
  })

  it('selects v5 explicitly and separates optional adoption from contract reviews', () => {
    const result = getMigration({ targetVersion: '5.0.0', packageName: '@santi020k/lumen-astro' })

    expect(result.data.targetVersion).toBe('5.0.0')
    expect(result.data.contractSource).toBe('registry/lumen-5-contract.json')
    expect(result.data.publication).toBe('unverified')
    expect(result.data.changes).toContainEqual(
      expect.objectContaining({
        id: 'async-astro-runtime',
        classification: 'compatibility-review'
      })
    )
    expect(result.data.changes).toContainEqual(
      expect.objectContaining({
        id: 'component-css',
        classification: 'adoption-opportunity'
      })
    )
    expect(result.text).toContain('migrate v5 --dry-run --json')
    expect(result.text).toContain('does not establish registry availability')
  })

  it('classifies v6 removals as compatibility reviews and additions as adoption', () => {
    const result = getMigration({ targetVersion: '6.0.0' })

    for (const id of v6Removals) {
      expect(result.data.changes).toContainEqual(
        expect.objectContaining({ id, classification: 'compatibility-review' })
      )
    }

    expect(result.data.changes).toContainEqual(
      expect.objectContaining({
        id: 'connected-workflows',
        classification: 'adoption-opportunity'
      })
    )
  })

  it.each(['5.2.1', '6.0.0', '6.3.0'])('uses the latest supported migration contract with release %s', version => {
    const data = loadLumenData()
    const fixture = {
      ...data,
      releaseManifest: {
        ...data.releaseManifest,
        release: { ...data.releaseManifest.release, version }
      }
    }
    const result = getMigration({}, fixture)

    expect(result.data.contractSource).toBe('registry/lumen-6-contract.json')
  })

  it.each(['4.0.0', '7.0.0'])('rejects the unsupported target %s instead of returning another contract', target => {
    expect(() => {
      Reflect.apply(getMigration, undefined, [{ targetVersion: target }])
    }).toThrow(`Unsupported migration target ${target}; available contracts are 5.0.0 and 6.0.0.`)
  })

  it.each(['draft', 'approved'])('preserves the %s publication status without changing inventory', status => {
    const data = loadLumenData()
    const fixture = { ...data, migrationV6: { ...data.migrationV6, status } }
    const result = getMigration({ targetVersion: '6.0.0' }, fixture)

    expect(result.data.status).toBe(status)
    expect(result.text).toContain(`migration (${status})`)
    expect(result.data.changes).toHaveLength(data.migrationV6.changes.length)
  })

  it('filters v6 changes by package', () => {
    const compose = getMigration({ packageName: 'com.santi020k:lumen-compose' })
    const composeIds = compose.data.changes.map(change => change.id)

    expect(composeIds).toContain('removed-compose-4-1-overloads')
    expect(composeIds).toContain('removed-icon-aliases')
    expect(composeIds).not.toContain('removed-core-aliases')
    expect(compose.data.changes.every(change => change.packages.includes('com.santi020k:lumen-compose'))).toBe(true)

    const core = getMigration({ packageName: '@santi020k/lumen-core' })

    expect(core.data.changes.map(change => change.id)).toContain('removed-core-aliases')
    expect(core.data.changes.map(change => change.id)).not.toContain('removed-compose-4-1-overloads')
  })

  it('keeps web-only v5 changes out of Swift migration results', () => {
    const result = getMigration({ packageName: 'LumenUI', targetVersion: '5.0.0' })

    expect(result.data.changes.every(change => change.packages.includes('LumenUI'))).toBe(true)
    expect(result.data.changes.map(change => change.id)).not.toContain('runtime-only-adapters')
  })
})

test.each(['astro', 'react', 'elements'])('v5 palette guidance reaches %s consumers', adapter => {
  const result = getMigration({ targetVersion: '5.0.0', packageName: `@santi020k/lumen-${adapter}` })

  expect(result.data.changes.map(change => change.id)).toContain('default-palette-refresh')
})
