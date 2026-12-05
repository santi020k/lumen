import { expect, test } from 'vitest'

import releaseManifest from '../../../registry/release-manifest.json'

import {
  appearancesFor,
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

test('offers the explicit Lumen foundation and independent starting modes only in the v6 web contract', () => {
  expect(appearancesFor('6.0.0').some(option => option.value === 'lumen')).toBe(true)
  for (const platform of ['astro', 'react', 'elements'] as const) {
    expect(readTarget(platform, '6.0.0', 'lumen', 'dark')).toEqual({
      platform,
      version: '6.0.0',
      appearance: 'lumen',
      scheme: 'dark'
    })
    expect(readTarget(platform, '6.0.0', 'signal', 'light')).toEqual({
      platform,
      version: '6.0.0',
      appearance: 'signal',
      scheme: 'light'
    })
    expect(readTarget(platform, '6.0.0', 'studio', 'dark')).toEqual({
      platform,
      version: '6.0.0',
      appearance: 'studio',
      scheme: 'dark'
    })
    expect(readTarget(platform, '6.0.0', 'aura', 'light')).toEqual({
      platform,
      version: '6.0.0',
      appearance: 'aura',
      scheme: 'light'
    })
    for (const version of ['5.0.0', '4.4.0'] as const) {
      expect(appearancesFor(version).some(option => option.value === 'lumen')).toBe(false)
      expect(readTarget(platform, version, 'lumen')).toBeNull()
      expect(readTarget(platform, version, 'project', 'dark')).toBeNull()
    }
    for (const scheme of ['system', 'project', '', '__proto__', null, true]) {
      expect(readTarget(platform, '6.0.0', 'paper', scheme)).toBeNull()
    }
  }
  expect(readTarget('react-native', '6.0.0', 'project', 'dark')).toBeNull()
  expect(readTarget('astro', '6.0.0', 'santi020k-light', 'dark')).toBeNull()
})

test('offers current and retained native targets with matching setup and candidate labels', () => {
  for (const platform of ['react-native', 'compose', 'swiftui-ios', 'swiftui-macos'] as const) {
    const available = nativeVersionsFor(platform)
    // Native adapters share the Lumen major, so their current target matches the web release.
    expect(available[0]).toBe(versions[0])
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
    ['react-native', '6.0.0', 'paper'],
    ['compose', '6.0.0', 'voltage'],
    ['astro', '6.0.0', 'clay'],
    ['react', '6.0.0', 'field'],
    ['compose', '6.0.0', 'studio'],
    ['react', '5.0.0', 'aura'],
    ['astro', '4.4.0', 'aura'],
    ['swiftui-ios', '6.0.0', 'aura'],
    ['swiftui-ios', '6.0.0', 'signal']
  ]) {
    expect(readTarget(platform, version, appearance)).toBeNull()
  }
})
