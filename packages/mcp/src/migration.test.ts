import { describe, expect, test as it } from 'vitest'

import { type LumenData, type LumenMigrationContract, loadLumenData } from './data.js'
import { getMigration, lumenMigrationTargets } from './migration.js'

const v6Removals = [
  'removed-web-component-aliases',
  'removed-icon-aliases',
  'removed-core-aliases',
  'removed-compose-4-1-overloads',
  'retired-legacy-migrations'
]

// A small Lumen 7 contract keeps the target and guidance checks independent of the bundled snapshot.
const v7Contract: LumenMigrationContract = {
  changes: [
    {
      currentContract: 'Lumen 6 re-exports the phone helpers from the @santi020k/lumen-core root entry.',
      docs: ['docs/migrating-v6-to-v7.md'],
      id: 'core-phone-subpath',
      kind: 'breaking',
      migration: 'Import the phone helpers from @santi020k/lumen-core/phone.',
      packages: ['@santi020k/lumen', '@santi020k/lumen-core'],
      replacement: 'Lumen 7 exports the phone helpers only from @santi020k/lumen-core/phone.'
    },
    {
      currentContract: 'Lumen 6 React phone inputs ship every flag.',
      docs: ['docs/migrating-v6-to-v7.md'],
      id: 'react-flag-loading',
      kind: 'adoption',
      migration: 'Await loadLumenPhoneFlagSource from @santi020k/lumen-core/phone-flags in browser code.',
      packages: ['@santi020k/lumen-react'],
      replacement: 'Lumen 7 React phone inputs load each flag on demand.'
    }
  ],
  publication: 'unverified',
  removedExports: ['@santi020k/lumen-core#getLumenPhoneCountries'],
  status: 'draft',
  targetVersion: '7.0.0'
}

const withV7 = (contract: LumenMigrationContract = v7Contract): LumenData => ({
  ...loadLumenData(),
  migrationV7: contract
})

describe('migration inventory', () => {
  it('defaults to the latest v7 contract', () => {
    const result = getMigration({}, withV7())

    expect(lumenMigrationTargets).toEqual(['6.0.0', '7.0.0'])
    expect(result.data.targetVersion).toBe('7.0.0')
    expect(result.data.contractSource).toBe('registry/lumen-7-contract.json')
    expect(result.data.status).toBe('draft')
    expect(result.data.publication).toBe('unverified')
    expect(result.data.changes.map(change => change.id)).toEqual(['core-phone-subpath', 'react-flag-loading'])
    expect(result.text).toContain('Lumen 7.0.0 migration (draft).')
    expect(result.text).toContain('Lumen 7 has no general source migration.')
    expect(result.text).toContain('lumen codemod react-native-icons --dry-run')
    expect(result.text).toContain('lumen doctor')
    expect(result.text).toContain('lumen audit-consumer . --version 7.0.0')
    expect(result.text).toContain('@santi020k/lumen-core subpaths')
    expect(result.text).toContain('targetVersion "6.0.0"')
    expect(result.text).toContain('does not establish registry availability')
    expect(result.text).not.toMatch(/migrate v\d/u)
  })

  // Reads the bundled snapshot: passes once `generate` has written migrationV7 into data/lumen-data.json.
  it('serves the bundled Lumen 7 contract', () => {
    const data = loadLumenData()
    const result = getMigration()

    expect(result.data.targetVersion).toBe('7.0.0')
    expect(result.data.contractSource).toBe('registry/lumen-7-contract.json')
    expect(result.data.status).toBe(data.migrationV7.status)
    expect(result.data.changes).toHaveLength(data.migrationV7.changes.length)

    for (const id of ['core-phone-subpath', 'phone-flags-on-demand', 'data-table-loading']) {
      expect(result.data.changes).toContainEqual(
        expect.objectContaining({ id, classification: 'compatibility-review' })
      )
    }
  })

  it('explains native appearance and slider migration in the relevant package', () => {
    const swift = getMigration({ packageName: 'LumenUI' })
    const compose = getMigration({ packageName: 'com.santi020k:lumen-compose' })

    expect(swift.text).toContain('LumenColorScheme.system')
    expect(compose.text).toContain('showsLabel = false')
    expect(swift.text).not.toContain('compose-slider')
  })

  it('finds the native panel and help contracts without recommending the web form to Dioxus', () => {
    for (const packageName of [
      'LumenUI',
      'com.santi020k:lumen-compose',
      '@santi020k/lumen-react-native',
      '@santi020k/lumen-arkui'
    ]) {
      const changes = getMigration({ packageName }).data.changes

      for (const id of [
        'workspace-panel-component',
        'section-header-help',
        'support-feedback-recipe',
        'type-roles-page-rhythm'
      ]) {
        expect(changes).toContainEqual(expect.objectContaining({ classification: 'adoption-opportunity', id }))
      }
    }

    const dioxus = getMigration({ packageName: 'lumen-dioxus' }).data.changes.map(change => change.id)

    expect(dioxus).toContain('section-header-help')
    expect(dioxus).not.toContain('support-feedback-recipe')
  })

  it('scopes the window migration and desktop controls to the gpui-kit adapter', () => {
    const gpui = getMigration({ packageName: 'lumen-gpui' })
    const ce = getMigration({ packageName: 'lumen-gpui-ce' })

    expect(gpui.data.changes).toContainEqual(
      expect.objectContaining({ classification: 'compatibility-review', id: 'gpui-kit-1' })
    )
    expect(gpui.text).toContain('.detach_and_log_err(cx)')
    expect(gpui.data.changes).toContainEqual(
      expect.objectContaining({ classification: 'adoption-opportunity', id: 'gpui-desktop-controls' })
    )
    expect(ce.text).not.toContain('gpui-kit-1')
    expect(ce.text).not.toContain('gpui-desktop-controls')
  })

  it('keeps targeted icon guidance in the React Native upgrade', () => {
    const command = 'lumen codemod react-native-icons --dry-run'

    expect(getMigration({ packageName: '@santi020k/lumen-react-native' }).text).toContain(command)
    expect(getMigration({ packageName: '@santi020k/lumen-react' }).text).not.toContain(command)
    expect(getMigration({ targetVersion: '6.0.0' }).text).not.toContain(command)
  })

  it('selects v6 explicitly and runs earlier migrations with the CLI that still ships them', () => {
    const result = getMigration({ targetVersion: '6.0.0' })

    expect(result.data.targetVersion).toBe('6.0.0')
    expect(result.data.contractSource).toBe('registry/lumen-6-contract.json')
    expect(result.data.status).toBe(loadLumenData().migrationV6.status)
    expect(result.data.publication).toBe('unverified')
    expect(result.data.changes.map(change => change.id)).toEqual(expect.arrayContaining(v6Removals))
    expect(result.text).toContain('lumen doctor')
    expect(result.text).toContain('lumen audit-consumer . --version 6.0.0')
    expect(result.text).toContain('npx @santi020k/lumen@5 migrate v2')
    expect(result.text).toContain('npx @santi020k/lumen@6 migrate v5')
    expect(result.text).not.toContain('npx @santi020k/lumen@5 migrate v5')
    expect(result.text).not.toContain('migrate v6')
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

  it('classifies v7 breaking changes as compatibility reviews and additions as adoption', () => {
    const result = getMigration({ targetVersion: '7.0.0' }, withV7())

    expect(result.data.changes).toEqual([
      expect.objectContaining({ id: 'core-phone-subpath', classification: 'compatibility-review' }),
      expect.objectContaining({ id: 'react-flag-loading', classification: 'adoption-opportunity' })
    ])
  })

  it.each(['6.3.0', '7.0.0', '7.1.0'])('uses the latest supported migration contract with release %s', version => {
    const data = withV7()
    const fixture = {
      ...data,
      releaseManifest: {
        ...data.releaseManifest,
        release: { ...data.releaseManifest.release, version }
      }
    }
    const result = getMigration({}, fixture)

    expect(result.data.contractSource).toBe('registry/lumen-7-contract.json')
  })

  it.each(['4.0.0', '5.0.0', '8.0.0'])('rejects the unsupported target %s instead of another contract', target => {
    expect(() => {
      Reflect.apply(getMigration, undefined, [{ targetVersion: target }, withV7()])
    }).toThrow(`Unsupported migration target ${target}; available contracts are 6.0.0 and 7.0.0.`)
  })

  it.each(['draft', 'approved'])('preserves the %s publication status without changing inventory', status => {
    const result = getMigration({ targetVersion: '7.0.0' }, withV7({ ...v7Contract, status }))

    expect(result.data.status).toBe(status)
    expect(result.text).toContain(`migration (${status})`)
    expect(result.data.changes).toHaveLength(v7Contract.changes.length)
  })

  it('drops the publication caveat once the contract no longer records one', () => {
    const published: LumenMigrationContract = {
      changes: v7Contract.changes,
      removedExports: v7Contract.removedExports,
      status: 'approved',
      targetVersion: '7.0.0'
    }
    const result = getMigration({}, withV7(published))

    expect(result.data).not.toHaveProperty('publication')
    expect(result.text).not.toContain('Publication:')
    expect(result.text).not.toContain('does not establish registry availability')
  })

  it('filters v6 changes by package', () => {
    const compose = getMigration({ packageName: 'com.santi020k:lumen-compose', targetVersion: '6.0.0' })
    const composeIds = compose.data.changes.map(change => change.id)

    expect(composeIds).toContain('removed-compose-4-1-overloads')
    expect(composeIds).toContain('removed-icon-aliases')
    expect(composeIds).not.toContain('removed-core-aliases')
    expect(compose.data.changes.every(change => change.packages.includes('com.santi020k:lumen-compose'))).toBe(true)

    const core = getMigration({ packageName: '@santi020k/lumen-core', targetVersion: '6.0.0' })

    expect(core.data.changes.map(change => change.id)).toContain('removed-core-aliases')
    expect(core.data.changes.map(change => change.id)).not.toContain('removed-compose-4-1-overloads')
  })

  it('filters v7 changes by package', () => {
    const data = withV7()
    const ids = (packageName: string) => getMigration({ packageName }, data).data.changes.map(change => change.id)

    expect(ids('@santi020k/lumen-core')).toEqual(['core-phone-subpath'])
    expect(ids('@santi020k/lumen-react')).toEqual(['react-flag-loading'])
    expect(ids('LumenUI')).toEqual([])
  })
})
