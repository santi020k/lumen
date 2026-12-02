import { expect, test } from 'vitest'

import releaseManifest from '../../../registry/release-manifest.json'

import {
  defaultFor,
  isNativeTarget,
  isV6Target,
  nativeSetupFor,
  nativeVersionsFor,
  readTarget,
  versions
} from './targets.js'

test('defaults each web adapter to its exact v6 release contract and retains prior web releases', () => {
  expect(versions).toEqual(['6.0.0', '5.0.0', '4.4.0'])
  for (const platform of ['astro', 'react', 'elements'] as const) {
    const target = defaultFor(platform)
    expect(target.version).toBe(releaseManifest.release.npm.packages[`@santi020k/lumen-${platform}`].version)
    expect(isV6Target(target)).toBe(true)
    for (const version of versions) {
      expect(readTarget(platform, version, 'project')).toEqual({ platform, version, appearance: 'project' })
    }
  }
})

test('offers current and retained native targets with matching setup and candidate labels', () => {
  for (const platform of ['react-native', 'compose', 'swiftui-ios', 'swiftui-macos'] as const) {
    const available = nativeVersionsFor(platform)
    expect(available[0]).toBe(defaultFor(platform).version)
    expect(available).toHaveLength(2)
    for (const version of available) {
      const target = readTarget(platform, version, 'project')
      if (!target || !isNativeTarget(target)) throw new Error('Missing advertised native export target.')
      expect(target).toEqual({ platform, version, appearance: 'project' })
      const setup = nativeSetupFor(target)
      expect(setup).toContain(version)
      expect(isV6Target(target)).toBe(version === available[0])
      expect(setup.includes('release candidate')).toBe(version === available[0])
    }
  }
})

test('rejects unknown releases and unavailable appearances at the message boundary', () => {
  for (const [platform, version, appearance] of [
    ['react', '6.0.1', 'project'],
    ['elements', '5.0.0', 'classic'],
    ['astro', '4.4.0', 'paper'],
    ['react-native', '6.0.0', 'project'],
    ['compose', '5.0.0', 'clay'],
    ['swiftui-ios', '6.0.0', 'signal']
  ]) {
    expect(readTarget(platform, version, appearance)).toBeNull()
  }
})
