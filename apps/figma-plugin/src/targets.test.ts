import { expect, test } from 'vitest'

import releaseManifest from '../../../registry/release-manifest.json'

import {
  appearancesFor,
  defaultFor,
  isNativeTarget,
  nativeSetupFor,
  nativeVersionsFor,
  readTarget,
  targetSupportsV6Features,
  versions
} from './targets.js'

test('defaults each web adapter to its exact v7 release contract and retains prior web releases', () => {
  expect(versions).toEqual(['7.1.0', '7.0.0', '6.2.0', '6.0.0', '5.0.0', '4.4.0'])
  for (const platform of ['astro', 'react', 'elements'] as const) {
    const target = defaultFor(platform)
    expect(target.version).toBe(releaseManifest.release.npm.packages[`@santi020k/lumen-${platform}`].version)
    expect(targetSupportsV6Features(target)).toBe(true)
    for (const version of versions) {
      expect(readTarget(platform, version, 'project')).toEqual({ platform, version, appearance: 'project' })
    }
  }
})

test('offers the explicit Lumen foundation and independent starting modes in web contracts from v6', () => {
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
    expect(readTarget(platform, '7.0.0', 'mono', 'light')).toMatchObject({ appearance: 'mono' })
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

test('offers current and retained native targets with matching setup', () => {
  for (const platform of ['react-native', 'compose', 'swiftui-ios', 'swiftui-macos'] as const) {
    const available = nativeVersionsFor(platform)
    expect(available).toContain('6.0.0')
    expect(available[0]).toBe(defaultFor(platform).version)
    expect(available.slice(0, 2)).toEqual(['7.1.0', '7.0.0'])
    expect(available).toHaveLength(platform === 'react-native' ? 4 : 5)
    for (const version of available) {
      const target = readTarget(platform, version, 'project')
      if (!target || !isNativeTarget(target)) throw new Error('Missing advertised native export target.')
      expect(target).toEqual({ platform, version, appearance: 'project' })
      const setup = nativeSetupFor(target)
      expect(setup).toContain(version)
      expect(targetSupportsV6Features(target)).toBe(version.startsWith('6.') || version.startsWith('7.'))
      expect(setup).not.toContain('release candidate')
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
    ['react', '6.2.0', 'mono'],
    ['react', '5.0.0', 'aura'],
    ['astro', '4.4.0', 'aura'],
    ['swiftui-ios', '6.0.0', 'aura'],
    ['swiftui-ios', '6.0.0', 'signal']
  ]) {
    expect(readTarget(platform, version, appearance)).toBeNull()
  }
})

test('offers santi020k Mono in web contracts from v6', () => {
  for (const platform of ['astro', 'react', 'elements'] as const) {
    for (const appearance of ['santi020k-mono-light', 'santi020k-mono-dark'] as const) {
      expect(readTarget(platform, '6.0.0', appearance)).toEqual({ platform, version: '6.0.0', appearance })
      expect(readTarget(platform, '5.0.0', appearance)).toBeNull()
      expect(readTarget(platform, '4.4.0', appearance)).toBeNull()
      expect(readTarget(platform, '6.0.0', appearance, 'dark')).toBeNull()
    }
    for (const appearance of ['santi020k-mono', 'santi020k-mono-system', 'santi020k-sepia-dark', 'mono-dark']) {
      expect(readTarget(platform, '6.0.0', appearance)).toBeNull()
    }
  }
  expect(appearancesFor('6.0.0').find(option => option.value === 'santi020k-mono')?.label).toBe('santi020k Mono')
  expect(readTarget('compose', '6.0.0', 'santi020k-mono-dark')).toBeNull()
})

test('validates generated palettes at the message boundary', () => {
  for (const platform of ['astro', 'react', 'elements'] as const) {
    for (const palette of ['field', 'clay', 'kinjar', '#00aa55'] as const) {
      expect(readTarget(platform, '6.0.0', 'luminous', 'dark', palette)).toEqual({
        platform,
        version: '6.0.0',
        appearance: 'luminous',
        scheme: 'dark',
        palette
      })
      expect(readTarget(platform, '6.0.0', 'project', undefined, palette)).toEqual({
        platform,
        version: '6.0.0',
        appearance: 'project',
        palette
      })
      expect(readTarget(platform, '5.0.0', 'paper', undefined, palette)).toBeNull()
      expect(readTarget(platform, '6.0.0', 'santi020k-light', undefined, palette)).toBeNull()
      expect(readTarget(platform, '6.0.0', 'santi020k-mono-dark', undefined, palette)).toBeNull()
    }
    for (const palette of ['studio', 'brand', '#00AA55', '#0a5', '00aa55', '#00aa55;}', 'red', '', null, 1]) {
      expect(readTarget(platform, '6.0.0', 'project', undefined, palette)).toBeNull()
    }
  }
  for (const platform of ['react-native', 'compose', 'swiftui-ios', 'swiftui-macos'] as const) {
    expect(readTarget(platform, '6.0.0', 'project', undefined, 'field')).toBeNull()
  }
})

test('uses split resources and the Swift mirror only on version 7', () => {
  for (const [platform, guidance] of [
    ['swiftui-ios', 'github.com/santi020k/lumen-swift'],
    ['swiftui-macos', 'github.com/santi020k/lumen-swift'],
    ['compose', 'lumen-compose-icons'],
    ['react-native', 'lumen-react-native/phone']
  ] as const) {
    const current = defaultFor(platform)
    const retained = readTarget(platform, '7.0.0', 'project')
    const previous = readTarget(platform, '6.0.0', 'project')
    if (!isNativeTarget(current) || !retained || !isNativeTarget(retained) || !previous || !isNativeTarget(previous))
      throw new Error('Missing native setup')
    expect(current.version).toBe('7.1.0')
    expect(nativeSetupFor(current)).toContain(guidance)
    expect(nativeSetupFor(retained)).toContain(guidance)
    expect(nativeSetupFor(previous)).not.toContain(guidance)
  }
})

test('offers the Dots appearance only on the Lumen 7.1 web contract', () => {
  for (const platform of ['astro', 'react', 'elements'] as const) {
    expect(appearancesFor('7.1.0').find(option => option.value === 'dots')?.label).toBe('Dots')
    expect(readTarget(platform, '7.1.0', 'dots')).toEqual({ platform, version: '7.1.0', appearance: 'dots' })
    expect(readTarget(platform, '7.1.0', 'dots', 'dark', 'field')).toEqual({
      platform,
      version: '7.1.0',
      appearance: 'dots',
      scheme: 'dark',
      palette: 'field'
    })
    expect(readTarget(platform, '7.1.0', 'mono', 'light')).toMatchObject({ appearance: 'mono' })
    for (const version of ['7.0.0', '6.2.0', '6.0.0', '5.0.0', '4.4.0'] as const) {
      expect(appearancesFor(version).some(option => option.value === 'dots')).toBe(false)
      expect(readTarget(platform, version, 'dots')).toBeNull()
    }
  }
  for (const platform of ['react-native', 'compose', 'swiftui-ios', 'swiftui-macos'] as const) {
    expect(readTarget(platform, '7.1.0', 'dots')).toBeNull()
  }
  for (const appearance of ['dots-light', 'dots-dark', 'Dots']) {
    expect(readTarget('astro', '7.1.0', appearance)).toBeNull()
  }
})
