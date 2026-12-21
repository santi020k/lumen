import { describe, expect, test as it } from 'vitest'

import { checkCompatibility } from './compatibility.js'
import { loadLumenData } from './data.js'

describe('installed version compatibility', () => {
  it('covers every release companion and Swift product without claiming a match for the ArkUI pilot', () => {
    const { meta, releaseManifest } = loadLumenData()
    const { release } = releaseManifest
    const products = ['LumenUI', 'LumenIcons', 'LumenPhone', 'LumenFonts', 'LumenWidgetUI']
    const crates = [release.dioxus, release.gpuiFonts, release.gpuiTheme, release.gpui, release.gpuiCe]
    const packageVersions: Record<string, string> = {}

    for (const [name, entry] of Object.entries(release.npm.packages)) packageVersions[name] = entry.version
    for (const product of products) packageVersions[product] = release.swift.tag.slice(1)
    for (const artifact of release.compose.artifacts) packageVersions[artifact] = release.compose.version
    for (const entry of crates) packageVersions[entry.crate] = entry.version

    expect(meta.packages).toEqual(expect.arrayContaining(Object.keys(packageVersions)))
    expect(checkCompatibility({ packageVersions }).data.compatible).toBe(true)
    expect(meta.packageVersions['@santi020k/lumen-arkui']).toBeUndefined()
  })

  it('accepts only resolved exact matches including native packages', () => {
    const versions = loadLumenData().meta.packageVersions
    expect(
      checkCompatibility({
        packageVersions: {
          '@santi020k/lumen-react': versions['@santi020k/lumen-react'] ?? '',
          LumenUI: versions.LumenUI ?? '',
          'com.santi020k:lumen-compose': versions['com.santi020k:lumen-compose'] ?? ''
        }
      }).data.compatible
    ).toBe(true)
    expect(versions.LumenUI).not.toBe('workspace')
  })

  it.each(['3.0.1', '^4.0.0', '4.0.1', '4.0.0-beta.1', 'workspace:*'])(
    'does not claim compatibility for %s',
    version => {
      const result = checkCompatibility({ packageVersions: { '@santi020k/lumen-react': version } })
      expect(result.data.compatible).toBe(false)
      expect(result.data.checks[0]?.status).toBe('mismatch')
      expect(result.data.guidance).toContain('installed public types')
    }
  )

  it.each(['__proto__', 'constructor', 'toString'])('treats inherited metadata key %s as unknown', name => {
    expect(checkCompatibility({ packageVersions: { [name]: '4.0.0' } }).data.checks).toEqual([
      { catalogVersion: null, installedVersion: '4.0.0', packageName: name, status: 'unknown' }
    ])
  })

  it('unknown packages and empty inventory require local verification', () => {
    expect(checkCompatibility({ packageVersions: {} }).data.compatible).toBe(false)
    expect(checkCompatibility({ packageVersions: { other: '4.0.0' } }).data.checks).toEqual([
      { catalogVersion: null, installedVersion: '4.0.0', packageName: 'other', status: 'unknown' }
    ])
  })
})
